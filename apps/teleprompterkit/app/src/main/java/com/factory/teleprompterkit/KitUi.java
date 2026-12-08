package com.factory.teleprompterkit;

import android.content.Context;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import factory.ui.KitDesign;

/** App-specific brand adapter; layout primitives live in the shared UI package. */
final class KitUi {
    static final int ACCENT=0xFF25324C;
    private static final KitDesign DESIGN=new KitDesign(ACCENT);
    private KitUi(){}
    static void title(TextView t){DESIGN.title(t);}
    static void hero(TextView t){DESIGN.hero(t);}
    static void tile(TextView t){DESIGN.tile(t);}
    static void primary(Button b){DESIGN.primary(b);}
    static void secondary(Button b){DESIGN.secondary(b);}
    static void field(EditText e){DESIGN.field(e);}
    static LinearLayout header(Context c,String subtitle){return DESIGN.header(c,R.drawable.ic_launcher,c.getString(R.string.app_name),subtitle);}
    static LinearLayout.LayoutParams margin(Context c,int w,int h){return KitDesign.margin(c,w,h);}
}
