# PDFKit 1.0.2

Merge, extract and render PDF pages; rasterized PDF export.

Android 11+, English, Korean and Japanese. No billing, signing or publication. Development release; GitHub Actions build/lint and real-device testing required. User-selected files only. See the app for limits and unsupported capabilities.

The app uses the shared Kit design with localized, accessible previews. PDFKit previews the first document for merges and offers a paginated thumbnail range picker for extraction and JPG export; output remains rasterized.

Standard debug builds stay offline and ad-free. The optional factoryTestAds build uses the separate com.factory.pdfkit.adtest package with a Google sample banner and network access for consent and ads. PDF processing stays local. No revenue or release builds in this mode. See docs/ADMOB-TEST.md for consent and device checks.

Release uses one adaptive AdMob banner after UMP permission checks. Ads use network access and may use advertising identifiers. No PDF content or names are supplied to ad requests. Review privacy disclosures, consent settings, Play data safety and advertising ID declarations before distribution.

User screenshots and screen recording are allowed. Android 13+ hides document previews in Recents. Use sample content when sharing screens.

The home screen opens https://1981-game-studio.github.io/pdfkit-privacy.html in the browser with a Korean, English or Japanese section anchor.
