import { lintWithRule } from './test-utils/lint-with-rule.ts';

function lint(source: string, rule: string, filename?: string, packages?: string[]) {
  return lintWithRule({
    plugin: 'exports.ts',
    ruleId: 'kamaal-exports/' + rule,
    source,
    filename: filename ?? 'a/index.ts',
    packages: packages ?? ['a', 'b', 'a/nested'],
  });
}

describe('no-external-reexports', () => {
  test.each([
    "export {load} from './load'",
    "export * from './lib'",
    "import {z} from 'zod'; export const schema=z.string()",
    "import type {T} from './types'; export type {T}",
    "import x from './x'; export default x",
    "import x from './x'; export = x",
  ])('allows %s', async source => {
    expect((await lint(source, 'no-external-reexports')).isReported).toBe(false);
  });
  test.each([
    "export * from '../b'",
    "export * from '../b/index'",
    "export * from './nested'",
    "export * from './nested/file'",
    "export * as fs from 'node:fs'",
    "export type {T} from '@/types'",
    "export {x} from 'pkg'",
    "import {z as schema} from 'zod'; export {schema}",
    "export {schema as z}; import {z as schema} from 'zod'",
    "import * as x from 'pkg'; export default x",
    "import x from 'pkg'; export = x",
    "import type {T} from 'pkg'; export type {T}",
  ])('rejects %s', async source => {
    expect((await lint(source, 'no-external-reexports')).isReported).toBe(true);
  });
  test('checks parent boundaries and missing manifests', async () => {
    expect((await lint("export * from '../x'", 'no-external-reexports', 'a/nested/index.ts')).isReported).toBe(true);
    expect((await lint("export * from './x'", 'no-external-reexports', 'index.ts', [])).isReported).toBe(true);
  });
});

describe('no-mixed-reexports', () => {
  test.each([
    "const helper=1; export * from './load'",
    "import x from './x'; export default {x}",
    'export const x=1; export default x',
    "import x from './x'; export {x}; export * from './y'",
  ])('allows %s', async source => {
    expect((await lint(source, 'no-mixed-reexports')).isReported).toBe(false);
  });
  test.each([
    ["export * from './load';\nexport const version=1; export const y=2", 2],
    ["export const x=1;\nexport * from './x'", 2],
    ["import x from './x'; const y=2; export {x,y}", 1],
    ["export default x;\nexport const y=2; import x from './x'", 2],
    ["export {x};\nexport default {x}; import x from './x'", 2],
  ] as const)('reports once for %s', async (source, line) => {
    const result = await lint(source, 'no-mixed-reexports');
    expect(JSON.parse(result.reportOutput).diagnostics).toMatchObject([{ labels: [{ span: { line } }] }]);
  });
});
