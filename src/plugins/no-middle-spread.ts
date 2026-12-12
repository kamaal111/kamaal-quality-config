import type { AstNode, RuleContext } from './rule-context.ts';

interface ObjectExpressionNode extends AstNode {
  type: 'ObjectExpression';
  readonly properties: ReadonlyArray<AstNode>;
}

export default {
  meta: { name: 'kamaal-objects' },
  rules: {
    'no-middle-spread': {
      meta: { type: 'suggestion' },
      create(context: RuleContext) {
        return {
          ObjectExpression(node: ObjectExpressionNode) {
            let lastPropertyIndex = -1;

            for (const [index, property] of node.properties.entries()) {
              if (property.type === 'Property') {
                lastPropertyIndex = index;
              }
            }

            let hasPrecedingProperty = false;

            for (const [index, property] of node.properties.entries()) {
              if (index >= lastPropertyIndex) {
                break;
              }

              if (property.type === 'Property') {
                hasPrecedingProperty = true;
              } else if (hasPrecedingProperty && property.type === 'SpreadElement') {
                context.report({
                  node: property,
                  message: 'Keep object spreads at the beginning or end of the object literal.',
                });
              }
            }
          },
        };
      },
    },
  },
};
