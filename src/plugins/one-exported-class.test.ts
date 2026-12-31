import { lintWithRule } from './test-utils/lint-with-rule.ts';

test.each([
  ['a.ts', 'export class A {} export default class B {}', 1],
  ['a.tsx', 'export class A {} export default class {}', 1],
  ['a.mts', 'export {B,A}; class A {} class B {} export class C {}', 2],
  ['a.cts', 'class A {} class B {} export {A}; export default B;', 1],
  ['a.ts', 'export class A {} class Helper {}', 0],
  ['a.ts', 'class A {} export { A, A as Alias };', 0],
  ['a.ts', 'export { A,B } from "./other"; export * from "./more";', 0],
  ['a.js', 'export class A {} export class B {}', 1],
])('checks exports in %s %s', async (filename, source, count) => {
  const result = await lintWithRule({
    plugin: 'one-exported-class.ts',
    ruleId: 'kamaal-classes/one-exported-class',
    source,
    filename,
  });

  expect(result.diagnosticCount).toBe(count);
  expect(result.fixedSource).toBe(source);
});
