package com.factory.railrelease;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebSettings;

public final class MainActivity extends Activity {
    private WebView web;
    private RewardAds rewardAds;

    @SuppressLint("SetJavaScriptEnabled")
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
        });
        rewardAds = new RewardAds(this, web);
        setContentView(rewardAds.contentView());
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override protected void onPause() {
        if (rewardAds != null) rewardAds.pause();
        super.onPause();
        web.evaluateJavascript("if(state==='play') document.getElementById('pauseBtn').click()", null);
        web.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        if (rewardAds != null) rewardAds.resume();
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused && rewardAds != null) rewardAds.focus();
    }

    @Override protected void onDestroy() {
        if (rewardAds != null) { rewardAds.destroy(); rewardAds = null; }
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}
