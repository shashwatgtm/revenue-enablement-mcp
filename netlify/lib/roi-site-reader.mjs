// Public page traversal adapted from the SaaS Mojo reader.
import { lookup } from 'node:dns/promises';
import { request } from 'node:https';
import { BlockList, isIP } from 'node:net';
import { createHmac, randomBytes } from 'node:crypto';
import { extractText, sentences, verbatimOnPage } from './roi-site-signals.mjs';

const AGENT = 'HelixRoiWorkbench';
const UA = AGENT + '/1.0 (+https://gtmhelix.com/; reads public pages)';
const LIMITS = { pages:6, bytes:500_000, pageMs:3500, robotsMs:1800, hops:3, minText:80 };
const DAY_MS = 86_400_000;
const blockedV4 = new BlockList();
for (const [address,bits] of [
  ['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],
  ['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.88.99.0',24],['192.168.0.0',16],
  ['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',4],['240.0.0.0',4],
]) blockedV4.addSubnet(address,bits);
const globalV6 = new BlockList();
globalV6.addSubnet('2000::',3,'ipv6');
const blockedV6 = new BlockList();
for (const [address,bits] of [['2001::',23],['2001:db8::',32],['2002::',16],['3fff::',20]]) {
  blockedV6.addSubnet(address,bits,'ipv6');
}

export function isPublicAddress(address) {
  const family = isIP(address);
  return family === 4 ? !blockedV4.check(address) :
    family === 6 && globalV6.check(address,'ipv6') && !blockedV6.check(address,'ipv6');
}

export function normalizeDomain(input) {
  if (typeof input !== 'string' || input.length > 300) return null;
  let url;
  try { url = new URL(/^[a-z]+:\/\//i.test(input.trim()) ? input.trim() : 'https://' + input.trim()); }
  catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const domain = url.hostname.toLowerCase().replace(/^www\./,'').replace(/\.$/,'');
  if (!/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(domain)) return null;
  if (/(^|\.)(localhost|local|internal|lan|home|corp|test|invalid|example)$/.test(domain) ||
      /(?:^|\.)app\.gtmhelix\.com$/.test(domain) || domain.endsWith('.chatgpt.site')) return null;
  return domain;
}

function allowedUrl(url, domain) {
  return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
    (url.hostname === domain || url.hostname === 'www.' + domain);
}

async function withDeadline(task, milliseconds) {
  let timer;
  try {
    return await Promise.race([task,new Promise((_,reject) => {
      timer = setTimeout(() => reject(new Error('timeout')),milliseconds);
    })]);
  } finally { clearTimeout(timer); }
}

async function getPinned(url, ms) {
  const started = Date.now();
  const addresses = await withDeadline(lookup(url.hostname,{all:true}),ms);
  if (!addresses.length || addresses.some(({address}) => !isPublicAddress(address))) return {ok:false,reason:'not_public'};
  const room = ms - (Date.now() - started);
  if (room <= 0) return {ok:false,reason:'timeout'};
  const signal = AbortSignal.timeout(room);
  // Use the reviewed DNS addresses for the socket and the public hostname for TLS.
  return await new Promise((resolve,reject) => {
    const req = request(url, {
      signal, agent:false,
      lookup:(_host,options,callback) => options.all ? callback(null,addresses) : callback(null,addresses[0].address,addresses[0].family),
      headers:{'user-agent':UA,accept:'text/html,application/xhtml+xml;q=0.9,text/plain;q=0.5'},
    }, async response => {
      const status = response.statusCode ?? 500;
      const type = response.headers['content-type'] ?? '';
      if (status >= 300 && status < 400 && response.headers.location) {
        response.destroy();
        resolve({location:response.headers.location});
        return;
      }
      if (status < 200 || status >= 300 || !/html|text\/plain/i.test(type)) {
        response.destroy();
        resolve({ok:false,reason:status >= 300 ? 'http_' + status : 'not_html',url:url.href});
        return;
      }
      const chunks = [];
      let length = 0;
      try {
        for await (const chunk of response) {
          const available = LIMITS.bytes - length;
          chunks.push(chunk.subarray(0,available));
          length += chunk.length;
          if (length >= LIMITS.bytes) break;
        }
        resolve({ok:true,url:url.href,body:Buffer.concat(chunks).toString('utf8')});
      } catch (error) { reject(error); }
    });
    req.on('error',reject);
    req.end();
  });
}

async function safeGet(address, base, ms, get = getPinned, mayFetch = () => true) {
  let url = new URL(address);
  const deadline = Date.now() + ms;
  for (let hop = 0; hop <= LIMITS.hops; hop++) {
    if (!allowedUrl(url,base)) return {ok:false,reason:'off_site'};
    if (!mayFetch(url.pathname + url.search)) return {ok:false,reason:'robots_disallow'};
    try {
      const time = deadline - Date.now();
      if (time <= 0) return {ok:false,reason:'timeout'};
      const response = await get(url,time);
      if (response.location) {
        url = new URL(response.location,url);
        continue;
      }
      return response;
    } catch { return {ok:false,reason:'network'}; }
  }
  return {ok:false,reason:'too_many_redirects'};
}

// Minimal robots.txt: groups for "*" or our agent; Disallow prefixes with * and $ support.
export function parseRobots(txt) {
  const groups = []; let cur = null; let lastWasAgent = false;
  for (const raw of String(txt || '').split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase(); const val = m[2].trim();
    if (key === 'user-agent') {
      if (!lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(val.toLowerCase()); lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (cur && (key === 'disallow' || key === 'allow')) cur.rules.push({ allow: key === 'allow', path: val });
    }
  }
  const mine = groups.filter(g => g.agents.some(a => a !== '*' && AGENT.toLowerCase().includes(a)));
  const pick = mine.length ? mine : groups.filter(g => g.agents.includes('*'));
  return pick.flatMap(g => g.rules).filter(r => r.path);
}

export function robotsAllows(rules, path) {
  let best = null;
  for (const r of rules) {
    const re = new RegExp('^' + r.path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (re.test(path) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
  }
  return !best || best.allow;
}


const PAGE_TYPES = [
  ['pricing',/\/(?:pricing|plans|price)(?:\/|$)/i],
  ['product',/\/(?:product|platform|solutions)(?:\/|$)/i],
  ['about',/\/(?:about|company)(?:\/|$)/i],
  ['customers',/\/(?:customers|case-studies|industries)(?:\/|$)/i],
  ['contact',/\/(?:contact|demo)(?:\/|$)/i],
];
function pickPages(html, home, domain) {
  const links = [...html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"'#]+)["']/gi)].slice(0,500).flatMap(match => {
    try {
      const url = new URL(match[1],home);
      url.hash = '';
      url.search = '';
      return allowedUrl(url,domain) ? [url] : [];
    } catch { return []; }
  });
  const paths = PAGE_TYPES.map(([type,match]) => ({type,url:links.find(url => match.test(url.pathname))?.href})).filter(page => page.url);
  if (!paths.some(page => page.type === 'pricing')) paths.unshift({type:'pricing',url:new URL('/pricing',home).href});
  const seen = new Set([home]);
  return paths.filter(page => {
    if (seen.has(page.url)) return false;
    seen.add(page.url);
    return true;
  }).slice(0,LIMITS.pages - 1);
}

export async function readOwnSite(domain, get = getPinned) {
  const homeAddress = 'https://' + domain + '/';
  const robots = await safeGet(new URL('/robots.txt',homeAddress).href,domain,LIMITS.robotsMs,get);
  const rules = robots.ok ? parseRobots(robots.body) : [];
  if (!robots.ok && !['http_404','http_410'].includes(robots.reason)) return {status:'could_not_read'};
  const allowed = pathname => robotsAllows(rules,pathname);
  const home = await safeGet(homeAddress,domain,LIMITS.pageMs,get,allowed);
  if (!home.ok) return {status:'could_not_read'};
  const pages = [{type:'home',...home}, ...await Promise.all(pickPages(home.body,home.url,domain).map(async page =>
    ({type:page.type,...await safeGet(page.url,domain,LIMITS.pageMs,get,allowed)})))];
  const read = pages.filter(page => page.ok).map(page=>({type:page.type,url:page.url,text:extractText(page.body)}))
    .filter(page=>page.text.length >= LIMITS.minText);
  if (!read.length) return {status:'could_not_read'};
  const observations = [];
  const quote = (label, regex, order = read) => {
    for (const page of order) {
      const matched = page.text.match(regex)?.[0];
      if (matched) { observations.push({label,quote:matched,url:page.url}); return true; }
    }
    return false;
  };
  const product = read.flatMap(page => sentences(page.text).map(sentence => ({page,sentence})))
    .find(({page,sentence}) => /\b(?:we (?:help|build|provide)|(?:software|platform|services?) for|helps? .{4,50} (?:manage|build|run|sell|deliver|automate))\b/i.test(sentence)
      && sentence.length <= 260 && verbatimOnPage(sentence,page.text));
  if (product) observations.push({label:'Product and customer',quote:product.sentence,url:product.page.url});
  const demo = quote('Demo',/\b(?:book|request|schedule|get) (?:a |your )?demo\b/i);
  const free = quote('Self serve',/\b(?:start free|start (?:a |your )?free trial|sign up for free|try (?:it )?for free)\b/i);
  quote('Location',/\b(?:headquartered|based) in [\p{L} ]{2,48}(?=[,.;\n])/iu);
  const pricing = [...read].sort((a,b) => Number(b.type === 'pricing') - Number(a.type === 'pricing'));
  const usage = quote('Usage pricing',/\b(?:pay as you go|usage[ -]based pricing|per (?:credit|transaction|API call|unit))\b/i,pricing);
  quote('Public price',/(?:Rs\.?|INR|₹|S\$|SGD|AED|USD|GBP|EUR|\$|£|€)\s*\d[\d,.]*\s*(?:\/|per)\s*(?:seat|user|unit|credit|month|year)\b(?:\s*(?:\/|per)\s*(?:month|year))?/i,pricing);
  return {status:'read',pages:read.length,motion:demo === free ? undefined : demo ? 'demo' : 'self serve',pricing:usage ? 'usage' : undefined,observations};
}

// Keep only a fingerprint and daily totals. Public observations are returned to the browser.
export function dailySiteReader(read = readOwnSite, clock = Date.now, dailyLimit = 60) {
  let bucket;
  const reset = () => {
    bucket?.secret.fill(0);
    if (bucket) clearTimeout(bucket.timer);
    bucket = undefined;
  };
  return async function readOnce(input) {
    const domain = normalizeDomain(input);
    if (!domain) return {status:'invalid_domain'};
    const day = Math.floor(clock() / DAY_MS);
    if (!bucket || bucket.day !== day) {
      reset();
      bucket = {day,secret:randomBytes(32),seen:new Set(),reads:0,completed:0};
      bucket.timer = setTimeout(reset, Math.max(1,(day + 1) * DAY_MS - clock()));
      bucket.timer.unref();
    }
    const today = bucket;
    const key = createHmac('sha256',today.secret).update(domain).digest('hex');
    if (today.seen.has(key)) return {status:'already_read'};
    if (today.reads >= dailyLimit) return {status:'daily_limit'};
    today.seen.add(key);
    today.reads++;
    try {
      const result = await read(domain);
      if (result.status === 'read') today.completed++;
      return result;
    } catch { return {status:'could_not_read'}; }
  };
}

export const readSiteOnce = dailySiteReader();
