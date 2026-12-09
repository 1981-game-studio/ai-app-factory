# Stack Up! Sky World
Android port of the tested Skyward Stack v0.3 prototype, renamed per owner request. One-touch stacking, classic/time/combo modes, six skins and four worlds (50/100/200 floors). Existing embedded WebP assets and procedural scenes are preserved. No network, advertising or analytics. App data uses the existing perfect-stack-v1 key and com.perfectstack.game package. Factory debug signing may differ from the previous prototype APK; in-place update is not guaranteed. No signing key is included.

From repository root:
```sh
node scripts/test-app.mjs stack-up
node scripts/build-app.mjs stack-up
```

Store name is provisional; trademark checks, device smoke tests and release signing remain separate. Portrait-first UI; Android 16 large screens can override orientation. All release gates remain disabled.

## 0.5.0 – game feel
Landing rings are projected onto the block surface; perfect placements add stars and a rising two-tone cue. Every fifth perfect adds a larger three-ring burst and arpeggio, while world entry gets its own sound and haptic cue without a second vibration replacing it. Effects have bounded counts and respect reduced-motion preference. Existing art, modes, scores, world thresholds and storage schema remain unchanged. Browser/device audio, haptics and visual QA are still required.

## 0.6.0 – vector art refresh
Rebuilt resolution-independent home logo, crown, wings and ribbon, launcher art and two standalone upper-world SVG scenes. Retains the two existing raster backgrounds, central gameplay corridor, original procedural fallback until SVG load, game engine, modes, progress and storage key. No UI from a mockup was cropped or embedded. Generated raster concept was not imported by this connector; actual visual quality and device rendering remain to be evaluated.\n
## 0.7.0 – rewarded test ads
Optional result-screen Google sample rewarded ad doubles the coins earned on that run, once, after SDK reward callback and dismissal. A failed or skipped ad retains the base reward. Leaving the result screen cancels pending requests. The shared Factory test-ads build switches to the separate .adtest package and includes UMP; production and normal debug still exclude the SDK, bridge and internet permission. No production ad IDs or ads enabled in registry. Settings offers privacy options when available.

Build separately: `cd apps/stack-up && gradle --no-daemon -PfactoryTestAds=true :app:assembleDebug :app:lintDebug`. This variant cannot bundle release. Real device / network / consent / reward tests remain necessary. Before live ads, review audience, consent, data safety, app-ads.txt, account setup and production IDs. No forced ads.

## 0.8.0 – bottom test banner
Adds anchored adaptive Google sample banner to home and results only, outside the WebView, with a 24dp noninteractive gap and stable 100dp creative slot on sufficiently large screens. The slot stays reserved on eligible menus even if offline/no-fill, but no ad or label is displayed until loaded; compact windows, gameplay and modals have no footer. The same UMP gate and SDK initialization protect both ad formats. Consent forms are deferred while gameplay is active. Banner is paused/hidden on background/full-screen reward, destroyed on privacy changes or activity destruction, and failed load attempts are backed off 60s. Standard APK/AAB remains ad-free and SDK-free. Actual screen, small-window, network, consent and lifecycle checks require device QA. No live ad IDs or publication.
