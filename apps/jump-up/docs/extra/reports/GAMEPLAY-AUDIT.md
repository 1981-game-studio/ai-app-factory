# Jump Up gameplay balance audit — 2026-12-13 KST

Baseline main #113: 75228533bf591f325cd0854ba1b838336dbc0d2a. #113 PR checks 6/6 and main push checks 5/5 passed. All 12 atlases now selectable; visual and physical-device QA remain pending. Owner requests gameplay first, before new characters.

## Method and limitations
Execute the actual baseline game.js engine functions (makeGame, flightFor, windowFor, tap, advance), with independent zero-mean normal touch error, fixed seeds 12345 + i*7919, 1,000 runs per error SD, 5,000 impact limit, events enabled, no continues. Advance directly to the sampled input time; late inputs time out. Estimated elapsed gameplay excludes loading, menus, and frame/render overhead. Not real player data; no UI, device latency, frame pacing, or visual QA. For perfect run use seed 1. Candidate variants are in-memory changes, not shipped rules.

| Error SD | Space | Moon | Clear | Median session sec | Median coins |
| --- | ---: | ---: | ---: | ---: | ---: |
| 20ms | 100% | 100% | 100% | 1541 | 2680 |
| 35ms | 100% | 99.7% | 0% | 2807 | 3789 |
| 50ms | 98.6% | 4.6% | 0% | 683 | 1035 |
| 75ms | 5.7% | 0% | 0% | 261 | 432 |
| 100ms | 0% | 0% | 0% | 128 | 225 |

Perfect: space 58 impacts/128 sec; moon 109/249 sec; final 218/491 sec; 1206 coins. No baseline runs hit the simulation cap.

## Candidate: keep 5/7 consecutive PERFECT at first two gates; later gates keep earned progress on GOOD or subtract one; MISS still resets. No change to timing windows, rhythm or rewards.
| Error SD | Baseline clear | GOOD holds clear | GOOD minus one clear | Baseline moon | GOOD holds moon |
| --- | ---: | ---: | ---: | ---: | ---: |
| 20ms | 100% | 100% | 100% | 100% | 100% |
| 35ms | 0% | 93.8% | 20.2% | 99.7% | 100% |
| 50ms | 0% | 0.3% | 0% | 4.6% | 74.4% |
| 75ms | 0% | 0% | 0% | 0% | 0% |

At 35ms, GOOD holds median successful clear 700 sec; minus one 1129 sec. At 20ms, GOOD holds 532 sec; minus one 573 sec. Recommend GOOD holds as the first late-gate prototype; test on actual devices and tune only after reviewing. Keep early gates strict. Current late gate windows ±33/28/21ms and full reset on GOOD make long streaks excessively punitive. Distinguish progress earned from consecutive streaks in HUD/help and tests if rules change.

## Follow-up
- First improve late gate pacing and evaluate mid-flight interaction/variety, avoiding extra input requirements without playtesting.
- Verify economy: existing 80/180/350 palette prices total 610; continue costs 100; simulated long attempts earn substantially more. Inspect full cosmetic catalog/daily rewards and device sessions before changing prices or saved fields.
- Maintain ID/team/save compatibility, existing comedy, no production release or ads change. Complete 12-character visual/device QA; new roster on hold until gameplay improvements reviewed.
