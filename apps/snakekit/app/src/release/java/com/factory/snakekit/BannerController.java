package com.factory.snakekit;

import android.app.Activity;
import android.content.res.Configuration;
import android.graphics.Color;
import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.AgeRestrictedTreatment;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.RequestConfiguration;
import com.google.android.gms.ads.initialization.AdapterStatus;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

/** Only a small native banner on visible Home, never in the local WebView. */
final class BannerController {
    private static final String BANNER_ID = "ca-app-pub-5463928766941402/5514844535";
    private final Activity activity;
    private final LinearLayout host;
    private final FrameLayout slot;
    private final View.OnLayoutChangeListener layoutListener;
    private boolean home;
    private boolean resumed;
    private boolean closed;
    private boolean failed;
    private boolean consentRequested;
    private boolean consentApproved;
    private boolean initializationStarted;
    private boolean initialized;
    private boolean adRequested;
    private boolean loaded;
    private boolean adResumed;
    private AdView ad;
    private LinearLayout panel;
    private final Runnable loadingTimeout = () -> {
        if (!loaded && !closed) failClosed();
    };

    BannerController(Activity activity, LinearLayout host, FrameLayout slot) {
        this.activity = activity;
        this.host = host;
        this.slot = slot;
        // Reserve the complete height before any network operation. The ad
        // may never appear under an existing touch target when it loads.
        slot.getLayoutParams().height = dp(100);
        slot.setClickable(false);
        slot.setFocusable(false);
        layoutListener = (v, l, t, r, b, oldL, oldT, oldR, oldB) -> update();
        host.addOnLayoutChangeListener(layoutListener);
    }

    boolean isEnabled() { return true; }
    void setHome(boolean home) { this.home = home; update(); }
    void onResume() { resumed = true; update(); }
    void onPause() { resumed = false; update(); }

    private int dp(float value) {
        return Math.round(value * activity.getResources().getDisplayMetrics().density);
    }

    private boolean eligible() {
        return home && resumed && !closed && !failed
            && !activity.isFinishing() && !activity.isDestroyed()
            && activity.getResources().getConfiguration().orientation == Configuration.ORIENTATION_PORTRAIT
            && host.getWidth() >= dp(336) && host.getHeight() >= dp(600);
    }

    private void update() {
        try {
            if (!eligible()) { hide(); return; }
            slot.setVisibility(View.VISIBLE);
            if (!consentRequested) {
                slot.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
                slot.postDelayed(loadingTimeout, 30_000L);
                requestPrivacyStatus();
                return;
            }
            if (!consentApproved) return;
            if (!initializationStarted) { initialize(); return; }
            if (!initialized) return;
            if (!adRequested) { loadBanner(); return; }
            if (loaded && ad != null && panel != null) {
                panel.setVisibility(View.VISIBLE);
                slot.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
                if (!adResumed) {
                    ad.resume();
                    adResumed = true;
                }
            }
        } catch (RuntimeException | LinkageError error) { failClosed(); }
    }

    private void requestPrivacyStatus() {
        consentRequested = true;
        ConsentInformation information = UserMessagingPlatform.getConsentInformation(activity);
        ConsentRequestParameters parameters = new ConsentRequestParameters.Builder()
            .setTagForUnderAgeOfConsent(true)
            .build();
        information.requestConsentInfoUpdate(activity, parameters,
            () -> activity.runOnUiThread(() -> {
                if (closed || failed) return;
                try {
                    // Treat every user as a child. Never ask children to accept
                    // a consent form or rely on cached/previous adult consent.
                    consentApproved = information.canRequestAds()
                        && information.getConsentStatus() == ConsentInformation.ConsentStatus.NOT_REQUIRED
                        && information.getPrivacyOptionsRequirementStatus()
                            == ConsentInformation.PrivacyOptionsRequirementStatus.NOT_REQUIRED;
                    if (!consentApproved) { failClosed(); return; }
                    update();
                } catch (RuntimeException | LinkageError error) { failClosed(); }
            }),
            error -> activity.runOnUiThread(() -> {
                if (!closed) failClosed();
            }));
    }

    private void initialize() {
        initializationStarted = true;
        RequestConfiguration configuration = new RequestConfiguration.Builder()
            .setAgeRestrictedTreatment(AgeRestrictedTreatment.CHILD)
            .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_G)
            .setPublisherPrivacyPersonalizationState(
                RequestConfiguration.PublisherPrivacyPersonalizationState.DISABLED)
            .build();
        MobileAds.setRequestConfiguration(configuration);
        MobileAds.disableMediationAdapterInitialization(activity);
        MobileAds.initialize(activity, status -> activity.runOnUiThread(() -> {
            if (closed || failed) return;
            try {
                initialized = status != null && status.getAdapterStatusMap().values().stream()
                    .anyMatch(adapter -> adapter.getInitializationState() == AdapterStatus.State.READY);
                if (!initialized) { failClosed(); return; }
                update();
            } catch (RuntimeException | LinkageError error) { failClosed(); }
        }));
    }

    private void loadBanner() {
        adRequested = true; // One load attempt per activity; no retry or user-triggered refresh loop.
        panel = new LinearLayout(activity);
        panel.setVisibility(View.INVISIBLE);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER_HORIZONTAL);
        panel.setBackgroundColor(Color.rgb(246, 248, 252));
        panel.setPadding(dp(8), dp(8), dp(8), dp(16));
        TextView label = new TextView(activity);
        label.setText("광고");
        label.setTextColor(Color.rgb(78, 93, 113));
        label.setTextSize(10);
        label.setGravity(Gravity.CENTER);
        panel.addView(label, new LinearLayout.LayoutParams(-1, -2));

        final AdView banner = new AdView(activity);
        ad = banner;
        banner.setAdUnitId(BANNER_ID);
        banner.setAdSize(AdSize.BANNER);
        LinearLayout.LayoutParams size = new LinearLayout.LayoutParams(dp(320), dp(50));
        size.topMargin = dp(2);
        panel.addView(banner, size);
        slot.addView(panel, new FrameLayout.LayoutParams(-1, -1));
        banner.setAdListener(new AdListener() {
            @Override public void onAdLoaded() {
                if (closed || ad != banner) return;
                loaded = true;
                slot.removeCallbacks(loadingTimeout);
                update();
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                if (!closed && ad == banner) failClosed();
            }
        });
        adResumed = true;
        banner.loadAd(new AdRequest.Builder().build());
    }

    private void hide() {
        slot.setVisibility(View.GONE);
        if (ad != null && adResumed) {
            adResumed = false;
            ad.pause();
        }
    }

    private void failClosed() {
        failed = true;
        releaseBanner();
    }

    private void releaseBanner() {
        slot.removeCallbacks(loadingTimeout);
        slot.setVisibility(View.GONE);
        slot.removeAllViews();
        panel = null;
        AdView old = ad;
        ad = null;
        loaded = false;
        adResumed = false;
        if (old != null) {
            try { old.destroy(); } catch (RuntimeException | LinkageError ignored) {}
        }
    }

    void destroy() {
        closed = true;
        resumed = false;
        home = false;
        host.removeOnLayoutChangeListener(layoutListener);
        releaseBanner();
    }
}
