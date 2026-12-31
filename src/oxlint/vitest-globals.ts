import { defineConfig } from 'oxlint';

import plugin from '../plugins/vitest-globals.ts';

export interface VitestGlobalsOptions {
  additionalTestBlockFunctions?: readonly string[];
}

export function createVitestGlobalsConfig(options?: VitestGlobalsOptions) {
  const additionalTestBlockFunctions = options?.additionalTestBlockFunctions ?? [];

  const names = additionalTestBlockFunctions.filter(name => name !== 'it' && name !== 'test');

  const rules = Object.fromEntries(
    Object.keys(plugin.rules).map(rule => {
      return [
        `${plugin.meta.name}/${rule}`,
        rule === 'wrapper-expect' ? (['error', names] as const) : ('error' as const),
      ];
    }),
  );

  return defineConfig({
    jsPlugins: [{ name: plugin.meta.name, specifier: '@kamaal111/kamaal-quality-config/plugins/vitest-globals' }],
    overrides: [
      {
        files: ['**/*.test.*', '**/*.spec.*'],
        plugins: ['vitest'],
        rules: {
          ...rules,
          'vitest/no-standalone-expect': ['error', { additionalTestBlockFunctions: names }],
          'vitest/expect-expect': [
            'error',
            { additionalTestBlockFunctions: names, assertFunctionNames: ['expect', 'expectTypeOf'] },
          ],
        },
      },
    ],
  });
}

export default createVitestGlobalsConfig();
