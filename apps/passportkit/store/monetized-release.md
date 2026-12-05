# PassportKit monetized release — pending verification

Owner supplied the production AdMob application and banner IDs. The opt-in build uses `-PfactoryPassportAds=true`; debug uses Google sample IDs and the separate package `com.factory.passportkit.bannerpreview`. Release uses the approved production IDs. Normal builds remain offline. The sign-only workflow exposes a PassportKit ads option; store publication is not enabled.

Only the photo-selection screen with no loaded image can request or show a banner; no banner is shown while editing, capturing or exporting. UMP refresh and any required form must succeed before ad requests. No photo, URI, image bytes or photo-derived data is passed to advertising APIs. No AD_ID permission is requested by the app variant. The ads SDK may nonetheless process other data. Do not use the old offline-only privacy declaration for the monetized build.

Before upload: verify merged permissions and 16 KB native library compatibility, real-device consent and preview behavior, final SDK data disclosures, privacy policy and developer contact, AdMob app-ads.txt, Play ads declaration and app content requirements. No real ad clicks during testing. Release is not approved for Play publication by this change.
