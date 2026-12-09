# TeleprompterKit MVP

Offline single-script editor and auto-scrolling reader, adjustable size and speed, horizontal mirror, pause/restart, orientation state restoration. Pauses when backgrounded; no camera or microphone permissions. ko/en/ja. Source only: `node test.mjs` from this directory. No APK/AAB. Device layout and actual timing validation pending.

## Script library and full-screen reader
Up to 50 local scripts, optional titles, create/switch/rename/delete, legacy script migration, immersive reading mode with play/pause and exit controls. Existing speed, size and mirror preferences preserved. Full-screen interaction and migration need device QA.

## Local backup and restore
Explicit unencrypted JSON document export/import via shared BackupUi and LocalBackup, with app-specific validation, preview count, confirmation and preference commit before live state replacement. No new permissions; Android picker/restore integration remains unverified. No APK/AAB.

## TXT import and start countdown
Import UTF-8 TXT into a new script, preserving existing scripts; bounded input and malformed/empty text rejection. Optional 0–10 second countdown, cancel by tapping play or leaving reader; no automatic restart after pause. Version 2 backups retain countdown settings; v1 imports use the default 3 seconds. Runtime picker and lifecycle QA pending.
