# Verify

Run: <!-- 1, 2, …; keep earlier runs' findings below -->

## Preflight

- Lane: <!-- full | docs-only -->
- [ ] All tasks marked `[x]` in tasks.md
- [ ] Nothing unstaged or untracked outside openspec/
- Review: <!-- VERDICT: APPROVE, not stale | Skipped — patch tier -->
- Unverified facts: <!-- none | list, with the human's ruling -->
- Reviewers: <!-- agent-skills agents | general-purpose fallback -->

## Stages

| # | Stage | Result | Blocking | Advisory |
| --- | ------- | -------- | ---------- | ---------- |
| 1 | Constraints (secrets, every CONSTRAINTS.md check, floor guard) | <!-- pass/fail --> | <!-- n --> | <!-- n --> |
| 2 | Review (code + security) | | | |
| 3 | Spec & docs | | | |

## Findings

<!-- [run.stage] Blocking|Advisory — finding — file:line — resolution (fixed | accepted by human | deferred to <change>) -->

## Evidence

<!-- Exact command and result summary for each check run. -->

## Commit Message

<!-- Use it for the change's single commit. -->

```text
<type>(<capability>): <summary>

<why, 1-3 lines> — openspec change: <name>
```

## Not Checked / Risks

<!-- 1-2 lines, or "none". -->

## Decision

TARGET: <VALUE>
BASE: <VALUE>
DIFF_SHA: <VALUE>
DECISION: <VALUE>
