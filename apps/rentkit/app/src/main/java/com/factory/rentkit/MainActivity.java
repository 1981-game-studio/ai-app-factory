package com.factory.rentkit;

import android.annotation.TargetApi;
import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.os.Build;
import android.graphics.Insets;
import android.text.InputFilter;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

public final class MainActivity extends Activity {
    private static final String HOME = "home", PROPERTY = "property", ROOM = "room",
            ITEM = "item", PROPERTY_FORM = "propertyForm", ROOM_FORM = "roomForm",
            ITEM_FORM = "itemForm", INSPECTION_FORM = "inspectionForm";
    private static final String[] STATUSES = {"UNCHECKED", "GOOD", "DEFECT", "NA"};
    private static final int[] STATUS_LABELS = {R.string.unchecked, R.string.good, R.string.defect, R.string.not_applicable};
    private RentRepository repository;
    private String screen = HOME, phase = "IN";
    private long propertyId, roomId, itemId, editId;
    private LinearLayout content;
    private EditText[] fields = new EditText[0];
    private RadioGroup radio;
    private Bundle restoredDraft;
    private BackApi33 predictiveBack;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setDecorFitsSystemWindows(false);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        if (state != null) {
            screen = state.getString("screen", HOME);
            propertyId = state.getLong("property");
            roomId = state.getLong("room");
            itemId = state.getLong("item");
            editId = state.getLong("edit");
            phase = state.getString("phase", "IN");
            restoredDraft = state.getBundle("draft");
        }
        openRepository();
    }

    private void openRepository() {
        try {
            repository = new RentRepository(this);
            render();
        } catch (RuntimeException ex) {
            if (repository != null) repository.close();
            repository = null;
            updateBackRegistration();
            layout();
            heading(getString(R.string.app_name));
            message(R.string.operation_failed);
            button(R.string.retry, this::openRepository);
        }
    }

    @Override protected void onDestroy() {
        if (Build.VERSION.SDK_INT >= 33 && predictiveBack != null) {
            predictiveBack.unregister();
            predictiveBack = null;
        }
        if (repository != null) repository.close();
        super.onDestroy();
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        state.putString("screen", screen);
        state.putLong("property", propertyId);
        state.putLong("room", roomId);
        state.putLong("item", itemId);
        state.putLong("edit", editId);
        state.putString("phase", phase);
        if (isForm()) {
            Bundle draft = restoredDraft != null ? new Bundle(restoredDraft) : new Bundle();
            for (int i = 0; i < fields.length; i++) draft.putString("field" + i, text(fields[i]));
            if (radio != null) draft.putInt("status", selectedStatusIndex());
            state.putBundle("draft", draft);
        }
    }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }

    private void execute(Runnable action) {
        try { action.run(); }
        catch (RuntimeException ex) {
            new AlertDialog.Builder(this).setMessage(R.string.operation_failed)
                    .setPositiveButton(android.R.string.ok, null).show();
        }
    }

    private void go(String target) {
        screen = target;
        restoredDraft = null;
        render();
    }

    private void layout() {
        fields = new EditText[0];
        radio = null;
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setOnApplyWindowInsetsListener((view, insets) -> {
            Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            Insets ime = insets.getInsets(WindowInsets.Type.ime());
            view.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
            return insets;
        });
        content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        content.setPadding(dp(16), dp(16), dp(16), dp(24));
        scroll.addView(content, new ScrollView.LayoutParams(-1, -2));
        setContentView(scroll);
        scroll.requestApplyInsets();
    }

    private TextView message(String value) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(16);
        view.setPadding(0, dp(6), 0, dp(6));
        content.addView(view, new LinearLayout.LayoutParams(-1, -2));
        return view;
    }

    private void message(int id) { message(getString(id)); }

    private void heading(String title) {
        TextView view = message(title);
        view.setTextSize(24);
        view.setTypeface(null, android.graphics.Typeface.BOLD);
        view.setAccessibilityHeading(true);
    }

    private void section(int id) {
        TextView view = message(getString(id));
        view.setTextSize(19);
        view.setTypeface(null, android.graphics.Typeface.BOLD);
        view.setAccessibilityHeading(true);
    }

    private void button(String label, Runnable action) {
        Button view = new Button(this);
        view.setText(label);
        view.setAllCaps(false);
        view.setMinHeight(dp(48));
        view.setMinimumHeight(dp(48));
        view.setGravity(Gravity.CENTER);
        content.addView(view, new LinearLayout.LayoutParams(-1, -2));
        view.setOnClickListener(v -> execute(action));
    }

    private void button(int id, Runnable action) { button(getString(id), action); }

    private EditText input(int title, String initial, boolean multiline, int index) {
        TextView label = message(getString(title));
        EditText input = new EditText(this);
        input.setId(View.generateViewId());
        label.setLabelFor(input.getId());
        input.setInputType(InputType.TYPE_CLASS_TEXT | (multiline ? InputType.TYPE_TEXT_FLAG_MULTI_LINE : 0));
        input.setSingleLine(!multiline);
        if (multiline) { input.setMinLines(3); input.setGravity(Gravity.TOP | Gravity.START); }
        input.setMinHeight(dp(48));
        final int limit;
        if (title == R.string.address) limit = RentValidation.ADDRESS_LIMIT;
        else if (title == R.string.move_in_date || title == R.string.move_out_date) limit = 10;
        else if (title == R.string.note) limit = RentValidation.NOTE_LIMIT;
        else limit = RentValidation.NAME_LIMIT;
        input.setFilters(new InputFilter[]{(source, start, end, dest, dstart, dend) -> {
            int remaining = limit - Character.codePointCount(dest, 0, dstart)
                    - Character.codePointCount(dest, dend, dest.length());
            if (Character.codePointCount(source, start, end) <= remaining) return null;
            if (remaining <= 0) return "";
            int allowedEnd = start;
            for (int i = 0; i < remaining && allowedEnd < end; i++) {
                char c = source.charAt(allowedEnd++);
                if (Character.isHighSurrogate(c) && allowedEnd < end
                        && Character.isLowSurrogate(source.charAt(allowedEnd))) allowedEnd++;
            }
            return source.subSequence(start, allowedEnd);
        }});
        input.setText(restoredDraft == null ? initial : restoredDraft.getString("field" + index, initial));
        content.addView(input, new LinearLayout.LayoutParams(-1, -2));
        return input;
    }

    private static String text(EditText input) { return input.getText().toString(); }

    private void render() {
        layout();
        switch (screen) {
            case HOME: showHome(); break;
            case PROPERTY: showProperty(); break;
            case ROOM: showRoom(); break;
            case ITEM: showItem(); break;
            case PROPERTY_FORM: showPropertyForm(); break;
            case ROOM_FORM: showRoomForm(); break;
            case ITEM_FORM: showItemForm(); break;
            case INSPECTION_FORM: showInspectionForm(); break;
            default: go(HOME);
        }
        restoredDraft = null;
        updateBackRegistration();
    }

    private RentRepository.Property property(long id) {
        for (RentRepository.Property p : repository.properties()) if (p.id == id) return p;
        return null;
    }

    private RentRepository.Room room(long id) {
        for (RentRepository.Room r : repository.rooms(propertyId)) if (r.id == id) return r;
        return null;
    }

    private RentRepository.Item item(long id) {
        for (RentRepository.Item i : repository.items(roomId)) if (i.id == id) return i;
        return null;
    }

    private void showHome() {
        heading(getString(R.string.app_name));
        message(R.string.privacy);
        button(R.string.add_property, () -> { editId = 0; go(PROPERTY_FORM); });
        section(R.string.properties);
        boolean empty = true;
        for (RentRepository.Property p : repository.properties()) {
            empty = false;
            button(p.alias, () -> { propertyId = p.id; roomId = itemId = 0; go(PROPERTY); });
        }
        if (empty) message(R.string.empty_properties);
    }

    private void showProperty() {
        RentRepository.Property p = property(propertyId);
        if (p == null) { go(HOME); return; }
        heading(p.alias);
        if (!p.address.isEmpty()) message(p.address);
        if (!p.inDate.isEmpty()) message(getString(R.string.move_in_value, p.inDate));
        if (!p.outDate.isEmpty()) message(getString(R.string.move_out_value, p.outDate));
        button(R.string.back_home, () -> go(HOME));
        button(R.string.edit_property, () -> { editId = propertyId; go(PROPERTY_FORM); });
        button(R.string.delete_property, () -> confirm(R.string.delete_property_warning, () -> {
            repository.deleteProperty(propertyId); propertyId = roomId = itemId = 0; go(HOME);
        }));
        section(R.string.rooms);
        boolean empty = true;
        for (RentRepository.Room r : repository.rooms(propertyId)) {
            empty = false;
            button(r.name, () -> { roomId = r.id; itemId = 0; go(ROOM); });
        }
        if (empty) message(R.string.empty_rooms);
        button(R.string.add_room, () -> { editId = 0; go(ROOM_FORM); });
    }

    private void showRoom() {
        RentRepository.Room r = room(roomId);
        if (r == null) { go(PROPERTY); return; }
        heading(r.name);
        button(R.string.back_property, () -> go(PROPERTY));
        button(R.string.rename_room, () -> { editId = roomId; go(ROOM_FORM); });
        button(R.string.delete_room, () -> confirm(R.string.delete_room_warning, () -> {
            repository.deleteRoom(roomId); roomId = itemId = 0; go(PROPERTY);
        }));
        section(R.string.items);
        boolean empty = true;
        for (RentRepository.Item i : repository.items(roomId)) {
            empty = false;
            button(i.name, () -> { itemId = i.id; go(ITEM); });
        }
        if (empty) message(R.string.empty_items);
        button(R.string.add_item, () -> { editId = 0; go(ITEM_FORM); });
    }

    private void showItem() {
        RentRepository.Item i = item(itemId);
        if (i == null) { go(ROOM); return; }
        heading(i.name);
        button(R.string.back_room, () -> go(ROOM));
        button(R.string.rename_item, () -> { editId = itemId; go(ITEM_FORM); });
        button(R.string.delete_item, () -> confirm(R.string.delete_item_warning, () -> {
            repository.deleteItem(itemId); itemId = 0; go(ROOM);
        }));
        showInspection("IN", R.string.move_in, R.string.edit_move_in);
        showInspection("OUT", R.string.move_out, R.string.edit_move_out);
    }

    private void showInspection(String type, int title, int editLabel) {
        section(title);
        RentRepository.Inspection inspection = repository.inspection(itemId, type);
        String status = inspection == null ? "UNCHECKED" : inspection.status;
        String note = inspection == null ? "" : inspection.note;
        message(getString(R.string.status_value, getString(STATUS_LABELS[statusIndex(status)])));
        if (!note.isEmpty()) message(note);
        else message(R.string.no_note);
        button(editLabel, () -> { phase = type; go(INSPECTION_FORM); });
    }

    private void showPropertyForm() {
        RentRepository.Property p = editId == 0 ? null : property(editId);
        if (editId != 0 && p == null) { go(HOME); return; }
        heading(getString(editId == 0 ? R.string.add_property : R.string.edit_property));
        fields = new EditText[]{
            input(R.string.alias, p == null ? "" : p.alias, false, 0),
            input(R.string.address, p == null ? "" : p.address, false, 1),
            input(R.string.move_in_date, p == null ? "" : p.inDate, false, 2),
            input(R.string.move_out_date, p == null ? "" : p.outDate, false, 3)
        };
        button(R.string.save, () -> {
            String alias = text(fields[0]).trim(), address = text(fields[1]).trim();
            String in = text(fields[2]).trim(), out = text(fields[3]).trim();
            if (alias.isEmpty()) { invalid(fields[0], R.string.required_name); return; }
            if (!validDate(in)) { invalid(fields[2], R.string.invalid_date); return; }
            if (!validDate(out)) { invalid(fields[3], R.string.invalid_date); return; }
            if (!in.isEmpty() && !out.isEmpty() && LocalDate.parse(out).isBefore(LocalDate.parse(in))) {
                invalid(fields[3], R.string.invalid_order); return;
            }
            if (editId == 0) propertyId = repository.addProperty(alias, address, in, out);
            else repository.updateProperty(editId, alias, address, in, out);
            saved(PROPERTY);
        });
        button(R.string.cancel, this::cancelForm);
    }

    private static boolean validDate(String value) {
        if (value.isEmpty()) return true;
        if (!value.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}") || value.startsWith("0000-")) return false;
        try { LocalDate.parse(value); return true; }
        catch (DateTimeParseException e) { return false; }
    }

    private void invalid(EditText field, int label) {
        field.setError(getString(label));
        field.requestFocus();
    }

    private void showRoomForm() {
        RentRepository.Room r = editId == 0 ? null : room(editId);
        if (editId != 0 && r == null) { go(PROPERTY); return; }
        heading(getString(editId == 0 ? R.string.add_room : R.string.rename_room));
        fields = new EditText[]{input(R.string.room_name, r == null ? "" : r.name, false, 0)};
        message(R.string.room_example);
        button(R.string.save, () -> {
            String name = text(fields[0]).trim();
            if (name.isEmpty()) { invalid(fields[0], R.string.required_name); return; }
            if (editId == 0) roomId = repository.addRoom(propertyId, name);
            else repository.renameRoom(editId, name);
            saved(ROOM);
        });
        button(R.string.cancel, this::cancelForm);
    }

    private void showItemForm() {
        RentRepository.Item i = editId == 0 ? null : item(editId);
        if (editId != 0 && i == null) { go(ROOM); return; }
        heading(getString(editId == 0 ? R.string.add_item : R.string.rename_item));
        fields = new EditText[]{input(R.string.item_name, i == null ? "" : i.name, false, 0)};
        message(R.string.item_example);
        button(R.string.save, () -> {
            String name = text(fields[0]).trim();
            if (name.isEmpty()) { invalid(fields[0], R.string.required_name); return; }
            if (editId == 0) itemId = repository.addItem(roomId, name);
            else repository.renameItem(editId, name);
            saved(ITEM);
        });
        button(R.string.cancel, this::cancelForm);
    }

    private static int statusIndex(String value) {
        for (int i = 0; i < STATUSES.length; i++) if (STATUSES[i].equals(value)) return i;
        return 0;
    }

    private void showInspectionForm() {
        heading(getString("IN".equals(phase) ? R.string.edit_move_in : R.string.edit_move_out));
        RentRepository.Inspection record = repository.inspection(itemId, phase);
        message(R.string.condition);
        radio = new RadioGroup(this);
        radio.setOrientation(RadioGroup.VERTICAL);
        for (int i = 0; i < STATUSES.length; i++) {
            RadioButton v = new RadioButton(this);
            v.setId(View.generateViewId());
            v.setText(STATUS_LABELS[i]);
            v.setMinHeight(dp(48));
            radio.addView(v, new RadioGroup.LayoutParams(-1, -2));
        }
        int selected = statusIndex(record == null ? "UNCHECKED" : record.status);
        int index = restoredDraft == null ? selected : restoredDraft.getInt("status", selected);
        if (index < 0 || index >= STATUSES.length) index = selected;
        radio.check(radio.getChildAt(index).getId());
        content.addView(radio, new LinearLayout.LayoutParams(-1, -2));
        fields = new EditText[]{input(R.string.note, record == null ? "" : record.note, true, 0)};
        button(R.string.save, () -> {
            int selectedStatus = selectedStatusIndex();
            if (selectedStatus < 0 || selectedStatus >= STATUSES.length) return;
            repository.saveInspection(itemId, phase, STATUSES[selectedStatus], text(fields[0]));
            saved(ITEM);
        });
        button(R.string.cancel, this::cancelForm);
    }

    private int selectedStatusIndex() {
        for (int i = 0; i < radio.getChildCount(); i++) {
            if (radio.getChildAt(i).getId() == radio.getCheckedRadioButtonId()) return i;
        }
        return -1;
    }

    private boolean isForm() {
        return PROPERTY_FORM.equals(screen) || ROOM_FORM.equals(screen)
                || ITEM_FORM.equals(screen) || INSPECTION_FORM.equals(screen);
    }

    private void saved(String target) {
        Toast.makeText(this, R.string.saved, Toast.LENGTH_SHORT).show();
        editId = 0;
        go(target);
    }

    private void confirm(int warning, Runnable action) {
        new AlertDialog.Builder(this).setMessage(warning)
                .setNegativeButton(R.string.cancel, null)
                .setPositiveButton(R.string.delete, (dialog, which) -> execute(action)).show();
    }

    private String formParent() {
        switch (screen) {
            case PROPERTY_FORM: return editId == 0 ? HOME : PROPERTY;
            case ROOM_FORM: return editId == 0 ? PROPERTY : ROOM;
            case ITEM_FORM: return editId == 0 ? ROOM : ITEM;
            default: return ITEM;
        }
    }

    private void cancelForm() {
        new AlertDialog.Builder(this).setMessage(R.string.discard_warning)
                .setNegativeButton(R.string.keep_editing, null)
                .setPositiveButton(R.string.discard, (dialog, which) -> execute(() -> go(formParent()))).show();
    }

    private void updateBackRegistration() {
        if (Build.VERSION.SDK_INT < 33) return;
        // The platform handles back-to-home and predictive animation on the root screen.
        if (repository == null || HOME.equals(screen)) {
            if (predictiveBack != null) {
                predictiveBack.unregister();
                predictiveBack = null;
            }
        } else if (predictiveBack == null) {
            predictiveBack = new BackApi33(this, this::navigateBack);
        }
    }

    @TargetApi(33)
    private static final class BackApi33 {
        private final android.window.OnBackInvokedDispatcher dispatcher;
        private final android.window.OnBackInvokedCallback callback;

        BackApi33(Activity activity, Runnable action) {
            dispatcher = activity.getOnBackInvokedDispatcher();
            callback = action::run;
            dispatcher.registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, callback);
        }

        void unregister() {
            dispatcher.unregisterOnBackInvokedCallback(callback);
        }
    }

    @Override public void onBackPressed() {
        navigateBack();
    }

    private void navigateBack() {
        execute(() -> {
            if (repository == null) { finish(); return; }
            if (isForm()) { cancelForm(); return; }
            switch (screen) {
                case PROPERTY: go(HOME); break;
                case ROOM: go(PROPERTY); break;
                case ITEM: go(ROOM); break;
                default: super.onBackPressed();
            }
        });
    }
}
