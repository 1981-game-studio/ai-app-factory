package com.unitkit.converter;

import android.view.View;
import android.view.Window;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import java.util.function.Consumer;

/** Apply safe areas once at the outermost content root, including the ad slot. */
final class UnitKitWindowInsets {
    private UnitKitWindowInsets() {}

    static void enable(Window window) {
        WindowCompat.enableEdgeToEdge(window);
    }

    static void attach(View root, Consumer<Boolean> onKeyboardVisibility) {
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            Insets safe = insets.getInsets(WindowInsetsCompat.Type.systemBars()
                    | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
            onKeyboardVisibility.accept(insets.isVisible(WindowInsetsCompat.Type.ime()));
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(root);
    }
}
