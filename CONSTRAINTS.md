# Constraints

Last reviewed: 2026-12-03 by Alyssa Nash.

The quality bar for this app. Every row names the command that gives the verdict. Tightening the bar is quiet;
loosening it needs the human's approval in its own change, never in the change that was failing.

## Floor (always enforced)

Checked in `/direforged:verify`'s review of the staged diff; secrets also by the pre-commit gate.

- No new suppressions: `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, `istanbul ignore`, `Stryker disable`.
- No unimplemented stubs: `throw new Error("Not implemented")`, empty `catch {}`, a `TODO` in place of the code.
- No skipped (`.skip`, `xit`, `xdescribe`) or deleted tests without a reason in the change's proposal.
- No secrets in source: `betterleaks`, run by `openspec/schemas/direforged/bin/secret-scan.sh` on every commit.
- UI tests find controls by role or accessible label (`getByRole`, `getByLabelText`), so an unlabeled control fails
  its test. `getByTestId` only where no role or label applies, with the reason in a comment.
- This file is not weakened to make a change pass.

## Enforced with numbers

| Dimension | Rule | Checked by | Runs at |
| --- | --- | --- | --- |
| Types | Zero type errors | `pnpm typecheck` (`tsc --noEmit`) | task end, verify, CI |
| Lint | Zero errors and zero warnings | `pnpm lint` (`expo lint --max-warnings 0`) | task end, verify, CI |
| Tests | All pass | `pnpm test` (Jest, `jest-expo` preset) | task end, verify, CI |
| Coverage | ≥ 80% lines, branches, functions and statements over `src/**` | `pnpm test` (`coverageThreshold.global`) | task end, verify, CI |
| Mutation | ≥ 60% score on the `src/` files the change adds or modifies | command below | verify |
| Docs | Zero markdownlint issues in the docs, `.github/**/*.md` included | `pnpm lint:docs` (`markdownlint-cli2`, `.markdownlint-cli2.jsonc`) | Docs task group, verify, CI |
| Expo config | `expo-doctor` reports no issue (package versions match the Expo SDK, config valid) | `pnpm expo-doctor` | CI |
| Web build | The web bundle builds | `pnpm expo export --platform web --output-dir dist` | CI |
| Dependency vulnerabilities | No open alert at high or critical; `pnpm-lock.yaml` is one YAML document | GitHub Dependabot alerts, command below | GitHub, CI |
| Code scanning | No open alert at high or critical | GitHub CodeQL default setup, command below | GitHub |
| Secrets (remote) | No open alert | GitHub secret scanning with push protection | GitHub |

Why these numbers:

- **Coverage 80%:** high enough to force a test for each behavior, low enough to allow config and glue lines. Global
  rather than changed-lines: the repo has no legacy code, so one number holds from day one with no extra tooling.
- **Mutation 60%:** the usual start for a suite never mutated before. Scoped to the diff so it stays fast and the
  number is one the change can move.
- **Zero lint warnings:** a warning nobody must fix is noise.
- **High or critical:** below that, dependency and code-scanning alerts are mostly noise for a client app.

Mutation, at verify:

```bash
files=$(git diff --cached --name-only --diff-filter=AM -- 'src/*.ts' 'src/*.tsx' | paste -sd, -)
[ -z "$files" ] || pnpm test:mutation --mutate "$files"
```

GitHub alerts on `DireForged-Digital/gsmdcans`, run from the repo root (each prints `0` when the rule holds). The
code-scanning `severity` filter takes one value, so it is one call per severity, summed:

```bash
gh api 'repos/{owner}/{repo}/dependabot/alerts?state=open&severity=high,critical' --jq length
a='repos/{owner}/{repo}/code-scanning/alerts?state=open&severity'
echo $(( $(gh api "$a=critical" --jq length) + $(gh api "$a=high" --jq length) ))
gh api 'repos/{owner}/{repo}/secret-scanning/alerts?state=open' --jq length
```

CI (`.github/workflows/ci.yml`, job `checks`) runs on every pull request to `main` and every push to `main`:
lockfile is one document, frozen install, typecheck, lint, test, docs lint, `expo-doctor`, web build. The `main`
ruleset requires `checks` to pass before a pull request merges.

External checks (not judged by this project's own tests): Dependabot (GitHub Advisory Database), CodeQL, GitHub
secret scanning, `betterleaks`. They cover security without local overlap: no `osv-scanner` or Semgrep locally,
since the public repo gets GitHub's equivalents free.

## Behavior found by running the checks

- **Coverage:** a run below 80% prints `Jest: Coverage for lines (66.66%) does not meet "global" threshold (80%)` and
  exits 1 (checked 2026-12-03 with `_layout.tsx` untested). Today: 100%.
- **Types:** TypeScript 6.0 defaults `types` to `[]`, so Jest globals need `"types": ["jest"]` in `tsconfig.json`;
  without it `tsc` fails with `TS2593: Cannot find name 'test'`.
- **Tests:** never in `src/app/`: Expo Router treats every file there as a route. Tests live in `__tests__/`
  (Expo docs, Router › Testing configuration). Router-level tests use `renderRouter` from
  `expo-router/testing-library`.
- **Lint:** a conditional hook call exits 1 (`react-hooks/rules-of-hooks`). `expo lint` passes `--max-warnings` to
  ESLint. Generated folders (`coverage/`, `.stryker-tmp/`, `reports/`, `dist/`) are ignored in `eslint.config.js`;
  a leftover Stryker sandbox otherwise produces thousands of findings.
- **Mutation:** Stryker's `thresholds.break` defaults to `null` (never fails), so it is set to 60. Under pnpm,
  plugins must be listed in `stryker.config.json` (`"plugins": ["@stryker-mutator/jest-runner"]`; Stryker docs,
  Troubleshooting › pnpm). Jest's `testPathIgnorePatterns` anchors `.stryker-tmp/` to `<rootDir>`: a bare
  `/.stryker-tmp/` matches every test inside Stryker's own sandbox, and the run stops with "No tests were executed"
  (found 2026-12-04). A run below 60% exits 1. Today `src/app/index.tsx` scores 20.00% (2026-12-04; its survivors are
  `StyleSheet` values); it is scored when a change replaces it. The passing case is confirmed by the first change
  that runs it.
- **Docs:** markdownlint's default line length is 80; this repo wraps at 120 (`MD013`). `CLAUDE.md` is excluded:
  it is an `@AGENTS.md` import line, not a document. An issue exits 1. The globs include `.github/**/*.md`, so the
  pull request template is linted. `.github/.markdownlint-cli2.jsonc` turns off `MD041` there only (a PR body
  starts under the PR title, not with an H1; approved by Alyssa Nash, 2026-12-04); a nested config merges with the
  root one, so `MD013` at 120 still applies. Placeholders avoid `<…>`, which `MD033` reads as inline HTML.
- **CI:** a lint warning alone fails CI: `✖ 1 problem (0 errors, 1 warning)`, exit 1, and the pull request shows
  `BLOCKED` (PR #2, 2026-12-04). The `checks` job takes about 1 minute.
- **Dependency graph:** when `pnpm-lock.yaml` is two YAML documents (pnpm 12 writes a leading boot document when
  `packageManager` or `devEngines.packageManager` pins pnpm), Dependabot's dependency graph does not read it, and
  alerts read 0 whatever the risk (Dependabot docs, supported ecosystems › pnpm). Removing the pin does not remove an
  existing boot document; regenerate the lockfile. `mise.toml` pins pnpm instead.
- **Expo config:** `expo-doctor` compares each package with the versions the installed SDK expects
  (`node_modules/expo/bundledNativeModules.json`) and reports major, minor and patch mismatches. `.github/dependabot.yml`
  ignores the bumps it would reject.
- **Speed:** types, lint and tests together finish well under the 90-second task-end budget (tests about 9 s).

## Planned rows

Added by the change named, not before:

| Dimension | Rule | Tool | Change |
| --- | --- | --- | --- |
| Accessibility, device | No ATF or XCUITest accessibility audit failure on each screen | Android ATF, iOS `performAccessibilityAudit` | release pipeline |
| Accessibility, web | Zero critical or serious axe violations, WCAG 2.2 AA | axe-core against the web build | `results` |

No maintained React Native accessibility lint supports ESLint 9 (`eslint-plugin-react-native-a11y` 3.5.1, last
released 2024-11-04, peers ESLint ≤ 8), so accessibility is enforced through tests and audits instead.

## Exceptions

| ID | Rule | Path | Reason | Owner | Expires |
| --- | --- | --- | --- | --- | --- |
| E1 | CI rows: `checks` must pass before merge | `main` ruleset | A repository admin may merge a pull request past a failing `checks` (bypass mode pull request only), for a fix that cannot wait; never a direct push to `main`. Approved by Alyssa Nash, 2026-12-03 | Alyssa Nash | Review 2027-12-03 |
| E2 | Docs: markdownlint `MD041` (first line is an H1) | `.github/**/*.md` | A pull request or issue body starts under its title, not with an H1. Off in `.github/.markdownlint-cli2.jsonc`; every other rule still applies. Approved by Alyssa Nash, 2026-12-04 | Alyssa Nash | Review 2027-12-04 |
