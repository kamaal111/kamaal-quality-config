import { lintWithRule } from './test-utils/lint-with-rule.ts';

const PLUGIN = 'no-nullish-check-first-ternary.ts';

const RULE_ID = 'kamaal-ternary/no-nullish-check-first-ternary';

function lint(source: string) {
  return lintWithRule({ plugin: PLUGIN, ruleId: RULE_ID, source });
}

describe('no-nullish-check-first-ternary', () => {
  test('flags `x == null ? undefined : value` and fixes it to `x != null ? value : undefined`', async () => {
    const result = await lint('export const trimmed = value == null ? undefined : value.trim();\n');

    expect(result.isReported).toBe(true);
    expect(result.fixedSource).toBe('export const trimmed = value != null ? value.trim() : undefined;\n');
  });

  test('flags `x === undefined ? undefined : value` and fixes it to `x !== undefined ? value : undefined`', async () => {
    const result = await lint('export const trimmed = value === undefined ? undefined : value.trim();\n');

    expect(result.isReported).toBe(true);
    expect(result.fixedSource).toBe('export const trimmed = value !== undefined ? value.trim() : undefined;\n');
  });

  test('flags `x == null ? null : value` and fixes it to `x != null ? value : null`', async () => {
    const result = await lint('export const trimmed = value == null ? null : value.trim();\n');

    expect(result.isReported).toBe(true);
    expect(result.fixedSource).toBe('export const trimmed = value != null ? value.trim() : null;\n');
  });

  test('flags `a == null || b == null ? undefined : value` and fixes it to `a != null && b != null ? value : undefined`', async () => {
    const result = await lint('export const pair = a == null || b == null ? undefined : { a, b };\n');

    expect(result.isReported).toBe(true);
    expect(result.fixedSource).toBe('export const pair = a != null && b != null ? { a, b } : undefined;\n');
  });

  test('does not flag `a != null && b != null ? value : undefined`, which already puts the value branch first', async () => {
    const result = await lint('export const pair = a != null && b != null ? { a, b } : undefined;\n');

    expect(result.isReported).toBe(false);
  });

  test('does not flag `x != null ? value : undefined`, which already puts the value branch first', async () => {
    const result = await lint('export const trimmed = value != null ? value.trim() : undefined;\n');

    expect(result.isReported).toBe(false);
  });

  test('does not flag ternaries whose test is unrelated to a nullish check', async () => {
    const result = await lint('export const label = count > 0 ? "some" : "none";\n');

    expect(result.isReported).toBe(false);
  });

  test('allows a nullish check when the first branch produces a value', async () => {
    const result = await lint('export const label = value == null ? "fallback" : value;\n');

    expect(result.isReported).toBe(false);
  });

  test.each([
    ['isLoading ? [] : items', '!(isLoading) ? items : []'],
    ['missing ? {} : { name }', '!(missing) ? { name } : {}'],
    ['disabled ? false : canEdit()', '!(disabled) ? canEdit() : false'],
    ['missing ? undefined : value', '!(missing) ? value : undefined'],
    ['missing ? null : value', '!(missing) ? value : null'],
    ['missing ? [] as const : [...items]', '!(missing) ? [...items] : [] as const'],
    ['missing ? {} satisfies object : ({ ...fields })', '!(missing) ? ({ ...fields }) : {} satisfies object'],
    ['a == null || b > 0 ? undefined : value', '!(a == null || b > 0) ? value : undefined'],
    ['(a ?? b) == null ? [] : items', '(a ?? b) != null ? items : []'],
    ['a != null ? false : canEdit()', '!(a != null) ? canEdit() : false'],
    ['missing ? {} : (first(), second())', '!(missing) ? (first(), second()) : {}'],
  ])('flags `%s` and fixes it to `%s`', async (input, output) => {
    const result = await lint(`export const result = ${input};\n`);

    expect(result.isReported).toBe(true);
    expect(result.fixedSource).toBe(`export const result = ${output};\n`);
    expect((await lint(result.fixedSource)).isReported).toBe(false);
  });

  test.each([
    'x == null ? undefined : []',
    'missing ? [] : ({} as const)',
    'missing ? false : null',
    'isReady ? [item] : []',
    'isReady ? { item } : {}',
    'isReady ? true : false',
  ])('allows `%s`', async expression => {
    const result = await lint(`export const result = ${expression};\n`);

    expect(result.isReported).toBe(false);
  });

  test('reports a ternary with an inline comment and leaves its source intact', async () => {
    const source = 'export const entries = missing ? /* Nothing loaded yet. */ [] : items;\n';
    const result = await lint(source);

    expect(result.isReported).toBe(true);
    expect(result.fixedSource).toBe(source);
  });
});
