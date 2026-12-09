package factory.core;

import android.content.ContentResolver;
import android.content.Intent;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.util.JsonReader;
import android.util.JsonToken;
import java.util.HashSet;
import java.util.Set;
import java.io.*;
import org.json.*;

/** Explicit document-picker backups. No permissions, network, or automatic upload. */
public final class LocalBackup {
    private LocalBackup() {}
    public static Intent create(String filename) {
        return new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json")
            .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE, filename);
    }
    public static Intent open() {
        return new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("application/json")
            .addCategory(Intent.CATEGORY_OPENABLE);
    }
    public static JSONObject envelope(String appId, JSONObject data) throws JSONException {
        return new JSONObject().put("appId", appId).put("schemaVersion", 1).put("data", data);
    }
    public static long integer(Object value) throws JSONException {
        if (!(value instanceof Integer) && !(value instanceof Long))
            throw new JSONException("Expected integer");
        return ((Number)value).longValue();
    }
    public static JSONObject read(ContentResolver resolver, Uri uri, String appId) throws IOException, JSONException {
        String text;
        try (InputStream in = resolver.openInputStream(uri)) {
            text = BackupStreams.read(in, BackupStreams.MAX_BYTES);
        }
        verifyJson(text);
        JSONTokener tokenizer = new JSONTokener(text);
        Object value = tokenizer.nextValue();
        if (!(value instanceof JSONObject) || tokenizer.nextClean() != 0)
            throw new JSONException("Invalid backup envelope");
        JSONObject root = (JSONObject)value;
        if (!appId.equals(root.opt("appId")) || integer(root.get("schemaVersion")) != 1)
            throw new JSONException("Wrong app or unsupported version");
        return root.getJSONObject("data");
    }
    // Validate syntax and nesting before the platform's more permissive object parser.
    private static void verifyJson(String text) throws IOException {
        try (JsonReader reader = new JsonReader(new StringReader(text))) {
            reader.setLenient(false);
            if (reader.peek() != JsonToken.BEGIN_OBJECT) throw new IOException("Expected object");
            verifyValue(reader, 0);
            if (reader.peek() != JsonToken.END_DOCUMENT) throw new IOException("Trailing data");
        }
    }
    private static void verifyValue(JsonReader reader, int depth) throws IOException {
        if (depth > 16) throw new IOException("Backup nesting too deep");
        switch (reader.peek()) {
            case BEGIN_OBJECT:
                reader.beginObject();
                Set<String> names = new HashSet<>();
                while (reader.hasNext()) {
                    if (!names.add(reader.nextName())) throw new IOException("Duplicate JSON key");
                    if (names.size() > 10000) throw new IOException("Too many JSON keys");
                    verifyValue(reader, depth + 1);
                }
                reader.endObject();
                break;
            case BEGIN_ARRAY:
                reader.beginArray();
                int count = 0;
                while (reader.hasNext()) {
                    if (++count > 100000) throw new IOException("Too many JSON values");
                    verifyValue(reader, depth + 1);
                }
                reader.endArray();
                break;
            case STRING: case NUMBER: reader.nextString(); break;
            case BOOLEAN: reader.nextBoolean(); break;
            case NULL: reader.nextNull(); break;
            default: throw new IOException("Invalid JSON token");
        }
    }
    public static void write(ContentResolver resolver, Uri uri, JSONObject envelope) throws IOException {
        try {
            byte[] bytes = BackupStreams.encode(envelope.toString(), BackupStreams.MAX_BYTES);
            try (OutputStream out = resolver.openOutputStream(uri, "wt")) {
                BackupStreams.write(out, bytes);
            }
        } catch (IOException | RuntimeException failure) {
            try { DocumentsContract.deleteDocument(resolver, uri); }
            catch (IOException | RuntimeException cleanup) {
                if (cleanup != failure) failure.addSuppressed(cleanup);
            }
            throw failure;
        }
    }
}
