# Agent instructions

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform
compatibility.

- Every question to the user uses AskUserQuestion.
- Read [CONSTRAINTS.md](CONSTRAINTS.md) before writing code. Do not weaken it to make a change pass.
- Verify a change with `/direforged:verify`, not `/opsx:verify`.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before
writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch <https://docs.expo.dev/llms.txt> — an index of all Expo docs with corrections to common
   LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

This project uses pnpm (`pnpm-lock.yaml`): run Expo as `pnpm expo …`, never bare `npx` (aliased to `pnpm dlx` in the
developer's shell).

```bash
pnpm expo install <package>  # ALWAYS use instead of pnpm add — resolves SDK-compatible versions
pnpm expo start              # start the dev server
pnpm lint                    # lint
pnpm typecheck               # typecheck
pnpm test                    # tests with coverage
pnpm expo-doctor             # diagnose dependency and config issues
pnpm expo install --fix      # fix incompatible package versions
```

Run the task-end checks in [CONSTRAINTS.md](CONSTRAINTS.md) before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx`
  files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`. Tests live in
  `__tests__/`, never in `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: <https://docs.expo.dev/router/introduction.md>

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates
(`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `pnpm dlx eas-cli@latest <command>`;
substitute that for bare `eas` in docs examples.
Docs: <https://docs.expo.dev/eas/index.md>

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create
  or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a
  development build: `pnpm expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding
  dependencies. Docs: <https://docs.expo.dev/versions/latest/index.md>

## Commits

Conventional Commits, enforced by commitlint (repo `commitlint.config.*`, else direforged's default).

- One commit per OpenSpec change, using the message recorded in its verify.md. The human makes it; the agent
  commits only when asked.
- Checkpoint commits only on a `wip/<change>` branch, made by the agent after each green group, with a
  message such as `chore(<capability>): checkpoint, <slice>`. `wip/<change>` branches are pushed to the public repo:
  a credential that reaches a pushed branch is public and must be rotated, not only removed.
- Verify runs on the branch. After PASS the change lands through a pull request to `main`, which the agent opens
  when asked and the human squash-merges on GitHub. The PR title is the verify.md commit subject and the PR body
  its body, so the squash commit is that message. This replaces direforged's local `git merge --squash` (see
  `docs/adr/0001-pull-request-merge-gate.md`).
- `main` is protected by the `main` ruleset: pull request required, squash merge only, check `checks` must pass, no
  force-push or deletion. A repository admin may merge a PR past a failing check (`CONSTRAINTS.md` Exceptions, E1);
  nobody pushes to `main` directly.
- Validate first: `printf '%s' "<msg>" | openspec/schemas/direforged/bin/commitlint.sh` (exit 0 = valid).
- Hook rejects → fix the rules named in brackets (e.g. `[subject-case]`) and retry. Never `--no-verify`.
