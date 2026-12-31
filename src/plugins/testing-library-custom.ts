import type { CreateRule, ESTree } from '@oxlint/plugins';

function isLibrary(node: ESTree.ImportDeclaration) {
  return node.source.value === '@testing-library/react' || node.source.value === '@testing-library/dom';
}

function inert(node: ESTree.Node): boolean {
  switch (node.type) {
    case 'BlockStatement':
      return node.body.every(inert);
    case 'EmptyStatement':
    case 'Literal':
    case 'Identifier':
      return true;
    case 'ReturnStatement':
      return !node.argument || inert(node.argument);
    case 'ExpressionStatement':
      return inert(node.expression);
    case 'UnaryExpression':
      return node.operator === 'void' && inert(node.argument);
    default:
      return false;
  }
}

const empty = {
  meta: { type: 'problem', messages: { empty: 'Provide a waitFor callback with an assertion that can fail.' } },
  create(context) {
    return {
      ImportDeclaration(node) {
        if (!isLibrary(node)) {
          return;
        }

        for (const variable of context.sourceCode.getDeclaredVariables(node)) {
          const specifier = variable.defs[0]?.node;
          const namespace = specifier?.type === 'ImportNamespaceSpecifier';

          if (
            !namespace &&
            !(
              specifier?.type === 'ImportSpecifier' &&
              specifier.imported.type === 'Identifier' &&
              specifier.imported.name === 'waitFor'
            )
          ) {
            continue;
          }

          for (const { identifier } of variable.references) {
            let target: ESTree.Node = identifier;

            if (namespace) {
              const member = identifier.parent;

              if (member.type !== 'MemberExpression' || member.object !== identifier) {
                continue;
              }

              const key = member.property;

              if (
                member.computed
                  ? key.type !== 'Literal' || key.value !== 'waitFor'
                  : key.type !== 'Identifier' || key.name !== 'waitFor'
              ) {
                continue;
              }

              target = member;
            }

            const call = target.parent;

            if (call.type !== 'CallExpression' || call.callee !== target) {
              continue;
            }

            const callback = call.arguments[0];

            if (
              (callback?.type === 'ArrowFunctionExpression' || callback?.type === 'FunctionExpression') &&
              callback.body &&
              inert(callback.body)
            ) {
              context.report({ node: callback, messageId: 'empty' });
            }
          }
        }
      },
    };
  },
} satisfies CreateRule;

const fire = {
  meta: {
    type: 'problem',
    messages: { fire: 'Use userEvent.setup() and await each interaction instead of importing fireEvent.' },
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        if (!isLibrary(node)) {
          return;
        }

        for (const specifier of node.specifiers) {
          if (
            specifier.type === 'ImportSpecifier' &&
            (specifier.imported.type === 'Identifier' ? specifier.imported.name : specifier.imported.value) ===
              'fireEvent'
          ) {
            context.report({ node: specifier, messageId: 'fire' });
          }
        }
      },
    };
  },
} satisfies CreateRule;

export default {
  meta: { name: 'kamaal-testing-library' },
  rules: { 'no-empty-wait-for': empty, 'no-fire-event-import': fire },
};
