# Test Plan

`skip_specs: true`, no app behavior change: no `src/` file changes, so no test is added or edited. The existing
suite must stay green, and each check below is a command, with its output recorded in verify.md Evidence.

| Requirement | Scenario / Property | Level | Test File | Test Name | Origin |
| --- | --- | --- | --- | --- | --- |
| Existing suite still passes after the dependency changes | — | n/a | `pnpm test` | — | N/A — non-executable |
| Types, lint, docs lint clean | — | n/a | `pnpm typecheck && pnpm lint && pnpm lint:docs` | — | N/A — non-executable |
| Lockfile is one YAML document after unpinning pnpm | — | n/a | `grep -c '^---' pnpm-lock.yaml` prints at most `1` | — | N/A — non-executable |
| `pnpm expo-doctor` runs and passes | — | n/a | `pnpm expo-doctor` | — | N/A — non-executable |
| Web bundle builds | — | n/a | `pnpm expo export --platform web --output-dir dist` | — | N/A — non-executable |
| No secret anywhere in history before the first public push | — | n/a | `betterleaks git --redact` | — | N/A — non-executable |
| CI job `checks` passes on a pull request | — | n/a | `gh pr checks <pr>` | — | N/A — non-executable |
| A failing check blocks the merge | — | n/a | red PR: `gh pr view <pr> --json mergeStateStatus` is `BLOCKED` | — | N/A — non-executable |
| Ruleset, merge, Actions and security settings are as designed | — | n/a | `gh api` reads in tasks 3.1–3.5 | — | N/A — non-executable |
| Dependency graph sees the npm packages | — | n/a | `gh api repos/{owner}/{repo}/dependency-graph/sbom --jq '.sbom.packages \| length'` > 1 | — | N/A — non-executable |
| GitHub alert commands give a number, 0 | — | n/a | the three `CONSTRAINTS.md` alert commands | — | N/A — non-executable |
| A squash subject with `(#N)` passes commitlint | — | n/a | `printf '%s' "<subject> (#1)" \| openspec/schemas/direforged/bin/commitlint.sh` | — | N/A — non-executable |
