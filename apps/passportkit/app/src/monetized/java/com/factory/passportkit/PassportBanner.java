package com.factory.passportkit;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import com.google.android.gms.ads.*;
import com.google.android.ump.*;

/** Only screen eligibility crosses the boundary from the photo editor. */
final class PassportBanner {
    private final Activity activity;
    private final LinearLayout slot;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final BannerPolicy retry = new BannerPolicy();
    private final Runnable pump = this::start;
    private ConsentInformation consent;
    private AdView ad;
    private boolean consentBlocked, eligible, active, dead, checking, granted, initializing, initialized;
    private int requests, loads, width, generation;
    private String state = "START", lastError = "—";

    PassportBanner(Activity activity, LinearLayout root) {
        this.activity = activity;
        slot = new LinearLayout(activity);
        slot.setGravity(Gravity.CENTER);
        int gap = Math.round(16 * activity.getResources().getDisplayMetrics().density);
        slot.setPadding(0, gap, 0, gap / 4);
        slot.setVisibility(View.GONE);
        root.addView(slot, new LinearLayout.LayoutParams(-1, -2));
        slot.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob) -> {
            int dp = (int)((r-l) / activity.getResources().getDisplayMetrics().density);
            if (dp == width || dp <= 0) return;
            width = dp;
            if (dp >= 120) {
                // Keep the footer still when the SDK finishes loading.
                try {
                    AdSize size = AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(activity,dp);
                    slot.setMinimumHeight(size.getHeightInPixels(activity)+slot.getPaddingTop()+slot.getPaddingBottom());
                } catch (RuntimeException e) { fail("AD_SIZE",-1); }
            }
            clearAd();
            schedule();
        });
    }

    private boolean valid() { return !dead && !activity.isFinishing() && !activity.isDestroyed(); }
    private boolean visible() { return valid() && active && eligible; }
    private boolean allowed() {
        return visible() && granted && consent != null && consent.canRequestAds();
    }
    private long delay() { return retry.remaining(SystemClock.elapsedRealtime()); }
    private void schedule() {
        main.removeCallbacks(pump);
        if (visible()) main.postDelayed(pump, delay());
    }
    void setEligible(boolean value) {
        if (eligible == value) return;
        eligible = value;
        if (!value) clearAd();
        slot.setVisibility(value ? View.INVISIBLE : View.GONE);
        schedule();
    }
    void resume() { active = true; schedule(); }
    void pause() {
        active = false;
        main.removeCallbacks(pump);
        clearAd();
    }
    void destroy() { dead = true; generation++; pause(); }

    String diagnostics() {
        return activity.getString(R.string.ad_report, BuildConfig.VERSION_NAME,
            BuildConfig.VERSION_CODE, state, requests, loads, lastError, (delay()+999)/1000);
    }
    String privacyTitle() { return activity.getString(R.string.ad_privacy); }
    boolean privacyRequired() {
        return consent != null && consent.getPrivacyOptionsRequirementStatus()
            == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    }
    void showPrivacy() {
        if (!valid() || !active || checking || !privacyRequired()) return;
        checking = true;
        granted = false;
        clearAd();
        final int ticket = ++generation;
        try {
            UserMessagingPlatform.showPrivacyOptionsForm(activity, error -> finishConsent(ticket,error));
        } catch (RuntimeException e) { consentFailure(ticket,-1); }
    }
    private void fail(String step, int code) {
        state = step;
        lastError = step + " " + code;
        android.util.Log.w("PassportBanner",lastError);
        clearAd();
        retry.fail(SystemClock.elapsedRealtime());
        schedule();
    }
    private void consentFailure(int ticket, int code) {
        if (!valid() || generation != ticket) return;
        checking = false;
        granted = false;
        consentBlocked = false;
        fail("UMP",code);
    }
    private void finishConsent(int ticket, FormError error) {
        if (!valid() || generation != ticket) return;
        if (error != null) { consentFailure(ticket,error.getErrorCode()); return; }
        checking = false;
        granted = consent.canRequestAds();
        consentBlocked = !granted;
        state = granted ? "UMP_OK" : "UMP_BLOCKED";
        // Never prompt repeatedly after a completed choice.
        if (granted) schedule();
    }
    private void checkConsent() {
        checking = true;
        state = "UMP";
        final int ticket = ++generation;
        try {
            consent = UserMessagingPlatform.getConsentInformation(activity);
            consent.requestConsentInfoUpdate(activity,new ConsentRequestParameters.Builder().build(),()->{
                if (!valid() || generation != ticket) return;
                if (!visible()) { checking = false; return; }
                try {
                    UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity,
                        error -> finishConsent(ticket,error));
                } catch (RuntimeException e) { consentFailure(ticket,-1); }
            },error -> consentFailure(ticket,error.getErrorCode()));
        } catch (RuntimeException e) { consentFailure(ticket,-1); }
    }
    private void start() {
        if (!visible() || checking || initializing || ad != null) return;
        if (delay() > 0) { schedule(); return; }
        if (width < 120) { state = "WAIT_LAYOUT"; return; }
        if (!granted) {
            if (!consentBlocked) checkConsent();
            return;
        }
        if (!allowed()) { granted = false; checkConsent(); return; }
        if (!initialized) {
            initializing = true;
            state = "SDK_INIT";
            try {
                MobileAds.initialize(activity,status -> main.post(()->{
                    if (!valid()) return;
                    initializing = false;
                    initialized = true;
                    schedule();
                }));
            } catch (RuntimeException e) {
                initializing = false;
                fail("SDK_INIT",-1);
            }
            return;
        }
        try {
            AdSize size = AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(activity,width);
            AdView next = new AdView(activity);
            ad = next;
            next.setAdUnitId(BuildConfig.PASSPORT_BANNER_ID);
            next.setAdSize(size);
            next.setAdListener(new AdListener(){
                @Override public void onAdLoaded(){
                    if (ad != next) return;
                    if (!allowed()) { clearAd(); return; }
                    retry.reset();
                    loads++;
                    state = "LOADED";
                    slot.setVisibility(View.VISIBLE);
                }
                @Override public void onAdFailedToLoad(LoadAdError error){
                    if (ad == next) fail("AD_LOAD",error.getCode());
                }
            });
            slot.addView(next,new LinearLayout.LayoutParams(-2,-2));
            state = "REQUEST";
            requests++;
            next.loadAd(new AdRequest.Builder().build());
        } catch (RuntimeException e) { fail("AD_LOAD",-1); }
    }
    private void clearAd() {
        slot.setVisibility(eligible ? View.INVISIBLE : View.GONE);
        if (ad == null) return;
        AdView old = ad;
        ad = null;
        slot.removeView(old);
        old.destroy();
        if ("LOADED".equals(state) || "REQUEST".equals(state)) state = "IDLE";
    }
}
