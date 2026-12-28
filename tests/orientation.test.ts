import appConfig from "../app.json";

// WCAG 2.2 AA, 1.3.4: people with a mounted phone or tablet can't always turn it.
test("the app isn't locked to one orientation", () => {
  expect(appConfig.expo.orientation).toBe("default");
});
