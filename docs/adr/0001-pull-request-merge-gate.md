# ADR 0001: Changes reach `main` through a pull request with required CI

- Status: accepted, amended by [ADR 0002](0002-one-commit-per-change.md) (the squash commit's message)
- Date: 2026-12-03
- Change: `openspec/changes/ci`

## Context

Until now a change landed by a local `git merge --squash wip/<change>` after `/direforged:verify` passed, with the
local pre-commit gate (secret scan, commitlint) as the last check. The repo is now public on GitHub
(`DireForged-Digital/gsmdcans`), and the developer wants a record of each change on GitHub and the `CONSTRAINTS.md`
checks run on a clean machine before anything reaches `main`.

## Decision

- `main` is protected by a repository ruleset named `main`: pull request required, squash merge only, status check
  `checks` (the CI job) must pass, no force-push, no deletion.
- A repository admin may bypass in pull-request mode only: they can merge a pull request past a failing `checks`,
  and cannot push to `main` directly. This is exception E1 in `CONSTRAINTS.md`.
- The squash commit takes the pull request's title and body (`squash_merge_commit_title: PR_TITLE`,
  `squash_merge_commit_message: PR_BODY`). The pull request uses the verify.md commit message, already checked with
  `openspec/schemas/direforged/bin/commitlint.sh`.
- Zero approvals are required: one developer cannot approve their own pull request.

## Alternatives

- **Keep the local squash merge, CI after push.** Simpler, but leaves no pull-request record and lets a red `main`
  happen.
- **Classic branch protection.** Rulesets are GitHub's current mechanism and are read and written through the same
  REST API as the rest of the setup.
- **`bypass_mode: always`.** Would let the admin push straight to `main`, skipping CI.

## Consequences

- `wip/<change>` branches are pushed to the public repo.
- The same change removed the `packageManager` pin from `package.json` so Dependabot can read `pnpm-lock.yaml`; CI
  fails if the lockfile becomes two documents again. To roll that back, restore `"packageManager": "pnpm@12.26.0"`
  and regenerate the lockfile, which leaves Dependabot alerts blind to npm packages.
- The local commit gate does not run on GitHub's merge commit; verify on the branch and CI on the pull request
  cover it. GitHub appends `(#N)` to the subject, which still passes commitlint.
- direforged's own schema text and `bin/commit-gate.sh` still describe the local squash merge; `AGENTS.md` records
  this project's flow.
