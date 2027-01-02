package factory.kit;

import android.graphics.Bitmap;
import android.graphics.ColorMatrix;
import android.graphics.ColorMatrixColorFilter;
import android.graphics.ImageDecoder;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Future;
import java.util.function.IntConsumer;

import factory.ui.KitUi;

/** Keeps only the current document's thumbnails. Selection and tint never require a decode. */
final class ScanStrip extends HorizontalScrollView {
    private static final int LIMIT = 20;
    private final KitUi ui;
    private final ExecutorService worker;
    private final LinearLayout row;
    private final ColorMatrixColorFilter monochrome;
    private final List<Uri> sources = new ArrayList<>();
    private int current;
    private IntConsumer selection;
    private Future<?> pending;
    private volatile int generation;
    private boolean centerOnLayout;

    ScanStrip(KitUi ui, ExecutorService worker) {
        super(ui.context);
        this.ui = ui;
        this.worker = worker;
        ColorMatrix matrix = new ColorMatrix();
        matrix.setSaturation(0);
        monochrome = new ColorMatrixColorFilter(matrix);
        setHorizontalScrollBarEnabled(false);
        setFillViewport(true);
        row = new LinearLayout(getContext());
        row.setGravity(Gravity.CENTER);
        addView(row, new FrameLayout.LayoutParams(-2, ui.dp(80)));
    }

    void show(List<Uri> pages, int index, boolean gray, IntConsumer select) {
        List<Uri> next = pages.subList(0, Math.min(LIMIT, pages.size()));
        boolean changed = !sources.equals(next);
        if (changed) {
            cancel();
            sources.clear();
            sources.addAll(next);
            row.removeAllViews();
            for (int i = 0; i < sources.size(); i++) addTile(i);
        }
        selection = sources.isEmpty() ? null : select;
        setVisibility(sources.isEmpty() ? GONE : VISIBLE);
        if (sources.isEmpty()) return;

        current = Math.max(0, Math.min(index, sources.size() - 1));
        for (int i = 0; i < row.getChildCount(); i++) {
            FrameLayout tile = (FrameLayout) row.getChildAt(i);
            boolean active = i == current;
            tile.setSelected(active);
            GradientDrawable frame = ui.shape(active ? ui.tint : ui.surface, 12, ui.outline);
            if (active) frame.setStroke(ui.dp(2), ui.accent);
            tile.setBackground(frame);
            image(i).setColorFilter(gray ? monochrome : null);
            TextView number = (TextView) tile.getChildAt(1);
            number.setBackground(ui.shape(active ? ui.accent : ui.surface, 8, 0));
            number.setTextColor(active ? ui.onAccent : ui.ink);
        }
        centerOnLayout = true;
        requestLayout();
        if (changed && isAttachedToWindow()) load(generation, 0);
    }

    private void addTile(int index) {
        FrameLayout tile = new FrameLayout(getContext());
        int n = index + 1;
        String lang = getResources().getConfiguration().getLocales().get(0).getLanguage();
        tile.setContentDescription("ko".equals(lang) ? n + "페이지" :
                "ja".equals(lang) ? n + "ページ" : "Page " + n);
        tile.setFocusable(true);
        tile.setOnClickListener(v -> {
            if (selection != null) selection.accept(index);
        });
        ImageView photo = new ImageView(getContext());
        photo.setScaleType(ImageView.ScaleType.FIT_CENTER);
        tile.addView(photo, new FrameLayout.LayoutParams(ui.dp(52), ui.dp(64), Gravity.CENTER));
        TextView number = ui.text(Integer.toString(n), 12, true);
        number.setGravity(Gravity.CENTER);
        number.setPadding(ui.dp(4), 0, ui.dp(4), 0);
        number.setMinWidth(ui.dp(21));
        number.setMinHeight(ui.dp(20));
        number.setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        FrameLayout.LayoutParams badge = new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.END);
        badge.setMargins(0, 0, ui.dp(4), ui.dp(4));
        tile.addView(number, badge);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(ui.dp(60), ui.dp(72));
        params.setMargins(ui.dp(4), 0, ui.dp(4), 0);
        row.addView(tile, params);
    }

    private ImageView image(int index) {
        return (ImageView) ((FrameLayout) row.getChildAt(index)).getChildAt(0);
    }

    @Override protected void onLayout(boolean changed, int l, int t, int r, int b) {
        super.onLayout(changed, l, t, r, b);
        View tile = row.getChildAt(current);
        if (tile != null && (changed || centerOnLayout)) {
            centerOnLayout = false;
            scrollTo(tile.getLeft() + (tile.getWidth() - getWidth()) / 2, 0);
        }
    }

    @Override protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        load(generation, 0);
    }

    @Override protected void onDetachedFromWindow() {
        cancel();
        for (int i = 0; i < row.getChildCount(); i++) image(i).setImageDrawable(null);
        super.onDetachedFromWindow();
    }

    private void cancel() {
        generation++;
        if (pending != null) pending.cancel(true);
        pending = null;
    }

    // Queue one decode at a time so preview and export work can run between thumbnails.
    private void load(int ticket, int index) {
        if (ticket != generation || index >= sources.size() || worker.isShutdown()) return;
        Uri uri = sources.get(index);
        pending = worker.submit(() -> {
            if (ticket != generation) return;
            Bitmap bitmap = ThumbnailDecoder.decode(ui.context, uri);
            getContext().getMainExecutor().execute(() -> {
                if (ticket != generation) {
                    if (bitmap != null) bitmap.recycle();
                    return;
                }
                if (bitmap != null) image(index).setImageBitmap(bitmap);
                load(ticket, index + 1);
            });
        });
    }

}

final class ThumbnailDecoder {
    private ThumbnailDecoder() {}
    @androidx.annotation.WorkerThread
    static Bitmap decode(android.content.Context context, Uri uri) {
        try {
            return ImageDecoder.decodeBitmap(ImageDecoder.createSource(
                    context.getContentResolver(), uri), (decoder, info, source) -> {
                int w = info.getSize().getWidth(), h = info.getSize().getHeight();
                double scale = Math.min(1d, 192d / Math.max(w, h));
                decoder.setTargetSize(Math.max(1, (int) (w * scale)), Math.max(1, (int) (h * scale)));
                decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                decoder.setTargetColorSpace(android.graphics.ColorSpace.get(android.graphics.ColorSpace.Named.SRGB));
            });
        } catch (IOException | RuntimeException | OutOfMemoryError ignored) {
            // The numbered tile remains usable even when a source is unavailable.
            return null;
        }
    }
}
