# Backlog

Items are in the order to do them. When you start an item, remove it from here in the same commit.

Each Next item has three labels. `Route` says plain PR or OpenSpec. `Needs you` lists what only the repo owner can do or decide, so ask before starting. `Done when` is the proof.

The code review items come from the scorecard in `.local/code-review-scorecard.md` (private, not in the repo). Read it before starting one.

## Next

Start these now, top to bottom.

1. **Ruleset and Actions tidy.** In the `main` ruleset: allow squash only (the repo already does), require branches to be up to date, and dismiss stale approvals on push. Up-to-date branches stand in for a merge queue on a solo repo. Delete the leftover "Proof unpinned" workflow from Actions. Update `.local/break-glass.md` to match. Source: [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/).
   - Route: GitHub settings, no code change. If the `Main accepts only checked pull requests` requirement in `openspec/specs/repo-checks/spec.md` needs a new scenario, use OpenSpec.
   - Needs you: admin `gh` access, and a yes before the ruleset changes.
   - Done when: `gh api` shows squash only, strict status checks on and stale approvals dismissed; a PR that is behind `main` can't merge; "Proof unpinned" is gone from the Actions list.
2. **Run rumdl in lefthook and CI.** It's configured in `rumdl.toml` but nothing runs it: `rumdl fmt` in the hook, `rumdl check` in CI and `pnpm check`. Pin rumdl in `mise.toml`.
   - Route: OpenSpec. It adds a blocking check to `repo-checks`.
   - Needs you: add the new check to the ruleset's required checks.
   - Done when: a proof PR with a bad Markdown file fails CI and is never merged; the hook fixes a bad file locally.
3. **Enforce or remove the coverage line.** `CONSTRAINTS.md` lists "80% of changed lines", but CI never runs `pnpm test:coverage` and no threshold exists. Start in warn mode, then block. A listed check that doesn't run makes the whole table less trusted. Source: [How the Claude Code team thinks about verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/).
   - Route: OpenSpec to enforce. Plain PR to remove.
   - Needs you: choose enforce or remove. Removing lowers the bar in `CONSTRAINTS.md`, so it needs your yes. Enforcing may need a diff-coverage dependency.
   - Done when: a proof PR with untested new lines shows the warning, or the line is gone from the table.
4. **Stop hook that runs typecheck and lint.** A Claude Code hook in `.claude/settings.json`, so an agent can't end a turn with failing checks. lefthook only runs Prettier and betterleaks. Keep it inside the 90-second local limit. Source: [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/).
   - Route: plain PR (tooling config).
   - Needs you: a yes. The hook runs in every session in this repo.
   - Done when: a session that leaves a type error is stopped from finishing, and the hook's run time is recorded.
5. **`REVIEW.md` with risk tiers.** Says what failure looks like here, paths to skip, a nit cap, and requires file and line evidence. The summary starts with a count and says plainly when there is nothing to fix. Tiers are set by the change, not the author. Low: docs and copy. Medium: product code. High: `firestore.rules`, sign-in, push sending, `.github/`, `CONSTRAINTS.md`. The tier sets review depth, and High is what a person reads line by line. Start strict and loosen with evidence. Local `/code-review` reads this file from Claude Code v2.1.333, so it pays off before the workflow exists. Source: [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/), [REVIEW.md docs](https://code.claude.com/docs/en/code-review-customize).
   - Route: plain PR (docs).
   - Needs you: confirm the tiers and the High paths.
   - Done when: `REVIEW.md` is on `main`, and local `/code-review` on a seeded bad diff reports it with file and line.
6. **AI reviewer on every PR.** Use the Claude Code GitHub Action on `pull_request`, signed in with a Max token (`CLAUDE_CODE_OAUTH_TOKEN`). The managed Code Review app needs a Team plan with two seats plus usage, so skip it while this is a solo repo. Findings must be answered (fixed, or resolved with a reason) before merge; the ruleset already requires resolved threads. Review depth follows the risk tier, and after round three it re-reviews only the new diff. Confirm that the Action reads `REVIEW.md` and its config from `main`, not the PR, and never runs code from the PR. Fork and Dependabot PRs get no secrets, so they get no review. Tune for a few weeks. Sources: [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/), [GitHub Actions docs](https://code.claude.com/docs/en/github-actions), [Action security notes](https://github.com/anthropics/claude-code-action/blob/main/docs/security.md).
   - Route: OpenSpec. It adds a requirement to `repo-checks` and changes `Workflows run with least privilege`.
   - Needs you: run `claude setup-token` and save the repo secret yourself. Approve `pull-requests: write` on that one job, and a secret on a `pull_request` workflow. `CONSTRAINTS.md` forbids both today (exception or reworded rule). Reviews use your Max usage.
   - Done when: a proof PR with a seeded bug gets a posted finding and can't merge until the thread is resolved; a clean PR gets a "nothing to fix" summary.
7. **Security review on every PR.** Run `/security-review` through the same Action. The standalone security Action takes an API key only, which is pay-per-use. Source: [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/).
   - Route: OpenSpec, separate from the AI reviewer item.
   - Needs you: nothing new once the AI reviewer item is in.
   - Done when: a proof PR with a seeded security bug that CodeQL misses gets a finding and is never merged.
8. **Give each rule a check or mark it "policy only".** No mechanism today for: no stubs, no skipped or deleted tests without a reason, `EXPO_PUBLIC_` values, reading `.github/` diffs line by line. Some can become `REVIEW.md` lines. Source: [How the Claude Code team thinks about verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/).
   - Route: plain PR for labels and `REVIEW.md` lines. OpenSpec for each new blocking check.
   - Needs you: decide per rule: check, `REVIEW.md` line, or policy only.
   - Done when: every rule in `CONSTRAINTS.md` names its mechanism or says "policy only".
9. **commitlint, then release-please.** Squash merges use the PR title as the commit on `main`, so lint the PR title in CI as a required check, and commit messages with a lefthook `commit-msg` hook, from one config. Pass the title through `env:`, never `${{ }}` in `run:`. Then add release-please.
   - Route: OpenSpec. It adds a blocking check to `repo-checks`.
   - Needs you: approve two dev dependencies, `@commitlint/cli` and `@commitlint/config-conventional`, and add the check to the ruleset.
   - Done when: a proof PR titled `feet: typo` fails and is never merged.

## Later

Each waits for its trigger. Ordered by which trigger should come first.

1. **Upgrade betterleaks to v2 in early January 2027**, once v2 has a few weeks of use (v2.0.3 shipped 2026-12-16). 1.10.1 is patched and v1 still gets fixes. Changes: the hook becomes `git diff --cached --no-ext-diff --no-textconv --no-color --src-prefix=a/ --dst-prefix=b/ | betterleaks stdin --git-diff --redact` (with `pipefail`); drop `--verbose` everywhere. In v2 `-v` means `--validate`, which sends found secrets to providers, so never use `-v`. Ignore files are no longer auto-loaded, so the CI "Refuse ignore files" step becomes defense in depth. Bump `mise.toml` and `BETTERLEAKS_VERSION`/`BETTERLEAKS_SHA256` in `ci.yml` together. Source: [v2 migration guide](https://github.com/betterleaks/betterleaks/blob/v2.0.3/docs/v2_migration.md).
2. **CI check that the PR body keeps the template headings**, after the next PR that skips the template. PRs #15, #18 and #22 already did. Decide how Dependabot PRs pass.
3. **`verify` skill that boots the dev build and drives a screen**, when the first real screen lands. Lives in `.claude/skills/verify/`. Running the app matters more than tests, and `App.tsx` is still the blank template. Source: [How the Claude Code team thinks about verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/).
4. **Nightly review of existing code** as a scheduled task, once there's real app code. Catches old bugs that PR review never saw. Source: [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/).
5. **Log review rounds and reverts per PR**, a month after the AI reviewer is on. Rounds to pass shows reviewer noise, and reverts are the guardrail. Source: [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/).
6. **Feature flags and staged releases** at the first release: internal first, then EAS Update channels, with one-step rollback. Source: [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/).
7. **Missed bugs become an eval set** after the first revert or incident. Score every change to the reviewer's prompt, tools or model against it. Source: [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/).
8. **Commit plugin enablement to `.claude/settings.json`**, when the first outside contributor arrives. agent-skills and direforged are enabled only in the gitignored `settings.local.json`, but `openspec/config.yaml` assumes them. The direforged marketplace is a local path, so it needs a public source first.
9. **CODEOWNERS and one required approval on High-tier paths**, when a second maintainer joins. GitHub doesn't let an author approve their own PR, so this would block a solo repo. Source: [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/).
10. **Move to ESLint 10** once `eslint-plugin-react` and `eslint-plugin-import` (both inside `eslint-config-expo`) support it. Track jsx-eslint/eslint-plugin-react#3977. Then remove the ESLint major ignore from `.github/dependabot.yml`. ESLint 9 is end-of-life since 2026-08-06, but it's a dev tool only.
11. **Move to TypeScript 7** once typescript-eslint supports it. Track typescript-eslint/typescript-eslint#10940. Then remove the TypeScript major ignore from `.github/dependabot.yml`.
