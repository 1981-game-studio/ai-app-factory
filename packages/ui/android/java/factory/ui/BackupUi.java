package factory.ui;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import android.widget.Toast;
import factory.core.LocalBackup;
import org.json.JSONObject;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Explicit local backup UI; app owns schema validation and live-state replacement. */
public final class BackupUi {
    public static final int EXPORT=211, IMPORT=212;
    public interface Snapshot { JSONObject get() throws Exception; }
    public interface Validate { JSONObject apply(JSONObject raw) throws Exception; }
    public interface Restore { boolean apply(JSONObject valid) throws Exception; }
    public interface Count { int get(JSONObject valid); }
    private final Activity activity;
    private final String appId;
    private final int menu,export,restore,privacy,confirm,saved,restored,invalid,failed;
    private final Snapshot snapshot;
    private final Validate validate;
    private final Restore apply;
    private final Count count;
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private boolean busy,closed;
    public BackupUi(Activity activity,String appId,int menu,int export,int restore,int privacy,int confirm,
            int saved,int restored,int invalid,int failed,Snapshot snapshot,Validate validate,Restore apply,Count count){
        this.activity=activity;this.appId=appId;this.menu=menu;this.export=export;this.restore=restore;
        this.privacy=privacy;this.confirm=confirm;this.saved=saved;this.restored=restored;
        this.invalid=invalid;this.failed=failed;this.snapshot=snapshot;this.validate=validate;this.apply=apply;this.count=count;
    }
    private boolean alive(){return !closed&&!activity.isDestroyed()&&!activity.isFinishing();}
    private void toast(int message){if(alive())Toast.makeText(activity,message,Toast.LENGTH_LONG).show();}
    public void menu(){
        if(busy||!alive())return;
        String[] choices={activity.getString(export),activity.getString(restore)};
        new AlertDialog.Builder(activity).setTitle(menu).setItems(choices,(d,i)->{
            if(i==0)new AlertDialog.Builder(activity).setMessage(privacy)
                    .setNegativeButton(android.R.string.cancel,null).setPositiveButton(export,(dd,w)->picker(true)).show();
            else picker(false);
        }).setNegativeButton(android.R.string.cancel,null).show();
    }
    private void picker(boolean writing){
        if(!alive()||busy)return;
        try{activity.startActivityForResult(writing?LocalBackup.create(appId+"-backup.json"):LocalBackup.open(),writing?EXPORT:IMPORT);}
        catch(RuntimeException error){toast(failed);}
    }
    public boolean result(int request,int result,Intent intent){
        if(request!=EXPORT&&request!=IMPORT)return false;
        if(!alive()||busy||result!=Activity.RESULT_OK||intent==null||intent.getData()==null)return true;
        Uri uri=intent.getData();busy=true;
        if(request==EXPORT){
            final JSONObject data;
            try{data=LocalBackup.envelope(appId,validate.apply(snapshot.get()));}
            catch(Exception error){busy=false;
                try{android.provider.DocumentsContract.deleteDocument(activity.getContentResolver(),uri);}catch(Exception ignored){}
                toast(failed);return true;}
            worker.execute(()->{
                boolean ok=false;try{LocalBackup.write(activity.getContentResolver(),uri,data);ok=true;}catch(Exception ignored){}
                final boolean success=ok;
                activity.runOnUiThread(()->{busy=false;toast(success?saved:failed);});
            });
        }else worker.execute(()->{
            JSONObject data=null;
            try{data=validate.apply(LocalBackup.read(activity.getContentResolver(),uri,appId));}catch(Exception ignored){}
            final JSONObject valid=data;
            activity.runOnUiThread(()->{
                busy=false;if(!alive())return;
                if(valid==null){toast(invalid);return;}
                new AlertDialog.Builder(activity).setTitle(restore).setMessage(activity.getString(confirm,count.get(valid)))
                    .setNegativeButton(android.R.string.cancel,null).setPositiveButton(restore,(d,w)->{
                        if(!alive())return;
                        try{toast(apply.apply(valid)?restored:failed);}catch(Exception error){toast(failed);}
                    }).show();
            });
        });
        return true;
    }
    public void close(){closed=true;worker.shutdown();}
}
