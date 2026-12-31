import plugin from 'eslint-plugin-testing-library';

interface Adapter {
  meta: { name: string };
  rules: Partial<typeof plugin.rules>;
}

const adapter: Adapter = {
  meta: { name: 'testing-library' },
  rules: {
    'await-async-queries': plugin.rules['await-async-queries'],
    'await-async-events': plugin.rules['await-async-events'],
    'await-async-utils': plugin.rules['await-async-utils'],
    'no-await-sync-queries': plugin.rules['no-await-sync-queries'],
    'no-manual-cleanup': plugin.rules['no-manual-cleanup'],
    'no-unnecessary-act': plugin.rules['no-unnecessary-act'],
    'no-wait-for-side-effects': plugin.rules['no-wait-for-side-effects'],
    'no-wait-for-multiple-assertions': plugin.rules['no-wait-for-multiple-assertions'],
    'prefer-find-by': plugin.rules['prefer-find-by'],
    'prefer-screen-queries': plugin.rules['prefer-screen-queries'],
    'prefer-presence-queries': plugin.rules['prefer-presence-queries'],
    'no-container': plugin.rules['no-container'],
    'prefer-user-event-setup': plugin.rules['prefer-user-event-setup'],
    'no-node-access': plugin.rules['no-node-access'],
  },
};

export default adapter;
