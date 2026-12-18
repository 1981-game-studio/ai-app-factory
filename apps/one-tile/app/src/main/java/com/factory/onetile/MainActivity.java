package com.factory.onetile;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.view.KeyEvent;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net/";

    private WebView view;

    @Override
    protected void onPause() {
        view.evaluateJavascript("window.dispatchEvent(new Event('gamepause'))", null);
        super.onPause();
    }

    private void handleBack() {
        view.evaluateJavascript(
            "document.body?.dataset.phase === 'HOME' ? 'exit' : window.dispatchEvent(new Event('gameback'))",
            result -> {
                if ("\"exit\"".equals(result)) finish();
            });
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        // Before API 33 the system delivers Back as a key sequence.
        if (Build.VERSION.SDK_INT < 33 && event.getKeyCode() == KeyEvent.KEYCODE_BACK) {
            if (event.getAction() == KeyEvent.ACTION_UP && !event.isCanceled()) {
                handleBack();
            }
            return true;
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    @SuppressLint("SetJavaScriptEnabled") // Only bundled ES modules run, with no native bridge.
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        view = new WebView(this);
        FrameLayout container = new FrameLayout(this);
        container.setFitsSystemWindows(true);
        container.addView(view);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        WebSettings settings = view.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setJavaScriptEnabled(true);
        view.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith(ORIGIN) && "GET".equals(request.getMethod())) {
                    String path = url.substring(ORIGIN.length());
                    String mime = null;
                    if ("index.html".equals(path)) mime = "text/html";
                    if ("styles.css".equals(path)) mime = "text/css";
                    if (path.matches("game/[a-z-]+[.]mjs")) mime = "text/javascript";
                    if (mime != null) {
                        try {
                            return new WebResourceResponse(mime, "UTF-8", getAssets().open(path));
                        } catch (IOException missing) {
                            // Never fall back to the network for a missing asset.
                        }
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null);
            }
        });
        setContentView(container);
        view.loadUrl(ORIGIN + "index.html");
    }
}
