# Jump Up!

One-thumb offline pixel-art seesaw arcade. Two chunky bespectacled characters with stubble alternate landings. Tap at contact, grow height and combo, unlock four worlds and buy four costume palettes. Three misses end the run. Native ad-free default; isolated .adtest banner and rewarded test ads reuse Factory setup. No live ads, analytics, account, signing or publication. Original hand-coded pixel sprites. Device visual and gameplay QA pending.

Run `node scripts/test-app.mjs jump-up` and `node scripts/build-app.mjs jump-up` from root.

## v0.2.0
Replaced 32×40 characters with independently drawn 48×48 pixel sprites: plaid-shirt enthusiast and original mascot-print T-shirt enthusiast, round belly, distinct hair and glasses, cheek shading, stubble and sneaker details. Three poses per character, palette-aware costumes and native pixel preview in costume selector. No changes to jump rules or data key. Actual device art QA pending.

## v0.3.0
Original 80×96 chibi pixel duo inspired by the approved cute otaku concept: oversized expressive eyes and glasses, rounded cheeks, subtle stubble, plaid overshirts, miniature original anime mascot tee, crossbody pin bag, cargo trousers and sneakers. Integer scanline rasterization, cached pose canvases, larger characters and ground-aligned seesaw. No screenshot crops; gameplay unchanged. Physical-device visual QA pending.

## v0.4.0
Replaced procedural character drawings with independently generated original transparent pose atlas (2 variants × 4 poses at 256×256). Generated 480×854 rooftop art. Camera follows current jump altitude, layered scrolling sky, cloud and stars, returns to physical board at ground contact. Jump distance uses logarithmic arcade scaling to preserve readable mobile gameplay, not real-world physics. Existing records, coins, costume selection, and timing rules retained. Alternate costumes use hue rotation on the new atlas. No external assets at runtime. Generated artwork and native device visual QA separately tracked.

## v0.5.0 — full character animation
Two independently generated 48-pose sheets (96 cells total, 192×192 each). Source sprites have uneven natural heights; alpha cleanup and foot anchors normalize the cells. Clip allocation: idle 6, prep 4, rise 6, airborne 8, fall 6, landing/recovery 8, celebration 6, failure 4. Time/flight-normalized clip sampling; milestone celebration on every fifth perfect combo. Camera/physics and storage preserved. Actual device visual QA pending; no claim of 96 frames being rendered every jump.

## v0.6.0
Height-linked cloud/space art (960×854 two-panel PNG atlas), damped seesaw rocking and flex, foot-to-deck alignment, short shake and graded impact sparks, brighter arcade controls. Existing 96 character frames, game rules, data and ad isolation retained. Full local preview tested in Chromium with PNGs loaded; native APK/device QA pending. Required binary `app/src/main/assets/sky-v060.png` must be present before merge.

## v0.7.0
Continuous vertical world with invertible logarithmic arcade coordinates; world-anchored roof, transparent cloud nodes in two depth layers, birds and distant aircraft, atmospheric gradient and fixed high-altitude panorama. 400m is cloud layer, 12km stratosphere, 100km space, cap 150km. Existing 96 PNG frames, costumes, stored records and ad isolation retained. Flight duration and visual height remain arcade-scaled, not a real ballistic model; zone boundaries are illustrative. Local Chromium QA used the same scripts and inline copies of assets because direct file navigation was blocked. Real device and native CI pending.

## v0.7.1 — guest character
Adds only the approved long-haired bearded yellow-shirt character. Original duo, world, rules, costume ownership and records unchanged. Free pair selection in existing character menu, persisted with old save key. Guest atlas has 47 source poses plus one held final pose, 48 cells, eight clips. No gameplay bonuses or additional characters. Native device QA pending.

HUD judgment feedback (PERFECT / GOOD / MISS) is now an independent absolute overlay below the unchanged upper HUD (height, world, current altitude). It reserves no layout space, does not intercept input, and retains distinct colors. Timing and bottom touch controls are unchanged.

## v0.7.2 — arcade team selection and judgment
Full-screen two-step character picker using the three existing transparent PNG atlases, original pixel-art frames rendered with nearest-neighbor sampling into high-DPI preview canvases (384×384; source cells remain 192×192). No new character art or game rule changes. Six distinct ordered pairs; old saved indices preserved. Team choice commits only on 2P confirmation; back and close discard unconfirmed choices. Existing costumes remain accessible separately; purchases are saved immediately as before. Native Android back dispatches to JS selection/modal/pause navigation; test-ad bridge maps select to modal to retain banner isolation. PERFECT large outlined gold popup with scale overshoot and star particles (780ms); GOOD/MISS distinct animation, original upper HUD and lower controls unchanged. Native/visual QA pending.

## v0.7.3 — upper timing gauge
Moves live touch guidance from the bottom into a fixed upper HUD timing bar between current altitude and the independent judgment overlay. Bottom retains only TAP. Bar is red/green/gold/green/red, white cursor; game flight and original timing windows are unchanged. First half follows the flight until 360ms before landing; second half magnifies the final ±360ms for readability at altitude. Gold and green boundaries match the actual classifier and shrink with difficulty. The right red band is the automatic timeout region: existing late MISS occurs immediately beyond the GOOD window, then the next jump resets the cursor. No extra waiting, no additional gameplay features, no new assets or permissions. Real device QA pending.

## v0.7.4 — HUD-safe camera
Fixes characters passing behind the upper timing bar by measuring the visible HUD and bottom control in canvas coordinates. Camera target reserves the whole 104px scaled sprite plus 44px for board movement/cheer and up to 86px for the judgment overlay where space permits. Target is stable throughout ascent/descent and recalculated only on layout changes, not when the judgment appears. On short screens the character scale adapts if necessary and the board stays above TAP; home uses its original layout. Height, timing windows, gauge and original art remain unchanged. Browser and real-device QA still required.

## v0.8.0 — super jump and arcade feel
Implements the approved roadmap before easter eggs: neutral slate MISS regions (MISS still applies); every fifth consecutive PERFECT gives the next jump 1.45× normal target height and gold pixel aura; GOOD/MISS break the PERFECT streak while ordinary success combo is retained on GOOD. Combo reduces flight duration by up to 18%, super jumps by a further 9 percentage points (minimum 0.96s). Timing classifier, gauge, animation and camera use the same duration. Actual altitude milestones at 100m, 1km, 10km and 100km are saved once in a bitmask, initialized from old best for migration. Milestone ceremony shares the existing upper overlay, waits behind current judgment, no input blocking or layout shift. Stronger PERFECT vibration/sound/particle impact, speed lines behind sprites. Height cap, 3 lives, touch controls, existing art and costumes preserved. New easter-egg art and objects intentionally deferred. These balance constants are initial tunable defaults. Native/visual QA pending.

## v0.8.1 — independent rooftop-room home
Original generated pixel-art room background (941×1672, indexed PNG, 599307 bytes), displayed on a static home-only layer; separate high-DPI idle-character canvas uses existing guest atlas, renamed Dave (데이브 아저씨), as the fixed home protagonist. New installs default to Dave + blue; all six previously saved team selections remain unchanged. Home has independent record/coin/controls and best combo persistence, existing character selection and help, no unimplemented menu buttons. In-game retains original rooftop starting scene, HUD-safe continuous flight camera, timing, v0.8 boosts and milestone mechanics. No new playable characters, no new network access, no ads changes. Easter eggs are the next separate content increment. Browser/device QA and CI pending.
