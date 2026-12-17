import type { ConfigContext, ExpoConfig } from 'expo/config';
import { resolveVariant } from './src/config/variant.ts';

/**
 * Expo config for the variant named by `APP_VARIANT`. Shared values come from `app.json`.
 * @param context Expo's config context.
 * @param context.config The static config from `app.json`.
 * @returns The config with the variant's name, ids and scheme.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  // Expo types process.env loosely, so check the value before using it.
  const raw: unknown = process.env.APP_VARIANT;
  const variant = resolveVariant(typeof raw === 'string' ? raw : undefined);
  return {
    ...config,
    name: variant.name,
    slug: 'gsmdcans',
    scheme: variant.scheme,
    ios: { ...config.ios, bundleIdentifier: variant.bundleIdentifier },
    android: { ...config.android, package: variant.androidPackage },
  };
};
