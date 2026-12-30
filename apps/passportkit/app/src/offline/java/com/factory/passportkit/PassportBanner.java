package com.factory.passportkit;
import android.app.Activity;
import android.widget.LinearLayout;
final class PassportBanner {
    PassportBanner(Activity activity, LinearLayout root) {}
    void setEligible(boolean value) {}
    void resume() {}
    void pause() {}
    void destroy() {}
    boolean privacyRequired(){return false;}
    String diagnostics(){return null;}
    String privacyTitle(){return "";}
    void showPrivacy() {}
}
