# Verify

Run: 4 (runs 1–3 findings kept below)

## Preflight

- Lane: full (`bin/docs-only.sh` exit 1: `package.json`, `AGENTS.md`, `CONSTRAINTS.md`)
- [x] All tasks marked `[x]` in tasks.md (16/16)
- [x] Nothing unstaged or untracked outside openspec/ (checkpoint commits on `wip/readme-and-pr-template`, level
  with `main`)
- Review: Skipped — patch tier
- Unverified facts: none
- Reviewers: agent-skills `code-reviewer`, one subagent in both roles (patch tier), given run 1's findings

## Stages

| # | Stage | Result | Blocking | Advisory |
| --- | ------- | -------- | ---------- | ---------- |
| 1 | Constraints (secrets, every CONSTRAINTS.md check, floor guard) | pass | 0 | 0 |
| 2 | Review (code + security) | pass | 0 | 0 |
| 3 | Spec & docs | pass | 0 | 0 |

## Findings

Run 1:

- [1.2] Advisory A1 — README says the template "checks off" each stage — `README.md:62` — fixed in the run 2
  rewrite
- [1.2] Advisory A2 — merge command double-quotes the subject — `AGENTS.md:79` — resolved: the command was removed
  when the human chose the one-commit flow (2026-12-04)
- [1.2] Advisory A3 — template's `verify.md` link placeholder stops at `openspec/changes` —
  `.github/pull_request_template.md:18` — fixed (agent): placeholders spell out the archived `verify.md` path
- [1.2] Advisory A4 — the `MD041` exception is not in the Exceptions table — `CONSTRAINTS.md:121` — fixed (agent):
  Exceptions row E2
- [1.2] Advisory A5 — `MD041` is off for every `.github/**/*.md` — `.github/.markdownlint-cli2.jsonc:4` — accepted by
  human (2026-12-04)
- [1.2] Advisory A6 — a web merge with an empty body gives a subject-only commit — resolved: the default is now the
  single commit's message

Design change between runs: the human chose one commit per change on the branch, kept by the squash merge
(`COMMIT_OR_PR_TITLE` + `COMMIT_MESSAGES`), in place of a message set at merge (`BLANK`).

Run 2 (rulings: the human chose B + fixes, 2026-12-04):

- [2.2.1] Blocking — the collapse commit is made on `wip/*`, where the pre-commit gate skips the `DIFF_SHA` check, so an
  edit after PASS lands unverified — `AGENTS.md:69` — fixed (agent): collapse checks `diff-hash.sh --branch origin/main`
  against `DIFF_SHA`
- [2.2.2] Blocking — `git reset --soft main` uses local `main`; when it is behind `origin/main` the collapse commit
  carries main's newer changes — `AGENTS.md:69`, `docs/adr/0002-one-commit-per-change.md:22` — fixed (agent): collapse
  resets onto a fresh `origin/main`
- [2.2] Advisory A7 — bare `git push --force-with-lease` fails when the branch has no upstream — `AGENTS.md:69` —
  fixed (agent): `git push --force-with-lease -u origin HEAD`
- [2.2] Advisory A8 — "a commit after the collapse needs a re-collapse" is only in ADR 0002 — `AGENTS.md:65` —
  fixed (agent): re-collapse sentence in AGENTS.md
- [2.2] Advisory A9 — the proposal's BREAKING line still describes the message set at merge —
  `openspec/changes/readme-and-pr-template/proposal.md:33` — fixed (agent)
- [2.2] Advisory A10 — README omits the `(#N)` GitHub appends to the subject — `README.md:65` — accepted by human;
  checked on the first merge (Not Checked)
- [2.2] Advisory A11 — the collapse's `<message file>` has no location; inside the repo it could be committed —
  `docs/adr/0002-one-commit-per-change.md:22` — fixed (agent): `$TMPDIR/<change>-commit.txt`
- [2.2] Advisory A12 — force-pushing does not scrub old checkpoint commits (still fetchable by SHA) —
  `AGENTS.md:69` — accepted by human; AGENTS.md says the collapse does not erase checkpoints

Run 3 (rulings: `ok`, every recommendation, 2026-12-04):

- [3.2.1] Blocking — the collapse block runs one command per line, so a failed hash `test` or a conflicted rebase
  does not stop `reset`, `commit` and the force-push — `AGENTS.md:70` — fixed (agent): commands joined with `&&`
- [3.2] Advisory A13 — the "verify again" note covers only the rebase line, not a failed hash `test` —
  `AGENTS.md:71` — fixed (agent): note above the block covers rebase, conflict and failed `test`
- [3.2] Advisory A14 — README step 3 omits the archive before the collapse — `README.md:61` — fixed (agent)
- [3.2] Advisory A15 — the agent's `$TMPDIR` may differ from the human's terminal — `AGENTS.md:68` — fixed (agent): the
  agent gives the absolute path
- [3.2] Advisory A16 — rebasing many checkpoint commits can conflict at each one — `AGENTS.md:71` — accepted by
  human (the `&&` chain stops at a conflict)

Run 4: no findings. The reviewer confirmed 3.2.1, A13, A14 and A15 (`&&` continuation works pasted into bash and
zsh; `git rebase` exits non-zero on conflict).

## Evidence

- `bin/secret-scan.sh` → exit 0
- `pnpm typecheck` → exit 0; `pnpm lint` → exit 0
- `pnpm test` → 2/2 tests, 100% statements, branches, functions, lines
- `pnpm lint:docs` → 0 issues (`.github/pull_request_template.md` included)
- `pnpm expo-doctor` → 20/20 checks passed
- `pnpm expo export --platform web --output-dir dist` → exit 0
- Mutation: no `src/` file added or modified → not run by the CONSTRAINTS command; fix check (run 1)
  `pnpm test:mutation --mutate src/app/index.tsx` → "Initial test run succeeded. Ran 1 tests", score 20.00%
- `test "$(grep -c '^---$' pnpm-lock.yaml)" -eq 0` → exit 0
- GitHub alerts: Dependabot high/critical `0`, code scanning high+critical `0`, secret scanning `0`
- Floor guard: no new suppression comment, skip or `.only`; no test file in the diff. `MD041` off for `.github/`
  only, approved by the human 2026-12-04; `.github/` was not linted before, so the docs bar rises
- `gh api repos/{owner}/{repo}` → `squash_merge_commit_title` `COMMIT_OR_PR_TITLE`, `squash_merge_commit_message`
  `COMMIT_MESSAGES`
- GitHub Docs (configuring commit squashing): squash default is "the commit title and message if the pull request
  contains only 1 commit"
- Relative links in README, AGENTS.md, ADR 0001, ADR 0002 → all resolve
- `openspec validate readme-and-pr-template` → valid (skip_specs)
- Commit message: `bin/commitlint.sh` → exit 0

## Commit Message

```text
docs: add project README and pull request template

PR body is the review record; the squash keeps the branch commit's
message (ADR 0002).

openspec change: readme-and-pr-template

fix(test): run mutation tests inside the Stryker sandbox
```

## Not Checked / Risks

Before merge: the template prefilling a new PR, and the squash commit on `main` carrying the branch commit's message
(and whether GitHub appends `(#N)` with `COMMIT_OR_PR_TITLE`). Risk: the first `src/` change must reach 60% mutation.

## Decision

TARGET: main
BASE: 4786ee1f8add67fc33ec88048c5b2de99a5b141a
DIFF_SHA: 42c9d2636b8b7d489b5fff462ef08357aecd0c105d49f94e5628c3a3a0fcc339
DECISION: PASS
