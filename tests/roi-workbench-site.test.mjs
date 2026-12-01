import assert from 'node:assert/strict';
import test from 'node:test';
import { dailySiteReader, isPublicAddress, normalizeDomain, readOwnSite, robotsAllows, parseRobots } from '../netlify/lib/roi-site-reader.mjs';

test('the site reader only recognises a public HTTPS hostname and blocks special address ranges',() => {
  assert.equal(normalizeDomain('https://www.team-site.com/about'), 'team-site.com');
  for (const domain of ['localhost','http://team-site.com','https://team-site.com:1900','https://user@team-site.com','127.0.0.1','[::1]','app.gtmhelix.com']) {
    assert.equal(normalizeDomain(domain),null,domain);
  }
  for (const address of ['127.0.0.1','169.254.169.254','10.0.0.1','100.100.10.1','::1','::ffff:127.0.0.1','fe80::1','2001:db8::1','198.18.0.0']) {
    assert.equal(isPublicAddress(address),false,address);
  }
  assert.equal(isPublicAddress('93.184.215.14'),true);
  assert.equal(isPublicAddress('2606:4700::1111'),true);
});

test('robots matching and site reads keep exact public quotes and reject off site redirects',async () => {
  const rules = parseRobots('User-agent: *\nDisallow: /secret\nAllow: /secret/open\n');
  assert.equal(robotsAllows(rules,'/secret/two'),false);
  assert.equal(robotsAllows(rules,'/secret/open'),true);
  const visited = [];
  const pages = {
    '/robots.txt': 'User-agent: *\nDisallow: /company\n',
    '/':'<p>We help logistics teams manage nationwide deliveries using one dispatch system.</p><a href="/pricing">Pricing</a><a href="/company">Company</a><a href="/product">Product</a><a href="/demo">Book a demo</a>',
    '/pricing':'<p>Our platform supports usage based pricing and flexible billing as you grow.</p><p>£45 per seat per month is the listed subscription price for the team plan.</p>',
    '/demo':'<p>Book a demo to see the full dispatch platform for your logistics and planning teams.</p>',
  };
  const site = await readOwnSite('team-site.com',async url => {
    visited.push(url.href);
    if (url.pathname === '/product') return {location:'https://another-site.com/other'};
    return pages[url.pathname] ? {ok:true,url:url.href,body:pages[url.pathname]} : {ok:false,reason:'http_404'};
  });
  assert.equal(site.status,'read');
  assert.equal(site.motion,'demo');
  assert.equal(site.pricing,'usage');
  assert.ok(site.observations.some(line=>line.label==='Public price' && line.quote==='£45 per seat per month'));
  assert.ok(site.observations.some(line=>line.label==='Product and customer' && /logistics teams/.test(line.quote)));
  assert.ok(visited.every(url=>url.startsWith('https://team-site.com/') && !url.endsWith('/company')));
});

test('site cache deduplicates same day, has a cap and renews it next day',async () => {
  let hits = 0;
  let now = 0;
  const read = dailySiteReader(async () => ({status:'read',pages:++hits}),()=>now,1);
  assert.deepEqual(await read('https://www.team-site.com/'),{status:'read',pages:1});
  assert.deepEqual(await read('team-site.com'),{status:'already_read'});
  assert.deepEqual(await read('another-site.com'),{status:'daily_limit'});
  now = 86400000;
  assert.deepEqual(await read('team-site.com'),{status:'read',pages:2});
});
