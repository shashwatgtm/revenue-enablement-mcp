import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { after, before, mock, test } from 'node:test';
import { call, fixture, restoreReviewedRoiDescription, rpc } from './helpers/field-evals.mjs';

// Hash the entire serialized MCP result, including every content part.
const baseline = fixture('tool-faults-baseline.json');
const digest = result => createHash('sha256').update(JSON.stringify(result)).digest('hex');
const changed = new Set([
  'roi_business_case_builder', 'champion_enablement_kit', 'pricing_negotiation_guide', 'mutual_action_plan_generator',
]);
const completeDeal = fixture('missing-input-cases.json').find(({ tool }) => tool === 'deal_strategy_coach');
const cases = fixture('round5-reader-cases.json').filter(({ tool }) => !changed.has(tool))
  .map(entry => entry.tool === completeDeal.tool ? completeDeal : entry);

before(() => mock.timers.enable({ apis: ['Date'], now: Date.parse(baseline.clock) }));
after(() => mock.timers.reset());

test('complete tool definitions match the sync branch and every other tool has a baseline', async () => {
  const list = await rpc('tools/list');
  assert.equal(digest({ ...list, tools: restoreReviewedRoiDescription(list.tools) }), baseline.toolsListSha256, baseline.base);
  assert.deepEqual(cases.map(({ tool }) => tool).sort(), list.tools.map(({ name }) => name).filter(name => !changed.has(name)).sort());
});

for (const { tool, args } of cases) {
  test(`${tool} returns the same bytes as the sync branch`, async () => {
    assert.equal(digest(await call(tool, args)), baseline.resultSha256[tool], baseline.base);
  });
}
