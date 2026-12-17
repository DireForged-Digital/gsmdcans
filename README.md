# gsmdcans

App for attendees and organizers of the GSMDCA National Specialty.

## Setup

Once per machine:

```sh
brew install mise lefthook betterleaks
```

Once per clone:

```sh
mise trust
mise install
lefthook install
```

## App variants

Two variants install side by side: **gsmdcans Dev** (`digital.direforged.gsmdcans.dev`) and **gsmdcans** (`digital.direforged.gsmdcans`). Expo Go isn't used: these are development builds.

```sh
pnpm ios                            # development (default)
pnpm android
APP_VARIANT=production pnpm ios     # production
APP_VARIANT=production pnpm android
```

- Each command builds, installs and starts Metro. Stop Metro with Ctrl+C; the app stays installed.
- To reopen an installed build without rebuilding, run `pnpm start`.
- `android/` and `ios/` are generated and gitignored. Never edit them: change native settings in `app.config.ts`.
- Switching variants regenerates the native folder (slower, about a minute). Same-variant runs reuse it.

## Firestore rules

`firestore.rules` denies every read and write. The tests in `firestore-tests/` run against the local emulator, with no real Firebase project:

```sh
pnpm test:rules
```

- The emulator needs Java 25. The repo default stays Java 17 for Android builds: mise uses 25 for this command only and installs it on first run.
- Every new `allow` rule needs two tests: one that shows the allowed access works, and one that shows a nearby access is still denied.
