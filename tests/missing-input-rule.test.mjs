import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { after, before, mock, test } from 'node:test';
import handle from '../netlify/functions/mcp.mjs';
import { restoreHistoricalDealEvidence, restoreReviewedRoiDescription } from './helpers/field-evals.mjs';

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
  const dealCoach = tool === 'deal_strategy_coach';
  test(tool + (dealCoach ? ' preserves complete output with the reviewed buyer evidence update' : ' preserves the bytes of a complete call'), async () => {
    // The saved deal answer used dollars. Supply that currency on the new live-compatible contract.
    const complete = dealCoach ? { ...args, currency: 'USD' } : args;
    const result = await call(tool, complete);
    assert.equal(result.isError, undefined, answer(result));
    assert.equal(digest(dealCoach ? restoreHistoricalDealEvidence(result) : result), baseline.answers[tool], answer(result));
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

const withdrawalCases = [
  {
    name: 'legal withdraws the priced quote by reference',
    knownMetrics: 'The current signed quote lists a one-time implementation cost of USD 2,000. Legal withdrew it yesterday.',
    yearOneImplementation: 'MISSING',
    yearOneInvestment: 'MISSING',
    // Withdrawing the quote removes the evidence for $2,000. The $36,000 fee alone cannot give a first-year total.
  },
  {
    name: 'procurement rescinds the order form after an intervening note',
    knownMetrics: 'The approved order form lists an implementation fee of USD 875.50. The calendar is open. Procurement has rescinded the order form.',
    yearOneImplementation: 'MISSING',
    yearOneInvestment: 'MISSING',
    // The intervening calendar update supplies no replacement for the rescinded $875.50 fee, so the total is unknown.
  },
  {
    name: 'withdrawing a priced quote also invalidates an explicit zero',
    knownMetrics: 'The implementation cost is USD 0 per the signed quote; finance pulled that quote this morning.',
    yearOneImplementation: 'MISSING',
    yearOneInvestment: 'MISSING',
    // The $0 depended on the pulled quote. Adding $0 to $36,000 would require current evidence of a zero fee.
  },
  {
    name: 'a later passive revocation invalidates the named fee',
    knownMetrics: 'The signed quote lists an implementation fee of USD 1,400. Finance confirmed the launch calendar. The implementation fee was subsequently revoked.',
    yearOneImplementation: 'MISSING',
    yearOneInvestment: 'MISSING',
    // The calendar confirmation gives no fee. Once the $1,400 fee is revoked, $36,000 remains the recurring price only.
  },
  {
    name: 'withdrawing a separately identified older quote preserves the current amount',
    knownMetrics: 'The current approved quote lists an implementation cost of USD 730.50. Legal withdrew the older approved quote yesterday.',
    yearOneImplementation: '$730.50',
    yearOneInvestment: '$36,730.50',
    // The stated current fee is still $730.50. Annual price $36,000 plus $730.50 gives $36,730.50.
  },
  {
    name: 'a reason for withdrawing the old quote leaves current evidence valid',
    knownMetrics: 'The current signed quote lists an implementation cost of USD 1,050. Legal withdrew the old quote because the scope changed.',
    yearOneImplementation: '$1,050',
    yearOneInvestment: '$37,050',
    // The scope change explains the old quote's withdrawal. The current $1,050 plus $36,000 gives $37,050.
  },
  {
    name: 'a withdrawal reason can also invalidate the current quote',
    knownMetrics: 'The current signed quote lists an implementation cost of USD 1,050. Legal withdrew the old quote because the current quote was revoked.',
    yearOneImplementation: 'MISSING',
    yearOneInvestment: 'MISSING',
    // Both quotes are inactive. The $36,000 annual price provides no one-time amount or first-year total.
  },
  {
    name: 'an explicit denial of withdrawal preserves the quoted amount',
    knownMetrics: 'The signed quote lists an implementation cost of USD 850. Legal hasn’t withdrawn it.',
    yearOneImplementation: '$850',
    yearOneInvestment: '$36,850',
    // The quote still supports $850. Annual price $36,000 plus $850 gives $36,850.
  },
  {
    name: 'confirmation of cancellation invalidates the approved order form',
    knownMetrics: 'The approved order form lists an implementation fee of USD 1,275. Procurement confirmed the cancellation of that order form.',
    yearOneImplementation: 'MISSING',
    yearOneInvestment: 'MISSING',
    // The cancelled order form cannot establish $1,275. The $36,000 recurring price alone leaves the first year unknown.
  },
  {
    name: 'a later notice of revocation invalidates the priced quote',
    knownMetrics: 'The signed quote lists a one-time implementation fee of USD 412.50. The project schedule is unchanged. Finance verified the revocation of the signed quote.',
    yearOneImplementation: 'MISSING',
    yearOneInvestment: 'MISSING',
    // The schedule adds no price evidence. Revocation removes $412.50 and leaves the first-year total unknown.
  },
  {
    name: 'the cancellation of a confirmed zero still leaves the implementation cost missing',
    knownMetrics: 'The implementation cost is USD 0 under the approved order form. Cancellation of that order form was confirmed.',
    yearOneImplementation: 'MISSING',
    yearOneInvestment: 'MISSING',
    // A cancelled form cannot confirm that implementation is free. The first year cannot be set to $36,000.
  },
  {
    name: 'a denied cancellation leaves the order form in force',
    knownMetrics: 'The approved order form lists an implementation fee of USD 125. Procurement found no cancellation of that order form.',
    yearOneImplementation: '$125',
    yearOneInvestment: '$36,125',
    // The denial leaves $125 in the approved form. Annual price $36,000 plus $125 is $36,125.
  },
  {
    name: 'a withdrawn, priced earlier quote does not mask the current signed fee',
    knownMetrics: 'The previous signed quote lists an implementation cost of USD 1,250 and was withdrawn. The current signed quote lists an implementation fee of USD 950.',
    yearOneImplementation: '$950',
    yearOneInvestment: '$36,950',
    // The old $1,250 has been withdrawn. The current $950 plus the annual $36,000 gives $36,950.
  },
  {
    name: 'one sentence can supply distinct superseded and replacement fees',
    knownMetrics: 'The older accepted quote lists an implementation cost of USD 850 and was superseded, but the replacement signed quote lists an implementation fee of USD 675.50.',
    yearOneImplementation: '$675.50',
    yearOneInvestment: '$36,675.50',
    // The old $850 is superseded. The replacement $675.50 plus the annual $36,000 gives $36,675.50.
  },
  {
    name: 'an explicitly free current quote still counts beside a withdrawn older fee',
    knownMetrics: 'Last quarter’s approved order form lists an implementation fee of USD 515 and was revoked; the current signed quote lists an implementation fee of USD 0.',
    yearOneImplementation: '$0',
    yearOneInvestment: '$36,000',
    // The former $515 is revoked. The current confirmed zero plus the annual $36,000 gives $36,000.
  },
  {
    name: 'a replacement quote must itself remain valid',
    knownMetrics: 'The old approved quote lists an implementation cost of USD 700 and was withdrawn. The current approved order form lists an implementation fee of USD 300. Finance confirmed the withdrawal of that order form.',
    yearOneImplementation: 'MISSING',
    yearOneInvestment: 'MISSING',
    // The $700 and $300 both lack current evidence. Only the $36,000 recurring price remains.
  },
  {
    name: 'a later priced historical quote does not revoke an earlier current fee',
    knownMetrics: 'The current signed quote lists an implementation fee of USD 300. The previous approved order form lists an implementation fee of USD 700 and was withdrawn.',
    yearOneImplementation: '$300',
    yearOneInvestment: '$36,300',
    // The separate older form no longer supports $700. Current $300 plus $36,000 is $36,300.
  },
  {
    name: 'a nominal cancellation can identify a separate older document',
    knownMetrics: 'The current signed quote lists an implementation fee of USD 310. Procurement confirmed the cancellation of the previous approved order form.',
    yearOneImplementation: '$310',
    yearOneInvestment: '$36,310',
    // The named older form is cancelled. Current $310 plus $36,000 is $36,310.
  },
  {
    name: 'a separately labelled example does not replace a signed fee',
    knownMetrics: 'The signed quote lists an implementation fee of USD 389. For planning only, an implementation cost of USD 2,000.',
    yearOneImplementation: '$389',
    yearOneInvestment: '$36,389',
    // The approved $389 plus $36,000 is $36,389. The separately labelled $2,000 is an example.
  },
  {
    name: 'an unexplained competing amount leaves the first year unresolved',
    knownMetrics: 'The current signed quote lists an implementation fee of USD 389. Implementation fee: USD 400.',
    yearOneImplementation: 'MISSING',
    yearOneInvestment: 'MISSING',
    // The two amounts disagree without a status for the $400 figure. Neither possible total is confirmed.
  },
  {
    name: 'confirmation of the priced form’s cancellation also invalidates it',
    knownMetrics: 'The approved order form lists an implementation fee of USD 450. Procurement confirmed that order form’s cancellation.',
    yearOneImplementation: 'MISSING',
    yearOneInvestment: 'MISSING',
    // Cancellation invalidates the $450 fee in that form. The recurring price does not establish the first-year total.
  },
  {
    name: 'the order form’s cancellation policy does not revoke its fee',
    knownMetrics: 'The approved order form lists an implementation fee of USD 450. Procurement reviewed that order form’s cancellation policy.',
    yearOneImplementation: '$450',
    yearOneInvestment: '$36,450',
    // The policy review leaves the form in effect. Annual price $36,000 plus $450 is $36,450.
  },
  {
    name: 'negation after a cancellation reference leaves the fee supported',
    knownMetrics: 'The approved order form lists an implementation fee of USD 450. That order form’s cancellation was not confirmed.',
    yearOneImplementation: '$450',
    yearOneInvestment: '$36,450',
    // The cancellation did not take effect. Annual price $36,000 plus the $450 form fee is $36,450.
  },
  {
    name: 'later withdrawal in the priced sentence overrides the earlier approval',
    knownMetrics: 'The approved order form lists an implementation fee of USD 450 and was subsequently withdrawn.',
    yearOneImplementation: 'MISSING',
    yearOneInvestment: 'MISSING',
    // The withdrawal removes the only one-time fee evidence. The $36,000 annual price alone cannot support a total.
  },
];

for (const { name, knownMetrics, yearOneImplementation, yearOneInvestment } of withdrawalCases) {
  test(name, async () => {
    const text = answer(await call('roi_business_case_builder', {
      your_solution: 'An ABM campaign for B2B sellers', primary_value_driver: 'cost_reduction',
      solution_price: 36000, annual_value_estimate: 72000, known_metrics: knownMetrics,
    }));
    const investment = label => text.split('\n').find(line => line.startsWith(`| **${label}** |`))?.split('|')[2].trim();
    assert.equal(investment('Implementation'), yearOneImplementation);
    assert.equal(investment('Total Investment'), yearOneInvestment);
    assert.equal(/^MISSING: implementation cost$/m.test(text), yearOneImplementation === 'MISSING');
    assert.match(text, /\| \*\*ROI\*\* \| 100% \|/); // ($72,000 minus $36,000) divided by $36,000.
  });
}
