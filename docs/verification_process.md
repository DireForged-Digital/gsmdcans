# Verification process

How we verify work in this repo. What it has to meet: [CONSTRAINTS.md](../CONSTRAINTS.md).

**In short:**

- The work is verified before any human looks at it.
- Every change is checked.
- Important checks block (security, automated tests, important finds)
- Every PR shows the evidence, or says `not verified: <reason>`.
- Tests come first, always.
- The process is improved upon.

## Principles

- **Test-driven development, always.**
  - Write a failing test first. Then write the code that makes it pass.
  - For a bug, first write a test that reproduces it.
  - Reviewers mark a behavior change with no test and no reason given as **Important**.
- **Fix the cause, never the check.**
  - A failing check means the work is wrong until shown otherwise.
- **Fresh eyes review.**
  - Reviews come from agents that didn't write the change.
- **Fast local checks, CI as the backstop.**
  - Local hooks catch most problems in seconds.
  - Hooks can be skipped, so CI runs the same checks and blocks the merge.
- **Every check has tests.**
  - Each check script has tests that break it on purpose.
- **Add a check with the part it checks.**
  - The list is in `CONSTRAINTS.md`.

## Local checks

| When | What runs | Set in |
| --- | --- | --- |
| Claude edits a file | Formatter (Markdown, code and config files) | `.claude/hooks/format.sh` |
| Claude finishes a task | `scripts/check.sh --quick`: everything except tests and coverage. Skipped if nothing changed since it last passed | `.claude/hooks/on-stop.sh` |
| Commit | Secret scan of the staged changes | `lefthook.yml` |
| Commit message | Conventional Commits check | `lefthook.yml`, `commitlint.config.mjs` |
| Claude opens a PR | Blocked until the simplify skill (when code changed) and the code reviewer have run on the branch. It can't tell if the review finished, or if code changed after it | `.claude/hooks/before-pr.sh` |
| Push | All of `scripts/check.sh` and a secret scan of the whole git history | `lefthook.yml` |

**When Claude finishes a task and a quick check fails:**

- Claude is sent back to fix it.
- After 3 tries, Claude stops and you see a warning.

**`scripts/check.sh`** is the one command for all local checks. It lists every check that failed.

- To fix formatting: `pnpm fmt`
- To fix what lint can: `pnpm lint:fix`

## Review before every PR

**First, the `verify` skill**, when a screen changed: it runs the app on iOS, Android and web.

**The `review-before-pr` skill:**

1. **Simplify** the change, when code changed.
2. **Run `scripts/check.sh`.** Fix every failure.
3. **Review** with fresh agents:
   - Code reviewer: always.
   - Security reviewer: when the change touches sign-in, Firestore rules, pushes, private data, dependencies, hooks or CI.
   - Accessibility reviewer: when the change touches screens, components, colors or text people see.
4. **Fix** findings, then review again.
5. **Stop** after 3 rounds.

**Labels**, from `REVIEW.md`:

- **Important**: must be fixed.
  - A PR never opens with an open Important finding.
  - Still open after 3 rounds, or the fix needs a decision? The user decides.
- **Nit**: small, with no effect on behavior or tests.
  - At most 5.
  - First round only.
- **Pre-existing**: listed, not fixed in this change.

**What goes where:**

- **The PR:** "reviewed", or `not reviewed: <reason>`.
- **The user:** rounds, skipped Nits and Pre-existing findings.

## CI

**The `check` job** (`.github/workflows/check.yml`) runs on every PR, and on `main` after each merge.

1. **Install packages** from the lockfile.
2. **Tests for the check scripts** (every `*.test.sh`).
   - Before the checks, because a broken check script could pass bad code.
3. **PR title check**: Conventional Commits.
   - On `main`, it checks the merge commit's first line.
4. **`scripts/check.sh`**
   - Coverage of the changed lines shows on the run's summary page.
5. **Emulator tests** of the Firestore rules, the publishing script and live reading (`pnpm test:emulator`)
   - Not in `check.sh`, because the emulator is slow to start and needs Java.
6. **Secret scan** of the whole git history

**The job is locked down:**

- Read-only permissions
- No secrets
- Actions pinned to commit SHAs
- No skip conditions

**Branch rules on `main`.** No bypass, even for admins.

- Changes go through a PR.
- Every review thread is resolved.
- The `check` job passes, reported by GitHub Actions.
- The branch is up to date with `main`.
- Squash merges only, with the PR title as the commit title.
  - Why: release notes will be built from these.
- No deleting `main`. No force-pushes.

**CodeQL:**

- Scans PRs that change code, each push to `main`, and weekly.

**Renovate** (`.github/renovate.jsonc`):

- Updates the pinned actions, npm packages and `mise.toml` tools on Mondays, at least 3 days after each release.
  - Packages that come in through another one only wait 1 day, pnpm's default.
- Minor and patch updates share one PR per group: actions, packages and tools.
- Majors get their own PRs.
- Opens a PR to pin any action that isn't pinned to a commit SHA. Ignores a tag that moves to a new commit, since it may be hijacked.
- Skips packages whose version the Expo SDK decides. Update those with `pnpm expo install --fix`.
  - It misses `@react-native/*` packages. Set those by hand to the exact `react-native` version.
  - It also misses the `overrides` in `pnpm-workspace.yaml`. The comments there say where each version comes from.
- Opens a PR for a known vulnerability the next time it runs, on any day, including in the packages it otherwise skips.
  - It reads GitHub's Dependabot alerts.
  - It only fixes npm packages in `package.json`. For a package that comes in through another one, check the alert by hand.
  - GitHub doesn't send alerts for actions pinned to a commit SHA. Their fixes come with the Monday updates.
- The "Dependency Dashboard" issue lists open and waiting updates. A broken config gets its own issue.

## How we improve

- **Something slipped through?**
  - Ask which check should have caught it.
  - Add a test, a lint rule or a `REVIEW.md` line.
  - Confirm the new check fails on the original mistake.
- **Adding a check?**
  - Write its test first. Watch it fail.
  - Break the check on purpose. Confirm the tests catch it.
- **A new part arrived?** Add its checks with it, from the list in `CONSTRAINTS.md`.
- **A review finding keeps repeating?** Add it to `REVIEW.md`, or to a `REVIEW.md` in that folder.
- **A test is flaky?**
  - Find the cause, or delete it with a written reason.
  - No retries. No sleeps.
- **A rule stopped being useful?** Remove it.
