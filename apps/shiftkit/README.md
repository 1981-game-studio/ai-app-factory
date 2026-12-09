# ShiftKit MVP

Offline recurring shift calendar (1900–2100). Customize a 1–60 day D/E/N/O pattern and start date, navigate months, view shift counts and save settings locally. Supports Korean, English and Japanese. No calendar permissions, notifications, per-day overrides, ads or network. Source-only development: run `node test.mjs` in this directory; do not generate APK/AAB without separate authorization. Device UI validation remains pending.

## Individual shifts
Five reusable pattern presets and date-specific changes, saved separately from the repeating pattern. Tap a date to override or restore it. Monthly totals and today use effective shifts; changing the base cycle preserves date-specific overrides. Device interaction and persistence checks remain pending.

## Local backup and restore
Explicit unencrypted JSON document export/import via shared BackupUi and LocalBackup, with app-specific validation, preview count, confirmation and preference commit before live state replacement. No new permissions; Android picker/restore integration remains unverified. No APK/AAB.
