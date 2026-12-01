import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, mock, test } from 'node:test';
import { parseHTML } from 'linkedom';
import web from '../netlify/functions/api.mjs';
import mcp from '../netlify/functions/mcp.mjs';

const base = {
  deal_name: 'Northstar billing software',
  deal_stage: 'proposal',
  days_in_stage: 12,
  champion_status: 'confirmed_champion',
  economic_buyer_engagement: 'engaged',
  incumbent_status: 'none',
  blocker_status: 'none',
  project_status: 'active',
  your_solution: 'Billing software for finance teams',
};
const heavy = 'Buyer requires unlimited liability, SOC 2 Type II, an on site audit and 600 security questions';
const cases = {
  'C4 T1': { deal_name: 'Northstar $12,000 a year deal', blockers: heavy, blocker_status: 'present', deal_stage: 'negotiation' },
  'C4 T2': { deal_name: 'UK telecom software sale', deal_value: 275000, currency: 'GBP', close_date: '30 Sep 2026' },
  'C4 T3': { economic_buyer: 'CFO signed off', economic_buyer_engagement: 'not_engaged' },
  'C4 T4': { deal_name: 'Northstar ₹4.5 crore software renewal', deal_stage: 'negotiation', next_steps: 'CFO asks 20% off for a 3 year term. Incumbent contract ending in March.', competitors: 'rival 30% lower', incumbent_status: 'present', close_date: '20 Dec 2026' },
  'C4 T5': { deal_name: 'Fintech payments software', deal_stage: 'demo', days_in_stage: 120 },
  'C4 T6': { next_steps: 'Review the test plan with the finance team' },
  'C4 T7': { next_steps: 'Pilot at 60,000 of a 300,000 contract' },
  'C4 T8': { blockers: 'procurement keep pushing for 10% off', blocker_status: 'present', deal_value: 60000, currency: 'GBP', deal_stage: 'closing' },
  'C4 T9': { project_status: 'cancelled' },
  'S6 T2': { economic_buyer_engagement: 'not_engaged' },
  'S6 T3': { days_in_stage: 200 },
  'S6 T4': { days_in_stage: 300 },
  'S6 T5': { blockers: 'Security approval is blocked', blocker_status: 'present' },
  'S6 T7': { deal_name: 'INR 4.5 crore software opportunity', deal_value: 45000000, currency: 'USD' },
  'S6 T8': { next_steps: 'Confirm the AED 900,000 deal', deal_value: 900000, currency: 'USD' },
  'S6 T9': { next_steps: 'Confirm the Rs 1.2 crore deal', deal_value: 12000000, currency: 'EUR' },
};

before(() => mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-11-21T12:00:00Z') }));
after(() => mock.timers.reset());

const json = { 'content-type': 'application/json' };
async function run(changes = {}) {
  const response = await mcp(new Request('https://local.invalid/mcp', {
    method: 'POST', headers: { ...json, accept: 'application/json, text/event-stream' },
    body: JSON.stringify({jsonrpc:'2.0', id:1, method:'tools/call', params:{name:'deal_strategy_coach', arguments:{...base, ...changes}}}),
  }));
  const {result} = await response.json();
  assert.equal(result.isError ?? false, false, result.content[0].text);
  return result.content[0].text;
}
const decision = text => text.match(/^## (.+)\n\n\*\*Rule that fired:\*\* (.+)$/m)?.slice(1);
const score = text => Number(/Health score: (\d+)\/100/i.exec(text)?.[1]);
const check = (text, wanted) => {
  assert.equal(decision(text)?.[0], wanted, text.slice(0, 600));
  assert.ok(decision(text)[1]);
};

test('C4 T1: walk away from the small deal with heavy terms at every stage', async () => {
  for (const deal_stage of ['prospecting', 'discovery', 'demo', 'proposal', 'negotiation', 'closing', 'stuck']) {
    const answer = await run({...cases['C4 T1'], deal_stage});
    check(answer, 'Walk away');
    assert.match(answer, /3 heavy terms.*600 security questions \(at least 300\).*\$12,000.*\$25,000 a year/);
    assert.match(answer, /Re-qualify or kill[\s\S]+Kill Criteria[\s\S]+2 weeks/);
    assert.doesNotMatch(answer, /Close deal while protecting value|Closing Checklist/);
  }
});

test('C4 T2 and S6 T6: past close date precedes other rules and the score cannot read Healthy', async () => {
  const answer = await run(cases['C4 T2']);
  check(answer, 'Re-date');
  assert.match(answer, /30 September 2026 is before today.*Re-date it/);
  assert.match(answer, /£275,000/);
  assert.doesNotMatch(answer, /\(Healthy\)/);
  check(await run({...cases['C4 T1'], close_date:'2026-09-30'}), 'Re-date');
  check(await run({close_date:'2026-11-21'}), 'Push');
});

test('C4 T3 and S6 T1 and T2: economic buyer mismatch, confirmed field and minimum penalty', async () => {
  const clean = score(await run());
  const conflict = await run(cases['C4 T3']);
  check(conflict, 'Fix first');
  assert.match(conflict, /These two facts disagree.*economic buyer engagement.*not engaged.*CFO signed off/);
  assert.ok(score(conflict) <= 80);
  const absent = await run(cases['S6 T2']);
  assert.ok(clean - score(absent) >= 15);
  assert.ok(score(conflict) <= score(absent));
});

test('C4 T4: discount in rupees, buyer deadline and an already offered term', async () => {
  const answer = await run(cases['C4 T4']);
  assert.match(answer, /20% discount is ₹90 lakh a year/);
  assert.match(answer, /Use March as the working deadline/);
  assert.match(answer, /already offered contract length/);
  assert.doesNotMatch(answer, /trade contract length|What to Trade/i);
  assert.match(answer, /Set your discount floor before you answer/);
  const floor = await run({...cases['C4 T4'], next_steps:cases['C4 T4'].next_steps + ' Discount floor 15%. Buyer also offers payment up front.'});
  assert.match(floor, /requested 20% exceeds the 15% discount limit/);
  assert.doesNotMatch(floor, /new commitment such as[^\n]*earlier payment/);
  assert.match(answer, /### Renewal path/);
});

test('C4 T5 and S6 T3 to T5: stale and blocked deals get the recovery policy or a named flag', async () => {
  const answer = await run(cases['C4 T5']);
  check(answer, 'Fix first');
  assert.match(answer, /120 days in stage/);
  assert.match(answer, /Re-qualify or kill[\s\S]*Kill Criteria[\s\S]*2 weeks/);
  for (const key of ['S6 T3', 'S6 T4', 'S6 T5']) {
    const answer = await run(cases[key]);
    check(answer, 'Fix first');
    assert.doesNotMatch(answer, /\(Healthy\)/);
  }
});

test('C4 T6: confirmed champion keeps the actual next step', async () => {
  const answer = await run(cases['C4 T6']);
  check(answer, 'Push');
  assert.match(answer, /This Week[\s\S]+Review the test plan with the finance team/);
  assert.doesNotMatch(answer, /Confirm or find champion|Find Your Champion/i);
});

test('C4 T7 and T8: pilot share and price response come from the deal evidence', async () => {
  assert.match(await run(cases['C4 T7']), /### Pilot[\s\S]*20% of the contract \(60,000 of 300,000\)/);
  const price = await run(cases['C4 T8']);
  assert.match(price, /10% discount is £6,000 a year/);
  assert.match(price, /This Week[\s\S]+10% price request/);
  assert.doesNotMatch(price, /Closing Checklist|kickoff scheduled/i);
});

test('C4 T9 and T10: cancelled project is held at zero and a repeated result is byte identical', async () => {
  const cancelled = await run(cases['C4 T9']);
  assert.equal(score(cancelled), 0);
  assert.match(cancelled, /Hold: project cancelled/);
  assert.doesNotMatch(cancelled, /Stage Strategy|This Week|Closing Checklist/);
  const repeated = await Promise.all([run(), run(), run()]);
  for (const answer of repeated) check(answer, 'Push');
  assert.equal(repeated[0], repeated[1]);
  assert.equal(repeated[1], repeated[2]);
});

for (const [key, wrongAmount] of [['S6 T7', '$45,000,000'], ['S6 T8', '$900,000'], ['S6 T9', '€12,000,000']]) {
  test(`${key}: conflicting deal currency is a named risk and no symbol is printed with the total`, async () => {
    const answer = await run(cases[key]);
    check(answer, 'Fix first');
    assert.match(answer, /Which currency is right\?/);
    assert.ok(!answer.includes(wrongAmount));
    assert.doesNotMatch(answer, /\*\*Deal Value\*\* \| (?:AED |[$€£₹])/);
  });
}

test('Deal currency thresholds are strict, with no conversion for unconfigured currencies', async () => {
  const terms = 'Buyer needs unlimited liability, an on site audit, 300 security questions';
  for (const [currency, limit] of Object.entries({USD:25000, GBP:25000, EUR:25000, INR:2000000, AED:90000, SGD:35000})) {
    check(await run({deal_value:limit-1, currency, blockers:terms, blocker_status:'present'}), 'Walk away');
    check(await run({deal_value:limit, currency, blockers:terms, blocker_status:'present'}), 'Fix first');
  }
  const unknown = await run({deal_name:'Northstar KES 6,000 software deal', blockers:terms, blocker_status:'present'});
  check(unknown, 'Fix first');
  assert.match(unknown, /[Ww]alk away threshold not set for this currency/);
  const two = await run({deal_name:'Northstar $12k deal', blockers:terms.replace('300', '299'), blocker_status:'present'});
  check(two, 'Fix first');
});

test('Deal amount and region phrases resolve from text and purchase advice stays relevant', async () => {
  for (const [input, value, region] of [
    ['Dubai AED 2.4 million software deal','AED 2,400,000','Middle East'],
    ['Pune fleet software INR 4.5 crore','₹4.5 crore','India'],
    ['Mumbai software purchase 35 lakh rupees','₹35 lakh','India'],
    ['Germany £1.2m software deal','£1,200,000','Western Europe'],
    ['Netherlands $750k software deal','$750,000','Western Europe'],
    ['USA Rs 80 lakh software rollout','₹80 lakh','North America'],
    ['Kenya 150k pounds software','£150,000','Kenya'],
    ['Nigeria S$42k software expansion','S$42,000','Nigeria'],
    ['Saudi EUR 72k software purchase','€72,000','Middle East'],
  ]) {
    const answer = await run({deal_name:input});
    assert.ok(answer.includes(`**Deal Value** | ${value} |`), input);
    assert.match(answer, new RegExp(`^### ${region}`, 'm'), input);
    assert.doesNotMatch(answer, /e[ -]?way bill|movement of goods/i);
  }
});

test('Web exposes all four status fields and produces the same decision and score as MCP', async () => {
  const page = readFileSync(new URL('../public/tools/deal-strategy-coach/index.html', import.meta.url), 'utf8');
  const hub = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const {document} = parseHTML(page);
  const form = document.querySelector('form[data-tool="deal_strategy_coach"]');
  assert.ok(form);
  for (const [field, expected] of Object.entries({
    economic_buyer_engagement: ['', 'engaged', 'not_engaged', 'unknown'],
    blocker_status: ['', 'present', 'none', 'unknown'],
    incumbent_status: ['', 'present', 'none', 'unknown'],
    project_status: ['', 'active', 'cancelled', 'unknown'],
  })) assert.deepEqual([...form.querySelector(`select[name="${field}"]`).options].map(option => option.value), expected);
  assert.match(hub, /href="\/tools\/revenue-enablement\/deal-strategy-coach\/#run">A deal has stalled\. Decide what to do this week/);
  const args = {...base, ...cases['C4 T3'], currency:'GBP', deal_value:275000};
  const response = await web(new Request('https://local.invalid/api/tools/deal_strategy_coach', {
    method:'POST', headers:json, body:JSON.stringify({input: args}),
  }), { params: { tool: 'deal_strategy_coach' } });
  assert.equal(response.status, 200);
  const answer = (await response.json()).text;
  const rpc = await run(args);
  assert.deepEqual(decision(answer), decision(rpc));
  assert.equal(score(answer), score(rpc));
  assert.match(answer, /£275,000/);
});
