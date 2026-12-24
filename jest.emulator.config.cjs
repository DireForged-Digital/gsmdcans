// Tests that need the Firestore emulator. Run them with `pnpm test:emulator`, not `pnpm test`.
module.exports = {
  preset: "jest-expo/node",
  testMatch: ["**/*.emulator.test.ts"],
};
