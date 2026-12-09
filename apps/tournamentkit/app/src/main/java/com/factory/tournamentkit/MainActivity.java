package com.factory.tournamentkit;
import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.graphics.Typeface;
import android.text.InputFilter;
import android.text.InputType;
import android.widget.*;
import factory.ui.SystemInsets;
import factory.core.BackupUi;
import factory.core.LocalBackup;
import org.json.*;
import java.util.*;

public final class MainActivity extends Activity {
 private final BackupUi backup=new BackupUi(this,"tournamentkit",R.string.backup_menu,R.string.backup_export,R.string.backup_import,R.string.backup_privacy,R.string.backup_confirm,R.string.backup_saved,R.string.backup_restored,R.string.backup_invalid,R.string.backup_failed,this::snapshotBackup,MainActivity::validateBackup,this::restoreBackup,v->v.isNull("tournament")?0:1);
 private Bracket bracket;
 private LinearLayout body,overview;
 private String title="";
 private int selectedRound=0;
 private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 @Override public void onCreate(Bundle state){super.onCreate(state);load();if(state!=null)selectedRound=state.getInt("round",0);render();}
 @Override protected void onSaveInstanceState(Bundle state){state.putInt("round",selectedRound);super.onSaveInstanceState(state);}
 private void load(){try{
  JSONObject d=new JSONObject(getPreferences(MODE_PRIVATE).getString("tournament","{}"));
  JSONArray names=d.getJSONArray("names");if(names.length()<2||names.length()>32)throw new IllegalArgumentException();
  ArrayList<String> list=new ArrayList<>();for(int i=0;i<names.length();i++)list.add(names.getString(i));
  Bracket b=new Bracket(list);JSONArray results=d.getJSONArray("results");
  if(results.length()>31)throw new IllegalArgumentException();
  for(int i=0;i<results.length();i++){JSONArray x=results.getJSONArray(i);if(x.length()==4){int expected=x.getInt(1);int[] c=b.children(x.getInt(0));if((x.getInt(2)>x.getInt(3)?c[0]:c[1])!=expected)throw new IllegalArgumentException();b.score(x.getInt(0),x.getInt(2),x.getInt(3));}else if(x.length()==2)b.select(x.getInt(0),x.getInt(1));else throw new IllegalArgumentException();}
  String saved=d.optString("title","");if(saved.length()>60)throw new IllegalArgumentException();
  bracket=b;title=saved;
 }catch(Exception e){bracket=null;title="";}}
 private JSONObject snapshotBackup()throws JSONException{
  if(bracket==null)return new JSONObject().put("tournament",JSONObject.NULL);
  JSONArray results=new JSONArray();
  for(int[] values:bracket.results()){JSONArray row=new JSONArray();for(int v:values)row.put(v);results.put(row);}
  return new JSONObject().put("tournament",new JSONObject().put("title",title).put("names",new JSONArray(bracket.names())).put("results",results));
 }
 private static JSONObject validateBackup(JSONObject raw)throws JSONException{
  if(raw.get("tournament")==JSONObject.NULL)return new JSONObject().put("tournament",JSONObject.NULL);
  JSONObject event=raw.getJSONObject("tournament");String title=LocalBackup.text(event.get("title"),60,false);
  JSONArray names=event.getJSONArray("names"),results=event.getJSONArray("results");
  if(names.length()<2||names.length()>32||results.length()>31)throw new JSONException("Invalid bracket size");
  List<String> participants=new ArrayList<>();
  for(int i=0;i<names.length();i++)participants.add(LocalBackup.text(names.get(i),40,true));
  Bracket check=new Bracket(participants);
  for(int i=0;i<results.length();i++){
   JSONArray row=results.getJSONArray(i);
   if(row.length()!=2&&row.length()!=4)throw new JSONException("Invalid result");
   int match=LocalBackup.boundedInt(row.get(0),1,check.size()-1),winner=LocalBackup.boundedInt(row.get(1),0,participants.size()-1);
   if(row.length()==2)check.select(match,winner);
   else{
    int a=LocalBackup.boundedInt(row.get(2),0,9999),b=LocalBackup.boundedInt(row.get(3),0,9999);
    check.score(match,a,b);
    if(check.winner(match)!=winner)throw new JSONException("Inconsistent winner");
   }
  }
  JSONArray clean=new JSONArray();
  for(int[] values:check.results()){JSONArray row=new JSONArray();for(int v:values)row.put(v);clean.put(row);}
  return new JSONObject().put("tournament",new JSONObject().put("title",title).put("names",new JSONArray(check.names())).put("results",clean));
 }
 private boolean restoreBackup(JSONObject valid)throws JSONException{
  Map<String,Object> prefs=new HashMap<>();
  prefs.put("tournament",valid.isNull("tournament")?null:valid.getJSONObject("tournament").toString());
  if(!LocalBackup.replace(getPreferences(MODE_PRIVATE),prefs))return false;
  bracket=null;title="";selectedRound=0;load();render();return true;
 }
 @Override protected void onActivityResult(int request,int result,android.content.Intent data){super.onActivityResult(request,result,data);backup.result(request,result,data);}
 @Override protected void onDestroy(){backup.close();super.onDestroy();}
 private void save(){
  if(bracket==null){getPreferences(MODE_PRIVATE).edit().remove("tournament").apply();return;}
  try{JSONArray results=new JSONArray();for(int[] x:bracket.results()){JSONArray row=new JSONArray();for(int v:x)row.put(v);results.put(row);}
   JSONObject d=new JSONObject().put("names",new JSONArray(bracket.names())).put("results",results).put("title",title);
   getPreferences(MODE_PRIVATE).edit().putString("tournament",d.toString()).apply();
  }catch(JSONException e){Toast.makeText(this,R.string.error,Toast.LENGTH_LONG).show();}
 }
 private TextView label(String s,int size){TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setPadding(0,dp(6),0,dp(6));body.addView(t);return t;}
 private Button button(String s,Runnable action){Button b=new Button(this);b.setText(s);b.setAllCaps(false);b.setMinHeight(dp(48));b.setOnClickListener(v->action.run());KitUi.secondary(b);return b;}
 private EditText field(int hint,int limit,boolean multi){EditText e=new EditText(this);e.setHint(hint);e.setContentDescription(getString(hint));e.setInputType(InputType.TYPE_CLASS_TEXT|(multi?InputType.TYPE_TEXT_FLAG_MULTI_LINE:0));e.setFilters(new InputFilter[]{new InputFilter.LengthFilter(limit)});if(multi)e.setMinLines(6);KitUi.field(e);body.addView(e,KitUi.margin(this,-1,-2));return e;}
 private String player(int i,List<String> names){return i==Bracket.BYE?getString(R.string.bye):i==Bracket.PENDING?getString(R.string.pending):names.get(i);}
 private void afterResult(int totalRounds){
  int first=bracket.size()>>(selectedRound+1);boolean ready=false;
  for(int node=first;node<first*2;node++)if(bracket.ready(node))ready=true;
  if(!ready&&selectedRound<totalRounds-1)selectedRound++;save();render();
 }
 private void enterScore(int match,int totalRounds){
  int[] players=bracket.children(match);List<String> names=bracket.names();
  LinearLayout panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setPadding(dp(20),dp(12),dp(20),dp(12));
  EditText[] fields=new EditText[2];for(int i=0;i<2;i++){
   TextView name=new TextView(this);name.setText(names.get(players[i]));panel.addView(name);
   EditText value=new EditText(this);value.setInputType(InputType.TYPE_CLASS_NUMBER);value.setHint(R.string.score);value.setContentDescription(names.get(players[i])+" "+getString(R.string.score));value.setFilters(new InputFilter[]{new InputFilter.LengthFilter(4)});KitUi.field(value);panel.addView(value,KitUi.margin(this,-1,-2));fields[i]=value;
  }
  AlertDialog d=new AlertDialog.Builder(this).setTitle(R.string.enter_score).setView(panel).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,null).create();
  d.setOnShowListener(dialog->d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
    try{int a=Integer.parseInt(fields[0].getText().toString()),b=Integer.parseInt(fields[1].getText().toString());bracket.score(match,a,b);d.dismiss();afterResult(totalRounds);}
    catch(RuntimeException ex){fields[1].setError(getString(R.string.invalid_score));}
  }));d.show();
 }
 private void showBracket(){
  HorizontalScrollView horizontal=new HorizontalScrollView(this);horizontal.setFillViewport(false);
  LinearLayout columns=new LinearLayout(this);columns.setOrientation(LinearLayout.HORIZONTAL);
  int rounds=Integer.numberOfTrailingZeros(bracket.size());List<String> names=bracket.names();
  for(int round=0;round<rounds;round++){
   LinearLayout column=new LinearLayout(this);column.setOrientation(LinearLayout.VERTICAL);
   LinearLayout.LayoutParams colParams=new LinearLayout.LayoutParams(dp(208),-2);colParams.setMarginEnd(dp(12));columns.addView(column,colParams);
   TextView head=new TextView(this);head.setText(round==rounds-1?getString(R.string.final_round):getString(R.string.round,round+1));head.setTextSize(17);KitUi.title(head);column.addView(head,new LinearLayout.LayoutParams(-1,dp(40)));
   int start=bracket.size()>>(round+1);int pitch=72*(1<<round);
   for(int m=start;m<2*start;m++){
    int[] c=bracket.children(m);int winner=bracket.winner(m);int[] score=bracket.matchScore(m);
    String a=player(c[0],names),b=player(c[1],names);
    if(winner>=0&&winner==c[0])a="✓ "+a;if(winner>=0&&winner==c[1])b="✓ "+b;
    if(score!=null){a+="  "+score[0];b+="  "+score[1];}
    TextView card=new TextView(this);card.setText(a+"\n"+b);card.setTextSize(14);card.setMaxLines(2);card.setEllipsize(android.text.TextUtils.TruncateAt.END);card.setGravity(android.view.Gravity.CENTER_VERTICAL);KitUi.tile(card);
    LinearLayout.LayoutParams cardParams=new LinearLayout.LayoutParams(-1,dp(64));int gap=(pitch-64)/2;cardParams.topMargin=dp(gap);cardParams.bottomMargin=dp(pitch-64-gap);column.addView(card,cardParams);
   }
  }
  horizontal.addView(columns);body.addView(horizontal);
 }
 private void render(){
  ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);body=new LinearLayout(this);body.setOrientation(LinearLayout.VERTICAL);body.setPadding(dp(18),dp(18),dp(18),dp(28));scroll.addView(body);
  body.addView(KitUi.header(this,getString(R.string.new_title)),KitUi.margin(this,-1,-2));
  body.addView(button(getString(R.string.backup_menu),backup::menu),KitUi.margin(this,-1,-2));
  if(bracket==null){
   label(getString(R.string.new_title),20);EditText event=field(R.string.event,60,false),entry=field(R.string.names,1400,true);
   Switch shuffle=new Switch(this);shuffle.setText(R.string.shuffle);body.addView(shuffle);
   Button create=button(getString(R.string.create),()->{
    List<String> names=new ArrayList<>();for(String line:entry.getText().toString().split("\\n")){String n=line.trim();if(!n.isEmpty())names.add(n);}
    if(shuffle.isChecked())Collections.shuffle(names);
    try{bracket=new Bracket(names);selectedRound=0;title=event.getText().toString().trim();save();render();}
    catch(IllegalArgumentException e){entry.setError(getString(R.string.invalid));}
   });KitUi.primary(create);body.addView(create,KitUi.margin(this,-1,-2));
  }else{
   List<String> names=bracket.names();if(!title.isEmpty())label(title,24);label(getString(R.string.count,names.size()),16);
   int champion=bracket.winner(1);if(champion>=0){TextView t=label(getString(R.string.champion,names.get(champion)),28);KitUi.hero(t);}
   body.addView(button(getString(R.string.bracket_overview),()->{if(overview!=null){overview.setVisibility(overview.getVisibility()==android.view.View.VISIBLE?android.view.View.GONE:android.view.View.VISIBLE);}}));
   LinearLayout savedBody=body;overview=new LinearLayout(this);overview.setOrientation(LinearLayout.VERTICAL);body.addView(overview);body=overview;showBracket();body=savedBody;overview.setVisibility(android.view.View.GONE);
   int totalRounds=Integer.numberOfTrailingZeros(bracket.size());
   selectedRound=Math.max(0,Math.min(selectedRound,totalRounds-1));
   ProgressBar progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);progress.setMax(names.size()-1);progress.setProgress(bracket.results().size());progress.setContentDescription(getString(R.string.progress,bracket.results().size(),names.size()-1));body.addView(progress);label(getString(R.string.progress,bracket.results().size(),names.size()-1),14);
   String[] rounds=new String[totalRounds];for(int i=0;i<totalRounds;i++)rounds[i]=i==totalRounds-1?getString(R.string.final_round):getString(R.string.round,i+1);
   Spinner picker=new Spinner(this);ArrayAdapter<String> adapter=new ArrayAdapter<>(this,android.R.layout.simple_spinner_item,rounds);adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);picker.setAdapter(adapter);picker.setSelection(selectedRound);picker.setContentDescription(getString(R.string.select_round));body.addView(picker,KitUi.margin(this,-1,-2));
   picker.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener(){public void onNothingSelected(android.widget.AdapterView<?> p){}public void onItemSelected(android.widget.AdapterView<?> p,android.view.View v,int pos,long id){if(selectedRound!=pos){selectedRound=pos;render();}}});
   {int round=selectedRound;
    int start=bracket.size()>>(round+1);
    TextView h=label(start==1?getString(R.string.final_round):getString(R.string.round,round+1),22);h.setTypeface(null,Typeface.BOLD);
    if(android.os.Build.VERSION.SDK_INT>=28)h.setAccessibilityHeading(true);
    for(int m=start;m<start*2;m++){
     final int match=m;int[] c=bracket.children(m);int winner=bracket.winner(m);
     label(getString(R.string.match,m-start+1),14);
     LinearLayout row=new LinearLayout(this);
     for(int i=0;i<2;i++){final int who=c[i];String name=player(who,names);if(who>=0&&who==winner)name="✓ "+name;
      Button b=button(name,()->{bracket.select(match,who);afterResult(totalRounds);});b.setEnabled(bracket.ready(match)&&who>=0);if(who>=0&&who==winner){KitUi.tile(b);}
      b.setContentDescription(getString(R.string.choose,player(who,names)));row.addView(b,new LinearLayout.LayoutParams(0,-2,1));
     }body.addView(row);
     int[] score=bracket.matchScore(match);if(score!=null)label(getString(R.string.score_result,score[0],score[1]),16);
     if(bracket.ready(match))body.addView(button(getString(R.string.enter_score),()->enterScore(match,totalRounds)));
    }
   }
   Button undo=button(getString(R.string.undo),()->{bracket.undo();selectedRound=0;save();render();});undo.setEnabled(!bracket.results().isEmpty());body.addView(undo);
   body.addView(button(getString(R.string.reset),()->new AlertDialog.Builder(this).setMessage(R.string.confirm_reset).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(d,w)->{bracket=null;title="";save();render();}).show()));
  }
  setContentView(scroll);SystemInsets.apply(this,body);
 }
}
