# PhotoKit 1.2.0 (3)

Compress, resize and convert photos; batch ZIP export.

- Android 11+, Korean, English and Japanese.
- Select up to 20 images using the system document picker. Exclude a selected photo from the queue without deleting the original.
- Inspect original file size when the selected document provider supplies it.
- Six quick output presets (100 KB, 500 KB, 2048 px, high quality JPEG, PNG and WebP) and custom output format, dimensions and quality.
- JPEG target limits are applied to each image; a batch is exported as a ZIP archive. Temporary outputs use private cache.

## Build profiles

- Ordinary debug: offline photo processing without advertising or network permissions.
- Separate test ads: `gradle -PfactoryTestAds=true :app:assembleDebug :app:lintDebug`. Uses `com.factory.photokit.adtest`, Google sample ads and UMP. Release variants are disabled in this profile.
- Ordinary release: approved PhotoKit-specific AdMob app/banner IDs, one bottom adaptive banner, UMP, R8 minification and resource shrinking. No separate analytics SDK. Ads are not requested when consent checking fails or ads are not allowed. Banner is hidden during processing, keyboard use, or while the activity is inactive. No interstitial ads.
- Standard gate: `node scripts/test-app.mjs photokit` plus `node scripts/build-app.mjs photokit --verify-only`. Includes release lint and R8 mapping verification. No Play publishing is enabled.

Selected photos and conversion outputs are not sent to the advertising SDK. The app information screen explains release/debug/test data handling in Korean, English and Japanese. Public policy: https://1981-game-studio.github.io/photokit-privacy.html. See [policy text](store/privacy-policy.md) and [data safety review](store/data-safety-review.md).

## Release checks

GitHub Actions build/lint and real-device testing are required. Verify the system picker, large JPEG/PNG/WebP photos, preview scrolling, 20-photo ZIP export, cancellation, failed save, rotation, dark mode, UMP options and sample-ad behavior on a test device before signing or publication. Before Play submission, check the public policy URL, app-ads.txt, Play data safety, actual package/version/permissions, and current screenshots and store description.
