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

const base = {scenario:'competitor_pricing',your_solution:'Invoice approval software',deal_value:25000};
const guide = async args => (await call('pricing_negotiation_guide',{...base,...args})).text;

test('accepts a dedicated figure and a separately identified current quote', async () => {
  // The dedicated figure is $19,500. The separate current quote is $21,600, so the $19,000 earlier quote adds nothing.
  assert.match(await guide({competitor_price:'USD 19,500'}),/Competitor Price:.*19,500/);
  assert.match(await guide({buyer_leverage:"The rival's current quote #B is USD 21,600. The prior quote #A has been shelved."}),
    /Competitor Price:.*21,600/);
});

test('holds an amount when the quote has another status or unclear reference', async () => {
  // $21,600 in either note is insufficient to support a price without current quote evidence.
  for (const buyer_leverage of [
    "The rival's current quote is USD 21,600. It applies only once board consent arrives.",
    "The rival's signed quote #A is USD 21,600. The rival's current quote #B is USD 19,000. The offer needs another signature.",
  ]) {
    const text = await guide({buyer_leverage});
    assert.match(text,/MISSING: competitor price/);
    assert.match(text,/current written rival quote/);
  }
});
