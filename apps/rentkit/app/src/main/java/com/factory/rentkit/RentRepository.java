package com.factory.rentkit;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** A device-local, versioned store. No external file or network access. */
public final class RentRepository extends SQLiteOpenHelper {
    private static final String DATABASE_NAME = "rentkit.db";
    private static final int DATABASE_VERSION = 1;
    private final Context context;

    public RentRepository(Context context) {
        super(context.getApplicationContext(), DATABASE_NAME, null, DATABASE_VERSION);
        this.context = context.getApplicationContext();
    }

    @Override
    public void onConfigure(SQLiteDatabase db) {
        super.onConfigure(db);
        db.setForeignKeyConstraintsEnabled(true);
    }

    @Override
    public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE properties (id INTEGER PRIMARY KEY AUTOINCREMENT,"
                + " alias TEXT NOT NULL, address TEXT NOT NULL, in_date TEXT NOT NULL,"
                + " out_date TEXT NOT NULL)");
        db.execSQL("CREATE TABLE rooms (id INTEGER PRIMARY KEY AUTOINCREMENT,"
                + " property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,"
                + " name TEXT NOT NULL)");
        db.execSQL("CREATE INDEX room_property ON rooms(property_id)");
        db.execSQL("CREATE TABLE items (id INTEGER PRIMARY KEY AUTOINCREMENT,"
                + " room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,"
                + " name TEXT NOT NULL)");
        db.execSQL("CREATE INDEX item_room ON items(room_id)");
        db.execSQL("CREATE TABLE inspections ("
                + " item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,"
                + " phase TEXT NOT NULL CHECK(phase IN ('IN','OUT')),"
                + " status TEXT NOT NULL CHECK(status IN ('UNCHECKED','GOOD','DEFECT','NA')),"
                + " note TEXT NOT NULL, property_alias_snapshot TEXT NOT NULL,"
                + " room_name_snapshot TEXT NOT NULL, item_name_snapshot TEXT NOT NULL,"
                + " created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,"
                + " PRIMARY KEY(item_id,phase))");
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
        // Future versions must add explicit, non-destructive migration steps.
        throw new IllegalStateException("Unsupported database migration");
    }

    public List<Property> properties() {
        List<Property> result = new ArrayList<>();
        try (Cursor c = getReadableDatabase().query("properties",
                new String[]{"id", "alias", "address", "in_date", "out_date"},
                null, null, null, null, "id DESC")) {
            while (c.moveToNext()) {
                result.add(new Property(c.getLong(0), c.getString(1), c.getString(2),
                        c.getString(3), c.getString(4)));
            }
        }
        return result;
    }

    public List<Room> rooms(long propertyId) {
        List<Room> result = new ArrayList<>();
        try (Cursor c = getReadableDatabase().query("rooms", new String[]{"id", "name"},
                "property_id=?", args(RentValidation.id(propertyId)), null, null, "id ASC")) {
            while (c.moveToNext()) result.add(new Room(c.getLong(0), c.getString(1)));
        }
        return result;
    }

    public List<Item> items(long roomId) {
        List<Item> result = new ArrayList<>();
        try (Cursor c = getReadableDatabase().query("items", new String[]{"id", "name"},
                "room_id=?", args(RentValidation.id(roomId)), null, null, "id ASC")) {
            while (c.moveToNext()) result.add(new Item(c.getLong(0), c.getString(1)));
        }
        return result;
    }

    public long addProperty(String alias, String address, String inDate, String outDate) {
        ContentValues values = propertyValues(alias, address, inDate, outDate);
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            long id = db.insertOrThrow("properties", null, values);
            createDefaultChecklist(db, id);
            db.setTransactionSuccessful();
            return id;
        } finally {
            db.endTransaction();
        }
    }

    public void updateProperty(long id, String alias, String address, String inDate, String outDate) {
        update("properties", id, propertyValues(alias, address, inDate, outDate));
    }

    public void deleteProperty(long id) {
        delete("properties", id);
    }

    public long addRoom(long propertyId, String name) {
        return insertNamed(getWritableDatabase(), "rooms", "property_id",
                RentValidation.id(propertyId), RentValidation.name(name));
    }

    public void renameRoom(long id, String name) {
        rename("rooms", id, name);
    }

    public void deleteRoom(long id) {
        delete("rooms", id);
    }

    public long addItem(long roomId, String name) {
        return insertNamed(getWritableDatabase(), "items", "room_id",
                RentValidation.id(roomId), RentValidation.name(name));
    }

    public void renameItem(long id, String name) {
        rename("items", id, name);
    }

    public void deleteItem(long id) {
        delete("items", id);
    }

    public Inspection inspection(long itemId, String phase) {
        String[] selectionArgs = {RentValidation.phase(phase), Long.toString(RentValidation.id(itemId))};
        try (Cursor c = getReadableDatabase().rawQuery(
                "SELECT i.id,s.status,s.note FROM items i LEFT JOIN inspections s"
                        + " ON i.id=s.item_id AND s.phase=? WHERE i.id=?", selectionArgs)) {
            if (!c.moveToFirst()) throw missing();
            if (c.isNull(1)) return new Inspection("UNCHECKED", "");
            return new Inspection(c.getString(1), c.getString(2));
        }
    }

    public void saveInspection(long itemId, String phase, String status, String note) {
        RentValidation.id(itemId);
        phase = RentValidation.phase(phase);
        status = RentValidation.status(status);
        note = RentValidation.note(note);
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            long now = System.currentTimeMillis();
            ContentValues values = new ContentValues();
            values.put("status", status);
            values.put("note", note);
            values.put("updated_at", now);
            int affected = db.update("inspections", values, "item_id=? AND phase=?",
                    new String[]{Long.toString(itemId), phase});
            if (affected == 0) {
                // Preserve these labels and the creation timestamp on subsequent edits/renames.
                try (Cursor c = db.rawQuery(
                        "SELECT p.alias,r.name,i.name FROM items i"
                        + " JOIN rooms r ON r.id=i.room_id"
                        + " JOIN properties p ON p.id=r.property_id WHERE i.id=?", args(itemId))) {
                    if (!c.moveToFirst()) throw missing();
                    values.put("property_alias_snapshot", c.getString(0));
                    values.put("room_name_snapshot", c.getString(1));
                    values.put("item_name_snapshot", c.getString(2));
                }
                values.put("item_id", itemId);
                values.put("phase", phase);
                values.put("created_at", now);
                db.insertOrThrow("inspections", null, values);
            } else if (affected != 1) {
                throw new IllegalStateException("Unexpected inspection count");
            }
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
    }

    private static ContentValues propertyValues(String alias, String address, String inDate,
                                                String outDate) {
        ContentValues values = new ContentValues();
        values.put("alias", RentValidation.name(alias));
        values.put("address", RentValidation.address(address));
        String start = RentValidation.date(inDate);
        String end = RentValidation.date(outDate);
        RentValidation.dateRange(start, end);
        values.put("in_date", start);
        values.put("out_date", end);
        return values;
    }

    private void rename(String table, long id, String name) {
        ContentValues values = new ContentValues();
        values.put("name", RentValidation.name(name));
        update(table, id, values);
    }

    private void update(String table, long id, ContentValues values) {
        if (getWritableDatabase().update(table, values, "id=?", args(RentValidation.id(id))) != 1) {
            throw missing();
        }
    }

    private void delete(String table, long id) {
        if (getWritableDatabase().delete(table, "id=?", args(RentValidation.id(id))) != 1) {
            throw missing();
        }
    }

    private static long insertNamed(SQLiteDatabase db, String table, String parentColumn,
                                    long parentId, String name) {
        ContentValues values = new ContentValues();
        values.put(parentColumn, parentId);
        values.put("name", name);
        return db.insertOrThrow(table, null, values);
    }

    private void createDefaultChecklist(SQLiteDatabase db, long propertyId) {
        Locale locale = context.getResources().getConfiguration().getLocales().get(0);
        String[][] template = "ko".equals(locale.getLanguage())
                ? new String[][]{
                    {"현관", "출입문", "바닥", "조명"},
                    {"거실", "벽", "바닥", "천장", "창문", "조명"},
                    {"주방", "싱크대", "수납장", "바닥", "환기"},
                    {"욕실", "세면대", "변기", "샤워기", "배수", "환기"},
                    {"침실", "벽", "바닥", "천장", "창문", "조명"}}
                : new String[][]{
                    {"Entrance", "Door", "Floor", "Lighting"},
                    {"Living room", "Walls", "Floor", "Ceiling", "Windows", "Lighting"},
                    {"Kitchen", "Sink", "Cabinets", "Floor", "Ventilation"},
                    {"Bathroom", "Sink", "Toilet", "Shower", "Drain", "Ventilation"},
                    {"Bedroom", "Walls", "Floor", "Ceiling", "Windows", "Lighting"}};
        for (String[] room : template) {
            long roomId = insertNamed(db, "rooms", "property_id", propertyId, room[0]);
            for (int index = 1; index < room.length; index++) {
                insertNamed(db, "items", "room_id", roomId, room[index]);
            }
        }
    }

    private static String[] args(long id) {
        return new String[]{Long.toString(id)};
    }

    private static IllegalArgumentException missing() {
        return new IllegalArgumentException("RECORD_NOT_FOUND");
    }

    public static final class Property {
        public final long id;
        public final String alias, address, inDate, outDate;

        public Property(long id, String alias, String address, String inDate, String outDate) {
            this.id = id;
            this.alias = alias;
            this.address = address;
            this.inDate = inDate;
            this.outDate = outDate;
        }
    }

    public static final class Room {
        public final long id;
        public final String name;

        public Room(long id, String name) {
            this.id = id;
            this.name = name;
        }
    }

    public static final class Item {
        public final long id;
        public final String name;

        public Item(long id, String name) {
            this.id = id;
            this.name = name;
        }
    }

    public static final class Inspection {
        public final String status, note;

        public Inspection(String status, String note) {
            this.status = status;
            this.note = note;
        }
    }
}
