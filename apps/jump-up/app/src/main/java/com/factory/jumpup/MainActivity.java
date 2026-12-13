package com.factory.jumpup;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.view.KeyEvent;
import android.window.OnBackInvokedDispatcher;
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
        web.setBackgroundColor(0xFF101333);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView view, String url) {
                if (rewardAds != null) rewardAds.refreshInsets();
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
        });
        rewardAds = new RewardAds(this, web);
        setContentView(rewardAds.contentView());
        web.loadUrl("file:///android_asset/index.html");
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
    }

    private void handleBack() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("typeof window.jumpUpBack === 'function' && window.jumpUpBack()", handled -> {
            if (!"true".equals(handled) && !isFinishing() && !isDestroyed()) finish();
        });
    }

    // Android 24–32 dispatch Back as a key; API 33+ uses the registered callback.
    @Override public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (Build.VERSION.SDK_INT < 33 && keyCode == KeyEvent.KEYCODE_BACK) {
            if (event.getRepeatCount() == 0) event.startTracking();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override public boolean onKeyUp(int keyCode, KeyEvent event) {
        if (Build.VERSION.SDK_INT < 33 && keyCode == KeyEvent.KEYCODE_BACK) {
            if (event.isTracking() && !event.isCanceled()) handleBack();
            return true;
        }
        return super.onKeyUp(keyCode, event);
    }

    @Override protected void onPause() {
        if (rewardAds != null) rewardAds.pause();
        super.onPause();
        web.evaluateJavascript("if(window.jumpUpAudioActive) window.jumpUpAudioActive(false); if(state==='play') document.getElementById('pauseBtn').click()", null);
        web.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) { web.onResume(); web.evaluateJavascript("if(window.jumpUpAudioActive) window.jumpUpAudioActive(true)", null); }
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
