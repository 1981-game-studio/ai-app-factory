package factory.kit;

import android.view.View;

abstract class ScanBannerActivity extends factory.ads.BannerActivity {
    @Override protected boolean isBannerEnabled() {
        return "com.factory.scankit".equals(getPackageName());
    }

    @Override protected String bannerUnitId() {
        return "ca-app-pub-5463928766941402/1977984850";
    }

    @Override protected String bannerLabel() {
        switch (getResources().getConfiguration().getLocales().get(0).getLanguage()) {
            case "ko": return "광고";
            case "ja": return "広告";
            default: return "Advertisement";
        }
    }

    @Override protected int bannerLabelTopPaddingDp() { return 24; }

    @Override protected int bannerWidthDp(View parent) {
        int width = parent.getWidth() - parent.getPaddingLeft() - parent.getPaddingRight();
        return (int) (width / getResources().getDisplayMetrics().density);
    }
}
