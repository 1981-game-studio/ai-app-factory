# Factory Android publishing — staged onboarding

First PassportKit release is manual in Play Console after sign-only AAB verification. Do not turn on publishing before first upload, policy completion and explicit approval.

## First release (PassportKit)
1. Sign-only workflow on main: app=passportkit, passport-ads=true, owner-approved=true; verify the signed AAB and retain securely. Confirm version code and package ID against Play Console.
2. Complete final privacy policy, data safety, ads disclosure, audience/content rating, support details, actual screenshots and account testing requirements.
3. Upload signed AAB to internal testing; verify install and consent/advertising behavior. Complete closed testing or production access requirements as applicable.

## Later apps and updates
- Set up Google Play Developer API in an owner-controlled Google Cloud project and service account, then grant only necessary app-level Play Console permissions. Prefer workload identity federation; restrict claims to this repository and approved branch/environment. Never paste service credentials into chat.
- Configure repository variables GOOGLE_WORKLOAD_IDENTITY_PROVIDER and GOOGLE_PLAY_SERVICE_ACCOUNT, and the appropriate protected play environment. The current publishing workflow expects signing secrets in its play-track environment; keep per-app key isolation in mind before enabling more apps. Do not assume sign-only environment secrets are automatically available.
- For PassportKit, once the ad-supported release is verified and the final HTTPS policy is available, set the registry monetization.ads=true and releaseConfiguration.androidProfile="passport-ads" together. The publishing script refuses mismatched profiles. Other current apps remain offline. No production-enabled setting or registry privacy declaration is changed by this preparation.
- Keep releaseConfiguration.enabled=false and FACTORY_ENABLE_PLAY_PUBLISH disabled until approved. Dry-run using node scripts/deploy-app.mjs passportkit --track internal. Inspect profile, version code and enabled state; no credentials required.
- After owner approval and API setup, enable app release and repository publish variable, use the internal track first and verify Play result. Increase version code for new bundles. Production requires separate approval; automated publishing remains off until then.

Known limitations: first Play listing creation and account-specific policy/testing steps require console interaction. Existing Fastlane integration has not yet been authenticated against the owner's account. Workload identity compatibility with installed Fastlane version must be verified before enabling publishing. Public signing artifacts expire; store approved bundles securely. Never expose keystore or service credentials in artifacts or logs.
