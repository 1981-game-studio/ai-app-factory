# New Kit product and release design

Scope: five new Android apps on feature/new-apps-integration-source. These are product proposals and store-copy drafts, not evidence of market demand, implemented paid features, or permission to release.

## Visual system
- Shared opt-in KitDesign: brand header, hero and tile, focus-aware inputs, state-aware primary/secondary actions; 48dp minimum secondary and 52dp primary touch height.
- Keep each app's identity and task-specific layout. App-local KitUi adapters supply the brand accent. No existing app is switched to the new design automatically.
- Original editable vector launcher glyphs and Android adaptive foreground/background layers; no downloaded third-party icon assets.
- Acceptance: real-device capture in portrait and landscape; system light/dark, 200% font, keyboard, TalkBack, clipping under round/squircle launcher masks. No APK/AAB in this task, so these visual checks remain pending.

## Proposed monetization (not implemented)
Keep existing local features free. If paid functionality is authorized later, favor a one-time optional upgrade; avoid an artificial subscription for offline utilities and never gate access to existing user data. No price or revenue forecast has been validated.

| App | Free baseline (implemented source) | Candidate optional premium |
| --- | --- | --- |
| SplitKit | Local group management and equal settlement | Unequal splits, expense categories and advanced reports |
| ShiftKit | Repeating shifts, presets and date overrides | Multiple schedules, custom shift types and calendar export |
| TeleprompterKit | Local scripts, speed, size, mirror, immersive reader | Per-script profiles, countdown cue and script import |
| QuoteKit | Quotation drafts, history, PDF export | Branded templates, business profiles and batch export |
| TournamentKit | Single elimination, byes, scores and round overview | Round robin, multiple events and printable brackets |

Do not add live ads, billing dependencies, price settings, analytics or network permissions in this source-only pass. The owner must authorize actual monetization separately.

## Store description drafts (Korean and English)
The following copy describes features present in source; verify actual behavior before submitting. Do not imply bank integration, tax invoice certification or guaranteed accuracy.

| App | Korean short description | English short description |
| --- | --- | --- |
| SplitKit | 모임 지출을 기록하고 누구에게 얼마를 보낼지 간편하게 정산하세요. | Track group expenses and calculate who owes whom, offline. |
| ShiftKit | 반복 교대근무와 날짜별 변경을 달력으로 한눈에 확인하세요. | Plan repeating shifts and edit individual days in an offline calendar. |
| TeleprompterKit | 대본을 저장하고 속도와 글자 크기를 조절해 전체화면으로 읽으세요. | Save scripts and read with adjustable scrolling, text size and mirroring. |
| QuoteKit | 견적 품목과 금액을 계산하고 이력을 관리하며 PDF로 저장하세요. | Create quotations, calculate totals, save history and export PDFs. |
| TournamentKit | 대진표를 만들고 경기 점수와 승자 진출을 관리하세요. | Create elimination brackets, enter scores and track winners offline. |

Japanese store copy, actual screenshots, full descriptions, final graphics, data safety review and store metadata acceptance are still pending. No Play Console or Fastlane publication was performed.

## Local backup/restore (all five source implementations complete)
Use explicit user-selected Android document picker destinations, without broad storage permissions. Versioned JSON envelope with app ID and schema version; bounded input size and validated field limits. Preview import summary, ask before replacing current data, restore atomically, preserve current data on invalid input and offer an explicit export first. Never auto-upload, never include credentials. Existing system automatic backup remains off. Tests must cover legacy formats, wrong app, malformed/oversized content, partial writes, cancellation and round-trip. Each app owns its own schema. User should know that a selected document provider may store exported data externally.

All five apps use shared BackupStreams/LocalBackup with app-owned validated schemas; four use the reusable BackupUi controller. SplitKit retains its initial backup UI implementation. Device and storage-provider QA remain pending. Source-only tests do not establish Android runtime behavior.

Backup scope: ShiftKit anchor, cycle and day overrides; TeleprompterKit script library and reader settings; QuoteKit draft and quotation history; TournamentKit active event and result/score history. Import is replacement, not merge. No automated cloud synchronization or new storage permission. Failed preference commit attempts rollback; durable rollback cannot be guaranteed on disk failure. Android parser, document provider, device lifecycle and actual restore tests remain required.

## Differentiation implementation status
SplitKit custom allocations/categories, ShiftKit multi-schedule, TeleprompterKit TXT import/countdown, QuoteKit supplier profile/PDF color styles and TournamentKit multi-event/round robin are source-implemented. These features are free in development; no billing or release enablement. All five export v2 backups and accept v1; Android migration and document-provider verification remain pending. Tournament league is limited to 16 entrants and 20 saved events, shift schedules to five, scripts to 50, supplier profile to one. PDF styles share a layout and differ in color treatment.
