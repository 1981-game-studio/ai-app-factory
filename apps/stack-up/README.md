# Stack Up! Sky World
Android port of the tested Skyward Stack v0.3 prototype, renamed per owner request. One-touch stacking, classic/time/combo modes, six skins and four worlds (50/100/200 floors). Existing embedded WebP assets and procedural scenes are preserved. No network, advertising or analytics. App data uses the existing perfect-stack-v1 key and com.perfectstack.game package. Factory debug signing may differ from the previous prototype APK; in-place update is not guaranteed. No signing key is included.

From repository root:
```sh
node scripts/test-app.mjs stack-up
node scripts/build-app.mjs stack-up
```

Store name is provisional; trademark checks, device smoke tests and release signing remain separate. Portrait-first UI; Android 16 large screens can override orientation. All release gates remain disabled.
