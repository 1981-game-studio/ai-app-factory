package com.factory.passportkit;

import android.Manifest;
import android.animation.ValueAnimator;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Build;
import android.provider.DocumentsContract;
import android.os.Bundle;
import android.content.Intent;
import android.content.ClipData;
import android.net.Uri;
import android.graphics.*;
import android.graphics.pdf.PdfDocument;
import android.media.ExifInterface;
import android.provider.MediaStore;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.ScaleGestureDetector;
import android.view.View;
import android.view.ViewGroup;
import android.widget.*;
import androidx.core.content.FileProvider;
import androidx.core.view.ViewCompat;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.face.Face;
import com.google.mlkit.vision.face.FaceDetection;
import com.google.mlkit.vision.face.FaceDetector;
import com.google.mlkit.vision.face.FaceDetectorOptions;
import java.io.*;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import factory.ui.SystemInsets;


public final class MainActivity extends Activity {
 private static final int PICK=101,CAPTURE=102,SAVE_JPG=103,SAVE_PDF=104,SAVE_SHEET=105,GUIDED=106,GUIDED_CAMERA_PERMISSION=107,GALLERY_PERMISSION=108,EXTERNAL_CAMERA_PERMISSION=109;
 private static final long SPLASH_MIN_MS=1500L;
 private static boolean firstActivityCreated;
 private View splashGateView;
 private android.view.ViewTreeObserver.OnPreDrawListener splashGate;
 private final android.os.Handler splashHandler=new android.os.Handler(android.os.Looper.getMainLooper());
 private final Runnable releaseSplash=this::releaseSplashGate;
 private final ExecutorService worker=Executors.newSingleThreadExecutor();
 private LinearLayout content, page, previewPanel, sourcePanel, editPanel, exportPanel; private ScrollView screen; private StudioUi ui; private final View[] steps=new View[4];
 private final int[] titles={R.string.flow_spec,R.string.flow_photo,R.string.flow_edit,R.string.flow_save};
 private TextView heading,counter,selectedProfile;
 private Button back,cropTab,guideTab;
 private LinearLayout registration,printOptions;
 private RadioGroup formats;
 private int outputType=SAVE_JPG;
 private boolean guides;
  private int stage; private PrintPreview printPreview; private TextView status,measure,quality;
 private Preview preview; private OutputPreview outputPreview; private SeekBar zoom,x,y,headTop,headBottom;
 private CheckBox confirmed; private Button check,save,background,resetBackground; private Spinner paper; private Button[] profileCards; private TextView ruleNote; private PhotoRules.Profile profile=PhotoRules.Profile.KR; private int backgroundColor=0;
 private Bitmap source,cropped; private File pendingCamera;
 private FaceDetector detector; private int generation; private boolean busy,closed,updating;
 private byte[] pendingExport;
 private int pendingGalleryType;
 private Uri savedGalleryImage;
 private TextView exportStatus;
 private int exportResult;
 private Button openGallery,shareGallery;
 private Button importPhoto,advance,more,guidedPhoto;
 private Button externalCamera;
 private LinearLayout cropTools,guideTools;

 private int toolbarStage=-1;
 private PassportBanner banner;
 private ModernBack modernBack;
 private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 private TextView label(String s,int size){TextView t=ui.text(s,size,size>=18);content.addView(t,ui.space(-2,0,2));return t;}
 private Button button(String s,Runnable r){Button b=new Button(this);b.setText(s);ui.button(b,false);b.setOnClickListener(v->r.run());content.addView(b,ui.space(-2,3,4));return b;}
 private void showStage(int next){
  if(next>=2&&source==null)next=1;
  boolean changed=stage!=next;
  int direction=next>stage?1:-1;
  stage=next;
  sourcePanel.setVisibility(stage==0?View.VISIBLE:View.GONE);
  registration.setVisibility(stage==1?View.VISIBLE:View.GONE);
  previewPanel.setVisibility(stage==2?View.VISIBLE:View.GONE);
  editPanel.setVisibility(stage==2?View.VISIBLE:View.GONE);
  exportPanel.setVisibility(stage==3?View.VISIBLE:View.GONE);
  showGuideTools(guides);
  preview.invalidate();
  if(outputPreview!=null)outputPreview.invalidate();
  refreshWorkflowActions();
  refreshBanner();
  if(printPreview!=null)printPreview.invalidate();
  if(changed){
   screen.scrollTo(0,0);
   screen.post(()->screen.scrollTo(0,0));
   page.animate().cancel();
   page.setAlpha(1f);page.setTranslationX(0);
   if(ValueAnimator.areAnimatorsEnabled()){
    page.setAlpha(.78f);
    page.setTranslationX(direction*dp(32));
    page.animate().translationX(0).alpha(1f).setDuration(210).start();
   }
  }
 }

 private void refreshWorkflowActions(){
  if(toolbarStage!=stage){
   heading.setText(stage==0?"PassportKit":getString(titles[stage]));
   counter.setText((stage+1)+" / 4");
   for(int i=0;i<steps.length;i++)
    steps[i].setBackground(ui.shape(i<=stage?ui.accent:ui.outline,3,0));
   toolbarStage=stage;
  }
  back.setVisibility(stage==0?View.GONE:View.VISIBLE);
  back.setEnabled(!exportBlocked());
  externalCamera.setEnabled(!exportBlocked());
  advance.setVisibility((stage==1&&source==null)||stage==3?View.GONE:View.VISIBLE);
  save.setVisibility(stage==3?View.VISIBLE:View.GONE);
  importPhoto.setEnabled(!exportBlocked());
  guidedPhoto.setEnabled(!exportBlocked());
  advance.setEnabled(!exportBlocked());
  refreshSaveControls();
  if(modernBack!=null)modernBack.setEnabled(stage>0||exportBlocked());
 }

 private void showGuideTools(boolean guides){
  this.guides=guides;
  ui.tab(cropTab,!guides);ui.tab(guideTab,guides);
  cropTab.setSelected(!guides);guideTab.setSelected(guides);
  cropTools.setVisibility(guides?View.GONE:View.VISIBLE);
  guideTools.setVisibility(guides?View.VISIBLE:View.GONE);
  advance.setText(stage==0?R.string.flow_next:stage==1?R.string.flow_resume:R.string.flow_done);
 }
 private void switchTool(boolean showGuides){
  if(exportBlocked())return;
  showGuideTools(showGuides);
  preview.invalidate();
  refreshSaveControls();
  screen.scrollTo(0,0);
 }
 private void advanceStep(){
  if(exportBlocked())return;
  if(stage==0)showStage(1);
  else if(stage==1&&source!=null)showStage(2);
  else if(stage==2)continueToSave();
 }

 private LinearLayout rail(){
  LinearLayout row=new LinearLayout(this);
  row.setGravity(Gravity.CENTER_VERTICAL);
  return row;
 }

 private Button railButton(LinearLayout row,CharSequence title,Runnable action){
  Button b=new Button(this);
  b.setText(title);
  b.setOnClickListener(v->action.run());
  ui.button(b,false);
  LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(0,-2,1);
  params.setMargins(dp(2),0,dp(2),0);
  row.addView(b,params);
  return b;
 }

 private void showMenu(){
  PopupMenu menu=new PopupMenu(this,more);
  menu.getMenu().add(0,1,0,R.string.pk_029).setEnabled(source!=null&&!exportBlocked());
  menu.getMenu().add(0,2,1,R.string.studio_references);
  menu.getMenu().add(0,5,3,R.string.privacy_policy);
  if(banner!=null&&banner.privacyRequired())menu.getMenu().add(0,4,4,banner.privacyTitle());
  if(banner!=null&&banner.diagnostics()!=null)menu.getMenu().add(0,6,5,R.string.ad_diagnostics);
  menu.setOnMenuItemClickListener(item->{
   switch(item.getItemId()){
    case 1: clear(); return true;
    case 2:
     new android.app.AlertDialog.Builder(this).setTitle(R.string.studio_references)
      .setMessage(getString(R.string.pk_032)+"\n\nhttps://www.passport.go.kr/home/kor/contents.do?menuPos=32\nhttps://www.passport.go.kr/home/kor/contents.do?menuPos=12")
      .setPositiveButton(android.R.string.ok,null).show();
     return true;
    case 4: if(banner!=null)banner.showPrivacy(); return true;
    case 6:
     new android.app.AlertDialog.Builder(this).setTitle(R.string.ad_diagnostics)
       .setMessage(banner.diagnostics()).setPositiveButton(android.R.string.ok,null).show();
     return true;
    case 5: showPrivacyPolicy(); return true;
    default: return false;
   }
  });
  menu.show();
 }

 private void showPrivacyPolicy(){
  final String policyUrl="https://sdchoi1981.github.io/passportkit/privacy.html";
  try{ startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(policyUrl))); }
  catch(android.content.ActivityNotFoundException | SecurityException e){
   new android.app.AlertDialog.Builder(this).setTitle(R.string.privacy_policy).setMessage(policyUrl).setPositiveButton(android.R.string.ok,null).show();
  }
 }

 private SeekBar slider(String s,int max,int value,boolean crop){label(s,15);SeekBar bar=new SeekBar(this);bar.setMax(max);bar.setProgress(value);bar.setContentDescription(s);bar.setProgressTintList(android.content.res.ColorStateList.valueOf(ui.accent));bar.setThumbTintList(android.content.res.ColorStateList.valueOf(ui.accent));content.addView(bar,new LinearLayout.LayoutParams(-1,dp(52)));bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
  public void onStartTrackingTouch(SeekBar b){}
  public void onStopTrackingTouch(SeekBar b){}
  public void onProgressChanged(SeekBar b,int v,boolean user){if(updating||!user||source==null)return;confirmed.setChecked(false);if(crop)updateCrop();else updateMeasurement();}
 });return bar;}
 @Override public void onCreate(Bundle saved){
  setTheme(R.style.FactoryTheme);
  super.onCreate(saved);
  final long startedAt=android.os.SystemClock.uptimeMillis();
  final boolean holdSplash=!firstActivityCreated&&saved==null;
  firstActivityCreated=true;
  if(android.os.Build.VERSION.SDK_INT>=33)setRecentsScreenshotEnabled(false);
  File dir=new File(getCacheDir(),"capture");dir.mkdirs();
  if(saved!=null){String n=saved.getString("capture");if(n!=null&&n.matches("photo-[a-zA-Z0-9]+\\.jpg"))pendingCamera=new File(dir,n);}
  File[] stale=dir.listFiles();if(stale!=null)for(File f:stale)if(!f.equals(pendingCamera))f.delete();
  ui=new StudioUi(this);
  LinearLayout root=new LinearLayout(this);
  root.setOrientation(LinearLayout.VERTICAL);
  root.setGravity(Gravity.CENTER_HORIZONTAL);
  root.setBackgroundColor(ui.background);
  LinearLayout header=ui.column();
  header.setPadding(dp(18),dp(4),dp(18),dp(2));
  header.setBackgroundColor(ui.surface);
  root.addView(header,new LinearLayout.LayoutParams(-1,-2));
  LinearLayout identity=rail();
  header.addView(identity,new LinearLayout.LayoutParams(-1,-2));
  back=railButton(identity,"‹",()->{if(stage>0&&!exportBlocked())showStage(stage-1);});
  back.setLayoutParams(new LinearLayout.LayoutParams(dp(48),dp(48)));
  back.setContentDescription(getString(R.string.flow_back));
  back.setBackground(null);back.setTextSize(30);
  back.setPadding(0,0,0,0);
  heading=ui.text("",20,true);
  heading.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
  ViewCompat.setAccessibilityHeading(heading,true);
  LinearLayout.LayoutParams titleParams=new LinearLayout.LayoutParams(0,-2,1);
  titleParams.setMarginStart(dp(8));
  identity.addView(heading,titleParams);
  counter=ui.text("",15,true);
  counter.setTextColor(ui.accent);
  counter.setPadding(dp(4),0,dp(10),0);
  identity.addView(counter);
  more=new Button(this);
  more.setText("⋯");
  more.setContentDescription(getString(R.string.studio_more));
  ui.button(more,false);
  more.setBackground(null);more.setTextSize(21);more.setPadding(0,0,0,0);
  more.setMinWidth(dp(48));
  more.setMinimumWidth(dp(48));
  more.setOnClickListener(v->showMenu());
  identity.addView(more,new LinearLayout.LayoutParams(dp(52),-2));

  LinearLayout navigation=rail();
  for(int i=0;i<steps.length;i++){
   steps[i]=new View(this);
   LinearLayout.LayoutParams bar=new LinearLayout.LayoutParams(0,dp(4),1);
   bar.setMargins(dp(2),0,dp(2),0);
   navigation.addView(steps[i],bar);
  }
  header.addView(navigation,ui.space(-2,4,6));
  status=ui.text("",14,false);
  status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
  status.setVisibility(View.GONE);
  header.addView(status,ui.space(-2,0,2));
  ScrollView scroll=new ScrollView(this);screen=scroll;scroll.setFillViewport(true);scroll.setBackgroundColor(ui.background);
  page=ui.column();android.widget.FrameLayout frame=new android.widget.FrameLayout(this);frame.addView(page,new android.widget.FrameLayout.LayoutParams(-1,-2,android.view.Gravity.TOP|android.view.Gravity.CENTER_HORIZONTAL));scroll.addView(frame,new ViewGroup.LayoutParams(-1,-2));content=page;
  root.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));
  sourcePanel=new LinearLayout(this);
  sourcePanel.setOrientation(LinearLayout.VERTICAL);
  page.addView(sourcePanel,new LinearLayout.LayoutParams(-1,-2));
  content=sourcePanel;
  ViewCompat.setAccessibilityHeading(label(getString(R.string.pk_001),25),true);

  label(getString(R.string.pk_002),14);
  profileCards=new Button[4];
  int[] profileNames={R.string.pk_003,R.string.pk_004,R.string.pk_005,R.string.pk_006};
  String[] sizes={"35 × 45 mm","2 × 2 in","35 × 45 mm","30 × 40 mm"};
  String[] flags={"🇰🇷","🇺🇸","🇯🇵",""};
  for(int i=0;i<profileCards.length;i++){
   final int index=i;
   Button card=button("",()->chooseProfile(index));
   card.setText(ui.lines(getString(profileNames[i]),sizes[i],16));
   card.setLayoutParams(ui.space(-2,i==0?16:6,4));
   card.setCompoundDrawablePadding(dp(14));
   if(i!=3)card.setTag(flags[i]);
   profileCards[i]=card;
  }
  ruleNote=label("",14);
  ruleNote.setBackground(ui.shape(ui.tint,14,0));
  ruleNote.setPadding(dp(14),dp(13),dp(14),dp(13));
  ruleNote.setLayoutParams(ui.space(-2,12,0));
  registration=new LinearLayout(this);
  registration.setOrientation(LinearLayout.VERTICAL);
  page.addView(registration,ui.space(-2,0,0));
  content=registration;
  ViewCompat.setAccessibilityHeading(label(getString(R.string.studio_add),25),true);
  selectedProfile=label("",14);
  guidedPhoto=button("",this::guided);
  guidedPhoto.setText(ui.lines(getString(R.string.pk_009),getString(R.string.pk_010),19));
  guidedPhoto.setBackground(new android.graphics.drawable.RippleDrawable(
    android.content.res.ColorStateList.valueOf(0x22205ff5),ui.shape(ui.tint,20,0),null));
  guidedPhoto.setGravity(Gravity.START|Gravity.CENTER_VERTICAL);
  guidedPhoto.setMinHeight(dp(130));guidedPhoto.setMinimumHeight(dp(130));
  guidedPhoto.setPadding(dp(18),dp(16),dp(12),dp(16));
  guidedPhoto.setCompoundDrawablesRelativeWithIntrinsicBounds(0,0,R.drawable.studio_camera,0);
  guidedPhoto.setLayoutParams(ui.space(-2,18,7));
  importPhoto=button(getString(R.string.pk_008),this::pick);
  importPhoto.setCompoundDrawablesRelativeWithIntrinsicBounds(R.drawable.studio_album,0,0,0);
  importPhoto.setGravity(Gravity.START|Gravity.CENTER_VERTICAL);
  importPhoto.setCompoundDrawablePadding(dp(14));importPhoto.setPadding(dp(18),dp(18),dp(18),dp(18));
  externalCamera=button(getString(R.string.system_camera),this::camera);
  externalCamera.setBackground(null);externalCamera.setTextColor(ui.accent);
  ViewCompat.setAccessibilityHeading(label(getString(R.string.studio_tips),18),true);
  for(int tip:new int[]{R.string.tip1,R.string.tip2,R.string.tip3}){
   TextView line=label(getString(tip),14);
   line.setCompoundDrawablesRelativeWithIntrinsicBounds(R.drawable.studio_tick,0,0,0);
   line.setCompoundDrawablePadding(dp(9));
  }
  TextView local=label(getString(R.string.local_only),13);
  local.setGravity(Gravity.CENTER);local.setLayoutParams(ui.space(-2,20,4));

  previewPanel=new LinearLayout(this);
  previewPanel.setOrientation(LinearLayout.VERTICAL);
  page.addView(previewPanel,ui.space(-2,0,6));
  content=previewPanel;
  preview=new Preview();
  preview.setContentDescription(getString(R.string.pk_012));
  ui.preview(preview);
  content.addView(preview,ui.space(dp(330),0,0));
  scroll.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->{
   int height=Math.max(dp(210),Math.min(dp(570),Math.round((b-t)*.65f)));
   ViewGroup.LayoutParams params=preview.getLayoutParams();
   if(params.height!=height){params.height=height;preview.setLayoutParams(params);}
  });
  LinearLayout tools=rail();
  tools.setBackground(ui.shape(ui.tint,14,0));tools.setPadding(dp(3),dp(3),dp(3),dp(3));
  cropTab=railButton(tools,getString(R.string.flow_crop),()->switchTool(false));
  guideTab=railButton(tools,getString(R.string.stage_check),()->switchTool(true));
  content.addView(tools,ui.space(-2,8,0));

  editPanel=new LinearLayout(this);
  editPanel.setOrientation(LinearLayout.VERTICAL);
  page.addView(editPanel,ui.space(-2,0,0));

  cropTools=ui.card(editPanel);
  content=cropTools;
  ViewCompat.setAccessibilityHeading(label(getString(R.string.pk_013),20),true);
  label(getString(R.string.studio_touch_crop),14);
  zoom=slider(getString(R.string.pk_014),100,0,true);
  x=slider(getString(R.string.pk_015),100,50,true);
  y=slider(getString(R.string.pk_016),100,50,true);
  button(getString(R.string.flow_reset),()->{
   if(exportBlocked()||source==null)return;
   updating=true;
   zoom.setProgress(0);x.setProgress(50);y.setProgress(50);
   confirmed.setChecked(false);
   updating=false;
   updateCrop();
   screen.scrollTo(0,0);
  });
  background=button(getString(R.string.pk_022),this::chooseBackground);
  resetBackground=button(getString(R.string.pk_023),()->{backgroundColor=0;updateCrop();});

  guideTools=ui.card(editPanel);
  content=guideTools;
  ViewCompat.setAccessibilityHeading(label(getString(R.string.pk_017),20),true);
  label(getString(R.string.studio_touch_guides),14);
  headTop=slider(getString(R.string.pk_018),100,10,false);
  headBottom=slider(getString(R.string.pk_019),100,85,false);
  measure=label("",16);
  measure.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
  confirmed=new CheckBox(this);
  confirmed.setText(getString(R.string.pk_020));
  confirmed.setButtonTintList(android.content.res.ColorStateList.valueOf(ui.accent));
  confirmed.setMinHeight(dp(52));
  confirmed.setOnCheckedChangeListener((b,v)->updateMeasurement());
  content.addView(confirmed);
  check=button(getString(R.string.pk_021),this::inspect);
  quality=label("",15);
  quality.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);

  exportPanel=new LinearLayout(this);
  exportPanel.setOrientation(LinearLayout.VERTICAL);
  page.addView(exportPanel,ui.space(-2,0,0));
  content=exportPanel;
  ViewCompat.setAccessibilityHeading(label(getString(R.string.pk_024),24),true);
  outputPreview=new OutputPreview();
  outputPreview.setContentDescription(getString(R.string.pk_012));
  ui.preview(outputPreview);
  content.addView(outputPreview,ui.space(dp(246),4,8));
  label(getString(R.string.flow_format),18);
  formats=new RadioGroup(this);
  content.addView(formats,ui.space(-2,2,4));
  boolean stacked=getResources().getConfiguration().fontScale>1.2f||getResources().getConfiguration().screenWidthDp<335;
  formats.setOrientation(stacked?LinearLayout.VERTICAL:LinearLayout.HORIZONTAL);
  formats.setBackground(ui.shape(ui.tint,14,0));formats.setPadding(dp(3),dp(3),dp(3),dp(3));
  int[] labels={R.string.fmt_photo,R.string.fmt_sheet,R.string.fmt_pdf};
  int[] types={SAVE_JPG,SAVE_SHEET,SAVE_PDF};
  for(int i=0;i<types.length;i++){
   RadioButton option=new RadioButton(this);
   option.setId(View.generateViewId());
   option.setText(labels[i]);option.setButtonDrawable((android.graphics.drawable.Drawable)null);
   ui.tab(option,i==0);
   formats.addView(option,stacked?new RadioGroup.LayoutParams(-1,-2):new RadioGroup.LayoutParams(0,-2,1));
  }
  formats.check(formats.getChildAt(0).getId());
  openGallery=button(getString(R.string.gallery_open),()->openSavedImage(false));
  shareGallery=button(getString(R.string.gallery_share),()->openSavedImage(true));
  refreshGalleryActions();

  printOptions=ui.card(exportPanel);
  content=printOptions;
  printOptions.setVisibility(View.GONE);
  formats.setOnCheckedChangeListener((group,id)->{
   int i=group.indexOfChild(group.findViewById(id));
   if(i<0)return;
   outputType=types[i];
   for(int k=0;k<group.getChildCount();k++)ui.tab((RadioButton)group.getChildAt(k),k==i);
   outputPreview.setVisibility(i==0?View.VISIBLE:View.GONE);
   save.setText(i==0?R.string.pk_025:i==1?R.string.pk_028:R.string.pk_027);
   printOptions.setVisibility(outputType==SAVE_JPG?View.GONE:View.VISIBLE);
   exportResult=0;refreshSaveControls();
  });
  ViewCompat.setAccessibilityHeading(label(getString(R.string.studio_print),18),true);
  printPreview=new PrintPreview();
  label(getString(R.string.pk_026),15);paper=new Spinner(this);paper.setContentDescription(getString(R.string.pk_026));ArrayAdapter<String> adapter=new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"4 × 6 in","5 × 7 in","A4"});paper.setAdapter(adapter);ui.field(paper);content.addView(paper,ui.space(dp(52),4,6));paper.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){public void onNothingSelected(AdapterView<?> p){}public void onItemSelected(AdapterView<?> p,View v,int i,long id){printPreview.invalidate();}});
  printPreview.setContentDescription(getString(R.string.stage_paper_preview));
  ui.preview(printPreview);
  content.addView(printPreview,ui.space(dp(260),6,8));
  label(getString(R.string.pk_033),14);

  LinearLayout footer=ui.column();
  footer.setPadding(dp(18),dp(3),dp(18),dp(5));
  footer.setBackgroundColor(ui.surface);
  root.addView(footer,new LinearLayout.LayoutParams(-1,-2));
  content=footer;
  exportStatus=label("",13);
  exportStatus.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
  exportStatus.setVisibility(View.GONE);
  advance=button(getString(R.string.flow_next),this::advanceStep);
  save=button(getString(R.string.flow_export),()->export(outputType));
  save.setText(R.string.pk_025);
  ui.button(advance,true);
  ui.button(save,true);
  save.setTextSize(16);advance.setTextSize(17);
  banner=new PassportBanner(this,root);
  if(Build.VERSION.SDK_INT>=33)modernBack=new ModernBack();
  showStage(0);
  if(holdSplash)holdSplashUntil(scroll,startedAt+SPLASH_MIN_MS);
  setContentView(root);
  SystemInsets.apply(this,root);
  updateProfile();updateMeasurement();
 }
 private void holdSplashUntil(View view,long deadline){
  splashGateView=view;
  splashGate=()->{
   if(android.os.SystemClock.uptimeMillis()<deadline)return false;
   releaseSplashGate();
   return true;
  };
  view.getViewTreeObserver().addOnPreDrawListener(splashGate);
  splashHandler.postAtTime(releaseSplash,deadline);
 }
 private void releaseSplashGate(){
  splashHandler.removeCallbacks(releaseSplash);
  if(splashGateView!=null){
   android.view.ViewTreeObserver observer=splashGateView.getViewTreeObserver();
   if(observer.isAlive()&&splashGate!=null)observer.removeOnPreDrawListener(splashGate);
   splashGateView.invalidate();
  }
  splashGateView=null;splashGate=null;
 }
 // Legacy callback is used only before API 33; predictive back uses the platform dispatcher.
 @android.annotation.SuppressLint("GestureBackNavigation")
 @Override public void onBackPressed(){
  if(Build.VERSION.SDK_INT>=33){super.onBackPressed();return;}
  if(exportBlocked())return;
  if(stage>0){showStage(stage-1);return;}
  super.onBackPressed();
 }
 @android.annotation.TargetApi(33)
 private final class ModernBack {
  private boolean registered;
  private final android.window.OnBackInvokedCallback callback=()->{if(!exportBlocked()&&stage>0)showStage(stage-1);};
  void setEnabled(boolean enabled){
   if(registered==enabled)return;
   if(enabled)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,callback);
   else getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(callback);
   registered=enabled;
  }
 }
 private void refreshBanner(){if(banner!=null)banner.setEligible(BannerPolicy.eligible(stage,exportBlocked(),pendingCamera!=null));}
 @Override protected void onResume(){super.onResume();if(banner!=null){refreshBanner();banner.resume();}}
 @Override protected void onPause(){releaseSplashGate();if(banner!=null)banner.pause();super.onPause();}
 @Override protected void onSaveInstanceState(Bundle out){super.onSaveInstanceState(out);if(pendingCamera!=null)out.putString("capture",pendingCamera.getName());}
 private void pick(){
  if(exportBlocked())return;
  if(Build.VERSION.SDK_INT>=33){
   try{startActivityForResult(new Intent(MediaStore.ACTION_PICK_IMAGES).setType("image/*"),PICK);return;}
   catch(android.content.ActivityNotFoundException|SecurityException ignored){}
  }
  try{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(i,PICK);}
  catch(RuntimeException e){message(getString(R.string.pk_034));}
 }
 private void guided(){
  if(busy||pendingCamera!=null||pendingExport!=null)return;
  if(checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED){
   requestPermissions(new String[]{Manifest.permission.CAMERA},GUIDED_CAMERA_PERMISSION);
   return;
  }
  launchGuide();
 }
 @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] grants){
  super.onRequestPermissionsResult(request,permissions,grants);
  boolean granted=grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED;
  if(request==GUIDED_CAMERA_PERMISSION||request==EXTERNAL_CAMERA_PERMISSION){
   if(!granted)message(getString(R.string.pk_035));
   else if(request==GUIDED_CAMERA_PERMISSION)guided();
   else camera();
  }else if(request==GALLERY_PERMISSION){
   int type=pendingGalleryType;
   pendingGalleryType=0;
   updateMeasurement();
   if(granted&&type!=0)export(type);
   else if(type!=0)showExportResult(R.string.gallery_permission_denied);
  }
 }
 private void launchGuide(){try{File dir=new File(getCacheDir(),"capture");dir.mkdirs();pendingCamera=File.createTempFile("photo-",".jpg",dir);Intent i=new Intent(this,GuideActivity.class);i.putExtra("name",pendingCamera.getName());i.putExtra("profile",profile.ordinal());startActivityForResult(i,GUIDED);}catch(Exception e){removeCapture();message(getString(R.string.pk_036));}}
 private void camera(){
  if(busy||pendingCamera!=null||pendingExport!=null)return;
  if(checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED){
   requestPermissions(new String[]{Manifest.permission.CAMERA},EXTERNAL_CAMERA_PERMISSION);
   return;
  }
  try{
  File dir=new File(getCacheDir(),"capture");if(!dir.exists()&&!dir.mkdirs())throw new IOException();
  pendingCamera=File.createTempFile("photo-",".jpg",dir);
  Uri uri=FileProvider.getUriForFile(this,getPackageName()+".capture",pendingCamera);
  Intent i=new Intent(MediaStore.ACTION_IMAGE_CAPTURE);i.putExtra(MediaStore.EXTRA_OUTPUT,uri);i.setClipData(ClipData.newRawUri("capture",uri));i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);
  startActivityForResult(i,CAPTURE);
 }catch(Exception e){removeCapture();message(getString(R.string.pk_037));}}
 private void removeCapture(){if(pendingCamera!=null){try{revokeUriPermission(FileProvider.getUriForFile(this,getPackageName()+".capture",pendingCamera),Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);}catch(Exception ignored){}pendingCamera.delete();pendingCamera=null;}}
 @Override protected void onActivityResult(int request,int code,Intent data){super.onActivityResult(request,code,data);
  if(request==PICK&&code==RESULT_OK&&data!=null&&data.getData()!=null){load(data.getData(),false);return;}
  if(request==CAPTURE||request==GUIDED){if(code==RESULT_OK&&pendingCamera!=null&&pendingCamera.length()>0)load(Uri.fromFile(pendingCamera),true);else{removeCapture();message(getString(R.string.pk_038));}return;}
  if(request!=SAVE_PDF)return;
  byte[] bytes=pendingExport;
  pendingExport=null;
  if(code!=RESULT_OK){updateMeasurement();return;}
  if(bytes==null||data==null||data.getData()==null){
   updateMeasurement();
   showExportResult(R.string.pk_039);
   return;
  }
  Uri destination=data.getData();
  busy=true;
  updateMeasurement();
  worker.execute(()->{
   int result=R.string.pk_040;
   try(OutputStream output=getContentResolver().openOutputStream(destination,"wt")){
    if(output==null)throw new IOException();
    output.write(bytes);
   }catch(IOException|RuntimeException error){
    result=R.string.pk_041;
    try{DocumentsContract.deleteDocument(getContentResolver(),destination);}
    catch(IOException|RuntimeException ignored){ /* Some document providers cannot delete a failed export. */ }
   }
   finishExport(result,null);
  });
 }
 private void message(String s){
  status.setText(s);
  status.setVisibility(s.isEmpty()?View.GONE:View.VISIBLE);
 }
 private void load(Uri uri,boolean capture){if(busy)return;busy=true;refreshBanner();generation++;updateMeasurement();message(getString(R.string.pk_042));
  worker.execute(()->{Bitmap b=null;try{b=decode(uri);}catch(Exception|OutOfMemoryError ignored){}Bitmap decoded=b;runOnUiThread(()->{
   if(capture)removeCapture();if(closed){if(decoded!=null)decoded.recycle();return;}busy=false;
   if(decoded==null){message(getString(R.string.pk_043));updateMeasurement();return;}
   savedGalleryImage=null;refreshGalleryActions();exportResult=0;
   if(source!=null)source.recycle();source=decoded;backgroundColor=0;updating=true;zoom.setProgress(0);x.setProgress(50);y.setProgress(50);headTop.setProgress(10);headBottom.setProgress(85);confirmed.setChecked(false);updating=false;updateCrop();message("");guides=false;showStage(2);
  });});
 }
 private InputStream input(Uri uri)throws IOException{InputStream in=getContentResolver().openInputStream(uri);if(in==null)throw new IOException();return in;}
 private Bitmap decode(Uri uri)throws IOException{
  BitmapFactory.Options o=new BitmapFactory.Options();o.inJustDecodeBounds=true;try(InputStream in=input(uri)){BitmapFactory.decodeStream(in,null,o);}
  if(!PhotoInput.supportedMime(o.outMimeType)||o.outWidth<1||o.outHeight<1||o.outWidth>50000||o.outHeight>50000)throw new IOException();
  int sample=1;while(o.outWidth/sample>4096||o.outHeight/sample>4096||(long)(o.outWidth/sample)*(o.outHeight/sample)>12000000L)sample*=2;
  o.inJustDecodeBounds=false;o.inSampleSize=sample;o.inPreferredConfig=Bitmap.Config.ARGB_8888;
  Bitmap b;try(InputStream in=input(uri)){b=BitmapFactory.decodeStream(in,null,o);}if(b==null)throw new IOException();
  if(b.hasAlpha()){
   int[] row=new int[b.getWidth()];
   for(int line=0;line<b.getHeight();line++){
    b.getPixels(row,0,row.length,0,line,row.length,1);
    for(int pixel:row)if(Color.alpha(pixel)!=255){b.recycle();throw new IOException("Transparent input");}
   }
  }
  int orientation=1;try(InputStream in=input(uri)){orientation=new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION,1);}catch(IOException|RuntimeException ignored){}
  Matrix m=new Matrix();switch(orientation){case 2:m.setScale(-1,1);break;case 3:m.setRotate(180);break;case 4:m.setScale(1,-1);break;case 5:m.setRotate(90);m.postScale(-1,1);break;case 6:m.setRotate(90);break;case 7:m.setRotate(-90);m.postScale(-1,1);break;case 8:m.setRotate(-90);break;default:break;}
  if(!m.isIdentity()){Bitmap rotated=Bitmap.createBitmap(b,0,0,b.getWidth(),b.getHeight(),m,true);if(rotated!=b)b.recycle();b=rotated;}
  return b;
 }
 private int[] cropRect(){return PhotoRules.crop(profile,source.getWidth(),source.getHeight(),zoom.getProgress(),x.getProgress(),y.getProgress());}
 private void updateCrop(){generation++;quality.setText("");if(source==null)return;exportResult=0;savedGalleryImage=null;refreshGalleryActions();int[] r=cropRect();Bitmap next=Bitmap.createBitmap(profile.width,profile.height,Bitmap.Config.ARGB_8888);Canvas c=new Canvas(next);c.drawColor(Color.WHITE);c.drawBitmap(source,new Rect(r[0],r[1],r[0]+r[2],r[1]+r[3]),new Rect(0,0,profile.width,profile.height),new Paint(Paint.FILTER_BITMAP_FLAG));if(backgroundColor!=0&&PhotoRules.backgroundAllowed(profile)){int[] px=new int[profile.width*profile.height];next.getPixels(px,0,profile.width,0,0,profile.width,profile.height);int[] changed=BackgroundEdit.replace(profile,px,profile.width,profile.height,backgroundColor,20);next.setPixels(changed,0,profile.width,0,0,profile.width,profile.height);}if(cropped!=null)cropped.recycle();cropped=next;updateMeasurement();}
 private void chooseProfile(int index){
  if(exportBlocked())return;
  if(profile.ordinal()==index)return;
  guides=false;profile=PhotoRules.Profile.values()[index];backgroundColor=0;confirmed.setChecked(false);updateProfile();if(source!=null)updateCrop();else updateMeasurement();
 }
 private void updateProfile(){
  for(int i=0;i<profileCards.length;i++){
   Button card=profileCards[i];
   boolean selected=i==profile.ordinal();
   ui.profileCard(card,selected);
   card.setSelected(selected);
   android.graphics.drawable.Drawable left=card.getTag()==null?getDrawable(R.drawable.studio_id):new FlagIcon((String)card.getTag());
   card.setCompoundDrawablesRelativeWithIntrinsicBounds(left,null,getDrawable(selected?R.drawable.studio_checked:R.drawable.studio_empty),null);
  }
  selectedProfile.setText(profileCards[profile.ordinal()].getText().toString().replace("\n","  ·  "));
  ruleNote.setText(profile==PhotoRules.Profile.KR?getString(R.string.pk_045):profile==PhotoRules.Profile.US?getString(R.string.pk_046):profile==PhotoRules.Profile.JP?getString(R.string.pk_047):getString(R.string.pk_048));background.setVisibility(profile.official?View.GONE:View.VISIBLE);resetBackground.setVisibility(profile.official?View.GONE:View.VISIBLE);}
 private void chooseBackground(){if(source==null||busy||!PhotoRules.backgroundAllowed(profile))return;new android.app.AlertDialog.Builder(this).setTitle(getString(R.string.pk_049)).setItems(new String[]{getString(R.string.pk_050),getString(R.string.pk_051),getString(R.string.pk_052)},(d,i)->{if(!PhotoRules.backgroundAllowed(profile))return;backgroundColor=new int[]{Color.WHITE,0xffc9e2f4,0xffd9d9d9}[i];confirmed.setChecked(false);updateCrop();message(getString(R.string.pk_053));}).show();}
 private void updateMeasurement(){if(measure==null)return;boolean valid=source!=null&&PhotoRules.resolution(profile,cropRect());boolean range=PhotoRules.headRange(profile,headTop.getProgress(),headBottom.getProgress());
  measure.setText(source==null?getString(R.string.pk_054):String.format(Locale.US,getString(R.string.pk_055),PhotoRules.headMm(profile,headTop.getProgress(),headBottom.getProgress()),valid?getString(R.string.pk_056):getString(R.string.pk_057)));
  measure.setTextColor(source!=null&&valid&&range?ui.accent:ui.muted);
  check.setEnabled(source!=null&&!busy);
  background.setEnabled(source!=null&&!busy);resetBackground.setEnabled(source!=null&&!busy);
  refreshWorkflowActions();refreshBanner();preview.invalidate();
  if(printPreview!=null)printPreview.invalidate();if(outputPreview!=null)outputPreview.invalidate();
 }
 private void inspect(){if(cropped==null||busy)return;int ticket=++generation;busy=true;updateMeasurement();quality.setText(getString(R.string.pk_058));
  Bitmap snapshot=cropped.copy(Bitmap.Config.ARGB_8888,false);String hint=qualityHint(snapshot);
  try{if(detector==null)detector=FaceDetection.getClient(new FaceDetectorOptions.Builder().setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_ACCURATE).setLandmarkMode(FaceDetectorOptions.LANDMARK_MODE_ALL).build());
   detector.process(InputImage.fromBitmap(snapshot,0)).addOnSuccessListener(faces->{if(!closed&&ticket==generation){String face=faces.size()==1?faceHint(faces.get(0)):getString(R.string.pk_059);quality.setText(face+"\n"+hint+"\n"+getString(R.string.pk_060));}}).addOnFailureListener(e->{if(!closed&&ticket==generation){
    boolean unavailable=e instanceof com.google.mlkit.common.MlKitException &&
     ((com.google.mlkit.common.MlKitException)e).getErrorCode()==com.google.mlkit.common.MlKitException.UNAVAILABLE;
    quality.setText(getString(unavailable?R.string.model_unavailable:R.string.pk_061)+"\n"+hint);
   }}).addOnCompleteListener(t->{snapshot.recycle();if(!closed){busy=false;updateMeasurement();}});
  }catch(RuntimeException e){snapshot.recycle();busy=false;quality.setText(getString(R.string.pk_062));updateMeasurement();}
 }
 private String faceHint(Face f){boolean straight=Math.abs(f.getHeadEulerAngleY())<=10&&Math.abs(f.getHeadEulerAngleZ())<=8&&Math.abs(f.getHeadEulerAngleX())<=10;return straight?getString(R.string.pk_063):getString(R.string.pk_064);}
 private String qualityHint(Bitmap b){long sum=0,edge=0,white=0,corners=0,n=0;for(int yy=4;yy<b.getHeight()-4;yy+=8)for(int xx=4;xx<b.getWidth()-4;xx+=8){int p=b.getPixel(xx,yy),r=Color.red(p),g=Color.green(p),bl=Color.blue(p),l=(r*30+g*59+bl*11)/100;int q=b.getPixel(xx+3,yy);int l2=(Color.red(q)*30+Color.green(q)*59+Color.blue(q)*11)/100;sum+=l;edge+=Math.abs(l-l2);n++;if(yy<65&&(xx<55||xx>b.getWidth()-55)){corners++;if(Math.min(r,Math.min(g,bl))>=225&&Math.max(r,Math.max(g,bl))-Math.min(r,Math.min(g,bl))<=18)white++;}}
  return (sum/n<90?getString(R.string.pk_065):getString(R.string.pk_066))+" · "+(edge/n<3?getString(R.string.pk_067):getString(R.string.pk_068))+"\n"+(corners>0&&white*100/corners>=85?getString(R.string.pk_069):getString(R.string.pk_070));
 }
 private boolean exportBlocked(){
  return busy||pendingExport!=null||pendingGalleryType!=0;
 }
 /** The same gate controls the footer, the guide transition and every export action. */
 private int saveIssue(){
  if(source==null||cropped==null)return R.string.pk_011;
  if(!PhotoRules.resolution(profile,cropRect()))return R.string.save_need_resolution;
  if(!PhotoRules.headRange(profile,headTop.getProgress(),headBottom.getProgress()))return R.string.save_need_head;
  if(!confirmed.isChecked())return R.string.save_need_confirm;
  return 0;
 }
 private void refreshSaveControls(){
  if(exportStatus==null||save==null)return;
  int issue=saveIssue();
  int detail=exportBlocked()?R.string.export_in_progress:issue!=0?issue:exportResult;
  boolean visible=detail!=0&&(stage==3||(stage==2&&(guides||issue==R.string.save_need_resolution)));
  exportStatus.setText(detail==0?"":getString(detail));
  exportStatus.setVisibility(visible?View.VISIBLE:View.GONE);
  // Invalid inputs still allow a tap to explain and navigate to the missing step.
  boolean canTap=source!=null&&!exportBlocked();
  save.setEnabled(canTap);
  for(int i=0;i<formats.getChildCount();i++)formats.getChildAt(i).setEnabled(canTap);
 }
 private void routeToSaveIssue(int issue){
  if(issue==R.string.pk_011){showStage(1);return;}
  guides=issue!=R.string.save_need_resolution;
  showStage(2);
  if(issue==R.string.save_need_confirm)confirmed.post(()->{
   if(stage==2&&guides)confirmed.requestRectangleOnScreen(new android.graphics.Rect(0,0,confirmed.getWidth(),confirmed.getHeight()),false);
  });
  refreshSaveControls();
 }
 private void continueToSave(){
  if(exportBlocked())return;
  int issue=saveIssue();
  if(issue!=0){routeToSaveIssue(issue);return;}
  message("");showStage(3);
 }
 private void showExportResult(int result){
  exportResult=result;refreshSaveControls();
  Toast.makeText(this,result,Toast.LENGTH_SHORT).show();
 }

 private void export(int type){
  if(exportBlocked())return;
  int issue=saveIssue();
  if(issue!=0){routeToSaveIssue(issue);return;}
  exportResult=0;
  if(type!=SAVE_PDF&&Build.VERSION.SDK_INT<Build.VERSION_CODES.Q&&
    checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE)!=PackageManager.PERMISSION_GRANTED){
   pendingGalleryType=type;
   updateMeasurement();
   requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE},GALLERY_PERMISSION);
   return;
  }

  Bitmap image;
  try{image=cropped.copy(Bitmap.Config.ARGB_8888,false);}
  catch(RuntimeException|OutOfMemoryError error){image=null;}
  if(image==null){
   showExportResult(type==SAVE_PDF?R.string.pk_071:R.string.gallery_save_failed);
   return;
  }
  Bitmap snapshot=image;
  PhotoRules.Profile exportProfile=profile;
  int paperSize=paper.getSelectedItemPosition();
  if(type!=SAVE_PDF){savedGalleryImage=null;refreshGalleryActions();}
  busy=true;
  updateMeasurement();
  worker.execute(()->{
   try{
    if(type==SAVE_PDF){
     byte[] bytes=makePdf(snapshot,exportProfile,paperSize);
     runOnUiThread(()->choosePdfDestination(bytes,exportProfile));
    }else{
     byte[] bytes=type==SAVE_SHEET?makeSheet(snapshot,exportProfile,paperSize):makeJpg(snapshot,exportProfile);
     if(bytes==null)throw new IOException();
     Uri uri=GalleryExport.save(getApplicationContext(),bytes,type==SAVE_SHEET);
     finishExport(R.string.gallery_saved,uri);
    }
   }catch(IOException|RuntimeException|OutOfMemoryError error){
    finishExport(type==SAVE_PDF?R.string.pk_071:R.string.gallery_save_failed,null);
   }finally{snapshot.recycle();}
  });
 }

 private void choosePdfDestination(byte[] bytes,PhotoRules.Profile exportProfile){
  if(closed)return;
  busy=false;
  pendingExport=bytes;
  updateMeasurement();
  try{
   Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/pdf");
   intent.addCategory(Intent.CATEGORY_OPENABLE);
   intent.putExtra(Intent.EXTRA_TITLE,exportProfile.id+"-print.pdf");
   startActivityForResult(intent,SAVE_PDF);
  }catch(RuntimeException error){
   pendingExport=null;
   updateMeasurement();
   showExportResult(R.string.pk_071);
  }
 }

 private void finishExport(int result,Uri uri){
  runOnUiThread(()->{
   if(closed)return;
   busy=false;
   if(uri!=null)savedGalleryImage=uri;
   refreshGalleryActions();
   updateMeasurement();
   showExportResult(result);
  });
 }

 private void refreshGalleryActions(){
  int visibility=savedGalleryImage==null?View.GONE:View.VISIBLE;
  openGallery.setVisibility(visibility);
  shareGallery.setVisibility(visibility);
 }

 private void openSavedImage(boolean share){
  Uri uri=savedGalleryImage;
  if(uri==null)return;
  Intent intent=share?new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM,uri)
    :new Intent(Intent.ACTION_VIEW).setDataAndType(uri,"image/jpeg");
  intent.setClipData(ClipData.newRawUri("PassportKit JPEG",uri));
  intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
  try{startActivity(share?Intent.createChooser(intent,getText(R.string.gallery_share)):intent);}
  catch(RuntimeException error){exportStatus.setText(R.string.gallery_unavailable);}
 }
 private static byte[] makeJpg(Bitmap image,PhotoRules.Profile profile){for(int q=100;q>=60;q-=5){ByteArrayOutputStream out=new ByteArrayOutputStream();if(image.compress(Bitmap.CompressFormat.JPEG,q,out)&&out.size()<=profile.maxBytes)return out.toByteArray();}return null;}
 private static byte[] makePdf(Bitmap image,PhotoRules.Profile profile,int pos)throws IOException{
  int w=pos==0?288:pos==1?360:595,h=pos==0?432:pos==1?504:842;int[] count=PhotoRules.layout(profile,w,h);
  float pw=(float)PhotoRules.points(profile.mmW),ph=(float)PhotoRules.points(profile.mmH),gap=(float)PhotoRules.points(3);
  float left=(w-count[0]*pw-(count[0]-1)*gap)/2,top=(h-count[1]*ph-(count[1]-1)*gap)/2;
  PdfDocument doc=new PdfDocument();try{PdfDocument.Page page=doc.startPage(new PdfDocument.PageInfo.Builder(w,h,1).create());Canvas c=page.getCanvas();c.drawColor(Color.WHITE);Paint p=new Paint(Paint.FILTER_BITMAP_FLAG);
   for(int row=0;row<count[1];row++)for(int col=0;col<count[0];col++){float xx=left+col*(pw+gap),yy=top+row*(ph+gap);c.drawBitmap(image,null,new RectF(xx,yy,xx+pw,yy+ph),p);}
   doc.finishPage(page);ByteArrayOutputStream out=new ByteArrayOutputStream();doc.writeTo(out);return out.toByteArray();
  }finally{doc.close();}
 }
 private static byte[] makeSheet(Bitmap image,PhotoRules.Profile profile,int pos)throws IOException{int w=pos==0?1200:pos==1?1500:2480,h=pos==0?1800:pos==1?2100:3508;int pw=PhotoRules.pixels(profile.mmW),ph=PhotoRules.pixels(profile.mmH),gap=PhotoRules.pixels(3),margin=PhotoRules.pixels(4),cols=(w-2*margin+gap)/(pw+gap),rows=(h-2*margin+gap)/(ph+gap);Bitmap bitmap=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);try{Canvas c=new Canvas(bitmap);c.drawColor(Color.WHITE);int left=(w-cols*pw-(cols-1)*gap)/2,top=(h-rows*ph-(rows-1)*gap)/2;Paint p=new Paint(Paint.FILTER_BITMAP_FLAG);for(int y=0;y<rows;y++)for(int x=0;x<cols;x++){int xx=left+x*(pw+gap),yy=top+y*(ph+gap);c.drawBitmap(image,null,new Rect(xx,yy,xx+pw,yy+ph),p);}ByteArrayOutputStream out=new ByteArrayOutputStream();if(!bitmap.compress(Bitmap.CompressFormat.JPEG,95,out))throw new IOException();return out.toByteArray();}finally{bitmap.recycle();}}
 private void clear(){if(exportBlocked())return;generation++;if(source!=null){source.recycle();source=null;}if(cropped!=null){cropped.recycle();cropped=null;}savedGalleryImage=null;exportResult=0;refreshGalleryActions();confirmed.setChecked(false);quality.setText("");message(getString(R.string.pk_072));updateMeasurement();showStage(0);}
 @Override protected void onDestroy(){releaseSplashGate();if(modernBack!=null)modernBack.setEnabled(false);if(banner!=null)banner.destroy();closed=true;generation++;worker.shutdown();if(detector!=null)detector.close();if(source!=null)source.recycle();if(cropped!=null)cropped.recycle();pendingExport=null;if(isFinishing())removeCapture();super.onDestroy();}
 private final class FlagIcon extends android.graphics.drawable.Drawable {
  private final String flag;
  private final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
  FlagIcon(String flag){this.flag=flag;paint.setTextSize(dp(25));paint.setTextAlign(Paint.Align.CENTER);}
  @Override public int getIntrinsicWidth(){return dp(36);}
  @Override public int getIntrinsicHeight(){return dp(32);}
  @Override public void draw(Canvas canvas){
   Rect bounds=getBounds();
   canvas.drawText(flag,bounds.exactCenterX(),bounds.exactCenterY()-(paint.ascent()+paint.descent())/2,paint);
  }
  @Override public void setAlpha(int alpha){paint.setAlpha(alpha);}
  @Override public void setColorFilter(ColorFilter colorFilter){paint.setColorFilter(colorFilter);}
  @Override public int getOpacity(){return PixelFormat.TRANSLUCENT;}
 }

 private final class PrintPreview extends View{
  private final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
  PrintPreview(){super(MainActivity.this);}
  @Override protected void onDraw(Canvas c){if(paper==null||cropped==null||cropped.isRecycled())return;int pos=paper.getSelectedItemPosition(),w=pos==0?288:pos==1?360:595,h=pos==0?432:pos==1?504:842;float scale=Math.min((getWidth()-dp(24))/(float)w,(getHeight()-dp(24))/(float)h);if(scale<=0)return;float l=(getWidth()-w*scale)/2,t=(getHeight()-h*scale)/2;c.save();c.translate(l,t);c.scale(scale,scale);p.setColor(Color.WHITE);c.drawRect(0,0,w,h,p);int[] count=PhotoRules.layout(profile,w,h);float pw=(float)PhotoRules.points(profile.mmW),ph=(float)PhotoRules.points(profile.mmH),gap=(float)PhotoRules.points(3),left=(w-count[0]*pw-(count[0]-1)*gap)/2,top=(h-count[1]*ph-(count[1]-1)*gap)/2;for(int row=0;row<count[1];row++)for(int col=0;col<count[0];col++){float x=left+col*(pw+gap),y=top+row*(ph+gap);c.drawBitmap(cropped,null,new RectF(x,y,x+pw,y+ph),p);}c.restore();}
 }
 private final class OutputPreview extends View{
  private final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
  OutputPreview(){super(MainActivity.this);}
  @Override protected void onDraw(Canvas canvas){
   if(cropped==null||cropped.isRecycled())return;
   float h=Math.min(getHeight()-dp(24),(getWidth()-dp(24))*(float)profile.height/profile.width);
   if(h<=0)return;
   float w=h*profile.width/profile.height,l=(getWidth()-w)/2,t=(getHeight()-h)/2;
   canvas.drawBitmap(cropped,null,new RectF(l,t,l+w,t+h),p);
  }
 }
 private final class Preview extends View{
  private final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
  private float lastX,lastY,positionX,positionY,scaleZoom;
  private int guideLine;
  private boolean moved,multiTouch;
  private final ScaleGestureDetector scale;
  Preview(){
   super(MainActivity.this);
   setClickable(true);
   scale=new ScaleGestureDetector(MainActivity.this,new ScaleGestureDetector.SimpleOnScaleGestureListener(){
    @Override public boolean onScaleBegin(ScaleGestureDetector gesture){
     scaleZoom=1f+zoom.getProgress()/50f;
     multiTouch=true;
     return stage==2&&!guides&&source!=null&&!exportBlocked();
    }
    @Override public boolean onScale(ScaleGestureDetector gesture){
     scaleZoom=Math.max(1f,Math.min(3f,scaleZoom*gesture.getScaleFactor()));
     applyCrop(Math.round((scaleZoom-1f)*50f),x.getProgress(),y.getProgress());
     return true;
    }
   });
   scale.setQuickScaleEnabled(false);
  }
  private RectF photoFrame(){
   float ratio=(float)profile.width/profile.height,h=Math.min(getHeight()-dp(16),(getWidth()-dp(16))/ratio),w=h*ratio;
   float l=(getWidth()-w)/2,t=(getHeight()-h)/2;
   return new RectF(l,t,l+w,t+h);
  }
  private void applyCrop(int zz,int xx,int yy){
   if(zoom.getProgress()==zz&&x.getProgress()==xx&&y.getProgress()==yy)return;
   zoom.setProgress(zz);x.setProgress(xx);y.setProgress(yy);
   confirmed.setChecked(false);updateCrop();
  }
  private void moveGuide(float touchY,RectF frame){
   int value=PhotoRules.clamp(Math.round((touchY-frame.top)*100f/frame.height()),0,100);
   SeekBar selected=guideLine==1?headTop:headBottom;
   value=guideLine==1?Math.min(value,Math.max(0,headBottom.getProgress()-1)):Math.max(value,Math.min(100,headTop.getProgress()+1));
   if(value!=selected.getProgress()){selected.setProgress(value);confirmed.setChecked(false);updateMeasurement();}
  }
  @Override public boolean performClick(){super.performClick();return true;}
  @Override public boolean onTouchEvent(MotionEvent event){
   if(source==null||exportBlocked()||stage!=2)return super.onTouchEvent(event);
   RectF frame=photoFrame();
   if(frame.width()<=0||frame.height()<=0)return false;
   int action=event.getActionMasked();
   if(action==MotionEvent.ACTION_DOWN){
    if(!frame.contains(event.getX(),event.getY()))return false;
    getParent().requestDisallowInterceptTouchEvent(true);
    lastX=event.getX();lastY=event.getY();positionX=x.getProgress();positionY=y.getProgress();moved=false;multiTouch=false;
    float a=frame.top+frame.height()*headTop.getProgress()/100f,b=frame.top+frame.height()*headBottom.getProgress()/100f;
    guideLine=Math.abs(lastY-a)<=Math.abs(lastY-b)?1:2;
   }
   if(!guides)scale.onTouchEvent(event);
   if(action==MotionEvent.ACTION_POINTER_DOWN)multiTouch=true;
   if(action==MotionEvent.ACTION_MOVE){
    float nowX=event.getX(),nowY=event.getY();
    if(guides&&!multiTouch&&event.getPointerCount()==1){moveGuide(nowY,frame);moved=true;}
    else if(!guides&&!multiTouch&&!scale.isInProgress()&&event.getPointerCount()==1){
     int[] crop=cropRect();int maxX=source.getWidth()-crop[2],maxY=source.getHeight()-crop[3];
     if(maxX>0)positionX=Math.max(0,Math.min(100,positionX-(nowX-lastX)*crop[2]*100f/(frame.width()*maxX)));
     if(maxY>0)positionY=Math.max(0,Math.min(100,positionY-(nowY-lastY)*crop[3]*100f/(frame.height()*maxY)));
     applyCrop(zoom.getProgress(),Math.round(positionX),Math.round(positionY));moved=true;
    }
    lastX=nowX;lastY=nowY;
   }
   if(action==MotionEvent.ACTION_UP||action==MotionEvent.ACTION_CANCEL){
    getParent().requestDisallowInterceptTouchEvent(false);
    if(action==MotionEvent.ACTION_UP&&!moved&&!multiTouch)performClick();
   }
   return true;
  }
  @Override protected void onDraw(Canvas canvas){
   super.onDraw(canvas);
   RectF r=photoFrame();
   if(r.width()<=0||r.height()<=0)return;
   p.setColor(Color.WHITE);canvas.drawRect(r,p);
   if(cropped!=null&&!cropped.isRecycled())canvas.drawBitmap(cropped,null,r,p);
   p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(dp(2));p.setColor(ui.accent);
   float edge=dp(17);
   for(float xx:new float[]{r.left,r.right})for(float yy:new float[]{r.top,r.bottom}){
    canvas.drawLine(xx,yy,xx+(xx==r.left?edge:-edge),yy,p);
    canvas.drawLine(xx,yy,xx,yy+(yy==r.top?edge:-edge),p);
   }
   if(guides&&headTop!=null){
    p.setPathEffect(new DashPathEffect(new float[]{dp(7),dp(4)},0));
    float a=r.top+r.height()*headTop.getProgress()/100f,b=r.top+r.height()*headBottom.getProgress()/100f;
    canvas.drawLine(r.left,a,r.right,a,p);canvas.drawLine(r.left,b,r.right,b,p);p.setPathEffect(null);
    p.setStyle(Paint.Style.FILL);canvas.drawCircle(r.left+dp(6),a,dp(5),p);canvas.drawCircle(r.right-dp(6),b,dp(5),p);
   }else{
    p.setColor(0x80205ff5);p.setStrokeWidth(dp(1));canvas.drawLine(r.centerX(),r.top,r.centerX(),r.bottom,p);canvas.drawLine(r.left,r.centerY(),r.right,r.centerY(),p);
   }
   p.setStyle(Paint.Style.FILL);
  }
 }
}
