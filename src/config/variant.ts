const BASE_ID = 'digital.direforged.gsmdcans';

/** Which build of the app: development installs next to production. */
export type AppVariant = 'development' | 'production';

/** What makes a variant a separate app on a device: its name, ids and URL scheme. */
export interface VariantConfig {
  variant: AppVariant;
  name: string;
  bundleIdentifier: string;
  androidPackage: string;
  scheme: string;
}

const VARIANTS: Record<AppVariant, VariantConfig> = {
  development: {
    variant: 'development',
    name: 'gsmdcans Dev',
    bundleIdentifier: `${BASE_ID}.dev`,
    androidPackage: `${BASE_ID}.dev`,
    scheme: 'gsmdcans.dev',
  },
  production: {
    variant: 'production',
    name: 'gsmdcans',
    bundleIdentifier: BASE_ID,
    androidPackage: BASE_ID,
    scheme: 'gsmdcans',
  },
};

function isAppVariant(value: string): value is AppVariant {
  return Object.hasOwn(VARIANTS, value);
}

/**
 * Looks up the app's name and ids for a variant.
 * @param value - The `APP_VARIANT` environment value; missing means development.
 * @returns The variant's name, ids and scheme.
 * @throws {Error} When the value isn't a known variant. The message lists the allowed ones.
 */
export function resolveVariant(value: string | undefined): VariantConfig {
  const variant = value ?? 'development';
  if (!isAppVariant(variant)) {
    throw new Error(
      `Unknown APP_VARIANT "${variant}". Use one of: ${Object.keys(VARIANTS).join(', ')}.`,
    );
  }
  return VARIANTS[variant];
}
