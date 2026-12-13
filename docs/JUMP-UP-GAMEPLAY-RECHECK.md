# Jump Up gameplay recheck — 2026-12-13 KST

Baseline main #121 f7d78660c9eaf0d0b1f3f1d19f99a56e773160d3, main CI 5/5. Latest runtime APK #120 db7ab34 (run 49055994412); #121 only QA tools/docs. Device acceptance remains open.

Run `node apps/jump-up/tools/gameplay-simulation.mjs` from checkout. Actual engine, 1000 independent seeded runs per Gaussian timing SD, no continues, bonus events on, 5000 impact cap (none reached). One perfect control. Times estimate play plus final cinematic, not menu/UI/render latency. Independent timing errors are not human behavior or measured hardware latency. Current engine plus in-memory variants; no shipped rules changed.

| SD | Space | Moon | Clear | Median session s | Median clear s | Median coins | Median coins/min |
|---|---:|---:|---:|---:|---:|---:|---:|
| Perfect |100%|100%|100%|491|491|1206|147|
|20ms|100%|100%|100%|532|532|1244|140|
|35ms|100%|100%|93.8%|700|700|1405|120|
|50ms|98.6%|74.4%|0.3%|588|912|1024|105|
|75ms|5.7%|0%|0%|261|—|432|100|
|100ms|0%|0%|0%|128|—|225|101|

Compare #113: 35ms clear 0%, now 93.8%; 50ms moon 4.6%, now 74.4%. Same sampled seeds and error model. Only 3 successful 50ms runs, so median clear time is not robust.

| Candidate (late gates only) | 20ms clear | 35ms clear | 50ms clear | 75ms clear |
|---|---:|---:|---:|---:|
| Current |100%|93.8%|0.3%|0%|
| PERFECT +5ms each side |100%|95.8%|0.4%|0%|
| GOOD +15ms each side |100%|99%|1.7%|0%|
| Both |100%|99.2%|2.3%|0%|

At 50ms both yields 80.9% moon, 2.3% clear, 910s median successful clear. Wider windows alone do not substantially solve completion for this model. Do not ship another difficulty adjustment without human/device feedback. Consider separately an explicitly labelled practice/assisted mode or shorter mission loops if device testing shows fatigue. Preserve main score/record integrity.

## Economy
13 cosmetics total 15,100 coins. 200 cheapest, 3,200 highest, 7,400 for three premium comedy effects. Median 35ms run ~1,405 coins, 700s; 50ms ~1,024 coins, 588s. Catalog cost equates to roughly 11 or 15 such median sessions, or ~126–144 min at the median per-minute rate. Illustrative ratios only: daily/lifetime/ad rewards, spending on continues, and variance omitted; no measured user economy. Leave prices unchanged pending testing. Test first purchase, progression and visible comic effect quality on device.

## Next
Run latest APK on Fold and ordinary phone per DEVICE-QA; check browser tool independently. Collect qualitative timing fatigue, input lag, readable gauge, reward appeal, ads and menu usability, roster quality. No extra content until critical findings resolved. No live ads, account, payment or release.
