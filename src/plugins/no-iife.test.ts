import { lintWithRule } from './test-utils/lint-with-rule.ts';

function lint(source: string) {
  return lintWithRule({ plugin: 'no-iife.ts', ruleId: 'kamaal-functions/no-iife', source });
}

describe('no-iife', () => {
  test.each([
    'const answer = (() => 42)();',
    'void async function work() {}();',
    '(function () {}).call(this);',
    '(() => 1)["apply"](null);',
    '(() => 1).bind(null)();',
    '((() => 1) as () => number)();',
    '(0, () => 1)();',
    'new (function () {})();',
    '(() => 1)`value`;',
  ])('reports %s', async expression => {
    const source = `${expression}\n`;
    const result = await lint(source);

    expect(result.isReported).toBe(true);
    expect(result.fixedSource).toBe(source);
  });

  test.each([
    'function answer() { return 42; } const value = answer();',
    'const answer = () => 42; const value = answer();',
    'const values = items.map(() => 1);',
    'schedule(function work() {});',
    'const invoke = (() => 1).bind(null);',
  ])('allows %s', async source => {
    const result = await lint(`${source}\n`);

    expect(result.isReported).toBe(false);
  });
});
