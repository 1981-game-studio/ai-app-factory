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

assert.match(build,/apply from: rootProject\.file\('\.\.\/\.\.\/packages\/ads\/android\/banner\.gradle'\)/);
assert.match(source,/extends factory\.ads\.BannerActivity/);
assert.match(source,/if\(!getPackageName\(\)\.endsWith\("\.adtest"\)\)SystemInsets\.apply\(this,shell\)/);
assert.match(source,/Test build only: Google Mobile Ads and UMP/);
const registry=JSON.parse(readFileSync('../registry.json','utf8')).apps.find(a=>a.appId==='photokit');
assert.equal(registry.monetization.ads,false);
assert.equal(registry.monetization.testBannerPrepared,true);
assert.equal(registry.releaseConfiguration.enabled,false);
assert.ok(registry.buildConfiguration.sharedPackages.includes('ads'));
console.log('PhotoKit isolated test-ad wiring, profile disclosure and offline release configuration checked');
