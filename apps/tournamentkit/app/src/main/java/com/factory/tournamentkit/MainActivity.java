package com.factory.tournamentkit;
import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.graphics.Typeface;
import android.text.InputFilter;
import android.text.InputType;
import android.widget.*;
import factory.ui.SystemInsets;
import org.json.*;
import java.util.*;

public final class MainActivity extends Activity {
 private Bracket bracket;
 private LinearLayout body;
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
  for(int i=0;i<results.length();i++){JSONArray x=results.getJSONArray(i);b.select(x.getInt(0),x.getInt(1));}
  String saved=d.optString("title","");if(saved.length()>60)throw new IllegalArgumentException();
  bracket=b;title=saved;
 }catch(Exception e){bracket=null;title="";}}
 private void save(){
  if(bracket==null){getPreferences(MODE_PRIVATE).edit().remove("tournament").apply();return;}
  try{JSONArray results=new JSONArray();for(int[] x:bracket.results())results.put(new JSONArray().put(x[0]).put(x[1]));
   JSONObject d=new JSONObject().put("names",new JSONArray(bracket.names())).put("results",results).put("title",title);
   getPreferences(MODE_PRIVATE).edit().putString("tournament",d.toString()).apply();
  }catch(JSONException e){Toast.makeText(this,R.string.error,Toast.LENGTH_LONG).show();}
 }
 private TextView label(String s,int size){TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setPadding(0,dp(6),0,dp(6));body.addView(t);return t;}
 private Button button(String s,Runnable action){Button b=new Button(this);b.setText(s);b.setAllCaps(false);b.setMinHeight(dp(48));b.setOnClickListener(v->action.run());KitUi.secondary(b);return b;}
 private EditText field(int hint,int limit,boolean multi){EditText e=new EditText(this);e.setHint(hint);e.setContentDescription(getString(hint));e.setInputType(InputType.TYPE_CLASS_TEXT|(multi?InputType.TYPE_TEXT_FLAG_MULTI_LINE:0));e.setFilters(new InputFilter[]{new InputFilter.LengthFilter(limit)});if(multi)e.setMinLines(6);body.addView(e);return e;}
 private String player(int i,List<String> names){return i==Bracket.BYE?getString(R.string.bye):i==Bracket.PENDING?getString(R.string.pending):names.get(i);}
 private void render(){
  ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);body=new LinearLayout(this);body.setOrientation(LinearLayout.VERTICAL);body.setPadding(dp(18),dp(18),dp(18),dp(28));scroll.addView(body);
  label("TournamentKit",30).setTypeface(null,Typeface.BOLD);
  if(bracket==null){
   label(getString(R.string.new_title),20);EditText event=field(R.string.event,60,false),entry=field(R.string.names,1400,true);
   Switch shuffle=new Switch(this);shuffle.setText(R.string.shuffle);body.addView(shuffle);
   body.addView(button(getString(R.string.create),()->{
    List<String> names=new ArrayList<>();for(String line:entry.getText().toString().split("\\n")){String n=line.trim();if(!n.isEmpty())names.add(n);}
    if(shuffle.isChecked())Collections.shuffle(names);
    try{bracket=new Bracket(names);selectedRound=0;title=event.getText().toString().trim();save();render();}
    catch(IllegalArgumentException e){entry.setError(getString(R.string.invalid));}
   }));
  }else{
   List<String> names=bracket.names();if(!title.isEmpty())label(title,24);label(getString(R.string.count,names.size()),16);
   int champion=bracket.winner(1);if(champion>=0){TextView t=label(getString(R.string.champion,names.get(champion)),28);KitUi.hero(t);}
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
      Button b=button(name,()->{bracket.select(match,who);int first=bracket.size()>>(selectedRound+1);boolean ready=false;for(int node=first;node<first*2;node++)if(bracket.ready(node))ready=true;if(!ready&&selectedRound<totalRounds-1)selectedRound++;save();render();});b.setEnabled(bracket.ready(match)&&who>=0);if(who>=0&&who==winner){KitUi.tile(b);}
      b.setContentDescription(getString(R.string.choose,player(who,names)));row.addView(b,new LinearLayout.LayoutParams(0,-2,1));
     }body.addView(row);
    }
   }
   Button undo=button(getString(R.string.undo),()->{bracket.undo();selectedRound=0;save();render();});undo.setEnabled(!bracket.results().isEmpty());body.addView(undo);
   body.addView(button(getString(R.string.reset),()->new AlertDialog.Builder(this).setMessage(R.string.confirm_reset).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(d,w)->{bracket=null;title="";save();render();}).show()));
  }
  setContentView(scroll);SystemInsets.apply(this,body);
 }
}
