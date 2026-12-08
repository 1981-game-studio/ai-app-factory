package com.factory.teleprompterkit;

import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.widget.Button;
import android.widget.TextView;
import android.widget.LinearLayout;

final class KitUi {
    static final int ACCENT=0xFF25324C;
    private KitUi(){}
    static int dp(Context c,int n){return Math.round(n*c.getResources().getDisplayMetrics().density);}
    private static GradientDrawable rounded(Context c,int color,int radius){
        GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(c,radius));return d;
    }
    static void title(TextView t){t.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));}
    static void hero(TextView t){
        t.setBackground(rounded(t.getContext(),ACCENT,18));t.setTextColor(0xFFFFFFFF);
        t.setPadding(dp(t.getContext(),20),dp(t.getContext(),18),dp(t.getContext(),20),dp(t.getContext(),18));title(t);
    }
    static void tile(TextView t){
        Context c=t.getContext();
        t.setBackground(rounded(c,0xFFE9EFF7,12));t.setTextColor(0xFF18273D);
        t.setPadding(dp(c,12),dp(c,10),dp(c,12),dp(c,10));
    }
    static void primary(Button b){
        Context c=b.getContext();b.setBackgroundTintList(null);
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x33FFFFFF),rounded(c,ACCENT,12),null));
        b.setTextColor(0xFFFFFFFF);b.setMinHeight(dp(c,52));b.setAllCaps(false);
        b.setPadding(dp(c,12),dp(c,10),dp(c,12),dp(c,10));title(b);
    }
    static void secondary(Button b){
        Context c=b.getContext();b.setBackgroundTintList(null);
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x22000000),rounded(c,0xFFE9EFF7,12),null));
        b.setTextColor(new ColorStateList(new int[][]{new int[]{-android.R.attr.state_enabled},new int[]{}},new int[]{0xFF59677B,0xFF18273D}));
        b.setMinHeight(dp(c,48));b.setAllCaps(false);b.setPadding(dp(c,10),dp(c,8),dp(c,10),dp(c,8));
    }
    static LinearLayout.LayoutParams margin(Context c,int width,int height){LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(width,height);p.setMargins(0,dp(c,5),0,dp(c,5));return p;}
}
