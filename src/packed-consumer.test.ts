import childProcess from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import url from 'node:url';

import packageJSON from '../package.json' with { type: 'json' };

const repositoryRoot = url.fileURLToPath(new URL('../', import.meta.url));

const consumerNode = process.env.CONSUMER_NODE ?? process.execPath;

const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'quality-config-packed-consumer-'));

afterAll(async () => {
  await fs.rm(workspace, { recursive: true, force: true });
});

const tarball = path.join(workspace, 'quality-config.tgz');

async function installConsumer(cwd: string, tooling: Record<string, string | undefined>) {
  await fs.writeFile(
    path.join(cwd, 'package.json'),
    JSON.stringify({
      private: true,
      type: 'module',
      dependencies: { [packageJSON.name]: `file:${tarball}`, ...tooling },
    }),
  );

  childProcess.execFileSync('pnpm', ['install', '--ignore-scripts'], { cwd, timeout: 60_000 });
}

beforeAll(async () => {
  childProcess.execFileSync('pnpm', ['pack', '--out', tarball], {
    cwd: repositoryRoot,
    encoding: 'utf8',
    timeout: 60_000,
  });

  await installConsumer(workspace, {
    oxlint: packageJSON.devDependencies.oxlint,
    'oxlint-tsgolint': packageJSON.devDependencies['oxlint-tsgolint'],
  });

  await fs.writeFile(
    path.join(workspace, '.oxlintrc.json'),
    JSON.stringify({ extends: [`node_modules/${packageJSON.name}/dist/oxlintrc.json`] }),
  );

  await fs.writeFile(
    path.join(workspace, 'oxlint.config.ts'),
    "import config from '@kamaal111/kamaal-quality-config/oxlint';\nexport default config;\n",
  );

  await fs.writeFile(path.join(workspace, 'clean.js'), 'export const answer = 42;\n');
}, 120_000);

test('packed exports and generated configuration load in the consumer runtime', () => {
  const consumer = childProcess.spawnSync(
    consumerNode,
    [
      '--input-type=module',
      '--eval',
      `import fs from 'node:fs/promises';
       import css, { createStylelintConfig } from "@kamaal111/kamaal-quality-config/stylelint";
       import { stylelint } from "@kamaal111/kamaal-quality-config";
       import assert from "node:assert/strict";
       assert.equal(quality.stylelint, stylelint);
       assert.equal(css, stylelint);
       assert.throws(() => createStylelintConfig({ astro: true }), /Install postcss-html/);
       import quality, { oxfmt, oxlint, swiftFormat } from '@kamaal111/kamaal-quality-config';
       import oxfmtConfig from '@kamaal111/kamaal-quality-config/oxfmt';
       import oxlintConfig from '@kamaal111/kamaal-quality-config/oxlint';
       import swiftConfig from '@kamaal111/kamaal-quality-config/swift-format';
       import swiftJSON from '@kamaal111/kamaal-quality-config/swift-format.json' with { type: 'json' };
       import importsPlugin from '@kamaal111/kamaal-quality-config/plugins/consistent-inline-type-imports';
       import ternaryPlugin from '@kamaal111/kamaal-quality-config/plugins/no-empty-first-ternary';
       import functionsPlugin from '@kamaal111/kamaal-quality-config/plugins/no-iife';
       import errorsPlugin from '@kamaal111/kamaal-quality-config/plugins/no-nested-try';
       import arrowsPlugin from '@kamaal111/kamaal-quality-config/plugins/require-multiline-arrow-braces';

       const { default: loopsPlugin } = await import('@kamaal111/kamaal-quality-config/plugins/prefer-while-true');

       const { default: zodPlugin } = await import('@kamaal111/kamaal-quality-config/plugins/zod');

       const entrypoint = import.meta.resolve('@kamaal111/kamaal-quality-config');
       const generatedConfig = JSON.parse(await fs.readFile(new URL('./oxlintrc.json', entrypoint), 'utf8'));
       const installedSwiftConfig = JSON.parse(await fs.readFile('node_modules/@kamaal111/kamaal-quality-config/swift-format.json', 'utf8'));
       const metadata = JSON.parse(await fs.readFile(new URL('../package.json', entrypoint), 'utf8'));

       console.log(JSON.stringify({
         exportIdentities: [quality.oxlint === oxlint, quality.oxfmt === oxfmt, oxlintConfig === oxlint, oxfmtConfig === oxfmt],
         swiftExportIdentities: [quality.swiftFormat === swiftFormat, swiftConfig === swiftFormat],
         swiftConfig: swiftFormat,
         swiftJSON,
         installedSwiftConfig,
         pluginNames: [importsPlugin.meta.name, ternaryPlugin.meta.name, zodPlugin.meta.name, loopsPlugin.meta.name, arrowsPlugin.meta.name, errorsPlugin.meta.name, functionsPlugin.meta.name],
         style: oxfmt,
         generatedConfig,
         config: oxlint,
         engine: metadata.engines.node,
       }));`,
    ],
    { cwd: workspace, encoding: 'utf8', timeout: 30_000 },
  );

  expect(consumer.error).toBeUndefined();
  expect(consumer.stderr).toBe('');
  expect(consumer.status).toBe(0);

  const result = JSON.parse(consumer.stdout);

  for (const config of [result.config, result.generatedConfig]) {
    expect(config.rules['kamaal-exports/no-external-reexports']).toBe('error');
    expect(config.rules['kamaal-exports/no-mixed-reexports']).toBe('error');
  }

  expect(result.exportIdentities).toEqual([true, true, true, true]);
  expect(result.pluginNames).toEqual([
    'kamaal-imports',
    'kamaal-ternary',
    'kamaal-zod',
    'kamaal-loops',
    'kamaal-arrows',
    'kamaal-errors',
    'kamaal-functions',
  ]);
  expect(result.style).toEqual({ printWidth: 120, arrowParens: 'avoid', singleQuote: true });
  expect(result.config.overrides).toContainEqual(
    expect.objectContaining({
      rules: expect.objectContaining({
        'kamaal-results/no-return-error': 'error',
        'kamaal-classes/one-exported-class': 'error',
      }),
    }),
  );
  expect(result.generatedConfig).toEqual(result.config);

  for (const config of [result.config, result.generatedConfig]) {
    expect(config.jsPlugins).toContainEqual({
      name: 'kamaal-architecture',
      specifier: '@kamaal111/kamaal-quality-config/plugins/no-architecture-disable',
    });
    expect(config.rules).not.toHaveProperty('kamaal-architecture/no-architecture-disable');
  }

  expect(result.config.rules).toMatchObject({
    'kamaal-parameters/no-default-parameters': 'error',
    'typescript/parameter-properties': 'error',
  });
  expect(result.config.rules).not.toHaveProperty('kamaal-classes/one-exported-class');
  expect(result.swiftExportIdentities).toEqual([true, true]);
  expect(result.swiftJSON).toEqual(result.swiftConfig);
  expect(result.installedSwiftConfig).toEqual(result.swiftConfig);
  expect(result.swiftConfig.indentation).toEqual({ spaces: 4 });
  expect(result.engine).toBe('>=22.12.0');
});

function lintJson(configuration: string, ...files: string[]) {
  return childProcess.spawnSync(
    consumerNode,
    ['node_modules/oxlint/bin/oxlint', '-c', configuration, '--format', 'json', ...files],
    { cwd: workspace, encoding: 'utf8', timeout: 30_000 },
  );
}

describe.each(['.oxlintrc.json', 'oxlint.config.ts'])('packed %s configuration', configuration => {
  test('loads plugins without direct consumer plugin dependencies', () => {
    const lint = childProcess.spawnSync(
      consumerNode,
      ['node_modules/oxlint/bin/oxlint', '-c', configuration, 'clean.js'],
      { cwd: workspace, encoding: 'utf8', timeout: 30_000 },
    );

    expect(lint.error).toBeUndefined();
    expect(lint.stderr).toBe('');
    expect(lint.status).toBe(0);
    expect(lint.stdout).toContain('Found 0 warnings and 0 errors.');
  });

  test.each([
    ['raw.js', 'export const fail = () => new Error();'],
    ['safe.ts', 'export const fail = (error: Error) => err(error);'],
    [
      'explicit.ts',
      'export class User { private id: string;\n\n constructor(id: string) { this.id = id; }\n\n getId() { return this.id; } }',
    ],
    ['classes.js', 'export class A { value = 1; }\n\nexport default class B { value = 2; }'],
    ['named-function.js', 'function answer() {\n  return 42;\n}\n\nexport const result = answer();\n'],
    [
      'ordinary.ts',
      'const obj = { name: "Ada" }; const custom = { defineProperty() { return obj.name; } }; export const result = custom.defineProperty();',
    ],
    ['used.ts', '// oxlint-disable-next-line no-restricted-globals\nexport const result = Reflect.has({}, "x");'],
    ['default.ts', 'import path from "node:path";\n\nexport const result = path.sep;'],
    ['concise-arrow.js', 'export const answer = () => 42;'],
    ['object-arrow.js', 'export const user = () => ({\n  name: "Kamaal",\n});'],
    [
      'edge-spreads.js',
      'const base = { x: 1 }; const overrides = { y: 2 }; export const result = { ...base, a: 1, ...overrides };',
    ],
  ])('accepts %s', async (filename, source) => {
    await fs.writeFile(path.join(workspace, filename), source);

    const lint = childProcess.spawnSync(
      consumerNode,
      ['node_modules/oxlint/bin/oxlint', '-c', configuration, filename],
      { cwd: workspace, encoding: 'utf8', timeout: 30_000 },
    );

    expect(lint.error).toBeUndefined();
    expect(lint.stderr).toBe('');
    expect(lint.status).toBe(0);
    expect(lint.stdout).toContain('Found 0 warnings and 0 errors.');
  });

  test.each([
    ['external.js', "export * from 'node:fs'", 'kamaal-exports(no-external-reexports)'],
    ['mixed.js', "export * from './clean.js'; export const version=1", 'kamaal-exports(no-mixed-reexports)'],
    ['iife.js', 'export const answer = (() => 42)();', 'kamaal-functions(no-iife)'],
    ['arrows.js', 'export const answer = () =>\n  42;', 'kamaal-arrows(require-multiline-arrow-braces)'],
    ['ternary.js', 'export const result = loading ? [] : items;', 'kamaal-ternary(no-empty-first-ternary)'],
    ['nonempty.js', 'import { z } from "zod"; export const schema = z.string().min(1);', 'kamaal-zod(prefer-nonempty)'],
    ['nullish.js', 'export const schema = z.string().nullable().optional();', 'kamaal-zod(prefer-nullish)'],
    [
      'spacing.js',
      'export class Example { value = 1; read() { return this.value; } }',
      '@stylistic(lines-between-class-members)',
    ],
    [
      'imports.js',
      "import { readFile } from 'node:fs/promises';\nexport { readFile };",
      'eslint(no-restricted-imports)',
    ],
    ['defaults.ts', 'export function load(limit = 10) { return limit; }', 'kamaal-parameters(no-default-parameters)'],
    ['property.ts', 'export class User { constructor(private id: string) {} }', 'typescript(parameter-properties)'],
    ['classes.ts', 'export class A {} export default class B {}', 'kamaal-classes(one-exported-class)'],
    ['classes.tsx', 'export class A {} export default class B {}', 'kamaal-classes(one-exported-class)'],
    ['classes.mts', 'export class A {} export default class B {}', 'kamaal-classes(one-exported-class)'],
    ['classes.cts', 'export class A {} export default class B {}', 'kamaal-classes(one-exported-class)'],
    ['loop.js', 'export function work() { for (;;) { break; } }', 'kamaal-loops(prefer-while-true)'],
    ['nested-try.js', 'try { try { load(); } catch {} } catch {}', 'kamaal-errors(no-nested-try)'],
    ['nested-finally.ts', 'try { load(); } finally { try { cleanup(); } finally {} }', 'kamaal-errors(no-nested-try)'],
    ...['ts', 'tsx', 'mts', 'cts'].map(extension => {
      return ['raw.' + extension, 'export const fail = () => new Error();', 'kamaal-results(no-return-error)'];
    }),
    ['bare.ts', 'export const result = Reflect.get({}, "key");', 'eslint(no-restricted-globals)'],
    ['bare.tsx', 'export const result = Reflect.get({}, "key");', 'eslint(no-restricted-globals)'],
    ['bare.mts', 'export const result = Reflect.get({}, "key");', 'eslint(no-restricted-globals)'],
    ['bare.cts', 'export const result = Reflect.get({}, "key");', 'eslint(no-restricted-globals)'],
    ['globalThis.ts', 'export const result = globalThis.Reflect.get({}, "key");', 'eslint(no-restricted-properties)'],
    ['window.ts', 'export const result = window.Reflect.get({}, "key");', 'eslint(no-restricted-properties)'],
    ['self.ts', 'export const result = self.Reflect.get({}, "key");', 'eslint(no-restricted-properties)'],
    ['global.ts', 'export const result = global.Reflect.get({}, "key");', 'eslint(no-restricted-properties)'],
    [
      'getOwnPropertyDescriptor.ts',
      'export const result = Object.getOwnPropertyDescriptor({}, "x", {});',
      'eslint(no-restricted-properties)',
    ],
    [
      'getOwnPropertyDescriptors.ts',
      'export const result = Object.getOwnPropertyDescriptors({}, "x", {});',
      'eslint(no-restricted-properties)',
    ],
    [
      'getOwnPropertyNames.ts',
      'export const result = Object.getOwnPropertyNames({}, "x", {});',
      'eslint(no-restricted-properties)',
    ],
    [
      'getOwnPropertySymbols.ts',
      'export const result = Object.getOwnPropertySymbols({}, "x", {});',
      'eslint(no-restricted-properties)',
    ],
    [
      'getPrototypeOf.ts',
      'export const result = Object.getPrototypeOf({}, "x", {});',
      'eslint(no-restricted-properties)',
    ],
    [
      'setPrototypeOf.ts',
      'export const result = Object.setPrototypeOf({}, "x", {});',
      'eslint(no-restricted-properties)',
    ],
    [
      'defineProperty.ts',
      'export const result = Object.defineProperty({}, "x", {});',
      'eslint(no-restricted-properties)',
    ],
    [
      'defineProperties.ts',
      'export const result = Object.defineProperties({}, "x", {});',
      'eslint(no-restricted-properties)',
    ],
    ['unused.ts', '// oxlint-disable-next-line no-restricted-globals\nexport const result = 1;', 'Unused'],
    ['assign.js', 'export const result = Object.assign({}, { value: 1 });', 'eslint(no-restricted-properties)'],
    [
      'middle-spread.ts',
      'const base = { x: 1 }; export const result = { a: 1, ...base, b: 2 };',
      'kamaal-objects(no-middle-spread)',
    ],
  ])('rejects %s', async (filename, source, diagnostic) => {
    await fs.writeFile(path.join(workspace, filename), source);

    const lint = lintJson(configuration, filename);

    expect(lint.error).toBeUndefined();
    expect(lint.stderr).toBe('');
    expect(lint.status).toBe(1);
    expect(lint.stdout).toContain(diagnostic);
  });

  test('preserves all three property restrictions together', async () => {
    const filename = 'properties.ts';
    const source = 'Object.assign({}, data); result._unsafeUnwrap(); other._unsafeUnwrapErr();';

    await fs.writeFile(path.join(workspace, filename), source);

    const lint = lintJson(configuration, filename);

    expect(lint.status).toBe(1);
    expect(lint.stdout.split('eslint(no-restricted-properties)')).toHaveLength(4);
    expect(lint.stdout).toContain('Check isOk()');
    expect(lint.stdout).toContain('Check isErr()');
  });

  test('accepts independent error handling scopes', async () => {
    const filename = 'independent-handlers.js';
    await fs.writeFile(
      path.join(workspace, filename),
      `try { load(); } catch {}

try {
  function save() { try { write(); } catch {} }

  save();
} catch {}
`,
    );

    const lint = lintJson(configuration, filename);

    expect(lint.error).toBeUndefined();
    expect(lint.stderr).toBe('');
    expect(lint.status).toBe(0);
    expect(JSON.parse(lint.stdout).diagnostics).toEqual([]);
  });

  test('fixes infinite for loops and accepts the resulting while loop', async () => {
    const filename = 'fixed-loop.js';
    await fs.writeFile(path.join(workspace, filename), 'export function work() { for (;;) { break; } }\n');

    const fix = childProcess.spawnSync(
      consumerNode,
      ['node_modules/oxlint/bin/oxlint', '-c', configuration, '--fix', filename],
      {
        cwd: workspace,
        encoding: 'utf8',
        timeout: 30_000,
      },
    );

    expect(fix.error).toBeUndefined();
    expect(fix.stderr).toBe('');
    expect(fix.status).toBe(0);
    expect(await fs.readFile(path.join(workspace, filename), 'utf8')).toBe(
      'export function work() { while (true) { break; } }\n',
    );

    const lint = lintJson(configuration, filename);

    expect(lint.error).toBeUndefined();
    expect(lint.stderr).toBe('');
    expect(lint.status).toBe(0);
    expect(JSON.parse(lint.stdout).diagnostics).toEqual([]);
  });

  test('fixes nonempty schemas and preserves numeric bounds', async () => {
    const source =
      'import { z } from "zod";\n\nexport const schema = z.string().min(1, "Required");\nexport const count = z.number().min(1);\n';

    const file = path.join(workspace, 'nonempty-fix.js');
    await fs.writeFile(file, source);

    const lint = childProcess.spawnSync(
      consumerNode,
      ['node_modules/oxlint/bin/oxlint', '-c', configuration, '--fix', 'nonempty-fix.js'],
      {
        cwd: workspace,
        encoding: 'utf8',
        timeout: 30_000,
      },
    );

    expect(lint.error).toBeUndefined();
    expect(lint.stderr).toBe('');
    expect(lint.status).toBe(0);
    expect(await fs.readFile(file, 'utf8')).toBe(source.replace('.min(1, "Required")', '.nonempty("Required")'));
  });
});

describe.skipIf(process.env.SWIFT_FORMAT_TEST !== '1')('packed Swift format configuration', () => {
  const configuration = path.join(workspace, 'node_modules', packageJSON.name, 'swift-format.json');

  async function copySwiftPackage() {
    const directory = await fs.mkdtemp(path.join(workspace, 'swift-consumer-'));
    await fs.cp(path.join(repositoryRoot, 'fixtures/swift-format'), directory, { recursive: true });

    return directory;
  }

  function runSwift(directory: string, args: readonly string[]) {
    return childProcess.spawnSync('swift', args, {
      cwd: directory,
      encoding: 'utf8',
      timeout: 120_000,
    });
  }

  test('builds and lints a clean Swift package using the installed configuration', async () => {
    const directory = await copySwiftPackage();
    const build = runSwift(directory, ['build']);

    expect(build.error).toBeUndefined();
    expect(build).toMatchObject({ status: 0 });

    const lint = runSwift(directory, [
      'format',
      'lint',
      '--strict',
      '-r',
      'Package.swift',
      'Sources',
      '--configuration',
      configuration,
    ]);

    expect(lint.error).toBeUndefined();
    expect(lint).toMatchObject({ status: 0 });
  }, 180_000);

  test('rejects two-space indentation using the installed four-space configuration', async () => {
    const directory = await copySwiftPackage();
    const sourceFile = path.join(directory, 'Sources/FormatExample/main.swift');
    const source = await fs.readFile(sourceFile, 'utf8');
    await fs.writeFile(sourceFile, source.replaceAll('    ', '  '));

    const lint = runSwift(directory, ['format', 'lint', '--strict', sourceFile, '--configuration', configuration]);

    expect(lint.error).toBeUndefined();
    expect(lint).toMatchObject({ status: 1 });
    expect(lint.stderr).toContain('indent');
  }, 180_000);

  test('repairs indentation and leaves an already formatted source unchanged', async () => {
    const directory = await copySwiftPackage();
    const sourceFile = path.join(directory, 'Sources/FormatExample/main.swift');
    const source = await fs.readFile(sourceFile, 'utf8');
    await fs.writeFile(sourceFile, source.replaceAll('    ', '  '));

    const format = runSwift(directory, [
      'format',
      'format',
      '--in-place',
      sourceFile,
      '--configuration',
      configuration,
    ]);

    expect(format.error).toBeUndefined();
    expect(format).toMatchObject({ status: 0 });
    expect(await fs.readFile(sourceFile, 'utf8')).toBe(source);

    const lint = runSwift(directory, ['format', 'lint', '--strict', sourceFile, '--configuration', configuration]);

    expect(lint.error).toBeUndefined();
    expect(lint).toMatchObject({ status: 0 });

    const repeat = runSwift(directory, [
      'format',
      'format',
      '--in-place',
      sourceFile,
      '--configuration',
      configuration,
    ]);

    expect(repeat.error).toBeUndefined();
    expect(repeat).toMatchObject({ status: 0 });
    expect(await fs.readFile(sourceFile, 'utf8')).toBe(source);
  }, 180_000);
});

test('packed package installs the kqc executable and only Swift source artifacts', async () => {
  const installed = path.join(workspace, 'node_modules', packageJSON.name);
  const files = await fs.readdir(path.join(installed, 'swift/SwiftLintChecks'), { recursive: true });
  expect(files).toContain('Package.swift');
  expect(files).toContain('Package.resolved');
  expect(files).toContain('Sources/SwiftLintChecks/SwiftLintChecks.swift');
  expect(files).toContain('Tests/SwiftLintChecksTests/SwiftLintCommandTests.swift');
  expect(files.some(file => file.split(path.sep).includes('.build'))).toBe(false);
  expect(files.some(file => file.split(path.sep).includes('.swiftpm'))).toBe(false);

  const executable = path.join(workspace, 'node_modules/.bin/kqc');
  const help = childProcess.spawnSync(executable, ['--help'], { cwd: workspace, encoding: 'utf8' });
  expect(help.error).toBeUndefined();
  expect(help.status).toBe(0);
  expect(help.stdout).toContain('Usage: kqc swift-lint [paths...]');

  const consumer = childProcess.spawnSync(consumerNode, [path.join(installed, 'dist/cli.js'), 'swift-lint', '--help'], {
    cwd: workspace,
    encoding: 'utf8',
  });

  expect(consumer.error).toBeUndefined();
  expect(consumer.status).toBe(0);
  expect(consumer.stderr).toBe('');
});

describe.skipIf(process.env.SWIFT_LINT_TEST !== '1')('packed Swift lint CLI', () => {
  const cli = path.join(workspace, 'node_modules', packageJSON.name, 'dist/cli.js');

  function lint(directory: string, args: readonly string[]) {
    return childProcess.spawnSync(consumerNode, [cli, 'swift-lint', ...args], {
      cwd: directory,
      encoding: 'utf8',
      timeout: 900_000,
    });
  }

  async function consumerDirectory() {
    return fs.mkdtemp(path.join(workspace, 'swift-lint-consumer-'));
  }

  test('checks test names, default arguments and collection layout in source order', async () => {
    const directory = await consumerDirectory();
    const file = path.join(directory, 'Rules.swift');
    const failingSource = '@Test func loads(limit: Int = 10) {\n    let values = [\n        1, 2\n    ]\n}\n';
    await fs.writeFile(file, failingSource);
    const result = lint(directory, []);
    expect(await fs.readFile(file, 'utf8')).toBe(failingSource);
    expect(result.status).toBe(1);
    expect(result.stdout.trim().split('\n')).toEqual([
      expect.stringMatching(/Rules\.swift:1:1: error: .*\[top_level_declaration\]$/),
      expect.stringMatching(/Rules\.swift:1:12: error: .*\[test_name_backticks\]$/),
      expect.stringMatching(/Rules\.swift:1:29: error: .*\[no_default_arguments\]$/),
      expect.stringMatching(/Rules\.swift:3:12: error: .*\[collection_layout\]$/),
    ]);

    const passingSource =
      'struct Tests {\n@Test func `loads`(limit: Int) {\n    let values = [\n        1,\n        2\n    ]\n}\n}\n';

    await fs.writeFile(file, passingSource);
    const fixed = lint(directory, []);
    expect(await fs.readFile(file, 'utf8')).toBe(passingSource);
    expect(fixed.status).toBe(0);
    expect(fixed.stdout).toBe('');
  }, 960_000);

  test('keeps closure parameters together after formatting a wrapped call', async () => {
    const directory = await consumerDirectory();
    const file = path.join(directory, 'Example.swift');

    const source = `observe(
    source: currentSelection,
    deliverInitialValue: true
) { _, value in
    display(value)
}
`;

    const split = source.replace('_, value', '_,\n    value');
    await fs.writeFile(file, split);
    const result = lint(directory, []);
    expect(result.status).toBe(1);
    expect(result.stdout.trim()).toBe(
      `${file}:4:5: error: Keep closure parameters on a single line. [closure_parameter_layout]`,
    );
    expect(await fs.readFile(file, 'utf8')).toBe(split);

    await fs.writeFile(file, source);
    const config = path.join(workspace, 'node_modules', packageJSON.name, 'swift-format.json');
    const formatted = childProcess.spawnSync('swift', ['format', '--configuration', config, '--in-place', file]);
    expect(formatted.status).toBe(0);
    expect(await fs.readFile(file, 'utf8')).toContain('{ _, value in');
    expect(lint(directory, [])).toMatchObject({ status: 0, stdout: '' });
  }, 960_000);

  const clean = 'struct Example {\n    let value = 1\n\n    func read() {}\n}\n';
  const invalid = 'struct Example {\n    let value = 1\n    func read() {}\n}\n';

  test('checks views alongside body declarations in source order', async () => {
    const directory = await consumerDirectory();
    const file = path.join(directory, 'Views.swift');
    const header = 'struct Header: View { var body: some View { Text("Hi") } }';
    await fs.writeFile(file, header + '\nprivate struct Footer: SwiftUI.View {}');
    const passing = lint(directory, []);
    expect(passing.status).toBe(0);
    expect(passing.stdout).toBe('');

    const source = [
      header,
      'struct Footer: SwiftUI.View {',
      '    var body: some View {',
      '        let label = AnyView(Text("Hi"))',
      '        label',
      '    }',
      '}',
    ].join('\n');

    await fs.writeFile(file, source);
    const failing = lint(directory, []);
    expect(failing.status).toBe(1);
    expect(failing.stdout.trim().split('\n')).toEqual([
      file + ':2:8: error: Move this view into its own file. [one_view_per_file]',
      file +
        ":4:9: error: Move derived values into private computed properties on the enclosing view and keep the view markup in body. Inline simple expressions that depend on a builder closure's parameters. [view_body_declarations]",
      file + ':4:21: error: Use generics, some View, or @ViewBuilder instead of AnyView. [no_any_view]',
    ]);
    expect(await fs.readFile(file, 'utf8')).toBe(source);
  }, 960_000);

  test('checks the current directory, ignores dependency and hidden sources, and leaves files unchanged', async () => {
    const directory = await consumerDirectory();
    const file = path.join(directory, 'Example.swift');
    await fs.writeFile(file, clean);

    for (const ignored of ['.build', '.hidden', 'node_modules']) {
      await fs.mkdir(path.join(directory, ignored));
      await fs.writeFile(path.join(directory, ignored, 'Ignored.swift'), invalid);
    }

    await fs.writeFile(path.join(directory, 'Ignored.txt'), invalid);
    await fs.symlink(path.join(directory, 'node_modules'), path.join(directory, 'LinkedSources'));
    const result = lint(directory, []);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stdout).toBe('');
    expect(await fs.readFile(file, 'utf8')).toBe(clean);
  }, 960_000);

  test('checks multiple explicit targets with spaces and omits sources outside the targets', async () => {
    const directory = await consumerDirectory();
    await fs.mkdir(path.join(directory, 'Source Files'));
    await fs.writeFile(path.join(directory, 'Source Files/Example.swift'), clean);
    await fs.writeFile(path.join(directory, 'Another Example.swift'), clean);
    await fs.writeFile(path.join(directory, 'Outside.swift'), invalid);
    const result = lint(directory, ['Source Files', 'Another Example.swift']);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stdout).toBe('');
  }, 60_000);

  test.each([
    {
      name: 'member order',
      source: 'struct Example {\n    func read() {}\n\n    let value = 1\n}\n',
      diagnostic: '4:5: error: Place stored properties before methods. [member_order]',
    },
    {
      name: 'free function',
      source: 'func refresh() {}',
      diagnostic: 'Move this function into an owning type. [top_level_declaration]',
    },
    {
      name: 'public alias',
      source: 'public typealias ID = Int',
      diagnostic: 'Use the original type directly instead of exposing a top-level type alias. [top_level_declaration]',
    },
    { name: 'member spacing', source: invalid, diagnostic: '[member_spacing]' },
    {
      name: 'repeated switch assignment',
      source: 'switch input { case .first: value = 1; default: value = 2 }',
      diagnostic: '[prefer_switch_expression]',
    },
    {
      name: 'explicit non-private setter access',
      source: 'public struct Example {\n    public internal(set) var value = 1\n}\n',
      diagnostic: '[private_setter_access]',
    },
    {
      name: 'multiline chain spacing',
      source: 'let value = Text(\n    "Example"\n).padding()\n',
      diagnostic: '[multiline_chain_spacing]',
    },
    {
      name: 'view body declarations',
      source:
        'struct Example: View {\n    var body: some View {\n        let value = 1\n        Text("\\(value)")\n    }\n}\n',
      diagnostic:
        "Move derived values into private computed properties on the enclosing view and keep the view markup in body. Inline simple expressions that depend on a builder closure's parameters. [view_body_declarations]",
    },
    {
      name: 'multiple tries in one do/catch',
      source: 'do { try load(); try save() } catch { reportError(error) }',
      diagnostic: 'Keep at most one plain try expression in each do/catch body.',
    },
    {
      name: 'value-producing tries in one do/catch',
      source: 'do { let result = try save(); try publish(result) } catch { reportError(error) }',
      diagnostic:
        'For a returned value, declare a typed let before do and assign it inside; the catch must exit, rethrow, or assign a fallback before the value is used afterward.',
    },
    {
      name: 'nested do/catch',
      source: 'do { do { try load() } catch {} } catch {}',
      diagnostic: '[no_nested_do_catch]',
    },
    {
      name: 'nested catch recovery',
      source: 'do { try load() } catch { do { try recover() } catch {} }',
      diagnostic: '[no_nested_do_catch]',
    },
    {
      name: 'invalid syntax',
      source: 'struct Example {',
      diagnostic: 'Cannot lint Swift source because Swift syntax is invalid.',
    },
  ])(
    'rejects $name and leaves source unchanged',
    async ({ source, diagnostic }) => {
      const directory = await consumerDirectory();
      const file = path.join(directory, 'Example.swift');
      await fs.writeFile(file, source);
      const result = lint(directory, ['Example.swift']);
      expect(result.error).toBeUndefined();
      expect(result.status).toBe(1);
      expect(result.stdout).toContain(diagnostic);
      expect(result.stdout).toContain(file + ':');
      expect(await fs.readFile(file, 'utf8')).toBe(source);
    },
    60_000,
  );

  test('explains individual error handling for extra tries in the installed CLI', async () => {
    const directory = await consumerDirectory();
    const file = path.join(directory, 'Example.swift');
    const source = 'do { try load(); try save() } catch { reportError(error) }';
    await fs.writeFile(file, source);

    const result = lint(directory, ['Example.swift']);

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('[single_try_per_do_catch]');
    expect(result.stdout).toContain(
      'Give each throwing operation its own do/catch, or extract it into a helper that handles its error.',
    );
    expect(result.stdout).toContain(
      'Choose error handling for each operation rather than combining calls under one try.',
    );
    expect(await fs.readFile(file, 'utf8')).toBe(source);
  }, 60_000);

  test.each([
    {
      name: 'internal alias and ordered methods',
      source: 'typealias ID = Int\nstruct Example {\n    func read() {}\n\n    private func reset() {}\n}',
    },
    {
      name: 'independently handled operations',
      source: `do { try load() } catch { reportLoad(error); return }
do { try save() } catch { reportSave(error) }`,
    },
    {
      name: 'handler within a fresh closure scope',
      source: 'do { let work = { do { try load() } catch {} } } catch {}',
    },
    {
      name: 'typed declaration before a value-producing try',
      source: `let result: SaveResult
do {
    result = try save()
} catch {
    reportError(error)
    return
}
display(result)`,
    },
  ])(
    'accepts $name without modifying source',
    async ({ source }) => {
      const directory = await consumerDirectory();
      const file = path.join(directory, 'Example.swift');
      await fs.writeFile(file, source);

      const result = lint(directory, ['Example.swift']);

      expect(result.error).toBeUndefined();
      expect(result.status).toBe(0);
      expect(result.stdout).toBe('');
      expect(await fs.readFile(file, 'utf8')).toBe(source);
    },
    60_000,
  );

  test('fails for a missing target', async () => {
    const directory = await consumerDirectory();
    const result = lint(directory, ['Missing.swift']);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('Missing.swift:1:1: error: Cannot lint Swift source:');
  }, 60_000);

  test('succeeds for an empty directory', async () => {
    const directory = await consumerDirectory();
    const result = lint(directory, []);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stdout).toBe('');
  }, 60_000);
});

test.each([false, true])(
  'lints packed styles with astro=%s',
  async astro => {
    const cwd = path.join(workspace, astro ? 'astro' : 'css');
    await fs.mkdir(path.join(cwd, 'src/styles'), { recursive: true });

    await installConsumer(cwd, {
      stylelint: packageJSON.devDependencies.stylelint,
      'postcss-html': astro ? packageJSON.devDependencies['postcss-html'] : undefined,
    });

    const script = `
      import stylelint from 'stylelint';
      import assert from 'node:assert/strict';
      import config, { createStylelintConfig } from '@kamaal111/kamaal-quality-config/stylelint';
      const tokens = 'src/styles/tokens.css';
      const custom = createStylelintConfig({ tokenFiles: [tokens], astro: ${astro} });
      async function check(code, expected, codeFilename = 'card.css', settings = config) {
        const { results } = await stylelint.lint({ code, codeFilename, config: settings });
        assert.deepEqual(results[0].warnings.map(w => w.rule).sort(), expected.sort(), code);
      }
      const dimension = 'declaration-property-value-disallowed-list';
      await check('.card { padding: 16px; gap: 1rem; color: #fff; font-size: 14px; }', [
        dimension,
        dimension,
        'color-no-hex',
        dimension,
      ]);
      await check(
        '.card { color: red; background: oklch(70% 0.1 40); margin-inline: 5%; display: none !important; padding: 0 16px; }',
        ['color-named', 'function-disallowed-list', dimension, 'declaration-no-important', dimension],
      );
      await check('.card { padding: var(--space-md); color: var(--foreground); margin: 0; width: 16px; }', []);
      const definition = ':root { --foreground: #fff; }';
      await check(definition, [], tokens, custom);
      await check(definition, ['color-no-hex'], 'other.css', custom);
      await check(
        ':root { padding: 16px; font-size: 14px; display: none !important; color: red; background: rgb(0 0 0); }',
        [dimension, dimension, 'declaration-no-important'],
        tokens,
        custom,
      );
      if (${astro}) {
        const component = '<div class="card">Hello</div><style>.card { color: #fff; }</style>';
        await check(component, ['color-no-hex'], 'Card.astro', custom);
        await check(component.replace('#fff', 'var(--foreground)'), [], 'Card.astro', custom);
      }
    `;

    const result = childProcess.spawnSync(consumerNode, ['--input-type=module', '--eval', script], {
      cwd,
      encoding: 'utf8',
    });

    expect({ status: result.status, stderr: result.stderr }).toEqual({ status: 0, stderr: '' });
  },
  120_000,
);

test.each(['integrationTest', 'apiTest'])(
  'packed Vitest preset checks %s callbacks independently',
  async name => {
    const config = name + '.config.ts';
    await fs.writeFile(
      path.join(workspace, config),
      `
 import base from '@kamaal111/kamaal-quality-config/oxlint';
 import {createVitestGlobalsConfig} from '@kamaal111/kamaal-quality-config/oxlint/vitest-globals';
 export default {extends:[base,createVitestGlobalsConfig({additionalTestBlockFunctions:['${name}']})],
 rules:{'no-restricted-imports':['error',{...base.rules['no-restricted-imports'][1],paths:['@testing-library/react']}]}};`,
    );

    async function codes(file: string, source: string, configuration?: string) {
      await fs.writeFile(path.join(workspace, file), source);

      const result = childProcess.spawnSync(
        consumerNode,
        ['node_modules/oxlint/bin/oxlint', '-c', configuration ?? config, '--format', 'json', file],
        { cwd: workspace, encoding: 'utf8' },
      );

      expect(result.stderr).toBe('');

      return JSON.parse(result.stdout)
        .diagnostics.map((item: { code: string }) => item.code)
        .filter((code: string) => /^(kamaal-vitest|vitest|eslint\(no-restricted-imports)/.test(code))
        .sort();
    }

    const valid = `${name}('ok',()=>expect(1).toBe(1)); ${name}('types',()=>expectTypeOf(1).toBeNumber()); it('ok',()=>expect(1).toBe(1)); test('types',()=>expectTypeOf(1).toBeNumber());`;
    expect(await codes('valid.spec.ts', valid)).toEqual([]);
    expect(
      await codes(
        'invalid.test.ts',
        valid +
          `
 ${name}('empty',()=>{});
 ${name}('outer',()=>{test('inner',()=>expect(1).toBe(1));});
 ${name}('helper',()=>{function helper(){expect(1).toBe(1);} return helper;});
 expect(1).toBe(1);
 it('empty',()=>{});test('empty',()=>{});
 `,
      ),
    ).toEqual([
      'kamaal-vitest(wrapper-expect)',
      'kamaal-vitest(wrapper-expect)',
      'kamaal-vitest(wrapper-expect)',
      'vitest(expect-expect)',
      'vitest(expect-expect)',
      'vitest(no-standalone-expect)',
    ]);
    expect(
      await codes(
        'imports.spec.ts',
        "import { vi } from 'vitest'; import { join } from 'node:path'; import '@testing-library/react'; export { vi, join };",
      ),
    ).toEqual(['eslint(no-restricted-imports)', 'eslint(no-restricted-imports)', 'kamaal-vitest(global-imports)']);
    const production = `import {vi} from 'vitest'; export {vi}; ${name}('empty',()=>{}); expect(1).toBe(1);`;

    const actual = await codes('production.ts', production);

    for (const base of ['oxlint.config.ts', '.oxlintrc.json']) {
      expect(actual).toEqual(await codes('production.ts', production, base));
      expect(await codes('baseline.test.ts', "import {vi} from 'vitest'; export {vi};", base)).toEqual([]);
    }
  },
  30000,
);

test('scopes packed Testing Library rules and preserves import restrictions', async () => {
  const config = 'testing.config.ts';
  await fs.writeFile(
    path.join(workspace, config),
    `
import base from '@kamaal111/kamaal-quality-config/oxlint';
import preset from '@kamaal111/kamaal-quality-config/oxlint/testing-library';
import vitestGlobals from '@kamaal111/kamaal-quality-config/oxlint/vitest-globals';
const [, restrictions] = base.rules['no-restricted-imports'];
const consumer = {rules:{'no-restricted-imports':['error',{...restrictions,paths:['forbidden']}]}};
export default {extends:[base,consumer,vitestGlobals,preset]};
`,
  );

  const invalid = `import {screen, waitFor, fireEvent as fire} from '@testing-library/react';
import {join} from 'node:path';
import forbidden from 'forbidden';
import {vi} from 'vitest';
await waitFor(()=>{});
screen.findByText('Done');
expect(screen.getByText('Save').parentElement).toBeTruthy();
expect(screen.getByText('Save')).toBeTruthy();
`;

  const valid = `import {screen,waitFor} from '@testing-library/react';
await screen.findByText('Done');
await waitFor(()=>expect(save).toHaveBeenCalled());`;

  const targets = ['a.test.tsx', 'b.spec.tsx', 'c.test.jsx', 'd.spec.jsx'];
  const files = [...targets, 'prod.tsx', 'plain.test.ts', 'valid.test.tsx'];

  for (const file of files) {
    await fs.writeFile(path.join(workspace, file), file === 'valid.test.tsx' ? valid : invalid);
  }

  for (const configuration of [config, '.oxlintrc.json', 'oxlint.config.ts']) {
    const run = lintJson(configuration, ...files);

    expect(run.stderr).toBe('');
    expect(run.status).toBe(1);

    const { diagnostics }: { diagnostics: { filename: string; code: string; severity: string }[] } = JSON.parse(
      run.stdout,
    );

    for (const file of files) {
      const reports = diagnostics.filter(item => item.filename === file);
      const scoped = reports.filter(item => /testing-library|jest-dom/.test(item.code));

      const restrictions = reports.filter(item => item.code.includes('no-restricted-imports'));
      const expectedCount = configuration === config ? 2 : 1;

      expect(restrictions).toHaveLength(file === 'valid.test.tsx' ? 0 : expectedCount);
      const enabled = configuration === config && targets.includes(file);
      const vitestEnabled = configuration === config && (targets.includes(file) || file === 'plain.test.ts');

      expect(reports.some(item => item.code === 'kamaal-vitest(global-imports)')).toBe(vitestEnabled);

      expect(scoped.length > 0).toBe(enabled);

      if (!enabled) {
        continue;
      }

      for (const code of [
        'testing-library(await-async-queries)',
        'jest-dom(prefer-in-document)',
        'kamaal-testing-library(no-empty-wait-for)',
        'kamaal-testing-library(no-fire-event-import)',
      ]) {
        expect(scoped).toContainEqual(expect.objectContaining({ code, severity: 'error' }));
      }

      expect(scoped).toContainEqual(
        expect.objectContaining({ code: 'testing-library(no-node-access)', severity: 'warning' }),
      );
    }
  }
}, 30000);

test('enables architecture protection independently in a packed consumer', async () => {
  await fs.writeFile(
    path.join(workspace, 'architecture.json'),
    JSON.stringify({
      extends: [`node_modules/${packageJSON.name}/dist/oxlintrc.json`],
      rules: {
        'kamaal-architecture/no-architecture-disable': [
          'error',
          {
            protectedNamespaces: ['architecture/'],
            protectedRules: ['no-restricted-imports', 'no-restricted-properties'],
          },
        ],
      },
    }),
  );
  await fs.writeFile(
    path.join(workspace, 'architecture.js'),
    '// eslint-disable-next-line architecture/imports -- temporary\nexport const answer = 42;\n',
  );

  const lint = lintJson('architecture.json', 'architecture.js');

  expect(lint.stderr).toBe('');
  expect(lint.status).toBe(1);
  expect(lint.stdout).toContain('kamaal-architecture(no-architecture-disable)');
});

test('packed overrides append restrictions while retaining inherited rules', async () => {
  await fs.writeFile(
    path.join(workspace, 'extended.config.ts'),
    `
    import { oxlint, createOxlintRestrictions } from '@kamaal111/kamaal-quality-config';
    export default { extends: [oxlint], rules: createOxlintRestrictions({
      properties: [{object: 'Object', property: 'freeze'}],
      importPaths: [{name: 'lodash'}],
      importPatterns: [{group: ['legacy/*']}],
    }) };
  `,
  );

  await fs.writeFile(
    path.join(workspace, 'extended.ts'),
    `
    import { join } from 'node:path';
    import 'lodash';
    import 'legacy/util';
    Object.freeze({});
    Object.assign({}, {});
    Object.defineProperty({}, 'x', {});
    window.Reflect.get({}, 'x');
    Reflect.get({}, 'x');
    result._unsafeUnwrap();
    result._unsafeUnwrapErr();
  `,
  );

  const lint = lintJson('extended.config.ts', 'extended.ts');

  expect(lint.stderr).toBe('');
  expect(lint.status).toBe(1);
  expect(lint.stdout.match(/eslint\(no-restricted-imports\)/g)).toHaveLength(3);
  expect(lint.stdout.match(/eslint\(no-restricted-properties\)/g)).toHaveLength(6);
  expect(lint.stdout).toContain('eslint(no-restricted-globals)');
});

test('packed presets retain local and inherited diagnostics exactly once across scopes', async () => {
  const config = 'combined.config.ts';
  await fs.writeFile(
    path.join(workspace, config),
    `
import { oxlint, createOxlintRestrictions } from '@kamaal111/kamaal-quality-config';
import testingLibrary from '@kamaal111/kamaal-quality-config/oxlint/testing-library';
import { createVitestGlobalsConfig } from '@kamaal111/kamaal-quality-config/oxlint/vitest-globals';

const vitest = createVitestGlobalsConfig({ additionalTestBlockFunctions: ['integrationTest'] });

export default {
  extends: [oxlint, vitest, testingLibrary],
  rules: {
    ...createOxlintRestrictions({
      importPaths: [{ name: 'lodash' }],
      properties: [{ object: 'Object', property: 'freeze' }],
    }),
    'kamaal-architecture/no-architecture-disable': ['error', { protectedNamespaces: ['architecture/'] }],
  },
};
`,
  );

  const source = `import { join } from 'node:path';
import 'lodash';
import { fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
Object.freeze({});
Object.assign({}, {});
Reflect.get({}, 'x');
result._unsafeUnwrap();
integrationTest('missing assertion', () => {});
// eslint-disable-next-line architecture/imports -- temporary
export const values = [join, fireEvent, vi];`;

  const files = ['combined.test.tsx', 'combined.spec.jsx', 'combined.test.ts', 'combined.tsx'];

  for (const file of files) {
    await fs.writeFile(path.join(workspace, file), source);
  }

  const clean = 'allowed.test.tsx';
  await fs.writeFile(path.join(workspace, clean), "integrationTest('ok', () => expect(1).toBe(1));");

  function diagnostics(configuration: string) {
    const run = lintJson(configuration, ...files, clean);

    expect(run.stderr).toBe('');
    expect(run.status).toBe(1);

    const {
      diagnostics: reports,
    }: {
      diagnostics: {
        filename: string;
        code: string;
        severity: string;
        labels: { span: { line: number; column: number } }[];
      }[];
    } = JSON.parse(run.stdout);

    return reports
      .map(({ filename, code, severity, labels }) => {
        return { filename, code, severity, ...labels[0]?.span };
      })
      .sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)));
  }

  const base = diagnostics('oxlint.config.ts');

  expect(diagnostics('.oxlintrc.json')).toEqual(base);

  const combined = diagnostics(config);

  expect(combined.filter(item => item.filename === clean)).toEqual([]);
  expect(new Set(combined.map(item => JSON.stringify(item))).size).toBe(combined.length);

  for (const file of files) {
    function select(reports: typeof base) {
      return reports
        .flatMap(({ filename, code, line, severity }) => {
          const relevant = /no-restricted-|kamaal-architecture|kamaal-testing-library|kamaal-vitest/.test(code);

          return filename === file && relevant ? [line + ':' + code + ':' + severity] : [];
        })
        .sort();
    }

    const inherited = [
      '1:eslint(no-restricted-imports):error',
      '6:eslint(no-restricted-properties):error',
      '8:eslint(no-restricted-properties):error',
    ];

    if (!file.endsWith('.jsx')) {
      inherited.push('7:eslint(no-restricted-globals):error');
    }

    expect(select(base)).toEqual(inherited.sort());

    const expected = [
      ...inherited,
      '2:eslint(no-restricted-imports):error',
      '5:eslint(no-restricted-properties):error',
      '10:kamaal-architecture(no-architecture-disable):error',
    ];

    if (file !== 'combined.tsx') {
      expected.push('4:kamaal-vitest(global-imports):error', '9:kamaal-vitest(wrapper-expect):error');

      if (file.endsWith('x')) {
        expected.push('3:kamaal-testing-library(no-fire-event-import):error');
      }
    }

    expect(select(combined)).toEqual(expected.sort());
  }
}, 30000);
