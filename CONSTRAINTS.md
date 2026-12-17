# Constraints

Last reviewed: 2026-12-17

The quality and security bar for this project. Don't weaken it to make a change pass.

**Status:** every check below is live, and each one that blocks was proven to fail on a bad example first (PRs #2–#9 and #17, and the commit hook locally). Two exceptions: changed-lines coverage starts with the first feature change, and push protection is on but untested, since proving it means pushing a real-format token. The `main` ruleset requires every CI check and the code scanning result, and has no bypass.

## Security

- **Firestore rules are the access control.** The app's Firebase config is public, so hiding something in the UI protects nothing.
- **Deny by default.** Rules open access one collection at a time, with the narrowest access that works.
- **Only server code sends pushes**, after checking that the sender is an organizer.
- **No app user can read push tokens.**
- **Admin keys stay out of the app and the repo.** This covers service account keys, Expo access tokens and signing keys.
- **`EXPO_PUBLIC_` variables are public.** Expo builds them into the app.
- **Collect only the personal data a feature needs.** Its spec says why, who can read it and when it's deleted.

## Public repo

- Everything committed is public, including history.
- Don't skip the commit hook with `--no-verify` or `LEFTHOOK=0`.
- Use `betterleaks:allow` only on values meant to be public, such as the Firebase web API key.
- If a secret is pushed, revoke it first, then clean up the history.
- No real people's details in code, tests, fixtures or screenshots. Use made-up names.
- Workflows that run code from a pull request get no secrets. Don't use `pull_request_target`.
- Workflow tokens are read-only unless a job needs more.
- Pin actions to a full commit SHA.
- A pull request runs its own copy of the workflows, so one that edits `.github/` can weaken its own checks. Review those diffs line by line.

## Dependencies

- pnpm only, with a committed lockfile. CI installs with `--frozen-lockfile`.
- Approve install scripts one package at a time through `allowBuilds`. Never use `dangerouslyAllowAllBuilds`.
- Keep pnpm's `minimumReleaseAge` at one day or more, so brand-new malicious releases have time to be caught.

## Code

- No new `@ts-ignore`, `eslint-disable` or `any` without an entry under Exceptions.
- No empty `catch` blocks or "not implemented" stubs.
- No skipped or deleted tests without a reason in the commit message.

## Checks

| Check | Bar | Checked by | Runs | On failure |
|---|---|---|---|---|
| Types | Zero errors | `pnpm typecheck` | Local, CI | Block |
| Lint | Zero errors | `pnpm lint`: `eslint-config-expo`, typescript-eslint strict and stylistic (type-checked), sonarjs, jsdoc, eslint-comments, Prettier | Local, CI | Block |
| Firestore rules | Every rule has an allow test and a deny test | `pnpm test:rules` | Local, CI | Block |
| Unit tests | All pass | `pnpm test` | Local, CI | Block |
| Coverage | 80% of changed lines | `pnpm test:coverage` | CI | Warn for two weeks from the first feature change, then block |
| Secrets | None | betterleaks, run by lefthook (`lefthook.yml`) | Commit | Block |
| Secrets | None | GitHub push protection and secret scanning | Push | Block |
| Secrets | None in the full history | betterleaks in CI (`secrets` job) | Pull request, push to `main` | Block |
| Code security | Nothing high or critical | GitHub CodeQL, default setup (JavaScript/TypeScript, Actions) | Pull request | Block |
| New dependencies | No known high or critical vulnerabilities | GitHub dependency review | Pull request | Block |
| Existing dependencies | No known high or critical vulnerabilities | GitHub Dependabot | Ongoing | Fix before release |

Local checks take 90 seconds at most in total. Slower ones move to CI.

CodeQL caught `eval` of a URL value as critical and blocked the PR (#17). It missed the same value written into a `<script>` element's text, so don't rely on it alone for that pattern.

Accessibility and performance checks come with the first real screens.

## Planned tests

The goal is a full testing pyramid: many fast tests at the bottom, few slow ones at the top. Add each type when its trigger happens, not before. Once added, it moves to the Checks table with a command and a bar.

| Type | What it proves | Add it when |
|---|---|---|
| Property | Logic holds for many generated inputs | Logic has many input combinations, such as dates, time zones, sorting or spreadsheet import |
| Integration | Our code works with Firebase | The first feature reads or writes Firestore |
| UI | A screen shows the right thing and responds to input | The first real screen is built |
| End-to-end | A whole user journey works in the running app | The first journey spans several screens, or before the first release |
| Mutation | Tests fail when the code is broken on purpose | Core logic has a stable test suite |

Mutation testing checks the tests themselves, so it isn't a pyramid layer. Run it on changed files only, in CI.

## Exceptions

| Rule | Path | Reason | Owner | Expires |
|---|---|---|---|---|
| `minimumReleaseAge` one day | `pnpm-workspace.yaml` (`minimumReleaseAgeExclude: firebase-tools@16.0.0`) | 16.0.0 fixes 21 high `tar` advisories that block dependency review; published 2026-12-16 22:11 UTC | alyssa-nash | 2026-12-17 22:11 UTC |

Exceptions last 90 days at most.
