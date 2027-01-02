package factory.kit;

abstract class PdfBannerActivity extends factory.ads.BannerActivity {
    @Override public void setContentView(android.view.View content) {
        super.setContentView(content);
        if (!getPackageName().endsWith(".adtest")) PdfInsets.attach(content, visible -> {});
    }
}
