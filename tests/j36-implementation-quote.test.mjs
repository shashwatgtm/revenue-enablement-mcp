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

const base = {your_solution:'Fund an ABM campaign',primary_value_driver:'cost_reduction',
  annual_value_estimate:72000,solution_price:30000};
const roi = async known_metrics => (await call('roi_business_case_builder',{...base,known_metrics})).text;

test('a current quote specifies one implementation fee', async () => {
  // $30,000 subscription + $6,000 implementation = $36,000. The recurring price stays $30,000.
  const text = await roi('The current signed quote #B lists an implementation fee of USD 6,000. The prior quote #A was shelved.');
  assert.match(text,/\| \*\*Total Investment\*\* \| \$36,000 \| \$30,000/);
});

test('a quote with further conditions leaves implementation and the calculated case missing', async () => {
  // The $36,000 first year investment requires the $6,000 fee. The recurring yearly price stays $30,000.
  const text = await roi('The signed quote lists an implementation fee of USD 6,000. It takes effect after finance releases the funds.');
  assert.match(text,/MISSING:.*implementation/i);
  assert.match(text,/\| \*\*Total Investment\*\* \| MISSING \| \$30,000/);
});
