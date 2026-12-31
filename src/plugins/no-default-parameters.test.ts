import { lintWithRule } from './test-utils/lint-with-rule.ts';

test.each([
  ['function load(limit = 10) {}', 1],
  ['const f = function(x = 1) {};', 1],
  ['({ options: { size = 5 } }) => size', 1],
  ['class A { run([, x = 1] = []) {} }', 2],
  ['class A { constructor(x = 1) {} }', 1],
  ['class A { constructor(private x = 1) {} }', 1],
  ['function load({ size = 5, page = 1 } = {}) {}', 3],
  ['function f(x?: number, ...args: string[]) { const {size = 1} = obj; }', 0],
])('checks defaults in %s', async (source, count) => {
  const result = await lintWithRule({
    plugin: 'no-default-parameters.ts',
    ruleId: 'kamaal-parameters/no-default-parameters',
    source,
  });

  expect(result.diagnosticCount).toBe(count);
  expect(result.fixedSource).toBe(source);
});
