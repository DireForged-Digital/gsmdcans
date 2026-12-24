# gsmdcans

[![Check](https://github.com/DireForged-Digital/gsmdcans/actions/workflows/check.yml/badge.svg)](https://github.com/DireForged-Digital/gsmdcans/actions/workflows/check.yml)

App for attendees and organizers of the GSMDCA National Specialty.

**Status:** early setup. The app is a placeholder screen.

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

3. For mobile, download `google-services.json` and `GoogleService-Info.plist` from the dev Firebase project into the project root. Git ignores them.

4. Run the app. Mobile uses a development build: Android needs Android Studio, iOS needs Xcode:

   ```sh
   pnpm android
   pnpm ios
   pnpm web
   ```

5. Test the Firestore rules in the local emulator. The first run downloads Java and the emulator:

   ```sh
   pnpm test:emulator
   ```

6. Run the checks:

   ```sh
   ./scripts/check.sh
   ```

How we verify work: [docs/verification_process.md](docs/verification_process.md)
