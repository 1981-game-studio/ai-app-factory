import assert from 'node:assert/strict';import {readFileSync,mkdtempSync,rmSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {tmpdir} from 'node:os';import {join} from 'node:path';
const manifest=readFileSync('app/src/main/AndroidManifest.xml','utf8'),source=readFileSync('app/src/main/java/factory/kit/MainActivity.java','utf8'),build=readFileSync('app/build.gradle','utf8');assert.ok(!manifest.includes('android.permission.INTERNET'));assert.ok(!manifest.includes('READ_MEDIA_IMAGES'));assert.ok(manifest.includes('android:allowBackup="false"'));assert.ok(build.includes("applicationId 'com.factory.photokit'"));assert.ok(source.includes("jpegLimit"));assert.ok(source.includes('String t(String en,String ko,String ja)'));console.log('PhotoKit: manifest, package and feature wiring checked');

assert.match(source,/image\(u,640\)/);assert.match(source,/ticket!=previewGeneration/);assert.match(source,/completed\.length\(\)/);assert.match(source,/setWorking\(true\)/);assert.match(manifest,/@style\/FactoryTheme/);console.log('Bounded preview, output size and theme wiring verified');

assert.match(source,/selected\.get\(previewIndex\)/);
assert.match(source,/target<0\|\|target>=selected\.size\(\)/);
assert.match(source,/DocumentsContract\.deleteDocument/);
console.log('Batch preview navigation and incomplete document cleanup wiring verified');

assert.match(source, /private void showWorkspace\(boolean output\)/);
assert.match(source, /photoWorkspace\.setVisibility\(output\?View\.GONE:View\.VISIBLE\)/);
assert.match(source, /outputTab\.setEnabled\(!busy&&!selected\.isEmpty\(\)\)/);
assert.match(source, /ValueAnimator\.areAnimatorsEnabled\(\)/);
assert.match(source, /setImageResource\(R\.drawable\.photo_workbench\)/);
assert.match(source, /previewFeedback\.setAccessibilityLiveRegion/);
console.log('Contextual photo and output navigation, empty state artwork and motion controls checked');

// UI safety and release-preparation checks. Actual Android rendering and document provider
// behavior still require emulator/device verification.
assert.match(source,/private void removePreview\(\)/);
assert.match(source,/selected\.remove\(previewIndex\)/);
assert.match(source,/previewIndex=Math\.max\(0,Math\.min\(previewIndex,selected\.size\(\)-1\)\)/);
assert.doesNotMatch(source.slice(source.indexOf('private void removePreview()'),source.indexOf('private void movePreview')),/deleteDocument|getContentResolver/);
assert.match(source,/OpenableColumns\.SIZE/);
assert.match(source,/try\(Cursor cursor=getContentResolver\(\)\.query/);
assert.match(source,/sourceSize>=0/);
assert.match(source,/LinearLayout presets=ui\.card\(outputWorkspace\);\s*LinearLayout custom=ui\.card\(outputWorkspace\);/);
assert.match(source,/screenWidthDp>=390&&getResources\(\)\.getConfiguration\(\)\.fontScale<=1\.2f/);
assert.equal((source.match(/presetTile\(presetRow,custom,t\(/g)||[]).length,6);
assert.match(source,/custom\.post\(\(\)->workspaceScroll\.smoothScrollTo/);
assert.match(source,/getPackageManager\(\)\.getPackageInfo\(getPackageName\(\),0\)/);
console.log('PhotoKit original-size preview, safe queue exclusion, presets and local app information checked');

const releaseManifest=readFileSync('app/src/ad-enabled/AndroidManifest.xml','utf8');
const host=readFileSync('app/src/ad-enabled/java/factory/kit/PhotoKitBannerActivity.java','utf8');
const offline=readFileSync('app/src/offline/java/factory/kit/PhotoKitBannerActivity.java','utf8');
const insets=readFileSync('app/src/main/java/factory/kit/PhotoKitWindowInsets.java','utf8');
const privacy=readFileSync('app/src/main/java/factory/kit/PhotoKitPrivacy.java','utf8');
const policy=readFileSync('store/privacy-policy.md','utf8');
assert.match(build,/apply from: rootProject\.file\('\.\.\/\.\.\/packages\/ads\/android\/banner\.gradle'\)/);
assert.match(source,/extends PhotoKitBannerActivity/);
assert.match(build,/debug\.java\.srcDirs.*src\/offline\/java/);
assert.match(build,/release\.java\.srcDirs.*src\/ad-enabled\/java/);
assert.match(build,/releaseImplementation 'com\.google\.android\.gms:play-services-ads:/);
assert.match(build,/releaseImplementation 'com\.google\.android\.ump:user-messaging-platform:/);
assert.match(build,/src\/main\/java', '\.\.\/\.\.\/\.\.\/packages\/ui\/android\/java', 'src\/ad-enabled\/java'/);
assert.doesNotMatch(offline,/com\.google\.android\.gms|com\.google\.android\.ump/);
assert.match(releaseManifest,/ca-app-pub-5463928766941402~9246348200/);
assert.match(build,/ca-app-pub-5463928766941402\/6951357357/);
assert.doesNotMatch(build,/4925416088/); // Old partner-bidding unit must not ship.
assert.match(releaseManifest,/com\.google\.android\.gms\.permission\.AD_ID" tools:node="remove"/);
assert.match(releaseManifest,/DELAY_APP_MEASUREMENT_INIT" android:value="true"/);
assert.match(host,/BuildConfig\.PHOTOKIT_LIVE_ADS \? BuildConfig\.PHOTOKIT_BANNER_ID : TEST_BANNER/);
assert.match(host,/getPackageName\(\)\.endsWith\("\.adtest"\)/);
assert.match(host,/granted=error==null&&consent\.canRequestAds\(\)/);
assert.match(host,/active&&!keyboard&&!contentBusy&&loaded&&allowed\(\)/);
assert.match(host,/PhotoKitWindowInsets\.attach\(root, visible ->/);
assert.match(insets,/WindowCompat\.enableEdgeToEdge\(window\)/);
assert.match(source,/setContentBusy\(working\)/);
assert.match(privacy,/Test build only: Google Mobile Ads and UMP/);
assert.match(privacy,/case "ko"/);
assert.match(privacy,/case "ja"/);
assert.match(privacy,/Google AdMob/);
assert.match(privacy,/AD|広告ID|광고 ID/);
assert.match(privacy,/sdchoi1981@gmail\.com/);
assert.match(policy,/https:\/\/1981-game-studio\.github\.io\/photokit-privacy\.html/);
const registry=JSON.parse(readFileSync('../registry.json','utf8')).apps.find(a=>a.appId==='photokit');
assert.equal(registry.monetization.ads,true);
assert.equal(registry.monetization.testBannerPrepared,true);
assert.equal(registry.releaseConfiguration.enabled,false);
assert.equal(registry.releaseConfiguration.androidProfile,'photokit-ads');
assert.equal(registry.versionName,'1.2.0');
assert.equal(registry.versionCode,3);
assert.equal(registry.privacyPolicyUrl,'https://1981-game-studio.github.io/photokit-privacy.html');
assert.ok(registry.buildConfiguration.sharedPackages.includes('ads'));
assert.match(build,/release\s*\{\s*minifyEnabled true\s*shrinkResources true/);
assert.match(build,/dependsOn 'lintRelease', 'verifyPhotoKitReleaseOptimization'/);
assert.match(build,/versionCode 3\b/);
assert.match(build,/versionName '1\.2\.0'/);
console.log('PhotoKit release ads, consent, offline debug, isolated sample ads, multilingual policy, R8 and version wiring verified');
