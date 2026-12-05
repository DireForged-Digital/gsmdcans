# Test Plan

`skip_specs: true`, docs, repo settings and a test config line: no `src/` file changes, so no test is added or edited.
Each check below is a command, with its output recorded in verify.md Evidence.

Not checkable before merge, so listed under verify.md Not Checked: GitHub prefills a PR body only from a template
on the default branch, so the first PR after this one shows the prefill; the squash commit on `main` exists only
after the human merges (`git log -1 --format=%B origin/main` then shows the verify.md message, no checklist).

| Requirement | Scenario / Property | Level | Test File | Test Name | Origin |
| --- | --- | --- | --- | --- | --- |
| Docs lint clean, PR template included in the lint | — | n/a | `pnpm lint:docs` (output lists `.github/pull_request_template.md`) | — | N/A — non-executable |
| Existing suite, types and lint still pass | — | n/a | `pnpm typecheck && pnpm lint && pnpm test` | — | N/A — non-executable |
| Mutation testing executes the tests in Stryker's sandbox | — | n/a | `pnpm test:mutation --mutate src/app/index.tsx` (no "No tests were executed") | — | N/A — non-executable |
| Every command the README gives runs as written | — | n/a | each README command run once from a clean shell | — | N/A — non-executable |
| Every relative link in README, AGENTS.md and the ADRs resolves | — | n/a | `grep -o '](\([^)#]*\)' <file>` → each path exists | — | N/A — non-executable |
| Squash defaults are `COMMIT_OR_PR_TITLE` and `COMMIT_MESSAGES` | — | n/a | `gh api repos/{owner}/{repo} --jq '{squash_merge_commit_title,squash_merge_commit_message}'` | — | N/A — non-executable |
| This change's PR body is the template, filled in | — | n/a | `gh pr view <pr> --json body` | — | N/A — non-executable |
| The squash subject with `(#N)` passes commitlint | — | n/a | `printf '%s' "<subject> (#N)" \| openspec/schemas/direforged/bin/commitlint.sh` | — | N/A — non-executable |
