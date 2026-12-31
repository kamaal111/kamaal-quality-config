import type { CreateRule, ESTree } from '@oxlint/plugins';

const globals = new Set([
  'suite',
  'test',
  'chai',
  'describe',
  'it',
  'expectTypeOf',
  'assertType',
  'expect',
  'assert',
  'vitest',
  'vi',
  'beforeAll',
  'afterAll',
  'beforeEach',
  'afterEach',
  'aroundEach',
  'aroundAll',
  'onTestFailed',
  'onTestFinished',
]);

const assertions = new Set(['assert', 'assert/strict', 'node:assert', 'node:assert/strict']);

const imports = {
  meta: {
    type: 'problem',
    messages: { global: 'Use the Vitest global instead of importing it.', assert: 'Use the Vitest assertion globals.' },
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        if (assertions.has(node.source.value)) {
          context.report({ node, messageId: 'assert' });
        }

        if (node.source.value !== 'vitest') {
          return;
        }

        for (const specifier of node.specifiers) {
          if (specifier.type !== 'ImportSpecifier') {
            continue;
          }

          const { imported } = specifier;

          if (globals.has(imported.type === 'Identifier' ? imported.name : imported.value)) {
            context.report({ node: specifier, messageId: 'global' });
          }
        }
      },
    };
  },
} satisfies CreateRule;

const wrappers = {
  meta: {
    type: 'problem',
    schema: [{ type: 'array', items: { type: 'string' } }],
    messages: { empty: 'Include an assertion in this test callback.' },
  },
  create(context) {
    const names = new Set(Array.isArray(context.options[0]) ? context.options[0] : []);
    const checked = new WeakSet<ESTree.Node>();

    return {
      CallExpression(node) {
        const { callee } = node;

        if (callee.type !== 'Identifier' || (callee.name !== 'expect' && callee.name !== 'expectTypeOf')) {
          return;
        }

        let owner: ESTree.Node | null = node.parent;

        while (
          owner &&
          owner.type !== 'ArrowFunctionExpression' &&
          owner.type !== 'FunctionExpression' &&
          owner.type !== 'FunctionDeclaration'
        ) {
          owner = owner.parent;
        }

        if (owner) {
          checked.add(owner);
        }
      },
      'CallExpression:exit'(node) {
        const { callee } = node;

        if (callee.type !== 'Identifier' || !names.has(callee.name)) {
          return;
        }

        const callback = node.arguments.find(
          argument => argument.type === 'ArrowFunctionExpression' || argument.type === 'FunctionExpression',
        );

        if (callback && !checked.has(callback)) {
          context.report({ node: callee, messageId: 'empty' });
        }
      },
    };
  },
} satisfies CreateRule;

export default { meta: { name: 'kamaal-vitest' }, rules: { 'global-imports': imports, 'wrapper-expect': wrappers } };
