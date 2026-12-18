# Backlog

When you start an item, remove it from here in the same commit.

## Next

- **AI reviewer on every PR, plus `REVIEW.md`.** Findings must be answered (fixed, or resolved with a reason) before merge. `REVIEW.md` says what failure looks like here, paths to skip, a nit cap, and requires file and line evidence. Start on this repo and tune for a few weeks. Source: [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/).
- **CI build check as a required check**, for example `expo export`. Catches bundling errors that types, lint and tests miss.
- **commitlint, then release-please.** Squash merges use the PR title as the commit on `main`, so lint the PR title in CI as a required check, and commit messages with a lefthook `commit-msg` hook, from one config. Pass the title through `env:`, never `${{ }}` in `run:`. Prove it with a `feet: typo` PR. Then add release-please. Needs `@commitlint/cli` and `@commitlint/config-conventional`.
- **CODEOWNERS** (review finding S4), so changes to `.github/`, `firestore.rules` and other sensitive paths need your review.
- **Pin tool versions exactly, and cache them in CI** (review finding S5): mise-action installs what `mise.toml` says, and Java there isn't an exact version. The `rules` job downloads Java 25 from github.com on every run, so a GitHub outage fails it (#20 needed a re-run). Cache mise's installs, keyed on the pinned versions.
- **`native.sh` rejects unknown variants before `prebuild --clean`** (review nit). Check first whether `--clean` deletes `ios/` or `android/` before it loads `app.config.ts`. If it does, a typo like `staging` wipes the folder. Avoid repeating the variant list from `src/config/variant.ts`.

## Later

- **Nightly review of existing code** as a scheduled task, once there's real app code. Catches old bugs that PR review never saw. Source: [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/).
- **Feature flags and staged releases** at the first release: internal first, then EAS Update channels, with one-step rollback. Source: [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/).
- **Missed bugs become an eval set** after the first revert or incident. Score every change to the reviewer's prompt, tools or model against it. Source: [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/).
- **Move to ESLint 10** once `eslint-plugin-react` and `eslint-plugin-import` (both inside `eslint-config-expo`) support it. Track jsx-eslint/eslint-plugin-react#3977. Then remove the ESLint major ignore from `.github/dependabot.yml`. ESLint 9 is end-of-life since 2026-08-06, but it's a dev tool only.
- **Move to TypeScript 7** once typescript-eslint supports it. Track typescript-eslint/typescript-eslint#10940. Then remove the TypeScript major ignore from `.github/dependabot.yml`.
