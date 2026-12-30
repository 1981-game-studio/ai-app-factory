package com.factory.passportkit;

/** No Android or advertising SDK dependencies. Times use the monotonic clock. */
final class BannerPolicy {
    static boolean eligible(int stage, boolean busy, boolean capturing) {
        return !busy && !capturing && stage >= 0 && stage < 4;
    }

    private int failures;
    private long retryAt;

    void fail(long now) {
        // Throttle across navigation and pause/resume as well as within a screen.
        retryAt = now + Math.min(300_000L, 60_000L << Math.min(failures, 3));
        failures = Math.min(failures + 1, 3);
    }

    long remaining(long now) { return Math.max(0L, retryAt - now); }
    void reset() { failures = 0; retryAt = 0; }
}
