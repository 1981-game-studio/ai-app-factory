import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const generated = new Set(['.git', '.gradle', 'build', 'dist', 'local.properties', 'node_modules']);

test('Factory CLI scaffolds, validates, tests, builds and selects apps', t => {
  const sandbox = mkdtempSync(join(tmpdir(), 'factory-cli-'));
  t.after(() => rmSync(sandbox, { recursive: true, force: true }));

  for (const path of [
    'scripts', 'templates', 'packages', 'apps/registry.json',
    'apps/unitkit/settings.gradle', 'apps/unitkit/app/build.gradle', 'apps/unitkit/app/proguard-rules.pro',
    'apps/unitkit/test-conversions.js', 'apps/unitkit/app/src/main/assets/index.html',
    'apps/unitkit/app/src/ad-enabled'
  ]) {
    cpSync(join(root, path), join(sandbox, path), {
      recursive: true,
      filter: path => !generated.has(basename(path))
    });
  }

  const read = path => readFileSync(join(sandbox, path), 'utf8');
  const write = (path, contents) => writeFileSync(join(sandbox, path), contents);
  // This synthetic scaffold fixture copies UnitKit only. The merge gate separately tests affected real registry entries.
  const fixtureRegistry = JSON.parse(read('apps/registry.json'));
  fixtureRegistry.apps = fixtureRegistry.apps.filter(app => app.appId === 'unitkit');
  assert.equal(fixtureRegistry.apps.length, 1);
  write('apps/registry.json', JSON.stringify(fixtureRegistry, null, 2) + '\n');
  const exists = path => existsSync(join(sandbox, path));
  const run = (command, args, errorPattern) => {
    const result = spawnSync(command, args, { cwd: sandbox, encoding: 'utf8', timeout: 30_000 });
    assert.ifError(result.error);
    if (errorPattern) {
      assert.notEqual(result.status, 0, args.join(' '));
      assert.match(result.stderr, errorPattern);
    } else {
      assert.equal(result.status, 0, result.stderr);
    }
    return result.stdout.trim();
  };
  const cli = (script, args, errorPattern) => run(process.execPath, [`scripts/${script}.mjs`, ...args], errorPattern);
  const create = (id, platform, name, applicationId, errorPattern) => cli('create-app',
    [id, '--platform', platform, '--name', name, '--application-id', applicationId], errorPattern);
  const matrix = (...args) => JSON.parse(cli('validate-apps', ['--matrix', ...args])).include;
  const matrixIds = (...args) => matrix(...args).map(app => app.appId).sort();

  assert.deepEqual(matrixIds('--platform', 'android'), ['unitkit']);
  assert.match(cli('test-app', ['unitkit']), /tests passed/);
  create('smoke-android', 'android', "오늘's & Android", 'dev.factory.androidsmoke');
  create('smoke-web', 'web', '한글 & Web __APP_ID__', 'dev.factory.websmoke');

  const registryPath = 'apps/registry.json';
  const registry = read(registryPath);
  const entries = JSON.parse(registry).apps;
  for (const id of ['smoke-android', 'smoke-web']) {
    const app = entries.find(entry => entry.appId === id);
    assert.deepEqual(app.supportedLanguages, ['ko', 'en', 'ja']);
    assert.deepEqual(app.monetization, { ads: false, analytics: false });
    assert.equal(app.releaseConfiguration.enabled, false);
    assert.deepEqual(app.privacy.dataCollected, []);
    assert.equal(app.privacyPolicyUrl, null);
    assert.equal(app.buildConfiguration.path, `apps/${id}`);
    assert.equal(app.versionName, '1.0.0');
    assert.equal(app.versionCode, 1);
  }
  assert.deepEqual(matrixIds(), ['smoke-android', 'smoke-web', 'unitkit']);
  assert.deepEqual(matrixIds('--platform', 'web'), ['smoke-web']);
  assert.deepEqual(matrixIds('--platform', 'android', '--app', 'smoke-android'), ['smoke-android']);
  cli('validate-apps', ['--matrix', '--platform', 'web', '--app', 'unitkit'], /unknown app/i);
  cli('test-app', ['../registry'], /valid appId/i);

  const smokeGradle = 'apps/smoke-android/app/build.gradle';
  const optimizedGradle = read(smokeGradle);
  for (const flag of ['minifyEnabled', 'shrinkResources']) {
    write(smokeGradle, optimizedGradle.replace(flag + ' true', flag + ' false'));
    cli('validate-apps', ['--matrix'], /release R8 obfuscation/);
    write(smokeGradle, optimizedGradle);
  }
  const unitRules = 'apps/unitkit/app/proguard-rules.pro';
  const originalRules = read(unitRules);
  write(unitRules, originalRules + '\n-dontobfuscate\n');
  cli('validate-apps', ['--matrix'], /must not disable obfuscation/);
  write(unitRules, originalRules);

  const androidStrings = 'apps/smoke-android/app/src/main/res/values/strings.xml';
  assert.match(read(androidStrings), /오늘\\'s &amp; Android/);
  assert.match(read('apps/smoke-web/src/index.html'), /<title>한글 &amp; Web __APP_ID__<\/title>/);
  cli('test-app', ['smoke-android']);
  cli('test-app', ['smoke-web']);

  const existing = 'apps/existing';
  mkdirSync(join(sandbox, existing));
  write(`${existing}/keep.txt`, 'existing file');
  const webSource = read('apps/smoke-web/src/index.html');
  create('../escaped', 'web', 'Invalid', 'dev.factory.invalid', /invalid appId/i);
  create('invalid-package', 'android', 'Invalid', 'invalid-package', /invalid applicationId/i);
  create('smoke-web', 'web', 'Replacement', 'dev.factory.replacement', /duplicate appId/i);
  create('second-web', 'web', 'Duplicate', 'dev.factory.websmoke', /duplicate applicationId/i);
  create('existing', 'web', 'Occupied', 'dev.factory.occupied', /EEXIST/);
  assert.equal(read(registryPath), registry);
  assert.equal(read('apps/smoke-web/src/index.html'), webSource);
  assert.equal(read(`${existing}/keep.txt`), 'existing file');
  assert.equal(exists('escaped'), false);
  assert.equal(exists('apps/invalid-package'), false);
  assert.equal(exists('apps/second-web'), false);
  assert.equal(exists('apps/.registry.lock'), false);

  const invalidRegistry = JSON.parse(registry);
  invalidRegistry.apps.find(app => app.appId === 'smoke-web').buildConfiguration.path = '../escaped';
  write(registryPath, JSON.stringify(invalidRegistry));
  cli('validate-apps', ['--matrix'], /invalid buildConfiguration/i);
  write(registryPath, registry);

  cli('build-app', ['smoke-web']);
  const webOutput = 'apps/smoke-web/dist';
  assert.equal(read(`${webOutput}/index.html`), webSource);
  assert.match(read(`${webOutput}/robots.txt`), /Disallow: \//);
  assert.equal(exists(`${webOutput}/sitemap.xml`), false);
  for (const file of ['core/index.mjs', 'ui/index.mjs', 'ui/styles.css', 'localization/index.mjs']) {
    assert.equal(read(`${webOutput}/packages/${file}`), read(`packages/${file}`));
  }
  write('apps/smoke-web/src/.env', 'SYNTHETIC_TEST=not-a-secret\n');
  cli('build-app', ['smoke-web'], /unexpected file in public build input/i);
  assert.equal(exists(`${webOutput}/.env`), false);
  assert.equal(read(`${webOutput}/index.html`), webSource);
  rmSync(join(sandbox, 'apps/smoke-web/src/.env'));

  const git = (...args) => run('git', args);
  git('init', '--quiet', '--template=');
  git('config', 'user.name', 'Factory smoke test');
  git('config', 'user.email', 'factory-test@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  git('add', 'apps/registry.json', 'apps/smoke-web/src', 'packages');
  git('commit', '--quiet', '-m', 'Scaffold baseline');
  const base = git('rev-parse', 'HEAD');
  assert.deepEqual(matrixIds('--base', base), []);

  appendFileSync(join(sandbox, 'packages/localization/index.mjs'), '\n// Test change\n');
  git('add', 'packages/localization/index.mjs');
  git('commit', '--quiet', '-m', 'Change web localization');
  assert.deepEqual(matrixIds('--base', base), ['smoke-web']);
  assert.deepEqual(matrixIds('--base', base, '--platform', 'android'), []);

  const webOnly = git('rev-parse', 'HEAD');
  appendFileSync(join(sandbox, 'packages/core/index.mjs'), '\n// Test change\n');
  git('add', 'packages/core/index.mjs');
  git('commit', '--quiet', '-m', 'Change shared core');
  assert.deepEqual(matrixIds('--base', webOnly), ['smoke-android', 'smoke-web']);
  assert.deepEqual(matrixIds('--base', webOnly, '--app', 'unitkit'), []);

  // Isolated app and registry-only changes must not fan out to other apps.
  const coreOnly = git('rev-parse', 'HEAD');
  appendFileSync(join(sandbox, 'apps/smoke-web/src/index.html'), '\n<!-- change -->\n');
  git('add', 'apps/smoke-web/src/index.html');
  git('commit', '--quiet', '-m', 'Change only web app');
  assert.deepEqual(matrixIds('--base', coreOnly), ['smoke-web']);
  assert.deepEqual(matrixIds('--base', coreOnly, '--platform', 'android', '--test-ads'), []);
  const beforeRegistry = git('rev-parse', 'HEAD');
  const adRegistry = JSON.parse(read(registryPath));
  for (const entry of adRegistry.apps) delete entry.monetization.testBannerPrepared;
  adRegistry.apps.find(entry => entry.appId === 'smoke-android').monetization.testBannerPrepared = true;
  write(registryPath, JSON.stringify(adRegistry));
  git('add', registryPath);
  git('commit', '--quiet', '-m', 'Prepare test ads for one app');
  assert.deepEqual(matrixIds('--test-ads'), ['smoke-android']);
  assert.deepEqual(matrixIds('--base', beforeRegistry, '--test-ads'), ['smoke-android']);
  assert.deepEqual(matrixIds('--app', 'unitkit', '--test-ads'), []);
  const beforeDocs = git('rev-parse', 'HEAD');
  mkdirSync(join(sandbox, 'apps/smoke-android/docs'), { recursive: true });
  write('apps/smoke-android/docs/GDD.md', '# Documentation\n');
  git('add', 'apps/smoke-android/docs/GDD.md');
  git('commit', '--quiet', '-m', 'Documentation only');
  assert.deepEqual(matrixIds('--base', beforeDocs), []);
  for (const [file, expected] of [
    ['docs/DOCUMENT-STANDARD.md', []],
    ['scripts/validate-docs.mjs', []],
    ['.github/workflows/validate-docs.yml', []],
    ['templates/android/fixture.txt', ['smoke-android', 'unitkit']],
    ['templates/web/fixture.txt', ['smoke-web']],
    ['unknown-build-input.txt', ['smoke-android', 'smoke-web', 'unitkit']]
  ]) {
    const before = git('rev-parse', 'HEAD');
    mkdirSync(join(sandbox, file.split('/').slice(0,-1).join('/')), { recursive: true });
    write(file, '# fixture\n');
    git('add', file);
    git('commit', '--quiet', '-m', 'Selection fixture: ' + file);
    assert.deepEqual(matrixIds('--base', before), expected, file);
  }
  const beforeGate = git('rev-parse', 'HEAD');
  mkdirSync(join(sandbox, '.github/workflows'), { recursive: true });
  write('.github/workflows/factory-merge-gate.yml', '# fixture\n');
  git('add', '.github/workflows/factory-merge-gate.yml');
  git('commit', '--quiet', '-m', 'Change required CI');
  assert.deepEqual(matrixIds('--base', beforeGate), ['smoke-android', 'smoke-web', 'unitkit']);
  assert.deepEqual(matrixIds('--base', '0'.repeat(40)), ['smoke-android', 'smoke-web', 'unitkit']);
});

// Signing fixture uses a disposable key only; no production credentials.
import './sign-aab.test.mjs';

import './android-release-profile.test.mjs';


test('Jump Up optional artifacts are manual only; required gate is unaffected', t => {
  const readWorkflow = name => readFileSync(join(root, '.github/workflows', name + '.yml'), 'utf8');
  const selector = readWorkflow('validate-apps');
  for (const name of ['build-android', 'build-test-ads']) {
    const workflow = readWorkflow(name);
    assert.match(workflow, /manual-artifact-app: jump-up/);
    assert.match(workflow, /workflow_dispatch:/);
    assert.doesNotMatch(workflow, /^  (pull_request|push):/m);
  }
  for (const name of ['factory-merge-gate', 'test-apps', 'build-web']) {
    assert.doesNotMatch(readWorkflow(name), /manual-artifact-app/);
  }
  assert.match(selector, /manual-artifact-app:[\s\S]*?type: string\s+default: ''/);
  const block = selector.match(/if \[\[ "\$EVENT" != workflow_dispatch && -n "\$MANUAL_ARTIFACT_APP" \]\]; then\n[\s\S]*?\n          fi/);
  assert.ok(block, 'optional artifact selection must remain event-scoped');
  assert.match(selector, /has-apps=%s[\s\S]*?\.include \| length > 0/);
  // Exercise the exact shell used by Actions, not a second implementation.
  const hasTool = (command, arg) => spawnSync(command, [arg], { encoding: 'utf8' }).status === 0;
  if (!hasTool('bash', '--version') || !hasTool('jq', '--version')) {
    assert.notEqual(process.env.GITHUB_ACTIONS, 'true', 'CI must exercise the shell filter');
    t.diagnostic('Local bash/jq unavailable; shell execution covered by CI');
    return;
  }
  const mixed = [{appId:'jump-up', path:'apps/jump-up'}, {appId:'unitkit', path:'apps/unitkit'}];
  for (const [event, app, input, expected] of [
    ['pull_request', 'jump-up', mixed, [mixed[1]]],
    ['push', 'jump-up', [mixed[0]], []],
    ['push', 'jump-up', [mixed[1]], [mixed[1]]],
    ['workflow_dispatch', 'jump-up', [mixed[0]], [mixed[0]]],
    ['workflow_dispatch', 'jump-up', mixed, mixed],
    ['pull_request', '', mixed, mixed],
    ['push', 'jump-up', [], []],
  ]) {
    const result = spawnSync('bash', ['-euo', 'pipefail', '-c', 'selected="$MATRIX"\n' + block[0] + '\nprintf "%s" "$selected"'], {
      encoding: 'utf8', env: {...process.env, EVENT:event, MANUAL_ARTIFACT_APP:app, MATRIX:JSON.stringify({include:input})}
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout).include, expected);
  }
});

// Standard documentation generator regression tests.
import { createAppDocs as generateStandardDocs, documentTypes as standardDocTypes } from './create-app-docs.mjs';
import * as docFs from 'node:fs';
import * as docPath from 'node:path';
import { tmpdir as docTmp } from 'node:os';
import { test as docTest } from 'node:test';
import { strict as docAssert } from 'node:assert';
docTest('standard app documentation is complete and does not overwrite existing files', () => {
  const dir = docFs.mkdtempSync(docPath.join(docTmp(), 'factory-docs-'));
  try {
    generateStandardDocs(dir, 'sample-app', '2026-12-19');
    const docs = docPath.join(dir, 'docs');
    docAssert.equal(standardDocTypes.length, 12);
    docAssert.deepEqual(docFs.readdirSync(docs).sort(), standardDocTypes.map(x=>x+'.md').sort());
    for (const type of standardDocTypes) {
      const content = docFs.readFileSync(docPath.join(docs,type+'.md'),'utf8');
      docAssert.ok(content.includes('document_id: SAMPLE-APP-'+type+'\\n'.replace('\\n','\n')));
      docAssert.ok(content.includes('status: DRAFT'));
    }
    docAssert.throws(()=>generateStandardDocs(dir,'sample-app'),{code:'EEXIST'});
    docAssert.throws(()=>generateStandardDocs(dir,'../unsafe'));
  } finally { docFs.rmSync(dir,{recursive:true,force:true}); }
});


import { verifyReleaseMapping } from './android-optimization.mjs';
test('R8 release mapping rejects missing or non-R8 mapping, accepts a kept entry point', t => {
  const sandbox = mkdtempSync(join(tmpdir(), 'factory-r8-'));
  t.after(() => rmSync(sandbox, { recursive: true, force: true }));
  const folder = join(sandbox, 'app/build/outputs/mapping/release');
  mkdirSync(folder, { recursive: true });
  const path = join(folder, 'mapping.txt');
  assert.throws(() => verifyReleaseMapping(sandbox), /mapping missing/);
  for (const value of ['', '# compiler: R8\n', 'example.MainActivity -> a.a:\n']) {
    writeFileSync(path, value);
    assert.throws(() => verifyReleaseMapping(sandbox), /empty or invalid/);
  }
  writeFileSync(path, '# compiler: R8\nexample.MainActivity -> example.MainActivity:\n');
  assert.doesNotThrow(() => verifyReleaseMapping(sandbox));
  writeFileSync(path, '# compiler: R8\nexample.Helper -> a.a:\n');
  assert.doesNotThrow(() => verifyReleaseMapping(sandbox));
});
