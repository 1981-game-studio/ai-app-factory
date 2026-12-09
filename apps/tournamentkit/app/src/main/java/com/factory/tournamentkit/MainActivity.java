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
 private final BackupUi backup=new BackupUi(this,"tournamentkit",R.string.backup_menu,R.string.backup_export,R.string.backup_import,R.string.backup_privacy,R.string.backup_confirm,R.string.backup_saved,R.string.backup_restored,R.string.backup_invalid,R.string.backup_failed,this::snapshotBackup,MainActivity::validateBackup,this::restoreBackup,v->v.optJSONArray("events").length(),2,1,2);
 private Bracket bracket;
 private Bracket.League league;
 private final List<JSONObject> events=new ArrayList<>();private int active=-1,leaguePage=0;private static final int MAX_EVENTS=20;
 private LinearLayout body,overview;
 private String title="";
 private int selectedRound=0;
 private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 @Override public void onCreate(Bundle state){super.onCreate(state);load();if(state!=null)selectedRound=state.getInt("round",0);render();}
 @Override protected void onSaveInstanceState(Bundle state){state.putInt("round",selectedRound);super.onSaveInstanceState(state);}
 private void load(){
  try{
   android.content.SharedPreferences prefs=getPreferences(MODE_PRIVATE);
   JSONObject raw=prefs.contains("events_v2")?new JSONObject(prefs.getString("events_v2","")):
     new JSONObject().put("tournament",prefs.contains("tournament")?new JSONObject(prefs.getString("tournament","{}")):JSONObject.NULL);
   applyBook(validateBackup(raw));
  }catch(Exception e){events.clear();active=-1;bracket=null;league=null;title="";Toast.makeText(this,R.string.error,Toast.LENGTH_LONG).show();}
 }
 private static JSONObject eventData(String title,String mode,List<String> names,List<int[]> results)throws JSONException{
  JSONArray rows=new JSONArray();
  for(int[] values:results){JSONArray row=new JSONArray();for(int v:values)row.put(v);rows.put(row);}
  return new JSONObject().put("title",title).put("mode",mode).put("names",new JSONArray(names)).put("results",rows);
 }
 private JSONObject currentEvent()throws JSONException{
  if(league!=null)return eventData(title,"league",league.names(),league.results());
  return eventData(title,"knockout",bracket.names(),bracket.results());
 }
 private JSONObject snapshotBackup()throws JSONException{return new JSONObject().put("events",new JSONArray(events)).put("active",active);}
 private static JSONObject validateEvent(JSONObject event)throws JSONException{
  String title=LocalBackup.text(event.get("title"),60,false);
  String mode=event.has("mode")?LocalBackup.text(event.get("mode"),12,true):"knockout";
  JSONArray names=event.getJSONArray("names"),results=event.getJSONArray("results");
  if(names.length()<2||names.length()>32)throw new JSONException("Invalid participants");
  List<String> participants=new ArrayList<>();
  for(int i=0;i<names.length();i++)participants.add(LocalBackup.text(names.get(i),40,true));
  if("league".equals(mode)){
   Bracket.League check=new Bracket.League(participants);
   if(results.length()>check.matches().size())throw new JSONException("Invalid match count");
   Set<Integer> seen=new HashSet<>();
   for(int i=0;i<results.length();i++){
    JSONArray row=results.getJSONArray(i);if(row.length()!=3)throw new JSONException("Invalid score");
    int match=LocalBackup.boundedInt(row.get(0),0,check.matches().size()-1);
    if(!seen.add(match))throw new JSONException("Duplicate match");
    check.score(match,LocalBackup.boundedInt(row.get(1),0,9999),LocalBackup.boundedInt(row.get(2),0,9999));
   }
   return eventData(title,mode,check.names(),check.results());
  }
  if(!"knockout".equals(mode)||results.length()>31)throw new JSONException("Invalid bracket");
  Bracket check=new Bracket(participants);
  for(int i=0;i<results.length();i++){
   JSONArray row=results.getJSONArray(i);if(row.length()!=2&&row.length()!=4)throw new JSONException("Invalid result");
   int match=LocalBackup.boundedInt(row.get(0),1,check.size()-1),winner=LocalBackup.boundedInt(row.get(1),0,participants.size()-1);
   if(row.length()==2)check.select(match,winner);
   else{check.score(match,LocalBackup.boundedInt(row.get(2),0,9999),LocalBackup.boundedInt(row.get(3),0,9999));if(check.winner(match)!=winner)throw new JSONException("Inconsistent winner");}
  }
  return eventData(title,mode,check.names(),check.results());
 }
 private static JSONObject validateBackup(JSONObject raw)throws JSONException{
  JSONArray entries=new JSONArray();int selected;
  if(raw.has("events")){
   JSONArray source=raw.getJSONArray("events");
   if(source.length()>MAX_EVENTS)throw new JSONException("Event limit");
   selected=LocalBackup.boundedInt(raw.get("active"),-1,source.length()-1);
   for(int i=0;i<source.length();i++)entries.put(validateEvent(source.getJSONObject(i)));
  }else{if(raw.get("tournament")!=JSONObject.NULL)entries.put(validateEvent(raw.getJSONObject("tournament")));selected=entries.length()-1;}
  return new JSONObject().put("events",entries).put("active",selected);
 }
 private void applyBook(JSONObject book)throws JSONException{
  events.clear();JSONArray entries=book.getJSONArray("events");for(int i=0;i<entries.length();i++)events.add(entries.getJSONObject(i));
  active=book.getInt("active");readEvent();
 }
 private void readEvent()throws JSONException{
  bracket=null;league=null;title="";selectedRound=0;leaguePage=0;
  if(active<0)return;
  JSONObject event=events.get(active);title=event.getString("title");
  List<String> names=new ArrayList<>();JSONArray list=event.getJSONArray("names");for(int i=0;i<list.length();i++)names.add(list.getString(i));
  JSONArray results=event.getJSONArray("results");
  if("league".equals(event.getString("mode"))){
   league=new Bracket.League(names);
   for(int i=0;i<results.length();i++){JSONArray row=results.getJSONArray(i);league.score(row.getInt(0),row.getInt(1),row.getInt(2));}
  }else{
   bracket=new Bracket(names);
   for(int i=0;i<results.length();i++){JSONArray row=results.getJSONArray(i);if(row.length()==4)bracket.score(row.getInt(0),row.getInt(2),row.getInt(3));else bracket.select(row.getInt(0),row.getInt(1));}
  }
 }
 private boolean persist(JSONObject book){
  Map<String,Object> prefs=new HashMap<>();prefs.put("events_v2",book.toString());prefs.put("tournament",null);
  return LocalBackup.replace(getPreferences(MODE_PRIVATE),prefs);
 }
 private boolean restoreBackup(JSONObject valid)throws JSONException{
  if(!persist(valid))return false;applyBook(valid);render();return true;
 }
 @Override protected void onActivityResult(int request,int result,android.content.Intent data){super.onActivityResult(request,result,data);backup.result(request,result,data);}
 @Override protected void onDestroy(){backup.close();super.onDestroy();}
 private void save(){
  try{
   JSONObject prior=snapshotBackup();List<JSONObject> next=new ArrayList<>(events);int index=active;
   if(bracket!=null||league!=null){if(index<0){if(next.size()>=MAX_EVENTS)throw new IllegalArgumentException();next.add(currentEvent());index=next.size()-1;}else next.set(index,currentEvent());}
   JSONObject book=new JSONObject().put("events",new JSONArray(next)).put("active",index);
   if(!persist(book)){applyBook(prior);throw new IllegalStateException("Save failed");}
   events.clear();events.addAll(next);active=index;
  }catch(Exception error){Toast.makeText(this,R.string.error,Toast.LENGTH_LONG).show();}
 }
 private String eventName(int index){String name=events.get(index).optString("title","");return name.isEmpty()?getString(R.string.event_number,index+1):name;}
 private void switchEvent(int index){
  try{JSONObject next=snapshotBackup().put("active",index);if(!persist(next))throw new IllegalStateException();applyBook(next);render();}
  catch(Exception e){Toast.makeText(this,R.string.error,Toast.LENGTH_LONG).show();}
 }
 private void chooseEvent(){
  String[] names=new String[events.size()];for(int i=0;i<names.length;i++)names[i]=eventName(i);
  new AlertDialog.Builder(this).setTitle(R.string.event_choose).setItems(names,(d,i)->switchEvent(i)).setNegativeButton(android.R.string.cancel,null).show();
 }
 private void deleteEvent(){
  if(active<0)return;
  new AlertDialog.Builder(this).setMessage(R.string.event_delete_confirm).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(d,w)->{
   try{List<JSONObject> next=new ArrayList<>(events);next.remove(active);JSONObject book=new JSONObject().put("events",new JSONArray(next)).put("active",-1);
    if(!persist(book))throw new IllegalStateException();applyBook(book);render();
   }catch(Exception e){Toast.makeText(this,R.string.error,Toast.LENGTH_LONG).show();}
  }).show();
 }
 private void enterLeagueScore(int match){
  Bracket.League.Match pair=league.matches().get(match);List<String> names=league.names();
  LinearLayout panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setPadding(dp(20),dp(12),dp(20),dp(12));
  EditText[] fields=new EditText[2];int[] saved=league.result(match);
  for(int i=0;i<2;i++){
   TextView name=new TextView(this);name.setText(names.get(i==0?pair.left():pair.right()));panel.addView(name);
   EditText value=new EditText(this);value.setInputType(InputType.TYPE_CLASS_NUMBER);value.setHint(R.string.score);value.setFilters(new InputFilter[]{new InputFilter.LengthFilter(4)});if(saved!=null)value.setText(String.valueOf(saved[i]));KitUi.field(value);panel.addView(value);fields[i]=value;
  }
  AlertDialog d=new AlertDialog.Builder(this).setTitle(R.string.enter_score).setView(panel).setNegativeButton(android.R.string.cancel,null)
   .setNeutralButton(R.string.clear_score,(dialog,w)->{league.clear(match);save();render();}).setPositiveButton(android.R.string.ok,null).create();
  d.setOnShowListener(dialog->d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
   try{league.score(match,Integer.parseInt(fields[0].getText().toString()),Integer.parseInt(fields[1].getText().toString()));save();d.dismiss();render();}
   catch(RuntimeException e){fields[1].setError(getString(R.string.league_invalid_score));}
  }));d.show();
 }
 private void showLeague(){
  List<String> names=league.names();List<Bracket.League.Match> matches=league.matches();
  if(!title.isEmpty())label(title,24);label(getString(R.string.progress,league.results().size(),matches.size()),16);
  label(getString(R.string.league_standings),22);label(getString(R.string.league_rules),14);
  int rank=1;for(Bracket.League.Standing row:league.standings()){
   KitUi.tile(label(rank+++". "+names.get(row.player())+"\n"+getString(R.string.league_row,row.points(),row.played(),row.wins(),row.draws(),row.losses(),row.scored()-row.conceded()),16));
  }
  int pages=(matches.size()+11)/12;leaguePage=Math.max(0,Math.min(leaguePage,pages-1));
  LinearLayout nav=new LinearLayout(this);Button prev=button("‹",()->{leaguePage--;render();}),next=button("›",()->{leaguePage++;render();});prev.setEnabled(leaguePage>0);next.setEnabled(leaguePage+1<pages);nav.addView(prev,new LinearLayout.LayoutParams(0,-2,1));nav.addView(next,new LinearLayout.LayoutParams(0,-2,1));body.addView(nav);label(getString(R.string.league_page,leaguePage+1,pages),14);
  for(int i=leaguePage*12;i<Math.min(matches.size(),(leaguePage+1)*12);i++){final int match=i;Bracket.League.Match pair=matches.get(i);int[] result=league.result(i);String score=result==null?getString(R.string.pending):result[0]+" : "+result[1];body.addView(button(names.get(pair.left())+" · "+names.get(pair.right())+"\n"+score,()->enterLeagueScore(match)),KitUi.margin(this,-1,-2));}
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
  if(!events.isEmpty())body.addView(button(getString(R.string.event_choose),this::chooseEvent),KitUi.margin(this,-1,-2));
  if(active>=0){Button createEvent=button(getString(R.string.new_title),()->switchEvent(-1));createEvent.setEnabled(events.size()<MAX_EVENTS);body.addView(createEvent,KitUi.margin(this,-1,-2));}
  if(bracket==null&&league==null){
   label(getString(R.string.new_title),20);EditText event=field(R.string.event,60,false),entry=field(R.string.names,1400,true);
   Switch leagueMode=new Switch(this);leagueMode.setText(R.string.league_mode);body.addView(leagueMode);
   Switch shuffle=new Switch(this);shuffle.setText(R.string.shuffle);body.addView(shuffle);
   Button create=button(getString(R.string.create),()->{
    List<String> names=new ArrayList<>();for(String line:entry.getText().toString().split("\\n")){String n=line.trim();if(!n.isEmpty())names.add(n);}
    if(shuffle.isChecked())Collections.shuffle(names);
    try{if(events.size()>=MAX_EVENTS){Toast.makeText(this,R.string.event_limit,Toast.LENGTH_LONG).show();return;}if(leagueMode.isChecked())league=new Bracket.League(names);else bracket=new Bracket(names);selectedRound=0;leaguePage=0;title=event.getText().toString().trim();save();render();}
    catch(IllegalArgumentException e){entry.setError(getString(R.string.invalid));}
   });KitUi.primary(create);body.addView(create,KitUi.margin(this,-1,-2));
  }else if(league!=null){showLeague();body.addView(button(getString(R.string.event_delete),this::deleteEvent));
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
   body.addView(button(getString(R.string.event_delete),this::deleteEvent));
  }
  setContentView(scroll);SystemInsets.apply(this,body);
 }
}
