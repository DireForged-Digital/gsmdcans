# Proposal

## Why

The `CONSTRAINTS.md` checks run only on the developer's machine, and the dependency, code-scanning and secret rows
name GitHub checks that do not exist yet. Build order step 3 ([capability map](../../../spec/capability-map.md)) puts
the repo on GitHub and runs every check on a clean machine before anything reaches `main`.

## Tier

full: adds dependencies (GitHub Actions, `expo-doctor`) and changes how commits reach `main`.

## What Changes

- Publish the repo, in this order: scan the full git history with `betterleaks`; create the public repo
  `DireForged-Digital/gsmdcans` empty (a GitHub organization, free plan, the developer is admin); turn on secret
  scanning and push protection; push `main`. `wip/<change>` branches are pushed from then on.
- Add `.github/workflows/ci.yml`: on every pull request to `main` and every push to `main`, job `checks` installs
  Node and pnpm from `mise.toml`, runs `pnpm install --frozen-lockfile`, then `pnpm typecheck`, `pnpm lint`,
  `pnpm test` (coverage threshold), `pnpm lint:docs`, `pnpm expo-doctor` and `pnpm expo export --platform web`.
- Add `.github/dependabot.yml`: weekly version updates for npm (grouped, Expo SDK packages held to the SDK) and
  GitHub Actions, with `chore(deps)` commit messages.
- Turn on Dependabot alerts and security updates, CodeQL default setup, and secret scanning with push protection.
- Squash merges only, with the PR title and body as the commit message.
- Add a ruleset on `main`: pull request required, squash merge only, check `checks` must pass, no force-push or
  deletion. Repository admins may merge a PR past a failing check; nobody pushes to `main` directly.
- Remove the pnpm pin from `package.json` (`packageManager`) and regenerate the lockfile, so pnpm 12 writes a
  single-document `pnpm-lock.yaml` that Dependabot's dependency graph can read. `mise.toml` still pins pnpm for
  local runs and CI.
- Add `expo-doctor` as a dev dependency: `pnpm expo-doctor`, listed in `AGENTS.md`, fails today with
  `Command "expo-doctor" not found`.
- **BREAKING** (workflow): a change lands through a pull request squash-merged on GitHub, not a local
  `git merge --squash`.

## Capabilities

### New Capabilities

None. CI is repo tooling: no app behavior changes (`skip_specs: true`).

### Modified Capabilities

None.

## Libraries & Tools

| Library / Tool | Version | Used for |
| --- | --- | --- |
| Node.js | 26.14.0 (`mise.toml`) | runtime in CI |
| pnpm | 12.26.0 (`mise.toml`) | install and scripts in CI |
| GitHub Actions: `actions/checkout` | v7.0.1 | check out the repo |
| GitHub Actions: `jdx/mise-action` | v5.5.0 | install Node and pnpm from `mise.toml`, cached |
| `expo-doctor` | 1.21.9 | Expo SDK dependency and config check |
| Expo CLI (`expo export`) | from `expo` ~58.1.1 | web bundle build |
| Dependabot, CodeQL default setup, secret scanning, rulesets | GitHub, December 2026 | the GitHub rows of `CONSTRAINTS.md`, merge gate |
| `betterleaks` | 1.10.1 | full-history secret scan before the first push (`betterleaks git --redact`) |
| `gh` CLI | installed | create the repo and apply settings through the REST API |

## Docs Impact

- `AGENTS.md`: Commits section (pull request, squash on GitHub with the verify.md message, admin bypass).
- `CONSTRAINTS.md`: "Runs at" gains CI for docs lint; new rows "Web build" and "Expo config" (CI); the
  code-scanning command becomes one call per severity; Behavior found by running the checks gains CI facts; the
  dependency row notes the single-document lockfile requirement; Exceptions gains the admin merge bypass.
- `README.md`: CI badge and how a change reaches `main`.
- `docs/adr/0001-pull-request-merge-gate.md`: new ADR for the merge flow; creates `docs/adr/`, the first ADR.

## Screens

none
