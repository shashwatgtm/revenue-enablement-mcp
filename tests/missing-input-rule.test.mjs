import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { after, before, mock, test } from 'node:test';
import handle from '../netlify/functions/mcp.mjs';
import { restoreReviewedRoiDescription } from './helpers/field-evals.mjs';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const cases = read('./fixtures/missing-input-cases.json');
const live = read('../docs/live-tools-list-20261201.json');
const now = Date.UTC(2026, 10, 16, 12);
let requestId = 0;

async function rpc(method, params = {}) {
  const id = ++requestId;
  const response = await handle(new Request('https://offline.invalid/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
  }));
  assert.equal(response.status, 200);
  const message = await response.json();
  assert.equal(message.id, id);
  assert.equal(message.error, undefined);
  return message.result;
}

const call = (name, args) => rpc('tools/call', { name, arguments: args });
const answer = result => result.content.filter(part => part.type === 'text').map(part => part.text).join('\n');
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const definitions = tools => tools.map(({ name, description, inputSchema, outputSchema }) => ({ name, description, inputSchema, outputSchema }));

before(() => mock.timers.enable({ apis: ['Date'], now }));
after(() => mock.timers.reset());

const baseline = read('./fixtures/missing-input-baseline.json');
test('only the approved ROI description differs from the live definitions', async () => {
  const { tools } = await rpc('tools/list');
  const expected = live.result.tools.map(tool => tool.name).sort();
  assert.deepEqual(tools.map(tool => tool.name).sort(), expected);
  assert.deepEqual(cases.map(testCase => testCase.tool).sort(), expected);
  assert.deepEqual(definitions(restoreReviewedRoiDescription(tools)), definitions(live.result.tools));
  const initialize = await rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'regression', version: '1' } });
  assert.deepEqual(initialize.serverInfo, baseline.serverInfo);
});

for (const { tool, args, field, label, blank } of cases) {
  test(tool + ' preserves the bytes of a complete call', async () => {
    // The saved deal answer used dollars. Supply that currency on the new live-compatible contract.
    const complete = tool === 'deal_strategy_coach' ? { ...args, currency: 'USD' } : args;
    const result = await call(tool, complete);
    assert.equal(result.isError, undefined, answer(result));
    assert.equal(digest(result), baseline.answers[tool], answer(result));
  });

  test(tool + ' names missing ' + field, async () => {
    const incomplete = structuredClone(args);
    const path = field.split('.');
    const holder = path.slice(0, -1).reduce((value, key) => value[key], incomplete);
    if (blank) holder[path.at(-1)] = '';
    else delete holder[path.at(-1)];
    const result = await call(tool, incomplete);
    assert.equal(result.isError, true, answer(result));
    assert.equal(result.structuredContent, undefined);
    const lines = answer(result).split('\n');
    const marker = lines.indexOf('MISSING: ' + label);
    assert.ok(marker !== -1, answer(result));
    assert.match(lines[marker + 1], /^Supply \S.*\.$/);
    assert.doesNotMatch(answer(result), /[\u2013\u2014]/u);
  });
}

test('the sweep request for three post demo emails generates and reports three emails', async () => {
  const args = read('./fixtures/missing-input-sweep-case.json');
  const text = answer(await call('email_sequence_generator', args));
  assert.match(text, /^## Emails: 3$/m);
  assert.equal((text.match(/^### Email \d+:/gm) ?? []).length, 3);
});

test('a quantified ROI case with no annual price never substitutes one', async () => {
  const input = { your_solution: 'Fund an ABM campaign', primary_value_driver: 'cost_reduction', annual_value_estimate: 72000 };
  const text = answer(await call('roi_business_case_builder', input));
  assert.match(text, /^MISSING: solution price$/m);
  assert.doesNotMatch(text, /\*\*\d+%\*\* ROI|\$7,200|\$1,080/);
});

test('the first year investment needs a quoted cost and accepts an explicit zero', async () => {
  const args = { your_solution: 'Fund an ABM campaign', primary_value_driver: 'cost_reduction', annual_value_estimate: 72000, solution_price: 36000 };
  const missing = answer(await call('roi_business_case_builder', args));
  assert.match(missing, /^MISSING: implementation cost$/m);
  assert.doesNotMatch(missing, /\$5,400/);
  const supplied = answer(await call('roi_business_case_builder', { ...args, known_metrics: 'The signed quote lists an implementation cost of USD 0.' }));
  assert.doesNotMatch(supplied, /^MISSING: implementation cost$/m);
  assert.match(supplied, /\| \*\*Implementation\*\* \| \$0 \|/);
  assert.match(supplied, /\| \*\*Total Investment\*\* \| \$36,000 \|/);
});

test('only an attributed implementation amount goes into first-year investment', async () => {
  const args = {
    your_solution: 'An ABM campaign for B2B sellers', primary_value_driver: 'cost_reduction',
    annual_value_estimate: 72000, solution_price: 36000,
  };
  const quote = 'The signed quote lists a one time implementation cost of $2,000.';
  const quoted = answer(await call('roi_business_case_builder', { ...args, known_metrics: quote }));
  assert.match(quoted, /\| \*\*Implementation\*\* \| \$2,000 \|/);
  assert.match(quoted, /\| \*\*Total Investment\*\* \| \$38,000 \|/);
  const currentQuote = 'The currently approved quote lists a one-time implementation cost of USD 2,000.';
  const totalInvestmentRow = /^\| \*\*Total Investment\*\* .*$/m;
  for (const known_metrics of [
    currentQuote + ' Cycle time improved last year.',
    'The previous quote was superseded; ' + currentQuote,
    currentQuote + ' The previous quote was superseded.',
    currentQuote + ' Our older approved quote was withdrawn.',
    currentQuote + ' Last year’s signed order form expired.',
    'The implementation cost is USD 2,000 per the current approved quote. The prior quote was cancelled.',
  ]) {
    const confirmed = answer(await call('roi_business_case_builder', { ...args, known_metrics }));
    assert.equal(confirmed.match(totalInvestmentRow)?.[0], quoted.match(totalInvestmentRow)?.[0], known_metrics);
  }
  for (const known_metrics of [
    'Implementation cost: USD 2,000\nThis is a planning placeholder. Finance has no agreed quote.',
    quote + ' This is a planning placeholder. Finance has no agreed quote.',
    quote + ' The approved quote also lists an implementation cost of USD 3,000.',
    'The signed quote lists an implementation cost of USD 2,000 per month.',
    'This is not a signed quote for an implementation cost of USD 2,000.',
    'We saw the signed quote in a meeting about a projected implementation cost of USD 2,000.',
    'Last year’s signed quote lists a one-time implementation cost of USD 2,000.',
    'The one-time implementation cost is USD 2,000 per the approved quote from last quarter.',
    quote + ' The approved quote is from last year.',
    quote + ' It is from last year.',
    currentQuote + ' It was superseded.',
    quote + ' The approved quote was cancelled.',
    quote.slice(0, -1) + ', but it was superseded.',
    currentQuote + ' The quote has been superseded.',
    currentQuote + " This is last year's order form.",
    currentQuote + ' The previous quote was superseded, but the current quote was cancelled.',
  ]) {
    const text = answer(await call('roi_business_case_builder', { ...args, known_metrics }));
    assert.match(text, /^MISSING: implementation cost$/m, known_metrics);
    assert.match(text, /\| \*\*Total Investment\*\* \| MISSING \|/, known_metrics);
    assert.doesNotMatch(text, /\$38,000|\$39,000/);
  }
});
