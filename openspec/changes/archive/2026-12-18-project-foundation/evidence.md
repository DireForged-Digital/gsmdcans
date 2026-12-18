# Evidence

Each check, seen failing on a bad example, then passing after the revert.

## Types (task 3.2)

Bad example: `const count: number = 'three';` added to `App.tsx`.

```text
$ pnpm typecheck
$ tsc --noEmit
App.tsx(4,7): error TS2322: Type 'string' is not assignable to type 'number'.
[ELIFECYCLE] Command failed with exit code 2.
```

After revert: `pnpm typecheck` exits 0.

## Lint (task 4.3)

Each bad example was a temporary `lint-proof.ts` in the repo root, checked with `pnpm lint`, then deleted. Every run ended with `[ELIFECYCLE] Command failed with exit code 1.` After the last one, `pnpm lint` exits 0.

| Layer | Bad example | Rule that failed |
|---|---|---|
| Base | `const unused = 1;` never read | `@typescript-eslint/no-unused-vars`, `sonarjs/no-unused-vars` |
| Type-aware | `save();` where `save` is async and not awaited | `@typescript-eslint/no-floating-promises` |
| Limits | A function with 65 lines | `max-lines-per-function`: "too many lines (65). Maximum allowed is 60" |
| Code smells | `if` and `else` with identical bodies | `sonarjs/no-all-duplicated-branches` |
| Doc comments | Exported function with no doc comment | `jsdoc/require-jsdoc`: "Missing JSDoc comment" |
| Suppressions | `// eslint-disable-next-line no-var` with no reason | `@eslint-community/eslint-comments/require-description` |

Some runs also reported `jsdoc/require-returns`, because the proof functions had a doc comment without `@returns`.

## Formatting (task 5.2)

Bad example: a temporary `lint-proof.ts` with one line indented by six spaces.

```text
$ pnpm lint
lint-proof.ts
  3:1  error  Delete `······`  prettier/prettier
✖ 1 problem (1 error, 0 warnings)
[ELIFECYCLE] Command failed with exit code 1.
```

After deleting the file: `pnpm lint` exits 0.

## Commit hook formats before the secrets scan (task 5.4)

On a scratch branch, never pushed, then deleted. Staged `export const proof   =   {a:1,b:"two"}` (39 bytes).

First attempt, with lefthook's `stage_fixed: true`: the commit was formatted, but betterleaks reported `scanned ~39 bytes`, the unformatted version. A control commit of the already-formatted 41-byte text reported `scanned ~41 bytes`. So `stage_fixed` re-stages only after all jobs finish, even with `piped: true`.

Fix: the `format` job re-stages itself (`... && git add {staged_files}`), and `stage_fixed` is removed.

After the fix:

```text
│ format
  hook-proof.ts
│ secrets
  INF scanned ~41 bytes (41 bytes)
  INF no leaks found
✓ 2 passed
```

Committed content: `export const proof = { a: 1, b: 'two' };`

## Empty test suite fails (task 6.1)

`jest-expo`'s preset sets `passWithNoTests: true`, so at first `pnpm test` printed "No tests found, exiting with code 0" and passed. After setting `"passWithNoTests": false` in the `jest` config, `pnpm test` with no tests exits 1.

## App variants side by side (6.4)

Bad example: `APP_VARIANT=production pnpm ios` with plain `expo run:ios` reused the dev `ios/` folder. It built with `digital.direforged.gsmdcans.dev` and replaced the dev app: one app installed.

After `scripts/native.sh`:

|Run|Output starts with|Marker|Native id|
|---|---|---|---|
|`APP_VARIANT=production pnpm ios`|`Clearing ios`|`production`|`digital.direforged.gsmdcans`|
|`pnpm ios` (back to dev)|`Clearing ios`|`development`|`digital.direforged.gsmdcans.dev`|
|`APP_VARIANT=production pnpm android`|`Clearing android`|`production`|`digital.direforged.gsmdcans`|

- iPhone Duo (`simctl listapps`) and Pixel_10 (`pm list packages`) each have both `digital.direforged.gsmdcans` and `digital.direforged.gsmdcans.dev` installed.
- `git status` shows no `android/` or `ios/`.

## Failing test (6.5)

Bad example: a throwaway `src/proof.test.ts` with `expect(1).toBe(2)`.

- `pnpm test`: `Expected: 2, Received: 1` at `src/proof.test.ts:2:13`. Tests: 1 failed, 8 passed. Exit 1.
- After deleting the file: 8 passed, exit 0.

## Firestore rules tests (7.2)

Red: `firestore.rules` set to `allow read, write: if true;`, then `pnpm jest --config firestore-tests/jest.config.js` inside the emulator. Tests: 6 failed, 6 total, each with "Received promise resolved instead of rejected". Exit 1.

Green: rule back to `if false`. `pnpm test:rules`: 6 passed, exit 0. `java -version` afterwards still prints 17.

## Rules check fails on an open rule (7.3)

Bad example: `firestore.rules` set to `allow read, write: if true;`.

- `pnpm test:rules`: 6 failed, 6 total, each "Received promise resolved instead of rejected". firebase-tools reports `Script "jest --config firestore-tests/jest.config.js" exited with code 1`. Exit 1.
- Reverted to `if false`: 6 passed, exit 0.

So `emulators:exec` passes Jest's failure through, and CI's `rules` job will go red on an open rule.

## Local check budget (8.1)

`pnpm check` (typecheck, lint, test, test:rules), warm machine and warm lint cache: ~7 s (developer's second run), 9 s (Claude's run). Budget is 90 s, so `test:rules` stays in the local check.

## Commit hook blocks a secret (9.1)

Bad example: an untracked `leak-probe.txt` with a random, made-up token in GitHub PAT format (`ghp_` + 36 characters) on line 2. Only that file staged.

- `git commit`: lefthook `format` passed, `secrets` failed. betterleaks rule `github-pat`, confidence high, `path ... leak-probe.txt`, line `2 │ token = "REDACTED"`. Commit exit 1, `HEAD` unchanged.
- Hook output held 0 unredacted tokens. File unstaged and deleted.

## Secrets and personal details before going public (9.2)

- `betterleaks git --log-opts="--all" --redact`: 3 commits on `main` and `project-foundation`, "no leaks found", exit 0.
- `betterleaks dir` over every file `git ls-files -co --exclude-standard` lists (tracked plus untracked, not ignored): 58 files, "no leaks found", exit 0.
- Personal details: no email addresses or phone numbers in those files. `coverage/` held absolute paths with the local username, and it wasn't ignored. Added `coverage/` to `.gitignore`.
- Commit metadata uses a GitHub noreply email.

## Workflows and Dependabot config (10.1–10.3)

- `actionlint` 1.7.12 (run through `mise exec`, not added to the repo) on `ci.yml` and `dependency-review.yml`: exit 0. `prettier --check .github`: clean.
- betterleaks 1.10.1 linux x64 archive matches the pinned SHA-256 and holds the `betterleaks` binary at its root.
- First real runs and Dependabot's config check come after the push (11.4, 12.x).

## Commits (10.4)

Six conventional commits on `project-foundation`: scaffold, lint and Prettier, app variants, Firestore rules, CI, docs. Lefthook ran `format` then `secrets` on each, all passed. On the final commit, `pnpm check` exit 0 (8 unit tests, 6 rules tests) and `betterleaks git --log-opts="--all"` found no leaks.

## Public repo (11.1)

An earlier `DireForged-Digital/gsmdcans` held one unrelated placeholder commit (an 11-byte README), with secret scanning and push protection off. Deleted and recreated empty, so settings land before code and `main` never needs a force push.

`gh repo view --json visibility,isEmpty`: `PUBLIC`, `isEmpty: true`. `origin` is `https://github.com/DireForged-Digital/gsmdcans.git`.

## Security settings (11.2)

`security_and_analysis` read back: `secret_scanning` enabled, `secret_scanning_push_protection` enabled, `dependabot_security_updates` enabled. `vulnerability-alerts`: enabled. `automated-security-fixes`: `{"enabled":true,"paused":false}`. The temporary `delete_repo` token scope is removed.

## Actions settings (11.3)

`actions/permissions`: `{"enabled":true,"allowed_actions":"all","sha_pinning_required":true}`. `actions/permissions/workflow`: `{"default_workflow_permissions":"read","can_approve_pull_request_reviews":false}`. Set on the repo, not only inherited from the org.

## First push and PR checks (11.4)

PR #1, `project-foundation` → `main`, not a draft.

- First run: `dependency-review` failed on a real bad example: 21 high advisories in `tar@7.5.24`, pulled in by `firebase-tools@15.40.0`. The other five passed.
- Fix: `firebase-tools` 16.0.0 (`tar` 8.1.9), with a time-boxed `minimumReleaseAgeExclude` and a CONSTRAINTS.md exception, since 16.0.0 was under a day old.
- Second run: all pass. Exact check names: `types`, `lint`, `test`, `rules`, `secrets`, `dependency-review`. Dependabot's config check (`.github/dependabot.yml`) also passed, which covers 10.3.

## Main ruleset (11.5)

Ruleset `main` (id 29775691) read back: `enforcement: active`, target `~DEFAULT_BRANCH`, `bypass_actors: []`. Rules: `deletion`, `non_fast_forward`, `pull_request` (0 approvals, since GitHub blocks self-approval), `required_status_checks` with `types`, `lint`, `test`, `rules`, `secrets`, `dependency-review`, each tied to GitHub Actions (`integration_id` 15368). `rules/branches/main` returns the same four rule types.

## CI checks fail and block on GitHub (12.1)

One PR per bad example, opened as a draft against `main`, then marked ready to read the merge state. Each failed only its matching job, and `mergeStateStatus` was `BLOCKED`.

|PR|Bad example|Failed job|Failure|
|---|---|---|---|
|[#2](https://github.com/DireForged-Digital/gsmdcans/pull/2)|`const count: number = 'not a number'`|`types`|`error TS2322: Type 'string' is not assignable to type 'number'`|
|[#3](https://github.com/DireForged-Digital/gsmdcans/pull/3)|unused variable|`lint`|`'unused' is assigned a value but never used  @typescript-eslint/no-unused-vars`|
|[#4](https://github.com/DireForged-Digital/gsmdcans/pull/4)|extra spaces, committed through the API so the hook couldn't format it|`lint`|`Delete '·····'  prettier/prettier`|
|[#5](https://github.com/DireForged-Digital/gsmdcans/pull/5)|`expect(1).toBe(2)`|`test`|`Expected: 2, Received: 1`|
|[#6](https://github.com/DireForged-Digital/gsmdcans/pull/6)|`allow read, write: if true;`|`rules`|`Received promise resolved instead of rejected` (×6)|

All closed, branches deleted.

## Dependency review blocks (12.3)

[#7](https://github.com/DireForged-Digital/gsmdcans/pull/7) added `lodash@4.17.20` to the lockfile. `dependency-review` failed: "lodash@4.17.20 – Command Injection in lodash (high severity)" (GHSA-35jh-r3h4-6jhm) and a second high advisory. Every other check passed. `mergeStateStatus`: `BLOCKED`. Closed, branch deleted.

## Actions must be pinned to a SHA (12.4)

[#8](https://github.com/DireForged-Digital/gsmdcans/pull/8) added a workflow using `actions/checkout@v7`. The job failed at "Set up job" in 2 s: "The action actions/checkout@v7 is not allowed in DireForged-Digital/gsmdcans because all actions must be pinned to a full-length commit SHA." Closed, branch deleted.

## Direct push to main rejected (12.5)

`git push origin HEAD:main` with a harmless commit on top of `origin/main`: `GH013: Repository rule violations`, "Changes must be made through a pull request", "6 of 6 required status checks are expected", `! [remote rejected]`, exit 1. Remote `main` unchanged (`50911cc6`). Local commit dropped with its worktree.

## CI catches a secret the hook never saw (12.2)

[#9](https://github.com/DireForged-Digital/gsmdcans/pull/9): a made-up key added through GitHub's web editor, so no local hook ran. Push protection let it through, as expected for a generic key with no provider format, and raised no alert.

- `secrets` failed: rule `generic-api-key`, `path .... src/src/proof-secret.ts`, line `2 │ export const API_KEY = "REDACTED";`, "leaks found: 1". The raw value appears 0 times in the log.
- `lint` also failed, on the same file's formatting. Every other check passed.
- `mergeStateStatus`: `BLOCKED`. Closed, branch deleted.

## Break-glass works and is recorded (12.6)

The steps are in a local, gitignored note, not in this repo.

- Off: the ruleset read back `enforcement: disabled`, and `main` had no rules (`[]`).
- On, one second later: `enforcement: active`, and `main` had `deletion`, `non_fast_forward`, `pull_request`, `required_status_checks` again.
- The ruleset's version history records both changes, by a user: v63360441 `disabled` at 13:55:39, v63360445 `active` at 13:55:40 (EST), after v63233159, the creation.
- An earlier attempt left no version in the history, so a switch is only counted once the history shows it.
- After re-enabling, a direct push to `main` was rejected again: `GH013`, "Changes must be made through a pull request", "6 of 6 required status checks are expected". Remote `main` unchanged.

## Review fixes before merge

Findings from the code and security review subagents. Each fix was checked against a bad example.

- **Lint covered only `src/`, `app/` and `components/`.** `pnpm lint` is now `expo lint .`. A throwaway unused variable in the root and in `firestore-tests/` gave 2 `no-unused-vars` errors, exit 1. Files removed, exit 0. `coverage/` added to ESLint's ignores.
- **An empty `APP_VARIANT` reached `prebuild --clean`.** `scripts/native.sh` now stops first: `APP_VARIANT= sh scripts/native.sh ios` prints "APP_VARIANT is empty…", exit 1. A missing or unknown platform prints the usage line, exit 1. `resolveVariant('')` already threw; a new test guards it, and it fails when `??` is swapped for `||` (1 failed, 8 passed), then passes once restored.
- **A committed ignore file could hide a secret from CI.** In a scratch repo, a `.betterleaksignore` holding the finding's fingerprint turned exit 1 into exit 0, even with `-i /dev/null`, `-i <empty folder>` or `-i <missing file>`. The `secrets` job now fails if `.betterleaksignore` or `.gitleaksignore` exists: with the file present the guard exits 1; without it the guard exits 0 and the scan exits 1.
- **Rules tests missed signed-out writes, queries and other collections.** 4 tests added. Against rules with four holes (`list` on `events`, signed-out writes on `events`, a collection-group `list` on `attendees`, owner access on `users/{uid}`), exactly the 4 new tests failed and the 6 old ones passed. Restored `firestore.rules`: 10 of 10 pass.
- **Doc nits.** design.md says five jobs. CONSTRAINTS says `pnpm typecheck` and marks CodeQL as planned for group 13. Duplicate `.gitignore` line removed.

`pnpm check` exit 0. `openspec validate project-foundation --strict` passes.

## Foundation PR merged (12.7)

[#1](https://github.com/DireForged-Digital/gsmdcans/pull/1) merged through the ruleset as a squash, `4fda86e0`. Its description links this file instead of copying it as a checklist, to keep one source of truth (changed when the PR template was refined). CI on `main` after the merge: `completed success`.

## CodeQL default setup (13.1)

Turned on through `gh api` with `query_suite=default` and languages `javascript-typescript` and `actions`. First scan on `main`: run 50148989848, `completed success`. Analyses stored for both languages on `refs/heads/main`, 0 results each. The next PR (#15) was scanned too: both analyses on `refs/pull/15/head`, 0 results.

## Code scanning rule on `main` (13.2)

Added to ruleset 29775691 by reading the rules, appending one, and writing them all back. Read back: `enforcement: active`, 0 bypass actors, rules `deletion`, `non_fast_forward`, `pull_request`, `required_status_checks`, `code_scanning`. The new rule: tool `CodeQL`, `security_alerts_threshold: high_or_higher`, `alerts_threshold: errors`. The 6 required checks are unchanged. Ruleset history: version 63378645 at 15:51:06 EST.

## Code scanning blocks injection (13.3)

[#17](https://github.com/DireForged-Digital/gsmdcans/pull/17), a draft, in two steps:

- **First version:** the URL hash written into a `<script>` element's `text`. Types, lint and tests passed. CodeQL ran and reported nothing, and the PR was `CLEAN`. CodeQL's default suite doesn't treat that pattern as code injection, so it's a known gap.
- **Second version:** `eval(window.location.hash.slice(1))`. Lint already blocks `eval` (`sonarjs/code-eval`), so the proof branch turned that rule off in `eslint.config.js` to leave code scanning as the only gate. CodeQL reported alert 1, `js/code-injection`, **critical**, at `src/proof/run-from-url.ts:7`. The `CodeQL` check failed. All 6 required checks passed. `mergeStateStatus` was `BLOCKED`.

Closed, branch deleted.

## Review threads must be resolved (14.3)

`required_review_thread_resolution: true` set on the `pull_request` rule of ruleset 29775691, by reading the rules and writing them all back. Read back: `enforcement: active`, 0 bypass actors, the same 5 rule types, the same 6 required checks, CodeQL at `high_or_higher`. Ruleset history: version 63384705 at 16:36:34 EST.

## Close-out docs merged through the ruleset (14.1, 14.2)

[#19](https://github.com/DireForged-Digital/gsmdcans/pull/19) merged as `32edfdfd`, after both reviews ran in subagents (0 Important each) and all required checks passed. `rumdl check .` passed. GitHub's community profile lists `.github/pull_request_template.md` as the repo's pull request template, so new PRs opened on GitHub start from it.

## Release-age exception removed

On 2026-12-17, removing `minimumReleaseAgeExclude: firebase-tools@16.0.0` before the deadline failed with `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`, so the exception stayed. On 2026-12-18 20:01 UTC, after the deadline, it was removed from `pnpm-workspace.yaml` and from the Exceptions table: `pnpm install --frozen-lockfile` printed "Lockfile passes supply-chain policies", the lockfile was unchanged, and `pnpm check` passed. No exceptions remain.
