package com.perfectstack.game;
import android.app.Activity;
import android.view.View;
import android.webkit.WebView;

/** Standard build: no SDK, no network permissions, no WebView bridge. */
final class RewardAds {
    private final WebView web;
    RewardAds(Activity activity, WebView web) { this.web = web; }
    View contentView() { return web; }
    void onInsets(boolean keyboardVisible, int top) {}
    void pause() {}
    void resume() {}
    void focus() {}
    void destroy() {}
}
