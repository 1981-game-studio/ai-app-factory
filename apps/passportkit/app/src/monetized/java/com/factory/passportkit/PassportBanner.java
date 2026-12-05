package com.factory.passportkit;

import android.app.Activity;
import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import com.google.android.gms.ads.*;
import com.google.android.ump.*;

// Only the empty photo-selection screen is eligible. No image, URI, or photo metadata is passed here.
final class PassportBanner {
    private final Activity activity;
    private final LinearLayout slot;
    private ConsentInformation consent;
    private AdView ad;
    private boolean eligible, active, dead, requested, granted, initializing, initialized, loaded, attempted;
    private int generation;
    PassportBanner(Activity activity, LinearLayout root) {
        this.activity=activity;
        slot=new LinearLayout(activity);
        slot.setGravity(Gravity.CENTER);
        slot.setPadding(0,dp(16),0,dp(4));
        slot.setVisibility(View.GONE);
        root.addView(slot,new LinearLayout.LayoutParams(-1,-2));
        try { consent=UserMessagingPlatform.getConsentInformation(activity); }
        catch(RuntimeException e){consent=null;}
    }
    private int dp(int n){return Math.round(n*activity.getResources().getDisplayMetrics().density);}
    private boolean valid(){return !dead&&!activity.isFinishing()&&!activity.isDestroyed();}
    private boolean allowed(){return valid()&&active&&eligible&&granted&&consent!=null&&consent.canRequestAds();}
    void setEligible(boolean value){
        if(eligible==value)return;
        eligible=value;
        if(!value){clearAd();attempted=false;}
        else start();
    }
    void resume(){active=true;start();}
    void pause(){active=false;clearAd();attempted=false;}
    void destroy(){dead=true;generation++;clearAd();}
    String privacyTitle(){return activity.getResources().getConfiguration().getLocales().get(0).getLanguage().equals("ko")?"광고 개인정보 옵션":"Ad privacy options";}
    boolean privacyRequired(){return consent!=null&&consent.getPrivacyOptionsRequirementStatus()==ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;}
    void showPrivacy(){
        if(!valid()||!active||!privacyRequired())return;
        final int g=++generation;granted=false;clearAd();attempted=false;
        try{UserMessagingPlatform.showPrivacyOptionsForm(activity,error->{
            if(!valid()||generation!=g)return;
            granted=error==null&&consent.canRequestAds();start();
        });}catch(RuntimeException e){granted=false;}
    }
    private void start(){
        if(!valid()||!active||!eligible||consent==null)return;
        if(!requested){
            requested=true; final int g=++generation;
            try{consent.requestConsentInfoUpdate(activity,new ConsentRequestParameters.Builder().build(),()->{
                if(!valid()||generation!=g)return;
                if(!active||!eligible){requested=false;return;}
                try{UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity,error->{
                    if(!valid()||generation!=g)return;
                    granted=error==null&&consent.canRequestAds();start();
                });}catch(RuntimeException e){granted=false;}
            },error->{if(valid()&&generation==g){granted=false;clearAd();}});
            }catch(RuntimeException e){granted=false;}
            return;
        }
        if(!allowed()||initializing||ad!=null||attempted)return;
        if(!initialized){
            initializing=true;
            try{MobileAds.initialize(activity,status->activity.runOnUiThread(()->{
                initializing=false;initialized=true;start();
            }));}catch(RuntimeException e){initializing=false;attempted=true;}
            return;
        }
        attempted=true;
        slot.post(()->{
            if(!allowed()||ad!=null){attempted=false;return;}
            int width=Math.round(((View)slot.getParent()).getWidth()/activity.getResources().getDisplayMetrics().density);
            if(width<120)return;
            try{
                AdView next=new AdView(activity);
                next.setAdUnitId(BuildConfig.PASSPORT_BANNER_ID);
                next.setAdSize(AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(activity,width));
                ad=next;
                slot.addView(next,new LinearLayout.LayoutParams(-2,-2));
                next.setAdListener(new AdListener(){
                    @Override public void onAdLoaded(){
                        if(ad!=next)return;
                        if(!allowed()){clearAd();return;}
                        loaded=true;slot.setVisibility(View.VISIBLE);
                    }
                    @Override public void onAdFailedToLoad(LoadAdError error){if(ad==next)clearAd();}
                });
                if(allowed())next.loadAd(new AdRequest.Builder().build());else clearAd();
            }catch(RuntimeException e){clearAd();}
        });
    }
    private void clearAd(){
        loaded=false;slot.setVisibility(View.GONE);
        if(ad!=null){AdView old=ad;ad=null;slot.removeView(old);old.destroy();}
    }
}
