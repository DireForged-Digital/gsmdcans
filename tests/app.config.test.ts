import type { ExpoConfig } from "expo/config";

import appConfig from "../app.config";

const realId = "digital.direforged.gsmdcans";
const realConfig: ExpoConfig = {
  name: "gsmdcans",
  slug: "gsmdcans",
  ios: { bundleIdentifier: realId },
  android: { package: realId },
};

function configFor(variant: string | undefined) {
  if (variant === undefined) delete process.env.APP_VARIANT;
  else process.env.APP_VARIANT = variant;
  return appConfig({ config: realConfig });
}

const variantBefore = process.env.APP_VARIANT;
afterEach(() => {
  if (variantBefore === undefined) delete process.env.APP_VARIANT;
  else process.env.APP_VARIANT = variantBefore;
});

test.each([undefined, "", "Production", "development"])(
  "variant %p builds the dev app with the dev Firebase files",
  (variant) => {
    const config = configFor(variant);

    expect(config.name).toBe("gsmdcans dev");
    expect(config.ios?.bundleIdentifier).toBe(`${realId}.dev`);
    expect(config.android?.package).toBe(`${realId}.dev`);
    expect(config.ios?.googleServicesFile).toBe("./GoogleService-Info.plist");
    expect(config.android?.googleServicesFile).toBe("./google-services.json");
  },
);

test("the production variant keeps the real name and never gets the dev Firebase files", () => {
  const config = configFor("production");

  expect(config.name).toBe("gsmdcans");
  expect(config.ios?.bundleIdentifier).toBe(realId);
  expect(config.android?.package).toBe(realId);
  expect(config.ios?.googleServicesFile).toBeUndefined();
  expect(config.android?.googleServicesFile).toBeUndefined();
});
