# gsmdcans

[![Check](https://github.com/DireForged-Digital/gsmdcans/actions/workflows/check.yml/badge.svg)](https://github.com/DireForged-Digital/gsmdcans/actions/workflows/check.yml)

App for attendees and organizers of the GSMDCA National Specialty.

**Status:** early. The agenda works with a local copy of the database. The screen for each event comes next.

## Stack

- Expo (React Native)
- Firebase

## Getting started

1. Install [mise](https://mise.jdx.dev). It installs every other tool at the version this repo pins.

2. Clone, then run:

   ```sh
   mise install
   mise exec -- lefthook install
   mise exec -- pnpm install
   ```

3. Add the Firebase config. For mobile, download `google-services.json` and `GoogleService-Info.plist` from the dev Firebase project into the project root. For web, copy the web app's config from the same place into `.env.local`. Git ignores all three.

   ```sh
   EXPO_PUBLIC_FIREBASE_API_KEY=
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
   EXPO_PUBLIC_FIREBASE_APP_ID=
   ```

   While developing, the app and the publishing script only use the local emulator.

4. Run the app. Mobile uses a development build: Android needs Android Studio, iOS needs Xcode:

   ```sh
   pnpm android
   pnpm ios
   pnpm web
   ```

5. Test the Firestore rules, the publishing script and live reading in the local emulator. The first run downloads Java and the emulator:

   ```sh
   pnpm test:emulator
   ```

6. Publish the example schedule to the emulator. Keep `pnpm emulator` running in one terminal, and in another:

   ```sh
   pnpm schedule:publish scripts/schedule.example.json --dry-run
   pnpm schedule:publish scripts/schedule.example.json
   ```

   Git ignores the real schedule, `schedule.json`, because it names real people.

7. Run the checks:

   ```sh
   ./scripts/check.sh
   ```

How we verify work: [docs/verification_process.md](docs/verification_process.md)
