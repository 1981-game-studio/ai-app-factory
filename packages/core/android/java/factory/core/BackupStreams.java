package factory.core;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;

/** Bounded UTF-8 backup I/O. Stream ownership stays with the caller. */
public final class BackupStreams {
    public static final int MAX_BYTES = 8 * 1024 * 1024;
    private BackupStreams() {}
    public static String read(InputStream in, int limit) throws IOException {
        if (in == null || limit < 1 || limit > MAX_BYTES) throw new IOException("Invalid input");
        ByteArrayOutputStream data = new ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        int count;
        while ((count = in.read(buffer)) != -1) {
            if (count == 0) throw new IOException("No read progress");
            if (count > limit - data.size()) throw new IOException("Backup too large");
            data.write(buffer, 0, count);
        }
        if (data.size() == 0) throw new IOException("Empty backup");
        return StandardCharsets.UTF_8.newDecoder()
                .onMalformedInput(CodingErrorAction.REPORT)
                .onUnmappableCharacter(CodingErrorAction.REPORT)
                .decode(ByteBuffer.wrap(data.toByteArray())).toString();
    }
    public static byte[] encode(String text, int limit) throws IOException {
        if (text == null || limit < 1 || limit > MAX_BYTES || text.length() > limit)
            throw new IOException("Invalid backup size");
        byte[] data = text.getBytes(StandardCharsets.UTF_8);
        if (data.length == 0 || data.length > limit) throw new IOException("Invalid backup size");
        return data;
    }
    public static void write(OutputStream out, byte[] data) throws IOException {
        if (out == null || data == null || data.length == 0 || data.length > MAX_BYTES)
            throw new IOException("Invalid destination or data");
        out.write(data);
        out.flush();
    }
}
