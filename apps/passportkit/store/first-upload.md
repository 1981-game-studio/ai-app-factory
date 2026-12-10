# PassportKit first upload handoff

Signed artifact verified by GitHub Actions run 47545610965, attempt 2: https://github.com/sdchoi1981/ai-app-factory/actions/runs/47545610965/artifacts/15943642268 . Expires 2026-12-07 02:12:59 KST. Package com.factory.passportkit, version 1.5.3 (10). Owner reported test banner visible; production ad delivery and Play acceptance not verified.

1. Download and unzip the signed artifact. In Play Console create PassportKit (app, free) and upload the signed AAB to an internal test release. Use the existing upload key and Google Play App Signing.
2. Copy ko-KR/en-US listing text from store/metadata. Add actual store screenshots and artwork; do not disable secure window just to capture private photos. Contact: sdchoi1981@gmail.com. Developer site: https://sdchoi1981.github.io/ . The privacy page is still a review draft, not the final submission policy. Finalize it after verifying SDK disclosures and release behavior.
3. Confirm ads, Data safety, audience and content rating against actual build. Account-specific testing and review remain mandatory as applicable.
4. Enable Google Play Developer API and app-scoped service account access before subsequent Fastlane uploads. See docs/PLAY-AUTOMATION-ONBOARDING.md when merged. Do not enable publishing before review and authorization.

No Play upload or automatic production publication was performed. Fastlane requires at least one manual initial upload: https://docs.fastlane.tools/actions/supply/ .

## 2026-12-10 first-release restart

Owner reports developer identity verification complete and requests launch. Historical code 10 signed artifact expired December 7 (run artifact listing empty). Candidate code 11 (1.5.4) adds the in-app privacy link. Use the existing signing-passportkit key, not a new key. After merge and validation, run Sign Android AAB only on main with app=passportkit, passport-ads=true, owner-approved=true; retain signed bundle securely. Do not upload standard unsigned/offline AAB or .bannerpreview/.adtest APK. Key access is not independently verified here; workflow dispatch and first Play upload require authorized interaction.

Submission: free app, Photography, Korean default, ads=yes, independent non-government photo utility. Existing bilingual metadata and actual screenshots with non-sensitive samples. Finalize public policy and verify SDK disclosures before data safety submission; do not reuse offline declaration. If personal account created after 2023-11-13, confirm applicable closed-test requirements in Console. No actual store upload performed.
