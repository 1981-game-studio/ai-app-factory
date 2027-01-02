import assert from 'node:assert/strict';import {readFileSync,mkdtempSync,rmSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {tmpdir} from 'node:os';import {join} from 'node:path';
const manifest=readFileSync('app/src/main/AndroidManifest.xml','utf8'),source=readFileSync('app/src/main/java/factory/kit/MainActivity.java','utf8'),build=readFileSync('app/build.gradle','utf8');assert.ok(!manifest.includes('android.permission.INTERNET'));assert.ok(!manifest.includes('READ_MEDIA_IMAGES'));assert.ok(manifest.includes('android:allowBackup="false"'));assert.ok(build.includes("applicationId 'com.factory.scankit'"));assert.ok(source.includes("ACTION_IMAGE_CAPTURE"));assert.ok(source.includes('String t(String en,String ko,String ja)'));console.log('ScanKit: manifest, package and feature wiring checked');

assert.match(source, /new KitUi\(/);
assert.ok(source.includes("ScanInsets.enable(getWindow())"));
assert.doesNotMatch(source, /FLAG_SECURE/);
assert.match(source, /ACCESSIBILITY_LIVE_REGION_POLITE/);
assert.match(source, /closed\|\|ticket!=previewGeneration/);
assert.match(source, /DocumentsContract.deleteDocument/);
assert.match(manifest, /@style\/FactoryTheme/);
assert.match(source, /pageIndex\+1<selected.size\(\)/);
assert.match(source, /preview.setColorFilter/);
assert.match(source, /clearCaptured\(\);selected.clear\(\)/);
assert.match(manifest, /android:authorities="\$\{applicationId\}.capture" android:exported="false"/);
assert.ok(source.includes('setRecentsScreenshotEnabled(false)'));

const strip = readFileSync('app/src/main/java/factory/kit/ScanStrip.java', 'utf8');
assert.match(source, /this::savePdf/);
assert.match(source, /private void savePdf\(\)\{[^]*?export\("application\/pdf","ScanKit.pdf"/);
assert.match(source, /selected.addAll\(added\)/);
assert.match(source, /selected.size\(\)\+added.size\(\)>LIMIT/);
assert.match(source, /Collections.swap\(selected/);
assert.match(source, /boolean gray=grayscale/);
assert.match(strip, /ImageDecoder.decodeBitmap/);
assert.match(source, /setRecentsScreenshotEnabled\(false\)/);

assert.equal(source.match(/this::pickPhotos/g)?.length, 2);
assert.match(source, /MediaStore.ACTION_PICK_IMAGES/);
assert.match(source, /remaining>1\)\{\s*picker.putExtra\(MediaStore.EXTRA_PICK_IMAGES_MAX/);
assert.match(source, /Math.min\(remaining,MediaStore.getPickImagesMaxLimit\(\)\)/);
assert.match(source, /Intent.EXTRA_ALLOW_MULTIPLE,remaining>1/);
assert.match(source, /clip.getItemAt\(i\).getUri\(\)/);
assert.doesNotMatch(manifest, /READ_EXTERNAL_STORAGE|MANAGE_EXTERNAL_STORAGE/);

const adSource = path => readFileSync('app/src/'+path,'utf8');
const releaseHost = adSource('release/java/factory/kit/ScanBannerActivity.java');
const releaseManifest = adSource('release/AndroidManifest.xml');
assert.ok(releaseHost.includes('ca-app-pub-5463928766941402/1977984850'));
assert.ok(releaseManifest.includes('ca-app-pub-5463928766941402~6528292311'));
assert.match(releaseManifest,/com.google.android.gms.permission.AD_ID/);
assert.match(adSource('ad-enabled/java/factory/ads/BannerActivity.java'),/consent.canRequestAds\(\)/);
assert.doesNotMatch(manifest+source+build+adSource('debug/java/factory/kit/ScanBannerActivity.java'), /ca-app-pub-5463928766941402/);

const app = JSON.parse(readFileSync('../../apps/registry.json','utf8')).apps.find(a=>a.appId==='scankit');
assert.equal(app.privacyPolicyUrl, 'https://1981-game-studio.github.io/scankit-privacy.html');
assert.ok(source.includes(app.privacyPolicyUrl));
assert.ok(source.includes('this::openPrivacyPolicy'));
assert.ok(source.includes('fragment(t("en","ko","ja"))'));
