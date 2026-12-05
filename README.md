# GSMDCA Nationals app

[![CI](https://github.com/DireForged-Digital/gsmdcans/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/DireForged-Digital/gsmdcans/actions/workflows/ci.yml)

An iOS, Android and web app for the GSMDCA National Specialty. Organizers push announcements and enter live results;
attendees and people at home see results, the schedule and event info. Most users are exhibitors, breeders and
owners, many of them not confident with technology, so the app aims for plain English and WCAG 2.2 AA at minimum.
See the [intent](docs/intent/gsmdca-nationals-app.md) and the [capability map](spec/capability-map.md) for the
modules and their build order.

Built with [Expo](https://docs.expo.dev/) and [Expo Router](https://docs.expo.dev/router/introduction/), in
TypeScript.

## Prerequisites

- [mise](https://mise.jdx.dev/), which installs the Node and pnpm versions pinned in [`mise.toml`](mise.toml).
- For a device: an Android emulator, the iOS simulator, or a development build. See
  [Expo's development builds](https://docs.expo.dev/develop/development-builds/introduction/).

## Setup

```bash
mise install
pnpm install
pnpm expo start
```

`pnpm expo start` prints options to open the app on Android, iOS or the web.

## Scripts

| Command | Does |
| --- | --- |
| `pnpm expo start` | Starts the dev server. |
| `pnpm typecheck` | Type-checks with `tsc --noEmit`. |
| `pnpm lint` | Lints with zero warnings allowed. |
| `pnpm test` | Runs Jest with the coverage threshold. |
| `pnpm test:mutation --mutate <files>` | Mutation-tests the given `src/` files; verify runs it on the files a change touches. |
| `pnpm lint:docs` | Lints the Markdown docs. |
| `pnpm expo-doctor` | Checks package versions against the Expo SDK. |
| `pnpm expo install <package>` | Adds a dependency at the version the Expo SDK expects. |

The thresholds behind these checks are in [CONSTRAINTS.md](CONSTRAINTS.md).

## Layout

| Path | Holds |
| --- | --- |
| `src/app/` | Screens: every file is a route, `_layout.tsx` files are navigators. |
| `__tests__/` | Tests. Never in `src/app/`, where every file is a route. |
| `openspec/` | Planned and archived changes (proposal, tasks, verify report), and living specs. |
| `spec/` | The capability map. |
| `docs/` | Intent and architecture decision records ([`docs/adr/`](docs/adr/)). |

## How a change reaches `main`

1. Each change is an [OpenSpec](https://github.com/Fission-AI/OpenSpec) change, planned under `openspec/changes/`
   and built on a `wip/<change>` branch.
2. `/direforged:verify` checks it on the branch: secrets, every [CONSTRAINTS.md](CONSTRAINTS.md) check, a code and
   security review, and spec and docs. It writes the change's `verify.md`, with the commit message.
3. The change is archived, then the branch's checkpoint commits collapse into one commit with the verify.md
   message.
4. A pull request to `main` carries the review record: the [pull request
   template](.github/pull_request_template.md) links the change and its verify report, and records each verify
   stage's result. CI's `checks` job must pass.
5. The pull request is squash-merged with GitHub's button; the commit on `main` keeps the branch commit's message.
   The pull request body never enters `main`'s history.

Nobody pushes to `main` directly. The merge rules are in [AGENTS.md](AGENTS.md#commits),
[ADR 0001](docs/adr/0001-pull-request-merge-gate.md) and [ADR 0002](docs/adr/0002-one-commit-per-change.md).

## Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) (`feat:`, `fix:`, `docs:`,
`chore:` …), checked by commitlint on every commit. Each change is one squash commit on `main`, so release notes
can be generated from the history by a tool such as
[release-please](https://github.com/googleapis/release-please). A breaking change says so with `!` after the type
or a `BREAKING CHANGE:` footer in the body.
