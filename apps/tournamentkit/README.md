# TournamentKit MVP

Single-elimination bracket for 2–32 participants. Supports optional randomization, automatic byes, round-by-round winner selection, champion, undo latest result and local restoration. One local tournament; no scores, double elimination or external sharing in MVP. ko/en/ja. `node test.mjs` from this directory runs pure JVM tests. No APK/AAB; runtime visual verification pending.

## Bracket overview and scores
Horizontal round-column overview, winner indicators, optional non-tied scores 0–9999 with automatic winner selection. Undo clears scores, existing two-element saved results remain compatible, and new scored results preserve both values. No scores for byes. Device layout and persistence QA pending.

## Local backup and restore
Explicit unencrypted JSON document export/import via shared BackupUi and LocalBackup. All stored records are validated before replacement, with preview count and confirmation. No new permissions; Android picker and restore integration remain unverified. No APK/AAB.

## Multiple events and round robin
Up to 20 independent saved events, knockout 2–32 players or single round robin 2–16 players. League scores may be edited/cleared; standings sort by points, goal difference, goals scored, then entry order. Win/draw/loss 3/1/0. Twelve matches per page. Legacy single-event data and v1 backups are accepted, v2 exports include all events. Android runtime and migration tests pending.
