package com.unitkit.converter;

import android.view.View;

// Standard debug remains offline and uses the factory's no-op superclass.
abstract class UnitKitBannerActivity extends factory.ads.BannerActivity {
    @Override public void setContentView(View view) {
        UnitKitWindowInsets.enable(getWindow());
        super.setContentView(view);
        UnitKitWindowInsets.attach(view, keyboard -> {});
    }
}
