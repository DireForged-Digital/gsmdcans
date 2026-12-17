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
