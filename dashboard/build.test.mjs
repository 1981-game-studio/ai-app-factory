import assert from 'node:assert/strict';
import test from 'node:test';
import { createDashboardData } from './build.mjs';

const app = {
  appId: 'example',
  appName: 'Example',
  description: 'Offline utility',
  platform: 'android',
  status: 'testing',
  versionName: '1.0',
  versionCode: 1
};
const run = {
  appId: 'example',
  versionName: '1.0',
  runId: 123,
  updatedAt: '2026-11-27T05:00:00Z',
  build: 'success',
  test: 'success',
  artifacts: { apk: 456 }
};

test('exposes only dashboard fields and leaves absent runs empty', () => {
  const data = createDashboardData({ apps: [{ ...app, buildConfiguration: { other: 'unused' } }] });
  assert.deepEqual(data.apps, [{ ...app, runs: [] }]);
});

test('sorts runs and derives repository URLs from integer IDs', () => {
  const earlier = { ...run, runId: 122, updatedAt: '2026-11-26T05:00:00Z', test: null };
  const [latest, previous] = createDashboardData([app], { runs: [earlier, run] }).apps[0].runs;
  const url = 'https://github.com/sdchoi1981/ai-app-factory/actions/runs/123';
  assert.equal(latest.url, url);
  assert.deepEqual(latest.artifacts, { apk: url + '/artifacts/456' });
  assert.equal(previous.test, null);
});

test('rejects invalid, foreign or duplicate app and run references', () => {
  assert.throws(() => createDashboardData([app, app]));
  for (const bad of [
    { ...run, appId: 'unknown' },
    { ...run, runId: 'https://other.example' },
    { ...run, build: 'invented' },
    { ...run, updatedAt: '2026-11-27' },
    { ...run, artifacts: { apk: 'https://other.example' } },
    { ...run, artifacts: { web: 456 } }
  ]) {
    assert.throws(() => createDashboardData([app], { runs: [bad] }));
  }
  assert.throws(() => createDashboardData([app], { runs: [run, run] }));
});

// Include collector regression tests in the existing required merge gate.
import './collect-actions.test.mjs';

import '../developer-site/site.test.mjs';

import { filterApps, currentRun } from './filters.mjs';
test('exposes release configuration and languages without assuming market publication', () => {
  const [entry] = createDashboardData([{...app, category:'tools', supportedLanguages:['ko','en','ja'], releaseConfiguration:{enabled:false}}]).apps;
  assert.equal(entry.releaseEnabled,false); assert.equal(entry.category,'tools'); assert.deepEqual(entry.supportedLanguages,['ko','en','ja']);
});
test('combines search, stage, platform and release filters', () => {
  const data = [{...app,releaseEnabled:false},{...app,appId:'sample',appName:'Sample',platform:'web',status:'development',releaseEnabled:true}];
  assert.deepEqual(filterApps(data,{query:' EXAM ',platform:'android',release:'disabled',status:'testing'}),[data[0]]);
  assert.deepEqual(filterApps(data,{release:'enabled'}),[data[1]]);
  assert.deepEqual(filterApps(data,{query:'absent'}),[]);
  assert.deepEqual(filterApps([app],{release:'unknown'}),[app]);
});
test('older version runs are not treated as current version records', () => {
  const entry={...app,runs:[{...run,versionName:'0.9'},run]};
  assert.equal(currentRun(entry),run); assert.equal(currentRun({...entry,versionName:'2.0'}),null);
});
