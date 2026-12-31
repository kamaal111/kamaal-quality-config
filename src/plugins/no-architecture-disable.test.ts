import path from 'node:path';

import { isProtected, type NoArchitectureDisableOptions } from './no-architecture-disable.ts';
import { lintWithConfig } from './test-utils/lint-with-rule.ts';

const ruleId = 'kamaal-architecture/no-architecture-disable';

const options = {
  protectedNamespaces: ['architecture/'],
  protectedRules: ['no-restricted-imports', 'no-restricted-properties'],
};

async function reports(source: string, settings: NoArchitectureDisableOptions) {
  const result = await lintWithConfig({
    source,
    ruleId,
    config: {
      jsPlugins: [path.resolve('src/plugins/no-architecture-disable.ts')],
      options: { reportUnusedDisableDirectives: 'off' },
      rules: { [ruleId]: ['error', settings] },
    },
  });

  expect(result.fixedSource).toBe(source);

  return JSON.parse(result.reportOutput).diagnostics.filter(
    (diagnostic: { code: string }) => diagnostic.code === 'kamaal-architecture(no-architecture-disable)',
  ).length;
}

test.each([
  '// eslint-disable-next-line architecture/imports -- temporary',
  '/* oxlint-disable curly, no-restricted-properties */',
  'const a = 1; // oxlint-disable-line no-restricted-imports',
  '/* eslint-disable   architecture/a architecture/b, no-restricted-imports */',
  '// oxlint-disable-next-line -- reason',
])('rejects %s', async source => {
  expect(await reports(source, options)).toBe(1);
});

test.each([
  '// eslint-disable-next-line curly',
  '/* oxlint-enable architecture/imports */',
  '// eslint-disable-next-line curly -- architecture/imports',
  '// oxlint-disable-next-line architecture-extra/imports',
  '/* eslint-disable no-restricted-imports-extra */',
  'const text = "/* oxlint-disable */";',
  '// this mentions eslint-disable architecture/imports',
])('accepts %s', async source => {
  expect(await reports(source, options)).toBe(0);
});

test('counts directives separately', async () => {
  expect(
    await reports('// eslint-disable-next-line architecture/a\n// oxlint-disable-next-line architecture/b', options),
  ).toBe(2);
});

test('has no implicit protected names', async () => {
  expect(await reports('// oxlint-disable-next-line architecture/a', {})).toBe(0);
  expect(await reports('// oxlint-disable-next-line', {})).toBe(1);
});

test.each([
  '/* oxlint-disable */',
  '// eslint-disable-line',
  '/* oxlint-disable kamaal-architecture/no-architecture-disable, architecture/a */',
])('detects %s even when Oxlint filters its report', async source => {
  expect(isProtected(source.slice(2).replace(/\*\/$/u, ''), options)).toBe(true);
  expect(await reports(source, options)).toBe(0);
});

test('accepts independent protection lists', async () => {
  expect(await reports('// oxlint-disable-next-line custom/a', { protectedNamespaces: ['custom/'] })).toBe(1);
  expect(await reports('// eslint-disable-next-line curly', { protectedRules: ['curly'] })).toBe(1);
});
