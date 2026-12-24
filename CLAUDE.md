# gsmdcans

Expo (React Native) app with Firebase, for attendees and organizers of the GSMDCA National Specialty.

## Verification

- Read `CONSTRAINTS.md` before writing code. Don't weaken it to make a change pass.
- Read `docs/accessibility.md` before changing anything people see or tap.
- Run the local checks with `./scripts/check.sh`. If one fails, fix the cause, not the check. A history secret scan also runs before push, and CI adds the tests for the check scripts.
- Use test-driven development: write a failing test first, then the code. A test written after tends to test what the code does, not what it should do.
- Before opening a PR, run the `review-before-pr` skill. Reviews come from agents that didn't write the code, and should end without waiting on the user.

## General

- Use pnpm, not npm or npx. The lockfile is pnpm's, and other tools would resolve different versions.
- If you notice something unrelated worth changing, mention it and leave it alone. Small PRs are easier to review.
- This repo is public. Don't commit secrets or real people's details. The secret scan catches keys, not names or email addresses.

## Conventions

- TypeScript in strict mode, so type errors show up before the app runs.
- Treat Firestore data as untrusted: check its shape where it's read, then use typed values everywhere else. Old documents, older app versions and anyone the rules allow can write any shape.
- Ask before adding a dependency. Say what it's for and why existing code or Expo doesn't cover it. Each one is more code to trust and keep updated, and it has to work with the Expo SDK.
- Ask before changing Firestore rules, sign-in or who can send pushes. A mistake there exposes people's data or messages every attendee.

## Expo

- Expo breaks APIs every SDK release. Don't trust memory: check the `expo` major version in `package.json`, then read `https://docs.expo.dev/versions/v<major>.0.0/` or start from `https://docs.expo.dev/llms.txt`.
- Add packages with `pnpm expo install <package>`, not `pnpm add`, so versions match the SDK. For dev dependencies, pass `-- -D`, never `-- --dev`: in pnpm, `--dev` leaves regular dependencies out of `node_modules`. Pin `@react-native/*` packages to the exact `react-native` version. Fix mismatches with `pnpm expo install --fix`; diagnose with `pnpm dlx expo-doctor`.
- Prefer Expo's own modules over third-party libraries. They're tested against each SDK release.
- No Expo Go. Run development builds with `pnpm android` and `pnpm ios`.
- `android/` and `ios/` are generated, and regenerating them overwrites any edit. Change native behavior through `app.config.ts` and config plugins.
