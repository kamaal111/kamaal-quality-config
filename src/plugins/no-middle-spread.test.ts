import { lintWithRule } from './test-utils/lint-with-rule.ts';

const RULE_ID = 'kamaal-objects/no-middle-spread';
const DIAGNOSTIC = /kamaal-objects\(no-middle-spread\)/gu;

test.each([
  ['const result = { a: 1, ...base, b: 2 };', 1],
  ['const result = { ...base, a: 1, ...one, ...two, b: 2, ...overrides };', 2],
  ['const result = { ...base, a: { x: 1, ...one, y: 2 }, ...overrides };', 1],
  ['const result = { a, ...base, [key]: value };', 1],
  ['const result = { a() {}, ...base, get b() { return 2; } };', 1],
])('reports the middle spreads in %s without fixing them', async (source, count) => {
  const result = await lintWithRule({ plugin: 'no-middle-spread.ts', ruleId: RULE_ID, source });

  expect([...result.reportOutput.matchAll(DIAGNOSTIC)]).toHaveLength(count);
  expect(result.reportOutput).toContain('Keep object spreads at the beginning or end of the object literal.');
  expect(result.fixedSource).toBe(source);
});

test.each([
  'const result = {};',
  'const result = { a: 1, b: 2 };',
  'const result = { ...base, ...extra };',
  'const result = { ...base, ...extra, a: 1 };',
  'const result = { a: 1, ...base, ...overrides };',
  'const result = { ...base, a: 1, ...overrides };',
  'const result = { ...base, a: { x: 1, ...nested }, ...overrides };',
  'const result = [first, ...items, last];',
  'call(first, ...items, last);',
  'const { a, ...rest } = source;',
  'const result = <Component first={1} {...props} last={2} />;',
])('accepts %s', async source => {
  const result = await lintWithRule({
    filename: 'fixture.tsx',
    plugin: 'no-middle-spread.ts',
    ruleId: RULE_ID,
    source,
  });

  expect(result.isReported).toBe(false);
  expect(result.fixedSource).toBe(source);
});
