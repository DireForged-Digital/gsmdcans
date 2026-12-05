# ADR 0002: One commit per change on the branch; the squash merge keeps its message

- Status: accepted
- Date: 2026-12-04
- Change: `openspec/changes/readme-and-pr-template`
- Amends: [ADR 0001](0001-pull-request-merge-gate.md), "The squash commit takes the pull request's title and body"

## Context

ADR 0001 made the squash commit take the pull request's title and body, with the verify.md commit message as both.
The developer now wants each pull request to show the verify gate it passed, in a form anyone can read, portfolio
viewers included. That record in the PR body would then be copied into every commit on `main`.

Commits must stay Conventional Commits so a release-notes tool can read them later. release-please parses
Conventional Commits, recommends squash merges, and reads footers such as `BREAKING CHANGE` from the commit body
([release-please README](https://github.com/googleapis/release-please#how-should-i-write-my-commits)), so the
verify.md body must reach the commit on `main`.

## Decision

- After verify passes, the `wip/<change>` branch's checkpoint commits collapse into one commit with the verify.md
  message, and the branch is force-pushed. Only `main` is protected, so this is allowed. The collapse resets onto a
  fresh `origin/main` and first checks `diff-hash.sh --branch origin/main` against verify.md's `DIFF_SHA`: the
  pre-commit gate skips that check on `wip/*`, and a stale local `main` would put `main`'s newer work into the
  commit. The commands are in `AGENTS.md`, Commits.
- Repo settings `squash_merge_commit_title: COMMIT_OR_PR_TITLE` and `squash_merge_commit_message: COMMIT_MESSAGES`.
  For a pull request with one commit, GitHub's squash merge defaults to "the commit title and message"
  ([GitHub Docs, configuring commit squashing](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/configuring-commit-squashing-for-pull-requests);
  `COMMIT_OR_PR_TITLE`: "default to the commit's title (if only one commit)",
  [REST, update a repository](https://docs.github.com/en/rest/repos/repos#update-a-repository)). The merge is
  GitHub's normal Squash and merge button.
- The PR body is `.github/pull_request_template.md`, filled in from verify.md: the change link, what changes,
  screenshots, each verify stage's result with its key numbers, and what was not checked. It never enters history.

## Alternatives

- **Keep `PR_BODY` as the commit body.** The review record lands in every commit, or has to be trimmed by hand.
- **`BLANK` default, message given at merge** (`gh pr merge --subject --body-file`). Works, but needs a special
  command, careful shell quoting, and a paste in the web dialog; a forgotten paste gives a subject-only commit.
- **Rebase merge.** With one commit it gives the same history, but the `main` ruleset allows squash only (ADR 0001),
  and a squash stays clean if a second commit reaches the branch.

## Consequences

- One more step before the PR: collapse the branch into one commit. Merging is the normal button.
- A second commit pushed to the branch after that makes GitHub fall back to the PR title and the list of commits;
  collapse again before merging.
- GitHub reads the PR template from the default branch ("Templates are available to collaborators when they are
  merged into the repository's default branch",
  [GitHub Docs](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/creating-a-pull-request-template-for-your-repository#adding-a-pull-request-template)),
  so the change that adds the template fills its own PR body by hand.
- GitHub only accepts certain title and message pairs (`PATCH /repos/{owner}/{repo}` answers HTTP 422
  `invalid_squash_commit_setting_combo` otherwise, 2026-12-04). To roll back to ADR 0001:
  `gh api -X PATCH repos/{owner}/{repo} -f squash_merge_commit_title=PR_TITLE -f squash_merge_commit_message=PR_BODY`.
