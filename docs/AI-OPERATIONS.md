# AI App Factory operations

## Start a task

Use the existing checkout of `sdchoi1981/ai-app-factory`, the requested baseline, and a dedicated branch for your changes. Read [AGENTS.md](../AGENTS.md) and the instructions for the selected app. UnitKit lives under `apps/unitkit`. GitHub Actions is the authoritative source of CI and downloadable artifact status.

Start the work from an owner prompt in a host session with repository access. The [orchestrator instructions](../agents/orchestrator.md) describe how to delegate to actual host subagents or work through the same roles in sequence. File-based role instructions are usable in an interactive session. Unattended task triggers and scheduling require a separately configured service.

A useful prompt identifies the app, the outcome, constraints and required evidence:

> Improve UnitKit's one-handed use, preserve the current conversions, verify accessibility and offline operation, open a PR and report the build and downloadable artifacts. Keep signing and publication out of scope.

## Run the work

1. Record the task scope and acceptance criteria with the planner and designer. Identify required tests, artifacts and permissions early.
2. Implement on the task branch. Perform reviewer, security and tester passes with the integrated change. Keep each role's evidence in the task record and attribute subagent results only when the role used an actual subagent.
3. Run the app's targeted checks from the repository root. Replace `unitkit` with the selected app ID for other apps.

   ```bash
   node scripts/test-app.mjs unitkit
   node scripts/build-app.mjs unitkit
   ```

4. Open or update the authorized PR. Record the PR URL and head SHA. Find the corresponding Actions run, inspect the required jobs and wait for their terminal conclusions. If access is blocked, record the denied operation and preserve the local work.
5. When a required test or CI job has an actionable failure, record its first meaningful error, fix the cause, and rerun the failing check plus affected checks. Use at most three repair attempts for the task. Count targeted corrections and deliberate reruns as attempts. Polling an existing run does not count as an attempt. Stop the repair loop early when a remaining failure depends on missing permissions, infrastructure or credentials.
6. On CI success, verify that the relevant artifacts exist in that run. Report the app ID, PR URL, commit, run and artifact links, the local versus CI results, and outstanding checks. If jobs are skipped or artifacts are absent, report those outcomes explicitly.

## Keep task evidence

Use the task's working notes or PR description for the evidence record. Include the app ID, branch, current head SHA, acceptance criteria, role assignments and results, exact commands with outcomes, and PR/Actions/artifact URLs. For each repair enter the attempt number, failing check, diagnosis, change or retry, and resulting check status. Keep secret values, personal data and unrelated project details out of this record.

| Workflow | Purpose |
| --- | --- |
| `validate-apps.yml` | Validate app manifests and layout |
| `test-apps.yml` | Run app tests |
| `build-android.yml` | Build Android development artifacts |
| `build-web.yml` | Build static web artifacts |
| `release-android.yml` | Explicit Android release preparation |
| `deploy-web.yml` | Explicit web deployment workflow |

From a GitHub-authenticated checkout, use the PR head to locate the matching runs and inspect their outputs:

```bash
head_sha=$(gh pr view "$pr_number" --json headRefOid --jq .headRefOid)
gh run list --commit "$head_sha" --event pull_request
gh run view "$run_id"
gh run download "$run_id" --dir "$download_dir"
```

Set `pr_number` to the selected PR, `run_id` to the matching run, and `download_dir` to the intended local artifact directory. UnitKit local outputs are under `apps/unitkit/app/build/outputs/`. Static web builds write `apps/<app-id>/dist/`. A successful registry job may select zero apps for a platform. Check the matrix and artifact list before reporting a build.

A local debug APK is for testing. An unsigned release AAB requires authorized signing before store submission. Keep store publication, production web deployment, release signing, domain purchases, paid services and live ad configuration within explicit owner authorization and the applicable workflow approval gates. Use only the authorized repository. Device smoke tests and store acceptance are separate from automated builds and lint.

## Historical UnitKit baseline

[Run 45940014820](https://github.com/sdchoi1981/ai-app-factory/actions/runs/45940014820) verified 94 conversions, Android lint and builds, APK signature verification, and artifact upload before the monorepo migration. Validate current changes on their own commit and look up their corresponding Actions artifacts.

## Changed-app CI policy

Automatic PR and push builds use the registry's changed-path selector: app directories and individual registry entries select their own app; declared shared packages select their consumers; shared scripts, templates and required-check workflow changes select all applicable apps. Build Android/web and test-ad workflow changes select the relevant platform. The always-present `Factory required checks` job still validates the whole registry and runs the factory test suite, then runs all existing app tests, builds, APK verification and AAB existence checks for the selected apps. Missing base history and manual runs conservatively select all applicable apps. A manual `app` selection still targets one registered app; test-ad selection additionally requires `testBannerPrepared`. No branch-protection or release policy changes.

## APK on-demand policy (owner decision, implementation pending)
Do not generate APKs on every change. Documentation-only changes require documentation validation; game logic changes require targeted unit/regression tests; web UI changes require relevant tests and web build. Android native or packaging changes require Android build validation. Generate downloadable debug APKs for explicit device-test requests or release candidates; generate test-ad APKs only for explicit ad verification. Release candidates retain full required validation.

Codex implementation task: inspect changed-path selector and Android/test-ad workflows plus Factory merge gate; implement scope-aware checks with an always-present required gate. Distinguish successful, intentionally not applicable, and failed checks; unknown paths or missing history must fail safe. Preserve branch protection, signing and release approvals. Add regression tests for docs-only, game logic, native, shared dependencies, explicit APK and test-ad requests. Verify exact PR head before merge. Until this implementation is verified, existing CI requirements remain in force. Do not cancel or bypass current required jobs.


## Mandatory Android release optimization

Owner decision (2027-01-01): all existing and newly scaffolded Android apps must enable R8 code optimization/obfuscation and resource shrinking in their release build, using `proguard-android-optimize.txt`. Debug remains unoptimized; the separate test-ad profile must remain debug-only. Keep only required reflective, JNI or JavaScript-interface entry points with narrow rules. Never disable obfuscation globally or blanket-keep an app or SDK. The registry validates the release configuration; the normal build and verify-only CLI both run R8 and require its mapping output before success. Verify-only does not request an APK/AAB; existing app-specific checks may still require a bundle. Do not separately upload or commit mapping.txt: keep the exact release mapping securely for crash deobfuscation, and treat any AAB with embedded mapping metadata accordingly. Published app updates still require the existing signing and store approval gates.
