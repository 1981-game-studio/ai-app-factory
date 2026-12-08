package com.factory.teleprompterkit;

import android.app.Activity;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.graphics.Color;
import android.text.InputFilter;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.*;
import factory.ui.SystemInsets;

public final class MainActivity extends Activity {
 private final Handler handler=new Handler(Looper.getMainLooper());
 private EditText scriptEditor;
 private ScrollView prompt;
 private TextView promptText,status;
 private Button play;
 private LinearLayout root;
 private String script="";
 private int speed=50,size=36;
 private boolean mirror=false,reading=false,running=false;
 private double position=0;
 private long last;
 private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 private final Runnable tick=new Runnable(){public void run(){
  if(!running||prompt==null)return;
  long now=SystemClock.elapsedRealtime();
  int max=Math.max(0,prompt.getChildAt(0).getHeight()-prompt.getHeight());
  int maxDp=(int)Math.ceil(max/getResources().getDisplayMetrics().density);
  position=PromptMath.advance(position,speed*1.0,Math.min(100,Math.max(0,now-last)),maxDp);
  prompt.scrollTo(0,Math.round((float)(position*getResources().getDisplayMetrics().density)));
  last=now;
  if(position>=maxDp){stop();return;}
  handler.postDelayed(this,16);
 }};
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  var pref=getPreferences(MODE_PRIVATE);
  script=pref.getString("script","");if(script.length()>30000)script="";
  speed=Math.max(10,Math.min(180,pref.getInt("speed",50)));
  size=Math.max(20,Math.min(72,pref.getInt("size",36)));
  mirror=pref.getBoolean("mirror",false);
  if(state!=null){reading=state.getBoolean("reading");position=Math.max(0,state.getDouble("position"));}
  render();
 }
 private void save(){if(scriptEditor!=null)script=scriptEditor.getText().toString();
  getPreferences(MODE_PRIVATE).edit().putString("script",script).putInt("speed",speed).putInt("size",size).putBoolean("mirror",mirror).apply();
 }
 private TextView label(String value,int sp){TextView t=new TextView(this);t.setText(value);t.setTextSize(sp);t.setPadding(0,dp(6),0,dp(6));return t;}
 private Button button(int id,Runnable action){Button b=new Button(this);b.setText(id);b.setAllCaps(false);b.setMinHeight(dp(48));b.setOnClickListener(v->action.run());KitUi.secondary(b);return b;}
 private void slider(LinearLayout parent,int title,int min,int max,int initial,java.util.function.IntConsumer action){
  TextView label=label(getString(title,initial),16);parent.addView(label);
  SeekBar bar=new SeekBar(this);bar.setMax(max-min);bar.setProgress(initial-min);bar.setContentDescription(getString(title,initial));parent.addView(bar);
  bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
   public void onStartTrackingTouch(SeekBar s){}
   public void onStopTrackingTouch(SeekBar s){save();}
   public void onProgressChanged(SeekBar s,int v,boolean user){int n=min+v;label.setText(getString(title,n));bar.setContentDescription(getString(title,n));action.accept(n);}
  });
 }
 private void render(){
  scriptEditor=null;prompt=null;promptText=null;play=null;
  root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(dp(16),dp(12),dp(16),dp(12));
  if(!reading){TextView heading=label("TeleprompterKit",28);KitUi.title(heading);root.addView(heading);}
  if(!reading){
   ScrollView setup=new ScrollView(this);setup.setFillViewport(true);
   LinearLayout form=new LinearLayout(this);form.setOrientation(LinearLayout.VERTICAL);setup.addView(form);
   root.addView(setup,new LinearLayout.LayoutParams(-1,0,1));
   form.addView(label(getString(R.string.script),16));
   scriptEditor=new EditText(this);scriptEditor.setGravity(Gravity.TOP);scriptEditor.setHint(R.string.script);scriptEditor.setMinLines(6);scriptEditor.setMaxLines(12);
   scriptEditor.setFilters(new InputFilter[]{new InputFilter.LengthFilter(30000)});scriptEditor.setText(script);form.addView(scriptEditor);
   Button read=button(R.string.read,()->{save();if(!PromptMath.validScript(script)){scriptEditor.setError(getString(R.string.invalid));return;}reading=true;position=0;render();});KitUi.primary(read);form.addView(read,KitUi.margin(this,-1,-2));
   addSettings(form);
   form.addView(label(getString(R.string.offline),14));
  }else{
   prompt=new ScrollView(this);prompt.setFillViewport(true);prompt.setBackgroundColor(Color.BLACK);
   promptText=new TextView(this);promptText.setTextColor(Color.WHITE);promptText.setTextSize(size);promptText.setText(script);
   promptText.setGravity(Gravity.CENTER_HORIZONTAL);promptText.setPadding(dp(16),dp(100),dp(16),dp(180));promptText.setScaleX(mirror?-1:1);
   prompt.addView(promptText,new ScrollView.LayoutParams(-1,-2));
   root.addView(prompt,new LinearLayout.LayoutParams(-1,0,1));
   prompt.post(()->{if(prompt!=null)prompt.scrollTo(0,Math.round((float)(position*getResources().getDisplayMetrics().density)));});
   status=label(getString(R.string.paused),14);root.addView(status);
   LinearLayout actions=new LinearLayout(this);play=button(R.string.play,()->{if(running)stop();else start();});KitUi.primary(play);actions.addView(play,new LinearLayout.LayoutParams(0,-2,1));
   actions.addView(button(R.string.reset,()->{stop();position=0;prompt.scrollTo(0,0);}),new LinearLayout.LayoutParams(0,-2,1));
   actions.addView(button(R.string.edit,()->{stop();reading=false;render();}),new LinearLayout.LayoutParams(0,-2,1));root.addView(actions);
   root.addView(button(R.string.display_settings,()->{stop();ScrollView sc=new ScrollView(this);LinearLayout panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setPadding(dp(18),dp(12),dp(18),dp(12));sc.addView(panel);addSettings(panel);new android.app.AlertDialog.Builder(this).setTitle(R.string.display_settings).setView(sc).setPositiveButton(android.R.string.ok,(d,w)->save()).show();}),KitUi.margin(this,-1,-2));
  }
  setContentView(root);SystemInsets.apply(this,root);
 }
 private void addSettings(LinearLayout parent){
  slider(parent,R.string.speed,10,180,speed,n->speed=n);
  slider(parent,R.string.size,20,72,size,n->{size=n;if(promptText!=null)promptText.setTextSize(n);});
  Switch toggle=new Switch(this);toggle.setText(R.string.mirror);toggle.setChecked(mirror);toggle.setOnCheckedChangeListener((v,on)->{mirror=on;if(promptText!=null)promptText.setScaleX(on?-1:1);save();});parent.addView(toggle);
 }
 private void start(){if(prompt==null)return;position=prompt.getScrollY()/getResources().getDisplayMetrics().density;running=true;last=SystemClock.elapsedRealtime();play.setText(R.string.pause);status.setText(R.string.playing);getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);handler.post(tick);}
 private void stop(){running=false;handler.removeCallbacks(tick);getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);if(play!=null)play.setText(R.string.play);if(reading&&status!=null)status.setText(R.string.paused);}
 @Override protected void onPause(){stop();save();super.onPause();}
 @Override protected void onDestroy(){handler.removeCallbacks(tick);super.onDestroy();}
 @Override protected void onSaveInstanceState(Bundle state){if(prompt!=null)position=prompt.getScrollY()/getResources().getDisplayMetrics().density;state.putBoolean("reading",reading);state.putDouble("position",position);save();super.onSaveInstanceState(state);}
}
