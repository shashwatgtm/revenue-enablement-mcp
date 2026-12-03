import { test } from 'node:test';
import assert from 'node:assert/strict';
import { caseInput, intake } from '../src/roi-workbench-input.ts';
import { buildWorkbench } from '../src/roi-workbench.ts';

const run = suffix => caseInput({question:5, programmes:[{
  ask:'Demand generation agency for our B2B software business. Gross margin 50%. Finance wants 12 months.',
  record:'Last quarter 8 SQLs gave 1 customer in CRM.',
  proposal:'Fee USD 18,000. Three new customers. Revenue per customer: USD 1,500 per month ' + suffix,
}]});

test('all matching period evidence supports the payback', () => {
  // Three customers pay $4,500 a month. $18,000 / $4,500 = 4 months, or 8 months at 50% margin.
  const item = buildWorkbench(run('each. Revenue basis: monthly.'), undefined, true).programmes[0];
  assert.match(item.proposalLines.join(' '), /4 months on revenue and 8 months on gross margin/);
});

test('a second period in the same amount clause holds payback until confirmed', () => {
  // Annual $1,500 is $125 per month per customer, yielding 48 months instead of 4.
  const request = run('or per year. Revenue basis: monthly.');
  const fields = intake(request)[0].fields;
  const item = buildWorkbench(request, undefined, true).programmes[0];
  assert.match(item.proposalLines.join(' '), /Proposal payback: MISSING/);
  const confirmed = Object.fromEntries(fields.filter(field => field.value).map(field => [field.key,field.value]));
  const resolved = buildWorkbench(request,[{...confirmed,revenueBasis:'monthly'}]).programmes[0];
  assert.match(resolved.proposalLines.join(' '), /4 months on revenue/);
});
