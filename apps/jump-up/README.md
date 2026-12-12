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

## v0.8.2 — Yongpal rooftop, Ready/Go, foldable layout
Fixed home protagonist renamed 용팔이 아저씨 in all active UI; original generated rooftop art reduced to 360×640 96-color retro PNG and separate 256×129 transparent lying pose (not a rotated standing sprite). Home canvas preserves image proportions, positions the actor on the daybed, and adds subtle breathing. No unimplemented buttons. Removed 480px app width cap; HUD/button width caps retained, board capped at 192px half-width, background images preserve aspect ratio. Resize-aware WebView manifest handles fold size changes; portrait remains preferred. READY 0.8s before any simulation/input on start, retry and resume, GO 0.4s while play starts; pause freezes progress. Existing records, teams, gauge and v0.8.0 physics preserved. Cloud/laundry/blink/yawn animation and further landing/camera polish remain separate work; browser and real fold device QA pending. No Easter eggs or new ad features.

## v0.8.3 — sky encounters
Nine independent transparent generated pixel-art objects, extracted from newly generated sky concept art with backgrounds removed, checked and packed into 192px cells in a 576×576 RGBA PNG: helicopter, hot-air balloon, airliner, weather balloon, cloud fisherman, rocket, astronaut, UFO, satellite. Normal/special/rare rolls are 35/10/2% per eligible flight, no fallback to ineligible altitude/tier, at most one object per flight and 5–8.5s simulation-time cooldown after a spawn. Objects retain world altitude throughout ascent/descent, drift gently in a background-only layer clipped below HUD; existing fixed aircraft removed. No effect on physics/coins/timing. Visible 160ms (>=65% on-screen) discoveries are persisted as a validated 9-bit mask; new discoveries shown in existing result stats, no new collection screen. Existing scores and saved teams retained. Fictional black-turtleneck heaven character not included because no approved standalone asset; cloud fisherman/UFO are first rare encounters. Home layout and v0.8.2 READY/Fold settings unchanged. Browser/device QA pending.

## v0.8.5 — flight presentation
Visual-only increment: 60% day / 25% sunset / 15% night chosen once per run; low-altitude background tint fades to original upper atmosphere, sky encounter sprites remain untinted. Previous saved best gets a world-anchored pixel flag, actual altitude crossing triggers one 1.3s NEW RECORD badge in the existing world label; no change to original score calculation. Super jumps render up to three bounded translucent afterimages using original pose atlas and existing aura; comic sweat/exclamation particles for high-altitude descent/MISS. Respects reduced motion for new trail/reactions; no new character atlas, independent background artworks, sound or balance changes. Existing home, Ready/Go, foldable dimensions, sky encounters and saves retained. Source regression and CI/device QA separately tracked.

## v0.9.0 — collection and challenges
Home and result link to the nine-entry atlas collection, actual sprites for discovered objects, dark silhouettes and altitude hints for unknown entries. Ten lifetime challenges with one-time coin rewards, persistent claimed bitmask and progress. Previous milestone bits seed a conservative actual-height floor; future completed runs track measured peak separately from the existing target-height score. Existing characters and skins remain available; no new playable unlocks, daily tasks, sharing, ads or server. Result shows actual peak, discovery status and claimable rewards. Source tests, CI and device QA tracked separately.

## v0.9.5 — offline arcade audio
Original synthesized 8-bit home/play/space melodies, separate music/effects preferences (old mute migrated), short READY/GO, PERFECT/GOOD/MISS, super, discovery, record, milestone and reward cues, character-specific synthesized vocal-like chirps (not recorded voices). Web Audio starts after user interaction; scene, pause, background and native lifecycle stop queued notes. Bounded scheduler, no remote audio, permissions or external libraries. Fake Web Audio unit checks exercise timing, mute and background cleanup; actual listening and physical device QA remain required. Existing mechanics, saved progression, art and ads unchanged.

## v0.9.6 — idol fan character
Fourth selectable character (아이돌 덕후): round glasses, purple fan outfit, pink scarf, photocard bag, heart lightstick. Six generated poses adapted into the existing 48-slot 192px animation layout with subtle squash/stretch/bob, not 48 individually drawn poses. Original three characters and saved team indices 0–5 preserved; six new ordered pairs appended. New character uses fixed original colors like Yongpal, new synthetic reaction cue, existing free character selection. Home protagonist and game physics unchanged. Visual preview inspected; actual browser/device QA and CI pending.

## v0.9.7 — idol fan animation
Replaces six reused poses with a 48-cell idol fan atlas: blinking and lightstick cheering, crouching, airborne fan gestures, landing recovery, celebration and surprise. All 48 cells differ; normalized to 192px cells with bottom anchors at 186–187px. Existing clips, physics, camera, other characters, saves and audio unchanged. Source integration is pending the exact PNG asset upload; CI and device QA required.

## v0.9.8 — neighborhood characters

Adds 김부장 and 수능 여고생 with two independent 1536×1152 transparent 48-cell atlases. Six selectable characters and 30 ordered teams, legacy team indices 0–11 unchanged. Three-column roster and individual synthetic reaction cues. Existing saves, physics, costumes and 150km cap retained. Local repackaged debug APK and source checks available; normal repository CI and device verification pending. Do not merge without both original PNGs and passing CI.

## v0.9.9 — character motion

Kim boss and student reuse the approved v0.9.8 atlases with distinct idle tempo, animated ready countdown, long-flight midair pose replay, foot-anchored compression/recovery and animated selection previews. Deformation stays inside the original sprite bounds and is disabled for reduced-motion preferences. No physics, save, roster or other app changes. Full CI and device visual QA required before merging.

## v0.10.0 — scoring and feedback

PERFECT 100 × consecutive-perfect multiplier (1/2/3/4/5 at 0/5/10/20/30), GOOD 50, MISS 0; every fifth consecutive PERFECT adds a flat 500 super-jump bonus. GOOD/MISS reset the streak, not accumulated score. Home, play HUD, judgment and results display score; best completed-run score persists in the existing save key (old saves default to zero). Additional PERFECT particles, reduced-motion particle suppression. Physics, heights, rewards and original assets unchanged. Full CI and real-device layout/visual QA required before merge.

## v0.11.0 — black-hole ending

Replaces 150 km cap with a fictional arcade destination at 1 light-year, eight additional altitude zones, procedural world-anchored space landmarks, m/km/AU/light-year formatting, per-run actual-crossing score bonuses (24,000 total), and a 2.4-second absorption cinematic for both characters. A successful ascent to the endpoint triggers GAME CLEAR, not MISS; inputs no longer alter the run during absorption. Completed runs persist personal best score, clear count and fastest active play time, excluding pauses and cinematic. Existing roster, physics below the endpoint, coins, discovery indices and old save key retained. Local all-PERFECT simulation: 120 jumps, 474.684 seconds, 89,900 points. Full CI and device visual QA pending. No store release.

## v0.12.0 — six more neighborhood characters

Adds 요구르트 아줌마, 치킨집 사장님, 택배 기사, 헬스장 형, PC방 알바 and 예비군 아저씨. Six original procedurally drawn transparent PNG atlases, 48 distinct poses each; source in tools/neighborhood-v120.mjs. Twelve total characters, 132 ordered combinations, original 30 save indices unchanged. Scrollable four-column roster, distinct synthetic reaction cues, individual idle cadence and animated props. No changes to physics, scoring or black-hole clear. New artwork is a simplified 64px native pixel-art style, not an approved illustration-quality replacement. Full CI and visual device QA pending.

## v0.13.1
Four approved 48-frame RGBA character atlases (boss, yogurt, chicken, courier), 3.5s base flight cap, logarithmic journey progress, super-jump charge, accuracy and seven coin cosmetics. Legacy saves, 12 free characters and score rules retained. Test-only ads retained; billing, live ads, accounts and ranking not included. Device QA pending.

## v0.13.3
One continue per failed run, 100 existing coins or completed test rewarded ad; one life restored at post-miss height. Settlement deferred until decision; assisted records separate; existing discovery/collection shared. No live ads or online ranking. QA APK retains base native manifest; target build uses 0.14.2 / 30.

## v0.14.1
Altitude-dependent timing, 7-PERFECT super jump, and five independent bosses requiring 5/7/10/12/15 consecutive PERFECT hits. Gate-specific rhythms and nonlinear timing gauges use actual landing boundaries. No account or ranking changes. Device QA pending.

## v0.14.2
Input event timestamp synchronization, early/late and timeout feedback, and per-run best gate progress across a continue. The late GOOD boundary remains inclusive during timestamp synchronization. Regression coverage includes all five gate boundaries and the full black-hole clear.

## v0.15.0
Gate Practice opens any of the five gates at its normal timing windows and rhythms. Three misses or completing the required PERFECT streak ends the session. The result shows accuracy, timing and the longest PERFECT streak, with a shortcut to retry the same gate. Practice leaves coins, records, discoveries and challenge progress untouched.

## v0.16.0

Completed runs compare the score with the previous best for the same mode and suggest a higher target. Gate practice suggests the next PERFECT streak for the selected gate. The result screen uses this run's early, late and missed inputs to suggest a timing adjustment. This uses the existing local records and does not add save fields, rewards or gameplay rules.

## v0.17.0

Ordinary jumps from 12 km use progressively shorter flights and bounded rhythm variation. Absolute PERFECT and GOOD windows, approach to the black-hole ending, and gate rhythms in regular play and practice retain their previous values. Existing clear-time records remain available. A deterministic seed-1 all-PERFECT simulation now clears in 489.85 seconds of active play, down from 527.68 seconds, with the same 218 PERFECT hits, 139,400 points and 1,119 coins.

## v0.17.1 — streamlined arcade flow

Removes the standalone gate-practice mode from player-facing screens (engine helpers remain for deterministic gate verification), duplicate collection/challenge links on results, the theoretical-height display, and the legacy palette costume shop (both entry points, purchase UI and purchase handler). The effect shop remains, previously owned palettes and the currently equipped palette are preserved for compatibility, and home retains discovery and challenge rewards. A future costume shop is intentionally out of scope. Results show newly discovered objects only. Normal gates, timing, continued and unassisted records, coins, owned items, and saved preferences are unchanged. No analytics are present; this cleanup is based on redundancy rather than measured usage. CI and device QA required.

### Compact HUD and results

The same v0.17.1 update combines score, multiplier, live altitude and peak into one compact row; the historical score remains on home/results, not the live HUD. Timing, progress, super and gate meters remain intact. Result score, peak, accuracy, retry guidance and rewards stay visible; detailed timing, gate, combo and space bonus statistics are expandable and reset closed on every result/continue offer. No physics, score, save, ads or purchase changes. Physical layout QA pending.

## v0.18.0

The student (character ID 5) uses a new transparent 48-frame atlas. Its cells are ordered as 6 idle, 4 ready, 6 rising, 8 airborne, 6 falling, 8 landing, 6 success, and 4 miss frames. The student's notebook, pencil and test paper appear in altitude-dependent visual reactions, with a separate finishing pose. Reduced motion disables the optional airborne gags. Team IDs and gameplay rules use the existing model.

## v0.18.1 — compact result card

The default result shows score, best score, actual peak and earned coins; timing statistics, accuracy, combo, gates, discoveries and clear details are behind a closed disclosure. Remove the next-score target from the player UI, retain timing advice in details, and keep assisted records separate. Retry is above the optional reward ad (`광고 보고 코인 × 2`), with home below. Only the content area scrolls when details expand; the action area remains visible. The continue offer hides details and distinguishes pending coins. Existing reward settlement, ad callback handling, gameplay and saved fields are unchanged. No new ad integration. Physical viewport QA pending.

## v0.18.2 — late gate rhythm challenge

The first two gates retain their existing rhythm and fixed landing target. Moon, solar-system and final gates shuffle their existing rhythm factors per seed, gate entry and cycle; the visible gold landing target shifts within a bounded range per jump. The target and duration remain fixed during the entire flight, and the gauge is monotonic and synchronized with the unchanged actual PERFECT/GOOD timing windows. Streak requirements, lives, rewards, scores, normal flight progression, and save compatibility are unchanged. In isolated JavaScript simulation all 25 gate/seed cases and four complete runs passed with unchanged scoring and payouts. Device tuning and full CI pending.

## v0.18.3 — super jump feedback

At six consecutive PERFECT hits, the existing seven-cell meter displays NEXT SUPER and a short synthesized charge cue. At seven, the existing SUPER reward receives a clipped, 480 ms gold launch shockwave, stronger original sound and explicit +500 bonus breakdown. The total awarded score, growth, timing, gates and saved data are unchanged. No full-screen flash or gameplay pause; reduced motion disables the extra shockwave and long vibration. Existing sound and haptic preferences remain in force. Isolated engine/FX assertions pass; device review and full CI pending.

## v0.18.4 — altitude bonus encounters

Four optional seeded bonus events in ordinary flights (cloud sprint 3/4 +12 coins, satellite chase 3/4 +20, meteor shower 4/5 +25, starlight sprint 5/6 +30). Each appears at most once per run, with a seed-dependent threshold and room before the next gate. MISS or an impossible remaining target ends the bonus without additional penalties; gates take priority and continuation cannot repeat consumed events. Existing route text and collapsed result details show progress and bonus payout. Actual UI opts in explicitly; legacy deterministic engine fixtures and practice helpers remain unchanged. No extra inputs, new save fields, score multiplier changes, additional ads or permissions. Five isolated full clears passed with +87 coins and unchanged 139,400 points; CI and device QA pending.

## v0.18.5 — altitude scenery

World-anchored procedural aurora, Earth, stations and satellites, shaded cratered Moon, comet, Mars, ringed planet, nebulae, spiral galaxy and existing black hole. Fixed star field spans altitude decades rather than replacing the field at each boundary. Scenery is clipped below HUD, follows camera on ascent and descent, and adds no collisions, collectibles, rewards, score, physics, random gameplay state or network assets. Existing encounter atlas, discovery logic and ending retained. Isolated 52 canvas-call checks across four viewports passed; visual/device QA and full CI pending.

## v0.18.6 — effect shop preview

Adds confetti trail (450 coins), frost aura (950), comic super burst (1350). Existing seven prices, identifiers, purchase and equip rules remain. One animated preview uses the selected team character and actual effect renderer; free solo/combined comparison does not mutate wallet or saved equipment. Static thumbnails remain; only active shop animates, at up to 20 fps with reduced-motion still frame. Existing saved ownership and equipped effects preserved. Isolated 320 combined preview frames and purchase tests passed; CI and device visual/performance QA pending.

## v0.18.7 — character comic reactions

Adds 11 original 8x8 pixel props keyed by existing character IDs: red lightstick, gamepad, glasses, heart lightstick, office papers, yogurt bottle, chicken, parcel, dumbbell, keyboard and reserve cap. Student retains her existing specialized poses and study FX. Bounded short reactions on super launch, landed MISS, five-combo cheer and occasional high-altitude fall; visible side is mirrored, HUD and screen boundaries respected, reduced motion suppresses extra effects. No new sprite atlas, audio, collision, score, timing, saved data or character IDs. Isolated 88 rendered reaction cases passed; full CI and actual device visual QA pending.

## v0.18.8 — daily missions

Existing challenge menu opens daily missions with a separate lifetime tab. Three seeded calendar tasks (30/60/100 coins), +50 for all three, and an additional 150-coin pair mission every third local calendar day. Automatic progress and payout once on finalized runs, assigned to the completion date. Daily bonus is paid separately from run coins and is not doubled by reward ads. Normal single-run hard tasks exclude continued runs; cumulative tasks include them. Save stores day, capped progress and paid flags, rejects earlier device dates and resets on a newer day. Offline device clocks, forward date edits and storage resets cannot be fully secured. Existing lifetime rewards and saves preserved. 365-day isolated model verification passed; full CI and device UI QA pending.

## v0.19.0 — rooftop ensemble home

Reconciled with v0.18.8 main, retaining compact results, late gates, super feedback, altitude events/scenery, effect previews, character reactions and daily missions. Static overhead ensemble poster and live controls replace dedicated Yongpal home canvas. Version code 44. The approved 1024×1536 `home-ensemble-v190.png` is now packaged, with the exact uploaded image bytes preserved. Full CI and device visual checks remain required. Original twelve playable characters and all saved data preserved.

## v0.19.1 — full-bleed home layout

Fixes the actual device screenshot issue: the approved ensemble is the full viewport backdrop rather than a small contained poster. Title and controls are live overlays, portrait uses a full-bleed cover with a focal position, and wide landscape uses artwork on the left with a blended control area. Compact best-score button opens the existing record information in a separate modal. All records, team selection, four menu buttons, settings/help, native banner area, artwork bytes and game logic are preserved. No extra assets or permissions. Full CI and actual device visual/crop review pending.

## v0.19.2 — character-specific comedy pass

Visual audit of all twelve actual atlases: gym, PC clerk and reserve soldier still use the low-detail native 64px source, while the other nine use detailed sheets. Those three are the priority for replacement art before roster expansion; this patch does not claim to replace their atlases. Replaces the shared floating prop path with distinct visual sequences per character (11 prop stories plus the student's atlas-driven study gag), with short optional bounded animations, different trajectories, a few secondary icons, unchanged game state, HUD clipping, and reduced-motion suppression. The boss wig-loss/retrieval/recovery atlas remains completely unchanged. No new characters, new assets, scoring or save changes. Isolated 88 reaction cases passed; device visual QA and high-detail replacement artwork still pending.

### Character artwork replacement QA (development tooling)

Before expanding the roster, replace character IDs 9–11 (헬스장 형, PC방 알바, 예비군 아저씨) individually with approved high-detail artwork. Keep current character silhouettes, signature props, IDs, all 132 ordered teams, and the boss wig-loss/recovery and student atlas unchanged. First review the original character concept, then prepare its 48 animation cells. The current standard clip ordering is idle 0–5, ready 6–9, rise 10–15, air 16–23, fall 24–29, landing 30–37, success 38–43, miss 44–47. Review the actual frames in these clips, including face, silhouette, distinct comic action, foot anchor, prop continuity, transparent background and mirrored gameplay.

From apps/jump-up:
```sh
node tools/atlas-qa.mjs --self-test
node tools/atlas-qa.mjs app/src/main/assets/anim-gym-v120.png app/src/main/assets/anim-pc-v120.png app/src/main/assets/anim-reserve-v120.png
node tools/atlas-qa.mjs --require-detail /path/to/approved-candidate.png
```

The inspector decodes 8-bit non-interlaced RGBA and indexed PNGs (all five scanline filters), normalizes fully transparent pixels, verifies 1536×1152 dimensions, 48 distinct nonempty visible cells, and reports per-frame bounds and 3×3 block uniformity. The optional detail check rejects exact 3× nearest-neighbor upscales; it is not an artistic quality score and cannot prove native resolution or a good pose. Existing low-detail assets remain valid for current builds, and the automated test will accept approved RGBA replacements. No new assets, runtime changes, or release version changes in this tooling PR. Visual approval and real-device QA are still mandatory.

### Priority character visual review

Use the yogurt lady (ID 6) as the approved visual reference. Review in this order: boss (ID 4), idol fangirl (ID 3), student (ID 5), then the remaining roster before adding any new characters. The first three are not automatically approved just because the PNGs contain detail. Preserve the boss's bald-head/wig gag and the student's study/paper sequences. Open `tools/character-review.html` through a local static server rooted at `apps/jump-up` (for example `python -m http.server 8000`, then `http://localhost:8000/tools/character-review.html`). Compare the 192px cells and 104px gameplay-sized samples, scrub actual game clip selections, inspect every frame, and check mirror and student flight cues. The viewer is development-only; no shipped art or runtime changes are made. Record visual approval separately from automated QA.

## On-demand APK/AAB artifacts

Routine Jump Up PRs and pushes no longer select Jump Up in the optional Android and test-ad artifact workflows. The existing required merge gate continues to test and internally build/verify the app, without publishing install files. Other apps are unaffected. To request an installable test-ad APK, manually run **Build test ads APKs** with `app=jump-up` on main. For standard Android artifacts or the unsigned release AAB, manually run **Build Android apps** with `app=jump-up`; signing remains separately authorized under the existing rules. A manual all-app run retains its existing behavior.
