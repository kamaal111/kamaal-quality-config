import { defineConfig } from 'oxlint';

import kamaalQuality from './src/index.ts';

export default defineConfig({
  overrides: [{ files: ['src/cli.ts', 'scripts/publish.ts'], rules: { 'no-console': 'off' } }],
  extends: [kamaalQuality.oxlint],
  env: kamaalQuality.oxlint.env,
  ignorePatterns: [...(kamaalQuality.oxlint.ignorePatterns ?? []), '.pnpm-store/**', 'dist/**/*'],
});
