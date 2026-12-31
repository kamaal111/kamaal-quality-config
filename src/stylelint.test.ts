import stylelint, { createStylelintConfig } from './stylelint.ts';

test('isolates token globs, overrides and nested rules across configurations', () => {
  const files = ['tokens.css'];
  const config = createStylelintConfig({ tokenFiles: files, astro: true });
  files.push('other.css');
  expect(config.overrides.map(override => override.files)).toEqual([['tokens.css'], ['**/*.astro']]);
  config.rules['function-disallowed-list'].pop();
  expect(stylelint.rules['function-disallowed-list']).toHaveLength(1);
  expect(stylelint.overrides).toEqual([]);
  expect(createStylelintConfig()).toEqual(stylelint);
});
