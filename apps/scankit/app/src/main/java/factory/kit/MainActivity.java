package factory.kit;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.*;
import android.graphics.pdf.*;
import android.net.Uri;
import android.os.Bundle;
import android.provider.DocumentsContract;
import android.provider.MediaStore;
import android.os.Build;
import android.os.ext.SdkExtensions;
import android.view.Gravity;
import android.view.View;
import android.widget.*;
import java.io.*;
import java.util.ArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import factory.ui.KitUi;

public final class MainActivity extends ScanBannerActivity {

    private static final int PICK=1,SAVE=2,CAMERA=3;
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
    private File capture;
    private Uri captureUri;
    private String t(String en,String ko,String ja){String lang=getResources().getConfiguration().getLocales().get(0).getLanguage();return "ko".equals(lang)?ko:"ja".equals(lang)?ja:en;}
    private int dp(float x){return (int)(x*getResources().getDisplayMetrics().density+0.5f);}
    private ScanStrip strip;
    private LinearLayout landing, editor;
    private ScrollView body;
    private Button save, color, mono, earlier, later, addPhoto, addCamera;
    private boolean grayscale;
    private Runnable unregisterBack;
    private static final int LIMIT=20;

    private Button action(String text,boolean primary,Runnable run){
        Button button=new Button(this);
        ui.button(button,primary);
        button.setText(text);
        button.setOnClickListener(v->{if(!busy)run.run();});
        return button;
    }

    private LinearLayout row(LinearLayout parent){
        LinearLayout line=new LinearLayout(this);
        line.setGravity(Gravity.CENTER_VERTICAL);
        parent.addView(line,ui.space(-2,4,4));
        return line;
    }

    private void pair(LinearLayout parent,Button a,Button b){
        LinearLayout line=row(parent);
        line.addView(a,new LinearLayout.LayoutParams(0,-2,1));
        line.addView(new View(this),dp(8),1);
        line.addView(b,new LinearLayout.LayoutParams(0,-2,1));
    }

    private TextView heading(LinearLayout parent,String text,int size){
        TextView title=ui.text(text,size,true);
        title.setAccessibilityHeading(true);
        parent.addView(title);
        return title;
    }

    private void startButton(String text,int icon,boolean primary,Runnable handler){
        Button b=action(text,primary,handler);
        b.setCompoundDrawablesRelativeWithIntrinsicBounds(icon,0,0,0);
        b.setCompoundDrawableTintList(android.content.res.ColorStateList.valueOf(primary?ui.onAccent:ui.accent));
        b.setPadding(dp(20),dp(16),dp(44),dp(16));
        b.setTextSize(17);
        landing.addView(b,ui.space(-2,12,0));
    }

    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        ScanInsets.enable(getWindow());
        if(android.os.Build.VERSION.SDK_INT>=33)setRecentsScreenshotEnabled(false);
        ui=new KitUi(this,0xff6436d9,0xffc5b6ff);
        LinearLayout scroll=new LinearLayout(this);
        scroll.setOrientation(LinearLayout.VERTICAL);
        scroll.setBackgroundColor(ui.background);
        body=new ScrollView(this);
        FrameLayout frame=new FrameLayout(this);
        page=ui.column();
        frame.addView(page,new FrameLayout.LayoutParams(-1,-2,Gravity.TOP|Gravity.CENTER_HORIZONTAL));
        body.addView(frame);
        scroll.addView(body,new LinearLayout.LayoutParams(-1,0,1));
        landing=new LinearLayout(this);
        landing.setOrientation(LinearLayout.VERTICAL);
        page.addView(landing);
        heading(landing,"ScanKit",22).setTextColor(ui.accent);
        ImageView hero=new ImageView(this);
        hero.setImageResource(R.drawable.scan_hero);
        hero.setScaleType(ImageView.ScaleType.FIT_CENTER);
        hero.setBackground(ui.shape(ui.tint,28,0));
        landing.addView(hero,ui.space(dp(206),18,18));
        heading(landing,t("Turn photos into a PDF","사진을 한 권의 PDF로","写真を1つのPDFに"),27);
        landing.addView(ui.text(t("Take a photo or add up to 20 pages from your gallery.",
            "문서를 촬영하거나 사진을 골라 최대 20장까지 한 파일로 묶어 보세요.",
            "書類を撮影するか、写真を選んで最大20枚までまとめられます。"),16,false));
        startButton(t("Scan with camera","문서 촬영","書類を撮影"),R.drawable.scan_camera,true,this::capturePage);
        startButton(t("Select photos","사진 여러 장 선택","写真をまとめて選択"),R.drawable.scan_gallery,false,this::pickPhotos);
        TextView privacy=ui.text(t("Processed on this device","사진은 이 기기에서만 처리돼요","端末内で処理します"),14,false);
        privacy.setGravity(Gravity.CENTER);
        landing.addView(privacy,ui.space(-2,16,0));
        landing.addView(action(t("Privacy policy","개인정보처리방침","プライバシーポリシー"),
                false,this::openPrivacyPolicy),ui.space(-2,8,0));

        editor=new LinearLayout(this);
        editor.setOrientation(LinearLayout.VERTICAL);
        page.addView(editor);
        LinearLayout nav=row(editor);
        TextView title=ui.text(t("Review pages","페이지 편집","ページの編集"),22,true);
        title.setAccessibilityHeading(true);
        nav.addView(title,new LinearLayout.LayoutParams(0,-2,1));
        nav.addView(action(t("Start over","처음으로","最初から"),false,this::confirmReset));
        LinearLayout sheet=ui.card(editor);
        preview=new ImageView(this);
        preview.setScaleType(ImageView.ScaleType.FIT_CENTER);
        ui.preview(preview);
        sheet.addView(preview,ui.space(dp(248),0,6));
        LinearLayout controls=row(sheet);
        back=action("‹",false,()->selectPage(pageIndex-1));
        next=action("›",false,()->selectPage(pageIndex+1));
        back.setContentDescription(t("Previous page","이전 페이지","前のページ"));
        next.setContentDescription(t("Next page","다음 페이지","次のページ"));
        back.setTextSize(24);
        next.setTextSize(24);
        controls.addView(back,dp(52),-2);
        previewText=ui.text("",15,true);
        previewText.setGravity(Gravity.CENTER);
        previewText.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        controls.addView(previewText,new LinearLayout.LayoutParams(0,-2,1));
        controls.addView(next,dp(52),-2);
        strip=new ScanStrip(ui,worker);
        sheet.addView(strip,ui.space(dp(80),6,4));
        color=action(t("Color","컬러","カラー"),true,()->setStyle(false));
        mono=action(t("Grayscale","흑백","白黒"),false,()->setStyle(true));
        heading(editor,t("All pages","전체 페이지 색상","全ページの色"),16);
        pair(editor,color,mono);
        heading(editor,t("Selected page","선택한 페이지","選択したページ"),16);
        earlier=action(t("Move left","앞으로","前へ移動"),false,()->move(-1));
        later=action(t("Move right","뒤로","後ろへ移動"),false,()->move(1));
        pair(editor,earlier,later);
        editor.addView(action(t("Remove page","선택한 페이지 삭제","ページを削除"),false,this::confirmRemove),ui.space(-2,4,12));

        root=ui.column();
        root.setPadding(dp(20),0,dp(20),dp(10));
        LinearLayout.LayoutParams foot=new LinearLayout.LayoutParams(-1,-2);
        foot.gravity=Gravity.CENTER_HORIZONTAL;
        scroll.addView(root,foot);
        status=ui.text("",14,false);
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        status.setGravity(Gravity.CENTER);
        root.addView(status);
        addCamera=action(t("+ Camera","＋ 촬영","＋ 撮影"),false,this::capturePage);
        addPhoto=action(t("+ Photos","＋ 사진","＋ 写真"),false,this::pickPhotos);
        pair(root,addCamera,addPhoto);
        save=action(t("Save PDF","PDF 저장","PDFを保存"),true,this::savePdf);
        root.addView(save,ui.space(-2,4,0));
        setContentView(scroll);
        selectedChanged();
    }

    private void openPrivacyPolicy(){
        String url="https://1981-game-studio.github.io/scankit-privacy.html";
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

    private void setStyle(boolean gray){
        grayscale=gray;
        ui.button(color,!gray);
        ui.button(mono,gray);
        color.setSelected(!gray);
        mono.setSelected(gray);
        applyPreviewStyle();
        strip.show(selected,pageIndex,gray,this::selectPage);
    }

    private void selectPage(int index){
        if(busy||index<0||index>=selected.size())return;
        pageIndex=index;
        selectedChanged();
    }

    private void move(int delta){
        int target=pageIndex+delta;
        if(target<0||target>=selected.size())return;
        java.util.Collections.swap(selected,pageIndex,target);
        selectPage(target);
    }

    private void selectedChanged(){
        boolean empty=selected.isEmpty();
        landing.setVisibility(empty?View.VISIBLE:View.GONE);
        editor.setVisibility(empty?View.GONE:View.VISIBLE);
        ((View)addPhoto.getParent()).setVisibility(empty||selected.size()>=LIMIT?View.GONE:View.VISIBLE);
        addPhoto.setText(t("+ Photos", "＋ 사진", "＋ 写真")+" ("+(LIMIT-selected.size())+")");
        save.setVisibility(empty?View.GONE:View.VISIBLE);
        earlier.setEnabled(pageIndex>0);
        later.setEnabled(pageIndex+1<selected.size());
        status.setText(selected.size()==LIMIT?limitMessage():"");
        if(empty && unregisterBack!=null){unregisterBack.run();unregisterBack=null;}
        if(!empty && unregisterBack==null && android.os.Build.VERSION.SDK_INT>=33)registerBack();
        refreshPreview();
        setStyle(!empty&&grayscale);
        body.post(()->body.scrollTo(0,0));
    }

    private String limitMessage(){return t("Up to 20 pages","최대 20장까지 추가할 수 있어요","最大20ページまでです");}

    private void appendPhotos(Intent data){
        ArrayList<Uri> added=new ArrayList<>();
        ClipData clip=data.getClipData();
        for(int i=0;i<(clip==null?1:clip.getItemCount());i++){
            Uri u=clip==null?data.getData():clip.getItemAt(i).getUri();
            if(u!=null&&"content".equals(u.getScheme())&&!selected.contains(u)&&!added.contains(u))added.add(u);
            if(selected.size()+added.size()>LIMIT){
                status.setText(String.format(t("Select up to %d more photos.","사진을 최대 %d장 더 선택할 수 있어요.","あと%d枚まで選択できます。"),LIMIT-selected.size()));
                return;
            }
        }
        if(added.isEmpty()){status.setText(t("No new photos","새로 추가할 사진이 없어요","新しい写真がありません"));return;}
        pageIndex=selected.size();
        selected.addAll(added);
        selectedChanged();
        status.setText(String.format(t("Added %1$d · %2$d/20 pages","%1$d장 추가 · 총 %2$d/20장","%1$d枚追加 · 合計%2$d/20枚"),added.size(),selected.size()));
    }

    private void reset(){
        clearCaptured();selected.clear();
        pageIndex=0;
        selectedChanged();
    }

    private void confirmReset(){
        if(busy)return;
        new android.app.AlertDialog.Builder(this)
            .setTitle(t("Discard this scan?","작업을 종료할까요?","作業を終了しますか？"))
            .setMessage(t("Unsaved scans will be removed.","저장하지 않은 촬영본은 삭제돼요.","未保存の撮影データが削除されます。"))
            .setNegativeButton(android.R.string.cancel,null)
            .setPositiveButton(t("Discard","종료","終了"),(d,w)->reset()).show();
    }

    private void confirmRemove(){
        new android.app.AlertDialog.Builder(this)
            .setTitle(t("Remove this page?","이 페이지를 삭제할까요?","このページを削除しますか？"))
            .setNegativeButton(android.R.string.cancel,null)
            .setPositiveButton(t("Remove","삭제","削除"),(d,w)->{
                Uri removed=selected.remove(pageIndex);
                File own=captured.remove(removed);
                if(own!=null)own.delete();
                pageIndex=Math.max(0,Math.min(pageIndex,selected.size()-1));
                selectedChanged();
            }).show();
    }

    @android.annotation.TargetApi(33)
    private void registerBack(){
        android.window.OnBackInvokedCallback callback=this::confirmReset;
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,callback);
        unregisterBack=()->getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(callback);
    }

    @SuppressWarnings("deprecation")
    @android.annotation.SuppressLint("GestureBackNavigation")
    @Override public void onBackPressed(){
        if(!selected.isEmpty())confirmReset();else super.onBackPressed();
    }

    private void saved(Uri dest){
        if(closed||isFinishing())return;
        status.setText(t("PDF saved","PDF 저장 완료","PDFを保存しました"));
        new android.app.AlertDialog.Builder(this)
            .setTitle(status.getText())
            .setItems(new String[]{t("Open","열기","開く"),t("Share","공유","共有"),t("New scan","새 스캔","新規スキャン")},(d,i)->{
                if(i==2){reset();return;}
                Intent intent=new Intent(i==0?Intent.ACTION_VIEW:Intent.ACTION_SEND);
                if(i==0)intent.setDataAndType(dest,"application/pdf");
                else intent.setType("application/pdf").putExtra(Intent.EXTRA_STREAM,dest);
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try{startActivity(i==0?intent:Intent.createChooser(intent,null));}
                catch(RuntimeException e){status.setText(t("No compatible app","호환되는 앱이 없어요","対応アプリがありません"));}
            }).show();
    }
    private void capturePage(){if(busy||capture!=null)return;if(selected.size()>=20){status.setText(t("Up to 20 pages","최대 20페이지","最大20ページ"));return;}try{File dir=new File(getCacheDir(),"scan-capture");if(!dir.isDirectory()&&!dir.mkdirs())throw new IOException("cache");capture=File.createTempFile("scan-",".jpg",dir);captureUri=androidx.core.content.FileProvider.getUriForFile(this,getPackageName()+".capture",capture);Intent i=new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);i.putExtra(android.provider.MediaStore.EXTRA_OUTPUT,captureUri);i.setClipData(ClipData.newRawUri("scan",captureUri));i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);startActivityForResult(i,CAMERA);}catch(Exception e){releaseCapture();status.setText(t("Camera unavailable","카메라 사용 불가","カメラ利用不可"));}}
    private void savePdf(){try{ArrayList<Uri> list=inputs();boolean gray=grayscale;export("application/pdf","ScanKit.pdf",file->{PdfDocument doc=new PdfDocument();try(OutputStream out=new FileOutputStream(file)){int n=0;for(Uri u:list){Bitmap b=image(u,2400);try{boolean landscape=b.getWidth()>b.getHeight();int w=landscape?842:595,h=landscape?595:842;PdfDocument.Page page=doc.startPage(new PdfDocument.PageInfo.Builder(w,h,++n).create());Canvas c=page.getCanvas();c.drawColor(Color.WHITE);float scale=Math.min((w-32f)/b.getWidth(),(h-32f)/b.getHeight());float bw=b.getWidth()*scale,bh=b.getHeight()*scale;Paint paint=new Paint(Paint.FILTER_BITMAP_FLAG);if(gray){ColorMatrix matrix=new ColorMatrix();matrix.setSaturation(0);paint.setColorFilter(new ColorMatrixColorFilter(matrix));}c.drawBitmap(b,null,new RectF((w-bw)/2,(h-bh)/2,(w+bw)/2,(h+bh)/2),paint);doc.finishPage(page);}finally{b.recycle();}}doc.writeTo(out);}finally{doc.close();}});}catch(Exception e){fail(e);}}
    private void displayPreview(Bitmap image,String description){
        preview.setImageBitmap(image);
        preview.setContentDescription(image==null?null:description);
        preview.setImportantForAccessibility(image==null?View.IMPORTANT_FOR_ACCESSIBILITY_NO:View.IMPORTANT_FOR_ACCESSIBILITY_YES);
        if(shownPreview!=null)shownPreview.recycle();
        shownPreview=image;
        previewText.setText(description);
    }
    private void pickPhotos(){
        int remaining=LIMIT-selected.size();
        if(busy||remaining<=0)return;
        if(Build.VERSION.SDK_INT>=33 || SdkExtensions.getExtensionVersion(Build.VERSION_CODES.R)>=2){
            Intent picker=new Intent(MediaStore.ACTION_PICK_IMAGES).setType("image/*");
            // The platform rejects an explicit maximum of one.
            if(remaining>1){
                picker.putExtra(MediaStore.EXTRA_PICK_IMAGES_MAX,
                        Math.min(remaining,MediaStore.getPickImagesMaxLimit()));
                if(Build.VERSION.SDK_INT>=35){
                    picker.putExtra(MediaStore.EXTRA_PICK_IMAGES_IN_ORDER,true);
                }
            }
            try{
                startActivityForResult(picker,PICK);
                return;
            }catch(ActivityNotFoundException | SecurityException ignored){
                // Some vendor builds lack a photo picker even with the extension.
            }
        }
        Intent files=new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType("image/*")
                .putExtra(Intent.EXTRA_ALLOW_MULTIPLE,remaining>1);
        try{
            if(remaining>1)Toast.makeText(this,t(
                    "Touch and hold the first photo to select several.",
                    "첫 사진을 길게 누른 뒤 다른 사진들을 선택하세요.",
                    "最初の写真を長押しして複数選択できます。"),Toast.LENGTH_LONG).show();
            startActivityForResult(files,PICK);
        }catch(ActivityNotFoundException | SecurityException e){
            status.setText(t("No file picker","파일 선택기 없음","ファイル選択不可"));
        }
    }
    @Override protected void onActivityResult(int req,int result,Intent data){super.onActivityResult(req,result,data);
        if(req==PICK&&result==RESULT_OK&&data!=null)appendPhotos(data);
        if(req==SAVE){if(result==RESULT_OK&&data!=null&&data.getData()!=null&&output!=null){final Uri dest=data.getData();final File source=output;busy=true;worker.execute(()->{try{try(InputStream in=new FileInputStream(source);OutputStream out=getContentResolver().openOutputStream(dest,"wt")){if(out==null)throw new IOException("output");copy(in,out);}runOnUiThread(()->saved(dest));}catch(Exception e){try{DocumentsContract.deleteDocument(getContentResolver(),dest);}catch(IOException|RuntimeException ignored){}post(t("Save failed","저장 실패","保存失敗"));}finally{source.delete();runOnUiThread(()->{output=null;busy=false;});}});}else{if(output!=null)output.delete();output=null;busy=false;status.setText("");}}
        if(req==CAMERA)cameraResult(result);
    }
    private void post(String message){runOnUiThread(()->{if(!closed)status.setText(message);});}
    private void copy(InputStream in,OutputStream out)throws IOException{byte[] buf=new byte[32768];for(int n;(n=in.read(buf))!=-1;){out.write(buf,0,n);if(Thread.currentThread().isInterrupted())throw new InterruptedIOException();}}
    private ArrayList<Uri> inputs(){if(selected.isEmpty())throw new IllegalArgumentException(t("Select files first","파일을 먼저 선택하세요","ファイルを選択してください"));return new ArrayList<>(selected);}
    private void fail(Exception e){status.setText(t("Check selection or numeric limits: ","선택 및 입력 범위를 확인하세요: ","選択・入力範囲を確認: ")+(e instanceof IllegalArgumentException?e.getMessage():""));}
    interface Producer{void write(File file)throws Exception;}
    private void export(String mime,String name,Producer task){if(busy)return;busy=true;status.setText(t("Processing…","처리 중…","処理中…"));worker.execute(()->{File f=null;try{f=File.createTempFile("kit-export-",".tmp",getCacheDir());task.write(f);if(f.length()==0)throw new IOException("empty");final File completed=f;runOnUiThread(()->{if(closed){completed.delete();return;}output=completed;Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType(mime);i.putExtra(Intent.EXTRA_TITLE,name);try{startActivityForResult(i,SAVE);}catch(ActivityNotFoundException e){completed.delete();output=null;busy=false;status.setText(t("No save picker","저장 앱 없음","保存アプリなし"));}});}catch(Exception|OutOfMemoryError e){if(f!=null)f.delete();runOnUiThread(()->{busy=false;if(!closed)status.setText(t("Check that each page can be opened","사진을 읽지 못했어요. 각 페이지를 확인해 주세요.","各ページを確認してください"));});}});}
    private Bitmap image(Uri uri,int max)throws IOException{return ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(),uri),(decoder,info,src)->{int w=info.getSize().getWidth(),h=info.getSize().getHeight();double scale=Math.min(1d,max/(double)Math.max(w,h));decoder.setTargetSize(Math.max(1,(int)(w*scale)),Math.max(1,(int)(h*scale)));decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);});}
    private void dispose(){
        closed=true;
        previewGeneration++;
        worker.shutdownNow();
        displayPreview(null,"");
        if(output!=null)output.delete();
    }

    private final java.util.Map<Uri,File> captured=new java.util.HashMap<>();
    protected void cameraResult(int result){if(capture==null)return;if(result==RESULT_OK&&capture.length()>0){
        captured.put(captureUri,capture);
        selected.add(captureUri);
        capture=null;
        pageIndex=selected.size()-1;
        selectedChanged();
    }else if(result==RESULT_OK){
        status.setText(t("No image was captured","촬영한 이미지가 없습니다","撮影画像がありません"));
    }
    releaseCapture();}
    private void releaseCapture(){
        if(captureUri!=null)revokeUriPermission(captureUri,Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        if(capture!=null)capture.delete();
        capture=null;
        captureUri=null;
    }
    private void clearCaptured(){
        for(File file:captured.values())file.delete();
        captured.clear();
    }
    @Override protected void onDestroy(){
        dispose();
        releaseCapture();
        clearCaptured();
        super.onDestroy();
    }


    private void applyPreviewStyle(){
        if(!grayscale){
            preview.clearColorFilter();
            return;
        }
        ColorMatrix grayscale=new ColorMatrix();
        grayscale.setSaturation(0);
        preview.setColorFilter(new ColorMatrixColorFilter(grayscale));
    }

    private int pageIndex;
    private Button back,next;

    private void refreshPreview(){
        int ticket=++previewGeneration;
        back.setEnabled(pageIndex>0);
        next.setEnabled(pageIndex+1<selected.size());
        if(selected.isEmpty()){
            displayPreview(null,t("Capture or choose photos to preview","미리 볼 사진을 촬영하거나 선택하세요","写真を撮影するか選択してください"));
            return;
        }
        displayPreview(null,t("Loading page…","페이지 여는 중…","ページを読み込み中…"));
        Uri uri=selected.get(pageIndex);
        String description=String.format(t("Page %d of %d","%d / %d 페이지","%d / %dページ"),pageIndex+1,selected.size());
        worker.execute(()->{
            if(ticket!=previewGeneration)return;
            Bitmap image=null;
            try{image=image(uri,900);}catch(IOException|RuntimeException|OutOfMemoryError ignored){}
            Bitmap result=image;
            runOnUiThread(()->{
                if(closed||ticket!=previewGeneration){if(result!=null)result.recycle();return;}
                displayPreview(result,result==null?description+" · "+t("Preview unavailable","미리보기 불가","プレビュー不可"):description);
            });
        });
    }
}
