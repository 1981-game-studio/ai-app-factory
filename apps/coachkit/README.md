# CoachKit — offline tactics board

Read [product plan](../../docs/COACHKIT-PLAN.md) and [master work order](../../docs/COACHKIT-WORK-ORDER.md) before every change; update both when scope or implementation status changes.

Source-only MVP, 2026-12-14. Football (11 per side), basketball (5 per side), futsal (5 per side). Move either team's numbered markers or the ball, draw directional passing/running arrows, undo/reset, save one board per sport and export PNG using the system document picker. Korean/English/Japanese; no account, network, ads, tracking, camera or storage permission. No tactical animation or multi-board library in v1. Android compile, runtime layout, TalkBack, touch and PNG export QA are mandatory before PR/merge/release. No APK/AAB without explicit authorization.

Run `node test.mjs` in this directory for pure Java model tests. Existing Factory CI builds APKs for PRs, so development stays on a feature branch until APK authorization; do not weaken CI.

## Evidence (2026-12-14)
Sequential planning/design/implementation/static review/security/testing; independent subagents not available. Local Java 17 compile and BoardTest passed on exact Git blobs Board.java 574eb5aa532039726597a3da70fcbb5c4a2df95f and BoardTest.java 8e1b6f004c4b10050d0efa067c3389cd2c75d849. Locale keys consistent (26 per locale), referenced resource IDs present, no manifest permissions, backup disabled, all prior main registry entries unchanged. No APK/AAB or Android compilation, no PR/main merge, no publication. Pending actual Android rendering, lifecycle, storage, export and TalkBack checks; no claims of device validation. MotionKit remains planned separately. Existing five source-only apps and suspended Otaku Hero branch untouched.
