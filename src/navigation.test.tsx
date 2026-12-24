import { renderRouter, screen } from "expo-router/testing-library";

test("the app opens on its first screen", async () => {
  await renderRouter("./src/app", { initialUrl: "/" });

  expect(screen).toHavePathname("/");
  expect(screen.getByText("Open up App.tsx to start working on your app!")).toBeOnTheScreen();
});
