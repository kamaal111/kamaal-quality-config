import type { Context, ESTree, Rule } from '@oxlint/plugins';

type Expression = ESTree.ConditionalExpression['test'];

type SourceCode = Context['sourceCode'];

interface OperatorReplacement {
  range: readonly [number, number];
  text: string;
}

function isNullish(node: Expression): boolean {
  return (node.type === 'Literal' && node.value === null) || (node.type === 'Identifier' && node.name === 'undefined');
}

function isEmptyBranch(node: Expression): boolean {
  switch (node.type) {
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
    case 'TSNonNullExpression':
    case 'TSTypeAssertion':
      return isEmptyBranch(node.expression);
    case 'ArrayExpression':
      return node.elements.length === 0;
    case 'ObjectExpression':
      return node.properties.length === 0;
    default:
      return isNullish(node) || (node.type === 'Literal' && node.value === false);
  }
}

function invertedNullishOperators(node: Expression, sourceCode: SourceCode): OperatorReplacement[] | undefined {
  if (
    node.type === 'BinaryExpression' &&
    (node.operator === '==' || node.operator === '===') &&
    (isNullish(node.left) || isNullish(node.right))
  ) {
    const operator = sourceCode.getTokensBetween(node.left, node.right).find(token => token.value === node.operator);

    return operator && [{ range: operator.range, text: node.operator === '==' ? '!=' : '!==' }];
  }

  if (node.type === 'LogicalExpression' && node.operator === '||') {
    const left = invertedNullishOperators(node.left, sourceCode);
    const right = invertedNullishOperators(node.right, sourceCode);
    const operator = sourceCode.getTokensBetween(node.left, node.right).find(token => token.value === '||');

    if (left && right && operator) {
      return left.concat({ range: operator.range, text: '&&' }, right);
    }
  }

  return undefined;
}

function invertedTest(node: Expression, sourceCode: SourceCode, source: string, rangeStart: number): string {
  const operators = invertedNullishOperators(node, sourceCode);

  if (!operators) {
    return `!(${source.trim()})`;
  }

  let result = '';
  let offset = 0;

  for (const { range, text } of operators) {
    result += source.slice(offset, range[0] - rangeStart) + text;
    offset = range[1] - rangeStart;
  }

  return (result + source.slice(offset)).trim();
}

const noNullishCheckFirstTernary: Rule = {
  meta: { fixable: 'code' },
  create(context) {
    const { sourceCode } = context;

    return {
      ConditionalExpression(node) {
        if (!isEmptyBranch(node.consequent) || isEmptyBranch(node.alternate)) {
          return;
        }

        context.report({
          node,
          message: 'Put the value-producing branch first by inverting the condition and swapping the branches.',
          fix(fixer) {
            const first = sourceCode.getFirstToken(node);
            const last = sourceCode.getLastToken(node);
            const question = sourceCode.getTokensBetween(node.test, node.consequent).find(token => token.value === '?');

            const colon = sourceCode
              .getTokensBetween(node.consequent, node.alternate)
              .find(token => token.value === ':');

            if (!first || !last || !question || !colon || sourceCode.commentsExistBetween(first, last)) {
              return null;
            }

            const source = sourceCode.getText(node);
            const [start] = node.range;
            const test = invertedTest(node.test, sourceCode, source.slice(0, question.range[0] - start), start);
            const consequent = source.slice(question.range[1] - start, colon.range[0] - start).trim();
            const alternate = source.slice(colon.range[1] - start).trim();

            return fixer.replaceText(node, `${test} ? ${alternate} : ${consequent}`);
          },
        });
      },
    };
  },
};

export default {
  meta: { name: 'kamaal-ternary' },
  rules: { 'no-nullish-check-first-ternary': noNullishCheckFirstTernary },
};
