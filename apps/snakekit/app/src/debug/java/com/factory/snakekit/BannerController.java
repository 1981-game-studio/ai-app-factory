package com.factory.snakekit;

import android.app.Activity;
import android.widget.FrameLayout;
import android.widget.LinearLayout;

/** Standard debug APKs contain neither ads nor their network dependency. */
final class BannerController {
    BannerController(Activity activity, LinearLayout host, FrameLayout slot) {}
    boolean isEnabled() { return false; }
    void setHome(boolean home) {}
    void onResume() {}
    void onPause() {}
    void destroy() {}
}
