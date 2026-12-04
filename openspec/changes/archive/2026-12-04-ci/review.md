# Review

Round: 7

## Findings

### Blocking

None

### Advisory

- A1 · design.md · "The admin bypass `actor_id` is wrong or not allowed on a personal repo" · Stale since the repo
  moved to an organization, where the `RepositoryRole` admin bypass is supported. · Reword to "is wrong".

## Verdict

VERDICT: APPROVE
REVIEWED_SHA: aa23ee3f1709dd9be9568b2965da5203ac4eeca54371adc1b7dce802159a0534

## Rebuttals

Round 1:

- B1: fixed. Design decision 11 and task 3.6: the code-scanning command becomes one call per severity, summed, run
  against the live repo; the Dependabot and secret commands are run there too. CONSTRAINTS.md is in Docs Impact.
- A1: fixed. Proposal and design decision 2: `pnpm install --frozen-lockfile`.
- A2: fixed. Proposal and design decision 1: job id `checks`, `name: checks`.
- A3: fixed. `bypass_mode: pull_request`: the admin can merge a PR past a red check, never push directly. Matches the
  human's "admin rights to squash to main if needed".
- A4: fixed. Design decisions 10 and 12: squash title and message are the PR title and body via `PATCH /repos`;
  Dependabot `commit-message.prefix: chore` with `include: scope`.
- A5: fixed. Proposal and design decision 9: full-history betterleaks scan, create repo, secret scanning and push
  protection, then push.
- A6: fixed. Design decision 12: one grouped npm PR a week; SDK-tied packages held back; SDK upgrades are their own
  change, through `pnpm expo install --fix`.
- A7: fixed. Design decision 4: `persist-credentials: false`, `pull_request` only, no `${{ github.event.* }}` in
  `run:`.
- A8: fixed. Full SHAs in design decision 3, with the `gh api` command that resolved them.
- A9: fixed. Tasks 3.4, 3.5, 4.2: default-setup state polled to `configured` with a completed analysis; a
  deliberately red PR shown blocked, then closed.
- A10: partly rebutted. `openspec/schemas/direforged/` (schema.yaml:369, `bin/commit-gate.sh`, `bin/diff-hash.sh`)
  is installed by the direforged plugin, so an edit here would be overwritten on update. `AGENTS.md` records this
  project's flow; the proposal says `wip/<change>` branches are pushed; design Risks notes the plugin text.
- A11: fixed. CONSTRAINTS.md gains rows "Web build" and "Expo config", run at CI.

Round 2 (advisories, applied before the hash was taken):

- A1: fixed. Design decision 12: every version update of `react-native-*` ignored; majors of `jest-expo` and
  `eslint-config-expo` ignored.
- A2: fixed. Design decision 10: the `(#N)` suffix is checked against `bin/commitlint.sh` in task 4.2.
- A3: fixed. Design decision 8 and proposal Docs Impact: Exceptions row in CONSTRAINTS.md and the ADR record the
  admin bypass, approved 2026-12-03.
- A4: fixed. Proposal Docs Impact notes `docs/adr/` is created.
- A5: declined. The human chose unpinning over `pnpm audit` (2026-12-03); naming another fallback in advance would
  override that choice, so a failed unpin goes back to the human.
- A6: fixed. Design decision 4 states the Dependabot run's token and secrets.

Round 3 (advisories, applied before the hash was taken; post-round-2 edits were markdownlint formatting and the
schema's new headed skip form for mocks.md):

- A1: fixed. Design decision 9: "every commit on every ref".
- A2: fixed. Design decision 4: `actions/permissions/workflow` read-only with no PR approvals, and
  `fork-pr-contributor-approval` `all_external_contributors`, read back in task 3.2.
- A3: fixed. Design Risks: the release-pipeline change pins pnpm for EAS.

Round 4 (during apply: removing `packageManager` did not drop pnpm's boot document; the human ruled to regenerate
the lockfile; design 5 and Risks rewritten with the run results; advisories applied before the hash was taken):

- A1: fixed. Task 1.1 names the regeneration and the ruling.
- A2: fixed. Proposal What Changes: "and regenerate the lockfile".
- A3: fixed. Design Context starts "At plan time".

Round 5 (during apply: design 12 rewritten from SDK 58's `bundledNativeModules.json`, the human's ruling
2026-12-03):

- B1: fixed. Wildcard kept; design 12 says `expo-doctor` is held to patches and why (a list of 12 goes stale as
  modules add `expo-*` packages).
- A1: fixed. "`expo` (the SDK itself, `~58.1.1`)".
- A2: no plan change: task 1.4 is the human's guided step, in progress.

Round 7 (during apply: the human moved the repo to the `DireForged-Digital` organization; advisory applied before
the hash was taken):

- A1: fixed. Design Risks: "The admin bypass `actor_id` is wrong".
