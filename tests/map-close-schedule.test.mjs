import assert from 'node:assert/strict';
import { test } from 'node:test';
import handler from '../netlify/functions/mcp.mjs';

test('the plan uses one working close date and orders security before the pilot', async ({ mock }) => {
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T12:00:00Z') });
  const response = await handler(new Request('http://localhost/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'mutual_action_plan_generator',
        arguments: {
          deal_name: 'Juniper Components AP pilot conversion',
          target_close_date: '2026-12-19',
          current_stage: 'evaluation',
          buyer_champion: 'Accounts Payable Manager',
          known_process_steps: 'Pilot readout; security review; procurement approval',
          known_requirements: 'Check duplicate invoice flags against the pilot log.',
          blockers: 'The finance signer has not been confirmed.',
          your_solution: 'Alder Ledger invoice exception software',
          your_sector: 'vertical_saas',
        },
      },
    }),
  }));
  const { result } = await response.json();
  assert.equal(response.status, 200);
  assert.ok(result && !result.isError);
  const text = result.content[0].text;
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
