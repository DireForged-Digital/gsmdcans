import { renderRouter, screen } from "expo-router/testing-library";

test("the app opens on the home route", async () => {
  await renderRouter("./src/app");
  expect(screen).toHavePathname("/");
});
