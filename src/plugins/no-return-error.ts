import type { Context, ESTree } from '@oxlint/plugins';

import { findDefinition } from './find-definition.ts';

type Node = ESTree.Node;

function mapper(fn: Node) {
  const call = fn.parent;

  if (call?.type !== 'CallExpression' || call.callee.type !== 'MemberExpression' || call.callee.computed) {
    return false;
  }

  const method = call.callee.property.name;

  if (method === 'mapErr') {
    return call.arguments[0] === fn;
  }

  return ['fromPromise', 'fromThrowable', 'fromAsyncThrowable'].includes(method) && call.arguments[1] === fn;
}

const suffix = /(Error|Exception)$/u;

export default {
  meta: { name: 'kamaal-results' },
  rules: {
    'no-return-error': {
      meta: { type: 'problem' },
      create(context: Context) {
        function raw(node: Node | null | undefined, seen: Set<Node>, constructor: boolean): boolean {
          if (!node || seen.has(node)) {
            return false;
          }

          seen.add(node);

          switch (node.type) {
            case 'TSTypeAnnotation':
              return raw(node.typeAnnotation, seen, false);
            case 'TSUnionType':
              return node.types.some(type => raw(type, seen, false));
            case 'TSTypeReference':
              if (node.typeName.type === 'Identifier' && node.typeName.name === 'Promise') {
                return raw(node.typeArguments?.params[0], seen, false);
              }

              return raw(node.typeName, seen, true);
            case 'TSQualifiedName':
              return suffix.test(node.right.name);
            case 'ConditionalExpression':
              return raw(node.consequent, seen, constructor) || raw(node.alternate, seen, constructor);
            case 'CallExpression':
              if (node.callee.type === 'Identifier' && !/^[A-Z]/u.test(node.callee.name)) {
                return false;
              }

              if (
                node.callee.type === 'MemberExpression' &&
                !node.callee.computed &&
                !/^[A-Z]/u.test(node.callee.property.name)
              ) {
                return false;
              }

              return raw(node.callee, seen, true);
            case 'NewExpression':
              return raw(node.callee, seen, true);
            case 'MemberExpression':
              return constructor && !node.computed && suffix.test(node.property.name);
            case 'TSAsExpression':
            case 'TSTypeAssertion':
              return raw(node.typeAnnotation, seen, false) || raw(node.expression, seen, constructor);
            case 'TSNonNullExpression':
            case 'AwaitExpression':
              return raw(node.type === 'AwaitExpression' ? node.argument : node.expression, seen, constructor);
            case 'Identifier': {
              const def = findDefinition(context.sourceCode.getScope(node), node.name);

              if (constructor && suffix.test(node.name)) {
                return true;
              }

              if (!def) {
                return false;
              }

              const declaration = def.node;

              if (declaration.type === 'ClassDeclaration' || declaration.type === 'ClassExpression') {
                return constructor && raw(declaration.superClass, seen, true);
              }

              if (declaration.type === 'VariableDeclarator' && declaration.id.type === 'Identifier') {
                return raw(declaration.id.typeAnnotation, seen, false) || raw(declaration.init, seen, constructor);
              }

              return (
                def.type === 'Parameter' && 'typeAnnotation' in def.name && raw(def.name.typeAnnotation, seen, false)
              );
            }

            default:
              return false;
          }
        }

        function check(node: Node | null | undefined) {
          if (node && raw(node, new Set(), false)) {
            context.report({ node, message: 'Wrap returned errors with err() or errAsync(), or throw the error.' });
          }
        }

        function inspect(fn: Node) {
          if (
            fn.type !== 'FunctionDeclaration' &&
            fn.type !== 'FunctionExpression' &&
            fn.type !== 'ArrowFunctionExpression' &&
            fn.type !== 'TSDeclareFunction'
          ) {
            return;
          }

          if (mapper(fn)) {
            return;
          }

          check(fn.returnType);

          if (fn.type === 'ArrowFunctionExpression') {
            check(fn.body);
          }
        }

        return {
          FunctionDeclaration: inspect,
          FunctionExpression: inspect,
          ArrowFunctionExpression: inspect,
          TSDeclareFunction: inspect,
          ReturnStatement(node: Node) {
            if (node.type !== 'ReturnStatement') {
              return;
            }

            let fn: Node | null = node.parent;

            while (
              fn &&
              fn.type !== 'FunctionDeclaration' &&
              fn.type !== 'FunctionExpression' &&
              fn.type !== 'ArrowFunctionExpression'
            ) {
              fn = fn.parent;
            }

            if (fn && !mapper(fn)) {
              check(node.argument);
            }
          },
        };
      },
    },
  },
};
