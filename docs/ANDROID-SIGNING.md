# First AAB signing (separate from Play upload)

No production keys are generated or stored by this repository. Google Play App Signing and owner-managed upload keys are recommended. Use separate, securely backed-up upload keys by default. PhotoKit, UnitKit and PassportKit share one upload key in the sign-only AAB workflow. Never send keys or passwords in chat or commit them.

## Manual workflow
The sign-only workflow is disabled unless the owner creates the repository variable FACTORY_ENABLE_AAB_SIGNING=true, selects main, chooses one registered Android app, and explicitly confirms owner-approved. Use the environment listed below, restrict it to main, and configure the four environment secrets ANDROID_KEYSTORE_BASE64, ANDROID_STORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD. Configure required reviewers if available. Never use repository-wide signing secrets. Build and tests run in a separate job with no keys. The signing job downloads the unsigned bundle and signs and verifies it. It never contacts Play.

| Selected app | GitHub environment |
| --- | --- |
| `photokit`, `unitkit` or `passportkit` | `signing-passportkit` |
| Any other registered Android app | `signing-APP_ID` with its own app ID |

For PhotoKit, select `photokit` and leave `passport-ads` off. For UnitKit, select `unitkit` and leave `passport-ads` off. No key copying or separate `signing-unitkit` environment is needed. Only the credentials are shared. The package, bundle and artifact remain specific to the selected app. APK signing and Play publishing are unchanged.

Before updating an existing Play app, compare its registered upload certificate SHA-256 with the shared upload certificate. If they differ, stop and resolve the upload key registration before submission. Keep Play app signing keys separate. Coordinate rotation or compromise response for both apps.

**Public repository warning:** GitHub Actions artifacts may be accessible to other GitHub users. The signed AAB does not contain the private signing key, but can reveal unreleased code. Do not enable this workflow unless you accept public artifact visibility; use a private signing repository or local signing otherwise. Artifacts expire after one day. Store the approved signed bundle securely. No credentials, private keys or key files are uploaded.

## Local alternative
Build using node scripts/build-app.mjs APP_ID. Set the four environment variables ANDROID_KEYSTORE_PATH, ANDROID_KEY_ALIAS, ANDROID_STORE_PASSWORD, ANDROID_KEY_PASSWORD locally without exposing their values. Run node scripts/sign-aab.mjs APP_ID /absolute/path/outside/repository/APP_ID-release.aab. The script rejects pre-signed input and verifies the resulting signature. It cannot verify Play registration or upload-key acceptance; that is a separate owner action.

Actual signing, release upload, ads and analytics remain disabled until the owner authorizes them and configures the required credentials.
