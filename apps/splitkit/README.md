# SplitKit MVP

Offline equal-share expense settlement for 2–20 participants, up to 200 expenses. One currency per group (KRW, USD, EUR, JPY); no currency conversion or unequal shares. Minor units use integer arithmetic; remainder goes to participants in list order for each expense. Data stays in private preferences; reset deletes the group. No network, ads, analytics or release enablement.

Acceptance: create group, add/delete expenses, exact settlement, invalid amount/name handling, restart persistence, confirmed reset, ko/en/ja strings and accessible controls. Run `node scripts/test-app.mjs splitkit` and `node scripts/build-app.mjs splitkit` from repository root. Device interaction and screenshot review required before moving to testing. Next factory candidates: ShiftKit, TeleprompterKit, QuoteKit, TournamentKit (separate PRs).

## Multi-group extension
Up to 50 local groups; optional names, group switching, independent expenses and confirmed deletion. The old single-group preference is migrated when the new collection is written. Explicit settlement preview and system share chooser; no automatic upload. Android runtime migration and sharing QA pending.
