package com.unitkit.converter;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;

import java.io.FileOutputStream;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

/** Run only on a clean test emulator. Captures the full display, including system bars. */
public final class StoreScreenshots extends Instrumentation {
    @Override public void onCreate(Bundle arguments) {
        super.onCreate(arguments);
        start();
    }

    @Override public void onStart() {
        Bundle report = new Bundle();
        try {
            Intent launch = new Intent(getTargetContext(), MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            Activity activity = startActivitySync(launch);
            for (String locale : new String[]{"ko-KR", "en-US"}) {
                capture(activity, locale, "01", "length", false, "1500", "1.5 km");
                capture(activity, locale, "02", "temp", true, "25", "77 °F");
                capture(activity, locale, "03", "temp", false, "25", "77 °F");
            }
            report.putString("stream", "Captured four UnitKit screenshots");
            finish(Activity.RESULT_OK, report);
        } catch (Exception error) {
            report.putString("stream", error.toString());
            finish(Activity.RESULT_CANCELED, report);
        }
    }

    private static WebView findWebView(View view) {
        if (view instanceof WebView) return (WebView) view;
        if (view instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) view;
            for (int i = 0; i < group.getChildCount(); i++) {
                WebView child = findWebView(group.getChildAt(i));
                if (child != null) return child;
            }
        }
        return null;
    }

    private void capture(Activity activity, String locale, String number, String category,
                         boolean dark, String amount, String expected) throws Exception {
        String name = locale + "-" + number + ".png";
        String lang = locale.substring(0, 2);
        String script = "(() => {"
            + "if ($('converter-page').hidden) $('settings-back').click();"
            + "if (document.documentElement.lang !== '" + lang + "') $('lang').click();"
            + "if (document.body.classList.contains('dark') !== " + dark + ") $('theme').click();"
            + "categoryButtons.get('" + category + "').click();"
            + "$('from').selectedIndex = 0; $('to').selectedIndex = 1;"
            + "$('to').dispatchEvent(new Event('change'));"
            + "$('amount').value = '" + amount + "';"
            + "$('amount').dispatchEvent(new Event('input'));"
            + "return document.documentElement.lang === '" + lang + "'"
            + " && $('result').textContent === '" + expected + "';"
            + "})()";
        long deadline = SystemClock.elapsedRealtime() + 30000;
        while (true) {
            CompletableFuture<Boolean> ready = new CompletableFuture<>();
            runOnMainSync(() -> {
                WebView web = findWebView(activity.getWindow().getDecorView());
                if (web == null || !web.hasWindowFocus() || web.getProgress() < 100) {
                    ready.complete(false);
                    return;
                }
                web.evaluateJavascript(script, result -> {
                    if (!"true".equals(result)) {
                        ready.complete(false);
                        return;
                    }
                    web.postVisualStateCallback(0, new WebView.VisualStateCallback() {
                        @Override public void onComplete(long requestId) {
                            web.postOnAnimation(() -> web.postOnAnimation(() -> ready.complete(true)));
                        }
                    });
                });
            });
            if (ready.get(5, TimeUnit.SECONDS)) break;
            if (SystemClock.elapsedRealtime() > deadline) throw new IllegalStateException(name);
            SystemClock.sleep(200);
        }
        // JS completion can precede the WebView compositor by several frames.
        CompletableFuture<Void> painted = new CompletableFuture<>();
        runOnMainSync(() -> {
            WebView web = findWebView(activity.getWindow().getDecorView());
            web.postVisualStateCallback(1, new WebView.VisualStateCallback() {
                @Override public void onComplete(long requestId) {
                    web.postOnAnimation(() -> web.postOnAnimation(() -> painted.complete(null)));
                }
            });
        });
        painted.get(10, TimeUnit.SECONDS);
        if (number.equals("03")) {
            runOnMainSync(() -> findWebView(activity.getWindow().getDecorView())
                .evaluateJavascript("$('settings-open').click()", null));
        }
        getUiAutomation().waitForIdle(500, 10000);
        SystemClock.sleep(1500);
        Bitmap screen = getUiAutomation().takeScreenshot();
        if (screen == null) throw new IllegalStateException("No screenshot for " + name);
        try (FileOutputStream out = getTargetContext().openFileOutput(name, 0)) {
            if (!screen.compress(Bitmap.CompressFormat.PNG, 100, out)) {
                throw new IllegalStateException("Cannot encode " + name);
            }
        } finally {
            screen.recycle();
        }
    }
}
