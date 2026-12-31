import { createOxlintRestrictions, oxlint } from './index.ts';

test('composing restrictions leaves the base and subsequent calls unchanged', () => {
  const before = structuredClone(oxlint);
  const defaults = createOxlintRestrictions();

  const extended = createOxlintRestrictions({
    properties: [{ object: 'Object', property: 'freeze' }],
    importPaths: ['lodash'],
    importPatterns: [{ group: ['legacy/*'] }],
  });

  expect(extended).not.toEqual(defaults);
  expect(createOxlintRestrictions()).toEqual(defaults);
  expect(oxlint).toEqual(before);
  expect(oxlint.options).toEqual({ typeAware: true, reportUnusedDisableDirectives: 'error' });
});
