#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';

const repositoryRoot = path.resolve(import.meta.dirname, '..');
const distDir = path.join(repositoryRoot, 'dist');

const configs = [
  { moduleName: 'oxlint.js', filename: 'dist/oxlintrc.json' },
  { moduleName: 'swift-format.js', filename: 'swift-format.json' },
];

await Promise.all(
  configs.map(async ({ moduleName, filename }) => {
    const module: unknown = await import(path.join(distDir, moduleName));
    if (!module || typeof module !== 'object' || !('default' in module)) {
      throw new Error(`Missing config export in ${moduleName}`);
    }
    await fs.writeFile(path.join(repositoryRoot, filename), `${JSON.stringify(module.default, null, 2)}\n`);
  }),
);
