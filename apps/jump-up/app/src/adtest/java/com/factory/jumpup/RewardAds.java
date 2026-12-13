package com.factory.jumpup;

import android.app.Activity;
import android.annotation.SuppressLint;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

/** Debug-only Google sample ads. A single consent gate protects both formats. */
final class RewardAds {
    private static final String TEST_UNIT = "ca-app-pub-3940256099942544/5224354917";
    private static final String TEST_BANNER = "ca-app-pub-3940256099942544/9214589741";
    private final Activity activity;
    private final WebView web;
    private final LinearLayout root, footer, slot;
    private final TextView label;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final ConsentInformation consent;
    private AdView banner;
    private String screen = "";
    private int active;
    private int bannerWidth;
    private int safeLeft, safeTop, safeRight, safeBottom, captionTop;
    private long retryBannerAt;
    private boolean showing, earned, disposed, initialized, initializing, privacyOpen;
    private boolean resumed, keyboard, infoReady, consentBusy, consentSettled, granted, rewardLoading, bannerLoaded;
    private Runnable timeout;

    @SuppressLint("AddJavascriptInterface")
    RewardAds(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        consent = UserMessagingPlatform.getConsentInformation(activity);
        root = new LinearLayout(activity);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.rgb(21,46,82));
        root.addView(web, new LinearLayout.LayoutParams(-1,0,1));
        footer = new LinearLayout(activity);
        footer.setOrientation(LinearLayout.VERTICAL);
        footer.setGravity(Gravity.CENTER);
        // Non-interactive buffer prevents adjacency to the game controls.
        footer.setPadding(0,dp(24),0,dp(4));
        label = new TextView(activity);
        label.setText("테스트 광고");
        label.setTextColor(Color.WHITE);
        label.setTextSize(11);
        label.setGravity(Gravity.CENTER);
        label.setVisibility(View.INVISIBLE);
        footer.addView(label,new LinearLayout.LayoutParams(-1,dp(18)));
        slot = new LinearLayout(activity);
        slot.setGravity(Gravity.CENTER);
        footer.addView(slot,new LinearLayout.LayoutParams(-1,dp(100)));
        root.addView(footer,new LinearLayout.LayoutParams(-1,-2));
        footer.setVisibility(View.GONE);
        if (Build.VERSION.SDK_INT >= 30) {
            activity.getWindow().setDecorFitsSystemWindows(false);
            WindowManager.LayoutParams attrs = activity.getWindow().getAttributes();
            attrs.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
            activity.getWindow().setAttributes(attrs);
            activity.getWindow().setStatusBarColor(Color.TRANSPARENT);
            activity.getWindow().setStatusBarContrastEnforced(false);
            root.setOnApplyWindowInsetsListener((v,insets) -> {
                Insets s = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                safeLeft=s.left; safeTop=s.top; safeRight=s.right; safeBottom=s.bottom;
                captionTop=insets.getInsets(WindowInsets.Type.captionBar()).top;
                keyboard = insets.isVisible(WindowInsets.Type.ime());
                applyContentInsets();
                updateBanner();
                return WindowInsets.CONSUMED;
            });
            root.requestApplyInsets();
        }
        root.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob) -> {
            if (r-l != or-ol || b-t != ob-ot) pump();
        });
        // Host loads only packaged HTML and blocks network/navigation in WebView.
        web.addJavascriptInterface(new Bridge(), "JumpUpRewardAds");
    }
    // Home artwork draws behind the status bar and camera cutout; controls stay safe.
    // Reserve desktop caption bars and all side/bottom insets.
    private void applyContentInsets() {
        boolean fullHome = "home".equals(screen) && !keyboard;
        int top = fullHome ? Math.min(safeTop, captionTop) : safeTop;
        int homeOffset = Math.max(0, safeTop-top);
        float density = activity.getResources().getDisplayMetrics().density;
        web.evaluateJavascript("document.documentElement.style.setProperty('--home-native-top','"+Math.ceil(homeOffset/density)+"px')", null);
        root.setPadding(safeLeft,top,safeRight,safeBottom);
    }
    View contentView() { return root; }
    private int dp(int n) { return Math.round(n*activity.getResources().getDisplayMetrics().density); }
    public final class Bridge {
        @JavascriptInterface public void show(int id) { main.post(() -> begin(id)); }
        @JavascriptInterface public void cancel(int id) { main.post(() -> { if (active == id && !showing) reset(); }); }
        @JavascriptInterface public void privacy() { main.post(() -> privacyOptions()); }
        @JavascriptInterface public void screen(String name) { main.post(() -> {
            if (!alive() || !("home".equals(name) || "result".equals(name) || "hud".equals(name) || "modal".equals(name) || "menuPage".equals(name) || "select".equals(name))) return;
            screen = name;
            if (Build.VERSION.SDK_INT >= 30) applyContentInsets();
            if (!"result".equals(screen) && active != 0 && !showing) reset();
            pump();
        }); }
    }
    private boolean alive() { return !disposed && !activity.isFinishing() && !activity.isDestroyed(); }
    private boolean current(int id) { return alive() && active == id; }
    private boolean menu() { return "home".equals(screen) || "result".equals(screen) || "menuPage".equals(screen) || "select".equals(screen); }
    private boolean allowed() { return alive() && consentSettled && granted && consent.canRequestAds(); }
    private boolean foreground() { return alive() && resumed && activity.hasWindowFocus(); }
    private int availableWidthDp() {
        int px = root.getWidth()-root.getPaddingLeft()-root.getPaddingRight();
        return px>0 ? (int)(px/activity.getResources().getDisplayMetrics().density) : 0;
    }
    private boolean room() {
        return availableWidthDp()>=320 && root.getHeight()-safeTop-root.getPaddingBottom()>=dp(620);
    }
    private void updateBanner() {
        if (!alive()) return;
        // Reserve a stable menu footer even during load/no-fill; never cover the WebView.
        boolean reserve = menu() && !keyboard && room();
        footer.setVisibility(reserve ? View.VISIBLE : View.GONE);
        boolean visible = reserve && resumed && !showing && !privacyOpen && bannerLoaded && allowed();
        label.setVisibility(visible ? View.VISIBLE : View.INVISIBLE);
        if (banner != null) {
            banner.setVisibility(visible ? View.VISIBLE : View.INVISIBLE);
            if (visible) banner.resume(); else banner.pause();
        }
    }
    private void clearBanner() {
        bannerLoaded = false;
        if (banner != null) {
            AdView old = banner;
            banner = null;
            slot.removeView(old);
            old.destroy();
        }
        bannerWidth = 0;
        label.setVisibility(View.INVISIBLE);
    }
    private void loadBanner() {
        if (!foreground() || !menu() || !room() || !allowed() || privacyOpen || showing || active!=0) return;
        if (SystemClock.elapsedRealtime()<retryBannerAt) return;
        int width = Math.min(availableWidthDp(),480);
        if (banner != null && bannerWidth==width) return;
        clearBanner();
        try {
            AdSize size = AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(activity,width);
            if (size.getHeight()<=0 || size.getHeight()>100) return;
            // Keep the pre-reserved 100dp slot stable regardless of creative height.
            AdView next = new AdView(activity);
            next.setAdUnitId(TEST_BANNER);
            next.setAdSize(size);
            next.setVisibility(View.INVISIBLE);
            banner = next;
            bannerWidth = width;
            slot.addView(next,new LinearLayout.LayoutParams(-2,-2));
            next.setAdListener(new AdListener() {
                @Override public void onAdLoaded() {
                    if (!alive() || banner!=next) return;
                    if (!allowed()) { clearBanner(); updateBanner(); return; }
                    bannerLoaded = true;
                    updateBanner();
                }
                @Override public void onAdFailedToLoad(LoadAdError error) {
                    if (banner!=next) return;
                    retryBannerAt = SystemClock.elapsedRealtime()+60000;
                    clearBanner();
                    updateBanner();
                }
            });
            next.loadAd(new AdRequest.Builder().build());
        } catch (RuntimeException error) {
            retryBannerAt = SystemClock.elapsedRealtime()+60000;
            clearBanner();
            updateBanner();
        }
    }
    private void reply(int id, boolean success, String reason) {
        if (alive()) web.evaluateJavascript("window.jumpUpRewardComplete&&window.jumpUpRewardComplete(" + id + "," + success + ",'" + reason + "')", null);
    }
    private void reset() {
        if (timeout != null) main.removeCallbacks(timeout);
        timeout = null;
        active = 0;
        showing = false;
        earned = false;
        rewardLoading = false;
    }
    private void complete(int id, boolean success, String reason) {
        if (!current(id)) return;
        reset();
        reply(id, success, reason);
        updateBanner();
        pump();
    }
    private void begin(int id) {
        if (!alive() || id <= 0) return;
        if (!"result".equals(screen) || active != 0 || privacyOpen) { reply(id, false, "unavailable"); return; }
        active = id;
        timeout = () -> { if (current(id) && !showing) complete(id, false, "unavailable"); };
        main.postDelayed(timeout, 25000);
        if (consentSettled && !allowed() && !consentBusy) {
            consentSettled = false; infoReady = false; granted = false;
        }
        pump();
    }
    private void settle(boolean ok) {
        consentBusy = false;
        consentSettled = true;
        granted = ok && consent.canRequestAds();
        if (!granted) {
            clearBanner();
            if (active!=0) { complete(active,false,"unavailable"); return; }
        }
        pump();
    }
    private void pump() {
        updateBanner();
        if (!foreground() || !menu() || privacyOpen || showing) return;
        if (!consentSettled) {
            if (consentBusy) return;
            consentBusy = true;
            try {
                if (!infoReady) {
                    consent.requestConsentInfoUpdate(activity,new ConsentRequestParameters.Builder().build(),() -> {
                        if (!alive()) return;
                        infoReady = true;
                        consentBusy = false;
                        // If gameplay started while fetching consent, defer the form.
                        pump();
                    }, error -> { if (alive()) settle(false); });
                } else {
                    UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity,error -> {
                        if (alive()) settle(error==null);
                    });
                }
            } catch (RuntimeException error) { settle(false); }
            return;
        }
        if (!allowed()) { if (active!=0) complete(active,false,"unavailable"); return; }
        if (!initialized) {
            if (initializing) return;
            initializing = true;
            try {
                MobileAds.initialize(activity,status -> main.post(() -> {
                    if (!alive()) return;
                    initialized = true;
                    initializing = false;
                    pump();
                }));
            } catch (RuntimeException error) {
                initializing = false;
                granted = false;
                if (active!=0) complete(active,false,"unavailable");
            }
            return;
        }
        if (active!=0) loadReward(active); else loadBanner();
    }
    private void loadReward(int id) {
        if (!current(id) || rewardLoading || showing || !allowed() || !"result".equals(screen)) return;
        rewardLoading = true;
        try {
            RewardedAd.load(activity, TEST_UNIT, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
                @Override public void onAdLoaded(RewardedAd ad) {
                    if (!current(id)) return;
                    if (!allowed() || !foreground() || !"result".equals(screen)) { complete(id, false, "unavailable"); return; }
                    showing = true;
                    updateBanner();
                    if (timeout != null) main.removeCallbacks(timeout);
                    ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                        @Override public void onAdDismissedFullScreenContent() { complete(id, earned, earned ? "earned" : "closed"); }
                        @Override public void onAdFailedToShowFullScreenContent(AdError error) { complete(id, false, "unavailable"); }
                    });
                    try { ad.show(activity, item -> { if (current(id)) earned = true; }); }
                    catch (RuntimeException error) { complete(id, false, "unavailable"); }
                }
                @Override public void onAdFailedToLoad(LoadAdError error) { complete(id, false, "unavailable"); }
            });
        } catch (RuntimeException error) { complete(id,false,"unavailable"); }
    }
    private void privacyReply(boolean ok) {
        privacyOpen = false;
        granted = ok && consent.canRequestAds();
        if (alive()) web.evaluateJavascript("window.jumpUpAdPrivacy&&window.jumpUpAdPrivacy(" + ok + ")", null);
        pump();
    }
    private void privacyOptions() {
        if (!foreground() || privacyOpen || consentBusy || active != 0) return;
        if (consent.getPrivacyOptionsRequirementStatus() != ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED) {
            if (alive()) web.evaluateJavascript("window.jumpUpAdPrivacy&&window.jumpUpAdPrivacy(false)",null);
            return;
        }
        privacyOpen = true;
        granted = false;
        clearBanner();
        updateBanner();
        try { UserMessagingPlatform.showPrivacyOptionsForm(activity,error -> { if (alive()) privacyReply(error==null); }); }
        catch (RuntimeException error) { privacyReply(false); }
    }
    void resume() { resumed=true; pump(); }
    void pause() { resumed=false; updateBanner(); }
    void focus() { pump(); }
    void destroy() {
        disposed = true;
        reset();
        clearBanner();
        main.removeCallbacksAndMessages(null);
        web.removeJavascriptInterface("JumpUpRewardAds");
    }
}
