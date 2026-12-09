# SplitKit MVP

Offline equal-share expense settlement for 2–20 participants, up to 200 expenses. One currency per group (KRW, USD, EUR, JPY); no currency conversion. Minor units use integer arithmetic; remainder goes to participants in list order for each expense. Data stays in private preferences; reset deletes the group. No network, ads, analytics or release enablement.

Acceptance: create group, add/delete expenses, exact settlement, invalid amount/name handling, restart persistence, confirmed reset, ko/en/ja strings and accessible controls. Run `node scripts/test-app.mjs splitkit` and `node scripts/build-app.mjs splitkit` from repository root. Device interaction and screenshot review required before moving to testing. Next factory candidates: ShiftKit, TeleprompterKit, QuoteKit, TournamentKit (separate PRs).

## Multi-group extension
Up to 50 local groups; optional names, group switching, independent expenses and confirmed deletion. The old single-group preference is migrated when the new collection is written. Explicit settlement preview and system share chooser; no automatic upload. Android runtime migration and sharing QA pending.

## Local backup and restore
Export unencrypted versioned JSON through the system picker, and restore up to 50 groups after bounded UTF-8 read, per-group validation and explicit replacement confirmation. No new permissions. Invalid input does not change current state. Failed preference commit attempts rollback; disk failure cannot guarantee durable rollback. Backup stream tests: `node scripts/test-backup.mjs` from root. Device picker, JSON schema and persistence integration QA pending.

## Custom allocation and categories
Each expense can use equal allocation (default) or exact per-participant minor-unit amounts, including zero shares. Six categories and category totals. Existing expenses without shares/category remain equal and Other. New backup envelopes use schema version 2; version 1 imports remain supported. Earlier app versions reject version 2 rather than silently losing custom amounts. JVM mixed-allocation regression coverage added. UI and Android backup migration verification remain pending. No APK/AAB.
