package com.factory.quotekit;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.os.Bundle;
import android.graphics.*;
import android.graphics.pdf.PdfDocument;
import android.text.InputFilter;
import android.text.InputType;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextPaint;
import android.widget.*;
import factory.ui.SystemInsets;
import factory.core.BackupUi;
import factory.core.LocalBackup;
import java.math.BigDecimal;
import java.util.*;
import org.json.*;

public final class MainActivity extends Activity{
 private final BackupUi backup=new BackupUi(this,"quotekit",R.string.backup_menu,R.string.backup_export,R.string.backup_import,R.string.backup_privacy,R.string.backup_confirm,R.string.backup_saved,R.string.backup_restored,R.string.backup_invalid,R.string.backup_failed,this::snapshotBackup,MainActivity::validateBackup,this::restoreBackup,v->1+v.optJSONArray("history").length(),2,1,2);
 private static final int EXPORT=61;
 private final String[] currencies={"KRW","USD","EUR","JPY"};
 private final List<Item> items=new ArrayList<>();
 private static final class Item{String name;int qty;long unit;Item(String n,int q,long u){name=n;qty=q;unit=u;}}
 private LinearLayout body;private EditText company,customer,details;private Spinner currency,tax;
 private JSONObject businessProfile=new JSONObject();private String companyDetails="";private int templateIndex=0;
 private final List<JSONObject> history=new ArrayList<>();
 private static final int MAX_HISTORY=50;
 private int currencyIndex=0,taxRate=0;private String companyName="",customerName="";
 private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 private int digits(){return currencyIndex==1||currencyIndex==2?2:0;}
 private String money(long n){return currencies[currencyIndex]+" "+BigDecimal.valueOf(n,digits()).toPlainString();}
 private long subtotal(){List<Long> lines=new ArrayList<>();for(Item i:items)lines.add(QuoteMath.line(i.qty,i.unit));return QuoteMath.subtotal(lines);}
 @Override public void onCreate(Bundle state){super.onCreate(state);load();loadHistory();loadProfile();render();}
 private void load(){try{
  JSONObject data=new JSONObject(getPreferences(MODE_PRIVATE).getString("draft","{}"));
  companyName=data.optString("company","");customerName=data.optString("customer","");
  companyDetails=QuoteMath.profileText(data.optString("details",""),120);templateIndex=QuoteMath.template(data.optInt("template",0));
  if(companyName.length()>80||customerName.length()>80)throw new IllegalArgumentException();
  currencyIndex=data.optInt("currency",0);taxRate=data.optInt("tax",0);
  if(currencyIndex<0||currencyIndex>=currencies.length||taxRate<0||taxRate>100)throw new IllegalArgumentException();
  JSONArray rows=data.optJSONArray("items");if(rows==null)return;if(rows.length()>100)throw new IllegalArgumentException();
  for(int i=0;i<rows.length();i++){JSONObject x=rows.getJSONObject(i);String n=x.getString("name");int q=x.getInt("qty");long u=x.getLong("unit");QuoteMath.line(q,u);if(n.trim().isEmpty()||n.length()>80)throw new IllegalArgumentException();items.add(new Item(n,q,u));}
 }catch(Exception e){items.clear();companyName="";customerName="";companyDetails="";templateIndex=0;currencyIndex=0;taxRate=0;}}
 private JSONObject snapshot()throws JSONException{
  if(company!=null)companyName=company.getText().toString();if(customer!=null)customerName=customer.getText().toString();if(details!=null)companyDetails=details.getText().toString();
  JSONObject data=new JSONObject().put("company",companyName).put("customer",customerName).put("currency",currencyIndex).put("tax",taxRate).put("details",companyDetails).put("template",templateIndex);
  JSONArray rows=new JSONArray();for(Item i:items)rows.put(new JSONObject().put("name",i.name).put("qty",i.qty).put("unit",i.unit));return data.put("items",rows);
 }
 private JSONObject snapshotBackup()throws JSONException {
  return new JSONObject().put("draft",snapshot()).put("history",new JSONArray(history)).put("profile",businessProfile);
 }
 private static JSONObject validateProfile(JSONObject raw)throws JSONException{
  if(raw.length()==0)return new JSONObject();
  return new JSONObject().put("company",QuoteMath.profileText(LocalBackup.text(raw.get("company"),80,true),80))
   .put("details",QuoteMath.profileText(LocalBackup.text(raw.get("details"),120,false),120));
 }
 private void loadProfile(){try{businessProfile=validateProfile(new JSONObject(getPreferences(MODE_PRIVATE).getString("business_profile","{}")));}catch(Exception e){businessProfile=new JSONObject();}}
 private void profileMenu(){
  save();String[] choices={getString(R.string.profile_save),getString(R.string.profile_apply),getString(R.string.profile_clear)};
  new AlertDialog.Builder(this).setTitle(R.string.profile_menu).setItems(choices,(d,i)->{
   if(i==0){
    if(companyName.trim().isEmpty()){company.setError(getString(R.string.invalid));return;}
    try{JSONObject next=validateProfile(new JSONObject().put("company",companyName).put("details",companyDetails));
     if(LocalBackup.replace(getPreferences(MODE_PRIVATE),Collections.singletonMap("business_profile",next.toString()))){businessProfile=next;Toast.makeText(this,R.string.profile_saved,Toast.LENGTH_SHORT).show();}
     else Toast.makeText(this,R.string.error,Toast.LENGTH_LONG).show();
    }catch(Exception e){Toast.makeText(this,R.string.error,Toast.LENGTH_LONG).show();}
   }else if(i==1){
    if(businessProfile.length()==0){Toast.makeText(this,R.string.profile_empty,Toast.LENGTH_SHORT).show();return;}
    new AlertDialog.Builder(this).setMessage(R.string.profile_apply_confirm).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(dd,w)->{
     company.setText(businessProfile.optString("company"));details.setText(businessProfile.optString("details"));save();
    }).show();
   }else new AlertDialog.Builder(this).setMessage(R.string.profile_clear_confirm).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(dd,w)->{
    if(LocalBackup.replace(getPreferences(MODE_PRIVATE),Collections.singletonMap("business_profile","{}"))){businessProfile=new JSONObject();Toast.makeText(this,R.string.profile_cleared,Toast.LENGTH_SHORT).show();}
    else Toast.makeText(this,R.string.error,Toast.LENGTH_LONG).show();
   }).show();
  }).setNegativeButton(android.R.string.cancel,null).show();
 }
 private static JSONObject validateQuote(JSONObject raw,boolean archived)throws JSONException{
  String company=LocalBackup.text(raw.get("company"),80,false),customer=LocalBackup.text(raw.get("customer"),80,false);
  int currency=LocalBackup.boundedInt(raw.get("currency"),0,3),tax=LocalBackup.boundedInt(raw.get("tax"),0,100);
  JSONArray rows=raw.getJSONArray("items"),clean=new JSONArray();
  if(rows.length()>100||(archived&&rows.length()==0))throw new JSONException("Invalid item count");
  List<Long> lines=new ArrayList<>();
  for(int i=0;i<rows.length();i++){
   JSONObject item=rows.getJSONObject(i);
   String name=LocalBackup.text(item.get("name"),80,true);
   int qty=LocalBackup.boundedInt(item.get("qty"),1,9999);
   long unit=LocalBackup.integer(item.get("unit"));
   lines.add(QuoteMath.line(qty,unit));
   clean.put(new JSONObject().put("name",name).put("qty",qty).put("unit",unit));
  }
  long subtotal=QuoteMath.subtotal(lines);
  Math.addExact(subtotal,QuoteMath.tax(subtotal,tax));
  JSONObject result=new JSONObject().put("company",company).put("customer",customer).put("currency",currency).put("tax",tax).put("items",clean)
   .put("details",QuoteMath.profileText(raw.has("details")?LocalBackup.text(raw.get("details"),120,false):"",120))
   .put("template",raw.has("template")?LocalBackup.boundedInt(raw.get("template"),0,QuoteMath.TEMPLATE_COUNT-1):0);
  if(archived){long saved=LocalBackup.integer(raw.get("savedAt"));if(saved<0)throw new JSONException("Invalid date");result.put("savedAt",saved);}
  return result;
 }
 private static JSONObject validateBackup(JSONObject raw)throws JSONException{
  JSONObject draft=validateQuote(raw.getJSONObject("draft"),false);
  JSONArray history=raw.getJSONArray("history"),clean=new JSONArray();
  if(history.length()>MAX_HISTORY)throw new JSONException("Too many quotations");
  for(int i=0;i<history.length();i++)clean.put(validateQuote(history.getJSONObject(i),true));
  return new JSONObject().put("draft",draft).put("history",clean).put("profile",validateProfile(raw.has("profile")?raw.getJSONObject("profile"):new JSONObject()));
 }
 private boolean restoreBackup(JSONObject valid)throws JSONException{
  JSONObject draft=valid.getJSONObject("draft");JSONArray saved=valid.getJSONArray("history");
  Map<String,Object> prefs=new HashMap<>();
  prefs.put("draft",draft.toString());prefs.put("quote_history",saved.toString());prefs.put("business_profile",valid.getJSONObject("profile").toString());
  if(!LocalBackup.replace(getPreferences(MODE_PRIVATE),prefs))return false;
  company=null;customer=null;details=null;items.clear();history.clear();load();loadHistory();loadProfile();render();return true;
 }
 @Override protected void onDestroy(){backup.close();super.onDestroy();}
 private void save(){try{getPreferences(MODE_PRIVATE).edit().putString("draft",snapshot().toString()).apply();}
  catch(JSONException e){Toast.makeText(this,R.string.error,Toast.LENGTH_LONG).show();}}
 private void loadHistory(){try{
  JSONArray array=new JSONArray(getPreferences(MODE_PRIVATE).getString("quote_history","[]"));
  if(array.length()>MAX_HISTORY)throw new IllegalArgumentException();
  for(int i=0;i<array.length();i++)history.add(array.getJSONObject(i));
 }catch(Exception e){history.clear();Toast.makeText(this,R.string.error,Toast.LENGTH_LONG).show();}}
 private void persistHistory(){getPreferences(MODE_PRIVATE).edit().putString("quote_history",new JSONArray(history).toString()).apply();}
 private void archive(){
  if(items.isEmpty()){Toast.makeText(this,R.string.empty,Toast.LENGTH_SHORT).show();return;}
  if(history.size()>=MAX_HISTORY){Toast.makeText(this,R.string.history_limit,Toast.LENGTH_LONG).show();return;}
  try{JSONObject data=snapshot().put("savedAt",System.currentTimeMillis());history.add(0,data);persistHistory();save();Toast.makeText(this,R.string.history_saved,Toast.LENGTH_SHORT).show();}
  catch(JSONException e){Toast.makeText(this,R.string.error,Toast.LENGTH_LONG).show();}
 }
 private void showHistory(){
  save();if(history.isEmpty()){Toast.makeText(this,R.string.history_empty,Toast.LENGTH_SHORT).show();return;}
  String[] labels=new String[history.size()];
  for(int i=0;i<labels.length;i++){JSONObject data=history.get(i);String name=data.optString("customer","");if(name.isEmpty())name=getString(R.string.title);
   labels[i]=name+" · "+java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.SHORT,java.text.DateFormat.SHORT).format(new Date(data.optLong("savedAt",0)));
  }
  new AlertDialog.Builder(this).setTitle(R.string.history).setItems(labels,(dialog,index)->{
   new AlertDialog.Builder(this).setTitle(labels[index]).setMessage(R.string.history_restore_warning)
    .setNegativeButton(android.R.string.cancel,null)
    .setNeutralButton(R.string.delete,(d,w)->new AlertDialog.Builder(this).setMessage(R.string.history_delete_confirm).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(dd,ww)->{history.remove(index);persistHistory();}).show())
    .setPositiveButton(R.string.history_restore,(d,w)->{
      getPreferences(MODE_PRIVATE).edit().putString("draft",history.get(index).toString()).apply();
      company=null;customer=null;details=null;items.clear();load();render();
    }).show();
  }).setNegativeButton(android.R.string.cancel,null).show();
 }
 private TextView label(String s,int size){TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setPadding(0,dp(6),0,dp(6));body.addView(t,KitUi.margin(this,-1,-2));return t;}
 private Button button(int id,Runnable action){Button b=new Button(this);b.setText(id);b.setAllCaps(false);b.setMinHeight(dp(48));b.setOnClickListener(v->action.run());KitUi.secondary(b);body.addView(b,KitUi.margin(this,-1,-2));return b;}
 private EditText field(int hint,int limit,int type){EditText e=new EditText(this);e.setHint(hint);e.setContentDescription(getString(hint));e.setSingleLine(true);e.setInputType(type);e.setFilters(new InputFilter[]{new InputFilter.LengthFilter(limit)});KitUi.field(e);return e;}
 private Spinner spinner(String[] values){Spinner s=new Spinner(this);ArrayAdapter<String>a=new ArrayAdapter<>(this,android.R.layout.simple_spinner_item,values);a.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);s.setAdapter(a);return s;}
 private void render(){
  ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);body=new LinearLayout(this);body.setOrientation(LinearLayout.VERTICAL);body.setPadding(dp(20),dp(16),dp(20),dp(24));scroll.addView(body);
  body.addView(KitUi.header(this,getString(R.string.title)),KitUi.margin(this,-1,-2));button(R.string.history,()->showHistory());button(R.string.backup_menu,backup::menu);
  company=field(R.string.company,80,InputType.TYPE_CLASS_TEXT);company.setText(companyName);body.addView(company,KitUi.margin(this,-1,-2));
  details=field(R.string.profile_details,120,InputType.TYPE_CLASS_TEXT);details.setText(companyDetails);body.addView(details,KitUi.margin(this,-1,-2));button(R.string.profile_menu,this::profileMenu);
  customer=field(R.string.customer,80,InputType.TYPE_CLASS_TEXT);customer.setText(customerName);body.addView(customer,KitUi.margin(this,-1,-2));
  label(getString(R.string.currency),16);currency=spinner(currencies);currency.setSelection(currencyIndex);currency.setEnabled(items.isEmpty());body.addView(currency);
  if(!items.isEmpty())label(getString(R.string.locked),14);
  label(getString(R.string.tax),16);String[] rates=new String[101];for(int i=0;i<=100;i++)rates[i]=i+"%";tax=spinner(rates);tax.setSelection(taxRate);body.addView(tax);
  label(getString(R.string.pdf_template),16);Spinner template=spinner(new String[]{getString(R.string.template_blue),getString(R.string.template_mono),getString(R.string.template_green)});
  template.setSelection(templateIndex);body.addView(template);
  template.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener(){public void onNothingSelected(android.widget.AdapterView<?> p){}public void onItemSelected(android.widget.AdapterView<?> p,android.view.View v,int pos,long id){templateIndex=QuoteMath.template(pos);save();}});
  long sub=subtotal();
  TextView subView=label("",18),taxView=label("",18),totalView=label("",26);KitUi.hero(totalView);
  Runnable refresh=()->{long t=QuoteMath.tax(sub,taxRate);subView.setText(getString(R.string.subtotal,money(sub)));taxView.setText(getString(R.string.tax_value,money(t)));totalView.setText(getString(R.string.total,money(Math.addExact(sub,t))));};refresh.run();
  currency.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener(){public void onNothingSelected(android.widget.AdapterView<?> p){}public void onItemSelected(android.widget.AdapterView<?> p,android.view.View v,int pos,long id){if(items.isEmpty()){currencyIndex=pos;refresh.run();save();}}});
  tax.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener(){public void onNothingSelected(android.widget.AdapterView<?> p){}public void onItemSelected(android.widget.AdapterView<?> p,android.view.View v,int pos,long id){taxRate=pos;refresh.run();save();}});
  KitUi.primary(button(R.string.export,()->{save();if(items.isEmpty()){Toast.makeText(this,R.string.empty,Toast.LENGTH_SHORT).show();return;}
   Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("application/pdf");i.putExtra(Intent.EXTRA_TITLE,"quotation.pdf");
   try{startActivityForResult(i,EXPORT);}catch(android.content.ActivityNotFoundException ex){Toast.makeText(this,R.string.error,Toast.LENGTH_LONG).show();}}));
  button(R.string.archive,()->archive());
  KitUi.title(label(getString(R.string.items),22));KitUi.primary(button(R.string.add,()->addItem()));if(items.isEmpty())label(getString(R.string.empty),16);
  for(int k=0;k<items.size();k++){final int idx=k;Item i=items.get(k);KitUi.tile(label(i.name+" · "+i.qty+" × "+money(i.unit)+"\n"+money(QuoteMath.line(i.qty,i.unit)),16));
   button(R.string.delete,()->new AlertDialog.Builder(this).setMessage(R.string.confirm_delete).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(d,w)->{save();items.remove(idx);save();render();}).show());}
  button(R.string.reset,()->new AlertDialog.Builder(this).setMessage(R.string.confirm_reset).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(d,w)->{company=null;customer=null;details=null;items.clear();companyName="";customerName="";companyDetails="";templateIndex=0;taxRate=0;currencyIndex=0;save();render();}).show());
  setContentView(scroll);SystemInsets.apply(this,body);
 }
 private void addItem(){
  if(items.size()>=100){Toast.makeText(this,R.string.limit,Toast.LENGTH_SHORT).show();return;}
  LinearLayout form=new LinearLayout(this);form.setOrientation(LinearLayout.VERTICAL);form.setPadding(dp(20),dp(10),dp(20),0);
  EditText name=field(R.string.item,80,InputType.TYPE_CLASS_TEXT),qty=field(R.string.qty,4,InputType.TYPE_CLASS_NUMBER),unit=field(R.string.unit,16,InputType.TYPE_CLASS_NUMBER|(digits()==2?InputType.TYPE_NUMBER_FLAG_DECIMAL:0));
  qty.setText("1");form.addView(name);form.addView(qty);form.addView(unit);
  AlertDialog d=new AlertDialog.Builder(this).setTitle(R.string.add).setView(form).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,null).create();
  d.setOnShowListener(x->d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
   String n=name.getText().toString().trim();if(n.isEmpty()){name.setError(getString(R.string.invalid));return;}int q;long u;
   try{q=QuoteMath.quantity(qty.getText().toString());}catch(RuntimeException e){qty.setError(getString(R.string.invalid));return;}
   try{u=QuoteMath.parsePrice(unit.getText().toString(),digits());}catch(RuntimeException e){unit.setError(getString(R.string.invalid));return;}
   save();items.add(new Item(n,q,u));save();d.dismiss();render();
  }));d.show();
 }
 private StaticLayout layout(String text,int size){TextPaint p=new TextPaint(Paint.ANTI_ALIAS_FLAG);p.setColor(Color.BLACK);p.setTextSize(size);return StaticLayout.Builder.obtain(text,0,text.length(),p,499).setAlignment(Layout.Alignment.ALIGN_NORMAL).setIncludePad(false).build();}
 private void export(android.net.Uri uri)throws java.io.IOException{
  List<String> blocks=new ArrayList<>();blocks.add(getString(R.string.company)+": "+companyName);if(!companyDetails.isEmpty())blocks.add(companyDetails);blocks.add(getString(R.string.customer)+": "+customerName);
  for(Item i:items)blocks.add(i.name+"\n"+i.qty+" × "+money(i.unit)+" = "+money(QuoteMath.line(i.qty,i.unit)));
  long sub=subtotal(),t=QuoteMath.tax(sub,taxRate);blocks.add(getString(R.string.subtotal,money(sub)));blocks.add(getString(R.string.tax_value,money(t)));blocks.add(getString(R.string.total,money(Math.addExact(sub,t))));
  PdfDocument doc=new PdfDocument();
  try{
   int pageNo=1,y=104;PdfDocument.Page page=doc.startPage(new PdfDocument.PageInfo.Builder(595,842,pageNo).create());drawHeader(page,pageNo);
   for(int index=0;index<blocks.size();index++){String block=blocks.get(index);boolean grand=index==blocks.size()-1;StaticLayout l=layout(block,grand?18:14);int height=l.getHeight()+24;if(y+height>790){doc.finishPage(page);pageNo++;page=doc.startPage(new PdfDocument.PageInfo.Builder(595,842,pageNo).create());drawHeader(page,pageNo);y=104;}
    Canvas c=page.getCanvas();Paint bg=new Paint(Paint.ANTI_ALIAS_FLAG);bg.setColor(grand?QuoteMath.totalColor(templateIndex):index%2==0?0xFFF1F5F9:Color.WHITE);c.drawRect(40,y,555,y+height,bg);c.save();c.translate(48,y+12);l.draw(c);c.restore();y+=height+4;}
   doc.finishPage(page);
   try(java.io.OutputStream out=getContentResolver().openOutputStream(uri,"wt")){if(out==null)throw new java.io.IOException();doc.writeTo(out);out.flush();}
  }finally{doc.close();}
 }
 private void drawHeader(PdfDocument.Page page,int n){Canvas c=page.getCanvas();Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);p.setColor(QuoteMath.headerColor(templateIndex));c.drawRect(0,0,595,82,p);p.setColor(Color.WHITE);p.setTextSize(13);c.drawText("QuoteKit",48,25,p);p.setTextSize(25);c.drawText(getString(R.string.title),48,58,p);p.setTextSize(12);c.drawText(String.valueOf(n),535,58,p);p.setColor(0xFF64748B);c.drawText(currencies[currencyIndex],48,814,p);p.setTextAlign(Paint.Align.RIGHT);c.drawText(String.valueOf(n),547,814,p);}
 @Override protected void onActivityResult(int req,int result,Intent data){super.onActivityResult(req,result,data);if(backup.result(req,result,data))return;if(req==EXPORT&&result==RESULT_OK&&data!=null&&data.getData()!=null){try{save();export(data.getData());Toast.makeText(this,R.string.saved,Toast.LENGTH_SHORT).show();}catch(Exception e){Toast.makeText(this,R.string.error,Toast.LENGTH_LONG).show();}}}
 @Override protected void onPause(){save();super.onPause();}
}
