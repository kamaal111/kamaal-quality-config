import plugin from 'eslint-plugin-jest-dom';

interface Adapter {
  meta: { name: string };
  rules: Partial<typeof plugin.rules>;
}

const adapter: Adapter = {
  meta: { name: 'jest-dom' },
  rules: {
    'prefer-checked': plugin.rules['prefer-checked'],
    'prefer-enabled-disabled': plugin.rules['prefer-enabled-disabled'],
    'prefer-in-document': plugin.rules['prefer-in-document'],
    'prefer-to-have-attribute': plugin.rules['prefer-to-have-attribute'],
    'prefer-to-have-text-content': plugin.rules['prefer-to-have-text-content'],
    'prefer-to-have-value': plugin.rules['prefer-to-have-value'],
  },
};

export default adapter;
