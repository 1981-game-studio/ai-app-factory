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
import factory.core.BackupUi;
import factory.core.LocalBackup;
import org.json.*;

public final class MainActivity extends Activity {
 private final BackupUi backup=new BackupUi(this,"teleprompterkit",R.string.backup_menu,R.string.backup_export,R.string.backup_import,R.string.backup_privacy,R.string.backup_confirm,R.string.backup_saved,R.string.backup_restored,R.string.backup_invalid,R.string.backup_failed,this::snapshotBackup,MainActivity::validateBackup,this::restoreBackup,v->v.optJSONArray("scripts").length(),2,1,2);

 private final Handler handler=new Handler(Looper.getMainLooper());
 private EditText scriptEditor;
 private ScrollView prompt;
 private TextView promptText,status;
 private Button play;
 private LinearLayout root;
 private String script="";
 private String scriptTitle="";
 private final java.util.ArrayList<org.json.JSONObject> library=new java.util.ArrayList<>();
 private int activeScript=0;
 private boolean focusMode=false;
 private static final int MAX_SCRIPTS=50;
 private int speed=50,size=36,countdown=3;
 private long countdownDeadline;
 private boolean counting,importing;
 private static final int IMPORT_TEXT=213;
 private final java.util.concurrent.ExecutorService importer=java.util.concurrent.Executors.newSingleThreadExecutor();
 private final Runnable countdownTick=new Runnable(){public void run(){if(!counting||!reading||prompt==null)return;int seconds=PromptMath.secondsLeft(countdownDeadline,SystemClock.elapsedRealtime());if(seconds==0){counting=false;beginScroll();}else{play.setText(getString(R.string.countdown_remaining,seconds));status.setText(getString(R.string.countdown_remaining,seconds));handler.postDelayed(this,100);}}};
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
  loadLibrary(pref);
  speed=Math.max(10,Math.min(180,pref.getInt("speed",50)));
  size=Math.max(20,Math.min(72,pref.getInt("size",36)));
  mirror=pref.getBoolean("mirror",false);countdown=Math.max(0,Math.min(10,pref.getInt("countdown",3)));
  if(state!=null){reading=state.getBoolean("reading")&&PromptMath.validScript(script);focusMode=reading&&state.getBoolean("focus");position=Math.max(0,state.getDouble("position"));}
  render();
 }
 private org.json.JSONObject entry(String title,String text){
  org.json.JSONObject item=new org.json.JSONObject();
  try{item.put("title",title);item.put("text",text);}catch(org.json.JSONException ex){throw new IllegalStateException(ex);}
  return item;
 }
 private void loadLibrary(android.content.SharedPreferences pref){
  try{
   org.json.JSONArray stored=new org.json.JSONArray(pref.getString("script_library","[]"));
   if(stored.length()>MAX_SCRIPTS)throw new IllegalArgumentException();
   for(int i=0;i<stored.length();i++){org.json.JSONObject item=stored.getJSONObject(i);String name=item.getString("title"),text=item.getString("text");if(name.length()>60||text.length()>30000)throw new IllegalArgumentException();library.add(entry(name,text));}
   if(!library.isEmpty()){activeScript=Math.max(0,Math.min(library.size()-1,pref.getInt("active_script",0)));readScript(activeScript);return;}
  }catch(Exception ex){library.clear();Toast.makeText(this,R.string.library_error,Toast.LENGTH_LONG).show();}
  activeScript=0;library.add(entry("",script));
 }
 private void readScript(int index){activeScript=index;scriptTitle=library.get(index).optString("title","");script=library.get(index).optString("text","");position=0;}
 @Override protected void onActivityResult(int request,int result,android.content.Intent data){super.onActivityResult(request,result,data);if(backup.result(request,result,data))return;
  if(request!=IMPORT_TEXT||result!=RESULT_OK||data==null||data.getData()==null||importing)return;
  if(library.size()>=MAX_SCRIPTS){Toast.makeText(this,R.string.script_limit,Toast.LENGTH_LONG).show();return;}
  android.net.Uri uri=data.getData();importing=true;
  importer.execute(()->{
   String text=null;try(java.io.InputStream in=getContentResolver().openInputStream(uri)){text=PromptMath.importedText(factory.core.BackupStreams.read(in,120004));}catch(Exception ignored){}
   final String imported=text;
   runOnUiThread(()->{
    importing=false;if(isDestroyed()||isFinishing())return;
    if(imported==null){Toast.makeText(this,R.string.import_failed,Toast.LENGTH_LONG).show();return;}
    if(reading||library.size()>=MAX_SCRIPTS){Toast.makeText(this,R.string.import_failed,Toast.LENGTH_LONG).show();return;}
    save();java.util.ArrayList<JSONObject> next=new java.util.ArrayList<>(library);
    next.add(entry("",imported));int selected=next.size()-1;
    java.util.Map<String,Object> prefs=new java.util.HashMap<>();
    prefs.put("script_library",new JSONArray(next).toString());prefs.put("active_script",selected);prefs.put("script",imported);
    if(!LocalBackup.replace(getPreferences(MODE_PRIVATE),prefs)){Toast.makeText(this,R.string.import_failed,Toast.LENGTH_LONG).show();return;}
    scriptEditor=null;library.clear();library.addAll(next);readScript(selected);render();Toast.makeText(this,R.string.import_saved,Toast.LENGTH_SHORT).show();
   });
  });
 }
 private void importText(){
  if(importing)return;
  if(library.size()>=MAX_SCRIPTS){Toast.makeText(this,R.string.script_limit,Toast.LENGTH_LONG).show();return;}
  save();try{startActivityForResult(new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT).setType("text/plain").addCategory(android.content.Intent.CATEGORY_OPENABLE),IMPORT_TEXT);}
  catch(RuntimeException error){Toast.makeText(this,R.string.import_failed,Toast.LENGTH_LONG).show();}
 }
 private JSONObject snapshotBackup() throws JSONException {
  save();return new JSONObject().put("scripts",new JSONArray(library)).put("active",activeScript)
   .put("speed",speed).put("size",size).put("mirror",mirror).put("countdown",countdown);
 }
 private static JSONObject validateBackup(JSONObject raw) throws JSONException {
  JSONArray source=raw.getJSONArray("scripts"),clean=new JSONArray();
  if(source.length()<1||source.length()>MAX_SCRIPTS)throw new JSONException("Invalid library size");
  for(int i=0;i<source.length();i++){
   JSONObject item=source.getJSONObject(i);
   clean.put(new JSONObject().put("title",LocalBackup.text(item.get("title"),60,false))
      .put("text",LocalBackup.text(item.get("text"),30000,false)));
  }
  return new JSONObject().put("scripts",clean)
   .put("active",LocalBackup.boundedInt(raw.get("active"),0,clean.length()-1))
   .put("speed",LocalBackup.boundedInt(raw.get("speed"),10,180))
   .put("size",LocalBackup.boundedInt(raw.get("size"),20,72))
   .put("mirror",LocalBackup.bool(raw.get("mirror"))).put("countdown",raw.has("countdown")?LocalBackup.boundedInt(raw.get("countdown"),0,10):3);
 }
 private boolean restoreBackup(JSONObject valid) throws JSONException {
  JSONArray entries=valid.getJSONArray("scripts");int selected=valid.getInt("active");
  java.util.ArrayList<JSONObject> next=new java.util.ArrayList<>();
  for(int i=0;i<entries.length();i++)next.add(entries.getJSONObject(i));
  int nextSpeed=valid.getInt("speed"),nextSize=valid.getInt("size");boolean nextMirror=valid.getBoolean("mirror");
  java.util.Map<String,Object> prefs=new java.util.HashMap<>();
  prefs.put("script_library",entries.toString());prefs.put("active_script",selected);
  prefs.put("script",next.get(selected).getString("text"));prefs.put("speed",nextSpeed);prefs.put("size",nextSize);prefs.put("mirror",nextMirror);int nextCountdown=valid.getInt("countdown");prefs.put("countdown",nextCountdown);
  if(!LocalBackup.replace(getPreferences(MODE_PRIVATE),prefs))return false;
  stop();scriptEditor=null;library.clear();library.addAll(next);readScript(selected);speed=nextSpeed;size=nextSize;mirror=nextMirror;countdown=nextCountdown;
  reading=false;focusMode=false;render();return true;
 }
 private void save(){if(scriptEditor!=null)script=scriptEditor.getText().toString();
  library.set(activeScript,entry(scriptTitle,script));
  getPreferences(MODE_PRIVATE).edit().putString("script",script).putString("script_library",new org.json.JSONArray(library).toString()).putInt("active_script",activeScript).putInt("speed",speed).putInt("size",size).putBoolean("mirror",mirror).putInt("countdown",countdown).apply();
 }
 private String titleOf(int index){String name=library.get(index).optString("title","");return name.isEmpty()?getString(R.string.script_number,index+1):name;}
 private void chooseScript(){
  save();String[] names=new String[library.size()];for(int i=0;i<names.length;i++)names[i]=titleOf(i);
  new android.app.AlertDialog.Builder(this).setTitle(R.string.choose_script).setSingleChoiceItems(names,activeScript,(dialog,index)->{dialog.dismiss();scriptEditor=null;readScript(index);save();render();}).setNegativeButton(android.R.string.cancel,null).show();
 }
 private void addScript(){
  if(library.size()>=MAX_SCRIPTS){Toast.makeText(this,R.string.script_limit,Toast.LENGTH_LONG).show();return;}
  save();library.add(entry("",""));scriptEditor=null;readScript(library.size()-1);save();render();
 }
 private void renameScript(){
  EditText input=new EditText(this);input.setSingleLine(true);input.setHint(R.string.script_title);input.setFilters(new InputFilter[]{new InputFilter.LengthFilter(60)});input.setText(scriptTitle);KitUi.field(input);
  new android.app.AlertDialog.Builder(this).setTitle(R.string.script_title).setView(input).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(dialog,which)->{scriptTitle=input.getText().toString().trim();save();render();}).show();
 }
 private void deleteScript(){
  new android.app.AlertDialog.Builder(this).setMessage(R.string.confirm_delete_script).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(dialog,which)->{
   library.remove(activeScript);if(library.isEmpty())library.add(entry("",""));scriptEditor=null;readScript(Math.min(activeScript,library.size()-1));save();render();
  }).show();
 }
 private void toggleFocus(){
  if(prompt!=null)position=prompt.getScrollY()/getResources().getDisplayMetrics().density;
  stop();focusMode=!focusMode;render();
 }
 private void updateSystemBars(){
  android.view.View decor=getWindow().getDecorView();
  if(android.os.Build.VERSION.SDK_INT>=30){
   android.view.WindowInsetsController controller=getWindow().getInsetsController();
   if(controller!=null){if(reading&&focusMode){controller.setSystemBarsBehavior(android.view.WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);controller.hide(android.view.WindowInsets.Type.systemBars());}else controller.show(android.view.WindowInsets.Type.systemBars());}
  }else decor.setSystemUiVisibility(reading&&focusMode?android.view.View.SYSTEM_UI_FLAG_FULLSCREEN|android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|android.view.View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY:0);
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
  scriptEditor=null;prompt=null;promptText=null;play=null;status=null;
  root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(dp(16),dp(12),dp(16),dp(12));
  if(!reading)root.addView(KitUi.header(this,getString(R.string.offline)),KitUi.margin(this,-1,-2));
  if(!reading){
   ScrollView setup=new ScrollView(this);setup.setFillViewport(true);
   LinearLayout form=new LinearLayout(this);form.setOrientation(LinearLayout.VERTICAL);setup.addView(form);
   root.addView(setup,new LinearLayout.LayoutParams(-1,0,1));
   TextView currentScript=label(titleOf(activeScript),20);KitUi.tile(currentScript);form.addView(currentScript,KitUi.margin(this,-1,-2));
   form.addView(button(R.string.choose_script,()->chooseScript()));
   form.addView(button(R.string.import_text,this::importText));
   form.addView(button(R.string.backup_menu,backup::menu));
   LinearLayout libraryActions=new LinearLayout(this);
   libraryActions.addView(button(R.string.new_script,()->addScript()),new LinearLayout.LayoutParams(0,-2,1));
   libraryActions.addView(button(R.string.script_title,()->renameScript()),new LinearLayout.LayoutParams(0,-2,1));form.addView(libraryActions);
   form.addView(label(getString(R.string.script),16));
   scriptEditor=new EditText(this);scriptEditor.setGravity(Gravity.TOP);scriptEditor.setHint(R.string.script);scriptEditor.setMinLines(6);scriptEditor.setMaxLines(12);
   scriptEditor.setFilters(new InputFilter[]{new InputFilter.LengthFilter(30000)});scriptEditor.setText(script);KitUi.field(scriptEditor);form.addView(scriptEditor,KitUi.margin(this,-1,-2));
   Button read=button(R.string.read,()->{save();if(!PromptMath.validScript(script)){scriptEditor.setError(getString(R.string.invalid));return;}reading=true;position=0;render();});KitUi.primary(read);form.addView(read,KitUi.margin(this,-1,-2));
   addSettings(form);
   form.addView(button(R.string.delete_script,()->deleteScript()));
   form.addView(label(getString(R.string.offline),14));
  }else{
   prompt=new ScrollView(this);prompt.setFillViewport(true);prompt.setBackgroundColor(Color.BLACK);
   promptText=new TextView(this);promptText.setTextColor(Color.WHITE);promptText.setTextSize(size);promptText.setText(script);
   promptText.setGravity(Gravity.CENTER_HORIZONTAL);promptText.setPadding(dp(16),dp(100),dp(16),dp(180));promptText.setScaleX(mirror?-1:1);
   prompt.addView(promptText,new ScrollView.LayoutParams(-1,-2));
   root.addView(prompt,new LinearLayout.LayoutParams(-1,0,1));
   prompt.post(()->{if(prompt!=null)prompt.scrollTo(0,Math.round((float)(position*getResources().getDisplayMetrics().density)));});
   status=label(getString(R.string.paused),14);if(!focusMode)root.addView(status);
   LinearLayout actions=new LinearLayout(this);play=button(R.string.play,()->{if(running||counting)stop();else start();});KitUi.primary(play);actions.addView(play,new LinearLayout.LayoutParams(0,-2,1));
   if(!focusMode){actions.addView(button(R.string.reset,()->{stop();position=0;prompt.scrollTo(0,0);}),new LinearLayout.LayoutParams(0,-2,1));
   actions.addView(button(R.string.edit,()->{stop();reading=false;focusMode=false;render();}),new LinearLayout.LayoutParams(0,-2,1));}
   actions.addView(button(focusMode?R.string.exit_focus:R.string.focus_mode,()->toggleFocus()),new LinearLayout.LayoutParams(0,-2,1));root.addView(actions);
   if(!focusMode)root.addView(button(R.string.display_settings,()->{stop();ScrollView sc=new ScrollView(this);LinearLayout panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setPadding(dp(18),dp(12),dp(18),dp(12));sc.addView(panel);addSettings(panel);new android.app.AlertDialog.Builder(this).setTitle(R.string.display_settings).setView(sc).setPositiveButton(android.R.string.ok,(d,w)->save()).show();}),KitUi.margin(this,-1,-2));
  }
  setContentView(root);SystemInsets.apply(this,root);updateSystemBars();
 }
 private void addSettings(LinearLayout parent){
  slider(parent,R.string.countdown_setting,0,10,countdown,n->countdown=n);
  slider(parent,R.string.speed,10,180,speed,n->speed=n);
  slider(parent,R.string.size,20,72,size,n->{size=n;if(promptText!=null)promptText.setTextSize(n);});
  Switch toggle=new Switch(this);toggle.setText(R.string.mirror);toggle.setChecked(mirror);toggle.setOnCheckedChangeListener((v,on)->{mirror=on;if(promptText!=null)promptText.setScaleX(on?-1:1);save();});parent.addView(toggle);
 }
 private void start(){if(prompt==null||running||counting)return;if(countdown==0){beginScroll();return;}counting=true;countdownDeadline=SystemClock.elapsedRealtime()+countdown*1000L;getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);handler.post(countdownTick);}
 private void beginScroll(){if(prompt==null)return;position=prompt.getScrollY()/getResources().getDisplayMetrics().density;running=true;last=SystemClock.elapsedRealtime();play.setText(R.string.pause);status.setText(R.string.playing);getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);handler.post(tick);}
 private void stop(){counting=false;handler.removeCallbacks(countdownTick);running=false;handler.removeCallbacks(tick);getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);if(play!=null)play.setText(R.string.play);if(reading&&status!=null)status.setText(R.string.paused);}
 @Override public void onBackPressed(){if(reading&&focusMode){toggleFocus();}else if(reading){stop();reading=false;render();}else super.onBackPressed();}
 @Override protected void onPause(){stop();save();super.onPause();}
 @Override protected void onDestroy(){backup.close();importer.shutdown();handler.removeCallbacks(countdownTick);handler.removeCallbacks(tick);super.onDestroy();}
 @Override protected void onSaveInstanceState(Bundle state){if(prompt!=null)position=prompt.getScrollY()/getResources().getDisplayMetrics().density;state.putBoolean("reading",reading);state.putBoolean("focus",focusMode);state.putDouble("position",position);save();super.onSaveInstanceState(state);}
}
