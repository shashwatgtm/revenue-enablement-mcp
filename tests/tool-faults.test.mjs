import assert from 'node:assert/strict';
import { after, before, mock, test } from 'node:test';
import { answerText, assertAnswerRules, call } from './helpers/field-evals.mjs';

before(() => mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 11, 1, 12) }));
after(() => mock.timers.reset());

async function answer(name, args) {
  const result = await call(name, args);
  const text = answerText(result);
  assert.ok(!result.isError, text);
  assertAnswerRules(text);
  return text;
}

function section(text, heading) {
  const nextHeading = new RegExp(`\\n#{1,${heading.indexOf(' ')}} `);
  return text.split(`${heading}\n`)[1]?.split(nextHeading)[0].trim() ?? '';
}

const product = 'FunnelDesk, an outbound sales engagement platform';
const roi = {
  customer_name: 'Northstar Payments', your_solution: product, primary_value_driver: 'cost_reduction',
};

test('ROI keeps avoided cost outside the quoted results and leaves buyer figures missing', async () => {
  const result = 'A pilot reduced manual lead review from 5 hours to 2 hours';
  const cost = 'Avoided cost: $48,000 a year in duplicate data fees';
  const text = await answer('roi_business_case_builder', { ...roi, known_metrics: `${result}; ${cost}` });
  const results = section(text, '## Results you quoted');
  assert.ok(results.includes(result));
  assert.doesNotMatch(results, /\$48,000/);
  assert.match(text, /^\*\*Avoided cost as supplied:\*\* \$48,000 a year in duplicate data fees\.$/m);
  assert.match(text, /No ROI percentage, payback period or headline return is shown/);
});

test('ROI leaves room for avoided cost even when no customer result was supplied', async () => {
  const text = await answer('roi_business_case_builder', {
    ...roi, known_metrics: 'Avoids an illustrative $48,000 a year in duplicate data fees',
  });
  assert.doesNotMatch(text, /## Results you quoted/);
  assert.match(text, /^\*\*Avoided cost as supplied:\*\* Avoids an illustrative \$48,000 a year in duplicate data fees\.$/m);
  assert.match(text, /No ROI percentage, payback period or headline return is shown/);
});

test('ROI separates avoided cost even when the buyer supplied figures for the calculation', async () => {
  const text = await answer('roi_business_case_builder', {
    ...roi, annual_value_estimate: 20000, solution_price: 10000,
    known_metrics: 'A pilot reduced review time by 20%; $48,000 a year avoided',
  });
  const metrics = section(text, '### Customer-Provided Metrics');
  assert.match(metrics.split('\n\n')[0], /reduced review time by 20%/);
  assert.doesNotMatch(metrics.split('\n\n')[0], /\$48,000/);
  assert.match(text, /^\*\*Avoided cost as supplied:\*\* \$48,000 a year avoided\.$/m);
  assert.match(text, /\| \*\*ROI\*\* \| 100% \|/);
});

const kit = {
  asset_type: 'roi_one_pager', champion_role: 'Head of Revenue Operations', target_stakeholder: 'CFO',
  your_solution: product, budget_context: '$30,000 per year',
};

test('champion kit reads a stated return in the value points', async () => {
  const text = await answer('champion_enablement_kit', {
    ...kit, key_value_points: 'Finance expects a return of 1.6 times in the first year.',
  });
  const reported = section(text, '## Return');
  assert.match(reported, /Finance expects a return of 1\.6 times in the first year/);
  assert.doesNotMatch(reported, /No return figure is stated/);
});

test('champion kit reads a budget note that gives the return', async () => {
  const text = await answer('champion_enablement_kit', {
    ...kit, key_value_points: 'Shorter lead review',
    budget_context: 'Annual subscription $30,000. Finance projects 18% ROI in year one.',
  });
  assert.match(section(text, '## Return'), /Finance projects 18% ROI in year one/);
});

test('champion kit reports a missing return even when there is a price', async () => {
  const text = await answer('champion_enablement_kit', {
    ...kit, key_value_points: 'Faster handoffs. ROI is still being measured.',
  });
  assert.match(section(text, '## Return'), /No return figure is stated/);
});

test('negotiation uses the rival quote in the buyer leverage instead of treating it as missing', async () => {
  const quote = 'The buyer has a rival quote from Voxline at 3 cents per transaction, with platform fees included';
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'discount_request', your_solution: 'Switchboard, a customer communications platform',
    deal_value: 108000, buyer_leverage: `Procurement wants the same scope. ${quote}.`,
  });
  const response = section(text, '## Tactical Responses');
  assert.ok(response.includes(`On the quote you shared ('${quote}')`));
  assert.doesNotMatch(text, /the unverified alternative quote|competitor is \d+% cheaper/);
});

test('negotiation compares the scope and term of a direct absolute quote', async () => {
  const quote = 'Voxline quoted USD 24000 per year for the same workflow and support';
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product, deal_value: 30000, competitor_price: `${quote}.`,
  });
  const questions = section(text, '### Questions to Ask:');
  assert.ok(questions.includes(`On the quote you shared ('${quote}')`));
  assert.match(questions, /contract term/);
  assert.doesNotMatch(text, /Competitor has lower price|a gap of \d+%/);
});

test('negotiation leaves the rival quote missing when only the buyer budget is given', async () => {
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: 'The buyer has no rival quote. The budget is $24,000 a year.',
  });
  assert.match(text, /No competitor price was given/);
  assert.doesNotMatch(text, /On the quote you shared|a gap of \d+%/);
});

test('negotiation does not treat catalogue or sample prices as quotes for this deal', async () => {
  for (const buyer_leverage of [
    'The rival quoted $30,000 in a sample price sheet. The buyer has no actual quote for this deal.',
    'The rival quoted EUR 8,100 in its catalogue.',
    'The rival quoted GBP 7,300. That amount came from an example proposal.',
    'The rival quoted INR 410,000. This figure is illustrative, pending a formal quote.',
    'The rival quoted SGD 12,900. The buyer has no actual quote for this deal.',
  ]) {
    const text = await answer('pricing_negotiation_guide', {
      scenario: 'competitor_pricing', your_solution: product, buyer_leverage,
    });
    assert.match(text, /No competitor price was given/);
    assert.doesNotMatch(text, /On the quote you shared|\*\*Competitor Price:\*\*/);
  }
});

test('negotiation keeps a separate quote for this deal when the catalogue is also mentioned', async () => {
  const quote = 'The rival quoted EUR 9,800 for the current rollout';
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: `The catalogue has a public rate card. ${quote}.`,
  });
  assert.ok(text.includes(`On the quote you shared ('${quote}')`));
});

test('negotiation leaves an expired rival quote from the prior year missing', async () => {
  // The $30,000 amount belongs to last year and the second sentence confirms expiry.
  // There is no current amount to compare, so the seller gets generic discovery.
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: 'The rival quoted $30,000 last year. That quote expired.',
  });
  assert.match(text, /MISSING: competitor price/);
  assert.match(section(text, '### Questions to Ask:'), /What's included in that price/);
  assert.doesNotMatch(text, /On the quote you shared|\*\*Competitor Price:\*\*|a gap of \d+%/);
});

test('negotiation leaves a withdrawn rival quote missing even without a date', async () => {
  // The supplier withdrew its only 4.5 cent rate. No alternative price remains
  // to compare against the seller's stated 6 cent rate.
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: 'The rival quoted 4.5 cents per transaction. They withdrew the offer.',
    your_leverage: 'Our approved rate is 6 cents per transaction.',
  });
  assert.match(text, /MISSING: competitor price/);
  assert.doesNotMatch(text, /On the quote you shared|Price gap from your own numbers/);
});

test('negotiation binds a team’s withdrawal to the priced quote it refers to', async () => {
  // The commercial team withdrew the only EUR 16,200 quote. The wording
  // names the actor and refers to the quote with "it", so no price remains.
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: 'The rival quoted EUR 16,200 for the migration. Their commercial team withdrew it.',
  });
  assert.match(text, /MISSING: competitor price/);
  assert.doesNotMatch(text, /On the quote you shared|\*\*Competitor Price:\*\*/);
});

test('negotiation asks for a current quote when procurement says the renewal quote is invalid', async () => {
  // USD 41,800 is the only amount, and procurement says it no longer applies.
  // There is no current price to compare against the seller's quote.
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product, competitor_price: '',
    buyer_leverage: 'The rival quoted USD 41,800 for this renewal. Procurement says the quote is no longer valid.',
  });
  assert.match(text, /MISSING: competitor price/);
  assert.match(text, /Ask the buyer for the current written rival quote/);
  assert.doesNotMatch(text, /On the quote you shared|\*\*Competitor Price:\*\*|a gap of \d+%/);
});

test('negotiation checks the validity of a quote even when a reporter introduces the status', async () => {
  // The buyer says the only EUR 9,700 rate has been declared invalid. The
  // quote referred to as "it" provides no usable price for the migration.
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: 'The rival quoted EUR 9,700 for the migration. The buyer confirms it was declared invalid.',
  });
  assert.match(text, /MISSING: competitor price/);
  assert.doesNotMatch(text, /On the quote you shared|\*\*Competitor Price:\*\*/);
});

test('negotiation keeps a quote when an actor denies the price is invalid', async () => {
  // The GBP 7,900 quote applies to this renewal. Procurement says it has
  // never been invalid, so the only supplied amount still supports discovery.
  const quote = 'The rival quoted GBP 7,900 for this renewal';
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: `${quote}. Procurement says the quote has never been invalid.`,
  });
  assert.ok(section(text, '### Questions to Ask:').includes(`On the quote you shared ('${quote}')`));
  assert.doesNotMatch(text, /MISSING: competitor price/);
});

test('negotiation asks for a current quote when the rival cancels the quoted price', async () => {
  // The account executive cancelled the only GBP 27,600 quote for this
  // rollout. With no replacement, the seller needs a current quote.
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product, competitor_price: '',
    buyer_leverage: 'The rival quoted GBP 27,600 for the same rollout. Their account executive cancelled the quote.',
  });
  assert.match(text, /MISSING: competitor price/);
  assert.match(text, /Ask the buyer for the current written rival quote/);
  assert.doesNotMatch(text, /On the quote you shared|\*\*Competitor Price:\*\*|a gap of \d+%/);
});

test('negotiation treats a voided quote as cancelled', async () => {
  // The only directly supplied price is CAD 19,000. It was voided, so the
  // dedicated competitor price field cannot provide a current comparison.
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    competitor_price: 'CAD 19,000 for the annual subscription. The original written quote was voided.',
  });
  assert.match(text, /MISSING: competitor price/);
  assert.doesNotMatch(text, /On the quote you shared|CAD 19,000/);
});

test('negotiation uses the separate replacement after a rival cancels the earlier quote', async () => {
  // The cancellation applies to AUD 31,000. The separate current quote of
  // AUD 33,500 is the only usable figure, and no seller price basis was given.
  const replacement = 'The rival quoted AUD 33,500 for this rollout';
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: `The rival quoted AUD 31,000. Their representative canceled the quote. ${replacement}.`,
  });
  const questions = section(text, '### Questions to Ask:');
  assert.ok(questions.includes(`On the quote you shared ('${replacement}')`));
  assert.doesNotMatch(questions, /31,000/);
  assert.doesNotMatch(text, /MISSING: competitor price|a gap of \d+%/);
});

test('negotiation keeps the current quote when only its review meeting is cancelled', async () => {
  // The cancelled item is the meeting to review the INR 94,000 quote.
  // No one cancelled the quote itself, so its price still supports discovery.
  const quote = 'The rival quoted INR 94,000 for this project';
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: `${quote}. Procurement cancelled the quote review meeting.`,
  });
  assert.ok(section(text, '### Questions to Ask:').includes(`On the quote you shared ('${quote}')`));
  assert.doesNotMatch(text, /MISSING: competitor price/);
});

test('negotiation applies an explicit original quote cancellation to the earlier amount', async () => {
  // The original USD 10,000 quote is cancelled even though the newer USD
  // 15,000 price was mentioned just before the cancellation. Only USD 15,000 applies.
  const replacement = 'The rival quoted USD 15,000 for this renewal';
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: `The rival quoted USD 10,000. ${replacement}. The original written quote was cancelled.`,
  });
  const questions = section(text, '### Questions to Ask:');
  assert.ok(questions.includes(`On the quote you shared ('${replacement}')`));
  assert.doesNotMatch(questions, /10,000/);
  assert.doesNotMatch(text, /MISSING: competitor price|a gap of \d+%/);
});

test('negotiation preserves the priced quote when cancellation is denied in the same sentence', async () => {
  // Procurement has not cancelled the only EUR 6,300 quote. Its amount is
  // still usable, even though the cancellation denial follows it inline.
  const buyer_leverage = 'The rival quoted EUR 6,300 for the renewal, although procurement hasn’t cancelled the quote';
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product, buyer_leverage,
  });
  assert.match(section(text, '### Questions to Ask:'), /On the quote you shared.*EUR 6,300/);
  assert.doesNotMatch(text, /MISSING: competitor price/);
});

test('negotiation leaves the rival price missing when the buyer calls the quote off', async () => {
  // Calling off the single USD 24,600 quote removes that amount from the
  // current deal. No other price can be carried into discovery.
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: 'The rival quoted USD 24,600 for this renewal. The buyer called the quote off.',
  });
  assert.match(text, /MISSING: competitor price/);
  assert.doesNotMatch(text, /On the quote you shared|\*\*Competitor Price:\*\*/);
});

test('negotiation keeps a quote when the team denies withdrawing it', async () => {
  // The approval team explicitly says the GBP 16,200 quote has not been
  // withdrawn. The negated withdrawal removes no amount from consideration.
  const quote = 'The rival quoted GBP 16,200 for the new term';
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: `${quote}. Their approvals lead has not withdrawn the quote.`,
  });
  assert.ok(section(text, '### Questions to Ask:').includes(`On the quote you shared ('${quote}')`));
  assert.doesNotMatch(text, /MISSING: competitor price/);
});

test('negotiation leaves a dated rival quote missing when currency and price are otherwise clear', async () => {
  // Last quarter's EUR 21,000 amount has no current confirmation or replacement.
  // The quoted annual basis does not make the amount current.
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: 'The rival quoted EUR 21,000 annually last quarter.',
  });
  assert.match(text, /MISSING: competitor price/);
  assert.doesNotMatch(text, /On the quote you shared|\*\*Competitor Price:\*\*/);
});

test('negotiation treats an absolute issue date in the prior calendar year as historical', async () => {
  // Both date forms describe the same offer from 2025. At the frozen 2026
  // clock, there is no confirmation that this GBP 11,200 price still applies.
  for (const issueDate of ['2025-03-04', '4 March 2025']) {
    const text = await answer('pricing_negotiation_guide', {
      scenario: 'competitor_pricing', your_solution: product,
      buyer_leverage: `The rival quoted GBP 11,200 on ${issueDate}.`,
    });
    assert.match(text, /MISSING: competitor price/);
    assert.doesNotMatch(text, /On the quote you shared|\*\*Competitor Price:\*\*/);
  }
});

test('negotiation uses a replacement quote when the earlier quote was withdrawn', async () => {
  // The withdrawal applies to EUR 21,000. EUR 23,400 is the only remaining
  // usable amount, and the seller supplied no matching price to compare to it.
  const current = 'The rival quoted EUR 23,400 for the current rollout';
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: `The rival quoted EUR 21,000. That quote was withdrawn. ${current}.`,
  });
  assert.ok(section(text, '### Questions to Ask:').includes(`On the quote you shared ('${current}')`));
  assert.doesNotMatch(section(text, '### Questions to Ask:'), /21,000/);
  assert.doesNotMatch(text, /MISSING: competitor price|a gap of \d+%/);
});

test('negotiation keeps an explicitly confirmed quote current despite its issue date', async () => {
  // A current confirmation keeps the EUR 8,500 amount in force. Its issue
  // date alone supplies no competing amount and does not establish expiry.
  const quote = 'The rival quoted EUR 8,500 last month';
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: `${quote}. That quote is still valid.`,
  });
  assert.ok(section(text, '### Questions to Ask:').includes(`On the quote you shared ('${quote}')`));
  assert.doesNotMatch(text, /MISSING: competitor price/);
});

test('negotiation treats a stated validity end date as inclusive', async () => {
  for (const [validThrough, current] of [['2026-11-30', false], ['2026-12-01', true]]) {
    // On 1 December, the 30 November quote is expired. A quote valid through
    // 1 December can still support scope discovery on that day.
    const quote = `The rival quoted GBP 12,700, valid through ${validThrough}`;
    const text = await answer('pricing_negotiation_guide', {
      scenario: 'competitor_pricing', your_solution: product, buyer_leverage: `${quote}.`,
    });
    assert.equal(text.includes(`On the quote you shared ('${quote}')`), current);
    assert.equal(text.includes('MISSING: competitor price'), !current);
  }
});

test('negotiation leaves an explicitly supplied rescinded price missing', async () => {
  // A 20 percent comparison would put a rival at 80 percent of our price,
  // but the vendor rescinded it. It supplies neither a gap nor a current quote.
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    competitor_price: 'The rival quote was 20% lower. The vendor rescinded the quote.',
  });
  assert.match(text, /MISSING: competitor price/);
  assert.doesNotMatch(text, /Competitor has lower price|20%|On the quote you shared/);
});

test('negotiation does not assign our renewal budget to a rival quote', async () => {
  const text = await answer('pricing_negotiation_guide', {
    scenario: 'competitor_pricing', your_solution: product,
    buyer_leverage: 'The buyer received the rival quote during a meeting about our $48,000 renewal budget.',
  });
  assert.match(text, /No competitor price was given/);
  assert.doesNotMatch(text, /On the quote you shared/);
});

test('negotiation asks which quote to compare when buyer leverage describes two rival quotes', async () => {
  for (const buyer_leverage of [
    'The buyer received one rival quote at $30,000 and another rival quote at $42,000.',
    'The rival quoted $30,000; another vendor quoted $42,000.',
  ]) {
    const text = await answer('pricing_negotiation_guide', {
      scenario: 'competitor_pricing', your_solution: product, buyer_leverage,
    });
    assert.match(text, /No competitor price was given/);
    assert.doesNotMatch(text, /On the quote you shared/);
  }
});

const deal = { deal_name: 'Annual subscription', deal_stage: 'discovery' };

test('deal strategy coach reports supplied and inferred deal currencies', async () => {
  const amount = 125000;
  const explicit = await answer('deal_strategy_coach', { ...deal, deal_value: amount, currency: 'INR' });
  assert.ok(explicit.includes(`| **Deal Value** | ₹${amount / 100000} lakh |`));
  assert.ok(explicit.includes(`worth ₹${amount / 100000} lakh`));

  const inferred = await answer('deal_strategy_coach', { ...deal, deal_name: `${deal.deal_name} in EUR`, deal_value: amount });
  assert.ok(inferred.includes(`| **Deal Value** | €${amount.toLocaleString('en-US')} |`));
});

test('deal strategy coach keeps missing and conflicting currencies explicit', async () => {
  const amount = 15750;
  const unspecified = await answer('deal_strategy_coach', { ...deal, deal_value: amount });
  assert.ok(unspecified.includes(`| **Deal Value** | ${amount.toLocaleString('en-US')} (currency not supplied) |`));

  const conflict = await answer('deal_strategy_coach', {
    ...deal, deal_name: `${deal.deal_name} in GBP`, deal_value: amount, currency: 'USD',
  });
  assert.match(conflict, /currency to confirm: you chose USD, but the text mentions GBP/);
  assert.doesNotMatch(conflict, /[$£]\s*\d/);

  const missing = await answer('deal_strategy_coach', { ...deal, currency: 'USD' });
  assert.ok(missing.includes('| **Deal Value** | MISSING |'));
  assert.doesNotMatch(missing, /worth \$0/);

  const zero = await answer('deal_strategy_coach', { ...deal, deal_value: 0, currency: 'USD' });
  assert.ok(zero.includes('| **Deal Value** | $0 |'));
});

const map = {
  deal_name: 'Northstar India rollout', your_solution: product,
  current_stage: 'evaluation', target_close_date: '2026-12-18',
};
const regionQuestion = /Region context: Which region applies/;

test('mutual action plan reads India when it appears only in the deal name', async () => {
  const text = await answer('mutual_action_plan_generator', map);
  assert.doesNotMatch(text, regionQuestion);
  assert.match(text, /^### India$/m);
});

test('mutual action plan gives geographic requirements priority over the deal name', async () => {
  const text = await answer('mutual_action_plan_generator', {
    ...map, known_requirements: 'The UK team must approve the rollout.',
  });
  assert.doesNotMatch(text, regionQuestion);
  assert.match(text, /^### UK(?:\s|$)/m);
  assert.doesNotMatch(text, /^### India$/m);
});

test('mutual action plan still asks when the title has no affirmative region', async () => {
  for (const deal_name of ['Northstar rollout', 'Northstar rollout outside India']) {
    const text = await answer('mutual_action_plan_generator', { ...map, deal_name });
    assert.match(text, regionQuestion);
  }
});
