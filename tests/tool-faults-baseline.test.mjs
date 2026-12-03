import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { after, before, mock, test } from 'node:test';
import { call, fixture, restoreHistoricalDealEvidence, restoreReviewedRoiDescription, rpc } from './helpers/field-evals.mjs';

// Hash the entire serialized MCP result, including every content part.
const baseline = fixture('tool-faults-baseline.json');
const liveInventory = JSON.parse(readFileSync(new URL('../docs/live-tools-list-20261201.json', import.meta.url), 'utf8')).result;
const digest = result => createHash('sha256').update(JSON.stringify(result)).digest('hex');
const changed = new Set([
  'roi_business_case_builder', 'champion_enablement_kit', 'pricing_negotiation_guide', 'mutual_action_plan_generator',
]);
const completeDeal = fixture('missing-input-cases.json').find(({ tool }) => tool === 'deal_strategy_coach');
const cases = fixture('round5-reader-cases.json').filter(({ tool }) => !changed.has(tool))
  .map(entry => entry.tool === completeDeal.tool ? completeDeal : entry);

before(() => mock.timers.enable({ apis: ['Date'], now: Date.parse(baseline.clock) }));
after(() => mock.timers.reset());

test('complete tool definitions match the captured live inventory and every other tool has a baseline', async () => {
  const list = await rpc('tools/list');
  assert.deepEqual({ ...list, tools: restoreReviewedRoiDescription(list.tools) }, liveInventory);
  assert.deepEqual(cases.map(({ tool }) => tool).sort(), list.tools.map(({ name }) => name).filter(name => !changed.has(name)).sort());
});

for (const { tool, args } of cases) {
  const dealCoach = tool === 'deal_strategy_coach';
  test(tool + (dealCoach ? ' returns the sync bytes with the reviewed buyer evidence update' : ' returns the same bytes as the sync branch'), async () => {
    const complete = dealCoach ? { ...args, currency: 'USD' } : args;
    const result = await call(tool, complete);
    assert.equal(digest(dealCoach ? restoreHistoricalDealEvidence(result) : result), baseline.resultSha256[tool], baseline.base);
  });
}
