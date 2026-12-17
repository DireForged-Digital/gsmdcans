# Design

## Context

- Repo has docs, OpenSpec, a `.gitignore` and the betterleaks commit hook. No app code, no `package.json`, no remote.
- Local toolchain: Node 26, pnpm 12 and Java 17 from mise (global config), plus `gh`. No Firebase CLI. macOS's `/usr/libexec/java_home` doesn't see mise's JDKs.
- The Firestore emulator needs Java 21 or later in firebase-tools 15, and warns that firebase-tools 16 drops everything below 25. Firebase's install docs still say JDK 11+, but the CLI's check wins. Java 25 is LTS. React Native and Android Gradle Plugin 8.x builds expect Java 17.
- On a free personal account, secret scanning, push protection, CodeQL, dependency review and enforced rulesets only work on public repos. The repo is created public from the first push, so everything that can be proven locally is proven before that push.
- Requirements: `specs/data-access/spec.md`, `specs/repo-checks/spec.md`, `specs/app-environments/spec.md`.

## Goals / Non-Goals

**Goals:**

- Every check in the `CONSTRAINTS.md` table, except changed-lines coverage, runs and blocks.
- Each check is seen failing on a bad example, with the evidence written down.
- No real Firebase project, credentials or secrets are needed for any check.

**Non-Goals:**

- Real screens, navigation, Firebase app config or a linked Firebase project. Each variant gets its Firebase project in the first change that uses Firestore.
- Deploying Firestore rules.
- Changed-lines coverage in CI. Comes with the first feature change. The variant logic here is too small to need it.
- EAS, app signing, store setup.
- Native builds in CI. They take minutes and nothing native changes yet. They come with EAS.
- Accessibility and performance checks. Come with the first real screens.

## Decisions

### App: `create-expo-app` blank TypeScript template, latest stable SDK

Smallest Expo starting point that runs on Android, iOS and web. Turn on `strict` in `tsconfig.json` (the template extends `expo/tsconfig.base`).

- Alternative: default template with Expo Router and example screens. Rejected: adds screens and code we'd delete, and routing is a decision for the first real screen.

### Dependencies

Approving this plan approves this list. Versions are whatever the Expo SDK pins, or latest stable.

| Package | Why | Why not something we have |
|---|---|---|
| `expo`, `react`, `react-native`, `typescript`, `@types/react` | The app and its types | Template baseline |
| `react-dom`, `react-native-web`, `@expo/metro-runtime` | Web target | Expo's required web packages |
| `expo-dev-client` | Development builds instead of Expo Go | Expo Go ignores the app's ids, so variants can't install side by side, and it can't load native modules Expo Go doesn't ship |
| `eslint`, `eslint-config-expo` | Lint | What `expo lint` installs. Knows RN and Expo globals |
| `typescript-eslint` | Strict type-aware presets | Already installed by `eslint-config-expo`. Listed directly because pnpm only lets the config import listed packages |
| `eslint-plugin-sonarjs` | Code smells, duplicate branches, cognitive complexity | Core ESLint has none of these |
| `eslint-plugin-jsdoc` | Doc comments on exported code | Core ESLint dropped its JSDoc rules |
| `@eslint-community/eslint-plugin-eslint-comments` | Every `eslint-disable` needs a reason; unused ones fail | Backs the `CONSTRAINTS.md` suppression rule. Core ESLint only reports unused disables |
| `prettier`, `eslint-config-prettier`, `eslint-plugin-prettier` | Formatting, checked by lint, and turning off lint rules that fight it | Expo's lint guide installs all three |
| `jest`, `jest-expo`, `@types/jest`, `@react-native/jest-preset` | Unit test runner | Expo's documented runner. Handles RN transforms and platform files. `jest-expo` 58 requires the RN preset as a peer, pinned to the `react-native` version |
| `@types/node` | Types for `process.env` in `app.config.ts` | TypeScript 6.0 needs Node's types installed and listed; neither Expo nor Jest's types include them |
| `firebase` | Rules tests talk to the emulator through it | Already in the stack |
| `@firebase/rules-unit-testing` | Signed-in and signed-out test clients against the emulator | Firebase's own rules test library |
| `firebase` (dev) | Peer of `@firebase/rules-unit-testing` | Required by it; tests only for now |
| `firebase-tools` | Runs the Firestore emulator | Dev dependency, so local and CI use the same version from the lockfile instead of a global install |

Packages that need install scripts get approved one at a time in `allowBuilds`, only where the install fails or the tool breaks without them.

### Tests: two Jest configs

- `pnpm test`: `jest-expo` preset, runs `*.test.ts(x)` files outside `firestore-tests/`. Fails when no tests are found: `jest-expo` sets `passWithNoTests: true`, so our config sets it back to `false`. Config lives in `package.json`. The first test covers the variant logic in `app.config.ts`.
- `pnpm test:rules`: Node environment, runs `firestore-tests/**/*.test.ts` inside `firebase emulators:exec --only firestore`.
  - Config is `firestore-tests/jest.config.js` with the `jest-expo/node` preset: same Babel setup as `pnpm test`, no extra transform package.
  - Tests use the compat client that `context.firestore()` returns (`db.doc(path).get()`), not the modular `getDoc(doc(db, …))`. Mixing them trips `no-unsafe-class-instance-assignment`.
  - Denials are checked with Jest's `rejects.toMatchObject({ code: 'permission-denied' })`, not `assertFails`. Sonar counts it as an assertion, and any other error, such as `not-found`, fails the test.
  - `firebase` (JS SDK) is a dev dependency only as `rules-unit-testing`'s peer. The app's Firebase setup comes with the first feature.

Why two: rules tests need Node and a running emulator, unit tests need the RN preset and no emulator. Jest `projects` could merge them, but then `pnpm test` would need the emulator too.

- Alternative: Vitest. Rejected: Expo documents and supports Jest. Vitest with React Native needs extra transform setup.

### Lint: Expo base, made strict

One flat `eslint.config.js`, in this order:

1. `eslint-config-expo` (what `pnpm expo lint` sets up).
2. `typescript-eslint` `strictTypeChecked` and `stylisticTypeChecked`, with `projectService` for type info, on TS files only. No `tsconfigRootDir`: Expo's config gives `.js` files no Node globals, so `__dirname` fails lint in the config file. typescript-eslint finds `tsconfig.json` from where lint runs.
3. Core limits, following common strict TypeScript defaults: `complexity` 10, `max-params` 4, `max-depth` 4, `max-lines-per-function` 60, `max-lines` 300.
4. `sonarjs` recommended.
5. `jsdoc` TypeScript preset, requiring doc comments on exported code only (`publicOnly`). Types stay in TypeScript, not in JSDoc. Uses the `-error` preset, so `@param` and `@returns` are required too.
6. `eslint-comments`: `require-description`, `no-unused-disable`, `no-unlimited-disable`, `disable-enable-pair`.
7. `eslint-plugin-prettier/recommended` last. It runs Prettier as a lint rule and loads `eslint-config-prettier`, so no lint rule fights the formatter.

Also in our rules block: `react-hooks/exhaustive-deps` raised from warning to error. Expo's config already includes `eslint-plugin-react-hooks`, so it isn't a direct dependency.

Why these numbers: they're the common strict TypeScript defaults. `complexity` 10 is McCabe's original limit, 4 parameters pushes toward an options object, and 300 lines is ESLint's own `max-lines` default.

- Alternative: `eslint-plugin-unicorn`. Rejected: very opinionated (file names, `null` bans) and overlaps with sonarjs.

### Prettier: inside ESLint, plus commit hook

- Expo's default: `eslint-plugin-prettier` reports unformatted JS and TS as `prettier/prettier` lint errors. No separate format check or CI job.
- `pnpm format` runs `prettier --write .` for formatting by hand. Generated and vendored files go in `.prettierignore`, and so does `*.md`: Markdown belongs to `rumdl`, which lints it. Prettier would pad every table column, which `rumdl` accepts but which bloats diffs.
- `.prettierrc`: `singleQuote`, `printWidth` 100, `bracketSameLine`.
- `lefthook.yml` pre-commit becomes `piped: true` with a `format` job first (`prettier --write --ignore-unknown {staged_files} && git add {staged_files}`), then `secrets`. Piped so betterleaks scans the final staged content. The job re-stages itself because lefthook's `stage_fixed` only re-stages after all jobs finish, so betterleaks would scan the unformatted version.

Why inside ESLint: Expo's documented setup, one check instead of two.

- Alternative: a separate `prettier --check` job. Rejected: Expo's guide doesn't use it. It would also check JSON and YAML, which now only the commit hook formats.

### Development builds, built locally

- `expo-dev-client` added. `pnpm android` and `pnpm ios` run `scripts/native.sh`, which builds, installs and starts Metro with `expo run:<platform>`.
- `expo run` generates `android/` or `ios/` only when the folder is missing, and reuses it otherwise. A production build after a dev build kept the dev ids and replaced the dev app. So `scripts/native.sh` writes the variant it built to `<platform>/.app-variant` and runs `expo prebuild --clean --platform <platform>` first when that differs from `APP_VARIANT` or is missing. Same-variant runs skip the regenerate.
- `android/` and `ios/` are gitignored: Expo's continuous native generation. Native changes go through `app.config.ts` and config plugins, never hand edits.
- Gradle uses Java 17 from `mise.toml`.

Why local: Xcode and the Android SDK are already installed, and it needs no Expo account or access token, so no secret for a public repo.

- Alternative: EAS Build. Rejected for now: needs an Expo account and a token in CI. Comes with store builds.
- Alternative: Expo Go. Rejected: see the dependency table.
- Alternative: `prebuild --clean` on every run. Rejected: about a minute slower per iOS run for no gain when the variant hasn't changed.
- Alternative: a manual `prebuild:clean` script to run when switching. Rejected: relies on remembering, which is the failure it fixes.
- Alternative: `expo prebuild` without `--clean` on every run. Rejected: it only adds to native files, so removed settings, like an old URL scheme, stay behind.
- Alternative: commit `android/` and `ios/`. Rejected: generated files drift from `app.config.ts` and bloat every diff.

### App variants: `app.config.ts` reads `APP_VARIANT`

- `development` (default when unset) or `production`. Any other value throws, naming the allowed values.
- Each variant sets name, iOS `bundleIdentifier`, Android `package` and `scheme`. Dev adds `Dev` to the name and `.dev` to ids and scheme.
- Ids: production `digital.direforged.gsmdcans`, development `digital.direforged.gsmdcans.dev`, for both iOS and Android.
- `pnpm start` runs development. Production is `APP_VARIANT=production`, set on the `pnpm android` or `pnpm ios` command now, and by EAS build profiles later.
- The variant table lives in `src/config/variant.ts` as a pure function, `resolveVariant(value)`, unit-tested test-first. `app.config.ts` passes it `process.env.APP_VARIANT` and spreads `app.json`'s shared values, so only name, ids and scheme differ per variant. An empty `APP_VARIANT` is rejected, not treated as unset.
- `app.config.ts` imports `./src/config/variant.ts` with the extension, because Expo loads it through Node's TypeScript support, which needs exact paths. `tsconfig.json` sets `allowImportingTsExtensions` (safe with `noEmit`).
- TypeScript 6.0 loads no `@types/*` by default, so `tsconfig.json` lists `types: ["jest", "node"]`. `@types/node` is a dev dependency for `process.env` in `app.config.ts`.

Why `APP_VARIANT` in `app.config.ts`: Expo's documented way to install variants side by side. No `.env` file is needed yet, since nothing variant-specific is secret or Firebase-related.

- Alternative: separate `app.dev.json` and `app.prod.json`. Rejected: duplicates every shared field.

### Tool versions: `mise.toml`, Java 25 only for `test:rules`

- Committed `mise.toml` pins `node`, `pnpm` and `java = "temurin-17"` for this repo. `packageManager` in `package.json` stays too, so pnpm itself refuses a mismatched version; both are bumped together.
- `test:rules` runs `mise exec java@temurin-25 -- firebase emulators:exec …`. mise installs Java 25 on first use and sets it for that command only.
- CI uses `jdx/mise-action`, pinned to a SHA, in every job. It replaces separate Node, pnpm and Java setup actions.
- First use in a clone needs `mise trust`, since mise won't load an untrusted project config.

Why: one file sets tool versions locally and in CI. Android builds and your other projects keep Java 17. The developer already runs Node, pnpm and Java through mise.

- Alternative: Java 21, the CLI's current minimum. Rejected: firebase-tools 16 drops it, so a Dependabot bump would break `test:rules`.
- Alternative: a script that finds Java 25 through `JAVA_HOME` or `/usr/libexec/java_home`. Rejected: doesn't see mise's JDKs, and it's code to maintain.
- Alternative: make 21 the default. Rejected: risks breaking Android builds here and in other projects.

### Emulator uses a `demo-` project id

`demo-gsmdcans`. Firebase treats `demo-` ids as offline only: they can't reach a real project. No login, no credentials, no `.firebaserc` pointing anywhere real.

### Firestore rules: one catch-all deny

```text
match /{document=**} { allow read, write: if false; }
```

Tests cover signed-out read, signed-in read, write and a nested path, per the spec.

### pnpm settings in `pnpm-workspace.yaml`

`minimumReleaseAge: 1440` (one day), `allowBuilds` per package, lockfile committed, `packageManager` pinned in `package.json`. CI uses `--frozen-lockfile`.

### CI: one workflow, five jobs

`.github/workflows/ci.yml`, on `pull_request` and `push` to `main`. Jobs `types`, `lint`, `test`, `rules`, `secrets`. Separate jobs so a failure names the check, and so each is a separate required check. Top-level `permissions: contents: read`. Every action pinned to a full SHA with the tag in a comment. Tools come from `jdx/mise-action` and `mise.toml`; `rules` gets Java 25 through `mise exec`. No `pull_request_target`, no secrets.

- `mise-action` installs only `node pnpm` (`install_args`). Java 17 is for Android builds, which CI doesn't run.
- `actions/checkout` uses `persist-credentials: false`, so the token isn't left in `.git/config` for later steps.
- Each job has `timeout-minutes: 10`, so a hung emulator can't burn the default six hours.
- `secrets` downloads betterleaks 1.10.1, the version the commit hook uses (Homebrew), and checks its SHA-256 before running it. Releases ship `checksums.txt` and a sigstore bundle. The hard-coded hash pins the exact binary without adding cosign. 2.x exists: upgrade the hook and CI together.

`secrets` checks out full history (`fetch-depth: 0`) and runs `betterleaks git` over all of it, with the same config and allowlist as the commit hook. Full history, not just the PR's commits: the repo is small, and it needs no base-ref logic. betterleaks is installed from a pinned release with its checksum verified, or through an official action pinned to a SHA if one exists. Check at implementation.

`secrets` fails if the repo has a `.betterleaksignore` or `.gitleaksignore`. betterleaks reads one from the scan folder even when `-i` points elsewhere (tested on 1.10.1), so a PR could hide a finding by fingerprint with nothing visible in the diff. Inline `betterleaks:allow` markers stay allowed, because the spec needs them for the Firebase web key and they show in the diff.

- Alternative: `--ignore-gitleaks-allow`. Rejected: it also drops `betterleaks:allow`, which breaks the "Allowed public value passes" scenario.

Why in CI as well as the hook: the hook only runs where someone ran `lefthook install`. Forks, fresh clones and GitHub's web editor skip it. Push protection only knows partner token formats, so generic keys get through.

- Alternative: TruffleHog. Rejected: a second tool with its own ignore syntax, and its main strength, checking whether a key is live, doesn't help prevention.

### CodeQL: default setup

Turned on through `gh api`, not a workflow file. Nothing to pin or maintain. Blocking comes from the ruleset's code scanning rule at "high or higher".

- Languages: `javascript-typescript` and `actions`. `actions` scans `.github/workflows/` for injection and token misuse, since CI is part of the attack surface.
- Query suite: `default`. `extended` adds lower-precision queries, so more noise for one reviewer.
- Alternative: advanced setup workflow. Rejected: only needed for custom queries or builds. JS/TS needs neither.

### Dependency review: workflow

`.github/workflows/dependency-review.yml`, `actions/dependency-review-action` with `fail-on-severity: high`, pinned. Required check in the ruleset.

### Dependabot

- Alerts and security updates on, through `gh api`.
- `.github/dependabot.yml`: weekly version updates for `npm` and `github-actions`, with a 1-day `cooldown` to match `minimumReleaseAge`. The `github-actions` updates keep pinned SHAs current.

### Repo settings, all through `gh` and recorded as commands in tasks

- Secret scanning and push protection on.
- Actions: default token read-only. Require actions pinned to a full SHA.
- Ruleset on `main`: pull request required, required checks (`types`, `lint`, `test`, `rules`, `secrets`, `dependency-review`), code scanning rule (CodeQL, high or higher), block force pushes and deletion. **No bypass actors**, including the admin. Docs-only changes go through a short PR too.
- Review, following [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/) where it fits a solo, pre-release repo: a PR template that points at the OpenSpec change and asks for risk and how to revert; `/code-review` and `/security-review` run before each PR; review threads must be resolved before merge. An AI reviewer on every PR, `REVIEW.md` and a CI build check are in the backlog. Risk tiers, CODEOWNERS, merge queue and staged releases wait for a second person or the first release.

Why the ruleset comes after the first push: required check names are confirmed by seeing them run once on the foundation PR. The code scanning rule comes last, after CodeQL has JS/TS on `main` to scan.

### Bad examples are throwaway

Each check is proven by a bad change on a scratch branch or an uncommitted edit, never merged. Evidence (command, output excerpt or PR link) goes in a checklist in the foundation PR description. GitHub-side bad examples are draft PRs, closed unmerged, branch deleted.

- Alternative: committed bad fixtures with tests that expect failure. Rejected: they'd have to be excluded from the real checks, and that exclusion is itself a way to hide problems.

Push protection is proven by reading the setting through `gh api`, not with a bad push. A bad push would mean skipping the commit hook, which `CONSTRAINTS.md` forbids. The hook itself is proven against the same kind of fake token.

## Risks / Trade-offs

- [Code is public before GitHub-side checks are proven] → Full-history betterleaks scan before the first push. Only scaffold and docs exist at that point. GitHub checks are proven right after.
- [Switching variants reuses stale `android/` and `ios/` folders with the other variant's ids] → `scripts/native.sh` regenerates the folder when `APP_VARIANT` differs from the last build's marker. Task 6.4 proved both apps install side by side.
- [Contributor without mise] → README setup lists `brew install mise`, next to lefthook and betterleaks. Scripts fail fast with mise's "command not found".
- [`mise.toml` and `packageManager` drift apart] → pnpm refuses to run on a mismatch, so drift fails loudly. Dependabot doesn't update `mise.toml`, so tool bumps are manual.
- [Expo with pnpm's isolated `node_modules` can break Metro] → Recent SDKs support it. If the app fails to bundle, set `nodeLinker: hoisted` and record why.
- [Bad-example PRs stay visible in a public repo] → They contain only obvious made-up code, no real tokens. The fake token for the hook test is never committed.
- [Proving the CI `secrets` job needs a fake key in a commit, which stays in GitHub's PR refs even after the branch is deleted] → Use an obviously made-up generic key, committed through GitHub's web editor. No hook is skipped, since the web editor is exactly the path the job covers.
- [Local checks over 90 seconds, mostly emulator startup] → Measure. If over, move `rules` to CI only and say so in `CONSTRAINTS.md`'s table.
- [No bypass means a broken CI blocks everything, including fixing CI] → A PR runs the workflow from its own branch, so a fix to CI is tested by its own run. For what a PR can't fix (a required check renamed or removed, an Actions outage), the owner can always edit the ruleset. Break-glass, documented in a local, gitignored note (`.local/break-glass.md`) and tested once. Not in the README: only admins can use the commands, but a public repo doesn't need to point at its own off switch. The note lives on one machine, so keep a copy somewhere private too. The steps: set enforcement to `disabled`, push or merge the fix, set it back to `active`. Chosen over a standing "pull request only" bypass, which makes skipping checks one quiet click.
- [`allowBuilds` setting names drift between pnpm versions] → Check pnpm 12 docs at implementation.
- [Type-aware lint plus Prettier is slow and pushes local checks past 90 seconds] → Measure in the budget task. `expo lint` caches results in `.expo/cache/eslint/` by default.
- [Limits don't fit React components] → Start with them. Change a limit only by editing the config with a reason in the commit message, never with per-file disables.

## Migration Plan

1. Build and prove everything locally on a `project-foundation` branch.
2. Scan full history of all branches. Create the public repo and turn on security and Actions settings before anything is pushed.
3. Push `main` as it is today (docs only). Push the branch and open the foundation PR. CI and dependency review run on it, which confirms the check names.
4. Add the ruleset. Prove the CI checks, dependency review, pinned-SHA policy and direct-push block with throwaway PRs and pushes.
5. Merge the foundation PR through the ruleset, with the evidence checklist in its description.
6. Turn on CodeQL default setup (it needs JS/TS on `main` to detect), add the code scanning rule, prove it with a throwaway PR.
7. Update `CONSTRAINTS.md`'s status line in a short docs PR.

Rollback: settings can be turned off through `gh`. Anything pushed public can't be taken back, which is why the history scan comes first.
