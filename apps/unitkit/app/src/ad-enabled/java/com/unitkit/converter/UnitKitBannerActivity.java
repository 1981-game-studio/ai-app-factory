package com.unitkit.converter;

import android.view.View;

// Only compiled in release and in the isolated .adtest build.
abstract class UnitKitBannerActivity extends factory.ads.BannerActivity {
    @Override protected boolean isBannerEnabled() {
        return BuildConfig.UNITKIT_LIVE_ADS
            ? "com.unitkit.converter".equals(getPackageName()) : super.isBannerEnabled();
    }
    @Override protected String bannerUnitId() {
        return BuildConfig.UNITKIT_LIVE_ADS ? BuildConfig.UNITKIT_BANNER_ID : super.bannerUnitId();
    }
    @Override protected String bannerLabel() {
        if (!BuildConfig.UNITKIT_LIVE_ADS) return super.bannerLabel();
        return "ko".equals(getResources().getConfiguration().getLocales().get(0).getLanguage())
            ? "광고" : "Advertisement";
    }
    @Override protected int bannerLabelTopPaddingDp() { return 24; }
    @Override protected int bannerWidthDp(View parent) {
        int pixels = parent.getWidth() - parent.getPaddingLeft() - parent.getPaddingRight();
        return Math.round(pixels / getResources().getDisplayMetrics().density);
    }
}
