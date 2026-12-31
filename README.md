# @kamaal111/kamaal-quality-config

Kamaal Farah's shared quality configs for [oxlint and oxfmt](https://oxc.rs), Swift format, and custom Swift lint checks.

Currently enables every rule from [`@kamaal111/oxlint-plugin-anti-slop`](https://github.com/kamaal111/anti-slop),
Kamaal's fork of [`dmmulroy/anti-slop`](https://github.com/dmmulroy/anti-slop), plus a curated set of
rules from oxlint's built-in `typescript`, `unicorn`, `oxc`, and `vitest` plugins and from
`eslint-plugin-import` (via oxlint's `jsPlugins`), plus selected rules from `@stylistic/eslint-plugin` and nine hand-written local rules:

- `kamaal-functions/no-iife` — rejects immediately invoked function expressions in JavaScript and
  TypeScript. Declare a named function and call it separately. The plugin is also available at
  `@kamaal111/kamaal-quality-config/plugins/no-iife`.
- `kamaal-imports/no-all-inline-type-imports` — forbids `import { type A, type B } from 'x'` in favor
  of a top-level `import type { A, B } from 'x'`.
- `kamaal-ternary/no-empty-first-ternary` — requires the value-producing branch first when
  a ternary has one explicitly empty branch (`undefined`, `null`, `false`, `[]`, or `{}`). For
  example, it fixes `loading ? [] : items` to `!(loading) ? items : []`. It still reports ternaries
  with comments inside the expression and leaves the swap to the author.
  If you configure this rule directly, replace `no-nullish-check-first-ternary` with
  `no-empty-first-ternary` in the rule ID and any plugin import path.
- `kamaal-arrows/require-multiline-arrow-braces` — requires braces for multiline expression bodies,
  except direct object-literal returns.
- `kamaal-zod/prefer-nonempty` — requires `.nonempty()` instead of `.min(1)` on verified
  inline Zod 4 string, array, and set schemas, with autofix preserving custom errors and comments.
  Supports imports and aliases from `zod` and `zod/v4`; the root import is assumed to be Zod 4.
  Numeric schemas, schema variables, unsupported intermediate methods, and explicit Zod 3/Mini/Core
  imports are left unchanged. Known chains such as `z.string().trim().min(1)` are supported.
- `kamaal-zod/prefer-nullish` — requires `.nullish()` instead of consecutive `.nullable()` and
  `.optional()` calls in either order. This syntax-based rule applies to any receiver and has no autofix.
- `kamaal-loops/prefer-while-true` — requires `while (true)` instead of `for (;;)` when all three
  header parts are empty. Autofix replaces comment-free headers; headers containing comments are
  reported without a fix. Other `for` loops are unchanged.
- `kamaal-errors/no-nested-try` — rejects nested JavaScript and TypeScript `try` statements,
  including handlers in `catch` and `finally` and `try/finally` without `catch`.
  Functions, closures, and classes start independent scopes. Use sequential handlers or extract
  error handling into a helper; the rule does not autofix.

- `kamaal-objects/no-middle-spread` — rejects object spreads between explicit properties.
  Spread groups may appear at either end of the same object. The rule reports each middle spread
  and leaves property order intact when running with `--fix`.

The error-handling plugin is exported at
`@kamaal111/kamaal-quality-config/plugins/no-nested-try`.

The Zod plugin is exported at `@kamaal111/kamaal-quality-config/plugins/zod`.

The shared defaults also require blank lines around class methods and constructors (with autofix),
allow consecutive fields to stay grouped, require default imports for `node:` modules, and prohibit
`Object.assign` in favor of explicit typed assignments or object spread. Vitest globals and
project-specific server restrictions remain consumer choices.

Multiline arrow bodies require braces and an explicit return, with autofix through
`kamaal-arrows/require-multiline-arrow-braces`. Single-line expression bodies, wrapped parameters,
and direct object-literal returns (including multiline objects) remain allowed:

```ts
const double = x => x * 2;
const makeUser = () => ({
  name: 'Kamaal',
});
const readAnswer = () => {
  return fetchAnswer('Kamaal');
};
```

More rule sources will be folded in over time.

## Table of contents

- [Install](#install)
- [Usage](#usage)
  - [oxlint](#oxlint)
  - [oxfmt](#oxfmt)
  - [Stylelint](#stylelint)
  - [Swift format](#swift-format)
  - [Swift lint](#swift-lint)
- [Migrating local rules](#migrating-local-rules)
- [Development](#development)

## Install

Consumers require Node.js 22.12.0 or newer.

```sh
pnpm add -D @kamaal111/kamaal-quality-config
```

## Usage

### oxlint

Extend it from your `.oxlintrc.json`:

```jsonc
{
  "extends": ["node_modules/@kamaal111/kamaal-quality-config/dist/oxlintrc.json"],
  // ...the rest of your project's own oxlint config
}
```

The shared config owns its external JavaScript plugins, including
`@stylistic/eslint-plugin`, `eslint-plugin-import`, and
`@kamaal111/oxlint-plugin-anti-slop`. Consumers do not need to declare those plugins
directly or repeat their rule settings. Install `oxlint` and `oxlint-tsgolint`
as development tools if your project does not already provide them:

```sh
pnpm add -D oxlint oxlint-tsgolint
```

Plugin entry points are exported by this package so both JSON and TypeScript
configs resolve plugins through the shared package's own dependencies. This
resolution fix requires a release after v0.8.0; v0.8.0 and earlier can require
plugins to be exposed at the consumer root under isolated dependency layouts.

The package ships a plain, statically-generated `dist/oxlintrc.json` — no `oxlint.config.ts` or
package-import support is needed, since `.oxlintrc.json`'s `extends` field accepts plain file paths.

Alternatively, if your project already uses `oxlint.config.ts`, import the config directly:

```ts
import kamaalOxlintConfig from '@kamaal111/kamaal-quality-config/oxlint';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [kamaalOxlintConfig],
});
```

The package root also exposes every config through a namespace object:

```ts
import kamaalQuality from '@kamaal111/kamaal-quality-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [kamaalQuality.oxlint],
});
```

Both forms carry the same rules — `dist/oxlintrc.json` is generated from the oxlint config at build
time.

#### Testing Library and jest-dom (opt-in)

Add the preset to `oxlint.config.ts`. The package registers both plugins and the custom rules.
The base config and its generated JSON leave these checks disabled.

```ts
import base from '@kamaal111/kamaal-quality-config/oxlint';
import testingLibrary from '@kamaal111/kamaal-quality-config/oxlint/testing-library';
import { defineConfig } from 'oxlint';

export default defineConfig({ extends: [base, testingLibrary] });
```

Only `**/*.test.tsx`, `**/*.spec.tsx`, `**/*.test.jsx` and `**/*.spec.jsx` match.
Direct node access warns. Errors cover missing awaits, awaited synchronous queries, manual cleanup,
unnecessary act calls, container access, waitFor side effects, multiple assertions and empty callbacks.
Prefer screen, findBy queries, appropriate presence queries and user-event setup. Use jest-dom
matchers for checked state, enabled state, document presence, attributes, text and values.

Replace named `fireEvent` imports from `@testing-library/react` or `@testing-library/dom` (including aliases)
with `@testing-library/user-event`. Existing import restrictions still apply. In a test, migrate
`fireEvent.click(button)`, an empty `await waitFor(() => {})` and an unawaited `screen.findByText('Done')` to:

```ts
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const user = userEvent.setup();
await user.click(button);
await waitFor(() => expect(save).toHaveBeenCalled());
expect(await screen.findByText('Done')).toBeInTheDocument();
```

#### Returning errors safely

`kamaal-results/no-return-error` is enabled by default for `.ts`, `.tsx`, `.mts` and `.cts`.
It checks explicit returns, expression arrows, conditional branches and declared return types
including unions and `Promise`. It uses local bindings, aliases, subclasses and names ending in
`Error` or `Exception`. It cannot infer types across modules. No result library is required.

Replace `return new TypeError('bad')` with `throw new TypeError('bad')` when failure should throw.
For result-based APIs, change `Promise<User | Error>` to `Promise<Result<User, Error>>` and
return `err(error)` on failure. Returning `errAsync(error)` and objects with an `error` field
is also allowed. Inline error mappers may return errors in the first argument of `.mapErr`
and the second argument of `.fromPromise`, `.fromThrowable` or `.fromAsyncThrowable`.

The default `no-restricted-properties` rule also rejects `_unsafeUnwrap()` and `_unsafeUnwrapErr()`
on any receiver. Check the result before reading its fields.

```ts
if (result.isOk()) {
  use(result.value);
}

if (result.isErr()) {
  report(result.error);
}
```

#### Explicit arguments and exported classes

The base config reports three new errors. These checks do not rewrite public signatures.

- `kamaal-parameters/no-default-parameters` rejects defaults in functions, arrows, methods and
  constructors, including nested array and object parameters. Change `function load(limit = 10)`
  to `function load(limit: number)` and pass `load(10)` at call sites. Optional typed parameters,
  rest arguments and destructuring defaults inside the function body remain valid.
- `typescript/parameter-properties` requires explicit fields. Replace
  `constructor(private id: string) {}` with a field and assignment as shown below.
- `kamaal-classes/one-exported-class` allows one locally declared exported class per
  `.ts`, `.tsx`, `.mts` or `.cts` file. If a file exports both `User` and a default
  `UserRepository`, move the repository class to its own file and re-export it with
  `export { default } from './user-repository';`. Private helpers, multiple aliases of one
  class and re-exports from other modules are allowed.

```ts
export class User {
  private id: string;

  constructor(id: string) {
    this.id = id;
  }
}
```

#### Package boundaries and barrel files

`kamaal-exports/no-external-reexports` allows only `./` and `../` targets that share the
linted file's nearest `package.json`. A directory's own manifest counts. Missing package
boundaries, nested or sibling packages, aliases, bare imports and Node built-ins are rejected.
This includes type and namespace exports, imported bindings forwarded under another name,
and direct forwarding through `export default` or TypeScript `export =`.

Replace `export { z } from 'zod'` with a direct import in the consuming module. Local
implementations can still use dependencies, for example `export const name = z.string()`.

`kamaal-exports/no-mixed-reexports` reports the first statement that combines forwarding
and local exports, in either order. Unexported helpers are allowed. A constructed default
object is local. To keep a named export and a default namespace, split them like this.

```ts
// namespace.ts
import { load } from './load';

export default { load };
```

```ts
// index.ts
export { load } from './load';

export { default } from './namespace';
```

#### Vitest globals (opt-in)

Enable `test.globals: true` in your Vitest configuration and add `"vitest/globals"` to your test
tsconfig's `compilerOptions.types`, preserving existing entries. Then compose the preset in
`oxlint.config.ts`:

```ts
import base from '@kamaal111/kamaal-quality-config/oxlint';
import vitestGlobals from '@kamaal111/kamaal-quality-config/oxlint/vitest-globals';

export default { extends: [base, vitestGlobals] };
```

For custom test functions, replace the default preset import with the named factory:

```ts
import { createVitestGlobalsConfig } from '@kamaal111/kamaal-quality-config/oxlint/vitest-globals';

const vitestGlobals = createVitestGlobalsConfig({ additionalTestBlockFunctions: ['integrationTest'] });
```

The wrapper list defaults to empty. Only `**/*.test.*` and `**/*.spec.*` receive the extra checks.
Keep your existing Testing Library and Node import restrictions in place. The preset leaves
`no-restricted-imports` untouched.

Remove named imports of Vitest globals such as `import { expect, it } from 'vitest'`. Keep unrelated
types such as `import type { Mock } from 'vitest'`. Replace imports of `assert`, `assert/strict`
and their `node:` equivalents with global assertions. For example, migrate
`assert.equal(actual, 42)` to `expect(actual).toBe(42)` inside the test.

```ts
integrationTest('returns the answer', () => expect(answer()).toBe(42));
integrationTest('returns a number', () => expectTypeOf(answer()).toBeNumber());
```

Use a direct wrapper call with an inline callback. Assertions in other tests, nested tests or
separate functions do not satisfy that callback. File-scope `expect()` calls are rejected.

#### Protecting architecture rules from inline suppressions

The shared config registers `kamaal-architecture/no-architecture-disable` but leaves it off.
Enable it independently in `.oxlintrc.json` without any other preset:

```json
{
  "extends": ["node_modules/@kamaal111/kamaal-quality-config/dist/oxlintrc.json"],
  "rules": {
    "kamaal-architecture/no-architecture-disable": [
      "error",
      {
        "protectedNamespaces": ["architecture/"],
        "protectedRules": ["no-restricted-imports", "no-restricted-properties"]
      }
    ]
  }
}
```

Both lists default to empty. Namespace prefixes end in `/`, so `architecture/` matches
`architecture/imports` but leaves `architecture-extra/imports` alone. Rule IDs match exactly.
The plugin checks comments for blanket and targeted ESLint and Oxlint disable directives,
including `-line` and `-next-line`. It reports once per directive and ignores explanations
after `--`. Protecting a namespace does not install or enable its rules.

For example, remove `// eslint-disable-next-line architecture/imports -- temporary` and
fix the import. If a legacy adapter needs an exception, put it in reviewed configuration.
For a project that already registers the architecture plugin, add this entry to `overrides`:

```json
{
  "files": ["src/legacy/adapter.ts"],
  "rules": { "architecture/imports": "off" }
}
```

**Oxlint limitation.** Oxlint can suppress this rule's own diagnostic. In CLI tests,
`/* oxlint-disable */` and `// eslint-disable-line` hide the report at the comment,
as does explicitly disabling the guard alongside a protected rule. A blanket
`disable-next-line` leaves the directive's own line visible. Review blanket disables
and changes to the guard itself during code review.

#### Reflection and unused suppressions

**Breaking changes.** Unused disable directives now fail linting. Remove stale
`// oxlint-disable-next-line` comments and keep suppressions scoped to actual diagnostics.

In `.ts`, `.tsx`, `.mts` and `.cts`, replace bare `Reflect` access such as
`Reflect.get(user, 'name')` with `user.name` on a typed value. For unknown input,
validate it first, for example with `UserSchema.parse(input).name`.

Across JavaScript and TypeScript, the config restricts `Reflect` on `globalThis`,
`window`, `self` and `global`. It also restricts these `Object` methods:
`getOwnPropertyDescriptor`, `getOwnPropertyDescriptors`, `getOwnPropertyNames`,
`getOwnPropertySymbols`, `getPrototypeOf`, `setPrototypeOf`, `defineProperty` and
`defineProperties`. Prefer constructing a typed object with explicit fields.
Unrelated methods such as `custom.defineProperty()` remain allowed.

#### Extending restrictions

Replacing a rule's options can discard inherited entries. In `oxlint.config.ts`,
use the named helper from the package root or the `/oxlint` subpath to append
entries while keeping the default property and Node.js import restrictions.

```ts
import { createOxlintRestrictions, oxlint } from '@kamaal111/kamaal-quality-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [oxlint],
  rules: createOxlintRestrictions({
    properties: [{ object: 'Object', property: 'freeze' }],
    importPaths: [{ name: 'lodash', message: 'Use native utilities.' }],
    importPatterns: [{ group: ['legacy/*'] }],
  }),
});
```

### oxfmt

The package also ships a shared [oxfmt](https://oxc.rs) style config at the `./oxfmt` subpath. Unlike
the oxlint side, this has no JSON form — oxfmt has no `extends` mechanism at all, so the only way to
consume it is from an `oxfmt.config.ts` (oxfmt auto-discovers this file the same way it does
`.oxfmtrc.json`; the two can't coexist in the same directory):

```ts
import kamaalOxfmtStyle from '@kamaal111/kamaal-quality-config/oxfmt';
import { defineConfig } from 'oxfmt';

export default defineConfig({
  ...kamaalOxfmtStyle,
  ignorePatterns: ['dist', 'pnpm-lock.yaml' /* ...your project's own paths */],
});
```

The same style is also available as `kamaalQuality.oxfmt` from the package-root namespace.

`./oxfmt` exports a plain style object (`printWidth`, `arrowParens`, `singleQuote`) with no
`ignorePatterns` — those are inherently project-specific, so each consumer supplies its own via the
spread above.

If your project calls oxfmt's programmatic API directly (e.g. a script formatting generated output,
rather than the `oxfmt` CLI), there's no file-based auto-discovery to rely on — import your own
`oxfmt.config.ts` and read its `default` export:

```ts
import { format } from 'oxfmt';

const { default: options } = await import(pathToFileURL(path.join(repoRoot, 'oxfmt.config.ts')).href);
const result = await format(filepath, sourceText, options);
```

### Stylelint

Install with `pnpm add -D @kamaal111/kamaal-quality-config stylelint@18`. Other tools can use
the package without installing Stylelint. For CSS, create `stylelint.config.mjs` with

```js
export { default } from '@kamaal111/kamaal-quality-config/stylelint';
```

Run `pnpm exec stylelint "src/**/*.css"`. The default rejects hex colors, named colors,
color functions and `!important`. Use tokens such as `padding: var(--space-md)` instead of
literal px, rem, em, vw, vh or percentage values in font sizes, gaps, margins and padding.
Unitless zero and unrelated declarations such as `width: 16px` are allowed.

For Astro, install `pnpm add -D postcss-html@2` and use the factory in the same config file.

```js
import { createStylelintConfig } from '@kamaal111/kamaal-quality-config/stylelint';

export default createStylelintConfig({
  tokenFiles: ['src/styles/tokens.css'],
  astro: true,
});
```

Run `pnpm exec stylelint "src/**/*.{css,astro}"`. Both options are independent and disabled
by default. Files matching the token globs can define colors such as `--foreground: #fff`.
All spacing, font size and `!important` checks still apply there.

### Swift format

The package ships a shared configuration for Swift's built-in formatter. Install the package using
pnpm as above, and install a Swift toolchain separately. From your project's root, run:

```sh
swift format lint --strict -r . \
  --configuration node_modules/@kamaal111/kamaal-quality-config/swift-format.json
```

To format files in place:

```sh
swift format format --in-place -r . \
  --configuration node_modules/@kamaal111/kamaal-quality-config/swift-format.json
```

Paths are relative to your working directory. Swift format does not support `extends`:
`--configuration` selects this complete configuration and does not merge your project's
`.swift-format` file. The shared style uses four-space indentation and a 120-character line limit.

For programmatic consumption, import the same plain object from
`@kamaal111/kamaal-quality-config/swift-format` or use `kamaalQuality.swiftFormat` from the root
namespace. The generated JSON is also exported at the `./swift-format.json` package subpath.

### Swift lint

The package provides `kqc swift-lint` for syntax-based Swift checks. Install a Swift 6.4 or newer
toolchain separately, then run from your project root:

```sh
pnpm exec kqc swift-lint
pnpm exec kqc swift-lint Sources Tests
pnpm exec kqc swift-lint "Source Files/Example.swift"
```

In package scripts, use `"lint:swift": "kqc swift-lint Sources Tests"`. With the package installed
globally, invoke `kqc swift-lint` directly.

Without paths, the command checks the current directory recursively. Explicit file and directory
paths are relative to your working directory. Recursive scanning skips hidden paths (including
`.build`), `node_modules`, symlinks, and non-Swift files. Use `--` before paths starting with a dash.

All fifteen checks run whenever you invoke `kqc swift-lint`:

- `no_default_arguments`: remove defaults from functions, methods, initializers, subscripts and enum
  associated values. When migrating from `func load(limit: Int = 10)`, use `func load(limit: Int)`
  and pass `load(limit: 10)` at call sites that relied on the default.
- `test_name_backticks`: wrap Swift Testing function names in backticks. Change `@Test func loads() {}`
  to ``@Test func `loads`() {}``. This also applies to `@Testing.Test` and tests with display names.
- `closure_parameter_layout`: keep closure parameters together on one line, including in tests.
  When upgrading, split parameter lists now fail lint. The parameters may start below the opening
  brace or capture list. If the formatter splits the parameters, wrap the call arguments instead.

  ```swift
  observe(
      source: currentSelection,
      deliverInitialValue: true
  ) { _, value in
      display(value)
  }
  ```

- `collection_layout`: in multiline array and dictionary literals, start each subsequent element
  on a new line. Split adjacent entries such as `1, 2` across lines or keep the entire literal
  on one line as `[1, 2]`. Brackets may share lines with elements.
- `member_order` requires the following order in each type and extension. Skip unused sections
  and keep any order within a section. Each nested type and each conditional compilation branch
  starts fresh. Unknown declarations and conditional compilation boundaries reset comparisons.
  1. Nested types, type aliases and enum cases
  2. Static and class properties
  3. `@Environment` and `@EnvironmentObject` properties
  4. `@State`, `@StateObject`, `@FocusState` and `@GestureState` properties
  5. Stored properties, including those with only `willSet` or `didSet` observers
  6. Computed properties and subscripts
  7. Initializers and deinitializers
  8. Computed `body`
  9. Other computed properties returning `some View`
  10. Methods
  11. Private and fileprivate methods

  For example, move `let id: Int` above `func refresh()` and place `private func reset()` last.

- `top_level_declaration` rejects file-scope functions and public or package type aliases,
  including in `#if` branches. Move a free `func refresh()` into its owning type as an instance
  or static method. Replace `public typealias ID = Int` with direct uses of `Int`.
  Internal aliases such as `typealias ID = Int`, private aliases, nested aliases and local
  functions remain allowed.
- `member_spacing`: separate methods and initializers from adjacent members with a blank line.
- `multiline_chain_spacing`: put each chained call on its own line in multiline expressions.
- `one_view_per_file`: keep one top-level struct, class or enum explicitly conforming to
  `View` or `SwiftUI.View` per file. Move additional views into separate files. Helpers
  that only belong to this file can stay if declared `private` or `fileprivate`.
  Nested types and extensions do not count.
- `no_any_view`: replace `AnyView(Text("Hi"))` with `Text("Hi")` and return `some View`.
  Use `@ViewBuilder` for conditional content or a generic `Content: View` for stored
  content instead of an `AnyView` property. Qualified and escaped references also count.
- `view_body_declarations`: move local `let` and `var` declarations out of SwiftUI
  `var body: some View`, including nested builder closures. Put derived values in private computed
  properties on the enclosing view and keep the view markup in `body`. Inline simple expressions
  that depend on a builder closure's parameters. Conditional bindings remain allowed.
- `private_setter_access`: require `private(set)` wherever a setter has explicit access control.
  For example, `public internal(set) var value` reports `internal`. Both `public var value` and
  `public private(set) var value` pass the check.
- `prefer_switch_expression`: assign the result of a `switch` expression once when every case
  contains a single plain assignment to the same name, `self`, or `self` property. The check skips
  conditional case lists and targets shadowed by a case binding.
- `no_nested_do_catch`: reject a `do/catch` nested anywhere in another `do/catch`,
  including its catch clauses. Plain `do` blocks do not count, but do not hide nesting.
  Functions, closures, initializers, accessors, and nested types start independent scopes;
  their own handlers are still checked. Use sequential handlers or extract a helper.
- `single_try_per_do_catch`: allow at most one plain `try` expression per `do/catch` body.
  Count across branches and loops; `try?` and `try!` do not count. Each `do/catch` body
  is counted independently, while catchless `do` blocks contribute to the enclosing count.
  Nesting handlers is rejected separately by `no_nested_do_catch`.
  Closures, local functions, and nested types have separate scopes; their own `do/catch` blocks
  are still checked. A `try` in a nested catch contributes to an enclosing handler, if present.
  All conditional-compilation branches count, including inactive branches.

For example, this shares error handling between two throwing operations and is rejected at the second `try`:

```swift
do {
    try load()
    try save()
} catch {
    reportError(error)
}
```

Give each operation its own error handling, or extract a helper that handles its error. Decide whether
each failure should recover, propagate, or gain more context. For operations without a returned value:

```swift
do {
    try load()
} catch {
    reportLoad(error)
    return
}

do {
    try save()
} catch {
    reportSave(error)
}
```

Here the early return prevents saving after loading fails. Choose continuation based on the operation.

For an operation that returns a value, declare a typed `let` before the `do` and assign it inside:

```swift
let result: SaveResult
do {
    result = try save()
} catch {
    reportError(error)
    return
}

display(result)
```

If the value is used afterward, the catch must exit, rethrow the error, or assign a meaningful fallback
so the value is initialized on every continuing path. Reporting the error alone is sufficient only
when no subsequent path reads the uninitialized value. `SaveResult` is the operation's return type;
it is not Swift's generic `Result<Success, Failure>`.

Diagnostics explain these alternatives. The rule has no autofix because choosing error handling
requires judgment. It counts explicit plain `try` expressions rather than throwing calls: one
`try` covering multiple calls counts as one, but combining calls merely to silence the rule
defeats its purpose.

The CLI runs `swift run --package-path` against the bundled `SwiftLintChecks` package and does not
modify source files. Diagnostics include file, line, column, and rule identifier. Exit codes are
`0` for clean sources, `1` for violations or unreadable/invalid sources, `2` for usage errors,
and `127` when Swift is missing. Swift build failures retain their exit status.

The first invocation may download SwiftSyntax and compile the checker. SwiftPM caches build
artifacts in the installed Swift package's `.build` directory, so that directory must be writable.
Subsequent invocations reuse the build. Run `kqc swift-lint --help` for usage.

## Migrating local rules

Use Node.js 22.12+ and install only the tools you run. For a pre-release check,
run `pnpm pack` in this repository and substitute the resulting local tarball
path for the package name in the first command.

```sh
pnpm add -D @kamaal111/kamaal-quality-config oxlint oxlint-tsgolint
pnpm add -D stylelint@18 # optional CSS peer
pnpm add -D postcss-html@2 # optional Astro peer
```

### Replace local Oxlint rules

Before migration, save the current config as `before.config.ts` next to
`oxlint.config.ts`. A minimal local policy might look like this.

```ts
export default {
  rules: {
    'no-restricted-imports': ['error', { paths: ['lodash'] }],
    'no-restricted-properties': ['error', { object: 'Object', property: 'freeze' }],
  },
};
```

After migration, use the helper to append those bans. Setting either rule
directly replaces its inherited options.

```ts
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
```

| Local check                                                              | Replacement rule                                                                          | Severity and scope                                |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Named `node:` imports and local module bans                              | `no-restricted-imports`                                                                   | Error, all files                                  |
| `Object.assign`, reflection methods, unsafe unwraps and local properties | `no-restricted-properties`                                                                | Error, all files                                  |
| Bare `Reflect`                                                           | `no-restricted-globals`                                                                   | Error, TS, TSX, MTS and CTS                       |
| Protected disable comments                                               | `kamaal-architecture/no-architecture-disable`                                             | Error, configured namespaces only in this example |
| Imported Vitest globals and empty custom tests                           | `kamaal-vitest/global-imports`, `kamaal-vitest/wrapper-expect`                            | Error, `*.test.*` and `*.spec.*`                  |
| Named `fireEvent` imports and empty waits                                | `kamaal-testing-library/no-fire-event-import`, `kamaal-testing-library/no-empty-wait-for` | Error, JSX and TSX test/spec files                |
| DOM traversal                                                            | `testing-library/no-node-access`                                                          | Warning, JSX and TSX test/spec files              |

Omit either test preset from `extends` to opt out. For a narrow exemption,
add `overrides: [{ files: ['legacy/**/*.test.tsx'], rules: { 'testing-library/no-node-access': 'off' } }]`
to the exported object. Keep application paths, database policies, auth boundaries,
logging conventions and any helper-specific `prefer-compact-map` rule local.

### Compare before removing plugins

On the same revision, run both configs against the same production and test files.
Use existing paths in your project and keep both reports even if lint exits with errors.

```sh
pnpm exec oxlint -c before.config.ts -f json src/Card.tsx src/Card.test.tsx > before.json
pnpm exec oxlint -c oxlint.config.ts -f json src/Card.tsx src/Card.test.tsx > after.json
```

Compare diagnostics by file, line, column, replacement rule and severity.
Investigate missing checks and duplicate reports, then fix new violations or
record scoped exemptions. For CSS, replace local style rules with the
[Stylelint factory](#stylelint) and compare the same CSS and Astro files.
Set `tokenFiles: ['src/styles/tokens.css']` only for token definitions.
Hex colors are allowed there, while literal spacing and `!important` still fail.

Remove equivalent local rules first, then unused plugin registrations and imports.
Delete the temporary config and reports before uninstalling direct plugin dependencies
that no other config uses. Reinstall and rerun CI checks, including
[Swift format](#swift-format) and `pnpm exec kqc swift-lint Sources Tests`
for Swift projects with Swift 6.4+. Keep existing formatter settings.

## Development

Use the devcontainer with Node.js 26 (as specified in `.nvmrc`) and pnpm 12.14.0.
The development and release runtime is newer than the minimum supported consumer runtime.

```sh
pnpm install
pnpm quality
pnpm test
```

Vitest also checks the packed package. To select a consumer runtime, run
`CONSUMER_NODE=/absolute/path/to/node pnpm test src/packed-consumer.test.ts` inside the devcontainer.
CI selects the latest Node.js 22 release while building and running Vitest on Node.js 26.
The fixture installs only the packed shared package and Oxlint tooling. It checks
both JSON and TypeScript configs without declaring external plugin dependencies
at the consumer root, so package-owned plugin resolution stays covered.

The dependency-free example package in `fixtures/swift-format` verifies the installed Swift config.
CI's Swift consumer job supplies Swift 6.4.1 and runs `pnpm test:swift-format`: it builds the package,
lints it using the packed npm artifact, rejects two-space indentation, and verifies formatter repair
and idempotence. To run that command locally, Swift must be available inside the devcontainer.
The dedicated command fails if Swift is missing; ordinary `pnpm test` skips only the Swift toolchain
cases while still checking the packed configuration and exports, including on Node.js 22.

Run `pnpm test:swift-lint` with Swift 6.4 or newer available inside the devcontainer to run the
bundled checker regression suites and packed CLI integration tests. CI supplies Swift 6.4.1.
The dedicated command fails if Swift is missing; ordinary tests still verify CLI dispatch,
packaging, and consumer compatibility without requiring Swift.
