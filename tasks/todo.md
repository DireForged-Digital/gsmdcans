# Tasks: schedule

Plan: [plan.md](plan.md). Every task needs a failing test first and `./scripts/check.sh` passing. The `review-before-pr` skill runs once per PR, and the plan lists which tasks go in each.

A task is done when its boxes are checked with evidence, and it meets the agent-skills plugin's Definition of Done.

## Phase 0: Agree

### Task 0: Write the acceptance tests in plain words

- [x] Every behavior and success criterion in the schedule spec has at least one test with an ID, including offline, errors and things that should be refused
- [x] Each says the starting point, what someone does and what they should see, with no code
- [x] Each says where it will run: Jest, emulator, Maestro or by hand

**Verify:** the user approves them. **Depends on:** nothing. **Files:** `spec/ACCEPTANCE-schedule.md`.

## Phase 1: Setup

### Task 1: Set up the Firebase project (user)

- [x] In the dev Firebase project, iOS and Android apps are registered as `digital.direforged.gsmdcans.dev`, plus a web app
- [x] The two mobile config files are in the repo folder and the web config is in `.env.local`, once task 4 has git ignoring the mobile files

**Verify:** the Firebase console shows three apps. **Depends on:** nothing. **Files:** none in git.

### Task 2: Add Firestore rules and the emulator

- [x] Anyone can read `events`. Every write, and every other collection, is denied
- [x] `pnpm emulator` and `pnpm test:emulator` work, using Java 25 only for the emulator
- [x] CI runs the emulator tests, and `CONSTRAINTS.md` lists them under "Enforced"

**Verify:** `pnpm test:emulator`, and CI passes. **Depends on:** nothing. **Files:** `firebase.json`, `firestore.rules`, `firestore.rules.emulator.test.ts`, `package.json`, `check.yml`.

### Task 3: Add Expo Router and web

- [x] The current placeholder shows through Router on iOS, Android and web
- [x] `pnpm web` works, and `App.test.tsx` still passes unchanged

**Verify:** open it on all three. **Depends on:** nothing. **Files:** `index.ts`, `src/app/_layout.tsx`, `src/app/index.tsx`, `app.json`, `package.json`.

### Task 4: Add Firebase to the mobile builds

- [x] iOS and Android build and start with React Native Firebase
- [x] Web builds without it
- [x] Git ignores the mobile config files and service account keys

**Verify:** `pnpm ios`, `pnpm android` and `pnpm web`. **Depends on:** 1 for the config files, 3. **Files:** `app.json`, `app.config.ts`, `package.json`, `.gitignore`.

### Task 5: Get the current time at the venue

- [x] Returns Doswell's local date and time from any device time zone, including across the November clock change
- [x] Gives the right answer on a real iOS and Android build, not only in Jest

**Verify:** `pnpm test`, then compare on both with the device set to Pacific time. **Depends on:** 3. **Files:** `src/schedule/venueTime.ts` and its test.

### Checkpoint: Setup

- [x] All three platforms build and start
- [x] Rules tests pass in CI
- [x] User reviews before phase 2

## Phase 2: Data

### Task 6: Define an event and check its shape

- [x] Accepts every valid event in the spec, including ones with fields the app doesn't know
- [x] Rejects missing or wrong fields, impossible dates, and an `endsAt` that isn't after `startsAt`
- [x] Property tests show it never throws, whatever it's given

**Verify:** `pnpm test`. **Depends on:** nothing. **Files:** `src/schedule/event.ts`, `src/firebase/parseEvent.ts`, its test, `package.json`.

### Task 7: Publish a schedule to the emulator

- [x] Follows every publishing rule in both specs: all or nothing, warnings, one year per file, no deletes
- [x] `--dry-run` lists changes and writes nothing
- [x] The repo has an example file with made-up events, and git ignores the real one

**Verify:** `pnpm test:emulator`, then publish the example file. **Depends on:** 2, 6. **Files:** `scripts/publish-schedule.mts`, its test, `schedule.example.json`, `package.json`, `.gitignore`.

### Task 8: Read events live

- [x] Gives the screen loading, events, offline or error, and updates when an event changes
- [x] Skips and logs an event with a bad shape
- [x] Lint fails if anything outside `src/firebase/` imports Firebase

**Verify:** `pnpm test` and `pnpm test:emulator`. **Depends on:** 4, 6, 7. **Files:** `src/firebase/events.ts`, `src/firebase/events.web.ts`, a shared file and its test, `.oxlintrc.json`.

### Task 9: Work out the agenda

- [x] Picks the latest year, groups by day and sorts by time
- [x] Finds in progress, ended and next events, following the spec for overlaps, missing end times and cancelled events
- [x] Finds where the agenda opens before, during and after the Specialty

**Verify:** `pnpm test`, including property tests. **Depends on:** 6. **Files:** `src/schedule/agenda.ts` and its test.

### Task 10: Show dates and times

- [x] Shows 12 or 24-hour time from the device's setting, and 12-hour if a browser doesn't say
- [x] Shows the same time whatever the device's time zone

**Verify:** `pnpm test`, run in several time zones. **Depends on:** 6. **Files:** `src/schedule/formatTime.ts`, its test, `package.json`.

### Checkpoint: Data

- [x] The example schedule publishes to the emulator, and web and mobile can read it
- [x] User reviews before screens

## Phase 3: Design

### Task 11: Design the agenda and event screen

- [x] Covers light and dark, phone-sized and wide, and every loading, offline, empty and error state
- [x] Sets the color for each status, and settles whether to use icons
- [x] Meets `docs/accessibility.md`

**Verify:** the user approves it. **Depends on:** nothing. **Files:** none in the app.

### Checkpoint: Design

- [x] User approves the design. No screen work starts before this

## Phase 4: Screens

### Task 12: Add the shared colors

- [x] Light and dark colors match the design, and follow the device's setting
- [x] A test checks the contrast of every text and background pair

**Verify:** `pnpm test`, then switch each platform to dark. **Depends on:** 11. **Files:** `src/theme/colors.ts`, its test, `app.json`, `package.json`.

### Task 13: Show the agenda

- [x] First, a rough list proves the screen stays put when an event above it moves, on iOS, Android and web
- [x] Shows every event by day, with "In progress", "Ended" and "Cancelled"
- [x] Screen readers get each row as one clear sentence, and day headers as headings
- [x] `App.tsx` and `App.test.tsx` are gone, with the `Floor-approved` line in the commit
- [x] Acceptance tests are their own check in `check.sh`, replacing its note, and `CONSTRAINTS.md` lists them under "Enforced"

**Verify:** `pnpm test`, then all three platforms with the example schedule. **Depends on:** 3, 8, 9, 10, 12. **Files:** `src/app/index.tsx`, `src/schedule/AgendaList.tsx`, `src/schedule/EventCard.tsx`, tests, plus the two deleted.

### Task 14: Add the `verify` skill

- [x] Launches the app, tries a change, tries something that should fail, and takes a screenshot
- [x] Repeats at 200% text size and in landscape

**Verify:** run it on the agenda. **Depends on:** 13. **Files:** `.claude/skills/verify/SKILL.md`, `CONSTRAINTS.md`.

### Task 15: Handle loading, offline and errors

- [x] Every row of the table in `SPEC-app.md` has a passing test
- [ ] Changes are announced on iOS and Android

**Verify:** `pnpm test`, then airplane mode with a restart on mobile. **Depends on:** 13. **Files:** `src/app/index.tsx`, `src/schedule/AgendaMessage.tsx`, a test.

### Task 16: Open at the right place and stay current

- [x] Opens where the spec says before, during and after the Specialty
- [x] Labels update within a minute, and right away on return to the app, without scrolling

**Verify:** `pnpm test`, then watch an event start and end in the emulator. **Depends on:** 13. **Files:** `src/schedule/AgendaList.tsx`, `src/schedule/useVenueNow.ts`, tests.

### Task 17: Show an event

- [ ] Tapping an event opens its details, which update while open
- [ ] An unknown ID says "Event not found", with a way back
- [ ] On web, opening an event's address directly works

**Verify:** `pnpm test`, then all three platforms. **Depends on:** 13. **Files:** `src/app/events/[id].tsx`, `src/schedule/EventDetails.tsx`, a test.

### Task 18: Add the end-to-end test

- [ ] Opens the agenda, taps an event and goes back, on iOS, Android and web
- [ ] Sees a change published to the emulator while the app is open

**Verify:** run it on all three. **Depends on:** 17. **Files:** `.maestro/schedule.yaml`, `package.json`, `CONSTRAINTS.md`.

### Task 19: Check every success criterion

- [ ] Every acceptance test ID has a passing test or a dated check by hand
- [ ] Everything in both specs' checklists passes with the example schedule, or is listed as waiting for task 20
- [ ] VoiceOver, TalkBack and a keyboard on web can use both screens

**Verify:** by hand on all three platforms. **Depends on:** 18. **Files:** the specs' checkboxes.

### Checkpoint: Screens

- [ ] Agenda to event and back works on all three platforms
- [ ] User tries the app and accepts it

## Later: go live

Not scheduled. Start it when the user asks.

### Task 20: Publish to the live project (with the user)

- [ ] Firestore exists in a US region, in production mode. The region can't be changed later
- [ ] The rules are live, and the user approved it first
- [ ] `--live` works after a dry run, using a Google sign-in on the laptop so there's no key file to leak. This needs the Google Cloud CLI
- [ ] The project is on the Blaze plan with a low budget and alerts. The user picks the amount, from an estimate of the week's reads
- [ ] Every event in the real schedule shows on the right day at the right time

**Verify:** a published change reaches an open app within 10 seconds. **Depends on:** 1, 19. **Files:** `scripts/publish-schedule.mts`, its test, `README.md`.
