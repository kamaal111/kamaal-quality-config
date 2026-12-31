import { lintWithRule } from './test-utils/lint-with-rule.ts';

function lint(source: string) {
  return lintWithRule({
    plugin: 'vitest-globals.ts',
    ruleId: 'kamaal-vitest/global-imports',
    source,
    filename: 'sample.test.ts',
  });
}

test.each([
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
])('rejects imported %s even with an alias', async name => {
  expect((await lint(`import { ${name} as alias } from 'vitest';`)).isReported).toBe(true);
});

test.each(['assert', 'assert/strict', 'node:assert', 'node:assert/strict'])('rejects %s', async name => {
  expect((await lint(`import check from '${name}';`)).isReported).toBe(true);
});

test.each(["import type {Mock} from 'vitest';", "import {test} from './helpers';", "import path from 'node:path';"])(
  'allows %s',
  async source => {
    expect((await lint(source)).isReported).toBe(false);
  },
);
