import { renderRouter, screen } from "expo-router/testing-library";

jest.mock("./firebase/events", () => ({ watchEvents: () => () => {} }));

test("the app opens on its first screen", async () => {
  await renderRouter("./src/app", { initialUrl: "/" });

  expect(screen).toHavePathname("/");
  expect(screen.getByText("National Specialty Schedule")).toBeOnTheScreen();
});
