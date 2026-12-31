import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const manifest=readFileSync('app/src/main/AndroidManifest.xml','utf8');
assert.ok(!manifest.includes('android.permission.INTERNET'));
assert.ok(manifest.includes('android:allowBackup="false"'));
console.log('FishingKit offline manifest checks passed');
