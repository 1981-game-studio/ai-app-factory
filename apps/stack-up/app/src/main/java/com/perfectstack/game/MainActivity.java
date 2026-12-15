package com.perfectstack.game;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.graphics.Color;
import android.graphics.Insets;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.window.OnBackInvokedDispatcher;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebSettings;

public final class MainActivity extends Activity {
    private WebView web;
    private RewardAds rewardAds;
    private int safeTopPx;
    private boolean pageReady, backPending;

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
            @Override public void onPageFinished(WebView view, String url) {
                if ("file:///android_asset/index.html".equals(url)) {
                    pageReady = true;
                    publishSafeTop();
                }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
        });
        rewardAds = new RewardAds(this, web);
        setContentView(rewardAds.contentView());
        configureInsets(rewardAds.contentView());
        web.loadUrl("file:///android_asset/index.html");
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleGameBack);
        }
    }

    // Draw the game behind the status bar. Keep side cutouts and the navigation
    // bar outside the native content (including the separate test-ad footer).
    private void configureInsets(View content) {
        if (Build.VERSION.SDK_INT < 30) return;
        getWindow().setDecorFitsSystemWindows(false);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        WindowInsetsController controller = getWindow().getInsetsController();
        if (controller != null) {
            controller.setSystemBarsAppearance(0, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
        }
        content.setOnApplyWindowInsetsListener((v, insets) -> {
            Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(safe.left, 0, safe.right, safe.bottom);
            safeTopPx = (int) Math.ceil(safe.top / getResources().getDisplayMetrics().density);
            publishSafeTop();
            if (rewardAds != null) rewardAds.onInsets(insets.isVisible(WindowInsets.Type.ime()), safe.top);
            return WindowInsets.CONSUMED;
        });
        content.requestApplyInsets();
    }

    private void publishSafeTop() {
        if (web != null && pageReady) {
            web.evaluateJavascript("window.stackUpSafeTop&&window.stackUpSafeTop(" + safeTopPx + ")", null);
        }
    }

    @Override protected void onPause() {
        if (rewardAds != null) rewardAds.pause();
        super.onPause();
        suspendGame();
        web.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        if (rewardAds != null) rewardAds.resume();
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (!focused) suspendGame();
        if (rewardAds != null) {
            if (focused) rewardAds.focus(); else rewardAds.blur();
        }
    }

    private void suspendGame() {
        if (web != null && pageReady) {
            web.evaluateJavascript("window.stackUpSuspend&&window.stackUpSuspend()", null);
        }
    }

    // API 33+ dispatches through the registered OnBackInvokedCallback.
    // This override exists only for API 24–32, where that API is unavailable.
    @SuppressLint("GestureBackNavigation")
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (Build.VERSION.SDK_INT < 33) handleGameBack();
    }

    private void handleGameBack() {
        if (backPending || isFinishing() || isDestroyed()) return;
        if (web == null || !pageReady) { finish(); return; }
        backPending = true;
        web.evaluateJavascript("window.stackUpBack?window.stackUpBack():false", value -> {
            backPending = false;
            if ("false".equals(value) && !isFinishing() && !isDestroyed()) finish();
        });
    }

    @Override protected void onDestroy() {
        if (rewardAds != null) { rewardAds.destroy(); rewardAds = null; }
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}
