# Rail Release
Independent HTML5 one-thumb timing arcade. Release the last wagon into its matching station in the green timing window; wait through mismatched stations. Three mistakes end a run. Four worlds at 0/15/30/45 deliveries, combo, local best/coins, sound/vibration and pause. Procedural 2D art is an MVP, not a final commercial visual. Standard build offline; isolated .adtest build reuses Stack Up's native banner/reward code with Google sample IDs, UMP and no live IDs. Test banner on home/result only; optional completed reward ad doubles run coins once. No release or production ads enabled. Native SDK and device QA pending.

From root: `node scripts/test-app.mjs rail-release` and `node scripts/build-app.mjs rail-release`. Test ads: `cd apps/rail-release && gradle -PfactoryTestAds=true :app:assembleDebug :app:lintDebug`.

## 0.2.0 – route gameplay overhaul
Real 3–8 wagon manifest, six escalating routes, automatic next train, route bonuses, wrong stations and blocked tracks, gold/fragile/cold cargo, alternating timing windows, visible progress and route unlock selection. One-touch release preserved. Added procedural alternate branches, tunnel, bridge and train consist visualization; still requires commercial art/real-device QA. Existing storage key preserved; earlier high record maps to route unlocks. AndroidX enabled to repair prior test ads AAR metadata error. Stack Up's separate identical error is not addressed in this app-only change. No live ads or publication.

Cold cargo now uses an actual countdown during active play, not introductions or pauses. Route unlock persists on completion. Time-stepped validation covers reachable cold-cargo windows after obstructed stations.

## 0.3.0 — original vector visual pass
Wooden sign logo, layered controls, cargo manifest, four cached terrain dioramas, independent locomotive/cargo/station art, curved rails and bridge, smoke and release animation. Game rules and ad setup unchanged. Concept screenshots were not cropped or embedded. Vector implementation is not a pixel-identical reproduction of the rendered concept. Device visual QA remains required.
