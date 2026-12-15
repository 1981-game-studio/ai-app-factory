package com.perfectstack.game;
import android.app.Activity;
import android.view.View;
import android.webkit.WebView;
import android.widget.FrameLayout;

/** Standard build: no SDK, no network permissions, no WebView bridge. */
final class RewardAds {
    private final FrameLayout root;
    RewardAds(Activity activity, WebView web) {
        root = new FrameLayout(activity);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
    }
    View contentView() { return root; }
    void onInsets(boolean keyboardVisible, int top) {}
    void pause() {}
    void resume() {}
    void focus() {}
    void blur() {}
    void destroy() {}
}
