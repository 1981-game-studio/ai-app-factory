import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { initialState } from './app/src/main/assets/game/core.mjs';
import { levels } from './app/src/main/assets/game/levels.mjs';
import { localeFor } from './app/src/main/assets/game/locale.mjs';

const read = path => readFileSync(path, 'utf8');
const main = 'app/src/main/';
const app = JSON.parse(read('../registry.json')).apps.find(a => a.appId === 'one-tile');
assert.equal(app.applicationId, 'com.factory.onetile');
assert.deepEqual(app.monetization, { ads: false, analytics: false, testBannerPrepared: false });
assert.equal(app.releaseConfiguration.enabled, false);
assert.deepEqual(app.privacy.dataCollected, []);
assert.deepEqual(initialState(), { tick: 0, movesLeft: 1 });
assert.notEqual(initialState(), initialState());
assert.deepEqual(levels.map(l => l.levelId), Array.from({ length: 10 }, (_, i) => 'C' + String(i + 1).padStart(2, '0')));
for (const level of levels) {
  const { solution, ...fixture } = JSON.parse(read(`tests/fixtures/${level.levelId}.json`));
  assert.deepEqual(level, fixture, "Run node tools/bundle-preview.mjs");
}

for (const [tag, expected] of JSON.parse(read('tests/fixtures/locales.json'))) {
  const { lang, title, status } = localeFor(tag);
  assert.equal(lang, expected);
  assert.ok(app.supportedLanguages.includes(lang));
  assert.ok(title.trim() && status.trim());
}
const manifest = read(main + 'AndroidManifest.xml');
assert.doesNotMatch(manifest, /uses-permission/);
assert.match(manifest, /usesCleartextTraffic="false"/);
const activity = read(main + 'java/com/factory/onetile/MainActivity.java');
for (const setting of ['setAllowFileAccess(false)', 'setAllowContentAccess(false)', 'setBlockNetworkLoads(true)']) {
  assert.ok(activity.includes(setting), setting);
}
assert.match(activity, /getOnBackInvokedDispatcher\(\).registerOnBackInvokedCallback/);
assert.match(activity, /SDK_INT < 33 .*KeyEvent.KEYCODE_BACK/);
assert.doesNotMatch(activity, /void onBackPressed/);
assert.doesNotMatch(activity, /addJavascriptInterface|setWebContentsDebuggingEnabled\(true\)/);
const html = read(main + 'assets/index.html');
assert.match(html, /Content-Security-Policy/);
assert.match(html, /<canvas/);
assert.match(html, /game\/reboot-ui\.mjs/);
assert.ok(read(main + 'assets/styles.css').length);
for (const file of readdirSync(main + 'assets/game')) {
  assert.match(file, /^[a-z-]+\.mjs$/);
  const source = read(main + 'assets/game/' + file);
  for (const [, dependency] of source.matchAll(/from ['"]\.\/([^'"]+)['"]/g)) {
    assert.ok(read(main + 'assets/game/' + dependency).length);
  }
}
console.log('One Tile: initial state, locales, bundle and offline configuration passed');

await import('./tests/solver.mjs');
await import('./tests/core.mjs');
await import('./tests/session.mjs');

await import('./tests/reboot.mjs');
await import('./tests/reboot-levels.mjs');
