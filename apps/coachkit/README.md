# CoachKit — offline tactics board

Source-only MVP, 2026-12-14. Football (11 per side), basketball (5 per side), futsal (5 per side). Move either team's numbered markers or the ball, draw directional passing/running arrows, undo/reset, save one board per sport and export PNG using the system document picker. Korean/English/Japanese; no account, network, ads, tracking, camera or storage permission. No tactical animation or multi-board library in v1. Android compile, runtime layout, TalkBack, touch and PNG export QA are mandatory before PR/merge/release. No APK/AAB without explicit authorization.

Run `node test.mjs` in this directory for pure Java model tests. Existing Factory CI builds APKs for PRs, so development stays on a feature branch until APK authorization; do not weaken CI.
