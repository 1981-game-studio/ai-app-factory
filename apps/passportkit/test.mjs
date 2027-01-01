import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {mkdtempSync,rmSync,readFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';const dir=mkdtempSync(join(tmpdir(),'passportkit-'));try{execFileSync('javac',['-encoding','UTF-8','-d',dir,'app/src/main/java/com/factory/passportkit/PhotoRules.java','app/src/main/java/com/factory/passportkit/BackgroundEdit.java','test/PhotoRulesTest.java','app/src/main/java/com/factory/passportkit/PhotoInput.java','test/PhotoInputTest.java','app/src/main/java/com/factory/passportkit/BannerPolicy.java','test/BannerPolicyTest.java'],{stdio:'inherit'});execFileSync('java',['-cp',dir,'PhotoRulesTest'],{stdio:'inherit'});execFileSync('java',['-cp',dir,'com.factory.passportkit.PhotoInputTest'],{stdio:'inherit'});execFileSync('java',['-ea','-cp',dir,'com.factory.passportkit.BannerPolicyTest'],{stdio:'inherit'});const manifest=readFileSync('app/src/main/AndroidManifest.xml','utf8');assert.ok(manifest.includes('android.permission.INTERNET" tools:node="remove"'));assert.ok(!manifest.includes('READ_MEDIA_IMAGES'));assert.ok(manifest.includes('android:exported="false" android:grantUriPermissions="true"'));assert.ok(readFileSync('app/build.gradle','utf8').includes('com.google.mlkit:face-detection:16.1.7'));}finally{rmSync(dir,{recursive:true,force:true})}
const root='app/src/main/res/';const ids=s=>[...s.matchAll(/<string name="([^"]+)"/g)].map(m=>m[1]).sort();const baseline=ids(readFileSync(root+'values/strings.xml','utf8'));assert.equal(baseline.length,124);for(const l of ['values-ko','values-ja','values-b+zh+Hans','values-b+zh+Hant']){assert.deepEqual(ids(readFileSync(root+l+'/strings.xml','utf8')),baseline);}console.log('Five locale string resource coverage verified');

const launchManifest=readFileSync('app/src/main/AndroidManifest.xml','utf8');assert.match(launchManifest,/android:name="\.MainActivity" android:theme="@style\/PassportLaunchTheme"/);const activity=readFileSync('app/src/main/java/com/factory/passportkit/MainActivity.java','utf8');assert.match(activity,/setTheme\(R.style.FactoryTheme\);\s*super.onCreate\(saved\);/);assert.ok(readFileSync(root+'values-v31/passport_splash.xml','utf8').includes('android:windowSplashScreenAnimatedIcon'));assert.ok(readFileSync(root+'values/passport_splash.xml','utf8').includes('@drawable/passport_splash_background'));console.log('Native startup themes verified (API 26–30 and 31+)');

assert.ok(!readFileSync(root+'values/passport_splash.xml','utf8').includes('android:windowLightNavigationBar'));assert.ok(readFileSync(root+'values-v31/passport_splash.xml','utf8').includes('android:windowLightNavigationBar'));

assert.match(activity,/SPLASH_MIN_MS=1500L/);assert.match(activity,/!firstActivityCreated&&saved==null/);assert.match(activity,/holdSplashUntil\(scroll,startedAt\+SPLASH_MIN_MS\)/);assert.match(activity,/uptimeMillis\(\)<deadline\)return false/);assert.match(activity,/splashHandler\.postAtTime\(releaseSplash,deadline\)/);assert.match(activity,/onPause\(\)\{releaseSplashGate\(\);[^\n]*super\.onPause\(\);\}/);assert.match(activity,/onDestroy\(\)\{releaseSplashGate\(\);/);assert.doesNotMatch(activity,/Thread\.sleep\(/);console.log('Cold-start splash timing and lifecycle wiring verified');

assert.match(activity,/showStage\(1\)/);assert.match(activity,/class PrintPreview extends View/);assert.match(activity,/if\(next>=2&&source==null\)next=1/);for(const screen of [activity,readFileSync('app/src/main/java/com/factory/passportkit/GuideActivity.java','utf8')]){
 assert.doesNotMatch(screen,/FLAG_SECURE/);
 assert.ok(screen.includes('if(android.os.Build.VERSION.SDK_INT>=33)setRecentsScreenshotEnabled(false);'));
}console.log('Stage wiring, preview and privacy controls verified');

const gallery = readFileSync('app/src/main/java/com/factory/passportkit/GalleryExport.java', 'utf8');
assert.deepEqual([...launchManifest.matchAll(/<uses-permission android:name="android\.permission\.WRITE_EXTERNAL_STORAGE"([^>]*)>/g)].map(match => match[1]), [' android:maxSdkVersion="28"/']);
assert.match(readFileSync(root + 'xml/gallery_paths.xml', 'utf8'), /<external-path name="passportkit-pictures" path="Pictures\/PassportKit\/"\s*\/>/);
assert.match(gallery, /IS_PENDING, 1/);
assert.match(gallery, /IS_PENDING, 0/);
assert.match(gallery, /resolver\.delete\(uri, null, null\)/);
assert.match(activity, /DocumentsContract\.deleteDocument\(getContentResolver\(\),destination\)/);
assert.match(activity, /new Intent\(Intent\.ACTION_CREATE_DOCUMENT\)\.setType\("application\/pdf"\)/);
assert.match(activity, /Intent\.FLAG_GRANT_READ_URI_PERMISSION/);
console.log('Gallery export permissions, scoped sharing and PDF picker wiring verified');

assert.match(activity,/root\.addView\(scroll,new LinearLayout\.LayoutParams\(-1,0,1\)\)/);
assert.match(activity,/root\.addView\(footer,new LinearLayout\.LayoutParams\(-1,-2\)\)/);
for(const [i,panel] of ['sourcePanel','registration','editPanel','exportPanel'].entries()){
 assert.ok(activity.includes(panel+'.setVisibility(stage=='+i+'?View.VISIBLE:View.GONE)'));
}
assert.ok(activity.includes('guides=false;showStage(2)'));
assert.ok(activity.includes('if(stage==2)continueToSave()'));
assert.ok(activity.includes('showStage(stage-1)'));
assert.ok(activity.includes('switchTool(true)')&&activity.includes('switchTool(false)'));
assert.ok(activity.includes('if(profile.ordinal()==index)return;'));
assert.ok(activity.includes('ValueAnimator.areAnimatorsEnabled()'));
assert.doesNotMatch(activity,/pk_030|pk_031|capture_allow/);
assert.match(activity,/cropTools\.setVisibility\(guides\?View\.GONE:View\.VISIBLE\)/);
console.log('Fixed workflow controls and crop/guide workspaces verified');

assert.match(activity, /private void guided\(\)\{[\s\S]*?requestPermissions\(new String\[\]\{Manifest.permission.CAMERA\},GUIDED_CAMERA_PERMISSION\)/);
assert.match(activity, /private void camera\(\)\{[\s\S]*?requestPermissions\(new String\[\]\{Manifest.permission.CAMERA\},EXTERNAL_CAMERA_PERMISSION\)/);
assert.match(activity, /if\(!granted\)message\(getString\(R.string.pk_035\)\);\s*else if\(request==GUIDED_CAMERA_PERMISSION\)guided\(\);\s*else camera\(\);/);
console.log('First-run camera permission preserves the selected capture mode');

assert.ok(baseline.includes('privacy_policy'));assert.match(activity,/menu\.getMenu\(\)\.add\(0,5,3,R\.string\.privacy_policy\)/);assert.match(activity,/case 5: showPrivacyPolicy\(\)/);assert.match(activity,/https:\/\/sdchoi1981\.github\.io\/passportkit\/privacy\.html/);assert.match(activity,/new Intent\(Intent\.ACTION_VIEW,Uri\.parse\(policyUrl\)\)/);assert.match(activity,/ActivityNotFoundException \| SecurityException/);console.log('Privacy policy menu source checks');

assert.match(activity,/new Button\[4\]/);
assert.match(activity,/MediaStore\.ACTION_PICK_IMAGES/);
assert.match(activity,/Intent\.ACTION_OPEN_DOCUMENT\)\.setType\("image\/\*"\)/);
assert.match(activity,/PhotoInput\.supportedMime\(o\.outMimeType\)/);
assert.match(activity,/ScaleGestureDetector/);
assert.match(activity,/moveGuide\(nowY,frame\)/);
assert.match(activity,/Color\.alpha\(pixel\)!=255/);
assert.match(activity,/class OutputPreview extends View/);
console.log('Studio navigation, platform photo picker fallback, gestures and safe photo input source checks');

assert.match(activity,/private int saveIssue\(\)/);
assert.match(activity,/PhotoRules\.resolution\(profile,cropRect\(\)\).*R\.string\.save_need_resolution/);
assert.match(activity,/PhotoRules\.headRange\(profile,headTop\.getProgress\(\),headBottom\.getProgress\(\)\).*R\.string\.save_need_head/);
assert.match(activity,/if\(!confirmed\.isChecked\(\)\)return R\.string\.save_need_confirm/);
assert.match(activity,/if\(issue!=0\)\{routeToSaveIssue\(issue\);return;\}/);
assert.ok(activity.includes('save.setEnabled(canTap)'));
assert.ok(activity.includes('int[] types={SAVE_JPG,SAVE_SHEET,SAVE_PDF}'));
assert.ok(activity.includes('()->export(outputType)'));
assert.match(activity,/Toast\.makeText\(this,result,Toast\.LENGTH_SHORT\)\.show\(\)/);
console.log('Save gate, actionable validation feedback and export completion feedback checks');

const gradle=readFileSync('app/build.gradle','utf8');
const previewManifest=readFileSync('app/src/monetized/AndroidManifest.xml','utf8');
const adsManifest=readFileSync('app/src/monetizedRelease/AndroidManifest.xml','utf8');
assert.ok(gradle.includes("release.manifest.srcFile 'src/monetizedRelease/AndroidManifest.xml'"));
assert.ok(gradle.includes("implementation 'com.google.android.gms:play-services-mlkit-face-detection:17.1.0'"));
for (const xml of [readFileSync('app/src/main/AndroidManifest.xml','utf8'),previewManifest]) {
 assert.ok(xml.includes('android:name="com.google.android.gms.permission.AD_ID" tools:node="remove"'));
}
assert.ok(adsManifest.includes('android:name="com.google.android.gms.permission.AD_ID" tools:node="replace"'));
assert.ok(adsManifest.includes('android:name="com.google.mlkit.vision.DEPENDENCIES" android:value="face"'));
console.log('Production-only advertising ID and Play face model verified');

const banner=readFileSync('app/src/monetized/java/com/factory/passportkit/PassportBanner.java','utf8');
assert.ok(activity.includes('BannerPolicy.eligible(stage,exportBlocked(),pendingCamera!=null)'));
assert.ok(banner.includes('consent.canRequestAds()'));
assert.ok(banner.includes('if (ad == next) fail("AD_LOAD",error.getCode())'));
assert.ok(banner.includes('main.removeCallbacks(pump)'));
assert.ok(banner.includes('slot.addOnLayoutChangeListener'));
assert.ok(!banner.includes('android.net.Uri')&&!banner.includes('Bitmap'));
assert.ok(activity.includes('R.string.ad_diagnostics'));

// SDK warning remediation: current production Ads SDK and API-36-compatible core.
assert.ok(gradle.includes("implementation 'com.google.android.gms:play-services-ads:25.6.0'"));
assert.ok(gradle.includes("implementation 'androidx.core:core:1.17.0'"));
assert.ok(gradle.includes("kotlin-bom:2.3.21"));
