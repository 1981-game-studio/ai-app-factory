package factory.kit;

import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.pdf.PdfRenderer;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.Gravity;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.IOException;
import java.util.concurrent.ExecutorService;
import factory.ui.KitUi;

/** A bounded, paged preview of a contiguous selection. */
final class PageStrip extends LinearLayout {
    private static final int BATCH = 3;
    private final KitUi ui;
    private final Uri uri;
    private final int pages;
    private final EditText first, last;
    private final ExecutorService worker;
    private final LinearLayout tiles;
    private final Button previous, next;
    private final TextView counter, help;
    private int start, anchor;
    private boolean updating;
    private volatile int generation;

    private final TextWatcher watcher = new TextWatcher() {
        public void beforeTextChanged(CharSequence s, int i, int count, int after) {}
        public void onTextChanged(CharSequence s, int i, int before, int count) {}
        public void afterTextChanged(Editable s) {
            if (updating) return;
            anchor = 0;
            int n = number(s);
            if (n >= 1 && n <= pages && (n <= start || n > start + BATCH)) {
                show((n - 1) / BATCH * BATCH);
            } else highlight();
        }
    };

    PageStrip(KitUi ui, Uri uri, int pages, EditText first, EditText last, ExecutorService worker) {
        super(ui.context);
        this.ui = ui;
        this.uri = uri;
        this.pages = pages;
        this.first = first;
        this.last = last;
        this.worker = worker;
        setOrientation(VERTICAL);
        LinearLayout nav = new LinearLayout(getContext());
        nav.setGravity(Gravity.CENTER_VERTICAL);
        previous = arrow("‹", t("Previous pages","이전 페이지","前のページ"), -BATCH);
        next = arrow("›", t("Next pages","다음 페이지","次のページ"), BATCH);
        counter = ui.text("", 15, true);
        counter.setGravity(Gravity.CENTER);
        counter.setAccessibilityLiveRegion(ACCESSIBILITY_LIVE_REGION_POLITE);
        nav.addView(previous);
        nav.addView(counter, new LayoutParams(0, -2, 1));
        nav.addView(next);
        addView(nav, ui.space(-2, 0, 10));
        tiles = new LinearLayout(getContext());
        tiles.setWeightSum(BATCH);
        addView(tiles, ui.space(-2, 0, 4));
        help = ui.text("", 14, false);
        help.setAccessibilityLiveRegion(ACCESSIBILITY_LIVE_REGION_POLITE);
        addView(help);
    }

    private String t(String en, String ko, String ja) {
        String lang = getResources().getConfiguration().getLocales().get(0).getLanguage();
        return "ko".equals(lang) ? ko : "ja".equals(lang) ? ja : en;
    }

    private Button arrow(String glyph, String description, int offset) {
        Button b = new Button(getContext());
        ui.button(b, false);
        b.setLayoutParams(new LayoutParams(ui.dp(52), -2));
        b.setText(glyph);
        b.setTextSize(21);
        b.setContentDescription(description);
        b.setOnClickListener(v -> show(start + offset));
        return b;
    }

    @Override protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        first.addTextChangedListener(watcher);
        last.addTextChangedListener(watcher);
        show(start);
    }

    @Override protected void onDetachedFromWindow() {
        generation++;
        first.removeTextChangedListener(watcher);
        last.removeTextChangedListener(watcher);
        tiles.removeAllViews();
        super.onDetachedFromWindow();
    }

    private static int number(Editable text) {
        try { return Integer.parseInt(text.toString()); }
        catch (NumberFormatException ignored) { return 0; }
    }

    private void select(int n) {
        int from = anchor == 0 ? n : Math.min(n, anchor);
        int to = anchor == 0 ? n : Math.max(n, anchor);
        anchor = anchor == 0 ? n : 0;
        updating = true;
        first.setText(Integer.toString(from));
        last.setText(Integer.toString(to));
        updating = false;
        highlight();
    }

    private void highlight() {
        int from = number(first.getText()), to = number(last.getText());
        help.setText(anchor == 0
            ? t("Tap a page to start a selection.", "시작할 페이지를 눌러 주세요.", "開始ページをタップしてください。")
            : t("Tap the last page, or save just this one.", "끝 페이지를 누르거나 이 한 장만 저장하세요.", "終了ページをタップするか、この1枚を保存できます。"));
        for (int i = 0; i < tiles.getChildCount(); i++) {
            LinearLayout tile = (LinearLayout) tiles.getChildAt(i);
            int n = start + i + 1;
            boolean chosen = from > 0 && from <= n && n <= to;
            tile.setSelected(chosen);
            tile.setBackground(ui.shape(chosen ? ui.tint : ui.surface, 12, chosen ? ui.accent : ui.outline));
            TextView label = (TextView) tile.getChildAt(1);
            label.setText((chosen ? "✓ " : "") + n);
            label.setTextColor(chosen ? ui.accent : ui.muted);
        }
    }

    private void show(int offset) {
        start = offset;
        int ticket = ++generation;
        int end = Math.min(offset + BATCH, pages);
        previous.setEnabled(offset > 0);
        next.setEnabled(end < pages);
        counter.setText((offset + 1) + "–" + end + " / " + pages);
        tiles.removeAllViews();
        ImageView[] targets = new ImageView[end - offset];
        for (int i = 0; i < targets.length; i++) {
            int n = offset + i + 1;
            LinearLayout tile = new LinearLayout(getContext());
            tile.setOrientation(VERTICAL);
            int pad = ui.dp(6);
            tile.setPadding(pad, pad, pad, 0);
            tile.setContentDescription(t("Page " + n, n + "페이지", n + "ページ"));
            tile.setFocusable(true);
            tile.setOnClickListener(v -> select(n));
            ImageView image = new ImageView(getContext());
            targets[i] = image;
            image.setScaleType(ImageView.ScaleType.FIT_CENTER);
            tile.addView(image, new LayoutParams(-1, ui.dp(100)));
            TextView label = ui.text("", 14, true);
            label.setGravity(Gravity.CENTER);
            tile.addView(label, new LayoutParams(-1, -2));
            LayoutParams params = new LayoutParams(0, -2, 1);
            params.setMargins(ui.dp(2), 0, ui.dp(2), 0);
            tiles.addView(tile, params);
        }
        highlight();
        worker.execute(() -> load(ticket, offset, targets));
    }

    private void load(int ticket, int offset, ImageView[] targets) {
        if (generation != ticket) return;
        try (ParcelFileDescriptor fd = getContext().getContentResolver().openFileDescriptor(uri, "r")) {
            if (fd == null) return;
            try (PdfRenderer pdf = new PdfRenderer(ParcelFileDescriptor.dup(fd.getFileDescriptor()))) {
                for (int i = 0; i < targets.length && ticket == generation; i++) {
                    ImageView target = targets[i];
                    try (PdfRenderer.Page page = pdf.openPage(offset + i)) {
                        float scale = 300f / Math.max(page.getWidth(), page.getHeight());
                        Bitmap b = Bitmap.createBitmap(Math.max(1, Math.round(page.getWidth() * scale)),
                            Math.max(1, Math.round(page.getHeight() * scale)), Bitmap.Config.ARGB_8888);
                        b.eraseColor(Color.WHITE);
                        page.render(b, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
                        getContext().getMainExecutor().execute(() -> {
                            if (ticket == generation) target.setImageBitmap(b);
                            else b.recycle();
                        });
                    }
                }
            }
        } catch (IOException | RuntimeException | OutOfMemoryError failure) {
            getContext().getMainExecutor().execute(() -> {
                if (ticket == generation) help.setText(t("Preview unavailable. Enter page numbers.",
                    "미리보기를 열 수 없어요. 페이지 번호를 입력하세요.", "プレビューできません。ページ番号を入力してください。"));
            });
        }
    }
}
