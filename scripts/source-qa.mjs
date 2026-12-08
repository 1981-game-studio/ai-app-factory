import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { readRegistry, appDirectory } from './registry.mjs';

// Explicit scope: do not execute arbitrary app test scripts or Android build tasks.
const targets = new Map([
  ['splitkit', 'Settlement'],
  ['shiftkit', 'ShiftMath'],
  ['teleprompterkit', 'PromptMath'],
  ['quotekit', 'QuoteMath'],
  ['tournamentkit', 'Bracket']
]);
const args = process.argv.slice(2);
const staticOnly = args.includes('--static-only');
const selected = args.filter(x => x !== '--static-only');
if (selected.length > 1 || (selected.length && !targets.has(selected[0]))) {
  throw new Error('Usage: node scripts/source-qa.mjs [APP_ID] [--static-only]');
}
const ids = selected.length ? selected : [...targets.keys()];
const registry = readRegistry();
function requireCheck(ok, message) { if (!ok) throw new Error(message); }
function stringKeys(xml) {
  const keys = [...xml.matchAll(/<string\s+name="([a-zA-Z0-9_]+)"/g)].map(m => m[1]);
  requireCheck(keys.length > 0 && new Set(keys).size === keys.length, 'missing or duplicate string resource keys');
  return keys.sort();
}
function run(cmd, args) {
  const result = spawnSync(cmd, args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  requireCheck(result.status === 0, cmd + ' failed (' + result.status + ')');
}
let failures = 0;
for (const id of ids) {
  let temporary;
  try {
    const app = registry.apps.find(a => a.appId === id);
    requireCheck(app?.platform === 'android', 'app missing or not Android');
    requireCheck(app.releaseConfiguration.enabled === false, 'release configuration must remain disabled');
    requireCheck(app.monetization.ads === false && app.monetization.analytics === false, 'unexpected monetization');
    requireCheck(app.privacy.dataCollected.length === 0, 'unexpected data collection declaration');
    const root = appDirectory(app);
    const read = relative => readFileSync(join(root, relative), 'utf8');
    const main = 'app/src/main/';
    const manifest = read(main + 'AndroidManifest.xml');
    requireCheck(!/<uses-permission(?:-sdk-\d+)?\b/.test(manifest), 'manifest declares a permission');
    requireCheck(/android:allowBackup="false"/.test(manifest), 'backup not disabled');
    const javaPath = main + 'java/' + app.applicationId.replaceAll('.', '/') + '/';
    const code = read(javaPath + 'MainActivity.java');
    const expected = stringKeys(read(main + 'res/values/strings.xml'));
    const locales = new Set(app.supportedLanguages);
    requireCheck(['en','ko','ja'].every(l => locales.has(l)), 'missing required locale declaration');
    for (const lang of ['ko','ja']) {
      const actual = stringKeys(read(main + 'res/values-' + lang + '/strings.xml'));
      requireCheck(JSON.stringify(actual) === JSON.stringify(expected), 'string resource key mismatch: ' + lang);
    }
    for (const match of code.matchAll(/(?<![\w.])R\.string\.([a-zA-Z0-9_]+)/g)) {
      requireCheck(expected.includes(match[1]), 'unknown string reference: ' + match[1]);
    }
    console.log(id + ': static source checks PASS');
    if (!staticOnly) {
      const core = targets.get(id);
      temporary = mkdtempSync(join(tmpdir(), 'factory-source-qa-'));
      run('javac', ['-encoding','UTF-8','-d',temporary,join(root,javaPath+core+'.java'),join(root,'test',core+'Test.java')]);
      run('java', ['-cp',temporary,core+'Test']);
      console.log(id + ': pure JVM tests PASS');
    } else console.log(id + ': pure JVM tests SKIPPED (--static-only)');
  } catch (error) {
    failures++;
    console.error(id + ': FAIL: ' + error.message);
  } finally {
    if (temporary) rmSync(temporary, {recursive:true,force:true});
  }
}
console.log('Source QA: ' + (ids.length - failures) + '/' + ids.length + ' passed; Android compile, APK/AAB and runtime QA not performed.');
process.exitCode = failures ? 1 : 0;
