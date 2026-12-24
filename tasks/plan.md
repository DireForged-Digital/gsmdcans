# Implementation plan: schedule

Source specs: [SPEC-schedule.md](../spec/SPEC-schedule.md) and [SPEC-app.md](../spec/SPEC-app.md)

Tasks and checkboxes: [todo.md](todo.md)

Status: approved 2026-12-24

## Overview

Build the agenda, the event screen and the publishing script on iOS, Android and web. Risky setup comes first, then data and logic, then the UI design for approval, then screens. Everything runs against the emulator. Publishing to the live project comes later. Each task is a commit or two that leaves the app working, grouped into four PRs.

## Order

```text
Phase 0: Agree      0 Acceptance tests in plain words ── user approves

Phase 1: Setup      1 Firebase project ── 4 Mobile builds with Firebase
                    2 Rules and emulator
                    3 Router and web ──── 4, 5 Venue clock

Phase 2: Data       6 Event shape ── 7 Publishing script
                                  ├─ 8 Live reads
                                  ├─ 9 Agenda logic
                                  └─ 10 Showing times

Phase 3: Design     11 UI design ── user approves

Phase 4: Screens    12 Colors ── 13 Agenda ── 14 Verify skill
                                           ├─ 15 Loading, offline and errors
                                           ├─ 16 Opening place and updates
                                           └─ 17 Event screen ── 18 End-to-end test ── 19 Final checks

Later               20 Publish live
```

Task 11 only needs the specs, so the design can start any time.

## PRs

| PR | Tasks | What it delivers |
| --- | --- | --- |
| 1. Setup | 2-5 | Rules, emulator, and all three platforms building with Firebase |
| 2. Data | 6-10 | Publish a schedule to the emulator and read it live, with the date and time logic |
| 3. Agenda | 12-16 | The working agenda, in light and dark mode |
| 4. Event screen | 17-19 | Event details, the end-to-end test and the final checks |

Task 0 goes in the PR with the specs and this plan. Tasks 1 and 11 are the Firebase console and the design, so they have no PR. Task 20 gets one when it's scheduled.

## How we know it's done

| Level | Question | Where |
| --- | --- | --- |
| Task | Did this step do its job? | The checkboxes in `todo.md` |
| Feature | Does it do what people need? | Acceptance tests, approved by the user in plain words before any code |
| Every change | Is it finished to our standard? | `CONSTRAINTS.md`, `check.sh`, `review-before-pr`, and the agent-skills plugin's Definition of Done |

- Each acceptance test has an ID, such as `SCH-01`, used in the plain-words version and in the test's name, so a missing one is easy to spot.
- Each one is automated in the PR that builds its behavior, failing first. They can't all be added up front: `check.sh` would fail until the last PR, and `CONSTRAINTS.md` doesn't allow skipped tests.
- Ones that run in Jest are their own check in `check.sh`. Ones that need a real device or the emulator run in Maestro or CI.

## Decisions

- **`App.tsx` stays until the agenda exists.** The first Router screen shows it, so `App.test.tsx` is deleted once, in task 13, as agreed.
- **Emulator tests are separate from `pnpm test`.** They're named `*.emulator.test.ts` and run in CI, which keeps `check.sh` fast.
- **Java 25 is used only for the emulator.** [It needs that version](https://firebase.google.com/docs/emulator-suite/install_and_configure), and changing Java for everything could break Android builds.
- **The publishing script is TypeScript run by Node.** It uses the same shape check as the app, so the two can't disagree about what a valid event is.
- **The mobile Firestore file stays tiny.** React Native Firebase needs a phone, so Jest can't run it against the emulator. The web file and shared code are tested in CI, and the end-to-end test covers mobile.
- **The app reads every stored event and picks the latest year itself.** Simple while there's one year. Revisit before 2028's events are published.

## New tools to approve

Approving this plan approves these:

| Tool | Why |
| --- | --- |
| `fast-check` (dev) | Generates the many events the property tests need. Jest has nothing built in |
| Maestro | End-to-end tests on iOS, Android and web, and [Expo documents it](https://docs.expo.dev/tutorial/cicd/e2e-tests/). [Web support is in beta](https://docs.maestro.dev/platform-support/web-desktop-browser). Runs on the laptop before PRs that change screens, not in CI, because mobile builds in CI are slow |

## Risks

| Risk | Impact | What we do |
| --- | --- | --- |
| Firebase doesn't build with SDK 58 on a platform | High | Task 4 proves it before any feature code |
| Free Firestore allows [50,000 reads a day](https://firebase.google.com/docs/firestore/quotas). At 40 events, that's about 1,250 full loads, and results will add more | High during the week | The user is OK with the paid Blaze plan on a low budget. Extra reads are [about $0.03 per 100,000](https://cloud.google.com/firestore/pricing), depending on region. Alerts only send email, and [spend caps don't cover Firestore yet](https://firebase.google.com/docs/projects/billing/spend-caps), so check again in task 20 |
| Time zone support is missing on mobile | Medium | Task 5 tests it on both. If it fails, stop and ask before adding a package |
| The agenda jumps when an event above moves (SCH-49) | Medium | Task 13 tests this first, on all three platforms, before the rest of the agenda |
| Maestro's web beta is unreliable | Low | Test web with the `verify` skill instead |

## What only the user can do

- **Task 0:** approve the acceptance tests.
- **Task 1:** register the apps in the Firebase console.
- **Task 11:** approve the design.
- **Task 20, later:** approve publishing the rules, and provide the real schedule.
