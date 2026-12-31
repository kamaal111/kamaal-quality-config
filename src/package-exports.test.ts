import fs from 'node:fs/promises';

import antiSlopPlugin from '@kamaal111/oxlint-plugin-anti-slop';

test('package exports stay in sync', async () => {
  const rootModule = await import('@kamaal111/kamaal-quality-config');
  const stylelintModule = await import('@kamaal111/kamaal-quality-config/stylelint');
  expect(rootModule.default.stylelint).toBe(rootModule.stylelint);
  expect(stylelintModule.default).toBe(rootModule.stylelint);
  const oxlintModule = await import('@kamaal111/kamaal-quality-config/oxlint');
  const oxfmtModule = await import('@kamaal111/kamaal-quality-config/oxfmt');

  expect(rootModule.default.oxlint).toBe(rootModule.oxlint);
  expect(rootModule.default.oxfmt).toBe(rootModule.oxfmt);
  expect(oxlintModule.default).toBe(rootModule.oxlint);
  expect(oxfmtModule.default).toBe(rootModule.oxfmt);

  const oxlintrc = JSON.parse(await fs.readFile('dist/oxlintrc.json', 'utf8'));

  const architecture = await import('@kamaal111/kamaal-quality-config/plugins/no-architecture-disable');
  expect(architecture.default.meta.name).toBe('kamaal-architecture');
  expect(Object.keys(architecture.default.rules)).toEqual(['no-architecture-disable']);
  const zodPlugin = await import('@kamaal111/kamaal-quality-config/plugins/zod');

  const errorsPlugin = await import('@kamaal111/kamaal-quality-config/plugins/no-nested-try');

  expect(errorsPlugin.default.meta.name).toBe('kamaal-errors');
  expect(errorsPlugin.default.rules).toHaveProperty('no-nested-try');
  expect(oxlintrc.rules['kamaal-errors/no-nested-try']).toBe('error');

  const loopsPlugin = await import('@kamaal111/kamaal-quality-config/plugins/prefer-while-true');

  expect(loopsPlugin.default.meta.name).toBe('kamaal-loops');
  expect(oxlintrc.rules['kamaal-loops/prefer-while-true']).toBe('error');
  expect(zodPlugin.default.meta.name).toBe('kamaal-zod');
  expect(zodPlugin.default.rules).toHaveProperty('prefer-nonempty');
  expect(oxlintrc.rules['kamaal-zod/prefer-nonempty']).toBe('error');
  expect(oxlintrc.rules['kamaal-zod/prefer-nullish']).toBe('error');
  expect(oxlintrc.rules['@stylistic/lines-between-class-members'][0]).toBe('error');
  expect(oxlintrc.rules['no-restricted-imports'][0]).toBe('error');
  expect(oxlintrc.rules['no-restricted-properties'][0]).toBe('error');
  const arrowsPlugin = await import('@kamaal111/kamaal-quality-config/plugins/require-multiline-arrow-braces');

  expect(arrowsPlugin.default.meta.name).toBe('kamaal-arrows');
  expect(oxlintrc.rules['kamaal-arrows/require-multiline-arrow-braces']).toBe('error');
  expect(oxlintrc).toHaveProperty('rules');
  expect(oxlintrc).not.toHaveProperty('oxfmt');
  expect(oxlintrc).toEqual(JSON.parse(JSON.stringify(rootModule.oxlint)));
  expect(Object.keys(antiSlopPlugin.rules).every(rule => Object.hasOwn(oxlintrc.rules, `anti-slop/${rule}`))).toBe(
    true,
  );
});

test('Swift format exports and generated JSON preserve the shared style', async () => {
  const rootModule = await import('@kamaal111/kamaal-quality-config');
  const swiftModule = await import('@kamaal111/kamaal-quality-config/swift-format');
  const jsonModule = await import('@kamaal111/kamaal-quality-config/swift-format.json', { with: { type: 'json' } });
  const generated = JSON.parse(await fs.readFile('swift-format.json', 'utf8'));

  expect(rootModule.default.swiftFormat).toBe(rootModule.swiftFormat);
  expect(swiftModule.default).toBe(rootModule.swiftFormat);
  expect(jsonModule.default).toEqual(rootModule.swiftFormat);
  expect(generated).toEqual(rootModule.swiftFormat);
  expect(generated.indentation).toEqual({ spaces: 4 });
  expect(generated.lineLength).toBe(120);
  expect(generated.rules.NeverForceUnwrap).toBe(true);
});

test('Vitest globals are opt-in and default to no wrappers', async () => {
  const preset = await import('@kamaal111/kamaal-quality-config/oxlint/vitest-globals');
  expect(preset.default).toEqual(preset.createVitestGlobalsConfig({ additionalTestBlockFunctions: [] }));
  const base = await import('@kamaal111/kamaal-quality-config/oxlint');
  expect(JSON.stringify(base.default)).not.toContain('kamaal-vitest');
});

test('the Testing Library preset registers only selected rules', async () => {
  const { default: preset } = await import('@kamaal111/kamaal-quality-config/oxlint/testing-library');
  const rules = Object.values<string>(preset.overrides?.[0]?.rules ?? {});

  expect(rules.filter(level => level === 'error')).toHaveLength(21);
  expect(rules.filter(level => level === 'warn')).toHaveLength(1);
}, 30000);
