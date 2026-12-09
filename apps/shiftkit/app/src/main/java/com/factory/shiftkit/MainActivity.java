package com.factory.shiftkit;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.DatePickerDialog;
import android.os.Bundle;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.text.InputFilter;
import android.view.Gravity;
import android.widget.*;
import factory.ui.SystemInsets;
import factory.core.BackupUi;
import factory.core.LocalBackup;
import org.json.*;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.format.FormatStyle;
import java.time.format.TextStyle;
import java.time.temporal.WeekFields;
import java.util.Locale;

public final class MainActivity extends Activity {
 private final BackupUi backup=new BackupUi(this,"shiftkit",R.string.backup_menu,R.string.backup_export,R.string.backup_import,R.string.backup_privacy,R.string.backup_confirm,R.string.backup_saved,R.string.backup_restored,R.string.backup_invalid,R.string.backup_failed,this::snapshotBackup,MainActivity::validateBackup,this::restoreBackup,v->v.optJSONObject("overrides").length());

    private LocalDate anchor;
    private YearMonth month;
    private String cycle;
    private final java.util.Map<LocalDate,Character> overrides=new java.util.TreeMap<>();
    private static final String[] PRESETS={"DDNNOO","DDDDDOO","DDOONNOO","DENO","DD E E N N O O".replace(" ","")};
    private LinearLayout body;
    private static final YearMonth MIN=YearMonth.of(1900,1), MAX=YearMonth.of(2100,12);
    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private Locale locale(){return getResources().getConfiguration().getLocales().get(0);}
    private String date(LocalDate d){return d.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(locale()));}
    private int shiftLabel(char c){switch(c){case 'D':return R.string.day;case 'E':return R.string.evening;case 'N':return R.string.night;default:return R.string.off;}}
    private String shiftName(char c){return getString(shiftLabel(c));}
    private YearMonth bounded(YearMonth m){return m.isBefore(MIN)?MIN:m.isAfter(MAX)?MAX:m;}
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        anchor=LocalDate.now();cycle="DDNNOO";
        try{
            LocalDate stored=LocalDate.parse(getPreferences(MODE_PRIVATE).getString("anchor",anchor.toString()));
            if(stored.getYear()<1900||stored.getYear()>2100)throw new IllegalArgumentException();
            String saved=ShiftMath.normalize(getPreferences(MODE_PRIVATE).getString("cycle",cycle));
            anchor=stored;cycle=saved;
        }catch(RuntimeException ignored){}
        try{
            org.json.JSONObject data=new org.json.JSONObject(getPreferences(MODE_PRIVATE).getString("overrides","{}"));
            java.util.Iterator<String> keys=data.keys();
            while(keys.hasNext()){
                String k=keys.next();LocalDate d=LocalDate.parse(k);String code=data.getString(k);
                if(d.getYear()>=1900&&d.getYear()<=2100&&code.matches("[DENO]"))overrides.put(d,code.charAt(0));
            }
        }catch(Exception ignored){}
        month=bounded(YearMonth.now());
        if(state!=null)try{month=bounded(YearMonth.parse(state.getString("month")));}catch(RuntimeException ignored){}
        render();
    }
    @Override protected void onSaveInstanceState(Bundle out){super.onSaveInstanceState(out);out.putString("month",month.toString());}
 @Override protected void onActivityResult(int request,int result,android.content.Intent data){super.onActivityResult(request,result,data);backup.result(request,result,data);}
    @Override protected void onDestroy(){backup.close();super.onDestroy();}
    private JSONObject snapshotBackup() throws JSONException {
        JSONObject data=new JSONObject();
        for(java.util.Map.Entry<LocalDate,Character> e:overrides.entrySet())data.put(e.getKey().toString(),String.valueOf(e.getValue()));
        return new JSONObject().put("anchor",anchor.toString()).put("cycle",cycle).put("overrides",data);
    }
    private static LocalDate backupDate(Object value) throws JSONException {
        String text=LocalBackup.text(value,10,true);
        LocalDate d=LocalDate.parse(text);
        if(d.getYear()<1900||d.getYear()>2100||!d.toString().equals(text))throw new JSONException("Invalid date");
        return d;
    }
    private static JSONObject validateBackup(JSONObject raw) throws JSONException {
        LocalDate anchor=backupDate(raw.get("anchor"));
        String cycle=ShiftMath.normalize(LocalBackup.text(raw.get("cycle"),60,true));
        JSONObject edits=raw.getJSONObject("overrides"),clean=new JSONObject();
        if(edits.length()>73414)throw new JSONException("Too many overrides");
        java.util.Iterator<String> keys=edits.keys();
        while(keys.hasNext()){
            String key=keys.next();backupDate(key);
            String code=LocalBackup.text(edits.get(key),1,true);
            if(!code.matches("[DENO]"))throw new JSONException("Invalid shift");
            clean.put(key,code);
        }
        return new JSONObject().put("anchor",anchor.toString()).put("cycle",cycle).put("overrides",clean);
    }
    private boolean restoreBackup(JSONObject valid) throws JSONException {
        LocalDate next=backupDate(valid.get("anchor"));String pattern=valid.getString("cycle");
        JSONObject edits=valid.getJSONObject("overrides");java.util.Map<LocalDate,Character> replacement=new java.util.TreeMap<>();
        java.util.Iterator<String> keys=edits.keys();while(keys.hasNext()){String k=keys.next();replacement.put(LocalDate.parse(k),edits.getString(k).charAt(0));}
        java.util.Map<String,Object> prefs=new java.util.HashMap<>();
        prefs.put("anchor",next.toString());prefs.put("cycle",pattern);prefs.put("overrides",edits.toString());
        if(!LocalBackup.replace(getPreferences(MODE_PRIVATE),prefs))return false;
        anchor=next;cycle=pattern;overrides.clear();overrides.putAll(replacement);month=YearMonth.from(anchor);render();return true;
    }
    private void save(){
        org.json.JSONObject data=new org.json.JSONObject();
        try{for(java.util.Map.Entry<LocalDate,Character> e:overrides.entrySet())data.put(e.getKey().toString(),String.valueOf(e.getValue()));}
        catch(org.json.JSONException ex){Toast.makeText(this,R.string.save_error,Toast.LENGTH_LONG).show();return;}
        getPreferences(MODE_PRIVATE).edit().putString("anchor",anchor.toString()).putString("cycle",cycle).putString("overrides",data.toString()).apply();
    }
    private char effective(LocalDate d){return ShiftMath.effectiveShift(anchor,cycle,d,overrides);}
    private void selectPreset(){
        String[] names=new String[PRESETS.length];for(int i=0;i<PRESETS.length;i++)names[i]=PRESETS[i];
        new AlertDialog.Builder(this).setTitle(R.string.presets).setItems(names,(dialog,index)->{
            cycle=PRESETS[index];save();render();
        }).setNegativeButton(android.R.string.cancel,null).show();
    }
    private void editDay(LocalDate d){
        String[] choices={shiftName('D'),shiftName('E'),shiftName('N'),shiftName('O'),getString(R.string.follow_cycle)};
        int current=overrides.containsKey(d)?"DENO".indexOf(overrides.get(d)):4;
        new AlertDialog.Builder(this).setTitle(date(d)).setSingleChoiceItems(choices,current,(dialog,index)->{
            if(index==4)overrides.remove(d);else overrides.put(d,"DENO".charAt(index));
            save();dialog.dismiss();render();
        }).setNegativeButton(android.R.string.cancel,null).show();
    }
    private TextView text(String value,int sp){
        TextView t=new TextView(this);t.setText(value);t.setTextSize(sp);t.setPadding(0,dp(6),0,dp(6));return t;
    }
    private Button button(String title,Runnable task){
        Button b=new Button(this);b.setText(title);b.setAllCaps(false);b.setMinHeight(dp(48));b.setOnClickListener(v->task.run());KitUi.secondary(b);return b;
    }
    private void rowCell(LinearLayout row,TextView t){row.addView(t,new LinearLayout.LayoutParams(0,-1,1));}
    private LinearLayout row(){LinearLayout line=new LinearLayout(this);line.setOrientation(LinearLayout.HORIZONTAL);return line;}
    private void render(){
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);
        body=new LinearLayout(this);body.setOrientation(LinearLayout.VERTICAL);body.setPadding(dp(16),dp(18),dp(16),dp(24));scroll.addView(body);
        body.addView(KitUi.header(this,getString(R.string.subtitle)),KitUi.margin(this,-1,-2));
        TextView current=text(date(LocalDate.now())+" · "+shiftName(effective(LocalDate.now())),20);KitUi.hero(current);body.addView(current,KitUi.margin(this,-1,-2));
        LinearLayout nav=row();
        Button prev=button("‹",()->{month=month.minusMonths(1);render();});
        prev.setContentDescription(getString(R.string.previous));prev.setEnabled(month.isAfter(MIN));
        Button next=button("›",()->{month=month.plusMonths(1);render();});
        next.setContentDescription(getString(R.string.next));next.setEnabled(month.isBefore(MAX));
        TextView caption=text(month.format(DateTimeFormatter.ofPattern("LLLL yyyy",locale())),21);caption.setGravity(Gravity.CENTER);
        nav.addView(prev,new LinearLayout.LayoutParams(dp(48),-2));nav.addView(caption,new LinearLayout.LayoutParams(0,-1,1));nav.addView(next,new LinearLayout.LayoutParams(dp(48),-2));body.addView(nav);
        body.addView(button(getString(R.string.today),()->{month=bounded(YearMonth.now());render();}));
        DayOfWeek first=WeekFields.of(locale()).getFirstDayOfWeek();
        LinearLayout header=row();
        for(int i=0;i<7;i++){TextView t=text(first.plus(i).getDisplayName(TextStyle.SHORT,locale()),12);t.setGravity(Gravity.CENTER);rowCell(header,t);}
        body.addView(header,new LinearLayout.LayoutParams(-1,dp(36)));
        int offset=Math.floorMod(month.atDay(1).getDayOfWeek().getValue()-first.getValue(),7);
        int weeks=(offset+month.lengthOfMonth()+6)/7;
        for(int w=0;w<weeks;w++){
            LinearLayout line=row();
            for(int i=0;i<7;i++){
                int day=w*7+i-offset+1;
                TextView cell=text("",14);cell.setGravity(Gravity.CENTER);
                if(day>=1&&day<=month.lengthOfMonth()){
                    LocalDate d=month.atDay(day);char code=effective(d);
                    cell.setText(day+"\n"+code+(overrides.containsKey(d)?"*":""));
                    cell.setContentDescription(date(d)+", "+shiftName(code)+(overrides.containsKey(d)?", "+getString(R.string.changed_day):""));cell.setOnClickListener(v->editDay(d));cell.setFocusable(true);
                    GradientDrawable bg=new GradientDrawable();bg.setCornerRadius(dp(7));
                    int color=code=='D'?0xFFDCE9FF:code=='E'?0xFFFFE6BC:code=='N'?0xFFE9DDFB:0xFFD8EFE4;
                    bg.setColor(color);bg.setStroke(dp(d.equals(LocalDate.now())?2:1),d.equals(LocalDate.now())?0xFF245DB0:0xFFD0D7DF);
                    cell.setBackground(bg);cell.setTextColor(0xFF172638);
                    if(d.equals(LocalDate.now()))cell.setTypeface(null,Typeface.BOLD);
                }else cell.setImportantForAccessibility(android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO);
                LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);cell.setMinHeight(dp(58));lp.setMargins(dp(2),dp(2),dp(2),dp(2));line.addView(cell,lp);
            }
            body.addView(line,new LinearLayout.LayoutParams(-1,-2));line.setMinimumHeight(dp(61));
        }
        body.addView(text(getString(R.string.month_summary),21));
        body.addView(text(getString(R.string.edit_day_hint),14));
        int[] counts=ShiftMath.counts(anchor,cycle,month,overrides);
        for(int i=0;i<4;i+=2){LinearLayout summary=row();for(int k=i;k<i+2;k++){char c="DENO".charAt(k);TextView stat=text(shiftName(c)+"\n"+getString(R.string.days,counts[k]),17);KitUi.tile(stat);LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(0,-2,1);sp.setMargins(dp(3),dp(4),dp(3),dp(4));summary.addView(stat,sp);}body.addView(summary);}
        body.addView(text(getString(R.string.settings),21));
        body.addView(text(getString(R.string.anchor,date(anchor)),16));
        body.addView(button(getString(R.string.change_anchor),()->pickAnchor()));
        body.addView(text(getString(R.string.current_cycle,cycle),16));
        body.addView(button(getString(R.string.presets),()->selectPreset()));
        body.addView(button(getString(R.string.change_cycle),()->editCycle()));
        body.addView(text(getString(R.string.explanation),14));
        body.addView(button(getString(R.string.backup_menu),backup::menu));
        setContentView(scroll);SystemInsets.apply(this,body);
    }
    private void pickAnchor(){
        DatePickerDialog d=new DatePickerDialog(this,(v,y,m,day)->{anchor=LocalDate.of(y,m+1,day);month=YearMonth.from(anchor);save();render();},anchor.getYear(),anchor.getMonthValue()-1,anchor.getDayOfMonth());
        java.util.Calendar low=java.util.Calendar.getInstance();low.clear();low.set(1900,0,1);
        java.util.Calendar high=java.util.Calendar.getInstance();high.clear();high.set(2100,11,31);
        d.getDatePicker().setMinDate(low.getTimeInMillis());d.getDatePicker().setMaxDate(high.getTimeInMillis());d.show();
    }
    private void editCycle(){
        LinearLayout layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);layout.setPadding(dp(20),dp(10),dp(20),0);
        layout.addView(text(getString(R.string.explanation),15));
        EditText e=new EditText(this);e.setText(cycle);e.setSingleLine(true);e.setContentDescription(getString(R.string.change_cycle));e.setFilters(new InputFilter[]{new InputFilter.LengthFilter(180)});KitUi.field(e);layout.addView(e);
        AlertDialog d=new AlertDialog.Builder(this).setTitle(R.string.change_cycle).setView(layout)
            .setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,null).create();
        d.setOnShowListener(x->d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
            try{cycle=ShiftMath.normalize(e.getText().toString());save();d.dismiss();render();}
            catch(IllegalArgumentException ex){e.setError(getString(R.string.invalid_cycle));}
        }));d.show();
    }
}
