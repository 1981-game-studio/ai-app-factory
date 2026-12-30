# PhotoKit 1.1.0

Compress, resize and convert photos; batch ZIP export.

- Android 11+, Korean, English and Japanese.
- Select up to 20 images using the system document picker. Exclude a selected photo from the queue without deleting the original.
- Inspect original file size when the selected document provider supplies it.
- Six quick output presets (100 KB, 500 KB, 2048 px, high quality JPEG, PNG and WebP) and custom output format, dimensions and quality.
- JPEG target limits are applied to each image; a batch is exported as a ZIP archive. Temporary outputs use private cache.

Normal builds have no network permissions, analytics, live advertising or billing. The app does not transfer selected photos. App information provides a local data-handling notice. The public privacy policy, store assets and production ads configuration must be prepared before a Google Play release.

The isolated test profile uses only Google sample ads and UMP (`gradle -PfactoryTestAds=true :app:assembleDebug :app:lintDebug`). Its package is `com.factory.photokit.adtest`, and release variants are disabled in this profile. No PhotoKit production AdMob IDs are configured. Standard builds remain free of the advertising SDK.

GitHub Actions build/lint and real-device testing are required. Verify the system picker, large JPEG/PNG/WebP photos, preview scrolling, 20-photo ZIP export, cancellation, failed save, rotation and dark mode on device before signing or publication.
