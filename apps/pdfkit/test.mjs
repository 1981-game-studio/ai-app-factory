import assert from 'node:assert/strict';import {readFileSync,mkdtempSync,rmSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {tmpdir} from 'node:os';import {join} from 'node:path';
const manifest=readFileSync('app/src/main/AndroidManifest.xml','utf8'),source=readFileSync('app/src/main/java/factory/kit/MainActivity.java','utf8'),build=readFileSync('app/build.gradle','utf8');assert.ok(!manifest.includes('android.permission.INTERNET'));assert.ok(!manifest.includes('READ_MEDIA_IMAGES'));assert.ok(manifest.includes('android:allowBackup="false"'));assert.ok(build.includes("applicationId 'com.factory.pdfkit'"));assert.ok(source.includes("PdfRenderer"));assert.ok(source.includes('String t(String en,String ko,String ja)'));console.log('PDFKit: manifest, package and feature wiring checked');

assert.match(source, /new KitUi\(/);
assert.ok(source.includes("PdfInsets.enable(getWindow())"));
assert.doesNotMatch(source, /FLAG_SECURE/);
assert.match(source, /ACCESSIBILITY_LIVE_REGION_POLITE/);
assert.match(source, /closed\|\|ticket!=previewGeneration/);
assert.match(source, /DocumentsContract.deleteDocument/);
assert.match(manifest, /@style\/FactoryTheme/);
assert.match(source, /renderer.openPage\(0\)/);
assert.match(source, /a=m==0\?1:parse\(first,1,10000\),z=m==0\?1:parse\(last,a,10000\)/);

const strip = readFileSync('app/src/main/java/factory/kit/PageStrip.java','utf8');
assert.match(source, /new PageStrip\(/);
assert.match(source, /ACTION_DROP/);
assert.match(source, /FLAG_GRANT_READ_URI_PERMISSION/);
assert.match(strip, /ticket == generation/);
assert.match(strip, /Math.min\(offset \+ BATCH, pages\)/);

assert.match(build, /packages\/ads\/android\/banner\.gradle/);
assert.match(source, /extends PdfBannerActivity/);
assert.equal(source.match(/setContentView\(/g)?.length, 1);
assert.ok(!source.includes('ca-app-pub-'));

const release = readFileSync('app/src/release/AndroidManifest.xml','utf8');
const host = variant => readFileSync('app/src/'+variant+'/java/factory/kit/PdfBannerActivity.java','utf8');
assert.ok(release.includes('ca-app-pub-5463928766941402~5561648828'));
assert.ok(host('release').includes('ca-app-pub-5463928766941402/8578072286'));
assert.doesNotMatch(host('debug')+manifest+build, /ca-app-pub-5463928766941402/);
assert.doesNotMatch(manifest+release, /READ_EXTERNAL_STORAGE|WRITE_EXTERNAL_STORAGE|READ_MEDIA_|MANAGE_EXTERNAL_STORAGE|ACCESS_FINE_LOCATION|CAMERA|RECORD_AUDIO/);
assert.match(build, /releaseImplementation 'com.google.android.gms:play-services-ads/);
assert.ok(source.includes('setRecentsScreenshotEnabled(false)'));

const pdfkit = JSON.parse(readFileSync('../../apps/registry.json','utf8')).apps.find(a => a.appId === 'pdfkit');
assert.equal(pdfkit.privacyPolicyUrl, 'https://1981-game-studio.github.io/pdfkit-privacy.html');
assert.ok(source.includes(pdfkit.privacyPolicyUrl));
assert.ok(source.includes('this::openPrivacyPolicy'));
assert.ok(source.includes('fragment(t("en","ko","ja"))'));

const insets=readFileSync('app/src/main/java/factory/kit/PdfInsets.java','utf8');
const adHost=readFileSync('app/src/ad-enabled/java/factory/ads/BannerActivity.java','utf8');
assert.match(insets,/WindowCompat.enableEdgeToEdge/);
assert.match(insets,/WindowInsetsCompat.Type.displayCutout/);
assert.match(adHost,/PdfInsets.attach/);
assert.doesNotMatch(source+adHost+insets,/setDecorFitsSystemWindows|setStatusBarColor|setNavigationBarColor/);
assert.match(build,/androidx.activity:activity:1.12.4/);
assert.match(build,/androidx.fragment:fragment:1.8.9/);
assert.match(readFileSync('gradle.properties','utf8'),/android.r8.optimizedResourceShrinking=true/);
