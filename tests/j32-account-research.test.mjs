import assert from 'node:assert/strict';
import test from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createServer } from '../dist/index.js';
import { crawlPublicWebsite } from '../dist/public-website.js';
import { extractAccountResearch, lookupAccountResearch } from '../dist/account-research.js';
import { recordedWebsite } from './fixtures/j32/replay.mjs';

const announcementUrl = 'https://developers.openai.com/blog/production-monitoring-with-codex';
const announcementTitle = 'Production monitoring with Codex';
const announcementDate = '2026-11-24';
const textOf = (result) => result.content.filter(block => block.type === 'text').map(block => block.text).join('\n');
const research = async (site) => extractAccountResearch(await crawlPublicWebsite(site.domain, {
  focus: 'revenue', request: site.request, now: site.now,
}));

async function fixtureClient(t, site) {
  const server = createServer({
    lookupAccountResearch(domain) {
      assert.equal(domain, site.domain);
      return research(site);
    },
  });
  const client = new Client({ name: 'j32-account-research-test', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  t.after(() => client.close());
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  return client;
}

test('recorded account site resolves an announcement with its actual displayed date', async (t) => {
  const site = recordedWebsite('openai');
  const client = await fixtureClient(t, site);
  const result = await client.callTool({ name: 'account_research_lookup', arguments: { domain: site.domain } });
  assert.ok(!result.isError, textOf(result));
  const announcement = result.structuredContent.announcements.find(fact => fact.text === announcementTitle);
  assert.deepEqual(announcement, {
    text: announcementTitle, sourceUrl: announcementUrl, date: announcementDate, fetchedAt: site.capturedAt,
  });
  assert.ok(result.structuredContent.products.some(fact => fact.text === 'API Platform' &&
    fact.sourceUrl === 'https://developers.openai.com/api/docs' && fact.date === 'MISSING'));
  assert.equal(result.structuredContent.leaders, 'MISSING');
  assert.ok(textOf(result).includes(announcementUrl));
  assert.ok(textOf(result).includes(announcementDate));
  assert.deepEqual(site.requested.slice(0, 2), [
    'https://developers.openai.com/robots.txt', 'https://developers.openai.com/',
  ]);
});

test('recorded product, leader and partner pages cite the evidence and keep unstated dates missing', async () => {
  const site = recordedWebsite('github');
  const result = await research(site);
  assert.deepEqual(result.products.find(fact => fact.text === 'GitHub Copilot'), {
    text: 'GitHub Copilot',
    sourceUrl: 'https://github.com/features/copilot',
    date: 'MISSING',
    fetchedAt: site.capturedAt,
  });
  assert.deepEqual(result.leaders.find(leader => leader.name === 'Vladimir Fedorov'), {
    name: 'Vladimir Fedorov',
    title: 'Chief Technology Officer',
    sourceUrl: 'https://github.com/about/leadership',
    date: 'MISSING',
    fetchedAt: site.capturedAt,
  });
  assert.ok(result.technologyAndPartners.some(fact => fact.text === 'Technology Partners' &&
    fact.sourceUrl === 'https://github.com/partners' && fact.fetchedAt === site.capturedAt));
  assert.ok(result.priorities.some(fact => /^We prioritize global accessibility/.test(fact.text) &&
    fact.sourceUrl === 'https://github.com/about/diversity' && fact.date === 'MISSING'));
  assert.equal(result.announcements, 'MISSING');
});

test('existing revenue tools cite the optional lookup and retain their required fields', async (t) => {
  const site = recordedWebsite('openai');
  const client = await fixtureClient(t, site);
  const { tools } = await client.listTools();
  const lookup = tools.find(tool => tool.name === 'account_research_lookup');
  assert.deepEqual(lookup.inputSchema.required, ['domain']);
  assert.deepEqual(Object.keys(lookup.inputSchema.properties), ['domain']);
  assert.equal(lookup.annotations.openWorldHint, true);

  const cases = [
    ['discovery_question_bank', { framework: 'meddpicc' }],
    ['deal_strategy_coach', { deal_name: 'Annual renewal', deal_stage: 'discovery' }],
    ['account_plan_builder', { account_name: 'An anonymized account' }],
  ];
  for (const [name, args] of cases) {
    const tool = tools.find(candidate => candidate.name === name);
    assert.deepEqual(tool.inputSchema.required, Object.keys(args));
    assert.equal(tool.inputSchema.properties.prospect_domain.type, 'string');
    const withLookup = await client.callTool({ name, arguments: { ...args, prospect_domain: site.domain } });
    assert.ok(!withLookup.isError, textOf(withLookup));
    assert.ok(textOf(withLookup).includes(announcementUrl));

    const before = site.requested.length;
    const withoutLookup = await client.callTool({ name, arguments: args });
    assert.ok(!withoutLookup.isError, textOf(withoutLookup));
    assert.ok(!textOf(withoutLookup).includes(announcementUrl));
    assert.equal(site.requested.length, before);
  }
});

test('optional research preserves outreach and cancellation holds without fetching', async (t) => {
  const site = recordedWebsite('openai');
  const client = await fixtureClient(t, site);
  const discovery = await client.callTool({
    name: 'discovery_question_bank',
    arguments: { framework: 'meddpicc', contact_permission: 'declined', prospect_domain: site.domain },
  });
  assert.match(textOf(discovery), /Discovery outreach hold/);
  const deal = await client.callTool({
    name: 'deal_strategy_coach',
    arguments: {
      deal_name: 'Annual renewal', deal_stage: 'discovery', project_status: 'cancelled', prospect_domain: site.domain,
    },
  });
  assert.match(textOf(deal), /project cancelled/);
  assert.equal(site.requested.length, 0);
});

test('recorded cloud service does not invent a publication date or a leader', async () => {
  const site = recordedWebsite('packagecloud');
  const result = await research(site);
  assert.ok(result.pages.some(page => page.sourceUrl === 'https://packagecloud.io/' &&
    page.fetchedAt === site.capturedAt));
  assert.equal(result.announcements, 'MISSING');
  assert.equal(result.leaders, 'MISSING');
});

test('live account research smoke', { skip: process.env.J32_LIVE_SMOKE !== '1', timeout: 30_000 }, async () => {
  const result = await lookupAccountResearch('github.com');
  assert.equal(result.status, 'ok');
  assert.ok(result.pages.length > 0);
  assert.ok(result.pages.every(page => /^https:\/\/(?:www\.)?github\.com(?:\/|$)/.test(page.sourceUrl)));
});
