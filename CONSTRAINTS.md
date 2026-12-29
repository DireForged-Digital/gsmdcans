# Constraints

What every change has to meet. How we work to meet it: [docs/verification_process.md](docs/verification_process.md).

Last reviewed: 2026-12-24

## Floor

Checked by `scripts/floor-guard.mjs`, on what changed since `main`. It catches the common forms. Reviewers watch for the rest, including rules turned off in config files.

- No new comments that silence a checker, such as `@ts-ignore` or `oxlint-disable`
- No unfinished work: "not implemented" errors, empty `catch` blocks or to-do comments
- No skipped tests, deleted or moved test files, or removed assertions
- No changed or removed lines in "Floor" and "Enforced", and no new exceptions. New rules are fine

## Enforced

All of these block. All of `scripts/check.sh` runs before each push and in CI. When Claude finishes a task, only its quick checks run, not the tests or coverage, and only if something changed since they last passed.

| Dimension | Rule | Checked by | Runs at |
| --- | --- | --- | --- |
| Floor | No violations | `node scripts/floor-guard.mjs` | `check.sh` |
| Types | No type errors, in strict mode | `pnpm typecheck` | `check.sh` |
| Lint | No errors or warnings from `.oxlintrc.json`, including circular imports | `pnpm lint` | `check.sh` |
| Format | Matches `.oxfmtrc.json` | `pnpm fmt:check` | `check.sh` |
| Markdown | No errors from `rumdl.toml` | `rumdl check .` | `check.sh` |
| Shell scripts | No shellcheck findings | `shellcheck` | `check.sh` |
| Secrets in files | None | `betterleaks dir --redact` | `check.sh` |
| Secrets in history | None | `betterleaks git --redact` | push, CI |
| Secrets marked to be skipped | None: skip comments don't count in commits or history | `betterleaks git --ignore-gitleaks-allow` | commit, push, CI |
| Secrets pushed to GitHub | None in a format GitHub blocks, unless the pusher gives a reason to bypass it | GitHub push protection, a repo setting | push |
| App tests | All pass | `pnpm test` | `check.sh` |
| Acceptance tests | What people see and do, from `spec/ACCEPTANCE-*.md`, passes. Ones that need a device run by hand or in end-to-end tests | `pnpm test` | `check.sh` |
| Color contrast | Every text and background pair meets the contrast rule, in light and dark mode | `pnpm test` | `check.sh` |
| Firestore rules | Allow and deny tests pass in the emulator, never the live project | `pnpm test:emulator` | CI |
| Firestore reads and writes | Tests of our code pass in the emulator, never the live project | `pnpm test:emulator` | CI |
| Firebase imports | Only in `src/firebase/`, scripts and emulator tests, so document shapes are checked in one place | `pnpm lint` | `check.sh` |
| Tricky logic, such as schedules | Property tests that generate many inputs pass | `pnpm test` | `check.sh` |
| Test coverage | At least 80% of changed lines, except in `.mjs` and `.cjs` tooling. High enough to force a test, low enough to allow a config line | `diff-cover` | `check.sh` |
| Accessibility | Every screen meets WCAG 2.2 AA and the rules in [docs/accessibility.md](docs/accessibility.md) | `pnpm lint` for some, `review-before-pr` for the rest | `check.sh`, before each PR |
| Screens in the running app | Changed screens work on iOS, Android and web, at 200% text size and in landscape | `verify` skill | before each PR |
| Check scripts | Every `*.test.sh` passes | `.github/workflows/check.yml` | CI |
| Commit messages and PR titles | Conventional Commits | `commitlint` | commit, CI |

**Time limit:** `check.sh` stays under 90 seconds. Any slower and people stop running it. Slower checks go in CI.

## Watched, not blocking

| What | Today | Direction |
| --- | --- | --- |
| Known vulnerabilities in packages (Dependabot) | 2 high, 4 moderate, 1 low, counted with `pnpm audit`. The highs are `parse5`, used only by test packages, and `@grpc/grpc-js`, which comes in through Firebase but only its Node files use, so it isn't in the app | Fix high and above first |
| Likely security bugs in code (CodeQL) | Runs on PRs, `main` and weekly | Fix what it finds |
| App bundle, per platform (`expo export`) | 2.5 MB on iOS and Android, 1.1 MB on web | Set a limit after the first few features |

## To add with each part

No placeholder checks for code that doesn't exist yet. Move each one to "Enforced" when it runs.

- **First release to testers:** a pass by hand with VoiceOver and TalkBack, Google's Accessibility Scanner and Xcode's Accessibility Inspector, plus a few real attendees with a range of ages and app experience.
- **First user flow:** an end-to-end test.
- **First rewrite of tricky logic:** differential tests that run the old and new versions on the same inputs and compare results.
- **First few real features:** a bundle size limit, measured with `expo export`.
- **First slow screen:** render performance tests with Reassure.
- **First deploy key:** a GitHub environment that only `main` can use. Never the PR workflow.

## Exceptions

For a change that has to break a rule:

1. The user agrees to it first.
2. The last paragraph of the commit message gets a line naming the rule the guard reported, with the reason: `Floor-approved: test-deleted: the feature is gone`. It covers every finding of that rule on the branch.
3. If the exception stays in the code, add a row here. It expires within 90 days.

| ID | Rule | Path | Reason | Owner | Expires |
| --- | --- | --- | --- | --- | --- |
