import assert from 'node:assert/strict';import {readFileSync,mkdtempSync,rmSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {tmpdir} from 'node:os';import {join} from 'node:path';
const manifest=readFileSync('app/src/main/AndroidManifest.xml','utf8'),source=readFileSync('app/src/main/java/factory/kit/MainActivity.java','utf8'),build=readFileSync('app/build.gradle','utf8');assert.ok(!manifest.includes('android.permission.INTERNET'));assert.ok(!manifest.includes('READ_MEDIA_IMAGES'));assert.ok(manifest.includes('android:allowBackup="false"'));assert.ok(build.includes("applicationId 'com.factory.pdfkit'"));assert.ok(source.includes("PdfRenderer"));assert.ok(source.includes('String t(String en,String ko,String ja)'));console.log('PDFKit: manifest, package and feature wiring checked');

assert.match(source, /new KitUi\(/);
assert.match(source, /SystemInsets.apply\(this,scroll\)/);
assert.match(source, /FLAG_SECURE/);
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
assert.match(source, /extends BannerActivity/);
assert.equal(source.match(/setContentView\(/g)?.length, 1);
assert.ok(!source.includes('ca-app-pub-'));
