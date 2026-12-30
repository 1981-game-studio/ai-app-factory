package factory.kit;

import android.app.Activity;
import android.view.View;

/** Standard debug remains offline, with the same safe-area behavior as the ad hosts. */
abstract class PhotoKitBannerActivity extends Activity {
    @Override public void setContentView(View view) {
        PhotoKitWindowInsets.enable(getWindow());
        super.setContentView(view);
        PhotoKitWindowInsets.attach(view, visible -> {});
    }
    protected final void setContentBusy(boolean busy) { }
}
