import antiSlopPlugin from '@kamaal111/oxlint-plugin-anti-slop';
import { defineConfig, type DummyRuleMap } from 'oxlint';

import { pluginRules } from './plugin-rules.ts';
import consistentInlineTypeImportsPlugin from './plugins/consistent-inline-type-imports.ts';
import exportsPlugin from './plugins/exports.ts';
import architecturePlugin from './plugins/no-architecture-disable.ts';
import noDefaultParametersPlugin from './plugins/no-default-parameters.ts';
import noEmptyFirstTernaryPlugin from './plugins/no-empty-first-ternary.ts';
import noIifePlugin from './plugins/no-iife.ts';
import noMiddleSpreadPlugin from './plugins/no-middle-spread.ts';
import noNestedTryPlugin from './plugins/no-nested-try.ts';
import noReturnErrorPlugin from './plugins/no-return-error.ts';
import oneExportedClassPlugin from './plugins/one-exported-class.ts';
import preferWhileTruePlugin from './plugins/prefer-while-true.ts';
import requireMultilineArrowBracesPlugin from './plugins/require-multiline-arrow-braces.ts';
import zodPlugin from './plugins/zod.ts';

export interface ImportRestriction {
  message?: string;
  importNames?: string[];
  allowImportNames?: string[];
}

interface Restrictions {
  properties?: readonly { object: string; property: string; message?: string }[];
  importPaths?: readonly (string | (ImportRestriction & { name: string }))[];
  importPatterns?: readonly (ImportRestriction & ({ regex: string } | { group: string[] }))[];
}

const reflectionMessage = 'Use typed access or validate unknown input.';

export function createOxlintRestrictions(options?: Restrictions) {
  const properties = options?.properties ?? [];
  const importPaths = options?.importPaths ?? [];
  const importPatterns = options?.importPatterns ?? [];

  return {
    'no-restricted-imports': [
      'error',
      {
        paths: [...importPaths],
        patterns: [
          {
            regex: '^node:',
            allowImportNames: ['default'],
            message: "Use a default import for Node.js modules, for example: import path from 'node:path';",
          },
          ...importPatterns,
        ],
      },
    ],
    'no-restricted-properties': [
      'error',
      { property: '_unsafeUnwrap', message: 'Check isOk() before accessing value.' },
      { property: '_unsafeUnwrapErr', message: 'Check isErr() before accessing error.' },
      {
        object: 'Object',
        property: 'assign',
        message: 'Use explicit typed assignments or object spread instead of Object.assign.',
      },
      ...['globalThis', 'window', 'self', 'global'].map(object => ({
        object,
        property: 'Reflect',
        message: reflectionMessage,
      })),
      ...[
        'getOwnPropertyDescriptor',
        'getOwnPropertyDescriptors',
        'getOwnPropertyNames',
        'getOwnPropertySymbols',
        'getPrototypeOf',
        'setPrototypeOf',
        'defineProperty',
        'defineProperties',
      ].map(property => ({ object: 'Object', property, message: reflectionMessage })),
      ...properties,
    ],
  } satisfies DummyRuleMap;
}

const antiSlopRules = pluginRules('anti-slop', Object.keys(antiSlopPlugin.rules));

const consistentInlineTypeImportsRules = pluginRules(
  consistentInlineTypeImportsPlugin.meta.name,
  Object.keys(consistentInlineTypeImportsPlugin.rules),
);

const noEmptyFirstTernaryRules = pluginRules(
  noEmptyFirstTernaryPlugin.meta.name,
  Object.keys(noEmptyFirstTernaryPlugin.rules),
);

const noIifeRules = pluginRules(noIifePlugin.meta.name, Object.keys(noIifePlugin.rules));

const noMiddleSpreadRules = pluginRules(noMiddleSpreadPlugin.meta.name, Object.keys(noMiddleSpreadPlugin.rules));

const noNestedTryRules = pluginRules(noNestedTryPlugin.meta.name, Object.keys(noNestedTryPlugin.rules));

const zodRules = pluginRules(zodPlugin.meta.name, Object.keys(zodPlugin.rules));

const preferWhileTrueRules = pluginRules(preferWhileTruePlugin.meta.name, Object.keys(preferWhileTruePlugin.rules));

const requireMultilineArrowBracesRules = pluginRules(
  requireMultilineArrowBracesPlugin.meta.name,
  Object.keys(requireMultilineArrowBracesPlugin.rules),
);

export default defineConfig({
  plugins: ['typescript', 'unicorn', 'oxc', 'vitest'],
  jsPlugins: [
    {
      name: architecturePlugin.meta.name,
      specifier: '@kamaal111/kamaal-quality-config/plugins/no-architecture-disable',
    },
    { name: noReturnErrorPlugin.meta.name, specifier: '@kamaal111/kamaal-quality-config/plugins/no-return-error' },
    { name: exportsPlugin.meta.name, specifier: '@kamaal111/kamaal-quality-config/plugins/exports' },
    {
      name: oneExportedClassPlugin.meta.name,
      specifier: '@kamaal111/kamaal-quality-config/plugins/one-exported-class',
    },
    {
      name: noDefaultParametersPlugin.meta.name,
      specifier: '@kamaal111/kamaal-quality-config/plugins/no-default-parameters',
    },
    {
      name: noIifePlugin.meta.name,
      specifier: '@kamaal111/kamaal-quality-config/plugins/no-iife',
    },
    {
      name: noMiddleSpreadPlugin.meta.name,
      specifier: '@kamaal111/kamaal-quality-config/plugins/no-middle-spread',
    },
    {
      name: noNestedTryPlugin.meta.name,
      specifier: '@kamaal111/kamaal-quality-config/plugins/no-nested-try',
    },
    { name: '@stylistic', specifier: '@kamaal111/kamaal-quality-config/plugins/stylistic' },
    {
      name: requireMultilineArrowBracesPlugin.meta.name,
      specifier: '@kamaal111/kamaal-quality-config/plugins/require-multiline-arrow-braces',
    },
    {
      name: preferWhileTruePlugin.meta.name,
      specifier: '@kamaal111/kamaal-quality-config/plugins/prefer-while-true',
    },
    {
      name: zodPlugin.meta.name,
      specifier: '@kamaal111/kamaal-quality-config/plugins/zod',
    },
    { name: 'anti-slop', specifier: '@kamaal111/kamaal-quality-config/plugins/anti-slop' },
    { name: 'import-js', specifier: '@kamaal111/kamaal-quality-config/plugins/import' },
    {
      name: consistentInlineTypeImportsPlugin.meta.name,
      specifier: '@kamaal111/kamaal-quality-config/plugins/consistent-inline-type-imports',
    },
    {
      name: noEmptyFirstTernaryPlugin.meta.name,
      specifier: '@kamaal111/kamaal-quality-config/plugins/no-empty-first-ternary',
    },
  ],
  options: { typeAware: true, reportUnusedDisableDirectives: 'error' },
  overrides: [
    {
      files: ['**/*.ts', '**/*.tsx', '**/*.mts', '**/*.cts'],
      rules: {
        ...pluginRules(noReturnErrorPlugin.meta.name, Object.keys(noReturnErrorPlugin.rules)),
        ...pluginRules(oneExportedClassPlugin.meta.name, Object.keys(oneExportedClassPlugin.rules)),
        'no-restricted-globals': ['error', { name: 'Reflect', message: reflectionMessage }],
      },
    },
  ],
  categories: { correctness: 'error' },
  rules: {
    ...antiSlopRules,
    ...createOxlintRestrictions(),
    ...noNestedTryRules,
    ...zodRules,
    ...preferWhileTrueRules,
    ...requireMultilineArrowBracesRules,
    ...consistentInlineTypeImportsRules,
    ...noEmptyFirstTernaryRules,
    ...noMiddleSpreadRules,
    ...pluginRules(noDefaultParametersPlugin.meta.name, Object.keys(noDefaultParametersPlugin.rules)),
    ...noIifeRules,
    ...pluginRules(exportsPlugin.meta.name, Object.keys(exportsPlugin.rules)),
    '@stylistic/lines-between-class-members': [
      'error',
      {
        enforce: [
          { blankLine: 'always', prev: '*', next: 'method' },
          { blankLine: 'always', prev: 'method', next: '*' },
        ],
      },
    ],
    curly: 'error',
    'typescript/parameter-properties': 'error',
    'typescript/no-deprecated': 'error',
    'typescript/consistent-type-imports': 'error',
    'typescript/no-non-null-assertion': 'error',
    'typescript/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
    'typescript/no-explicit-any': 'error',
    'typescript/ban-ts-comment': ['error', { minimumDescriptionLength: 10 }],
    'typescript/no-duplicate-enum-values': 'error',
    'typescript/no-empty-object-type': 'error',
    'typescript/no-extra-non-null-assertion': 'error',
    'typescript/no-misused-new': 'error',
    'typescript/no-namespace': 'error',
    'typescript/no-non-null-asserted-optional-chain': 'error',
    'typescript/no-require-imports': 'error',
    'typescript/no-this-alias': 'error',
    'typescript/no-unnecessary-type-constraint': 'error',
    'typescript/no-unsafe-declaration-merging': 'error',
    'typescript/no-unsafe-function-type': 'error',
    'typescript/no-wrapper-object-types': 'error',
    'typescript/prefer-as-const': 'error',
    'typescript/prefer-namespace-keyword': 'error',
    'typescript/triple-slash-reference': 'error',
    'typescript/no-dynamic-delete': 'error',
    'typescript/no-extraneous-class': 'error',
    'typescript/no-invalid-void-type': 'error',
    'typescript/no-non-null-asserted-nullish-coalescing': 'error',
    'typescript/prefer-literal-enum-member': 'error',
    'typescript/unified-signatures': 'error',
    'typescript/adjacent-overload-signatures': 'error',
    'typescript/array-type': 'error',
    'typescript/ban-tslint-comment': 'error',
    'typescript/class-literal-property-style': 'error',
    'typescript/consistent-generic-constructors': 'error',
    'typescript/consistent-indexed-object-style': 'error',
    'typescript/consistent-type-definitions': 'error',
    'typescript/no-confusing-non-null-assertion': 'error',
    'typescript/no-inferrable-types': 'error',
    'typescript/prefer-for-of': 'error',
    'typescript/prefer-function-type': 'error',
    'oxc/no-accumulating-spread': 'error',
    'vitest/no-conditional-expect': 'error',
    'vitest/expect-expect': 'error',
    'anti-slop/no-runtime-typeof': ['error', { allowInTypeGuards: true }],
    'unicorn/no-abusive-eslint-disable': 'error',
    'no-nested-ternary': 'error',
    'import-js/order': [
      'error',
      {
        groups: ['builtin', 'external', ['internal', 'parent', 'sibling', 'index']],
        'newlines-between': 'always',
        alphabetize: { order: 'asc', caseInsensitive: true },
      },
    ],
  },
  env: { builtin: true },
});
