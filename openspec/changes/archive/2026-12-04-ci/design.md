# Design

## Context

At plan time:

- No remote. `gh` is logged in as `alyssa-nash`.
- `mise.toml` pins `node = "26.14.0"` and `pnpm = "12.26.0"`; `package.json` also pins `"packageManager": "pnpm@12.26.0"`.
- `pnpm-lock.yaml` is two YAML documents (`---` at lines 1 and 177; the first holds
  `packageManagerDependencies: pnpm 12.26.0`).
- Every check except mutation already runs locally in seconds: web export 4.1 s, `pnpm dlx expo-doctor` 3.9 s with
  "20/20 checks passed" (run 2026-12-03), tests about 9 s.

## Goals / Non-Goals

**Goals:**

- Every pull request to `main` and every push to `main` runs the `CONSTRAINTS.md` CI checks on a clean machine.
- Nothing merges into `main` without a green CI run, except an admin merging a PR past a failing check.
- The GitHub rows of `CONSTRAINTS.md` (dependency, code-scanning and secret alerts) are switched on and their
  commands are proven against the live repo.

**Non-Goals:**

- Mutation testing in CI (stays at verify, scoped to the staged diff).
- Native builds, EAS, store submission: the release-pipeline change.
- Preview deployments of the web build.
- Editing direforged's installed schema files (`openspec/schemas/direforged/`).

## Decisions

1. **One job, sequential steps**, job id `checks` with `name: checks`, so the required status check context is
   `checks`. Every check together runs in well under a minute, so parallel jobs would add runner start-up and
   repeated installs for no gain. Rejected: a job per check (worth it only past about 10 minutes).
2. **Toolchain from `mise.toml` with `jdx/mise-action@v5`, then `pnpm install --frozen-lockfile`.** The action runs
   `mise install`, exports the tools to `PATH` for later steps, and caches them by default (README: "install: true #
   [default: true] run `mise install`", "cache: true # [default: true] cache mise using GitHub's cache",
   "export_path: true # [default: true] add mise PATH entries to subsequent steps", <https://github.com/jdx/mise-action>).
   `--frozen-lockfile` fails the job if `pnpm-lock.yaml` is out of date with `package.json`. Rejected:
   `pnpm/action-setup` + `actions/setup-node` (two actions; setup-node's `cache: pnpm` needs pnpm installed first,
   README "Package manager should be pre-installed", <https://github.com/actions/setup-node>).
3. **Actions pinned to full commit SHAs**, the tag in a comment:
   `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` and
   `jdx/mise-action@7e2b3c3d1450331892809a84e22e30e3f52c1e92 # v5.5.0`. Resolved 2026-12-03 with
   `gh api repos/<repo>/git/ref/tags/<tag>` (both refs point at a commit, not an annotated tag); the tags are each
   repo's latest release (`gh api repos/<repo>/releases/latest`). A public repo's workflow must not run whatever a
   moved tag points to. Dependabot's `github-actions` ecosystem updates `owner/repo@ref` references
   (<https://docs.github.com/en/code-security/dependabot/ecosystems-supported-by-dependabot/supported-ecosystems-and-repositories>).
4. **Trust boundary.** Triggers are `pull_request` and `push` only, never `pull_request_target`: a fork's PR runs
   with a read-only token and no secrets. `permissions: contents: read`. `actions/checkout` with
   `persist-credentials: false`. No `${{ github.event.* }}` expression inside a `run:` script. The job needs no
   secrets, so Dependabot's PR runs (read-only token, Dependabot secrets only) need nothing extra. Repo-level
   defaults back this up (<https://docs.github.com/en/rest/actions/permissions>):
   `PUT …/actions/permissions/workflow` `{"default_workflow_permissions": "read",
   "can_approve_pull_request_reviews": false}`, and `PUT …/actions/permissions/fork-pr-contributor-approval`
   `{"approval_policy": "all_external_contributors"}`, so a fork PR's workflow waits for the owner's approval
   (task 3.2 reads both back). `concurrency`
   cancels an older run on the same ref.
5. **Unpin pnpm from `package.json`.** Dependabot's docs: "When pnpm writes `pnpm-lock.yaml` as two YAML documents,
   the dependency graph does not detect the dependencies in that file. This is the default format for pnpm 12
   projects that pin a pnpm version." Then Dependabot alerts read 0 whatever the risk, and the
   dependency-vulnerability row of `CONSTRAINTS.md` would pass without checking anything. The human chose to unpin
   (2026-12-03) over `pnpm audit` in CI. `mise.toml` still fixes pnpm 12.26.0 locally and in CI. Removing
   `packageManager` alone does not drop the boot document: pnpm 12.26.0 keeps an existing one through `pnpm
   install`, `--fix-lockfile`, `--lockfile-only`, and with `pmOnFail: ignore` (run 2026-12-03); pnpm's docs say
   only when it is written ([lockfile.md › When a lockfile has two
   documents](https://github.com/pnpm/pnpm/blob/v12.15.0/pnpm/docs/lockfile.md)). So the lockfile is regenerated
   (`rm pnpm-lock.yaml && pnpm install`, the human's ruling 2026-12-03): the result has no boot document, and its
   package list differs from the old one only by the 17 `pnpm` and `@pnpm/exe.*` entries, so no app dependency
   version moved.
6. **`expo-doctor` as a dev dependency**, run as `pnpm expo-doctor`. `AGENTS.md` lists that command, and today it
   prints `Command "expo-doctor" not found`. A dev dependency makes it work locally and in CI, pins its version in
   the lockfile, and lets Dependabot update it. Rejected: `pnpm dlx expo-doctor` (fetches the latest on each run).
7. **Web build:** `pnpm expo export --platform web --output-dir dist` (flags from `pnpm expo export --help`, Expo
   CLI with `expo` 58.1.1). `dist/` is already in `.gitignore`. New `CONSTRAINTS.md` rows "Web build" and "Expo
   config" make both part of the written bar, run at CI.
8. **Merge gate as a repository ruleset** on `~DEFAULT_BRANCH`
   (<https://docs.github.com/en/rest/repos/rules#create-a-repository-ruleset>): `pull_request` with
   `allowed_merge_methods: ["squash"]` and `required_approving_review_count: 0` (a developer cannot approve their
   own PR); `required_status_checks` with context `checks` and `strict_required_status_checks_policy: false` (one
   developer, no concurrent branches); `non_fast_forward`; `deletion`. Bypass: `actor_type: RepositoryRole`,
   `bypass_mode: pull_request`, for the admin role: the admin can merge a PR past a failing check, and cannot push
   to `main` directly. This bypass is a human-approved exception to the CI rows (2026-12-03), recorded in
   `CONSTRAINTS.md` Exceptions and the ADR. The docs give no numeric `actor_id` for admin; task 3.3 sets it,
   confirms in Settings › Rules
   that the bypass list shows "Repository admin", and records the `GET` result in verify.md Evidence. Rejected:
   classic branch protection (rulesets are GitHub's current mechanism). ADR: yes.
9. **Publish order.** `betterleaks git --redact` over every commit on every ref; `gh repo create` empty and
   public; secret scanning and push protection on; then `git push -u origin main`. Push protection is then active
   for the first push.
10. **Squash commit = PR title and body.** `PATCH /repos/{owner}/{repo}` with `allow_squash_merge: true`,
    `allow_merge_commit: false`, `allow_rebase_merge: false`, `squash_merge_commit_title: PR_TITLE`,
    `squash_merge_commit_message: PR_BODY`, `delete_branch_on_merge: true`
    (<https://docs.github.com/en/rest/repos/repos#update-a-repository>). The agent opens the PR with the verify.md
    commit subject as title and its body as body, both already checked with `bin/commitlint.sh`. GitHub appends
    `(#N)` to the subject; task 4.3 checks a subject ending in `(#N)` still passes `bin/commitlint.sh`. GitHub runs no
    commitlint on the merge.
11. **Security settings and alert commands through the REST API.** `PATCH /repos/{owner}/{repo}` with
    `security_and_analysis.secret_scanning` and `secret_scanning_push_protection` `enabled`;
    `PUT …/vulnerability-alerts`; `PUT …/automated-security-fixes`; `PATCH …/code-scanning/default-setup`
    `{"state": "configured"}`, which is asynchronous, so task 3.4 polls `GET …/code-scanning/default-setup` until
    `state` is `configured` and reads which languages it picked (`javascript-typescript` required, `actions`
    expected) (<https://docs.github.com/en/rest/code-scanning/code-scanning#update-a-code-scanning-default-setup-configuration>).
    The code-scanning `severity` filter takes one value, so the `CONSTRAINTS.md` command becomes one call per
    severity, summed:

    ```bash
    a='repos/{owner}/{repo}/code-scanning/alerts?state=open&severity'
    echo $(( $(gh api "$a=critical" --jq length) + $(gh api "$a=high" --jq length) ))
    ```

    Task 3.6 runs all three alert commands against the live repo and records the output.
12. **Dependabot** (`.github/dependabot.yml`), weekly, `commit-message: {prefix: chore, include: scope}`, so
    titles read `chore(deps): bump …` or `chore(deps-dev): bump …` ("any prefix is followed by the type of
    dependencies updated in the commit: `deps` or `deps-dev`", options reference › commit-message). npm: one
    `groups` entry for all updates, so one PR a week. `ignore` follows the versions Expo SDK 58 fixes in
    `node_modules/expo/bundledNativeModules.json` (read 2026-12-03; the human's ruling the same day), so a
    Dependabot PR never moves a package off the SDK's set, which `expo-doctor` in CI would reject:
    - exact pins, every version update ignored: `react` and `react-dom` `19.3.0`, `react-native` `0.88.1`,
      `react-native-reanimated` `4.7.1`, `react-native-worklets` `0.13.0`;
    - `~` ranges, minor and major ignored, patches allowed: `expo` (the SDK itself, `~58.1.1`), `expo-*`, `@expo/*`, `jest-expo`,
      `eslint-config-expo`, `react-native-*` (for example `expo-router ~58.0.34`, `react-native-web ~0.21.4`).

    Packages the SDK does not list (`typescript`, `eslint`, `jest`, …) update normally. The `expo-*` pattern also
    holds `expo-doctor` (not SDK-listed) to patches: accepted, since a wildcard covers `expo-*` packages later
    modules add, where a list of today's 12 would go stale; `expo-doctor` moves forward at each SDK upgrade. An SDK
    upgrade is its own change, through `pnpm expo install --fix`. `ignore` changes only version updates: its
    heading carries only the version-updates marker, and "All dependencies defined in lock files with vulnerable
    dependencies are updated by security updates" (options reference › ignore), so security PRs still come for
    every package. `github-actions`: directory `/`.

## Risks / Trade-offs

- [The admin bypass `actor_id` is wrong] → the API rejects it or the UI shows another role; task 3.3 checks it,
  and the human sets it in the UI if needed.
- [Without `packageManager`, EAS and Corepack no longer read a pnpm version from `package.json`] → the
  release-pipeline change pins pnpm for EAS another way (`mise.toml` or an EAS build setting).
- [A future `packageManager` or `devEngines.packageManager` pin brings the boot document back, and Dependabot goes
  blind again] → the `CONSTRAINTS.md` dependency row states the single-document requirement.
- [direforged's own `schema.yaml:369` and `bin/commit-gate.sh` still describe a local `git merge --squash`] →
  `AGENTS.md` records this project's flow; the plugin text is upstream, not edited here. The commit gate does not
  run on a GitHub merge; verify on the branch and CI on the PR cover it.
- [Dependabot PR bodies can break commitlint's line-length rule in the squash commit] → accepted: GitHub does not
  run commitlint, and those commits are machine-written.
- [The next SDK upgrade changes which packages are exact pins] → that change re-derives the `ignore` list from its
  `bundledNativeModules.json`.
- [The repo lives in the `DireForged-Digital` organization (free plan; the developer is admin, read 2026-12-03 with
  `gh api orgs/DireForged-Digital/memberships/alyssa-nash`), and an organization setting can override a repo's
  Actions permissions: the `PUT` returns 409 "when changing a setting is prevented by the owning organization"] →
  task 3.2 reads both settings back; a 409 means setting the same values at the organization level.
- [The organization separates ownership, not authorship: commits still name `alyssa-nash` through its noreply
  address] → accepted; the Gmail address is what stays private.
- [`expo-doctor` queries Expo's servers; a network failure fails CI] → re-run the job; a repeated failure is a real
  finding.
- [No pnpm store cache: each run downloads packages] → acceptable at this size; add one if the job passes 10 minutes.
