# Verify

Run: 3 (runs 1 and 2 findings kept below)

## Preflight

- Lane: full
- [x] All tasks marked `[x]` in tasks.md (24/24)
- [x] Nothing unstaged or untracked outside openspec/ (checkpoint commits on `wip/ci`)
- Review: VERDICT: APPROVE (round 7), not stale (`bin/review-fresh.sh ci` exit 0)
- Unverified facts: none
- Reviewers: agent-skills agents (`code-reviewer`, `security-auditor`); run 3 reviewed the CONSTRAINTS.md delta
  only, one `code-reviewer` in both roles

## Stages

| # | Stage | Result | Blocking | Advisory |
| --- | ------- | -------- | ---------- | ---------- |
| 1 | Constraints (secrets, every CONSTRAINTS.md check, floor guard) | pass | 0 | 0 |
| 2 | Review (code + security) | pass | 0 | 1 (run 3) |
| 3 | Spec & docs | pass | 0 | 0 |

## Findings

Run 1:

- [1.2] Advisory A1 — no job timeout — `.github/workflows/ci.yml` — fixed (`timeout-minutes: 15`)
- [1.2] Advisory A2 — nothing stops the pnpm boot document returning — `ci.yml` — fixed (lockfile step)
- [1.2] Advisory A3 — required check `checks` not bound to the GitHub Actions app — ruleset 28720499 — human fixes
  in GitHub settings (`integration_id: 15368`) — fixed by human, read back 2026-12-04
- [1.2] Advisory A4 — `cancel-in-progress` cancelled `main` pushes — `ci.yml` — fixed (PR runs only)
- [1.2] Advisory A5 — a fresh malicious release can arrive in the weekly Dependabot PR — accepted by human
- [1.2] Advisory A6 — a PR editing `mise.toml` controls the toolchain — accepted by human
- [1.2] Advisory A7 — nobody else reviews workflow or ruleset changes (solo maintainer) — accepted by human
- [1.2] Advisory A8 — `pnpm install` runs dependency install scripts — accepted by human
- [1.2] Advisory A9 — no rollback for the `packageManager` unpin — ADR 0001 — fixed
- [1.2] Advisory A10 — pushed `wip/*` branches are public; rotation not stated — `AGENTS.md` — fixed
- [1.2] Advisory A11 — who opens and merges the PR unclear — `AGENTS.md` — fixed

Run 2:

- [2.2] Advisory A12 — lockfile guard matches only a bare `---` line — `ci.yml:30` — accepted by human
- [2.2] Advisory A13 — `sha_pinning_required` not set — repo setting — accepted by human
- [2.2] Advisory A14 — a security update can fail `expo-doctor` — `dependabot.yml:21` — accepted by human
- [2.2] Advisory A15 — one npm group makes the weekly PR all-or-nothing — `dependabot.yml:17` — accepted by human
- [2.2] Advisory A16 — `expo-doctor` network flake turns `checks` red — `ci.yml:42` — accepted by human
- [2.2] Advisory A17 — dependency row omits CI under Runs at — `CONSTRAINTS.md:32` — fixed
- [2.2] Advisory A18 — CI paragraph omits lockfile check and frozen install — `CONSTRAINTS.md:62` — fixed
- `expo-*` ignore holds `expo-doctor` to patches — `dependabot.yml:29` — already ruled (plan review rounds 5–6)

Run 3:

- [3.2] Advisory A19 — the dependency row's Tool column does not name the CI lockfile check —
  `CONSTRAINTS.md:32` — accepted by human

## Evidence

- `bin/secret-scan.sh` → exit 0, no leaks
- `test "$(grep -c '^---$' pnpm-lock.yaml)" -eq 0` → exit 0
- `pnpm typecheck` → exit 0
- `pnpm lint` (`expo lint --max-warnings 0`) → exit 0
- `pnpm test` → 2/2 tests, 100% statements, branches, functions, lines
- `pnpm lint:docs` → 0 issues
- `pnpm expo-doctor` → 20/20 checks passed
- `pnpm expo export --platform web --output-dir dist` → exported
- `openspec validate ci` → valid (skip_specs)
- Floor guard: no test file in the diff; no new `eslint-disable`, `@ts-ignore`, `.skip` or `.only`
- Action pins: `gh api repos/actions/checkout/git/ref/tags/v7.0.1` → `3d3c42e5…`; `jdx/mise-action` v5.5.0 →
  `7e2b3c3d…` (security auditor, run 2)
- PR #1: `gh pr checks` → `checks` pass; red PR #2 → `mergeStateStatus` `BLOCKED` (tasks 4.1, 4.2)
- Commit message: `bin/commitlint.sh` → exit 0; subject with `(#1)` appended → exit 0

## Commit Message

```text
ci: add pull request gate, Dependabot and repo security settings

Every pull request and push to main now runs the CONSTRAINTS.md checks
in GitHub Actions (job `checks`): single-document lockfile, frozen
install, typecheck, lint, tests with coverage, docs lint, expo-doctor
and the web export. A ruleset makes `checks` required and squash the
only merge, so changes land on main through a pull request.

Dependabot updates are held to the Expo SDK 58 versions. pnpm is no
longer pinned in package.json: the pin added a lockfile boot document
the dependency graph cannot read. ADR 0001 records the merge gate and
the admin bypass (CONSTRAINTS.md E1).

openspec change: ci
```

## Not Checked / Risks

The dependency graph on `main` reads 0 packages until this merges; after the merge, re-run the SBOM count (> 1) and
the three alert commands in CONSTRAINTS.md.

## Decision

TARGET: main
BASE: 6792dbcff9263d60a5cf777e383dffa209e87a63
DIFF_SHA: 391b5eefc14bd1918c28b23b117b2c2a4603e3242f7b5c14022c8363f0520a15
DECISION: PASS
