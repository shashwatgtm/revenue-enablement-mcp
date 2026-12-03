import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/index.ts';
import { caseInput, intake } from '../src/roi-workbench-input.ts';
import { buildWorkbench } from '../src/roi-workbench.ts';

const india = {
  ask:'Rs 90 lakh on ABM for 40 accounts in India, a new customer pays about Rs 30 lakh a year, finance wants 12 months, deals take 5 months.',
  record:'The last list of 30 gave 9 meetings and 1 customer.',
};
const monthlyAgency = {
  ask:'Demand generation agency for our B2B software business. Gross margin 60%. Finance wants 12 months.',
  record:'Last quarter, 10 SQLs gave 1 customer in CRM.',
  proposal:'Fee USD 120,000. 5 new customers, USD 2,000 a month each.',
};
const run = (programmes,question=1) => buildWorkbench(caseInput({question,programmes}),undefined,true);
const closeTo = (got,wanted) => assert.ok(Math.abs(got-wanted) < 1e-9,`${got} versus ${wanted}`);

test('conflicting quote periods withhold payback until a single period is confirmed',() => {
  const proposals = [
    // USD 90,000 / 6 = USD 15,000 CAC. USD 2,500 monthly gives 6 months; annual implies 72. Neither is established.
    'Fee USD 90,000. Six customers pay USD 2,500 each per month. Revenue period: annual.',
    // The added monthly label repeats one side of the same 6 vs 72 month conflict and does not resolve it.
    'Fee USD 90,000. Six customers pay USD 2,500 each per month. Revenue period: annual. Revenue basis: monthly.',
    // USD 72,000 / 4 = USD 18,000 CAC. USD 36,000 in the first year or monthly gives 6 or 0.5 months respectively.
    'Fee USD 72,000. Four customers pay USD 36,000 each. Revenue basis: first 12 months or monthly.',
  ];
  for (const proposal of proposals) {
    const request = caseInput({question:5,programmes:[{...monthlyAgency,proposal:proposal + ' 50 SQLs. Payback 9 months.'}]});
    const fields = intake(request)[0].fields;
    const period = fields.find(field => field.key === 'revenueBasis');
    assert.equal(period.conflict,true);
    assert.equal(period.value,undefined);
    assert.equal(period.quote,undefined);
    const confirmed = Object.fromEntries(fields.filter(field => field.value).map(field => [field.key,field.value]));
    for (const result of [buildWorkbench(request,undefined,true),buildWorkbench(request,[confirmed])]) {
      const item = result.programmes[0];
      assert.equal(item.primary?.revenue.counts.customers,undefined);
      assert.equal(item.primary?.margin?.counts.customers,undefined);
      assert.match(item.proposalLines.join(' '),/Proposal payback: MISSING.*conflicting revenue periods/);
      assert.doesNotMatch(item.proposalLines.join(' '),/\d+(?:\.\d+)? months (?:on revenue|on gross margin|of payback)/);
      assert.doesNotMatch(result.paper,/\d+(?:\.\d+)? months of payback/);
      const rerun = item.promises.find(promise => promise.stage === 'sqls');
      assert.equal(rerun.paybackOnRecord,undefined);
      assert.equal(rerun.marginPaybackOnRecord,undefined);
    }
  }
  const request = caseInput({question:5,programmes:[{...monthlyAgency,proposal:proposals[0] + ' 50 SQLs.'}]});
  const confirmed = Object.fromEntries(intake(request)[0].fields.filter(field => field.value).map(field => [field.key,field.value]));
  const selected = buildWorkbench(request,[{...confirmed,revenueBasis:'monthly'}]).programmes[0];
  // Confirming monthly gives 90,000 / 6 / 2,500 = 6 months on revenue and 6 / 60% = 10 on gross margin.
  const revenueMonths = 90_000 / 6 / 2_500;
  const marginMonths = revenueMonths / 0.6;
  const payback = new RegExp(`${revenueMonths} months on revenue and ${marginMonths} months on gross margin`);
  assert.match(selected.proposalLines.join(' '),payback);
  // 50 SQLs x 1 / 10 = 5 customers. 90,000 / 5 / 2,500 = 7.2, or 7.2 / 60% = 12 on margin.
  const rerun = selected.promises.find(promise => promise.stage === 'sqls');
  closeTo(rerun.paybackOnRecord,90_000 / (50 * (1 / 10)) / 2_500);
  closeTo(rerun.marginPaybackOnRecord,(90_000 / 5 / 2_500) / 0.6);

  const agreeing = run([{...monthlyAgency,proposal:proposals[0].replace('annual','monthly') + ' Revenue basis: monthly.'}],5).programmes[0];
  // All three references say monthly, so the same 6 month revenue and 10 month gross margin payback applies.
  assert.match(agreeing.proposalLines.join(' '),payback);
});

test('conflicting proposal periods leave the separately established ask period intact',() => {
  const ask = monthlyAgency.ask + ' ARR per customer USD 48,000.';
  const conflicting = run([{...monthlyAgency,ask,proposal:monthlyAgency.proposal + ' Revenue period: annual.'}],5).programmes[0];
  // The ask still uses 120,000 / 48,000 = 2.5, rounded up to 3 customers. The quoted 2,000 is ambiguous on its own.
  assert.equal(conflicting.primary.revenue.counts.customers,Math.ceil(120_000 / 48_000));
  assert.match(conflicting.proposalLines.join(' '),/Proposal payback: MISSING.*confirm the quoted revenue period/);
});

test('consumer-only audience evidence blocks the finance paper across the whole case',async () => {
  const consumerCases = [
    // Households are the only subscribers. The agency programme does not make those end customers businesses.
    'We sell pet subscriptions only to households.',
    // The tutoring customers are consumers and the seller explicitly has zero business customers.
    'We sell language tutoring to consumers and have no business customers.',
    // Families are the seller's audience and the seller excludes business clients in the next sentence.
    'We serve families. We don’t serve corporate clients.',
    // The seller describes the current customer base as private households exclusively.
    'Our customers are exclusively private households.',
    // Growth describes the business. Households are still the only buyers of the subscriptions.
    'We sell pet subscriptions only to households and business is growing.',
    // Individual consumers buy the service and the seller confirms there are no corporate clients.
    'We provide language tutoring to individual consumers and have no corporate clients.',
    // The clause after the comma excludes business buyers. Consumers are the sole audience of the tutoring offer.
    'We offer tutoring to consumers, never to business buyers.',
  ];
  const call = createServer()._requestHandlers.get('tools/call');
  const tagged = 'Ask: ' + monthlyAgency.ask + '\nRecord: ' + monthlyAgency.record + '\nProposal: ' + monthlyAgency.proposal;
  for (const solution of consumerCases) {
    const answer = await call({method:'tools/call',params:{
      name:'roi_business_case_builder',arguments:{your_solution:solution,primary_value_driver:'revenue_increase',known_metrics:tagged},
    }});
    assert.match(answer.content[0].text,/workbench is for sellers of B2B software and IT services/i);
    assert.doesNotMatch(answer.content[0].text,/paper for finance|proposal implies/i);

    const programme = {...monthlyAgency,ask:solution + ' We want to fund demand generation.'};
    const agency = run([programme],5);
    assert.equal(agency.paper,'');
    assert.equal(agency.programmes[0].primary,undefined);
    assert.deepEqual(agency.programmes[0].proposalLines,[]);
    const mix = run([programme,india]);
    assert.equal(mix.paper,'');
    assert.ok(mix.programmes.every(item => item.decline && !item.primary));
  }
  for (const solution of [
    // Both households and companies buy the service, so the seller is not consumer only.
    'We sell subscriptions to households and companies.',
    // The lack of a business plan says nothing about the audience. The seller also provides training to companies.
    'We sell workshops to consumers and have no business plan. We also offer training to companies.',
    // The consumer-only audience belongs to the seller's customer. The seller offers software to businesses.
    'We sell software to businesses that serve only households.',
    // The prospect, not the seller of booking software, sells the household subscriptions.
    'We sell booking software to companies. A prospect sells subscriptions only to households.',
    // A prospect's only customer segment does not override the seller's separate business audience.
    'We sell software to enterprises. Our consumer-only prospect needs a demo.',
    // The negative business statement is in a third party quote, not a restriction on the seller’s audience.
    'We sell scheduling software to businesses. A customer said “We sell to households and have no business customers.”',
  ]) {
    const valid = run([{...monthlyAgency,ask:solution + ' We want to fund a demand generation agency.'}],5);
    assert.match(valid.paper,/Funding case for finance/);
    assert.equal(valid.programmes[0].decline,undefined);
  }
});
