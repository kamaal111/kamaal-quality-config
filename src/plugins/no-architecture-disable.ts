import type { CreateRule } from '@oxlint/plugins';

export interface NoArchitectureDisableOptions {
  protectedNamespaces?: string[];
  protectedRules?: string[];
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isOptions(value: unknown): value is NoArchitectureDisableOptions {
  if (!value || typeof value !== 'object') {
    return false;
  }

  return (
    (!('protectedRules' in value) ||
      (Array.isArray(value.protectedRules) && value.protectedRules.every(id => isString(id)))) &&
    (!('protectedNamespaces' in value) ||
      (Array.isArray(value.protectedNamespaces) &&
        value.protectedNamespaces.every(prefix => isString(prefix) && prefix.endsWith('/') && prefix.length > 1)))
  );
}

export function isProtected(value: string, options: NoArchitectureDisableOptions) {
  const directive = value.trim().split(/\s+--(?:\s|$)/u, 1)[0] ?? '';
  const match = /^(?:eslint|oxlint)-disable(?:-line|-next-line)?(?:\s+([\s\S]*))?$/u.exec(directive);

  if (!match) {
    return false;
  }

  const rules = match[1]?.split(/[,\s]+/u).filter(Boolean) ?? [];

  return (
    rules.length === 0 ||
    rules.some(rule => {
      return (
        options.protectedRules?.includes(rule) ||
        options.protectedNamespaces?.some(prefix => rule.startsWith(prefix) && rule.length > prefix.length)
      );
    })
  );
}

const noArchitectureDisable = {
  meta: {
    type: 'problem',
    schema: [
      {
        type: 'object',
        properties: {
          protectedNamespaces: { type: 'array', items: { type: 'string', pattern: '^.+/$' } },
          protectedRules: { type: 'array', items: { type: 'string', minLength: 1 } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      protected: 'Architecture rules cannot be disabled inline. Declare exceptions in reviewed lint configuration.',
    },
  },
  create(context) {
    const input = context.options[0];
    const options = isOptions(input) ? input : {};

    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (isProtected(comment.value, options)) {
            context.report({ node: comment, messageId: 'protected' });
          }
        }
      },
    };
  },
} satisfies CreateRule;

export default {
  meta: { name: 'kamaal-architecture' },
  rules: { 'no-architecture-disable': noArchitectureDisable },
};
