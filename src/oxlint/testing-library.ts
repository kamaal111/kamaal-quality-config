import { defineConfig } from 'oxlint';

import { pluginRules } from '../plugin-rules.ts';
import dom from '../plugins/jest-dom.ts';
import custom from '../plugins/testing-library-custom.ts';
import library from '../plugins/testing-library.ts';

const plugins = [library, dom, custom];

export default defineConfig({
  jsPlugins: plugins.map(({ meta: { name } }) => ({
    name,
    specifier:
      '@kamaal111/kamaal-quality-config/plugins/' +
      (name === 'kamaal-testing-library' ? 'testing-library-custom' : name),
  })),
  overrides: [
    {
      files: ['**/*.test.tsx', '**/*.spec.tsx', '**/*.test.jsx', '**/*.spec.jsx'],
      rules: {
        ...pluginRules(library.meta.name, Object.keys(library.rules)),
        ...pluginRules(dom.meta.name, Object.keys(dom.rules)),
        ...pluginRules(custom.meta.name, Object.keys(custom.rules)),
        'testing-library/no-node-access': 'warn',
      },
    },
  ],
});
