package com.perfectstack.game;

import android.app.Activity;
import android.annotation.SuppressLint;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

/** Debug-only Google sample ad. Never includes a production ad unit. */
final class RewardAds {
    private static final String TEST_UNIT = "ca-app-pub-3940256099942544/5224354917";
    private final Activity activity;
    private final WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final ConsentInformation consent;
    private int active;
    private boolean showing, earned, disposed, initialized, consentUpdated, privacyOpen;
    private Runnable timeout;

    @SuppressLint("AddJavascriptInterface")
    RewardAds(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        consent = UserMessagingPlatform.getConsentInformation(activity);
        // Host loads only packaged HTML and blocks network/navigation in WebView.
        web.addJavascriptInterface(new Bridge(), "StackUpRewardAds");
    }
    public final class Bridge {
        @JavascriptInterface public void show(int id) { main.post(() -> begin(id)); }
        @JavascriptInterface public void cancel(int id) { main.post(() -> { if (active == id && !showing) reset(); }); }
        @JavascriptInterface public void privacy() { main.post(() -> privacyOptions()); }
    }
    private boolean alive() { return !disposed && !activity.isFinishing() && !activity.isDestroyed(); }
    private boolean current(int id) { return alive() && active == id; }
    private void reply(int id, boolean success, String reason) {
        if (alive()) web.evaluateJavascript("window.stackUpRewardComplete&&window.stackUpRewardComplete(" + id + "," + success + ",'" + reason + "')", null);
    }
    private void reset() {
        if (timeout != null) main.removeCallbacks(timeout);
        timeout = null;
        active = 0;
        showing = false;
        earned = false;
    }
    private void complete(int id, boolean success, String reason) {
        if (!current(id)) return;
        reset();
        reply(id, success, reason);
    }
    private void begin(int id) {
        if (!alive() || id <= 0) return;
        if (active != 0 || privacyOpen) { reply(id, false, "unavailable"); return; }
        active = id;
        timeout = () -> { if (current(id) && !showing) complete(id, false, "unavailable"); };
        main.postDelayed(timeout, 25000);
        if (consentUpdated && consent.canRequestAds()) { initialize(id); return; }
        consent.requestConsentInfoUpdate(activity, new ConsentRequestParameters.Builder().build(), () -> {
            if (!current(id)) return;
            consentUpdated = true;
            UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity, error -> {
                if (!current(id)) return;
                if (error == null && consent.canRequestAds()) initialize(id);
                else complete(id, false, "unavailable");
            });
        }, error -> complete(id, false, "unavailable"));
    }
    private void initialize(int id) {
        if (!current(id) || !consent.canRequestAds()) { complete(id, false, "unavailable"); return; }
        if (initialized) { load(id); return; }
        MobileAds.initialize(activity, status -> main.post(() -> {
            initialized = true;
            if (current(id)) load(id);
        }));
    }
    private void load(int id) {
        if (!current(id) || !consent.canRequestAds()) { complete(id, false, "unavailable"); return; }
        RewardedAd.load(activity, TEST_UNIT, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
            @Override public void onAdLoaded(RewardedAd ad) {
                if (!current(id)) return;
                if (!consent.canRequestAds() || !activity.hasWindowFocus()) { complete(id, false, "unavailable"); return; }
                showing = true;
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
    }
    private void privacyReply(boolean ok) {
        privacyOpen = false;
        if (alive()) web.evaluateJavascript("window.stackUpAdPrivacy&&window.stackUpAdPrivacy(" + ok + ")", null);
    }
    private void privacyOptions() {
        if (!alive() || privacyOpen || active != 0) return;
        privacyOpen = true;
        if (consent.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED) {
            UserMessagingPlatform.showPrivacyOptionsForm(activity, error -> privacyReply(error == null));
        } else {
            privacyReply(false);
        }
    }
    void destroy() {
        disposed = true;
        reset();
        main.removeCallbacksAndMessages(null);
        web.removeJavascriptInterface("StackUpRewardAds");
    }
}
