package com.factory.jumpup;
import android.app.Activity;
import android.view.View;
import android.webkit.WebView;
import android.widget.FrameLayout;

/** Standard build: no SDK, no network permissions, no WebView bridge. */
final class RewardAds {
    private final FrameLayout root;
    private final ScreenInsets screenInsets;
    RewardAds(Activity activity, WebView web) {
        root = new FrameLayout(activity);
        root.setBackgroundColor(0xFF101333);
        root.addView(web,new FrameLayout.LayoutParams(-1,-1));
        screenInsets = new ScreenInsets(activity,root,web,(top,ime) -> {});
    }
    View contentView() { return root; }
    void refreshInsets() { screenInsets.refresh(); }
    void pause() {}
    void resume() {}
    void focus() {}
    void destroy() {}
}
