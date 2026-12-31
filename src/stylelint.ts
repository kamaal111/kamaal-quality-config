import module from 'node:module';

interface Options {
  tokenFiles?: readonly string[];
  astro?: boolean;
}

function astroSyntax() {
  try {
    return module.createRequire(import.meta.url).resolve('postcss-html');
  } catch (cause) {
    throw new Error('Install postcss-html to lint Astro files.', { cause });
  }
}

export function createStylelintConfig(options?: Options) {
  const { tokenFiles = [], astro = false } = options ?? {};

  const overrides: { files: string[]; rules?: Record<string, null>; customSyntax?: string }[] = [];

  if (tokenFiles.length > 0) {
    overrides.push({
      files: [...tokenFiles],
      rules: {
        'color-no-hex': null,
        'color-named': null,
        'function-disallowed-list': null,
      },
    });
  }

  if (astro) {
    overrides.push({ files: ['**/*.astro'], customSyntax: astroSyntax() });
  }

  return {
    rules: {
      'color-no-hex': true,
      'color-named': 'never',
      'function-disallowed-list': [/^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)$/i],
      'declaration-no-important': true,
      'declaration-property-value-disallowed-list': {
        '/^(font-size|gap|row-gap|column-gap|margin(-.+)?|padding(-.+)?)$/': [/\d(?:px|rem|em|vw|vh|%)/i],
      },
    },
    overrides,
  };
}

export default createStylelintConfig();
