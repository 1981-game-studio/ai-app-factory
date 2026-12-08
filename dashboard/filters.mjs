export function filterApps(apps, {status='all',platform='all',query='',release='all'} = {}) {
  const q = query.trim().toLocaleLowerCase('ko-KR');
  return apps.filter(app =>
    (status === 'all' || app.status === status) &&
    (platform === 'all' || app.platform === platform) &&
    (release === 'all' || (release === 'enabled' && app.releaseEnabled === true) ||
       (release === 'disabled' && app.releaseEnabled === false) ||
       (release === 'unknown' && app.releaseEnabled == null)) &&
    (!q || [app.appId, app.appName, app.description, app.category].some(v =>
      typeof v === 'string' && v.toLocaleLowerCase('ko-KR').includes(q))));
}
export function currentRun(app) {
  return app.runs.find(run => run.versionName === app.versionName) ?? null;
}
