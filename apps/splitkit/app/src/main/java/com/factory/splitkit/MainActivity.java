package com.factory.splitkit;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.text.InputFilter;
import android.text.InputType;
import android.view.View;
import android.widget.*;
import factory.ui.SystemInsets;
import java.math.BigDecimal;
import java.util.*;
import org.json.*;

public final class MainActivity extends Activity {
    private final String[] currencies = {"KRW","USD","EUR","JPY"};
    private final List<String> names = new ArrayList<>();
    private final List<Settlement.Expense> expenses = new ArrayList<>();
    private final List<String> notes = new ArrayList<>();
    private LinearLayout body;
    private final List<JSONObject> groups = new ArrayList<>();
    private int active=-1;
    private String groupTitle="";
    private static final int MAX_GROUPS=50;
    private int currency = 0;
    private static final int BACKUP_EXPORT=211,BACKUP_IMPORT=212;
    private boolean backupBusy;
    private final java.util.concurrent.ExecutorService backupWorker=java.util.concurrent.Executors.newSingleThreadExecutor();
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    private int digits() { return currency == 1 || currency == 2 ? 2 : 0; }
    private String money(long amount) {
        return currencies[currency] + " " + BigDecimal.valueOf(amount, digits()).toPlainString();
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        load();
        render();
    }
    private void load() {
        android.content.SharedPreferences prefs=getPreferences(MODE_PRIVATE);
        try {
            if(prefs.contains("groups_v2")){
                JSONArray all=new JSONArray(prefs.getString("groups_v2","[]"));
                if(all.length()>MAX_GROUPS)throw new IllegalArgumentException();
                for(int i=0;i<all.length();i++)groups.add(all.getJSONObject(i));
                active=prefs.getInt("active_group",-1);
            }else{
                String raw=prefs.getString("group","");
                if(!raw.isEmpty()){groups.add(new JSONObject(raw));active=0;}
            }
            if(active>=0&&active<groups.size())readGroup(groups.get(active));
            else active=-1;
        }catch(Exception ex){clearCurrent();active=-1;Toast.makeText(this,R.string.save_error,Toast.LENGTH_LONG).show();}
    }
    private void backupMenu(){
        if(backupBusy)return;
        String[] choices={getString(R.string.backup_export),getString(R.string.backup_import)};
        new AlertDialog.Builder(this).setTitle(R.string.backup_menu).setItems(choices,(d,i)->{
            if(i==0)new AlertDialog.Builder(this).setMessage(R.string.backup_privacy)
                .setNegativeButton(android.R.string.cancel,null).setPositiveButton(R.string.backup_export,(dd,w)->openBackupPicker(true)).show();
            else openBackupPicker(false);
        }).setNegativeButton(android.R.string.cancel,null).show();
    }
    private void openBackupPicker(boolean export){
        try{startActivityForResult(export?factory.core.LocalBackup.create("splitkit-backup.json"):factory.core.LocalBackup.open(),export?BACKUP_EXPORT:BACKUP_IMPORT);}
        catch(RuntimeException e){backupToast(R.string.backup_failed);}
    }
    private void backupToast(int id){Toast.makeText(this,id,Toast.LENGTH_LONG).show();}
    @Override protected void onActivityResult(int request,int result,android.content.Intent intent){
        super.onActivityResult(request,result,intent);
        if(request!=BACKUP_EXPORT&&request!=BACKUP_IMPORT)return;
        if(result!=RESULT_OK||intent==null||intent.getData()==null||backupBusy)return;
        android.net.Uri uri=intent.getData();
        if(request==BACKUP_EXPORT){
            final JSONObject snapshot;
            try{snapshot=factory.core.LocalBackup.envelope("splitkit",SplitBackup.validate(new JSONObject().put("groups",new JSONArray(groups)).put("active",active)),2);}
            catch(Exception e){backupToast(R.string.backup_failed);return;}
            backupBusy=true;
            backupWorker.execute(()->{
                boolean ok=false;
                try{factory.core.LocalBackup.write(getContentResolver(),uri,snapshot);ok=true;}catch(Exception ignored){}
                final boolean success=ok;
                runOnUiThread(()->{if(isDestroyed()||isFinishing())return;backupBusy=false;backupToast(success?R.string.backup_saved:R.string.backup_failed);});
            });
        }else{
            backupBusy=true;
            backupWorker.execute(()->{
                JSONObject data=null;
                try{data=SplitBackup.validate(factory.core.LocalBackup.read(getContentResolver(),uri,"splitkit",1,2));}catch(Exception ignored){}
                final JSONObject validated=data;
                runOnUiThread(()->{
                    if(isDestroyed()||isFinishing())return;
                    backupBusy=false;
                    if(validated==null){backupToast(R.string.backup_invalid);return;}
                    int count=validated.optJSONArray("groups").length();
                    new AlertDialog.Builder(this).setTitle(R.string.backup_import)
                        .setMessage(getString(R.string.backup_confirm,count))
                        .setNegativeButton(android.R.string.cancel,null)
                        .setPositiveButton(R.string.backup_import,(d,w)->restoreBackup(validated)).show();
                });
            });
        }
    }
    private void restoreBackup(JSONObject validated){
        // Validation and confirmation precede replacement. Keep the old state if disk commit fails.
        android.content.SharedPreferences prefs=getPreferences(MODE_PRIVATE);
        String oldGroups=prefs.getString("groups_v2",null),oldLegacy=prefs.getString("group",null);
        boolean hadActive=prefs.contains("active_group");int oldActive=prefs.getInt("active_group",-1);
        JSONArray replacement=validated.optJSONArray("groups");
        int selected=validated.optInt("active",-1);
        if(!prefs.edit().putString("groups_v2",replacement.toString()).putInt("active_group",selected).remove("group").commit()){
            android.content.SharedPreferences.Editor rollback=prefs.edit();
            if(oldGroups==null)rollback.remove("groups_v2");else rollback.putString("groups_v2",oldGroups);
            if(oldLegacy==null)rollback.remove("group");else rollback.putString("group",oldLegacy);
            if(hadActive)rollback.putInt("active_group",oldActive);else rollback.remove("active_group");
            rollback.commit();backupToast(R.string.backup_failed);return;
        }
        groups.clear();clearCurrent();active=-1;load();render();backupToast(R.string.backup_restored);
    }
    @Override protected void onDestroy(){backupWorker.shutdown();super.onDestroy();}
    private void clearCurrent(){names.clear();expenses.clear();notes.clear();groupTitle="";currency=0;}
    private void readGroup(JSONObject data){
        clearCurrent();
        try {
            groupTitle=data.optString("title","");
            if(groupTitle.length()>60)throw new IllegalArgumentException();
            int c = data.getInt("currency");
            if (c < 0 || c >= currencies.length) throw new IllegalArgumentException();
            JSONArray n = data.getJSONArray("names"), e = data.getJSONArray("expenses");
            if(n.length()<2 || n.length()>20 || e.length()>200) throw new IllegalArgumentException();
            for(int i=0;i<n.length();i++) {
                String name=n.getString(i);
                if(name.trim().isEmpty() || name.length()>40 || names.contains(name)) throw new IllegalArgumentException();
                names.add(name);
            }
            for(int i=0;i<e.length();i++) {
                JSONObject item=e.getJSONObject(i);
                expenses.add(SplitBackup.readExpense(item,names.size()));
                String note=item.getString("note");
                if(note.length()>80) throw new IllegalArgumentException();
                notes.add(note);
            }
            Settlement.balances(names.size(),expenses);
            currency=c;
        } catch(Exception ex) { clearCurrent(); throw new IllegalArgumentException("Invalid saved group",ex); }
    }
    private void persistGroups(){
        getPreferences(MODE_PRIVATE).edit().putString("groups_v2",new JSONArray(groups).toString())
            .putInt("active_group",active).remove("group").apply();
    }
    private void save() {
        try {
            JSONObject data=new JSONObject(); data.put("title",groupTitle);data.put("currency",currency); data.put("names",new JSONArray(names));
            JSONArray arr=new JSONArray();
            for(int i=0;i<expenses.size();i++) {
                Settlement.Expense e=expenses.get(i);
                arr.put(SplitBackup.writeExpense(e,notes.get(i)));
            }
            data.put("expenses",arr);
            if(active<0){if(groups.size()>=MAX_GROUPS)throw new JSONException("Group limit");groups.add(data);active=groups.size()-1;}
            else groups.set(active,data);
            persistGroups();
        } catch(JSONException ex) { Toast.makeText(this,R.string.save_error,Toast.LENGTH_LONG).show(); }
    }
    private String displayTitle(JSONObject data,int index){
        String title=data.optString("title","").trim();return title.isEmpty()?getString(R.string.group_number,index+1):title;
    }
    private void chooseGroup(){
        String[] labels=new String[groups.size()];
        for(int i=0;i<groups.size();i++)labels[i]=displayTitle(groups.get(i),i);
        new AlertDialog.Builder(this).setTitle(R.string.choose_group).setItems(labels,(d,index)->{
            try{readGroup(groups.get(index));active=index;persistGroups();render();}
            catch(IllegalArgumentException ex){active=-1;render();Toast.makeText(this,R.string.save_error,Toast.LENGTH_LONG).show();}
        }).setNegativeButton(android.R.string.cancel,null).show();
    }
    private void newGroup(){
        if(groups.size()>=MAX_GROUPS){Toast.makeText(this,R.string.group_limit,Toast.LENGTH_LONG).show();return;}
        clearCurrent();active=-1;persistGroups();render();
    }
    private void shareSettlement(){
        StringBuilder out=new StringBuilder("SplitKit · ").append(displayTitle(groups.get(active),active)).append('\n');
        long total=0;for(Settlement.Expense e:expenses)total+=e.amount();
        out.append(getString(R.string.total)).append(": ").append(money(total)).append("\n\n").append(getString(R.string.settlement)).append('\n');
        List<Settlement.Transfer> transfers=Settlement.settle(names.size(),expenses);
        if(transfers.isEmpty())out.append(getString(R.string.settled));
        for(Settlement.Transfer t:transfers)out.append(names.get(t.from())).append(" → ").append(names.get(t.to())).append(": ").append(money(t.amount())).append('\n');
        String message=out.toString();
        new AlertDialog.Builder(this).setTitle(R.string.share_result).setMessage(message)
            .setNegativeButton(android.R.string.cancel,null).setPositiveButton(R.string.share_result,(d,w)->{
                android.content.Intent intent=new android.content.Intent(android.content.Intent.ACTION_SEND).setType("text/plain").putExtra(android.content.Intent.EXTRA_TEXT,message);
                startActivity(android.content.Intent.createChooser(intent,getString(R.string.share_result)));
            }).show();
    }
    private TextView label(String s,int size) {
        TextView t=new TextView(this); t.setText(s); t.setTextSize(size); t.setPadding(0,dp(6),0,dp(6)); body.addView(t,KitUi.margin(this,-1,-2)); return t;
    }
    private void heading(int id) {
        TextView t=label(getString(id),22); t.setPadding(0,dp(20),0,dp(8));
        if(android.os.Build.VERSION.SDK_INT>=28)t.setAccessibilityHeading(true);
    }
    private Button button(int id,Runnable action) {
        Button b=new Button(this); b.setAllCaps(false); b.setText(id); b.setMinHeight(dp(48)); b.setOnClickListener(v->action.run()); KitUi.secondary(b); body.addView(b,KitUi.margin(this,-1,-2)); return b;
    }
    private EditText field(int id,int max,int type) {
        EditText e=new EditText(this); e.setHint(id); e.setContentDescription(getString(id)); e.setInputType(type);
        e.setFilters(new InputFilter[]{new InputFilter.LengthFilter(max)}); KitUi.field(e); return e;
    }
    private String[] categories(){
        return new String[]{getString(R.string.category_other),getString(R.string.category_food),
            getString(R.string.category_transport),getString(R.string.category_stay),getString(R.string.category_shop),getString(R.string.category_activity)};
    }
    private Spinner spinner(String[] values) {
        Spinner s=new Spinner(this);
        ArrayAdapter<String> a=new ArrayAdapter<>(this,android.R.layout.simple_spinner_item,values);
        a.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item); s.setAdapter(a); return s;
    }
    private void render() {
        ScrollView scroll=new ScrollView(this); scroll.setFillViewport(true);
        body=new LinearLayout(this); body.setOrientation(LinearLayout.VERTICAL);
        body.setPadding(dp(20),dp(18),dp(20),dp(28)); scroll.addView(body);
        body.addView(KitUi.header(this,getString(R.string.subtitle)),KitUi.margin(this,-1,-2));
        button(R.string.backup_menu,()->backupMenu());
        if(!groups.isEmpty())button(R.string.choose_group,()->chooseGroup());
        if(names.isEmpty()) {
            heading(R.string.group);
            EditText title=field(R.string.group_title,60,InputType.TYPE_CLASS_TEXT);title.setSingleLine(true);body.addView(title);
            label(getString(R.string.names_hint),14);
            EditText input=field(R.string.names_hint,850,InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE);
            input.setMinLines(4); body.addView(input);
            label(getString(R.string.currency),16); Spinner cur=spinner(currencies); body.addView(cur);
            KitUi.primary(button(R.string.create,()->{
                List<String> proposed=new ArrayList<>();
                for(String line:input.getText().toString().split("\\n")) {
                    String n=line.trim(); if(n.isEmpty())continue;
                    if(n.length()>40 || proposed.contains(n)) { input.setError(getString(R.string.invalid_names)); return; }
                    proposed.add(n);
                }
                if(proposed.size()<2||proposed.size()>20){input.setError(getString(R.string.invalid_names));return;}
                if(groups.size()>=MAX_GROUPS){Toast.makeText(this,R.string.group_limit,Toast.LENGTH_LONG).show();return;}
                groupTitle=title.getText().toString().trim();names.addAll(proposed); currency=cur.getSelectedItemPosition(); save(); render();
            }));
        } else {
            KitUi.title(label(displayTitle(groups.get(active),active),23));button(R.string.new_group,()->newGroup());
            long total=0; for(Settlement.Expense e:expenses)total+=e.amount();
            label(getString(R.string.group_summary,names.size(),currencies[currency]),16);
            heading(R.string.total); KitUi.hero(label(money(total),32));
            KitUi.primary(button(R.string.add,()->addExpense()));
            heading(R.string.settlement);
            List<Settlement.Transfer> transfers=Settlement.settle(names.size(),expenses);
            if(transfers.isEmpty())label(getString(R.string.settled),17);
            for(Settlement.Transfer t:transfers)KitUi.tile(label(names.get(t.from())+" → "+names.get(t.to())+"\n"+money(t.amount()),19));
            label(getString(R.string.rounding),14);
            button(R.string.share_result,()->shareSettlement());
            heading(R.string.category_summary);
            long[] totals=Settlement.categoryTotals(names.size(),expenses);String[] categoryNames=categories();
            for(int k=0;k<totals.length;k++)if(totals[k]>0)KitUi.tile(label(categoryNames[k]+" · "+money(totals[k]),16));
            if(expenses.isEmpty())label(getString(R.string.empty),16);
            heading(R.string.expenses);
            if(expenses.isEmpty()) label(getString(R.string.empty),16);
            for(int i=0;i<expenses.size();i++){
                final int index=i; Settlement.Expense e=expenses.get(i);
                String name=names.get(e.payer());
                LinearLayout row=new LinearLayout(this);row.setGravity(android.view.Gravity.CENTER_VERTICAL);
                TextView entry=new TextView(this);entry.setTextSize(16);entry.setText((notes.get(i).isEmpty()?"":notes.get(i)+"\n")+name+" · "+money(e.amount())+"\n"+categoryNames[e.category()]+" · "+getString(e.shares().isEmpty()?R.string.split_equal:R.string.split_custom));KitUi.tile(entry);
                row.addView(entry,new LinearLayout.LayoutParams(0,-2,1));
                Button delete=new Button(this);delete.setText(R.string.delete);KitUi.secondary(delete);delete.setOnClickListener(v->new AlertDialog.Builder(this).setMessage(R.string.confirm_delete)
                    .setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(d,w)->{expenses.remove(index);notes.remove(index);save();render();}).show());
                LinearLayout.LayoutParams action=new LinearLayout.LayoutParams(-2,-2);action.setMarginStart(dp(8));row.addView(delete,action);body.addView(row,KitUi.margin(this,-1,-2));
            }
            button(R.string.reset,()->new AlertDialog.Builder(this).setMessage(R.string.confirm_reset)
                .setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(d,w)->{groups.remove(active);clearCurrent();active=-1;persistGroups();render();}).show());
        }
        setContentView(scroll); SystemInsets.apply(this,body);
    }
    private void addExpense() {
        if(expenses.size()>=200){Toast.makeText(this,R.string.limit,Toast.LENGTH_LONG).show();return;}
        LinearLayout form=new LinearLayout(this);form.setOrientation(LinearLayout.VERTICAL);form.setPadding(dp(20),dp(12),dp(20),0);
        TextView payerLabel=new TextView(this);payerLabel.setText(R.string.payer);form.addView(payerLabel);
        Spinner payer=spinner(names.toArray(new String[0]));payer.setContentDescription(getString(R.string.payer));form.addView(payer);
        EditText amount=field(R.string.amount,16,InputType.TYPE_CLASS_NUMBER|(digits()==2?InputType.TYPE_NUMBER_FLAG_DECIMAL:0));form.addView(amount);
        EditText note=field(R.string.note,80,InputType.TYPE_CLASS_TEXT);form.addView(note);
        TextView categoryLabel=new TextView(this);categoryLabel.setText(R.string.category);form.addView(categoryLabel);
        Spinner category=spinner(categories());category.setContentDescription(getString(R.string.category));form.addView(category);
        Switch custom=new Switch(this);custom.setText(R.string.split_custom);form.addView(custom);
        LinearLayout allocation=new LinearLayout(this);allocation.setOrientation(LinearLayout.VERTICAL);allocation.setVisibility(View.GONE);form.addView(allocation);
        TextView hint=new TextView(this);hint.setText(R.string.split_hint);allocation.addView(hint);
        List<EditText> fields=new ArrayList<>();
        for(String name:names){
            TextView person=new TextView(this);person.setText(name);allocation.addView(person);
            EditText share=field(R.string.share_amount,16,InputType.TYPE_CLASS_NUMBER|(digits()==2?InputType.TYPE_NUMBER_FLAG_DECIMAL:0));
            share.setContentDescription(name+" "+getString(R.string.share_amount));allocation.addView(share);fields.add(share);
        }
        custom.setOnCheckedChangeListener((v,on)->allocation.setVisibility(on?View.VISIBLE:View.GONE));
        ScrollView dialogScroll=new ScrollView(this);dialogScroll.addView(form);
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle(R.string.add).setView(dialogScroll).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,null).create();
        dialog.setOnShowListener(d->dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
            try {
                long a=Settlement.parse(amount.getText().toString(),digits());
                List<Long> shares=new ArrayList<>();
                if(custom.isChecked()){
                    long sum=0;
                    for(EditText share:fields){
                        String value=share.getText().toString().trim();long part;
                        try{part=value.isEmpty()?0:Settlement.parseShare(value,digits());}
                        catch(RuntimeException ex){share.setError(getString(R.string.invalid_share));return;}
                        shares.add(part);sum+=part;
                    }
                    if(sum!=a){hint.setText(getString(R.string.share_mismatch,money(sum),money(a)));return;}
                }
                Settlement.Expense expense=new Settlement.Expense(payer.getSelectedItemPosition(),a,shares,category.getSelectedItemPosition());
                Settlement.balances(names.size(),Collections.singletonList(expense));
                expenses.add(expense);notes.add(note.getText().toString().trim());
                save();dialog.dismiss();render();
            } catch(RuntimeException ex){amount.setError(getString(R.string.invalid_amount));}
        })); dialog.show();
    }
}
