# Proposal

## Why

`README.md` is still the `create-expo-app` template and tells readers to run `npm` and `npx` in a pnpm and mise repo.
Pull requests have no template, so the verify gate each change passes is invisible to anyone reading the PR,
portfolio viewers included.

## Tier

patch: docs, a PR template, one GitHub repo setting and a one-line test config fix. No dependency, no app
behavior, no capability.

## What Changes

- Rewrite `README.md` for this project: what the app is (from `docs/intent/`), prerequisites (mise pins Node and
  pnpm), setup, the scripts that matter, how a change reaches `main` (kept, updated), commit format, and links to
  `CONSTRAINTS.md`, `AGENTS.md`, the ADRs and the capability map. Drop the Expo template text and `reset-project`.
- Add `.github/pull_request_template.md`, modeled on OpenSpec's own (what changes, how it was verified):
  the OpenSpec change it lands, what changes, screenshots, and each `/direforged:verify` stage's result with its key
  numbers, linking the change's `verify.md` at the PR's head commit.
- Separate the PR body from the squash commit message:
  - The PR body is the review record (the filled template) and never enters `main`'s history.
  - After verify PASS the `wip/<change>` branch collapses into one commit with the verify.md message
    (`git reset --soft main`, `git commit -F`, force-push the branch).
  - Repo settings change from `PR_TITLE` + `PR_BODY` to `COMMIT_OR_PR_TITLE` + `COMMIT_MESSAGES`: with one commit
    on the branch, GitHub's Squash and merge button keeps that commit's title and message. Revised from a
    set-at-merge design (`BLANK`) by the human's ruling at verify run 1, 2026-12-04.
- Add `.github/**/*.md` to the markdownlint globs so the template is linted (tightens the Docs row).
- Fix mutation testing: Jest's `testPathIgnorePatterns` entry `/.stryker-tmp/` matches every test inside Stryker's
  own sandbox, so `pnpm test:mutation` always stops with "No tests were executed". It becomes
  `<rootDir>/.stryker-tmp/`. Found while running the README's commands; folded in by the human's ruling, 2026-12-04.
- **BREAKING** (workflow): the PR body is no longer the commit body; after verify the human collapses the branch into
  one commit with the verify.md message before the PR.

Commits stay Conventional Commits, the format release-please parses; release-notes tooling is deferred to the
release-pipeline change (capability map, build order 6).

## Capabilities

### New Capabilities

None. Docs and repo tooling: no app behavior changes (`skip_specs: true`).

### Modified Capabilities

None.

## Libraries & Tools

| Library / Tool | Version | Used for |
| --- | --- | --- |
| `gh` CLI | 2.106.1 (installed) | repo setting through the REST API; `gh pr create` |
| GitHub REST API: repository settings | December 2026 | `squash_merge_commit_title: COMMIT_OR_PR_TITLE`, `squash_merge_commit_message: COMMIT_MESSAGES` |
| GitHub pull request templates | December 2026 | `.github/pull_request_template.md` prefills each PR body |
| `markdownlint-cli2` | 0.24.2 (`package.json`) | lints the README, ADR and template |
| Conventional Commits (release-please format) | release-please v17 | commit format; tool adopted later |

## Docs Impact

- `README.md`: full rewrite.
- `AGENTS.md`: Commits section (PR body vs squash commit message, merge command).
- `docs/adr/0002-one-commit-per-change.md`: new ADR; amends ADR 0001's "squash commit takes the PR body".
- `docs/adr/0001-pull-request-merge-gate.md`: status line notes it is amended by ADR 0002.
- `CONSTRAINTS.md`: Docs row and "Behavior found" note that `.github/**/*.md` is linted; Mutation note on the
  sandbox ignore pattern.
- `.markdownlint-cli2.jsonc`: globs; `.github/.markdownlint-cli2.jsonc`: `MD041` off for `.github/` (approved by the
  human, 2026-12-04).

## Screens

none
