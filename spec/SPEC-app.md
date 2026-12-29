# Spec: App-wide (V1)

Status: approved 2026-12-24

What every module in the [capability map](capability-map.md) follows. Module specs only cover what's theirs, and say so if they differ from this.

## Platforms

A universal app: one codebase that runs on iOS, Android and web. In every spec:

- **App** means all three.
- **Mobile** means iOS and Android.
- **Web** means the browser version.

Every module builds and checks its screens on all three as it goes. Web differs from mobile only here:

- No announcements or dashboard, so web opens on the schedule.
- No offline storage. An open page keeps what it has loaded, but reopening it needs a connection.
- Everything works with a keyboard, with visible focus.
- Layouts fit wide screens as well as phone-sized ones.
- Each screen sets its own page title, so browser tabs, history and screen readers can tell them apart.

## Behavior

### Light and dark mode

- Every screen follows the device's setting and switches with it while open. There's no separate setting in the app.
- Every color comes from one shared set with a light and a dark version.

### Accessibility

Every screen follows [docs/accessibility.md](../docs/accessibility.md), in light and dark mode. The UI design has to meet it too, before screens are built.

### Times

- Always the venue's local time (Doswell, Virginia: `America/New_York`), whatever the device is set to. Family at home sees the same times as people at the show, with the zone named on screen.
- Shown in 12 or 24-hour form, following the device's setting. 12-hour if a browser doesn't say.
- Event times are stored as venue local dates and times, so showing them never converts anything.

### Loading, offline and errors

| Situation | What people see |
| --- | --- |
| First load | Loading message |
| Offline, loaded before | Saved content, with a note that it may be out of date. On web, only while the page stays open |
| Offline, never loaded | Message that a connection is needed. Loads by itself once connected |
| Nothing published | A message saying so, worded by each module |
| Read fails | Error message and a retry button |
| One item has a bad shape | That item is skipped and logged. The rest still show |

## Data

- Each module owns its Firestore collections and describes them in its own spec.
- Everything the app shows without sign-in is public. Private data, such as registrations, never goes in those collections.
- Rules start closed. Each module spec says what it opens.

## Publishing scripts

For data the developer publishes from a laptop:

- Input files stay on the laptop and are ignored by git, because they may name real people. The repo gets example files with made-up data.
- A script checks everything first. If anything is invalid, it writes nothing and names the problem.
- `--dry-run` lists what would change and writes nothing.
- Scripts write to the emulator unless told to use the live project with `--live`.

## Tech stack

Expo SDK 58, React Native 0.88 and strict TypeScript, already in place. **Approving this spec approves these additions**, each installed by the first module that needs it:

| Package | Why |
| --- | --- |
| `expo-router` and the packages it requires | Linked screens, and tabs later. [Expo's recommended navigation](https://docs.expo.dev/router/introduction/) |
| `@react-native-firebase/app`, `@react-native-firebase/firestore` | Firestore with offline storage on mobile. The Firebase JS SDK supports Firestore on React Native ["except persistence"](https://firebase.google.com/support/guides/environments_js-sdk) |
| `firebase` | Firestore on web. React Native Firebase's web version [has no live updates](https://rnfirebase.io/platforms) |
| `react-native-web`, `react-dom`, `@expo/metro-runtime` | [Expo's web support](https://docs.expo.dev/workflow/web/) |
| `expo-localization` | Reads the device's [12 or 24-hour setting](https://docs.expo.dev/versions/v58.0.0/sdk/localization/) |
| `expo-system-ui` | Android ignores the dark mode setting [without it](https://docs.expo.dev/develop/user-interface/color-themes/) |
| `expo-font`, `@expo-google-fonts/source-serif-4`, `@expo-google-fonts/atkinson-hyperlegible` | The [design's fonts](https://docs.expo.dev/develop/user-interface/fonts/). Approved with the design |
| `expo-build-properties` | iOS build setting that [React Native Firebase needs](https://rnfirebase.io/) |
| `firebase-admin` (dev) | Publishing scripts |
| `@firebase/rules-unit-testing`, `firebase-tools` (dev) | Rules tests and the local emulator |
| `fast-check` (dev) | Generated inputs for property tests |

## Commands

Existing:

```sh
pnpm ios
pnpm android
pnpm test
./scripts/check.sh
```

Added by `schedule`, the first module:

```sh
pnpm web              # the app in a browser
pnpm emulator         # local Firestore
pnpm test:emulator    # rules, Firestore reads and publishing scripts
```

## Project structure

```text
src/app/           Screens only
src/<module>/      Each module's types, logic and components
src/theme/         Light and dark colors, text styles and layout sizes
src/firebase/      The only folder in the app that imports Firebase. One file for mobile, one for web,
                   and shared document shape checks
scripts/           Publishing and check scripts
firestore/         Security rules and their tests
tests/             Tests of the app's settings
```

Tests sit next to the code, except for acceptance tests, which are in `acceptance/`, and tests of root settings files, which are in `tests/`. Expo Router needs test files kept out of `src/app/`.

## Code style

Check the shape once, where the data is read. Everything else uses the typed value.

```ts
export function parseEvent(id: string, data: unknown): ParsedEvent {
  if (!isRecord(data)) return { problem: "isn't a set of fields" };

  const { title, startsAt } = data;
  if (!isText(title)) return { problem: "title must be text" };
  if (!isVenueTime(startsAt)) return { problem: "startsAt must be a real date and time" };

  return { event: { id, title, startsAt } };
}
```

Shortened: the real one covers every field.

## Testing strategy

Failing test first, as `CLAUDE.md` requires. `CONSTRAINTS.md` lists the checks to add as each part arrives.

| What | How | Runs in |
| --- | --- | --- |
| Logic and shape checks | Jest, plus property tests for tricky logic | `check.sh` |
| Screens, including every loading, offline and error state | Jest and React Native Testing Library, finding controls by role and label | `check.sh` |
| Contrast of every text and background pair, in light and dark mode | Jest | `check.sh` |
| Rules, Firestore reads and publishing scripts | Emulator | CI |
| Main user flows | End-to-end tests with Maestro | The laptop, before PRs that change screens |

## Boundaries

- **Always:** check document shapes in `src/firebase/`, and do a dry run before publishing live.
- **Ask first:** packages not listed here or in an approved module spec, and any change to approved rules or data fields.
- **Never:** commit service account keys, Firebase config files or real input files. Never run tests against the live project.

## Every module is done when

- [ ] Its own success criteria are met on iOS, Android and web.
- [ ] Every loading, offline and error state has a passing test.
- [ ] Its screens meet `docs/accessibility.md` in light and dark mode, and switch when the device does.
- [ ] Its screens work in portrait and landscape, at 200% text size.
- [ ] On mobile, after one load, its content opens in airplane mode, including after a restart.
- [ ] On web, it works with only a keyboard, on phone-sized and wide screens.
- [ ] Rules tests prove what's allowed and what's denied.
- [ ] `./scripts/check.sh` passes in under 90 seconds.
