import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const manifest=readFileSync('app/src/main/AndroidManifest.xml','utf8');
assert.ok(!manifest.includes('android.permission.INTERNET'));
assert.ok(manifest.includes('android:allowBackup="false"'));
console.log('FishingKit offline manifest checks passed');

const catalog = readFileSync('app/src/main/java/com/factory/fishingkit/FishCatalog.kt','utf8');
const fish = [...catalog.matchAll(/Fish\("([^"]+)",\s*"([^"]+)",\s*"([^"]+)",\s*"([^"]+)"\)/g)];
assert.ok(fish.length >= 16, 'Starter catalog must not shrink');
assert.equal(new Set(fish.map(x=>x[2])).size, fish.length, 'Duplicate scientific names');
assert.ok(fish.every(x=>['바다','민물'].includes(x[3])), 'Invalid habitat');
assert.ok(fish.every(x=>/^[A-Z][a-z]+ [a-z]+$/.test(x[2])), 'Invalid binomial format');
assert.ok(fish.some(x=>x[3]==='바다') && fish.some(x=>x[3]==='민물'));
console.log('FishingKit catalog structure checks passed: '+fish.length+' entries');
