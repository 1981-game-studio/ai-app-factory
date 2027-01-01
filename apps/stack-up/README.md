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

## Experimental WebGL 2 graphics

The existing Android shell is now Kotlin (same package, activity, local URL,
storage key, native ad-free/test-ad variants and lifecycle). The game logic,
touch input, three modes, world unlocks, scores, rewards and menus still run
in the original local game. Settings offers **3D graphics (experimental)**;
it is off by default and persists locally. Home, pause and results keep the
original 2D graphics in this prototype.

A local Three.js r180 (MIT) classic-script bundle loads only when opted in.
During play and ending, one orthographic WebGL 2 instanced mesh renders the
same block coordinates as Canvas, including falling cut pieces, and is
composited immediately onto the existing Canvas under its UI effects. The
renderer does not control simulation, timing, collisions or rewards. It
reuses one geometry/material, caps at 48 instances (23 tower + moving + 24
cuts), DPR 1.5, 1.5 million backing pixels and a 4096/driver dimension limit,
disables shadow maps and MSAA, and has no second animation loop. Context or
shader failure, unsupported/slow GL or missing local bundle fall back to 2D;
toggle the setting off/on to retry. No CDN, new bridge, permission or network
access. This is an experimental hybrid renderer, not a measured FPS claim:
WebGL-to-Canvas composition can incur a GPU copy, and mobile profiling is
required before changing the default.

Dependency provenance: official r180 build files from upstream commit
`0af9729d0c143a86a1d725d6e2c3ad83301f3f34`, MIT license included in assets.
Reproduce the checked-in classic bundle with
`node apps/stack-up/bundle-three.mjs /path/to/three.js/build` from repo root;
the generator validates both upstream SHA-256 hashes.

Verification:
- `node apps/stack-up/test.mjs` (existing gameplay and new render contracts)
- `node apps/stack-up/webgl-renderer.test.mjs` (real Three math with GL/DOM stubs)
- Optional real desktop Chromium: install Playwright and its Chromium, then
  `node apps/stack-up/webgl-browser-smoke.mjs` (software-only test flag:
  `STACKUP_SWIFTSHADER=1`; override path: `STACKUP_CHROMIUM_PATH`).
- Real Android acceptance: standard and isolated .adtest builds, low/mid/high
  GPU devices, opt-in setting in KO/EN/JA, all three modes, rotation/resize and
  navigation/ads, background/resume and forced context loss, frame pacing,
  memory and battery. No release signing or production ad changes.
