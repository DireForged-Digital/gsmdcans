# Tasks

Work on branch `wip/readme-and-pr-template`. Task 2.1 changes a live GitHub setting: the agent shows the command and
the human confirms before it runs.

## 1. PR template

- [x] 1.1 EDIT (agent): add `.github/**/*.md` to the globs in `.markdownlint-cli2.jsonc`.
- [x] 1.2 EDIT (human|agent, asked at handoff): `.github/pull_request_template.md`, modeled on OpenSpec's template:
  the OpenSpec change it lands (link to `openspec/changes/<name>/`), what changes and why, and a verify checklist
  (secrets scan, typecheck, lint, tests with coverage, mutation, docs lint, code and security review, spec and docs
  stage, CI `checks`) linking the change's `verify.md`. No text that only makes sense in a commit.
- [x] 1.3 Run `pnpm lint:docs`; confirm it passes and lints the template. A first-line-heading rule (`MD041`)
  firing on the template → fix the template's structure, never a disable comment.
- [x] 1.4 EDIT (agent): template revision after review with the human, 2026-12-04: results table from verify.md in
  place of hand-ticked boxes, Screenshots section, links pinned to the head commit SHA, no H1 (`MD041` off for
  `.github/` only in `.github/.markdownlint-cli2.jsonc`, the human's approval).

## 2. Squash commit keeps the branch commit's message

- [x] 2.1 Run `gh api -X PATCH repos/{owner}/{repo} -f squash_merge_commit_message=BLANK` (human confirms first);
  read back `squash_merge_commit_title` `PR_TITLE` and `squash_merge_commit_message` `BLANK`.
- [x] 2.2 Confirm against the GitHub REST docs that `BLANK` is a valid value and that PR templates are read from the
  default branch; cite both in ADR 0002 (`direforged:sources`).
- [x] 2.3 Run `gh api -X PATCH repos/{owner}/{repo} -f squash_merge_commit_title=COMMIT_OR_PR_TITLE -f
  squash_merge_commit_message=COMMIT_MESSAGES` (the human's ruling at verify run 1, replacing 2.1's `BLANK`); read
  both back; cite GitHub's single-commit default in ADR 0002.

## 3. Mutation testing runs

- [x] 3.1 EDIT (agent): `package.json` `testPathIgnorePatterns`: `/.stryker-tmp/` → `<rootDir>/.stryker-tmp/` (the
  human's ruling, 2026-12-04).
- [x] 3.2 CHECK: `pnpm test:mutation --mutate src/app/index.tsx` executes tests and reports a score; CONSTRAINTS.md
  checks pass, no test edited.

## 4. Docs

- [x] 4.1 `README.md`: full rewrite. What the app is and who it is for (from `docs/intent/`); CI badge (kept);
  prerequisites (mise installs Node 26.14.0 and pnpm 12.26.0 from `mise.toml`); setup (`mise install`, `pnpm install`,
  `pnpm expo start`); the scripts in `package.json` that matter; project layout (`src/app/` routes, `__tests__/`,
  `openspec/`, `docs/`, `spec/`); how a change reaches `main` (PR body is the review record, the branch collapses to one
  verify.md commit, which the squash merge keeps); commit format (Conventional Commits, enforced by commitlint, the
  format release-please reads); links to `CONSTRAINTS.md`, `AGENTS.md`, the ADRs and the capability map. Drop the Expo
  template sections and `reset-project`.
- [x] 4.2 `AGENTS.md`: Commits section. The PR body is the filled template and never enters history; the agent
  opens the PR with it when asked; after PASS the human collapses the branch into one verify.md commit and merges
  with the Squash and merge button.
- [x] 4.3 `docs/adr/0002-one-commit-per-change.md`: decision, alternatives (PR body as commit body; message set at
  merge with `BLANK`; rebase merge), consequences (one collapse step, release-please footers such as
  `BREAKING CHANGE` stay in the commit body), sources from 2.2 and 2.3.
- [x] 4.4 `docs/adr/0001-pull-request-merge-gate.md`: status line `accepted, amended by ADR 0002`.
- [x] 4.5 `CONSTRAINTS.md`: Docs row and "Behavior found by running the checks" note that `.github/**/*.md` is
  linted; Mutation note: the sandbox ignore pattern must be `<rootDir>`-anchored.
- [x] 4.6 Run every command the README gives once, as written; confirm each runs.
- [x] 4.7 Check every relative link in `README.md`, `AGENTS.md` and both ADRs resolves to an existing path.
- [x] 4.8 Run `pnpm typecheck && pnpm lint && pnpm test && pnpm lint:docs`; confirm they pass.
