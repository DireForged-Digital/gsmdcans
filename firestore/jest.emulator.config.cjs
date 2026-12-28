// Tests that need the Firestore emulator. Run them with `pnpm test:emulator`, not `pnpm test`.
module.exports = {
  rootDir: "..",
  preset: "jest-expo/node",
  testMatch: ["**/*.emulator.test.ts"],
  // Every file uses the same database, so they take turns.
  maxWorkers: 1,
};
