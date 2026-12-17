import type { ConfigContext, ExpoConfig } from 'expo/config';
import { resolveVariant } from './src/config/variant.ts';

export default ({ config }: ConfigContext): ExpoConfig => {
  const variant = resolveVariant(process.env.APP_VARIANT);
  return {
    ...config,
    name: variant.name,
    slug: 'gsmdcans',
    scheme: variant.scheme,
    ios: { ...config.ios, bundleIdentifier: variant.bundleIdentifier },
    android: { ...config.android, package: variant.androidPackage },
  };
};
