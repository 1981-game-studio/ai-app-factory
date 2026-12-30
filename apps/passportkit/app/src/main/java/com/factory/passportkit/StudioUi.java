package com.factory.passportkit;

import android.content.Context;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.graphics.drawable.StateListDrawable;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/** PassportKit-specific studio palette and native components; does not modify other Kit apps. */
final class StudioUi {
    public final Context context;
    public final int background, surface, ink, muted, outline, accent, onAccent, tint;
    public StudioUi(Context context) {
        this.context=context;
        boolean night=(context.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
        background=night?0xff12171f:0xffffffff;
        surface=night?0xff12171f:Color.WHITE;
        ink=night?0xfff7faff:0xff15233b;
        muted=night?0xffabb8cc:0xff60718b;
        outline=night?0xff343e50:0xffe1e7ef;
        accent=night?0xff78aaff:0xff205ff5;
        onAccent=night?0xff15233b:Color.WHITE;
        tint=night?0xff1c2d49:0xffeff5ff;
    }
    public int dp(float n){return Math.round(n*context.getResources().getDisplayMetrics().density);}
    public GradientDrawable shape(int color,int radius,int border){
        GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(radius));if(border!=0)d.setStroke(dp(1),border);return d;
    }
    public LinearLayout.LayoutParams space(int height,int top,int bottom){
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,height);p.setMargins(0,dp(top),0,dp(bottom));return p;
    }
    public LinearLayout column(){
        LinearLayout v=new LinearLayout(context){
            @Override protected void onMeasure(int w,int h){int max=dp(640);int size=View.MeasureSpec.getSize(w);if(size>max)w=View.MeasureSpec.makeMeasureSpec(max,View.MeasureSpec.EXACTLY);super.onMeasure(w,h);}
        };v.setOrientation(LinearLayout.VERTICAL);v.setPadding(dp(20),dp(16),dp(20),dp(28));return v;
    }
    public LinearLayout card(LinearLayout parent){
        LinearLayout v=new LinearLayout(context);v.setOrientation(LinearLayout.VERTICAL);v.setPadding(dp(16),dp(14),dp(16),dp(14));v.setBackground(shape(surface,18,outline));parent.addView(v,space(-2,5,10));return v;
    }
    public TextView text(String text,int size,boolean heading){
        TextView v=new TextView(context);v.setText(text);v.setTextSize(size);v.setTextColor(heading?ink:muted);v.setPadding(0,dp(6),0,dp(6));if(heading)v.setTypeface(Typeface.DEFAULT_BOLD);return v;
    }
    public void button(Button b,boolean primary){
        StateListDrawable states=new StateListDrawable();
        states.addState(new int[]{-android.R.attr.state_enabled},shape(tint,14,outline));
        states.addState(new int[]{},new RippleDrawable(ColorStateList.valueOf(0x22808080),shape(primary?0xff205ff5:surface,14,primary?0:outline),null));
        b.setBackgroundTintList(null);b.setBackground(states);b.setTextColor(new ColorStateList(new int[][]{new int[]{-android.R.attr.state_enabled},new int[]{}},new int[]{muted,primary?Color.WHITE:ink}));
        b.setStateListAnimator(null);b.setAllCaps(false);b.setTextSize(15);b.setMinHeight(dp(52));b.setMinimumHeight(dp(52));b.setPadding(dp(12),dp(10),dp(12),dp(10));b.setGravity(Gravity.CENTER);
    }
    public void profileCard(Button b,boolean selected){
        button(b,false);
        b.setMinHeight(dp(70));b.setMinimumHeight(dp(70));
        b.setMinWidth(0);b.setMinimumWidth(0);
        b.setTextColor(ink);
        b.setGravity(Gravity.START|Gravity.CENTER_VERTICAL);
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x22808080),shape(selected?tint:surface,16,selected?accent:outline),null));
    }
    public CharSequence lines(String title,String subtitle,int size){
        android.text.SpannableString label=new android.text.SpannableString(title+"\n"+subtitle);
        label.setSpan(new android.text.style.StyleSpan(Typeface.BOLD),0,title.length(),0);
        label.setSpan(new android.text.style.RelativeSizeSpan(size/15f),0,title.length(),0);
        label.setSpan(new android.text.style.RelativeSizeSpan(.88f),title.length()+1,label.length(),0);
        label.setSpan(new android.text.style.ForegroundColorSpan(muted),title.length()+1,label.length(),0);
        return label;
    }
    public void tab(Button b,boolean selected){
        b.setBackground(shape(selected?surface:Color.TRANSPARENT,10,0));
        b.setTextColor(selected?accent:muted);
        b.setGravity(Gravity.CENTER);
        b.setPadding(dp(3),dp(8),dp(3),dp(8));
        b.setMinWidth(0);b.setMinimumWidth(0);
        b.setMinHeight(dp(48));b.setMinimumHeight(dp(48));
        b.setTextSize(14);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setAllCaps(false);
    }
    public void field(View v){v.setBackground(shape(surface,12,outline));v.setPadding(dp(12),dp(8),dp(12),dp(8));v.setMinimumHeight(dp(52));}
    public void preview(View v){v.setBackground(shape(tint,20,outline));v.setClipToOutline(true);}
}
