package com.factory.jumpup;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.WebView;

/** Shared top-edge policy for both APK variants. No JS bridge or new permissions. */
final class ScreenInsets {
    interface Listener { void changed(int safeTop, boolean keyboard); }
    private final View root;
    private final WebView web;
    private int topCss;
    ScreenInsets(Activity activity, View root, WebView web, Listener listener) {
        this.root = root;
        this.web = web;
        if (Build.VERSION.SDK_INT >= 30) {
            activity.getWindow().setDecorFitsSystemWindows(false);
            WindowManager.LayoutParams attrs = activity.getWindow().getAttributes();
            attrs.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
            activity.getWindow().setAttributes(attrs);
            activity.getWindow().setStatusBarColor(Color.TRANSPARENT);
            activity.getWindow().setStatusBarContrastEnforced(false);
            root.setOnApplyWindowInsetsListener((v,insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                int caption = Math.min(safe.top, insets.getInsets(WindowInsets.Type.captionBar()).top);
                boolean keyboard = insets.isVisible(WindowInsets.Type.ime());
                float density = activity.getResources().getDisplayMetrics().density;
                topCss = (int)Math.ceil(Math.max(0,safe.top-caption)/density);
                // Top background is full bleed; desktop caption, sides, navigation and IME stay reserved.
                root.setPadding(safe.left,caption,safe.right,safe.bottom);
                publish();
                listener.changed(safe.top,keyboard);
                return WindowInsets.CONSUMED;
            });
            root.requestApplyInsets();
        }
    }
    private void publish() {
        // Numeric-only native-to-page data; remeasure if the safe area changes without a viewport resize.
        web.evaluateJavascript("(function(){var s=document.documentElement.style,v='"+topCss+"px';if(s.getPropertyValue('--native-top')!==v){s.setProperty('--native-top',v);window.dispatchEvent(new Event('resize'));}})()", null);
    }
    void refresh() {
        if (Build.VERSION.SDK_INT >= 30) { publish(); root.requestApplyInsets(); }
    }
}
