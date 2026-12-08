package factory.ui;

import android.content.Context;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Opt-in design primitives for the new Kit apps. No global theme mutation. */
public final class KitDesign {
    private final int accent;
    public KitDesign(int accent){this.accent=accent;}
    public static int dp(Context c,int n){return Math.round(n*c.getResources().getDisplayMetrics().density);}
    private static boolean night(Context c){return (c.getResources().getConfiguration().uiMode&Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;}
    private static int surface(Context c){return night(c)?0xFF293447:0xFFEFF3F9;}
    private static int ink(Context c){return night(c)?0xFFF1F5FC:0xFF18273D;}
    private static int muted(Context c){return night(c)?0xFFC1CDDC:0xFF526176;}
    private static int line(Context c){return night(c)?0xFF71829A:0xFFB7C6D7;}
    private static GradientDrawable shape(Context c,int color,int radius,int stroke){
        GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(c,radius));
        if(stroke!=0)d.setStroke(dp(c,1),stroke);return d;
    }
    public void title(TextView t){t.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));}
    public void hero(TextView t){
        Context c=t.getContext();t.setBackground(shape(c,accent,20,0));t.setTextColor(0xFFFFFFFF);
        t.setPadding(dp(c,20),dp(c,20),dp(c,20),dp(c,20));title(t);
    }
    public void tile(TextView t){
        Context c=t.getContext();t.setBackground(shape(c,surface(c),14,0));t.setTextColor(ink(c));
        t.setPadding(dp(c,12),dp(c,12),dp(c,12),dp(c,12));
    }
    private void action(Button b,boolean primary){
        Context c=b.getContext();int bg=primary?accent:surface(c);
        GradientDrawable normal=shape(c,bg,14,primary?0:line(c));
        GradientDrawable disabled=shape(c,surface(c),14,line(c));
        android.graphics.drawable.StateListDrawable states=new android.graphics.drawable.StateListDrawable();
        states.addState(new int[]{-android.R.attr.state_enabled},disabled);states.addState(new int[]{},normal);
        b.setBackgroundTintList(null);b.setBackground(new RippleDrawable(ColorStateList.valueOf(primary?0x33FFFFFF:0x22000000),states,null));
        b.setTextColor(new ColorStateList(new int[][]{new int[]{-android.R.attr.state_enabled},new int[]{}},new int[]{muted(c),primary?0xFFFFFFFF:ink(c)}));
        b.setMinHeight(dp(c,primary?52:48));b.setAllCaps(false);b.setPadding(dp(c,12),dp(c,10),dp(c,12),dp(c,10));title(b);
    }
    public void primary(Button b){action(b,true);}
    public void secondary(Button b){action(b,false);}
    public void field(EditText e){
        Context c=e.getContext();
        android.graphics.drawable.StateListDrawable bg=new android.graphics.drawable.StateListDrawable();
        bg.addState(new int[]{android.R.attr.state_focused},shape(c,surface(c),12,night(c)?0xFFAFBDF8:accent));
        bg.addState(new int[]{},shape(c,surface(c),12,line(c)));
        e.setBackgroundTintList(null);e.setBackground(bg);e.setTextColor(ink(c));e.setHintTextColor(muted(c));
        e.setMinHeight(dp(c,52));e.setPadding(dp(c,14),dp(c,12),dp(c,14),dp(c,12));
    }
    public LinearLayout header(Context c,int icon,String name,String subtitle){
        LinearLayout row=new LinearLayout(c);row.setOrientation(LinearLayout.HORIZONTAL);row.setGravity(Gravity.CENTER_VERTICAL);
        row.setBackground(shape(c,surface(c),18,0));row.setPadding(dp(c,16),dp(c,16),dp(c,16),dp(c,16));
        ImageView logo=new ImageView(c);logo.setImageResource(icon);logo.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        LinearLayout.LayoutParams ip=new LinearLayout.LayoutParams(dp(c,56),dp(c,56));ip.setMarginEnd(dp(c,14));row.addView(logo,ip);
        LinearLayout labels=new LinearLayout(c);labels.setOrientation(LinearLayout.VERTICAL);
        TextView h=new TextView(c);h.setText(name);h.setTextSize(23);h.setTextColor(ink(c));title(h);
        if(android.os.Build.VERSION.SDK_INT>=28)h.setAccessibilityHeading(true);labels.addView(h);
        if(subtitle!=null&&!subtitle.isEmpty()){TextView d=new TextView(c);d.setText(subtitle);d.setTextSize(14);d.setTextColor(muted(c));d.setPadding(0,dp(c,4),0,0);labels.addView(d);}
        row.addView(labels,new LinearLayout.LayoutParams(0,-2,1));return row;
    }
    public static LinearLayout.LayoutParams margin(Context c,int width,int height){
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(width,height);p.setMargins(0,dp(c,5),0,dp(c,5));return p;
    }
}
