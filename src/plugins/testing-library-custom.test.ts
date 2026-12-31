import { lintWithRule } from './test-utils/lint-with-rule.ts';

test.each([
  ...['{}', '{/* later */}', 'undefined', '{return;}', 'true', 'void 0', '{;}'].map(
    body => [`import {waitFor} from '@testing-library/react'; await waitFor(()=>${body});`, true] as const,
  ),
  ["import {waitFor as wait} from '@testing-library/dom'; wait(function(){});", true],
  ["import * as tl from '@testing-library/react'; tl.waitFor(()=>{});", true],
  ["import * as tl from '@testing-library/dom'; tl['waitFor'](()=>{});", true],
  ["import {waitFor} from '@testing-library/react'; await waitFor(()=>expect(save).toHaveBeenCalled());", false],
  ["import {waitFor} from '@testing-library/react'; function run(waitFor){waitFor(()=>{})}", false],
  ['function waitFor(fn){fn()} waitFor(()=>{});', false],
  ["import {waitFor} from 'other'; waitFor(()=>{});", false],
  ["import * as tl from '@testing-library/dom'; tl.other(()=>{});", false],
] as const)('checks waitFor in %s', async (source, expected) => {
  const result = await lintWithRule({
    plugin: 'testing-library-custom.ts',
    ruleId: 'kamaal-testing-library/no-empty-wait-for',
    source,
  });

  expect(result.isReported).toBe(expected);
});

test.each([
  ["import {fireEvent} from '@testing-library/react'", true],
  ["import {fireEvent as fire} from '@testing-library/dom'", true],
  ["import {screen as fireEvent} from '@testing-library/dom'", false],
  ["import {fireEvent} from 'other'", false],
  [
    "import userEvent from '@testing-library/user-event'; const user=userEvent.setup(); await user.click(button)",
    false,
  ],
] as const)('checks imports in %s', async (source, expected) => {
  const result = await lintWithRule({
    plugin: 'testing-library-custom.ts',
    ruleId: 'kamaal-testing-library/no-fire-event-import',
    source,
  });

  expect(result.isReported).toBe(expected);
});
