import type { CreateRule, ESTree } from '@oxlint/plugins';

const noDefaultParameters = {
  meta: { type: 'problem', messages: { explicit: 'Remove the default and pass the argument explicitly.' } },
  create(context) {
    function inspect(node: ESTree.Node) {
      switch (node.type) {
        case 'TSParameterProperty':
          inspect(node.parameter);
          break;
        case 'AssignmentPattern':
          context.report({ node: node.right, messageId: 'explicit' });
          inspect(node.left);
          break;
        case 'ObjectPattern':
          for (const property of node.properties) {
            inspect(property.type === 'RestElement' ? property.argument : property.value);
          }

          break;
        case 'ArrayPattern':
          for (const element of node.elements) {
            if (element) {
              inspect(element);
            }
          }

          break;
        case 'RestElement':
          inspect(node.argument);
          break;
      }
    }

    function check(node: ESTree.Function | ESTree.ArrowFunctionExpression) {
      for (const parameter of node.params) {
        inspect(parameter);
      }
    }

    return { FunctionDeclaration: check, FunctionExpression: check, ArrowFunctionExpression: check };
  },
} satisfies CreateRule;

export default { meta: { name: 'kamaal-parameters' }, rules: { 'no-default-parameters': noDefaultParameters } };
