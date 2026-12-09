# QuoteKit MVP

Single local quotation draft, up to 100 line items, integer quantity, exact minor-unit prices, user-defined tax rate and rounded tax, one currency per quotation, paginated A4 PDF via Android document picker. No customer upload, accounts or external SDK. Tax is a manual arithmetic input, not tax advice or an official tax invoice. ko/en/ja. Run `node test.mjs` from this directory; source-only, no APK/AAB. PDF rendering and device UI need verification.

## Quotation history and PDF layout
Save up to 50 independent snapshots; restore or delete with explicit confirmation. Draft storage remains compatible. PDF adds branded header/footer, alternating blocks and highlighted total while retaining pagination. Android PDF rendering and document-provider QA pending.

## Local backup and restore
Explicit unencrypted JSON document export/import via shared BackupUi and LocalBackup. All stored records are validated before replacement, with preview count and confirmation. No new permissions; Android picker and restore integration remain unverified. No APK/AAB.
