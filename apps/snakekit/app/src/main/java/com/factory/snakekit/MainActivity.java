package com.factory.snakekit;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.regex.Pattern;

public final class MainActivity extends Activity {
    private static final String LOCAL_URL = "https://appassets.androidplatform.net/assets/index.html";
    private static final String PHOTO_URL_PREFIX = "https://appassets.androidplatform.net/assets/species-photos/";
    private static final Pattern PHOTO_FILENAME = Pattern.compile("[a-z0-9-]+\\.jpg");
    private static final int SURFACE = Color.rgb(246, 248, 252);
    private WebView view;
    private BannerController banners;
    private android.speech.tts.TextToSpeech speech;
    private boolean speechReady;
    private boolean closed;
    private boolean visible;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(SURFACE);
        view = new WebView(this);
        view.setBackgroundColor(SURFACE);
        if (Build.VERSION.SDK_INT >= 29) root.setForceDarkAllowed(false);
        LinearLayout content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        root.addView(content, new FrameLayout.LayoutParams(-1, -1));
        FrameLayout bannerSlot = new FrameLayout(this);
        bannerSlot.setVisibility(View.GONE);
        content.addView(bannerSlot, new LinearLayout.LayoutParams(-1, -2));
        // Above the WebView: the bottom navigation remains stationary during ad loading.
        content.addView(view, new LinearLayout.LayoutParams(-1, 0, 1f));
        banners = new BannerController(this, content, bannerSlot);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            }
            return insets;
        });
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            getWindow().setStatusBarColor(Color.TRANSPARENT);
            getWindow().setNavigationBarColor(Color.TRANSPARENT);
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                int lightBars = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                controller.setSystemBarsAppearance(lightBars, lightBars);
            }
        } else {
            getWindow().setStatusBarColor(SURFACE);
            getWindow().setNavigationBarColor(SURFACE);
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
        if (Build.VERSION.SDK_INT >= 29) {
            getWindow().setStatusBarContrastEnforced(false);
            getWindow().setNavigationBarContrastEnforced(false);
        }
        root.requestApplyInsets();
        WebSettings s = view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        if (Build.VERSION.SDK_INT >= 33) s.setAlgorithmicDarkeningAllowed(false);
        else if (Build.VERSION.SDK_INT >= 29) s.setForceDark(WebSettings.FORCE_DARK_OFF);
        WebView.setWebContentsDebuggingEnabled(false);
        view.setWebViewClient(new WebViewClient() {
            @Override public void onPageStarted(WebView web, String url, android.graphics.Bitmap favicon) {
                // Every new document must explicitly opt in as the trusted Home tab.
                banners.setHome(false);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView web, WebResourceRequest request) {
                return !LOCAL_URL.equals(request.getUrl().toString());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView web, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (!"GET".equals(request.getMethod())) return blocked(403, "Forbidden");
                if (LOCAL_URL.equals(url)) {
                    try {
                        return new WebResourceResponse("text/html", "UTF-8", 200, "OK",
                            Collections.singletonMap("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: " + PHOTO_URL_PREFIX + "; base-uri 'none'; form-action 'none'"),
                            getAssets().open("index.html"));
                    } catch (IOException e) { return blocked(404, "Not Found"); }
                }
                // Only bundled JPEG subresources; no arbitrary asset reads or network fallback.
                if (!request.isForMainFrame() && url.startsWith(PHOTO_URL_PREFIX)) {
                    String filename = url.substring(PHOTO_URL_PREFIX.length());
                    if (PHOTO_FILENAME.matcher(filename).matches()) {
                        try {
                            return new WebResourceResponse("image/jpeg", null, 200, "OK",
                                Collections.singletonMap("X-Content-Type-Options", "nosniff"),
                                getAssets().open("species-photos/" + filename));
                        } catch (IOException e) { return blocked(404, "Not Found"); }
                    }
                }
                return blocked(403, "Forbidden");
            }
        });
        view.addJavascriptInterface(new SpeechBridge(), "SnakeSpeech");
        if (banners.isEnabled()) view.addJavascriptInterface(new AdsBridge(), "SnakeAds");
        view.loadUrl(LOCAL_URL);
    }
    private final class AdsBridge {
        @android.webkit.JavascriptInterface public void setHome(boolean home) {
            runOnUiThread(() -> {
                if (!closed && view != null && LOCAL_URL.equals(view.getUrl())) {
                    banners.setHome(home);
                }
            });
        }
    }
    private final class SpeechBridge {
        @android.webkit.JavascriptInterface public void read(String text) {
            if (text == null || text.length() > 1000) return;
            runOnUiThread(() -> speak(text));
        }
    }
    private void speak(String text) {
        if (closed || !visible) return;
        if (speech == null) {
            speech = new android.speech.tts.TextToSpeech(this, status -> runOnUiThread(() -> {
                if (closed || speech == null) return;
                if (status == android.speech.tts.TextToSpeech.SUCCESS && speech.getVoices() != null) {
                    for (android.speech.tts.Voice voice : speech.getVoices()) {
                        if (voice.getLocale().getLanguage().equals("ko") && !voice.isNetworkConnectionRequired()
                            && !voice.getFeatures().contains(android.speech.tts.TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)
                            && speech.setVoice(voice) == android.speech.tts.TextToSpeech.SUCCESS) {
                            speechReady = true; break;
                        }
                    }
                }
                if (visible) speak(text);
            }));
            return;
        }
        if (speechReady) speech.speak(text, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "snake-description");
        else android.widget.Toast.makeText(this, "기기에 한국어 오프라인 음성을 설치해 주세요.", android.widget.Toast.LENGTH_LONG).show();
    }
    @Override protected void onResume() {
        super.onResume();
        visible = true;
        if (banners != null) banners.onResume();
    }
    @Override protected void onPause() {
        visible = false;
        if (banners != null) banners.onPause();
        if (speech != null) speech.stop();
        super.onPause();
    }
    private static WebResourceResponse blocked(int code, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", code, reason,
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
    @Override protected void onDestroy() {
        closed = true;
        if (banners != null) banners.destroy();
        if (speech != null) { speech.stop(); speech.shutdown(); speech = null; }
        if (view != null) {
            view.removeJavascriptInterface("SnakeAds");
            view.removeJavascriptInterface("SnakeSpeech");
            ((android.view.ViewGroup)view.getParent()).removeView(view);
            view.destroy();
            view = null;
        }
        super.onDestroy();
    }
}
