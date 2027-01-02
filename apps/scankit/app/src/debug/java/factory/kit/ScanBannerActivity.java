package factory.kit;

abstract class ScanBannerActivity extends factory.ads.BannerActivity {
    @Override public void setContentView(android.view.View content) {
        super.setContentView(content);
        if (!getPackageName().endsWith(".adtest")) ScanInsets.attach(content, visible -> {});
    }
}
