import com.factory.passportkit.ExportWrite;
import java.io.*;
import java.util.*;

public class ExportWriteTest {
    private static void check(boolean value) { if (!value) throw new AssertionError(); }
    public static void main(String[] args) throws IOException {
        byte[] image = {1, 2, 3, 4};
        List<String> events = new ArrayList<>();
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ExportWrite.complete(image, () -> {
            events.add("open");
            return new FilterOutputStream(bytes) {
                @Override public void flush() { events.add("flush"); }
                @Override public void close() { events.add("close"); }
            };
        }, () -> events.add("publish"), () -> events.add("cleanup"));
        check(Arrays.equals(image, bytes.toByteArray()));
        check(events.equals(List.of("open", "flush", "close", "publish")));

        for (String stage : List.of("empty", "null", "open", "write", "flush", "close", "publish", "runtime")) {
            List<String> calls = new ArrayList<>();
            try {
                ExportWrite.complete(stage.equals("empty") ? new byte[0] : image, () -> {
                    calls.add("open");
                    if (stage.equals("null")) return null;
                    if (stage.equals("open")) throw new IOException("open");
                    if (stage.equals("runtime")) throw new SecurityException("denied");
                    return new OutputStream() {
                        @Override public void write(int value) throws IOException {
                            if (stage.equals("write")) throw new IOException("write");
                        }
                        @Override public void flush() throws IOException {
                            if (stage.equals("flush")) throw new IOException("flush");
                        }
                        @Override public void close() throws IOException {
                            if (stage.equals("close")) throw new IOException("close");
                        }
                    };
                }, () -> {
                    calls.add("publish");
                    if (stage.equals("publish")) throw new IOException("publish");
                }, () -> calls.add("cleanup"));
                throw new AssertionError("false success: " + stage);
            } catch (IOException | SecurityException expected) {
                check(Collections.frequency(calls, "cleanup") == 1);
                check(calls.contains("publish") == stage.equals("publish"));
            }
        }
        IOException primary = new IOException("primary");
        try {
            ExportWrite.complete(image, () -> { throw primary; }, () -> {},
                    () -> { throw new IOException("cleanup"); });
            throw new AssertionError();
        } catch (IOException failure) {
            check(failure == primary && failure.getSuppressed().length == 1);
        }
        System.out.println("ExportWrite: success ordering and 9 failure/cleanup cases passed");
    }
}
