import { test } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../netlify/functions/mcp.mjs';

const call = async (name, args) => {
  const response = await handler(new Request('http://localhost/mcp', {
    method:'POST', headers:{'content-type':'application/json',accept:'application/json, text/event-stream'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}}),
  }));
  const { result } = await response.json();
  return { result, text: result.content.map(item => item.text).join('\n') };
};

const base = {deal_name:'Invoice approval pilot',target_close_date:'2027-03-12',current_stage:'evaluation',
  your_solution:'Invoice approval software'};

test('an unconditional earliest start and minimum duration establish a late bound', async () => {
  // Monday March 8 plus five business days is Monday March 15, after Friday March 12.
  const { text } = await call('mutual_action_plan_generator',{...base,
    known_process_steps:'Security review cannot start before 2027-03-08 and takes at least 5 business days.'});
  assert.match(text,/2027-03-15/);
  assert.match(text,/not feasible/);
});

test('a conditional start cannot set a finish and retention is not a review duration', async () => {
  // If March 8 were certain, five business days would give March 15. Without the start, neither is established.
  const { text } = await call('mutual_action_plan_generator',{...base,
    known_process_steps:'Security review starts no earlier than 2027-03-08 provided data is available. Security review takes 5 business days.',
    known_requirements:'Keep evidence for 30 days.'});
  assert.match(text,/not established/);
  assert.match(text,/provided data is available/);
  assert.doesNotMatch(text,/2027-03-15|not feasible|30 calendar days/);
});
