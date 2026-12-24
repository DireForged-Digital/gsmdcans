import type { ExpoConfig } from "expo/config";

// Builds the dev app unless APP_VARIANT is exactly "production", so a mistake can't reach live data.
// The dev app has its own ID and name, so it installs next to the real one.
// Production has no Firebase files yet. Add them when we go live.
export default function appConfig({ config }: { config: ExpoConfig }): ExpoConfig {
  if (process.env.APP_VARIANT === "production") return config;

  return {
    ...config,
    name: `${config.name} dev`,
    ios: {
      ...config.ios,
      bundleIdentifier: `${config.ios?.bundleIdentifier}.dev`,
      googleServicesFile: "./GoogleService-Info.plist",
    },
    android: {
      ...config.android,
      package: `${config.android?.package}.dev`,
      googleServicesFile: "./google-services.json",
    },
  };
}
