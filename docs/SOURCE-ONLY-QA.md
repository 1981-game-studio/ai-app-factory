# Source-only development and QA

Scope: SplitKit, ShiftKit, TeleprompterKit, QuoteKit and TournamentKit. Owner requested no APK/AAB build. Use feature/new-apps-integration-source, without a PR or main merge while existing workflows automatically build Android packages.

From a checkout of this branch, with Node 22 and JDK 17:

```sh
node scripts/source-qa.mjs
node scripts/source-qa.mjs shiftkit
node scripts/source-qa.mjs --static-only
node --test dashboard/build.test.mjs
```

The source QA script validates the registry, app configuration, declared privacy, permissions, string keys and Java string references, then compiles only explicitly listed pure Java classes and tests into a temporary directory. It removes temporary classes and fails on any failed check. It never calls Gradle, executes arbitrary app test scripts, starts Android, or produces APK/AAB. Static-only mode explicitly skips JVM tests. The dashboard tests are Node-only.

Dashboard search, platform, status and release-setting filters work together. Same-version CI records are historical evidence, not proof of current-commit validation, and missing records remain unknown. Release enabled is a configuration setting, not proof of publication.

This is not an Android build or a real-device QA pass. Android compilation, accessibility, screenshots, PDF rendering, actual storage and lifecycle behavior remain separately required before testing/release status is advanced. Existing CI and branch protection policies remain unchanged. Do not trigger PR or main automation while the no-package-build constraint applies.
