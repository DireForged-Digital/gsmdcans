# Tasks

Work on branch `wip/ci`. Groups 2 and 3 act on GitHub and cannot be undone silently: the agent shows each command
and the human confirms before group 2 runs.

## 1. Local: dependencies, workflow, Dependabot config

- [x] 1.1 EDIT (agent): remove `packageManager` from `package.json`; regenerate the lockfile
  (`rm pnpm-lock.yaml && pnpm install`, your ruling 2026-12-03); confirm
  `grep -c '^---' pnpm-lock.yaml` prints at most `1` (design 5). Two documents → stop and ask.
- [x] 1.2 EDIT (agent): add `expo-doctor` as a dev dependency (`pnpm expo install` with the dev flag its help
  gives); confirm `pnpm expo-doctor` passes (design 6).
- [x] 1.3 EDIT (human|agent, asked at handoff): `.github/workflows/ci.yml`, job `checks` (design 1–4, 7).
- [x] 1.4 EDIT (human|agent, asked at handoff): `.github/dependabot.yml` (design 12).
- [x] 1.5 CHECK: CONSTRAINTS.md checks pass, plus `pnpm expo export --platform web --output-dir dist`; no test
  edited.

## 2. Publish the repo

- [x] 2.1 Rewrite every commit's author and committer email to `8083981+alyssa-nash@users.noreply.github.com`
  (`git filter-branch --env-filter`, no hooks skipped), then set this repo's `git config user.email` to it;
  confirm `git log --all --format='%ae %ce' | sort -u` shows only the noreply address (your ruling, 2026-12-03).
- [x] 2.2 HUMAN: in GitHub Settings › Emails, turn on "Keep my email addresses private" and "Block command line
  pushes that expose my email".
- [x] 2.3 Run `betterleaks git --redact` over every commit on every ref; confirm it passes (design 9).
- [x] 2.4 Run `gh repo create DireForged-Digital/gsmdcans --public` (empty, no push); turn on secret scanning and push
  protection (`PATCH /repos`, design 11); read both back as `enabled`.
- [x] 2.5 Run `git remote add origin …` and `git push -u origin main`; confirm `main` on GitHub matches local
  `main`.

## 3. GitHub settings

- [x] 3.1 Run the merge-settings `PATCH /repos` (design 10); read back squash only, `PR_TITLE` and `PR_BODY`.
- [x] 3.2 Run the two Actions permission `PUT`s (design 4); read back `read`, `false`, `all_external_contributors`.
- [x] 3.3 Create the ruleset (design 8); confirm in Settings › Rules that the bypass list shows "Repository admin";
  record the `GET …/rulesets/<id>` output.
- [x] 3.4 Enable CodeQL default setup; poll `GET …/code-scanning/default-setup` until `state` is `configured`;
  record its `languages` (`javascript-typescript` required).
- [x] 3.5 Enable Dependabot alerts and security updates (design 11); confirm the dependency graph lists the npm
  packages (`gh api repos/{owner}/{repo}/dependency-graph/sbom --jq '.sbom.packages | length'` > 1).
- [x] 3.6 Run the three alert commands from design 11 against the live repo; confirm each prints a number, `0`.

## 4. CI on a pull request

- [x] 4.1 Push `wip/ci`; open a draft PR to `main`; confirm `gh pr checks` shows `checks` passing.
- [x] 4.2 Push a throwaway branch with one lint error; open a PR; confirm `mergeStateStatus` is `BLOCKED` and
  `checks` failed; close the PR and delete the branch.
- [x] 4.3 Run `printf '%s' "<verify subject> (#1)" | openspec/schemas/direforged/bin/commitlint.sh`; confirm exit 0.

## 5. Docs

- [x] 5.1 `AGENTS.md`: Commits section, landing through a PR squash-merged on GitHub with the verify.md message as
  PR title and body; admin bypass; `wip/<change>` branches are pushed.
- [x] 5.2 `CONSTRAINTS.md`: CI in "Runs at" for docs lint; rows "Web build" and "Expo config"; per-severity
  code-scanning command; single-document lockfile note on the dependency row; CI facts under Behavior found;
  Exceptions row for the admin merge bypass (approved 2026-12-03).
- [x] 5.3 `README.md`: CI badge; how a change reaches `main`.
- [x] 5.4 `docs/adr/0001-pull-request-merge-gate.md`: the merge gate decision (design 8, ADR: yes).
- [x] 5.5 Run `pnpm lint:docs`; confirm it passes.
