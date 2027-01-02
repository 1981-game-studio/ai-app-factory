package factory.kit;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.*;
import android.graphics.pdf.*;
import android.net.Uri;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract;
import android.view.Gravity;
import android.view.View;
import android.widget.*;
import java.io.*;
import java.util.ArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import factory.ui.KitUi;
import factory.ui.SystemInsets;

public final class MainActivity extends PdfBannerActivity {
    private FrameLayout scroll;

    private static final int PICK=1,SAVE=2;
    private final ArrayList<Uri> selected=new ArrayList<>();
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private LinearLayout page,root;
    private TextView status,previewText;
    private ImageView preview;
    private Bitmap shownPreview;
    private KitUi ui;
    private volatile int previewGeneration;
    private boolean busy,closed;
    private File output;
    private String t(String en,String ko,String ja){String lang=getResources().getConfiguration().getLocales().get(0).getLanguage();return "ko".equals(lang)?ko:"ja".equals(lang)?ja:en;}
    private int dp(float x){return (int)(x*getResources().getDisplayMetrics().density+0.5f);}
    private ScrollView body;
    private LinearLayout footer, thumbnails;
    private EditText first,last,side;
    private int mode=-1, total;
    private Button save;
    private final java.util.Map<Uri,String> names=new java.util.HashMap<>();
    private Runnable unregister;

    private String title(int i){
        if(i==0)return t("Merge PDFs","PDF 합치기","PDFを結合");
        if(i==1)return t("Extract pages","페이지 추출","ページを抽出");
        return t("PDF to images","PDF를 이미지로","PDFを画像に変換");
    }
    private String detail(int i){
        if(i==0)return t("Combine files in your order","원하는 순서로 한 파일에 담아요","好きな順番でひとつに");
        if(i==1)return t("Keep a range as a new PDF","필요한 구간만 새 PDF로 저장해요","指定範囲を新しいPDFに");
        return t("Save JPGs in a ZIP file","페이지별 JPG를 ZIP으로 묶어요","各ページのJPGをZIPに");
    }
    private LinearLayout column(){
        LinearLayout box=new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        return box;
    }
    private LinearLayout row(LinearLayout parent){
        LinearLayout r=new LinearLayout(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        parent.addView(r,ui.space(-2,4,4));
        return r;
    }
    private LinearLayout.LayoutParams flex(){return new LinearLayout.LayoutParams(0,-2,1);}
    private TextView label(String text){
        TextView v=ui.text(text,14,false);
        root.addView(v);
        return v;
    }
    private void heading(String text){
        TextView v=ui.text(text,26,true);
        v.setAccessibilityHeading(true);
        page.addView(v,ui.space(-2,12,8));
    }
    private Button action(String text,boolean primary,Runnable run){
        Button b=new Button(this);
        ui.button(b,primary);
        b.setText(text);
        b.setOnClickListener(v->{if(!busy)run.run();});
        return b;
    }
    private void screen(){
        previewGeneration++;
        if(preview!=null)displayPreview(null,"");
        preview=null;
        LinearLayout content=column();
        content.setBackgroundColor(ui.background);
        body=new ScrollView(this);
        FrameLayout frame=new FrameLayout(this);
        root=page=ui.column();
        frame.addView(page,new FrameLayout.LayoutParams(-1,-2,Gravity.TOP|Gravity.CENTER_HORIZONTAL));
        body.addView(frame);
        content.addView(body,new LinearLayout.LayoutParams(-1,0,1));
        footer=column();
        footer.setPadding(dp(20),0,dp(20),dp(10));
        status=ui.text("",14,false);
        status.setGravity(Gravity.CENTER);
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        footer.addView(status);
        content.addView(footer);
        scroll.removeAllViews();
        scroll.addView(content,-1,-1);
    }
    private void home(){
        if(busy)return;
        if(unregister!=null){unregister.run();unregister=null;}
        mode=-1;
        selected.clear();
        side=null;
        names.clear();
        screen();
        TextView brand=ui.text("PDFKit",21,true);
        brand.setTextColor(ui.accent);
        page.addView(brand,ui.space(-2,8,16));
        heading(t("What would you like to do?","어떤 작업을 할까요?","何をしますか？"));
        for(int i=0;i<3;i++){
            int task=i;
            LinearLayout card=ui.card(page);
            card.setElevation(dp(2));
            card.setForeground(new android.graphics.drawable.RippleDrawable(
                android.content.res.ColorStateList.valueOf(0x183361ff),null,ui.shape(Color.WHITE,22,0)));
            LinearLayout r=row(card);
            ImageView icon=new ImageView(this);
            icon.setImageResource(new int[]{R.drawable.task0,R.drawable.task1,R.drawable.task2}[i]);
            r.addView(icon,dp(58),dp(58));
            LinearLayout copy=column();
            copy.setPadding(dp(14),0,dp(6),0);
            copy.addView(ui.text(title(i),19,true));
            copy.addView(ui.text(detail(i),14,false));
            r.addView(copy,flex());
            TextView arrow=ui.text("›",26,true);
            arrow.setTextColor(ui.accent);
            r.addView(arrow);
            card.setFocusable(true);
            card.setContentDescription(title(i)+". "+detail(i));
            card.setOnClickListener(v->{mode=task;pick("application/pdf",task==0);});
        }
        TextView note=label(t("Processed on this device · Originals stay intact","기기에서만 처리하며 원본은 그대로 유지돼요","端末内で処理し、原本を保持します"));
        note.setGravity(Gravity.CENTER);
        page.addView(action(t("Privacy policy","개인정보처리방침","プライバシーポリシー"),
                false,this::openPrivacyPolicy),ui.space(-2,8,0));
    }

    private void openPrivacyPolicy(){
        String url="https://1981-game-studio.github.io/pdfkit-privacy.html";
        Uri policy=Uri.parse(url).buildUpon().fragment(t("en","ko","ja")).build();
        try{
            startActivity(new Intent(Intent.ACTION_VIEW,policy));
        }catch(ActivityNotFoundException | SecurityException e){
            android.app.AlertDialog dialog=new android.app.AlertDialog.Builder(this)
                .setTitle(t("Privacy policy","개인정보처리방침","プライバシーポリシー"))
                .setMessage(url)
                .setPositiveButton(android.R.string.ok,null).show();
            TextView message=dialog.findViewById(android.R.id.message);
            if(message!=null)message.setTextIsSelectable(true);
        }
    }
    // API 33+ uses registerBack() while editing. Older platforms dispatch here.
    @SuppressWarnings("deprecation")
    @android.annotation.SuppressLint("GestureBackNavigation")
    @Override public void onBackPressed(){
        if(android.os.Build.VERSION.SDK_INT<33 && !selected.isEmpty())home();
        else super.onBackPressed();
    }

    private void editor(){
        int position=side==null?0:body.getScrollY();
        String resolution=side==null?"1600":side.getText().toString();
        screen();
        total=0;
        LinearLayout nav=row(page);
        Button go=action("‹",false,this::home);
        go.setTextSize(25);
        go.setContentDescription(t("Home","홈으로","ホーム"));
        nav.addView(go,dp(52),-2);
        TextView name=ui.text(title(mode),22,true);
        name.setPadding(dp(14),0,0,0);
        name.setAccessibilityHeading(true);
        nav.addView(name,flex());
        root=ui.card(page);
        if(mode==0)label(t("Drag to reorder · Up to 20 files","길게 눌러 순서 변경 · 최대 20개","長押しで並べ替え · 最大20件"));
        for(int i=0;i<selected.size();i++)fileRow(i);
        if(mode!=0||selected.size()<20)root.addView(action(mode==0?t("+ Add PDFs","＋ PDF 추가","＋ PDFを追加"):t("Change PDF","파일 변경","PDFを変更"),false,()->pick("application/pdf",mode==0)),ui.space(-2,8,0));
        previewText=label("");
        preview=new ImageView(this);
        preview.setScaleType(ImageView.ScaleType.FIT_CENTER);
        if(mode==0)root.addView(preview,-1,dp(190));
        else{
            root=ui.card(page);
            thumbnails=column();
            root.addView(thumbnails);
            LinearLayout fields=row(root),panel=root;
            root=column();
            fields.addView(root,flex());
            first=number(t("From","시작 페이지","開始ページ"),"1");
            fields.addView(new View(this),dp(12),1);
            root=column();
            fields.addView(root,flex());
            last=number(t("To","끝 페이지","終了ページ"),"1");
            root=panel;
        }
        root=page;
        Button quality=action(t("Image quality","이미지 품질","画質")+"  ·  "+resolution+" px  ⌄",false,()->{});
        page.addView(quality,ui.space(-2,6,4));
        LinearLayout options=column();
        page.addView(options);
        root=options;
        side=number(t("Longest edge","긴 변의 길이","長辺")+" (300–2400 px)",resolution);
        options.setVisibility(View.GONE);
        quality.setOnClickListener(v->{
            boolean open=options.getVisibility()!=View.VISIBLE;
            options.setVisibility(open?View.VISIBLE:View.GONE);
            quality.setText(t("Image quality","이미지 품질","画質")+"  ·  "+side.getText()+" px "+(open?"⌃":"⌄"));
        });
        root=page;
        if(mode!=2)label(t("The new PDF contains images. Text cannot be searched or copied.","새 PDF는 이미지로 저장되어 글자를 검색하거나 복사할 수 없어요.","出力PDFは画像のため文字の検索やコピーはできません。"));
        label(t("Up to 100 pages · No password protection","최대 100페이지 · 암호가 걸린 PDF는 지원하지 않아요","最大100ページ · パスワード付きは非対応"));
        save=action(mode==2?t("Save ZIP","ZIP 저장","ZIPを保存"):t("Save PDF","PDF 저장","PDFを保存"),true,this::process);
        save.setEnabled(false);
        footer.addView(save,ui.space(-2,0,0));
        ScrollView current=body;
        current.post(()->current.scrollTo(0,position));
        refreshPreview();
    }
    private void fileRow(int i){
        Uri uri=selected.get(i);
        LinearLayout r=row(root);
        TextView file=ui.text((i+1)+"   "+names.getOrDefault(uri,"PDF"),15,true);
        file.setMaxLines(2);
        file.setEllipsize(android.text.TextUtils.TruncateAt.MIDDLE);
        r.addView(file,flex());
        if(!names.containsKey(uri))worker.execute(()->{
            try(android.database.Cursor c=getContentResolver().query(uri,new String[]{"_display_name"},null,null,null)){
                if(c!=null&&c.moveToFirst()){
                    String value=c.getString(0);
                    runOnUiThread(()->{
                        if(!closed&&selected.contains(uri)){
                            names.put(uri,value);
                            file.setText((i+1)+"   "+value);
                        }
                    });
                }
            }catch(RuntimeException ignored){}
        });
        if(mode!=0)return;
        r.setOnLongClickListener(v->v.startDragAndDrop(ClipData.newPlainText("order",""),new View.DragShadowBuilder(v),i,0));
        r.setOnDragListener((v,event)->{
            if(!(event.getLocalState() instanceof Integer))return false;
            int type=event.getAction();
            v.setBackgroundColor((type==android.view.DragEvent.ACTION_DRAG_ENTERED||type==android.view.DragEvent.ACTION_DRAG_LOCATION)?ui.tint:Color.TRANSPARENT);
            if(type==android.view.DragEvent.ACTION_DROP)move((Integer)event.getLocalState(),i);
            return true;
        });
        if(i>0)control(r,"↑",t("Move up","위로","上へ"),i,()->move(i,i-1));
        if(i+1<selected.size())control(r,"↓",t("Move down","아래로","下へ"),i,()->move(i,i+1));
        control(r,"×",t("Remove","목록에서 삭제","除外"),i,()->{
            selected.remove(i);
            if(selected.isEmpty())home();else editor();
        });
    }
    private void control(LinearLayout r,String symbol,String label,int i,Runnable run){
        Button b=action(symbol,false,run);
        b.setContentDescription((i+1)+" "+label);
        b.setPadding(0,0,0,0);
        r.addView(b,dp(48),dp(48));
    }
    private void move(int from,int to){
        if(busy||from==to)return;
        selected.add(to,selected.remove(from));
        editor();
    }
    private void done(Uri dest){
        if(closed)return;
        screen();
        heading(t("File saved","저장했어요","保存しました"));
        root=ui.card(page);
        label(mode==2?"JPG  /  ZIP":"PDF");
        root.addView(action(t("Open","열기","開く"),true,()->send(dest,false)));
        root.addView(action(t("Share","공유","共有"),false,()->send(dest,true)),ui.space(-2,10,0));
        footer.addView(action(t("New task","새 작업 시작","次の作業"),false,this::home));
    }
    private void send(Uri dest,boolean share){
        String type=mode==2?"application/zip":"application/pdf";
        Intent intent=new Intent(share?Intent.ACTION_SEND:Intent.ACTION_VIEW);
        if(share)intent.setType(type).putExtra(Intent.EXTRA_STREAM,dest);
        else intent.setDataAndType(dest,type);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try{startActivity(share?Intent.createChooser(intent,null):intent);}
        catch(RuntimeException e){status.setText(t("No compatible app","열 수 있는 앱이 없어요","対応アプリがありません"));}
    }
    private void picked(Intent data){
        boolean initial=selected.isEmpty();
        ArrayList<Uri> next=mode==0?new ArrayList<>(selected):new ArrayList<>();
        ClipData clip=data.getClipData();
        for(int n=0;n<(clip==null?1:clip.getItemCount());n++){
            Uri uri=clip==null?data.getData():clip.getItemAt(n).getUri();
            if(uri!=null&&"content".equals(uri.getScheme())&&!next.contains(uri))next.add(uri);
            if(next.size()>20){status.setText(t("Choose up to 20 PDFs","PDF는 최대 20개까지 선택하세요","最大20件まで選択してください"));return;}
            if(mode!=0)break;
        }
        if(next.isEmpty())return;
        selected.clear();
        selected.addAll(next);
        if(initial&&android.os.Build.VERSION.SDK_INT>=33)registerBack();
        editor();
    }
    @android.annotation.TargetApi(33)
    private void registerBack(){
        android.window.OnBackInvokedCallback callback=this::home;
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,callback);
        unregister=()->getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(callback);
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        // Allow user screenshots while hiding sensitive previews in Recents.
        if (android.os.Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(false);
        // The consent and banner host must stay attached across screen changes.
        scroll=new FrameLayout(this);
        setContentView(scroll);
        SystemInsets.apply(this,scroll);
        ui=new KitUi(this,0xff2757dc,0xffaac3ff);
        home();
    }
    private void process(){
        try{
            ArrayList<Uri> files=inputs();
            int m=mode,a=m==0?1:parse(first,1,10000),z=m==0?1:parse(last,a,10000),s=parse(side,300,2400);
            if(m!=0&&(z-a>=100||z>total))throw new IllegalArgumentException();
          export(m==2?"application/zip":"application/pdf",m==2?"PDFKit-images.zip":"PDFKit.pdf",file->{PdfDocument doc=new PdfDocument();try(OutputStream out=new FileOutputStream(file)){ZipOutputStream zip=m==2?new ZipOutputStream(out):null;int count=0;try{for(int k=0;k<(m==0?files.size():1);k++){try(ParcelFileDescriptor fd=getContentResolver().openFileDescriptor(files.get(k),"r")){if(fd==null)throw new IOException("PDF");try(PdfRenderer renderer=new PdfRenderer(ParcelFileDescriptor.dup(fd.getFileDescriptor()))){int start=m==0?0:a-1,end=m==0?renderer.getPageCount():z;if(end>renderer.getPageCount()||start>=end)throw new IOException("page range");for(int p=start;p<end;p++){if(++count>100)throw new IOException("page cap");try(PdfRenderer.Page page=renderer.openPage(p)){int w=page.getWidth(),h=page.getHeight();Bitmap b=render(page,s);try{if(zip!=null){zip.putNextEntry(new ZipEntry("page-"+count+".jpg"));zip.write(encode(b,Bitmap.CompressFormat.JPEG,90));zip.closeEntry();}else{PdfDocument.Page dest=doc.startPage(new PdfDocument.PageInfo.Builder(w,h,count).create());dest.getCanvas().drawBitmap(b,null,new Rect(0,0,w,h),new Paint(Paint.FILTER_BITMAP_FLAG));doc.finishPage(dest);}}finally{b.recycle();}}}}}}if(zip==null)doc.writeTo(out);}finally{if(zip!=null)zip.close();}}finally{doc.close();}});
        }catch(Exception e){status.setText(t("Check page range and quality","페이지 범위와 이미지 품질을 확인하세요","範囲と画質を確認してください"));}
    }
    private EditText number(String name,String value){
        TextView label=label(name);
        EditText field=new EditText(this);
        field.setId(View.generateViewId());
        label.setLabelFor(field.getId());
        field.setInputType(android.text.InputType.TYPE_CLASS_NUMBER);
        field.setText(value);
        field.setSingleLine(true);
        field.setTextColor(ui.ink);
        ui.field(field);
        root.addView(field,ui.space(-2,0,6));
        return field;
    }
    private void displayPreview(Bitmap image,String description){
        preview.setImageBitmap(image);
        preview.setContentDescription(image==null?null:description);
        preview.setImportantForAccessibility(image==null?View.IMPORTANT_FOR_ACCESSIBILITY_NO:View.IMPORTANT_FOR_ACCESSIBILITY_YES);
        if(shownPreview!=null)shownPreview.recycle();
        shownPreview=image;
        previewText.setText(description);
    }
    private int parse(EditText e,int min,int max){int n=Integer.parseInt(e.getText().toString());if(n<min||n>max)throw new IllegalArgumentException("range "+min+"–"+max);return n;}
    private void pick(String mime,boolean multiple){if(busy)return;Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType(mime);i.addCategory(Intent.CATEGORY_OPENABLE);i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,multiple);try{startActivityForResult(i,PICK);}catch(ActivityNotFoundException e){status.setText(t("No file picker","파일 선택기 없음","ファイル選択不可"));}}
    @Override protected void onActivityResult(int req,int result,Intent data){super.onActivityResult(req,result,data);
        if(req==PICK&&result==RESULT_OK&&data!=null)picked(data);
        if(req==SAVE){if(result==RESULT_OK&&data!=null&&data.getData()!=null&&output!=null){final Uri dest=data.getData();final File source=output;busy=true;worker.execute(()->{try{try(InputStream in=new FileInputStream(source);OutputStream out=getContentResolver().openOutputStream(dest,"wt")){if(out==null)throw new IOException("output");copy(in,out);}runOnUiThread(()->done(dest));}catch(Exception e){try{DocumentsContract.deleteDocument(getContentResolver(),dest);}catch(IOException|RuntimeException ignored){}post(t("Save failed","저장 실패","保存失敗"));}finally{source.delete();runOnUiThread(()->{output=null;busy=false;});}});}else{if(output!=null)output.delete();output=null;busy=false;status.setText("");}}
    }
    private void post(String message){runOnUiThread(()->{if(!closed)status.setText(message);});}
    private void copy(InputStream in,OutputStream out)throws IOException{byte[] buf=new byte[32768];for(int n;(n=in.read(buf))!=-1;){out.write(buf,0,n);if(Thread.currentThread().isInterrupted())throw new InterruptedIOException();}}
    private ArrayList<Uri> inputs(){if(selected.isEmpty())throw new IllegalArgumentException(t("Select files first","파일을 먼저 선택하세요","ファイルを選択してください"));return new ArrayList<>(selected);}
    interface Producer{void write(File file)throws Exception;}
    private void export(String mime,String name,Producer task){if(busy)return;busy=true;status.setText(t("Processing…","처리 중…","処理中…"));worker.execute(()->{File f=null;try{f=File.createTempFile("kit-export-",".tmp",getCacheDir());task.write(f);if(f.length()==0)throw new IOException("empty");final File completed=f;runOnUiThread(()->{if(closed){completed.delete();return;}output=completed;Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType(mime);i.putExtra(Intent.EXTRA_TITLE,name);try{startActivityForResult(i,SAVE);}catch(ActivityNotFoundException e){completed.delete();output=null;busy=false;status.setText(t("No save picker","저장 앱 없음","保存アプリなし"));}});}catch(Exception|OutOfMemoryError e){if(f!=null)f.delete();runOnUiThread(()->{busy=false;if(!closed)status.setText(t("Could not process files or meet the requested limit","PDF 암호와 전체 페이지 수(최대 100)를 확인하세요","処理または指定サイズに失敗"));});}});}
    private byte[] encode(Bitmap bitmap,Bitmap.CompressFormat format,int quality)throws IOException{ByteArrayOutputStream b=new ByteArrayOutputStream();if(!bitmap.compress(format,quality,b))throw new IOException("encode");return b.toByteArray();}
    private void dispose(){
        closed=true;
        previewGeneration++;
        worker.shutdownNow();
        if(preview!=null)displayPreview(null,"");
        if(output!=null)output.delete();
    }

    private void refreshPreview(){
        int ticket=++previewGeneration;
        if(selected.isEmpty()){
            displayPreview(null,t("Choose a PDF to preview","미리 볼 PDF를 선택하세요","PDFを選択してください"));
            return;
        }
        displayPreview(null,t("Rendering the first page…","첫 페이지를 표시하는 중…","先頭ページを表示中…"));
        Uri uri=selected.get(0);
        worker.execute(()->{
            if(ticket!=previewGeneration)return;
            Bitmap image=null;
            int count=0;
            try(ParcelFileDescriptor descriptor=getContentResolver().openFileDescriptor(uri,"r")){
                if(descriptor==null)throw new IOException("PDF");
                try(PdfRenderer renderer=new PdfRenderer(ParcelFileDescriptor.dup(descriptor.getFileDescriptor()))){
                    count=renderer.getPageCount();
                    if(count>0) try(PdfRenderer.Page first=renderer.openPage(0)){
                        image=render(first,900);
                    }
                }
            }catch(IOException|RuntimeException|OutOfMemoryError ignored){}
            Bitmap result=image;
            int pages=count;
            runOnUiThread(()->{
                if(closed||ticket!=previewGeneration){if(result!=null)result.recycle();return;}
                String description=result==null?t("Preview unavailable","미리보기 불가","プレビュー不可"):
                    String.format(t("First PDF · page 1 of %d","첫 PDF · 1 / %d 페이지","最初のPDF · 1 / %dページ"),pages);
                displayPreview(mode==0?result:null,description);
                if(mode!=0&&result!=null)result.recycle();
                total=pages;
                if(result==null){
                    status.setText(t("Choose an unlocked PDF","암호가 없는 PDF를 선택하세요","保護されていないPDFを選択"));
                    return;
                }
                if(mode!=0){
                    previewText.setText(t("Pages","전체 페이지","ページ数")+"  ·  "+pages);
                    thumbnails.addView(new PageStrip(ui,uri,pages,first,last,worker));
                }
                if(mode==0&&selected.size()<2)status.setText(t("Add one more PDF","PDF를 한 개 더 추가하세요","もう1件追加してください"));
                else save.setEnabled(true);
            });
        });
    }

    private static Bitmap render(PdfRenderer.Page page,int maxSide){
        int width=page.getWidth(),height=page.getHeight();
        double scale=maxSide/(double)Math.max(width,height);
        Bitmap bitmap=Bitmap.createBitmap(Math.max(1,(int)(width*scale)),Math.max(1,(int)(height*scale)),Bitmap.Config.ARGB_8888);
        try{
            bitmap.eraseColor(Color.WHITE);
            page.render(bitmap,null,null,PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
            return bitmap;
        }catch(RuntimeException|OutOfMemoryError failure){
            bitmap.recycle();
            throw failure;
        }
    }

    @Override protected void onDestroy(){
        dispose();
        super.onDestroy();
    }
}
