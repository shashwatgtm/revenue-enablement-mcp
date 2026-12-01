import assert from 'node:assert/strict';
import { test } from 'node:test';
import handler from '../netlify/functions/mcp.mjs';

async function callPlan(args) {
  const response = await handler(new Request('http://localhost/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'mutual_action_plan_generator',
        arguments: args,
      },
    }),
  }));
  const { result } = await response.json();
  assert.equal(response.status, 200);
  assert.ok(result && !result.isError);
  return result.content[0].text;
}

test('the plan uses one working close date and orders security before the pilot', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T12:00:00Z') });
  const text = await callPlan({
    deal_name: 'Juniper Components AP pilot conversion',
    target_close_date: '2026-12-19',
    current_stage: 'evaluation',
    buyer_champion: 'Accounts Payable Manager',
    known_process_steps: 'Pilot readout; security review; procurement approval',
    known_requirements: 'Check duplicate invoice flags against the pilot log.',
    blockers: 'The finance signer has not been confirmed.',
    your_solution: 'Alder Ledger invoice exception software',
    your_sector: 'vertical_saas',
  });
  assert.match(text, /signed contract on 2026-12-18: 13 working days from 2026-12-01, 17 calendar days/);
  assert.match(text, /The close date 2026-12-18 leaves 2 weeks from today \(17 calendar days\)/);
  assert.doesNotMatch(text, /2026-12-19/);
  const risk = text.split('## Schedule risk against the close date')[1].split('## Key Stakeholders')[0];
  assert.deepEqual([...risk.matchAll(/^\| (Security review|Pilot readout|Procurement approval) \|/gm)].map(match => match[1]),
    ['Security review', 'Pilot readout', 'Procurement approval']);
  assert.match(risk, /Critical path:\*\* security review, then Pilot readout/i);
  const timeline = text.split('## Mutual Action Plan Timeline')[1].split('## Risks & Blockers')[0];
  const milestones = [...timeline.matchAll(/Buyer's process step, in your words: ([^|]+?) \| [^|]+? \| (\d{4}-\d{2}-\d{2})/g)];
  assert.deepEqual(milestones.map(match => match[1]), ['security review', 'Pilot readout', 'procurement approval']);
  assert.ok(milestones[0][2] < milestones[1][2], 'security review has an earlier milestone date');
  assert.match(timeline, /Contract signed \| [^|]+ \| 2026-12-18/);
});

test('a held plan preserves the Saturday request and identifies the late start without a duration', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T12:00:00Z') });
  // Saturday 19 December rolls back one day to Friday 18 December. A review that
  // can start on the 19th cannot precede that working close, whatever its duration.
  const text = await callPlan({
    deal_name: 'Invoice pilot',
    target_close_date: '2026-12-19',
    known_process_steps: 'Security review cannot start before 2026-12-19.',
  });
  assert.match(text, /Requested close: 2026-12-19\./);
  assert.match(text, /Proposed working close: 2026-12-18\./);
  assert.match(text, /Security review cannot start before 2026-12-19, after the working close on 2026-12-18\./);
  assert.match(text, /\| Security review \| 2026-12-19 \| MISSING \| MISSING \|/);
  assert.doesNotMatch(text, /minimum duration|## Mutual Action Plan Timeline/);
});

test('a held Sunday request identifies a known completion after the working close', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T12:00:00Z') });
  // Sunday 20 December rolls back two days to Friday 18 December. Counting two
  // business days after Thursday 17 gives Friday 18 and Monday 21, after the close.
  const text = await callPlan({
    deal_name: 'Invoice pilot',
    target_close_date: '2026-12-20',
    known_process_steps: 'Security review cannot start before 2026-12-17.',
    known_requirements: 'Security review takes 2 business days.',
  });
  assert.match(text, /Requested close: 2026-12-20\./);
  assert.match(text, /Proposed working close: 2026-12-18\./);
  assert.match(text, /Security review cannot finish before 2026-12-21, after the working close on 2026-12-18\./);
  assert.match(text, /\| Security review \| 2026-12-17 \| 2 business days \| 2026-12-21 \|/);
  assert.doesNotMatch(text, /## Mutual Action Plan Timeline/);
});

test('a review that can start on the working close stays unconfirmed without a duration', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T12:00:00Z') });
  // Friday 18 December needs no adjustment. An earliest start equal to the close
  // is not a late start and gives no way to determine a completion date.
  const text = await callPlan({
    deal_name: 'Invoice pilot',
    target_close_date: '2026-12-18',
    blockers: 'Security review cannot start before 2026-12-18.',
  });
  assert.match(text, /Requested close: 2026-12-18\./);
  assert.match(text, /The close remains unconfirmed because the duration for Security review is MISSING\./);
  assert.match(text, /\| Security review \| 2026-12-18 \| MISSING \| MISSING \|/);
  assert.doesNotMatch(text, /not feasible|## Mutual Action Plan Timeline/);
});

test('unresolved timing keeps both weekend close dates visible without making a feasibility call', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T12:00:00Z') });
  // Sunday 20 December rolls back to Friday 18 December. Without a year or a
  // duration, the stated timing does not establish a finish date on either side.
  const text = await callPlan({
    deal_name: 'Invoice pilot',
    target_close_date: '2026-12-20',
    blockers: 'Security review starts after 17 December.',
  });
  assert.match(text, /Requested close: 2026-12-20\./);
  assert.match(text, /Proposed working close: 2026-12-18\./);
  assert.match(text, /Security review starts after 17 December/);
  assert.match(text, /No close feasibility or review completion date is established\./);
  assert.doesNotMatch(text, /not feasible|## Mutual Action Plan Timeline/);
});
