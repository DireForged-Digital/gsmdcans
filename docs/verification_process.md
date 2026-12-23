# Verification process

Our standard for verifying work in this repo.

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
  - No placeholder checks for code that doesn't exist yet.

## Local checks

| When | What runs | Set in |
| --- | --- | --- |
| Claude edits a file | Formatter (Markdown, code and config files) | `.claude/hooks/format.sh` |
| Claude finishes a task | `scripts/check.sh` | `.claude/hooks/on-stop.sh` |
| Commit | Secret scan of the staged changes | `lefthook.yml` |
| Commit message | Conventional Commits check | `lefthook.yml`, `commitlint.config.mjs` |
| Push | `scripts/check.sh` and a secret scan of the whole git history | `lefthook.yml` |

**When Claude finishes a task and `check.sh` fails:**

- Claude is sent back to fix it.
- After 3 tries, Claude stops and you see a warning.

**`scripts/check.sh`** is the one command for all local checks. It lists every check that failed.

- **Markdown**: formatting and structure (`rumdl.toml`)
- **Shell scripts**: bugs and unsafe quoting (shellcheck)
- **Secrets**: keys and tokens in any file git would publish (betterleaks)
- **Types**: type errors in every TypeScript file (`tsconfig.json`). To run it alone: `pnpm typecheck`
- **Lint**: likely bugs in code (`.oxlintrc.json`). To fix what it can: `pnpm lint:fix`
- **Format**: code and config files (`.oxfmtrc.json`). To fix: `pnpm fmt`

**Keep it under 90 seconds.** The Stop hook runs it often. Slower checks go in CI.

## Review before every PR

**The `review-before-pr` skill:**

1. **Simplify** the change, when code changed.
2. **Run `scripts/check.sh`.** Fix every failure.
3. **Review** with fresh agents:
   - Code reviewer: always.
   - Security reviewer: when the change touches sign-in, Firestore rules, pushes, private data, dependencies, hooks or CI.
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
5. **Secret scan** of the whole git history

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

**Dependabot:**

- Updates the pinned actions and npm packages weekly, a day after each release.
- Minor and patch updates share one PR.
- Each major gets its own PR.
- Skips packages whose version the Expo SDK decides. Update those with `pnpm expo install --fix`.

## How we improve

- **Something slipped through?**
  - Ask which check should have caught it.
  - Add a test, a lint rule or a `REVIEW.md` line.
  - Confirm the new check fails on the original mistake.
- **Adding a check?**
  - Write its test first. Watch it fail.
  - Break the check on purpose. Confirm the tests catch it.
- **A new part arrived?** Add its checks with it. See the next section.
- **A review finding keeps repeating?** Add it to `REVIEW.md`, or to a `REVIEW.md` in that folder.
- **A test is flaky?**
  - Find the cause, or delete it with a written reason.
  - No retries. No sleeps.
- **A rule stopped being useful?** Remove it.

## Checks to add with each part

- **Expo app:**
  - Tests in `check.sh`
  - Move commitlint from `mise.toml` to `package.json`
- **Firebase setup:** ignore service account keys before downloading one.
- **First screen:** a `verify` skill that:
  - Launches the app
  - Tries the change
  - Tries something that should fail
  - Takes a screenshot
- **First user flow:** an end-to-end test.
- **First Firestore rule:** allow and deny tests against the emulator. Never the live project.
- **First tricky logic**, such as schedules: property tests that generate many inputs.
- **First deploy key:** a GitHub environment that only `main` can use. Never the PR workflow.
- **Each feature:** acceptance tests, written first and reviewed by a person.
