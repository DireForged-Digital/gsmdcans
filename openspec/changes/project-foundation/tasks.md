# Tasks

Planned tests check: the Unit trigger in `CONSTRAINTS.md` is met. The app variant logic is the first logic, so group 6 sets up unit tests on it. No other trigger is met: no screen, no feature that reads Firestore, no logic with many input combinations.

Bad-example rule for every "prove" task: make the bad change on a scratch branch or as an uncommitted edit, see the check fail, record the command and output excerpt in `openspec/changes/project-foundation/evidence.md`, then revert. Never merge a bad example.

## 1. Branch and toolchain

- [x] 1.1 Create branch `project-foundation` from `main`; verify with `git branch --show-current`.
      Skills - git-workflow-and-versioning: branch before any non-docs work, per the user's rules.
- [x] 1.2 Add `mise.toml` pinning `node`, `pnpm` and `java = "temurin-17"` to the versions now installed; run `mise trust`. Verify `mise ls --current` lists the three from `mise.toml`, `java -version` prints 17, and `mise exec java@temurin-21 -- java -version` prints 21. Start `README.md` with a Setup section: `brew install mise lefthook betterleaks`, `mise trust`, `mise install`, `lefthook install`.
      Skills - none.

## 2. Expo app and pnpm hardening

- [x] 2.1 Scaffold with `create-expo-app` blank TypeScript template, latest stable SDK, into the repo root without overwriting existing files; add the web packages; set `packageManager` in `package.json`. Verify `pnpm expo start --web` serves the blank app.
      Skills - source-driven-development: check current Expo SDK docs for the template name and pnpm support.
- [x] 2.2 Add `pnpm-workspace.yaml` with `minimumReleaseAge: 1440` and `allowBuilds` entries only for packages that fail without them; commit `pnpm-lock.yaml`. Verify `pnpm install --frozen-lockfile` succeeds on a clean `node_modules`, and that no `dangerouslyAllowAllBuilds` exists.
      Skills - security-and-hardening: supply-chain settings; source-driven-development: confirm pnpm 12 setting names.
- [x] 2.3 If Metro fails to bundle with isolated `node_modules`, set `nodeLinker: hoisted` and note why in the commit message. Verify web bundle loads.
      Skills - debugging-and-error-recovery: only if bundling fails.
- [x] 2.4 Confirm `.gitignore` covers Expo outputs (`.expo/`, `dist/`, `web-build/`, `node_modules/`, `android/`, `ios/`) and keeps the existing secrets entries. Verify `git status` shows no generated files.
      Skills - none.

## 3. Types

- [x] 3.1 Set `"strict": true` in `tsconfig.json`; add `typecheck` script (`tsc --noEmit`). Verify `pnpm typecheck` passes.
      Skills - none.
- [x] 3.2 Prove: assign a string to a `number` variable; verify `pnpm typecheck` fails; record and revert.
      Skills - test-driven-development: see it fail before trusting it pass.

## 4. Lint

- [x] 4.1 Run `pnpm expo lint` to set up `eslint-config-expo` flat config; add `lint` script (`expo lint`, which caches in `.expo/cache/eslint/` by itself) that fails on errors. Verify `pnpm lint` passes.
      Skills - source-driven-development: current `expo lint` setup.
- [x] 4.2 Add the strict layers from `design.md` in order: `typescript-eslint` strict and stylistic type-checked, core complexity limits, `sonarjs`, `jsdoc` (exported code only), `eslint-comments`. Fix what they flag in the scaffold without any disable comment. Verify `pnpm lint` passes.
      Skills - source-driven-development: each plugin's current flat-config docs.
- [x] 4.3 Prove, one bad example each, each must fail `pnpm lint`: unused variable; un-awaited async call; function over 60 lines; identical `if`/`else` bodies; exported function without a doc comment; `eslint-disable` without a description. Record and revert each.
      Skills - test-driven-development.

## 5. Prettier

- [x] 5.1 Install `prettier`, `eslint-config-prettier` and `eslint-plugin-prettier` with `pnpm expo install`; add `.prettierrc` and `.prettierignore` (lockfile, build output, native folders, `.rumdl_cache/`, `openspec/changes/archive/`, `*.md`); widen the ESLint ignores to the same generated folders; add `eslint-plugin-prettier/recommended` last in the ESLint config; add a `format` script; run `pnpm format` once. Verify `pnpm lint` passes.
      Skills - none.
- [x] 5.2 Prove: misindent a line; verify `pnpm lint` fails with `prettier/prettier`; record and revert.
      Skills - test-driven-development.
- [x] 5.3 Update `lefthook.yml`: `piped: true`, `format` job first (`prettier --write --ignore-unknown {staged_files} && git add {staged_files}`), then `secrets`. Verify `lefthook run pre-commit` passes on a clean tree.
      Skills - none.
- [x] 5.4 Prove: commit an unformatted file on a scratch branch; verify the committed content is formatted (`git show`) and betterleaks ran after format; record, then delete the scratch branch.
      Skills - test-driven-development.

## 6. Unit tests and app variants

- [x] 6.1 Add `jest-expo` config running `*.test.ts(x)` outside `firestore-tests/`; add `test` and `test:coverage` scripts. Verify `pnpm test` fails with "no tests found".
      Skills - source-driven-development: Expo's Jest guide.
- [x] 6.2 Test-first: write tests for the variant table (unset → development; `production` → production ids only; unknown → throws naming allowed values; dev and prod name, bundle id, package and scheme all differ). Verify they fail.
      Skills - test-driven-development: red first.
- [x] 6.3 Implement the variant table and `app.config.ts` per `design.md`, with ids `digital.direforged.gsmdcans` and `digital.direforged.gsmdcans.dev`. Verify `pnpm test` passes, `pnpm test:coverage` prints a report, and `pnpm expo config` shows dev values by default and prod values with `APP_VARIANT=production`.
      Skills - test-driven-development: green, then refactor.
- [x] 6.4 Add `expo-dev-client` and `android` and `ios` scripts that run `scripts/native.sh` (`expo prebuild --clean` when the variant changed, then `expo run:<platform>`). Build and install the development variant, then the production variant, on the Android emulator and the iOS simulator. Verify on each that both apps stay installed under different names, and `git status` shows no `android/` or `ios/`.
      Skills - source-driven-development: current Expo development build docs; debugging-and-error-recovery: only if a native build fails.
- [x] 6.5 Prove: add `expect(1).toBe(2)`; verify `pnpm test` fails; record and revert.
      Skills - test-driven-development.
- [x] 6.6 Add an "App variants" note to `README.md`: how to build, install and start each variant, that Expo Go isn't used, and that `android/` and `ios/` are generated. Verify the commands run as written.
      Skills - documentation-and-adrs.

## 7. Firestore rules

- [x] 7.1 Add `firebase.json` (Firestore emulator only, rules file `firestore.rules`) and `firestore.rules` with the catch-all deny. No `.firebaserc`. Verify `mise exec java@temurin-25 -- pnpm firebase emulators:exec --only firestore --project demo-gsmdcans "echo ok"` prints `ok`.
      Skills - security-and-hardening: deny by default, `demo-` project so nothing real is reachable.
- [x] 7.2 Write rules tests in `firestore-tests/` with `@firebase/rules-unit-testing` and a Node Jest config: signed-out read, signed-in read, write (create, update, delete), nested path, all denied. Add a `test:rules` script: `mise exec java@temurin-25 -- firebase emulators:exec --only firestore --project demo-gsmdcans` around the Node Jest run. Verify `pnpm test:rules` passes while `java -version` still prints 17.
      Skills - test-driven-development: each deny test first seen failing against an allow-all rule.
- [x] 7.3 Prove: change the rule to `allow read, write: if true;`; verify `pnpm test:rules` fails; record and revert.
      Skills - test-driven-development.
- [x] 7.4 Add a "Firestore rules" note to `README.md`: how to run `test:rules`, mise runs it with Java 25 while the repo stays on 17, every new allow rule needs an allow and a deny test. Verify the commands run as written.
      Skills - documentation-and-adrs.

## 8. Local check budget

- [x] 8.1 Add a `check` script running `typecheck`, `lint`, `test`, `test:rules`. Time it on a warm machine with a warm lint cache; verify under 90 seconds and record the time. If over, move `test:rules` to CI only and update the `CONSTRAINTS.md` table to say so.
      Skills - performance-optimization: measure before moving anything.

## 9. Secrets before going public

- [x] 9.1 Prove the commit hook: stage an uncommitted file with a fake token in a known format, run `git commit`; verify betterleaks blocks it and names file and line; record (redacted) and delete the file. Never commit it.
      Skills - security-and-hardening.
- [x] 9.2 Scan full history of all branches with betterleaks (no `--staged`); verify zero findings and record the output. Also check no real people's details are in any file.
      Skills - security-and-hardening: last chance before history is public.

## 10. GitHub workflows and Dependabot config

- [x] 10.1 Add `.github/workflows/ci.yml`: triggers `pull_request` and `push` to `main`; `permissions: contents: read`; `jdx/mise-action` for tools in every job; jobs `types`, `lint`, `test`, `rules`, `secrets` (full history, betterleaks pinned and checksum-verified); `pnpm install --frozen-lockfile`; every action pinned to a full SHA with the tag in a comment. Verify with `actionlint` if available, else by the first run in 11.4.
      Skills - ci-cd-and-automation: quality gates; security-and-hardening: least-privilege tokens, no `pull_request_target`.
- [x] 10.2 Add `.github/workflows/dependency-review.yml` with `actions/dependency-review-action`, `fail-on-severity: high`, pinned SHA, read-only permissions. Verify it runs on the foundation PR in 11.4.
      Skills - ci-cd-and-automation.
- [x] 10.3 Add `.github/dependabot.yml`: weekly `npm` and `github-actions` updates, `cooldown` of 1 day. Verify GitHub shows no config error after push.
      Skills - ci-cd-and-automation.
- [x] 10.4 Commit groups 2–10 as conventional commits on the branch; verify `pnpm check` passes on the final commit and lefthook ran on each.
      Skills - git-workflow-and-versioning: atomic commits.

## 11. Public repo and settings

- [x] 11.1 Create the public repo with `gh repo create` without pushing. Verify with `gh repo view --json visibility`.
      Skills - shipping-and-launch: settings in place before code lands.
- [x] 11.2 Turn on secret scanning, push protection, Dependabot alerts and security updates through `gh api`. Verify by reading `security_and_analysis` back: all enabled. Record the output.
      Skills - security-and-hardening.
- [x] 11.3 Set Actions: default workflow token read-only, PRs can't approve, require actions pinned to full SHA. Verify by reading the settings back.
      Skills - security-and-hardening; ci-cd-and-automation.
- [x] 11.4 Push `main`, push `project-foundation`, open the foundation PR (not draft). Verify `types`, `lint`, `test`, `rules`, `secrets` and `dependency-review` all run and pass; note the exact check names.
      Skills - git-workflow-and-versioning.
- [x] 11.5 Add the `main` ruleset through `gh api`: PR required, required checks from 11.4, block force push and deletion, no bypass actors. Verify by reading the ruleset back.
      Skills - ci-cd-and-automation; security-and-hardening: no bypass on a public repo.

## 12. Prove GitHub-side checks

- [x] 12.1 Prove CI: one draft PR per check with the bad examples from 3.2, 4.3 (unused variable), 5.2, 6.5 and 7.3; verify the matching job fails and the PR shows as blocked; record links, close, delete branches.
      Skills - ci-cd-and-automation.
- [x] 12.2 Prove CI secrets: draft PR from a scratch branch, then add a commit through GitHub's web editor containing an obviously made-up generic API key; verify `secrets` fails and the PR is blocked; record (redacted), close, delete.
      Skills - security-and-hardening.
- [x] 12.3 Prove dependency review: draft PR adding a package version with a known high or critical advisory; verify the check fails and blocks; record, close, delete.
      Skills - security-and-hardening.
- [x] 12.4 Prove pinned-SHA policy: draft PR with a workflow using an action by tag; verify GitHub refuses to run it; record, close, delete.
      Skills - security-and-hardening.
- [x] 12.5 Prove direct push block: `git push origin HEAD:main` with a harmless commit from a scratch branch; verify rejection; record, then drop the commit locally.
      Skills - none.
- [x] 12.6 Document and test break-glass: add `.local/` to `.gitignore` and write `.local/break-glass.md` with the `gh api` commands to set the `main` ruleset's enforcement to `disabled` and back to `active`, and when to use it (only for what a PR can't fix). Run the off command; verify `gh api repos/{owner}/{repo}/rules/branches/main` returns no rules. Run the on command; verify the rules are back and repeat 12.5's direct push, which must be rejected. Record both, without the commands (evidence.md is public).
      Skills - documentation-and-adrs; security-and-hardening: re-enabling is verified, not assumed.
- [x] 12.7 Copy `evidence.md` into the foundation PR description as a checklist; merge the PR through the ruleset. Verify `main` CI passes after merge.
      Skills - code-review-and-quality: review the full diff before merge; git-workflow-and-versioning.

## 13. CodeQL

- [x] 13.1 Turn on CodeQL default setup for JavaScript/TypeScript and Actions through `gh api`; verify the first scan on `main` completes.
      Skills - security-and-hardening.
- [x] 13.2 Add the code scanning rule (CodeQL, security alerts high or higher) to the `main` ruleset; verify by reading the ruleset back.
      Skills - ci-cd-and-automation.
- [x] 13.3 Prove: draft PR that runs untrusted input as code (for example `eval` of a URL query value); verify CodeQL reports high or critical and the PR is blocked; record, close, delete.
      Skills - security-and-hardening.

## 14. Close out

- [x] 14.1 In a short docs PR, update `CONSTRAINTS.md`: status line says all checks are live and proven except changed-lines coverage (deferred to the first feature change); add a Secrets row (betterleaks in CI, pull request and push to `main`, Block); name the lint rule sets, including Prettier, in the Lint row; move Unit out of Planned tests; add the CodeQL evidence. The bar only gets stricter. Verify `rumdl check .` passes and the PR merges through the ruleset.
      Skills - documentation-and-adrs.
- [x] 14.2 In the same docs PR, add `.github/pull_request_template.md`: change name and folder, review order (proposal, specs, code), how it was verified, risk, how to revert, checklist. Add to `CLAUDE.md`: run `/code-review` and `/security-review` before opening a PR. Verify the template pre-fills a new PR.
      Skills - documentation-and-adrs; code-review-and-quality.
- [x] 14.3 Turn on `required_review_thread_resolution` in the `main` ruleset; verify by reading it back.
      Skills - ci-cd-and-automation.

## Workflow follow-up

- Update the global `CLAUDE.md` rule "commit quick docs-only changes straight to main" to use a short PR, since `main` has no bypass.
- Archive the change after review.
