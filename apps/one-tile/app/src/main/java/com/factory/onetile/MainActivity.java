package com.factory.onetile;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net/";

    @Override
    @SuppressLint("SetJavaScriptEnabled") // Only bundled ES modules run, with no native bridge.
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        WebView view = new WebView(this);
        view.setFitsSystemWindows(true);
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
        setContentView(view);
        view.loadUrl(ORIGIN + "index.html");
    }
}
