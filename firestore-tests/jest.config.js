/**
 * Jest config for Firestore rules tests. Runs in Node against the emulator,
 * started by `pnpm test:rules`. Kept apart from `pnpm test`, which needs no emulator.
 */
module.exports = {
  preset: 'jest-expo/node',
  passWithNoTests: false,
};
