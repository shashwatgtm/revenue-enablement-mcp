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

test('security audit log retention does not give a review duration', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T12:00:00Z') });
  // Sunday 20 December moves to Friday 18. Starting Thursday 17 could fit that
  // close, but 30 days describes the age of evidence and gives no finish date.
  const text = await callPlan({
    deal_name: 'Invoice pilot',
    target_close_date: '2026-12-20',
    known_process_steps: 'Security cannot start before 2026-12-17 and requires 30 days of audit log retention.',
  });
  assert.match(text, /Requested close: 2026-12-20\./);
  assert.match(text, /Proposed working close: 2026-12-18\./);
  assert.match(text, /\| Security \| 2026-12-17 \| MISSING \| MISSING \|/);
  assert.match(text, /duration for Security is MISSING/);
  assert.match(text, /30 days of audit log retention/);
  assert.doesNotMatch(text, /2027-01-16|not feasible|## Mutual Action Plan Timeline/);
});

test('security review uses its own duration despite earlier intake and evidence periods', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T12:00:00Z') });
  // Security is shorthand for the security review, which can start Thursday 17.
  // One business day ends Friday 18. The 60 day evidence window and eight day intake are other facts.
  const text = await callPlan({
    deal_name: 'Invoice pilot',
    target_close_date: '2026-12-20',
    known_process_steps: 'Security cannot start before 2026-12-17.',
    known_requirements: 'Security review requires 60 calendar days of archived session data. Security intake takes 8 business days. The security review takes 1 business day to complete.',
  });
  assert.match(text, /\| Security \| 2026-12-17 \| 1 business days? \| 2026-12-18 \|/);
  assert.match(text, /The close remains unconfirmed/);
  assert.doesNotMatch(text, /not feasible|## Mutual Action Plan Timeline/);
});

test('a calendar day evidence window leaves legal timing missing on the close date', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T12:00:00Z') });
  // Friday 18 is already a working day. Fourteen calendar days of transaction
  // records describes the evidence set, so a start on the 18th gives no finish.
  const text = await callPlan({
    deal_name: 'Invoice pilot',
    target_close_date: '2026-12-18',
    known_process_steps: 'Legal review starts on or after 2026-12-18.',
    blockers: 'The legal review needs 14 calendar days of transaction records.',
  });
  assert.match(text, /\| Legal review \| 2026-12-18 \| MISSING \| MISSING \|/);
  assert.match(text, /duration for Legal review is MISSING/);
  assert.doesNotMatch(text, /not feasible|## Mutual Action Plan Timeline/);
});

test('a known late security start rules out the working close despite unresolved legal timing', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T12:00:00Z') });
  // Sunday 20 moves to Friday 18. Security starts no earlier than Monday 21,
  // three calendar days later. A year or a finish for legal cannot make it fit.
  const text = await callPlan({
    deal_name: 'Invoice pilot',
    target_close_date: '2026-12-20',
    known_process_steps: 'Security cannot start before 2026-12-21. Legal review starts after 22 December.',
  });
  assert.match(text, /Requested close: 2026-12-20\./);
  assert.match(text, /Proposed working close: 2026-12-18\./);
  assert.match(text, /Security cannot start before 2026-12-21, after the working close on 2026-12-18\. That close is not feasible\./);
  assert.match(text, /Timing supplied, preserved in your words:\n- "Legal review starts after 22 December/);
  assert.match(text, /Security: no earlier than 2026-12-21; duration and earliest completion are MISSING/);
  assert.doesNotMatch(text, /No close feasibility|## Mutual Action Plan Timeline/);
});

test('a known late review finish rules out the working close despite ambiguous procurement timing', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T12:00:00Z') });
  // Thursday 17 plus two working days reaches Monday 21, counting Friday and
  // Monday. That is later than Friday 18 even while procurement is undated.
  const text = await callPlan({
    deal_name: 'Invoice pilot',
    target_close_date: '2026-12-18',
    known_process_steps: 'Legal review cannot start before 2026-12-17 and takes 2 working days.',
    blockers: 'Procurement approval cannot start before next Tuesday.',
  });
  assert.match(text, /Legal review cannot finish before 2026-12-21, after the working close on 2026-12-18\. That close is not feasible\./);
  assert.match(text, /Timing supplied, preserved in your words:\n- "Procurement approval cannot start before next Tuesday/);
  assert.doesNotMatch(text, /No close feasibility|## Mutual Action Plan Timeline/);
});

test('an earliest start equal to the working close does not resolve mixed timing', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T12:00:00Z') });
  // Sunday 20 moves to Friday 18. The earliest security start equals the
  // working close, so it does not by itself rule out that day. Legal lacks a year.
  const text = await callPlan({
    deal_name: 'Invoice pilot',
    target_close_date: '2026-12-20',
    known_process_steps: 'Security can not start before 2026-12-18.',
    blockers: 'Legal review begins on December 17.',
  });
  assert.match(text, /Security: no earlier than 2026-12-18; duration and earliest completion are MISSING/);
  assert.match(text, /Timing supplied, preserved in your words:\n- "Legal review begins on December 17/);
  assert.match(text, /No close feasibility or review completion date is established\./);
  assert.doesNotMatch(text, /not feasible|## Mutual Action Plan Timeline/);
});
