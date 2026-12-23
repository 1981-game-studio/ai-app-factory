// Release builds must match the declared monetization; never silently fall back to offline.
export function androidReleaseProfile(app) {
  const profile = app.releaseConfiguration?.androidProfile ?? 'offline';
  if (profile === 'passport-ads' && app.appId === 'passportkit' && app.monetization?.ads === true) return profile;
  if (profile === 'unitkit-ads' && app.appId === 'unitkit' && app.monetization?.ads === true) return profile;
  if (app.appId === 'unitkit') throw new Error('Android release profile and declared ads configuration do not match; publishing is blocked.');
  if (profile === 'offline' && app.monetization?.ads === false) return profile;
  throw new Error('Android release profile and declared ads configuration do not match; publishing is blocked.');
}
