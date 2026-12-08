package com.factory.passportkit;

import java.io.IOException;
import java.io.OutputStream;

/** Reports success only after a new export is written, closed and published. */
public final class ExportWrite {
    private ExportWrite() {}
    @FunctionalInterface public interface Open { OutputStream open() throws IOException; }
    @FunctionalInterface public interface Action { void run() throws IOException; }

    public static void complete(byte[] bytes, Open open, Action publish, Action cleanup) throws IOException {
        try {
            if (bytes == null || bytes.length == 0) throw new IOException("Empty export");
            try (OutputStream output = open.open()) {
                if (output == null) throw new IOException("Destination unavailable");
                output.write(bytes);
                output.flush();
            }
            publish.run();
        } catch (IOException | RuntimeException failure) {
            try {
                cleanup.run();
            } catch (IOException | RuntimeException cleanupFailure) {
                if (cleanupFailure != failure) failure.addSuppressed(cleanupFailure);
            }
            throw failure;
        }
    }
}
