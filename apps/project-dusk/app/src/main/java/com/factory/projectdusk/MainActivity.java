package com.factory.projectdusk;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.KeyEvent;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/** Hosts only this APK's static, allowlisted game files at a synthetic HTTPS origin. */
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String PAGE = "https://" + HOST + "/assets/index.html";
    private static final int BACKGROUND = Color.rgb(16, 25, 26);
    private WebView web;
    private boolean backPending;

    // No filesystem input, native bridge, or remote resources. List individual packed files.
    private static String mediaType(String path) {
        switch (path) {
            case "/assets/index.html": return "text/html";
            case "/assets/styles.css": return "text/css";
            case "/assets/game/engine.mjs":
            case "/assets/game/clock.mjs":
            case "/assets/game/input.mjs":
            case "/assets/game/render.mjs":
            case "/assets/game/ui.mjs": return "text/javascript";
            default: return null;
        }
    }

    private static Map<String, String> headers() {
        Map<String, String> result = new HashMap<>();
        result.put("Cache-Control", "no-store");
        result.put("X-Content-Type-Options", "nosniff");
        result.put("Cross-Origin-Resource-Policy", "same-origin");
        result.put("Content-Security-Policy",
                "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; "
                + "connect-src 'none'; object-src 'none'; base-uri 'none'; "
                + "frame-ancestors 'none'; form-action 'none'");
        return result;
    }

    private static WebResourceResponse rejected(int status, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", status, reason, headers(),
                new ByteArrayInputStream(reason.getBytes(StandardCharsets.UTF_8)));
    }

    private WebResourceResponse localResponse(WebResourceRequest request) {
        Uri url = request.getUrl();
        String path = url.getEncodedPath();
        if (!"GET".equals(request.getMethod()) || !"https".equals(url.getScheme())
                || !HOST.equals(url.getEncodedAuthority()) || url.getEncodedQuery() != null
                || url.getEncodedFragment() != null || path == null) {
            return rejected(403, "Forbidden");
        }
        String mime = mediaType(path);
        if (mime == null || (request.isForMainFrame() && !"/assets/index.html".equals(path))) {
            return rejected(404, "Not Found");
        }
        try {
            // Path is an exact allowlist member, never an arbitrarily decoded URI.
            return new WebResourceResponse(mime, "UTF-8", 200, "OK", headers(),
                    getAssets().open(path.substring("/assets/".length())));
        } catch (IOException e) {
            return rejected(404, "Not Found");
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    @SuppressWarnings("deprecation")
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        WebView.setWebContentsDebuggingEnabled(false);
        web = new WebView(this);
        web.setBackgroundColor(BACKGROUND);
        WebSettings settings = web.getSettings();
        // Script execution is restricted to allowlisted APK modules and a restrictive CSP.
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(
                    WebView view, WebResourceRequest request) {
                return localResponse(request);
            }
            @Override public boolean shouldOverrideUrlLoading(
                    WebView view, WebResourceRequest request) {
                // The activity itself loads the only allowed top-level document.
                return true;
            }
        });
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(BACKGROUND);
        root.addView(web, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        installInsets(root);
        setContentView(root);
        root.requestApplyInsets();
        web.loadUrl(PAGE);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
    }

    @SuppressWarnings("deprecation")
    private void installInsets(FrameLayout root) {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            }
            int left = insets.getSystemWindowInsetLeft();
            int top = insets.getSystemWindowInsetTop();
            int right = insets.getSystemWindowInsetRight();
            int bottom = insets.getSystemWindowInsetBottom();
            if (Build.VERSION.SDK_INT >= 28 && insets.getDisplayCutout() != null) {
                left = Math.max(left, insets.getDisplayCutout().getSafeInsetLeft());
                top = Math.max(top, insets.getDisplayCutout().getSafeInsetTop());
                right = Math.max(right, insets.getDisplayCutout().getSafeInsetRight());
                bottom = Math.max(bottom, insets.getDisplayCutout().getSafeInsetBottom());
            }
            view.setPadding(left, top, right, bottom);
            return insets.consumeSystemWindowInsets();
        });
    }

    private void pauseGame() {
        if (web != null) {
            web.evaluateJavascript("if(typeof window.duskPause==='function')window.duskPause()", null);
        }
    }

    private void handleBack() {
        if (web == null) { finish(); return; }
        if (backPending) return;
        backPending = true;
        web.evaluateJavascript("typeof window.duskBack==='function'&&window.duskBack()", handled -> {
            backPending = false;
            if (!"true".equals(handled) && !isFinishing() && !isDestroyed()) finish();
        });
    }

    // API 24–32: track the hardware/system Back key, respecting canceled gestures.
    // API 33+ uses the OnBackInvokedDispatcher registered above instead.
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
        pauseGame();
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        // Never auto-resume simulation; the UI requires deliberate user action.
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (!hasFocus) pauseGame();
    }

    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        pauseGame();
        // WebView is retained for fold/resize changes. Root's inset and CSS sizes reflow.
    }

    @Override protected void onDestroy() {
        if (web != null) {
            if (web.getParent() instanceof FrameLayout) {
                ((FrameLayout) web.getParent()).removeView(web);
            }
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
