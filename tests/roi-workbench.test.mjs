import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from '../src/index.ts';
import { classifyFunding, fundingMonths, fundingRecovery, readFundingMoney } from '../src/roi-funding.ts';
import { caseInput, intake, redactContacts } from '../src/roi-workbench-input.ts';
import { buildWorkbench } from '../src/roi-workbench.ts';
import handler from '../netlify/functions/roi-workbench.mjs';

const india = {
  ask:'Rs 90 lakh on ABM for 40 accounts in India, a new customer pays about Rs 30 lakh a year, finance wants 12 months, deals take 5 months.',
  record:'The last list of 30 gave 9 meetings and 1 customer.',
};
const uk = {
  ask:'Demand generation agency in the UK. Gross margin 65%. Finance wants 12 months.',
  record:'Last year £200,000 on events gave 90 SQLs and 3 customers in our spreadsheet.',
  proposal:'£300,000, 150 SQLs, 10 new customers, £45,000 a year each, payback 8 months. Contacts: alex@example.com or +44 20 7946 0123. We promise better awareness.',
};
const monthlyAgency = {
  ask:'Demand generation agency for our B2B software business. Gross margin 60%. Finance wants 12 months.',
  record:'Last quarter, 10 SQLs gave 1 customer in CRM.',
  proposal:'Fee USD 120,000. 5 new customers, USD 2,000 a month each.',
};
const shared = ' A new customer pays $60,000 in its first 12 months; payback limit 12 months.';
const us = [
  {ask:'Events $240,000 for 3 events.' + shared + ' 40% meeting to opportunity and 20% opportunity to customer.',
    record:'2 events gave 40 meetings, 8 opportunities, 1 customer'},
  {ask:'Paid media $180,000.' + shared,
    record:'Paid, $150,000, gave 120 demos, 10 opportunities, 2 customers'},
  {ask:'Outbound $150,000 with 2 SDRs for 3 months.' + shared,
    record:'2 SDRs in a quarter gave 50 meetings, 6 opportunities, 1 customer'},
];
const run = (programmes,question=1) => buildWorkbench(caseInput({question,programmes}),undefined,true);
const closeTo = (got,wanted) => assert.ok(Math.abs(got-wanted) < 1e-9,`${got} versus ${wanted}`);
const noBadLabels = output => assert.doesNotMatch(output,/\b(?:passes|fails|feasible|unrealistic)\b/i);

test('India ABM computes the account share and keeps one customer out of the headline',() => {
  const answer = run([india]);
  const item = answer.programmes[0];
  const spend = 90 * 100000, annual = 30 * 100000, accounts = 40;
  const historicAccounts = 30, meetings = 9, customers = 1;
  const needed = Math.ceil(spend / annual);
  const neededMeetings = Math.ceil(needed * meetings / customers);
  assert.equal(item.primary.revenue.revenue,spend);
  assert.equal(item.primary.revenue.counts.customers,needed);
  assert.equal(item.primary.revenue.counts.meetings,neededMeetings);
  assert.equal(item.primary.revenue.measures.target,'67.5%');
  closeTo(item.primary.revenue.measures.multiple,(neededMeetings/accounts)/(meetings/historicAccounts));
  assert.equal(item.sensitivity.moreCounts.meetings,Math.ceil(needed * meetings / (customers + 1)));
  closeTo(item.sensitivity.more,(item.sensitivity.moreCounts.meetings/accounts)/(meetings/historicAccounts));
  assert.equal(item.sensitivity.fewer,undefined);
  assert.equal(item.thin,true);
  assert.doesNotMatch(item.headline,/times/);
  assert.match(answer.paper,/read meetings and opportunities/i);
  noBadLabels(answer.paper);
});

test('UK agency promise is quoted, scrubbed and rerun on both bases',() => {
  const item = run([uk],5).programmes[0];
  const spend = 300000, yearly = 45000, margin = 0.65;
  const recordSqls = 90, recordCustomers = 3, promisedSqls = 150;
  const atRecord = promisedSqls * (recordCustomers/recordSqls);
  assert.equal(item.primary.revenue.counts.customers,Math.ceil(spend/yearly));
  assert.equal(item.primary.margin.counts.customers,Math.ceil(spend/(yearly*margin)));
  const checked = item.promises.find(promise => promise.stage === 'sqls');
  assert.equal(checked.quote,'150 SQLs');
  assert.equal(checked.customersOnRecord,atRecord);
  closeTo(checked.paybackOnRecord,(spend/atRecord)/(yearly/12));
  closeTo(checked.marginPaybackOnRecord,checked.paybackOnRecord/margin);
  const output = item.proposalLines.join(' ');
  assert.match(output,/8 months on revenue and 12\.3 months on gross margin/);
  assert.match(output,/16 months of payback/);
  assert.match(output,/Could not settle from a count or a rate.*better awareness/i);
  assert.doesNotMatch(JSON.stringify(caseInput({question:5,programmes:[uk]})),/alex@example\.com|7946 0123/);
  assert.equal(redactContacts('020 7946 0123, 4155550132; USD 1000000000'),'[phone removed], [phone removed]; USD 1000000000');
  noBadLabels(output);
});

test('monthly agency payback uses CAC and monthly revenue on both bases',() => {
  const request = caseInput({question:5,programmes:[monthlyAgency]});
  const draft = intake(request)[0];
  assert.equal(draft.fields.find(field => field.key === 'revenueBasis').value,'monthly');
  const confirmed = Object.fromEntries(draft.fields.filter(field => field.value).map(field => [field.key,field.value]));
  const result = buildWorkbench(request,[confirmed]).programmes[0];

  // USD 120,000 / 5 customers = USD 24,000 CAC. USD 2,000 per month = USD 24,000 ARR per customer.
  // Revenue payback: USD 24,000 CAC / USD 2,000 monthly revenue = 12 months.
  // Gross margin payback: USD 24,000 CAC / (USD 2,000 x 60%) = 20 months.
  const cac = 120000 / 5;
  const monthlyRevenue = 2000;
  const revenueMonths = cac / monthlyRevenue;
  const marginMonths = cac / (monthlyRevenue * 0.6);
  assert.match(result.proposalLines.join(' '),new RegExp(`${revenueMonths} months on revenue and ${marginMonths} months on gross margin`));
  assert.equal(result.primary.revenue.counts.customers,5);

  const rerun = run([{...monthlyAgency,proposal:monthlyAgency.proposal + ' 50 SQLs.'}],5).programmes[0];
  // At 1 customer per 10 SQLs, 50 promised SQLs deliver 5 customers, so the same CAC and payback apply.
  const promise = rerun.promises.find(item => item.stage === 'sqls');
  assert.equal(promise.customersOnRecord,50 * (1 / 10));
  assert.equal(promise.paybackOnRecord,revenueMonths);
  assert.equal(promise.marginPaybackOnRecord,marginMonths);
});

test('missing and unconfirmed proposal revenue periods withhold payback',() => {
  const noPeriod = {...monthlyAgency,proposal:monthlyAgency.proposal.replace(' a month','') + ' 50 SQLs.'};
  const request = caseInput({question:5,programmes:[{...monthlyAgency,proposal:monthlyAgency.proposal + ' 50 SQLs.'}]});
  const confirmed = Object.fromEntries(intake(request)[0].fields.filter(field => field.value && field.key !== 'revenueBasis')
    .map(field => [field.key,field.value]));
  const conflicting = {...monthlyAgency,proposal:monthlyAgency.proposal + ' USD 2,000 a year each. 50 SQLs.'};
  for (const result of [run([noPeriod],5),run([conflicting],5),buildWorkbench(request,[confirmed])]) {
    const programme = result.programmes[0];
    assert.match(programme.askSummary,/Revenue per new customer: \$2,000 \(MISSING\)/);
    assert.match(programme.proposalLines.join(' '),/Proposal payback: MISSING\. Enter and confirm the revenue period/);
    assert.doesNotMatch(programme.proposalLines.join(' '),/\d+ months (?:on revenue|on gross margin|of payback)/);
    const promise = programme.promises.find(item => item.stage === 'sqls');
    assert.equal(promise.paybackOnRecord,undefined);
    assert.equal(promise.marginPaybackOnRecord,undefined);
  }
  const corrected = buildWorkbench(request,[{...confirmed,revenueBasis:'monthly'}]).programmes[0];
  assert.match(corrected.proposalLines.join(' '),/months on revenue and .*months on gross margin/);
});

test('the ask and the proposal use the periods of their own revenue amounts',() => {
  const ask = monthlyAgency.ask + ' ARR per customer USD 48,000.';
  const request = caseInput({question:5,programmes:[{...monthlyAgency,ask}]});
  const extracted = intake(request)[0].fields;
  assert.equal(extracted.find(field => field.key === 'revenueBasis').value,'annual');
  assert.equal(extracted.find(field => field.key === 'proposalRevenueBasis').value,'monthly');
  const accepted = Object.fromEntries(extracted.filter(field => field.value).map(field => [field.key,field.value]));
  const answer = buildWorkbench(request,[accepted]).programmes[0];
  assert.equal(answer.primary.revenue.counts.customers,Math.ceil(120000 / 48000));
  assert.match(answer.proposalLines.join(' '),new RegExp(`${120000 / 5 / 2000} months on revenue`));
  delete accepted.proposalRevenueBasis;
  const unconfirmed = buildWorkbench(request,[accepted]).programmes[0];
  assert.match(unconfirmed.proposalLines.join(' '),/Proposal payback: MISSING.*confirm the quoted revenue period/);
  assert.doesNotMatch(unconfirmed.proposalLines.join(' '),/\d+ months (?:on revenue|on gross margin|of payback)/);
});

test('US mix ranks paid, events and outbound at the record and records the swing',() => {
  const answer = run(us);
  const [events,paid,outbound] = answer.programmes;
  const [requiredEvent,requiredPaid,requiredOutbound] = [240000,180000,150000].map(spend=>Math.ceil(spend/60000));
  const eventOpps = Math.ceil(requiredEvent/(1/8));
  const eventMeetings = Math.ceil(eventOpps/(8/40));
  const paidOpps = Math.ceil(requiredPaid/(2/10));
  const paidDemos = Math.ceil(paidOpps/(10/120));
  const outboundOpps = Math.ceil(requiredOutbound/(1/6));
  const outboundMeetings = Math.ceil(outboundOpps/(6/50));
  assert.deepEqual(events.primary.revenue.counts,{customers:requiredEvent,opportunities:eventOpps,meetings:eventMeetings});
  assert.deepEqual(paid.primary.revenue.counts,{customers:requiredPaid,opportunities:paidOpps,demos:paidDemos});
  assert.deepEqual(outbound.primary.revenue.counts,{customers:requiredOutbound,opportunities:outboundOpps,meetings:outboundMeetings});
  closeTo(events.primary.revenue.measures.multiple,Math.ceil(eventMeetings/3)/(40/2));
  closeTo(paid.primary.revenue.measures.multiple,(150000/120)/(180000/paidDemos));
  closeTo(outbound.primary.revenue.measures.multiple,(outboundMeetings/(2*3))/(50/(2*3)));
  assert.deepEqual(answer.comparison.rows.map(row=>row.name),['Paid media','Events','Outbound']);
  assert.equal(answer.comparison.orderChanges,true);
  assert.equal(events.sensitivity.more,1.35);
  assert.equal(outbound.sensitivity.more,1.5);
  closeTo(paid.sensitivity.more,5/6);
  assert.equal(paid.sensitivity.fewer,2.5);
  assert.match(events.rateGaps.join(' '),/40%.*20%.*20%.*12\.5%/);
  for (const item of answer.programmes) assert.doesNotMatch(item.headline,/times/);
});

test('a missing record and a missing limit stay missing',() => {
  const absent = run([{...india,record:''}]).programmes[0];
  assert.equal(absent.primary.revenue.counts.customers,3);
  assert.equal(absent.primary.revenue.counts.meetings,undefined);
  assert.ok(absent.couldNotSettle.includes('What happened the last time you ran this'));
  const limit = run([{...india,ask:india.ask.replace('finance wants 12 months, ','')}]).programmes[0];
  assert.equal(limit.primary,undefined);
  assert.match(limit.askSummary,/Payback finance accepts: MISSING/);
});

test('first runs and zero customers use stated rates only where supplied',() => {
  const ask = india.ask + ' Meeting to opportunity 25%; opportunity to customer 50%.';
  const first = run([{ask,record:'We have never run this.'}]).programmes[0];
  assert.equal(first.firstRun,true);
  assert.equal(first.primary.revenue.counts.meetings,24);
  assert.ok(first.primary.revenue.ratesUsed.every(rate=>rate.source==='stated'));
  const zero = run([{ask,record:'The last list of 30 gave 12 meetings, 6 opportunities and 0 customers.'}]).programmes[0];
  assert.deepEqual(zero.primary.revenue.counts,{customers:3,opportunities:6,meetings:12});
  assert.deepEqual(zero.primary.revenue.ratesUsed.map(rate=>rate.source),['record','stated']);
  assert.match(zero.lines.join(' '),/closing step uses your stated rate/);
});

test('mixed currencies stop the money ladder and preserve what was typed',() => {
  const item = run([{...india,ask:india.ask.replace('Rs 30 lakh','$60,000')}]).programmes[0];
  assert.equal(item.primary,undefined);
  assert.ok(item.couldNotSettle.includes('Spend and revenue amounts in the same currency'));
  assert.match(item.askSummary,/Rs 90 lakh.*\$60,000/);
  const paid = run([{...us[1],record:us[1].record.replace('$150,000','€150,000')}],2).programmes[0];
  assert.equal(paid.primary.revenue.counts.demos,180);
  assert.equal(paid.primary.revenue.measures,undefined);
});

test('the same confirmed case returns identical answers three times',() => {
  const request = caseInput({question:1,programmes:us});
  const confirmed = intake(request).map(item=>Object.fromEntries(item.fields.filter(field=>field.value).map(field=>[field.key,field.value])));
  const first = JSON.stringify(buildWorkbench(request,confirmed));
  assert.equal(JSON.stringify(buildWorkbench(request,confirmed)),first);
  assert.equal(JSON.stringify(buildWorkbench(request,confirmed)),first);
});

test('new SDRs need a confirmed ramp, and the ARR target gets its own ladder',() => {
  const ask = 'Outbound $150,000, hire 2 SDRs for 3 months. ' + shared + ' ARR target $240,000.';
  const unconfirmed = run([{...us[2],ask}]).programmes[0];
  assert.equal(unconfirmed.primary.revenue.measures,undefined);
  const item = run([{...us[2],ask:ask+' 1 month to ramp.'}]).programmes[0];
  assert.equal(item.board.revenue.counts.customers,4);
  assert.match(item.lines.join(' '),/37\.5 first meetings per SDR per active month after 1 ramp month/);
  assert.match(item.lines.join(' '),/\$90,000 of annual revenue/);
});

test('usage revenue honours the stated period and self serve units',() => {
  const ask = 'Paid media spend $180,000. Usage pricing and self serve. A new customer pays $60,000 in its first 12 months. Finance wants 12 months.';
  const record = 'Spend $150,000 last quarter brought $120,000 of first year revenue, 120 sign ups, 10 opportunities and 2 customers in CRM.';
  const item = run([{ask,record}],2).programmes[0];
  assert.equal(item.primary.revenue.counts.signups,180);
  assert.equal(item.primary.revenue.measures.multiple,1.25);
  const short = run([{ask:ask.replace('Finance wants 12 months','Finance wants 6 months'),record}],2).programmes[0];
  assert.equal(short.primary,undefined);
  assert.match(short.couldNotSettle.join(' '),/Monthly revenue once ramped/);
});

test('the HTTP handler exposes read then confirmed build without an MCP listing change',async () => {
  const invoke = payload => handler(new Request('https://gtmhelix.com/tools/revenue-enablement/api/roi-workbench',{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),
  }));
  const body = {question:1,programmes:[india]};
  const response = await invoke({action:'read',case:body});
  assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');
  const draft = await response.json();
  const blank = await (await invoke({action:'build',case:body})).json();
  assert.equal(blank.programmes[0].primary,undefined);
  const accepted = Object.fromEntries(draft.programmes[0].fields.filter(chip=>chip.value).map(chip=>[chip.key,chip.value]));
  const both = await (await invoke({action:'build',case:draft.case,confirmed:[accepted]})).json();
  assert.equal(both.programmes[0].primary.revenue.counts.meetings,27);
  assert.equal((await invoke({action:'read',case:{question:6,programmes:[india]}})).status,400);
  assert.equal((await invoke({action:'read',case:{...body,padding:'x'.repeat(100000)}})).status,400);
});

test('the MCP tool consumes its existing text fields and preserves the sync branch tools/list bytes',async () => {
  const handlers = createServer()._requestHandlers;
  const list = await handlers.get('tools/list')({method:'tools/list',params:{}});
  assert.equal(createHash('sha256').update(JSON.stringify(list)).digest('hex'),
    '5d074fd027258cb95aed4b54f168da1e1148b60b5ee4636e576e501e18d09e83');
  const answer = await handlers.get('tools/call')({method:'tools/call',params:{
    name:'roi_business_case_builder',arguments:{
      your_solution:india.ask,primary_value_driver:'revenue_increase',known_metrics:'Record: '+india.record,
    },
  }});
  const output = answer.content[0].text;
  assert.equal(answer.isError,undefined);
  assert.match(output,/27 first meetings/);
  assert.match(output,/2\.25 times your record/);
  assert.match(output,/Funding case for finance/);
  assert.match(output,/Book 45 minutes/);
  noBadLabels(output);
});

test('the MCP tool declines an explicit consumer-only seller before it produces a finance paper',async () => {
  const call = createServer()._requestHandlers.get('tools/call');
  const check = async (your_solution, known_metrics) => {
    const answer = await call({method:'tools/call',params:{
      name:'roi_business_case_builder',arguments:{your_solution,primary_value_driver:'revenue_increase',known_metrics},
    }});
    return answer.content[0].text;
  };
  const tagged = 'Ask: ' + monthlyAgency.ask + '\nRecord: ' + monthlyAgency.record + '\nProposal: ' + monthlyAgency.proposal;
  for (const [solution,metrics] of [
    ['We run a restaurant selling only to consumers.',tagged],
    ['Our consumer-only restaurant wants to fund paid media.',undefined],
    ['We sell to consumers only.',tagged],
    ['We only sell to consumers and want to fund paid media.',tagged],
  ]) {
    const output = await check(solution,metrics);
    assert.match(output,/workbench is for sellers of B2B software and IT services/i);
    assert.doesNotMatch(output,/Funding case for finance|The paper for finance|proposal implies/i);
  }
  const mixed = await check('We sell to consumers and businesses.',tagged);
  assert.match(mixed,/The paper for finance/);
  const both = await check('We sell to B2B and B2C only.',tagged);
  assert.match(both,/The paper for finance/);
  const quoted = await check('We sell scheduling software to restaurants.',tagged + ' The campaign targets consumer-only restaurants.');
  assert.match(quoted,/The paper for finance/);
  const web = run([{...monthlyAgency,ask:'Our B2C-only business wants to fund a demand generation agency.'}],5).programmes[0];
  assert.match(web.decline,/sellers of B2B software and IT services/i);
  assert.equal(web.primary,undefined);
  assert.deepEqual(web.proposalLines,[]);
});

const probes = JSON.parse(readFileSync(new URL('./fixtures/roi-funding-probes-20261113.json',import.meta.url)));
const classes = [['direct_lines','direct'],['long_build_lines','long'],['brand_lines','brand'],['enabler_lines','enabler'],['other_lines','other']];
for (const vertical of probes.verticals) for (const region of probes.geos) {
  test('funding draft classification in ' + vertical + ', ' + region.geo,() => {
    for (const [phrases,kind] of classes) for (const phrase of probes[phrases]) {
      const exact = 'A ' + vertical + ' firm in ' + region.places[0] + ' wants to fund ' + phrase;
      const equivalent = 'Our ' + vertical + ' company wants ' + phrase + ' in ' + region.geo;
      assert.equal(classifyFunding(exact).kind,kind,exact);
      assert.equal(classifyFunding(equivalent).kind,kind,equivalent);
      assert.equal(classifyFunding(phrase + ' in ' + region.places.at(-1)).kind,kind,phrase);
      const opposite = kind === 'direct' ? 'a CRM purchase, not ' + phrase : 'an ABM programme, not ' + phrase;
      assert.equal(classifyFunding(opposite).kind,kind === 'direct' ? 'enabler' : 'direct',opposite);
    }
  });
}

test('funding draft currency, rounding and India financial year checks',() => {
  for (const [text,value,currency] of [
    ['90 lakh',90e5,'INR'],['1.5 crore',1.5e7,'INR'],['1.2m',1.2e6,''],['400k',400e3,''],
    ['AED 400,000',400000,'AED'],['S$250,000',250000,'SGD'],['SGD 250000',250000,'SGD'],
    ['Rs 90 lakh',90e5,'INR'],['£50,000',50000,'GBP'],['€120,000',120000,'EUR'],
  ]) {
    const money = readFundingMoney(text);
    assert.equal(money.value,value,text);
    assert.equal(money.currency,currency,text);
  }
  for (const amount of [12.04,12.05,24.04,24.05]) assert.equal(fundingMonths(amount),Math.floor(amount*10+0.5)/10);
  assert.match(fundingRecovery('2026-11',4.2,4),/March 2027, which is FY 2026 to 27/);
  assert.match(fundingRecovery('2026-12',4.2,4),/April 2027, which is FY 2027 to 28/);
});

test('the workbench keeps scope, brand and purchase rules',() => {
  for (const ask of probes.out_of_scope) assert.ok(run([{ask,record:''}]).programmes[0].decline,ask);
  const brand = run([{...india,ask:india.ask.replace('ABM for 40 accounts','brand awareness')}]).programmes[0];
  assert.equal(brand.classification,'brand');
  assert.equal(brand.primary,undefined);
  const purchase = run([{...india,ask:india.ask.replace('ABM for 40 accounts','a CRM purchase')}]).programmes[0];
  assert.equal(purchase.classification,'enabler');
  assert.deepEqual(purchase.primary.revenue.counts,{customers:3});
});
