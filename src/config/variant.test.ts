import { resolveVariant } from './variant';

describe('resolveVariant', () => {
  it('builds development when no variant is chosen', () => {
    const config = resolveVariant(undefined);

    expect(config.variant).toBe('development');
    expect(config.bundleIdentifier).toBe('digital.direforged.gsmdcans.dev');
    expect(config.androidPackage).toBe('digital.direforged.gsmdcans.dev');
  });

  it('builds production with production ids only', () => {
    const config = resolveVariant('production');

    expect(config.variant).toBe('production');
    expect(config.bundleIdentifier).toBe('digital.direforged.gsmdcans');
    expect(config.androidPackage).toBe('digital.direforged.gsmdcans');
    expect(Object.values(config).join(' ')).not.toMatch(/dev/i);
  });

  it('rejects an unknown variant and names the allowed ones', () => {
    expect(() => resolveVariant('staging')).toThrow(/development.*production/);
  });

  it('rejects an empty variant instead of falling back to development', () => {
    expect(() => resolveVariant('')).toThrow(/development.*production/);
  });

  it.each(['name', 'bundleIdentifier', 'androidPackage', 'scheme'] as const)(
    'gives each variant its own %s, so both install side by side',
    (field) => {
      expect(resolveVariant('development')[field]).not.toBe(resolveVariant('production')[field]);
    },
  );

  it('shows that the development app is the development build', () => {
    expect(resolveVariant('development').name).toMatch(/dev/i);
  });
});
