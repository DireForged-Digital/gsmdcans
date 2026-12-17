# Proposal

## Why

The repo is about to go public, and every feature on the capability map builds on an app, a test setup and Firestore rules that don't exist yet. `CONSTRAINTS.md` sets the bar, but only the secrets commit hook enforces it today. This change puts the rest in place and proves each check works before any feature code lands.

## What Changes

- Empty Expo app in TypeScript (strict) that starts on Android, iOS and web. Android and iOS run as local development builds, not Expo Go.
- Development and production app variants that install side by side.
- Lint with Expo's ESLint config, made strict: type-aware rules, complexity limits, code smells, doc comments on exported code, and a reason on every `eslint-disable`.
- Prettier, run inside ESLint as Expo's guide sets it up, so lint fails on unformatted code. The commit hook formats staged files.
- Unit test runner, first used on the app variant logic.
- Firestore rules that deny every read and write, with tests run against the Firestore emulator.
- pnpm hardened: committed lockfile, `minimumReleaseAge` of one day, install scripts approved one package at a time.
- GitHub checks: CI for types, lint (including formatting), tests, rules and secrets; CodeQL; dependency review; Dependabot; secret scanning and push protection.
- Repo settings: a ruleset on `main` that requires the checks, read-only workflow tokens, actions pinned to full commit SHAs.
- Each check proven to fail on a bad example before it counts as working.
- History scanned for secrets before the first push. The repo is created public.
- `pnpm test:coverage` reports total coverage. Changed-lines coverage in CI waits for the first feature change.

## Capabilities

### New Capabilities

- `data-access`: Who can read and write which Firestore data. Starts as deny-all. Each feature opens its own collection here.
- `repo-checks`: The checks that block a change from reaching `main`, and the proof that each one catches a bad example.
- `app-environments`: Development and production variants of the app, each with its own identity.

None of these are on the capability map, which lists product features. They are shared foundations that the features depend on.

### Modified Capabilities

None. No specs exist yet.

## Impact

- New files: Expo app scaffold, `app.config.ts`, `tsconfig.json`, ESLint and Prettier configs, Jest configs, `firebase.json`, `firestore.rules`, rules tests, `pnpm-workspace.yaml`, `.github/` workflows and Dependabot config.
- `lefthook.yml`: adds a format job before the secrets job.
- New dev dependencies, listed with reasons in `design.md`. Approving this plan approves that list.
- `mise.toml` pins Node, pnpm and Java 17 for the repo and CI. Contributors need mise.
- Firestore emulator needs Java 21+ and firebase-tools 16 will need 25. Android builds stay on Java 17, so only `test:rules` runs with 25, through `mise exec`.
- GitHub: new public repo, plus settings changed through `gh`.
- `CONSTRAINTS.md`: status line, lint rule sets (including Prettier), and Unit moved out of Planned tests. The bar only gets stricter.
