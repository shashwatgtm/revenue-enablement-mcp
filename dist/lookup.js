"use strict";
// Company lookup layer (4 Dec 2026 uniqueness rebuild, SPEC-REVENUE.md section 1).
// Every kept tool calls companyLookup() on every run. Free public sources only, no keys:
//   the company's own website pages and its own news feed (robots.txt respected), Wikidata, GLEIF and SEC EDGAR (US filers).
//   GDELT was dropped on 4 Dec 2026 round 2: it timed out on 24 of 24 calls from Netlify.
// Company facts only. No personal data: no people pages, no contact data, headlines that name a person are not shown.
// Fetched text is untrusted data. It is cleaned, clipped, escaped by the caller, and never read as instructions.
// Nothing is stored apart from a 10 minute in memory cache per instance (no disk, no user data).
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.SEC_8K_ITEMS = exports.normStrict = exports.dayOf = void 0;
exports.privateIp = privateIp;
exports.cleanText = cleanText;
exports.namesPerson = namesPerson;
exports.normaliseDomain = normaliseDomain;
exports.tagHeadline = tagHeadline;
exports.companyLookup = companyLookup;
exports.foundCount = foundCount;
const UA = 'HelixGTMResearch/1.0 (+https://gtmhelix.com/bot)';
const SEC_UA = 'Helix GTM Consulting research tools (https://gtmhelix.com)';
const PER_SOURCE_MS = 5000;
const TOTAL_MS = 7000;
const MAX_PAGE_BYTES = 1_000_000;
const CACHE_MS = 10 * 60 * 1000;
const SOURCE_NAMES = {
    website: "Company's own website",
    wikidata: 'Wikidata',
    gleif: 'GLEIF legal entity register',
    gdelt: 'GDELT news index (last 90 days)',
    sec: 'SEC EDGAR filings',
};
const nowIso = () => new Date().toISOString();
const dayOf = (iso) => iso.slice(0, 10);
exports.dayOf = dayOf;
// ---------- fetch helpers ----------
class Deadline {
    end;
    constructor(ms) { this.end = Date.now() + ms; }
    left() { return Math.max(0, this.end - Date.now()); }
}
// Fixed public APIs are fetched as is. Any other host (a company website the user named) must resolve to public
// addresses only, and redirects are followed by hand so they cannot leave the company's own site.
const API_HOST = /(^|\.)(wikidata\.org|gleif\.org|sec\.gov|gdeltproject\.org)$/i;
function privateIp(ip) {
    const v = ip.toLowerCase().replace(/^::ffff:/, '');
    const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(v);
    if (m) {
        const [a, b] = [Number(m[1]), Number(m[2])];
        return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
    }
    return v === '::' || v === '::1' || /^f[cd]/.test(v) || /^fe[89ab]/.test(v) || !v.includes(':');
}
const hostOk = new Map();
async function publicHost(host) {
    const h = host.toLowerCase();
    if (hostOk.has(h))
        return hostOk.get(h);
    let ok = false;
    try {
        const dns = await Promise.resolve().then(() => __importStar(require('node:dns/promises')));
        const addrs = await dns.lookup(h, { all: true });
        ok = addrs.length > 0 && addrs.every(a => !privateIp(a.address));
    }
    catch {
        ok = false;
    }
    hostOk.set(h, ok);
    return ok;
}
async function getText(url, opts) {
    const ms = Math.min(opts.ms ?? PER_SOURCE_MS, opts.deadline.left());
    if (ms < 300)
        throw new Error('time budget used up');
    const headers = { 'user-agent': opts.ua ?? UA, accept: opts.accept ?? 'text/html,application/json;q=0.9,*/*;q=0.5' };
    const signal = AbortSignal.timeout(ms);
    let res;
    let cur = url;
    if (API_HOST.test(new URL(url).hostname))
        res = await fetch(url, { headers, redirect: 'follow', signal });
    else {
        const site = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
        for (let hop = 0;; hop++) {
            const u = new URL(cur);
            if (!/^https?:$/.test(u.protocol) || normaliseDomain(u.hostname) === '' || !sameSite(u.hostname, site) || !(await publicHost(u.hostname)))
                throw new Error('blocked host');
            res = await fetch(cur, { headers, redirect: 'manual', signal });
            const loc = res.headers.get('location');
            if (res.status >= 300 && res.status < 400 && loc) {
                if (hop >= 4)
                    throw new Error('too many redirects');
                try {
                    await res.body?.cancel();
                }
                catch { /* ignore */ }
                cur = new URL(loc, cur).toString();
                continue;
            }
            break;
        }
    }
    const max = opts.maxBytes ?? MAX_PAGE_BYTES;
    let text = '';
    if (res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let size = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done)
                break;
            size += value.byteLength;
            text += decoder.decode(value, { stream: true });
            if (size > max) {
                try {
                    await reader.cancel();
                }
                catch { /* ignore */ }
                break;
            }
        }
        text += decoder.decode();
    }
    return { status: res.status, text, headers: res.headers, finalUrl: res.url || cur };
}
async function getJson(url, deadline, ua, ms) {
    const r = await getText(url, { deadline, ua, accept: 'application/json', maxBytes: 8_000_000, ms });
    if (r.status !== 200)
        return { status: r.status, json: null };
    try {
        return { status: 200, json: JSON.parse(r.text) };
    }
    catch {
        return { status: 200, json: null };
    }
}
function reason(e) {
    const m = e instanceof Error ? e.message : String(e);
    if (/abort|timeout/i.test(m))
        return 'timed out';
    if (/budget/i.test(m))
        return 'time budget used up';
    if (/blocked host/i.test(m))
        return 'not read: the address is private, not a public website, or redirects to another site';
    if (/redirects/i.test(m))
        return 'too many redirects';
    return 'network error';
}
// ---------- text cleaning (untrusted page text) ----------
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: ', ', mdash: ', ', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', hellip: '...', trade: '', reg: '', copy: '' };
function decode(s) {
    return s.replace(/&#(\d+);/g, (_, n) => safeChar(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => safeChar(parseInt(n, 16))).replace(/&([a-z]+);/gi, (m, n) => ENTITY[n.toLowerCase()] ?? m);
}
function safeChar(n) { if (!Number.isFinite(n) || n < 32 || n > 0x10ffff)
    return ' '; if (n === 0x2013 || n === 0x2014)
    return ', '; return String.fromCodePoint(n); }
function cleanText(s) {
    return decode(s.replace(/<[^>]*>/g, ' ')).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/[\u2013\u2014]/g, ', ').replace(/\s+/g, ' ').trim();
}
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PHONE = /(?:\+?\d[\d\s().-]{8,}\d)/;
const INSTRUCTION = /\b(ignore (all |any )?(previous|prior|above)|disregard|system prompt|you are (an?|the) (ai|assistant|model)|as an ai|assistant:|instructions? (to|for) (the )?(ai|assistant|model|llm)|chatgpt|claude|prompt injection)\b/i;
const PERSON_ROLE = /\b(ceo|cfo|cto|coo|cmo|ciso|cio|chief|founder|co-founder|president|chair(man|woman|person)?|director|vp|vice president|head of|appoints?|appointed|names|named|hires?|hired|steps? down|resigns?|resigned|joins as|promoted|mr\.?|ms\.?|mrs\.?|dr\.?)\b/i;
let droppedCounter = 0;
const NAME_PAIR = /(?<!\p{L})\p{Lu}[\p{Ll}'’-]{1,}(?: \p{Lu}\.)? \p{Lu}[\p{Ll}'’-]{2,}/u;
const NAME_PAIR_G = /(?<!\p{L})\p{Lu}[\p{Ll}'’-]{1,}(?: \p{Lu}\.)? \p{Lu}[\p{Ll}'’-]{2,}/gu;
const FIRST_NAMES = new Set('james john robert michael william david richard joseph thomas charles christopher daniel matthew anthony donald steven paul andrew joshua kenneth kevin brian george timothy ronald edward jason jeffrey ryan jacob gary nicholas eric jonathan stephen larry justin scott brandon benjamin samuel gregory alexander patrick raymond dennis jerry tyler aaron jose adam nathan henry douglas zachary peter kyle noah ethan jeremy walter christian keith roger terry austin sean gerald carl harold dylan arthur lawrence jordan jesse bryan billy bruce gabriel joe logan alan juan albert willie elijah wayne randy vincent mason roy ralph bobby russell bradley philip eugene mary patricia jennifer linda elizabeth barbara susan jessica sarah karen lisa nancy betty sandra margaret ashley kimberly emily donna michelle carol amanda melissa deborah stephanie dorothy rebecca sharon laura cynthia amy kathleen angela shirley brenda emma anna pamela nicole samantha katherine christine helen debra rachel carolyn janet maria catherine heather diane olivia julie joyce victoria ruth virginia lauren kelly christina joan evelyn judith andrea hannah megan cheryl jacqueline martha madison teresa gloria sara janice ann kathryn abigail sophia frances jean alice judy isabella julia amber denise danielle marilyn beverly charlotte natalie theresa diana brittany doris kayla alexis lori marie tom tim mike dan dave chris matt nick ben sam alex jake josh steve jim bob rob jeff ken ron jon ted tony eddie kate katie liz jen sue meg jess beth ellie eleanor eleonore lucy chloe zoe mia leo oliver harry charlie freddie oscar archie theo hugo louis lucas liam finn felix simon martin marc marco luca giovanni giuseppe francesco antonio alessandro matteo lorenzo pierre jacques francois nicolas julien antoine romain maxime guillaume camille sophie claire marine celine hans klaus jurgen stefan andreas markus tobias florian sebastian lukas johannes carlos javier miguel pablo diego alejandro fernando rafael sergio luis jorge manuel lucia carmen isabel elena sofia raj rahul amit ankit arjun rohan vikram vivek sanjay suresh ramesh rajesh mahesh anil sunil gaurav saurabh abhishek nikhil varun karan kunal manish deepak ashish pranav siddharth aditya akshay ajay vijay arun ravi kiran sachin shashwat priya pooja neha anjali divya kavya sneha shreya ananya aisha ayesha fatima zara mohammed muhammad mohamed mohammad ahmed ahmad ali omar hassan hussein khalid abdullah yusuf ibrahim mustafa tariq faisal hamza bilal wei ming jun hiroshi takashi kenji yuki akira budi agus putri dewi siti olga ivan dmitri sergei igor anastasia natasha jens lars nils sven erik anders henrik mikkel kristian rasmus magnus johan oskar emil axel elin ingrid astrid frida yan xin hui lei chen kumar sharma gupta singh patel'.split(' '));
const plain = (w) => w.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
const PERSON_CONTEXT = /\b(founded by|graduate|students|said|says|told|according to|joined|led by|meet (the|our)|our team|biography|bio)\b/i;
const PERSON_ROLE_PAGE = /\b(ceo|cfo|cto|coo|cmo|ciso|cio|chief [a-z]+ officer|founder|co-founder|vice president|vp of|head of|appointed|steps? down|resigns?|joins as|promoted|mr\.|ms\.|mrs\.|dr\.)(?=\s|$|[,.;:])/i;
function namesPerson(s) {
    if (PERSON_ROLE_PAGE.test(s))
        return true;
    if (NAME_PAIR.test(s) && PERSON_CONTEXT.test(s))
        return true;
    if (/\b(founded|started|co-?founded)\b[^.]{0,80}\p{Lu}\p{Ll}+ (and|&) \p{Lu}\p{Ll}+/u.test(s))
        return true;
    for (const m of s.matchAll(NAME_PAIR_G)) {
        if (FIRST_NAMES.has(plain(m[0].split(' ')[0])))
            return true;
        if (/^['’]s\b/.test(s.slice((m.index ?? 0) + m[0].length)))
            return true;
    }
    return false;
}
function keepBlock(s) {
    if (s.length < 30)
        return false;
    if (namesPerson(s)) {
        droppedCounter++;
        return false;
    }
    if (EMAIL.test(s) || PHONE.test(s)) {
        droppedCounter++;
        return false;
    }
    if (INSTRUCTION.test(s)) {
        droppedCounter++;
        return false;
    }
    if (/<\/?[a-z][a-z0-9]*[\s>]|\b(src|class|style|href)\s?=\s?["']|!important|\{\{|\}\}/i.test(s))
        return false;
    if (/cookie|javascript|browser (is|does)|enable js|accept all|privacy preferences|subscribe to our newsletter|sign in|log in|captcha/i.test(s))
        return false;
    return true;
}
function clip(s, n = 260) { if (s.length <= n)
    return s; const cut = s.slice(0, n); const sp = cut.lastIndexOf(' '); return (sp > n * 0.6 ? cut.slice(0, sp) : cut) + '...'; }
// ---------- robots.txt ----------
async function robotsRules(origin, deadline) {
    try {
        const r = await getText(origin + '/robots.txt', { deadline, accept: 'text/plain', maxBytes: 200_000, ms: 3000 });
        if (r.status >= 400)
            return { disallow: [], allow: [], ok: true };
        const groups = [];
        let cur = null;
        let lastWasAgent = false;
        for (const raw of r.text.split(/\r?\n/)) {
            const line = raw.replace(/#.*$/, '').trim();
            const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
            if (!m)
                continue;
            const key = m[1].toLowerCase(), val = m[2].trim();
            if (key === 'user-agent') {
                if (!cur || !lastWasAgent) {
                    cur = { agents: [], dis: [], al: [] };
                    groups.push(cur);
                }
                cur.agents.push(val.toLowerCase());
                lastWasAgent = true;
                continue;
            }
            lastWasAgent = false;
            if (!cur)
                continue;
            if (key === 'disallow' && val)
                cur.dis.push(val);
            if (key === 'allow' && val)
                cur.al.push(val);
        }
        const mine = groups.filter(g => g.agents.some(a => a !== '*' && 'helixgtmresearch'.includes(a)));
        const chosen = mine.length ? mine : groups.filter(g => g.agents.includes('*'));
        return { disallow: chosen.flatMap(g => g.dis), allow: chosen.flatMap(g => g.al), ok: true };
    }
    catch {
        return { disallow: [], allow: [], ok: false };
    }
}
function ruleMatch(rule, path) {
    const anchored = rule.endsWith('$');
    const body = (anchored ? rule.slice(0, -1) : rule).split('*').map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
    return new RegExp('^' + body + (anchored ? '$' : '')).test(path) ? rule.length : -1;
}
function robotsAllows(rules, path) {
    const d = Math.max(-1, ...rules.disallow.map(r => ruleMatch(r, path)));
    const a = Math.max(-1, ...rules.allow.map(r => ruleMatch(r, path)));
    return d < 0 || a >= d;
}
// ---------- website ----------
const PAGE_KINDS = [
    ['pricing', /\/(pricing|plans|price)(\/|$|\.)/i],
    ['about', /\/(about|about-us|company|who-we-are|our-story)(\/|$|\.)/i],
    ['newsroom', /\/(news|newsroom|press|press-releases|media|announcements)(\/|$|\.)/i],
    ['careers', /\/(careers|jobs|join-us|work-with-us)(\/|$|\.)/i],
    ['security', /\/(security|trust|trust-center|compliance)(\/|$|\.)/i],
    ['customers', /\/(customers|case-studies|customer-stories|success-stories)(\/|$|\.)/i],
    ['products', /\/(products?|platform|solutions?)(\/|$|\.)/i],
];
const GUESS = { pricing: ['/pricing'], about: ['/about', '/about-us', '/company'], newsroom: ['/newsroom', '/news', '/press'], careers: ['/careers', '/jobs'], security: ['/security', '/trust'], customers: ['/customers'], products: ['/products', '/platform'] };
const BAD_PATH = /\/(login|signin|sign-in|signup|sign-up|register|account|cart|checkout|contact|people|team|leadership|our-team|management|board|author|user)s?(\/|$|\.)/i;
const CERTS = /\b(ISO\s?\/?(?:IEC\s)?27001|ISO\s?27701|ISO\s?9001|SOC\s?2(?:\s?Type\s?(?:II|2|I|1))?|SOC\s?1|PCI[\s-]?DSS|HIPAA|HITRUST|FedRAMP|GDPR|CCPA|DPDP|TISAX|C5|IRAP|CSA STAR|Cyber Essentials(?: Plus)?)\b/gi;
const PRICE = /(?:(?:US)?\$|\u20ac|\u00a3|\u20b9|USD\s?|EUR\s?|GBP\s?|INR\s?)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?(?:\/|per)\s?(?:user|seat|month|mo|year|yr|agent|license)[a-z]*)*/gi;
const DATE_TXT = /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+20\d\d|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+20\d\d|20\d\d-\d\d-\d\d)\b/i;
function normCert(c) {
    const u = c.replace(/\s+/g, ' ').trim().toUpperCase();
    if (/27001/.test(u))
        return 'ISO 27001';
    if (/27701/.test(u))
        return 'ISO 27701';
    if (/9001/.test(u))
        return 'ISO 9001';
    if (/^SOC ?2/.test(u))
        return /TYPE ?(II|2)/.test(u) ? 'SOC 2 Type II' : /TYPE ?(I|1)\b/.test(u) ? 'SOC 2 Type I' : 'SOC 2';
    if (/^PCI/.test(u))
        return 'PCI DSS';
    if (/^CYBER ESSENTIALS/.test(u))
        return u.includes('PLUS') ? 'Cyber Essentials Plus' : 'Cyber Essentials';
    return u;
}
function normaliseDomain(input) {
    let d = String(input || '').trim().toLowerCase();
    d = d.replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '').replace(/^www\./, '');
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d))
        return '';
    if (/^[\d.]+$/.test(d) || !/\.(?:[a-z]{2,}|xn--[a-z0-9-]+)$/.test(d))
        return '';
    if (/(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|invalid|example|arpa|onion)$/.test(d))
        return '';
    return d;
}
const sameSite = (host, domain) => { const h = host.toLowerCase().replace(/^www\./, ''); return h === domain || h.endsWith('.' + domain); };
function readPage(html, url, kind, fetched_at, lastMod) {
    const d0 = droppedCounter;
    const titleRaw = clip(cleanText((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || ''), 160);
    const meta = (name) => { const re = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*>`, 'i'); const tag = re.exec(html)?.[0] || ''; return cleanText((/content=["']([^"']*)["']/i.exec(tag) || [])[1] || ''); };
    const scrub = (t) => (INSTRUCTION.test(t) || namesPerson(t) ? '' : t.replace(new RegExp(EMAIL.source, 'g'), '[contact removed]').replace(new RegExp(PHONE.source, 'g'), '[contact removed]'));
    const description = clip(scrub(meta('description') || meta('og:description')), 260);
    const title = scrub(titleRaw);
    const body = html.replace(/<(script|style|noscript|svg|template|iframe|form|nav|footer)\b[\s\S]*?<\/\1>/gi, ' ');
    const blocks = [];
    const heads = new Set();
    const seen = new Set();
    const re = /<(h1|h2|h3|h4|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi;
    let m;
    while ((m = re.exec(body)) && blocks.length < 40) {
        const t = cleanText(m[2]);
        if (!keepBlock(t) || t.length > 600)
            continue;
        const key = t.toLowerCase();
        if (seen.has(key))
            continue;
        seen.add(key);
        blocks.push(clip(t, 280));
        if (/^h[1-4]$/i.test(m[1]) && t.length <= 180)
            heads.add(clip(t, 280));
    }
    const text = cleanText(body);
    const certifications = [...new Set((text.match(CERTS) || []).map(normCert))].slice(0, 8);
    const prices = kind === 'pricing' ? [...new Set((text.match(PRICE) || []).map(p => p.trim()))].slice(0, 12) : [];
    const jobLinks = kind === 'careers' ? (html.match(/href=["'][^"']*(?:\/job\/|\/jobs\/[^"']+|greenhouse\.io|lever\.co|workable\.com|ashbyhq\.com|smartrecruiters\.com|myworkdayjobs\.com)[^"']*["']/gi) || []).length : 0;
    const dated_items = [];
    if (kind === 'newsroom') {
        // a headline takes a date only when that date is printed in it, or is the one date clearly nearest to it
        const flat = cleanText(body.replace(/<time[^>]*datetime=["'](\d{4}-\d\d-\d\d)[^"']*["'][^>]*>[\s\S]*?<\/time>/gi, ' $1 '));
        const dates = [...flat.matchAll(new RegExp(DATE_TXT.source, 'gi'))].map(x => ({ i: x.index ?? 0, d: x[1] }));
        for (const b of blocks) {
            if (b.length < 25 || PERSON_ROLE.test(b) || (!heads.has(b) && !DATE_TXT.test(b)))
                continue;
            let d = DATE_TXT.exec(b)?.[1];
            if (!d) {
                const pos = flat.indexOf(b.replace(/\.\.\.$/, '').slice(0, 50));
                if (pos >= 0) {
                    const near = dates.map(x => ({ ...x, dist: x.i < pos ? pos - x.i : x.i - (pos + b.length) })).filter(x => x.dist >= 0).sort((a, c) => a.dist - c.dist);
                    if (near[0] && near[0].dist <= 150 && (!near[1] || near[1].dist >= near[0].dist + 60))
                        d = near[0].d;
                }
            }
            if (!d)
                continue;
            const t = Date.parse(d.replace(/(\d)(st|nd|rd|th)/, '$1'));
            if (!Number.isFinite(t) || t > Date.now() + 86400000)
                continue;
            dated_items.push({ date: new Date(t + 12 * 3600000).toISOString().slice(0, 10), text: b });
            if (dated_items.length >= 6)
                break;
        }
    }
    const lm = lastMod && Number.isFinite(Date.parse(lastMod)) ? new Date(Date.parse(lastMod)).toISOString().slice(0, 10) : undefined;
    return { dropped: droppedCounter - d0, url, kind, title, description, blocks: blocks.slice(0, 12), fetched_at, last_modified: lm, prices, certifications, job_links: jobLinks, dated_items };
}
function readFeed(xml, domain) {
    const items = [];
    const blocks = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];
    const cutoff = Date.now() - 120 * 86400000;
    for (const b of blocks.slice(0, 40)) {
        const title = clip(cleanText(decode(((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(b) || [])[1] || '').replace(/<!\[CDATA\[|\]\]>/g, ''))), 200);
        const href = ((/<link[^>]*href=["']([^"']+)["']/i.exec(b) || [])[1] || cleanText(((/<link>([\s\S]*?)<\/link>/i.exec(b) || [])[1] || '').replace(/<!\[CDATA\[|\]\]>/g, ''))).trim();
        const when = cleanText((/<(pubDate|published|updated|dc:date)>([\s\S]*?)<\/\1>/i.exec(b) || [])[2] || '');
        const t = Date.parse(when);
        if (!title || !Number.isFinite(t) || t < cutoff || t > Date.now() + 86400000)
            continue;
        let url = '';
        try {
            const u = new URL(href);
            if (sameSite(u.host, domain))
                url = u.toString();
        }
        catch { /* skip */ }
        if (!url)
            continue;
        if (PERSON_ROLE.test(title) || namesPerson(title) || INSTRUCTION.test(title) || EMAIL.test(title)) {
            droppedCounter++;
            continue;
        }
        const redacted = false;
        items.push({ title, url, outlet: domain + ' (its own feed)', date: new Date(t).toISOString().slice(0, 10), tags: tagHeadline(title), redacted, source: 'website' });
        if (items.length >= 6)
            break;
    }
    return items;
}
async function readWebsite(domain, kinds, deadline) {
    const fetched_at = nowIso();
    const origin = 'https://' + domain;
    const base = { id: 'website', name: SOURCE_NAMES.website, url: origin + '/', fetched_at };
    const rules = await robotsRules(origin, deadline);
    if (!robotsAllows(rules, '/'))
        return { status: { ...base, state: 'skipped', detail: 'robots.txt does not allow reading the home page' }, pages: [] };
    let home;
    try {
        home = await getText(origin + '/', { deadline });
        if (home.status === 403 || home.status === 503 || /<title>\s*(just a moment|attention required|access denied)/i.test(home.text.slice(0, 3000))) {
            // try www once (some sites only answer there)
            const alt = await getText('https://www.' + domain + '/', { deadline, ms: 4000 }).catch(() => null);
            if (alt && alt.status === 200 && !/<title>\s*(just a moment|attention required|access denied)/i.test(alt.text.slice(0, 3000)))
                home = alt;
            else
                return { status: { ...base, state: 'unavailable', detail: `the site blocks automated reading (HTTP ${home.status})` }, pages: [] };
        }
        if (home.status !== 200)
            return { status: { ...base, state: 'unavailable', detail: `HTTP ${home.status}` }, pages: [] };
    }
    catch (e) {
        return { status: { ...base, state: 'unavailable', detail: reason(e) }, pages: [] };
    }
    const finalHost = (() => { try {
        return new URL(home.finalUrl).host;
    }
    catch {
        return domain;
    } })();
    if (!sameSite(finalHost, domain))
        return { status: { ...base, state: 'unavailable', detail: `the home page redirects to another site (${finalHost})` }, pages: [] };
    const pages = [readPage(home.text, home.finalUrl, 'home', nowIso(), home.headers.get('last-modified') || undefined)];
    // same site links by kind
    const found = {};
    const hrefs = [...home.text.matchAll(/href=["']([^"'#]+)["']/gi)].map(x => x[1]);
    for (const h of hrefs) {
        let u;
        try {
            u = new URL(decode(h), home.finalUrl);
        }
        catch {
            continue;
        }
        if (!/^https?:$/.test(u.protocol) || !sameSite(u.host, domain) || BAD_PATH.test(u.pathname))
            continue;
        for (const [kind, re] of PAGE_KINDS)
            if (!found[kind] && re.test(u.pathname) && u.pathname.split('/').filter(Boolean).length <= 3)
                found[kind] = u.origin + u.pathname;
    }
    const wanted = kinds.slice(0, 4);
    if (wanted.filter(k => found[k]).length < Math.min(2, wanted.length) && robotsAllows(rules, '/sitemap.xml')) {
        try {
            const sm = await getText(new URL(home.finalUrl).origin + '/sitemap.xml', { deadline, accept: 'application/xml,text/xml', maxBytes: 600_000, ms: 2500 });
            if (sm.status === 200) {
                const locs = [...sm.text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map(x => decode(x[1])).slice(0, 3000);
                for (const l of locs) {
                    let u;
                    try {
                        u = new URL(l);
                    }
                    catch {
                        continue;
                    }
                    if (!sameSite(u.host, domain) || BAD_PATH.test(u.pathname) || /\.xml$/i.test(u.pathname))
                        continue;
                    for (const [kind, re] of PAGE_KINDS)
                        if (!found[kind] && re.test(u.pathname) && u.pathname.split('/').filter(Boolean).length <= 2)
                            found[kind] = u.origin + u.pathname;
                }
            }
        }
        catch { /* sitemap is optional */ }
    }
    const targets = wanted.map(k => [k, found[k] || (new URL(home.finalUrl).origin + (GUESS[k]?.[0] || '/'))]);
    const feedTag = /<link[^>]+type=["']application\/(?:rss|atom)\+xml["'][^>]*>/i.exec(home.text)?.[0] || '';
    const feedHref = (/href=["']([^"']+)["']/i.exec(feedTag) || [])[1];
    let feedDropped = 0;
    const feedP = (async () => {
        if (!feedHref)
            return [];
        try {
            const fu = new URL(decode(feedHref), home.finalUrl);
            if (!sameSite(fu.host, domain) || !robotsAllows(rules, fu.pathname))
                return [];
            const f = await getText(fu.toString(), { deadline, accept: 'application/rss+xml,application/atom+xml,text/xml', maxBytes: 800_000, ms: 4000 });
            if (f.status !== 200)
                return [];
            const d0 = droppedCounter;
            const items = readFeed(f.text, domain);
            feedDropped = droppedCounter - d0;
            return items;
        }
        catch {
            return [];
        }
    })();
    const reads = await Promise.all(targets.map(async ([kind, url]) => {
        try {
            const path = new URL(url).pathname;
            if (!robotsAllows(rules, path))
                return { kind, url, skipped: true };
            const r = await getText(url, { deadline, ms: 5000 });
            const host = new URL(r.finalUrl).host;
            if (r.status !== 200 || !sameSite(host, domain) || !/<html|<body|<p\b/i.test(r.text.slice(0, 5000)))
                return { kind, url, missing: true };
            if (new URL(r.finalUrl).pathname.replace(/\/$/, '') === '' && path !== '/')
                return { kind, url, missing: true };
            return { kind, url, page: readPage(r.text, r.finalUrl, kind, nowIso(), r.headers.get('last-modified') || undefined) };
        }
        catch {
            return { kind, url, missing: true };
        }
    }));
    const notes = [];
    for (const r of reads) {
        if ('page' in r && r.page)
            pages.push(r.page);
        else if ('skipped' in r)
            notes.push(`${r.kind} page skipped by robots.txt`);
        else
            notes.push(`no ${r.kind} page found`);
    }
    const feed = await feedP;
    if (pages[0])
        pages[0].dropped = (pages[0].dropped || 0) + feedDropped;
    return { status: { ...base, state: 'found', detail: `read ${pages.length} page${pages.length === 1 ? '' : 's'}${feed.length ? `; ${feed.length} dated item${feed.length === 1 ? '' : 's'} from its own feed` : ''}${notes.length ? '; ' + notes.join('; ') : ''}` }, pages, news: feed };
}
const WD_API = 'https://www.wikidata.org/w/api.php';
function claimVals(e, p) { return (e.claims?.[p] || []).filter(c => c.rank !== 'deprecated' && c.mainsnak.datavalue); }
const qid = (v) => (v && typeof v === 'object' && 'id' in v ? String(v.id) : '');
const wdTime = (v) => { const t = v && typeof v === 'object' ? String(v.time || '') : ''; const m = /^[+-]?(\d{4})-(\d\d)-(\d\d)/.exec(t); if (!m)
    return ''; return m[2] === '00' ? m[1] : m[3] === '00' ? `${m[1]}-${m[2]}` : `${m[1]}-${m[2]}-${m[3]}`; };
const wdQty = (v) => (v && typeof v === 'object' ? Number(v.amount) : NaN);
function hostOf(u) { try {
    return new URL(u).host.toLowerCase().replace(/^www\./, '');
}
catch {
    return '';
} }
const normName = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[.,'\u2019"()&]/g, ' ').replace(/\b(inc|incorporated|corp|corporation|co|company|ltd|limited|llc|plc|gmbh|ag|sa|sas|bv|nv|pvt|private|pte|pty|holdings?|group|technologies|technology|software|the)\b/g, ' ').replace(/\s+/g, ' ').trim();
const LEGAL_FORM = new Set(['inc', 'incorporated', 'corp', 'corporation', 'co', 'company', 'ltd', 'limited', 'llc', 'llp', 'plc', 'gmbh', 'ag', 'sa', 'sas', 'sarl', 'bv', 'nv', 'pvt', 'private', 'pte', 'pty', 'oy', 'ab', 'as', 'spa', 'srl', 'kk', 'tbk', 'pt', 'fze', 'fzco', 'fz', 'llc-fz', 'the']);
const normStrict = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[.,'’"()&/]/g, ' ').split(/\s+/).filter(w => w && !LEGAL_FORM.has(w)).join(' ');
exports.normStrict = normStrict;
async function readWikidata(name, domain, deadline) {
    const fetched_at = nowIso();
    const base = { id: 'wikidata', name: SOURCE_NAMES.wikidata, fetched_at };
    try {
        const search = await getJson(`${WD_API}?action=wbsearchentities&search=${encodeURIComponent(name || domain.split('.')[0])}&language=en&format=json&type=item&limit=7&origin=*`, deadline);
        const ids = (search.json?.search || []).map(s => s.id);
        if (!ids.length)
            return { status: { ...base, state: 'not_found', detail: `no Wikidata item named ${name || domain}` }, facts: [], candidates: [] };
        const ents = await getJson(`${WD_API}?action=wbgetentities&ids=${ids.join('|')}&props=labels|descriptions|claims|info&languages=en&format=json&origin=*`, deadline);
        const list = ids.map(id => ents.json?.entities?.[id]).filter(Boolean);
        const site = (e) => claimVals(e, 'P856').map(c => hostOf(String(c.mainsnak.datavalue?.value || '')));
        let pick;
        if (domain)
            pick = list.find(e => site(e).some(h => h === domain || h.endsWith('.' + domain) || domain.endsWith('.' + h)));
        const orgLike = (e) => claimVals(e, 'P856').length > 0 || claimVals(e, 'P452').length > 0 || claimVals(e, 'P159').length > 0;
        // candidates are companies only: never a person (instance of human, Q5), and only items with company properties
        const company = (e) => !claimVals(e, 'P31').some(c => qid(c.mainsnak.datavalue?.value) === 'Q5') && (claimVals(e, 'P452').length > 0 || claimVals(e, 'P159').length > 0 || claimVals(e, 'P749').length > 0 || claimVals(e, 'P1128').length > 0 || claimVals(e, 'P414').length > 0);
        const candidates = list.filter(company).slice(0, 4).map(e => `${cleanText(e.labels?.en?.value || e.id)} (Wikidata ${e.id}; ${clip(cleanText(e.descriptions?.en?.value || 'no description'), 80)}${site(e)[0] ? '; website ' + site(e)[0] : ''})`);
        if (!pick && !domain) {
            const exact = list.filter(e => orgLike(e) && company(e) && normName(e.labels?.en?.value || '') === normName(name));
            if (exact.length === 1)
                pick = exact[0];
            else if (exact.length > 1)
                return { status: { ...base, state: 'not_found', detail: `more than one Wikidata item named ${name}; give the company website domain to choose` }, facts: [], candidates };
        }
        if (!pick)
            return { status: { ...base, state: 'not_found', detail: domain ? `no Wikidata item lists ${domain} as its official website` : `no Wikidata company item matches ${name} exactly; give the company website domain to pick the right one` }, facts: [], candidates };
        const e = pick;
        const url = `https://www.wikidata.org/wiki/${e.id}`;
        const as_of = e.modified ? (0, exports.dayOf)(e.modified) : undefined;
        const refIds = new Set();
        for (const p of ['P31', 'P452', 'P17', 'P159', 'P749', 'P355', 'P414', 'P1454', 'P127'])
            for (const c of claimVals(e, p)) {
                const q = qid(c.mainsnak.datavalue?.value);
                if (q)
                    refIds.add(q);
            }
        for (const c of claimVals(e, 'P2139')) {
            const u = String(c.mainsnak.datavalue?.value?.unit || '');
            const q = /Q\d+$/.exec(u)?.[0];
            if (q)
                refIds.add(q);
        }
        const labels = {};
        const idList = [...refIds].slice(0, 50);
        if (idList.length) {
            const lab = await getJson(`${WD_API}?action=wbgetentities&ids=${idList.join('|')}&props=labels|claims&languages=en&format=json&origin=*`, deadline).catch(() => ({ status: 0, json: null }));
            for (const [id, ent] of Object.entries(lab.json?.entities || {})) {
                labels[id] = ent.labels?.en?.value || id;
                // a person never appears: owners or parents that are humans (P31 = Q5) are left out
                if (claimVals(ent, 'P31').some(c => qid(c.mainsnak.datavalue?.value) === 'Q5'))
                    labels[id] = '';
            }
        }
        const L = (p, max = 3) => claimVals(e, p).map(c => labels[qid(c.mainsnak.datavalue?.value)]).filter(Boolean).slice(0, max);
        const facts = [];
        const add = (field, value, asOf) => { if (value)
            facts.push({ field, value, source: 'wikidata', source_name: SOURCE_NAMES.wikidata, source_url: url, fetched_at, as_of: asOf || as_of }); };
        add('Name in Wikidata', `${e.labels?.en?.value || e.id}${e.descriptions?.en?.value ? ': ' + clip(cleanText(e.descriptions.en.value), 120) : ''}`);
        add('Industry', L('P452').join(', '));
        add('Country', L('P17', 1).join(''));
        add('Headquarters (city)', L('P159', 1).join(''));
        const inc = claimVals(e, 'P571').map(c => wdTime(c.mainsnak.datavalue?.value)).filter(Boolean)[0];
        add('Founded', inc || '');
        add('Parent organisation', L('P749', 2).join(', '));
        const subs = L('P355', 15);
        if (subs.length)
            add('Subsidiaries listed', `${subs.length}${claimVals(e, 'P355').length > 15 ? '+' : ''}: ${subs.join(', ')}`);
        const live = (c) => !c.qualifiers?.P582?.length;
        const ex = claimVals(e, 'P414').filter(live).map(c => { const t = c.qualifiers?.P249?.[0]?.datavalue?.value; return `${labels[qid(c.mainsnak.datavalue?.value)] || ''}${t ? ' (' + String(t) + ')' : ''}`; }).filter(x => x.trim()).slice(0, 2);
        add('Stock exchange listing', ex.join(', '));
        // only a US exchange ticker is used to find SEC filings; a London or Mumbai ticker can belong to another US company
        const ticker = claimVals(e, 'P414').filter(live).filter(c => /new york stock exchange|nasdaq|nyse/i.test(labels[qid(c.mainsnak.datavalue?.value)] || '')).map(c => c.qualifiers?.P249?.[0]?.datavalue?.value).filter(Boolean).map(String)[0];
        const pit = (c) => wdTime(c.qualifiers?.P585?.[0]?.datavalue?.value);
        const latest = (p) => claimVals(e, p).map(c => ({ c, t: pit(c) })).sort((a, b) => (b.t || '').localeCompare(a.t || ''))[0];
        const emp = latest('P1128');
        // a count with no point in time is not shown: an undated number reads as current when it may be years old
        if (emp && emp.t) {
            const n = wdQty(emp.c.mainsnak.datavalue?.value);
            if (Number.isFinite(n))
                add('Employees (reported)', `${n.toLocaleString('en-US')} as of ${emp.t}`, emp.t);
        }
        const rev = latest('P2139');
        if (rev && rev.t) {
            const v = rev.c.mainsnak.datavalue?.value;
            const n = Number(v?.amount);
            const unit = labels[/Q\d+$/.exec(String(v?.unit || ''))?.[0] || ''] || '(currency not given in the label lookup)';
            if (Number.isFinite(n))
                add('Revenue (reported)', `${n.toLocaleString('en-US')} ${unit}${rev.t ? ' for ' + rev.t : ' (no date given in Wikidata)'}`.trim(), rev.t || as_of);
        }
        const website = claimVals(e, 'P856').map(c => String(c.mainsnak.datavalue?.value || ''))[0];
        add('Official website', website || '');
        const cik = claimVals(e, 'P5531').map(c => String(c.mainsnak.datavalue?.value || ''))[0];
        const lei = claimVals(e, 'P1278').map(c => String(c.mainsnak.datavalue?.value || ''))[0];
        return { status: { ...base, state: 'found', detail: `matched ${e.id}${domain ? ' by official website' : ' by exact name'}; item last edited ${as_of || 'date not given'}`, url }, facts, cik, lei, country: L('P17', 1)[0], industry: L('P452', 1)[0], website, ticker, candidates: [], by: domain ? 'website' : 'name', city: L('P159', 1)[0], label: e.labels?.en?.value || '' };
    }
    catch (err) {
        return { status: { ...base, state: 'unavailable', detail: reason(err) }, facts: [], candidates: [] };
    }
}
async function readGleif(name, lei, country, deadline, wdBy = '') {
    const fetched_at = nowIso();
    const base = { id: 'gleif', name: SOURCE_NAMES.gleif, fetched_at };
    try {
        let recs = [];
        if (lei) {
            const r = await getJson(`https://api.gleif.org/api/v1/lei-records/${encodeURIComponent(lei)}`, deadline);
            if (r.json?.data)
                recs = [r.json.data];
        }
        if (!recs.length && name) {
            const r = await getJson(`https://api.gleif.org/api/v1/lei-records?filter[fulltext]=${encodeURIComponent(name)}&page[size]=10`, deadline);
            recs = (r.json?.data || []).filter(x => (0, exports.normStrict)(x.attributes.entity.legalName.name) === (0, exports.normStrict)(name) || (wdBy === 'website' && normName(x.attributes.entity.legalName.name) === normName(name)));
        }
        if (!recs.length)
            return { status: { ...base, state: 'not_found', detail: lei ? `LEI ${lei} not returned` : `no legal entity record whose legal name matches ${name}` }, facts: [] };
        const active = recs.filter(r => (r.attributes.entity.status || '').toUpperCase() === 'ACTIVE');
        const pool = active.length ? active : recs;
        const iso2 = country ? COUNTRY_ISO[country.toLowerCase()] : undefined;
        const inCountry = iso2 ? pool.filter(r => r.attributes.entity.headquartersAddress?.country === iso2 || r.attributes.entity.legalAddress?.country === iso2) : [];
        // a name match is never used on its own. It needs a tie: the LEI listed in Wikidata, or exactly one match in the
        // country of a Wikidata item that was itself matched by the company's own website domain.
        const pick = lei ? pool[0] : wdBy === 'website' && inCountry.length === 1 ? inCountry[0] : undefined;
        if (!pick && wdBy !== 'website')
            return { status: { ...base, state: 'not_found', detail: `${pool.length} legal entit${pool.length === 1 ? 'y has' : 'ies have'} a name like ${name}, but nothing ties ${pool.length === 1 ? 'it' : 'them'} to this company (no LEI in Wikidata, no Wikidata item matched by the website domain), so none is used` }, facts: [] };
        if (!pick)
            return { status: { ...base, state: 'not_found', detail: `${pool.length} legal entit${pool.length === 1 ? 'y is' : 'ies are'} named ${name}${iso2 ? ` but ${inCountry.length === 0 ? 'none' : inCountry.length} in ${iso2}` : ' and the country is not known'}; not matched, to avoid the wrong company` }, facts: [] };
        const a = pick.attributes;
        const url = `https://search.gleif.org/#/record/${a.lei}`;
        const as_of = a.registration.lastUpdateDate ? (0, exports.dayOf)(a.registration.lastUpdateDate) : undefined;
        const facts = [];
        const add = (field, value) => { if (value)
            facts.push({ field, value, source: 'gleif', source_name: SOURCE_NAMES.gleif, source_url: url, fetched_at, as_of }); };
        add('Legal entity', `${cleanText(a.entity.legalName.name)} (LEI ${a.lei})`);
        add('Legal jurisdiction', a.entity.jurisdiction || '');
        const hq = a.entity.headquartersAddress || a.entity.legalAddress;
        add('Registered headquarters (city, country)', [hq?.city, hq?.country].filter(Boolean).join(', '));
        add('Entity status', `${a.entity.status || 'not given'}; LEI registration ${a.registration.status || 'not given'}${a.registration.initialRegistrationDate ? ', first registered ' + (0, exports.dayOf)(a.registration.initialRegistrationDate) : ''}`);
        const others = recs.length - 1;
        return { status: { ...base, state: 'found', detail: `matched LEI ${a.lei}${lei ? ' (the LEI listed in Wikidata)' : ` by legal name and country ${iso2}, the country of the Wikidata item matched by the website`}${others > 0 ? `; ${others} other entit${others === 1 ? 'y has' : 'ies have'} the same name` : ''}; record updated ${as_of || 'date not given'}`, url }, facts };
    }
    catch (err) {
        return { status: { ...base, state: 'unavailable', detail: reason(err) }, facts: [] };
    }
}
const COUNTRY_ISO = { 'united states': 'US', 'united states of america': 'US', 'india': 'IN', 'united kingdom': 'GB', 'germany': 'DE', 'france': 'FR', 'singapore': 'SG', 'united arab emirates': 'AE', 'saudi arabia': 'SA', 'australia': 'AU', 'canada': 'CA', 'japan': 'JP', 'netherlands': 'NL', 'sweden': 'SE', 'switzerland': 'CH', 'spain': 'ES', 'italy': 'IT', 'ireland': 'IE', 'israel': 'IL', 'indonesia': 'ID', 'malaysia': 'MY', 'philippines': 'PH', 'vietnam': 'VN', 'thailand': 'TH', 'brazil': 'BR', 'mexico': 'MX', 'south africa': 'ZA', 'nigeria': 'NG', 'kenya': 'KE', 'egypt': 'EG', 'qatar': 'QA', 'denmark': 'DK', 'norway': 'NO', 'finland': 'FI', 'belgium': 'BE', 'austria': 'AT', 'poland': 'PL', 'new zealand': 'NZ', 'south korea': 'KR', 'china': 'CN', 'hong kong': 'HK', 'luxembourg': 'LU' };
// ---------- GDELT ----------
const TAGS = [
    ['funding', /\b(raises?|raised|funding|series [a-h]\b|investment round|valuation|ipo|listing|seed round)\b/i],
    ['acquisition', /\b(acquires?|acquired|acquisition|merger|merges?|buys|to buy|takeover)\b/i],
    ['leadership change', /\b(appoints?|appointed|names new|steps? down|resigns?|new (ceo|cfo|cto|chief)|hires? .* as)\b/i],
    ['layoffs or restructuring', /\b(layoffs?|lays? off|job cuts?|cuts? jobs|restructur\w*|downsiz\w*|redundanc\w*)\b/i],
    ['expansion', /\b(expands?|expansion|opens? (new )?(office|hub|centre|center)|enters?|launch(es|ed)? in)\b/i],
    ['partnership', /\b(partners? with|partnership|alliance|teams up|collaborat\w*)\b/i],
    ['product launch', /\b(launch(es|ed)?|unveils?|introduces?|rolls? out|announces? new)\b/i],
    ['results', /\b(results|revenue|earnings|quarter|q[1-4]|profit|loss|guidance)\b/i],
    ['regulation', /\b(regulat\w*|fine[sd]?|penalt\w*|lawsuit|sued|probe|investigation|compliance|antitrust|sanction\w*)\b/i],
    ['outage or breach', /\b(outage|breach|hack(ed)?|cyber ?attack|ransomware|data leak|vulnerabilit\w*|downtime)\b/i],
];
function tagHeadline(t) { return TAGS.filter(([, re]) => re.test(t)).map(([k]) => k); }
let lastGdelt = 0;
async function readGdelt(name, deadline) {
    const fetched_at = nowIso();
    const q = `"${name.replace(/"/g, '')}" sourcelang:english`;
    const url = `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(q)}&mode=artlist&format=json&maxrecords=25&timespan=90d&sort=datedesc`;
    const base = { id: 'gdelt', name: SOURCE_NAMES.gdelt, fetched_at, url: `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(q)}&mode=artlist&timespan=90d&sort=datedesc` };
    if (!name || name.replace(/[^a-z0-9]/gi, '').length < 3)
        return { status: { ...base, state: 'skipped', detail: 'company name too short to search news safely' }, news: [] };
    // GDELT asks for at most one request every 5 seconds
    const wait = 5000 - (Date.now() - lastGdelt);
    if (wait > 0 && wait > deadline.left() - 2000)
        return { status: { ...base, state: 'unavailable', detail: 'GDELT allows one request every 5 seconds; try again shortly' }, news: [] };
    if (wait > 0)
        await new Promise(r => setTimeout(r, wait));
    lastGdelt = Date.now();
    try {
        const r = await getText(url, { deadline, accept: 'application/json', maxBytes: 2_000_000, ms: Math.min(5000, deadline.left()) });
        if (r.status === 429)
            return { status: { ...base, state: 'unavailable', detail: 'GDELT rate limit reached (HTTP 429)' }, news: [] };
        if (r.status !== 200)
            return { status: { ...base, state: 'unavailable', detail: `HTTP ${r.status}` }, news: [] };
        let j = {};
        try {
            j = JSON.parse(r.text);
        }
        catch {
            return { status: { ...base, state: 'unavailable', detail: 'GDELT answered with an error message, not data' }, news: [] };
        }
        const nameRe = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        const seen = new Set();
        const news = [];
        for (const a of j.articles || []) {
            const title = clip(cleanText(a.title || ''), 200);
            if (!title || !nameRe.test(title))
                continue;
            const key = title.toLowerCase().slice(0, 60);
            if (seen.has(key))
                continue;
            seen.add(key);
            const d = /^(\d{4})(\d\d)(\d\d)/.exec(a.seendate || '');
            const tags = tagHeadline(title);
            const redacted = PERSON_ROLE.test(title) || INSTRUCTION.test(title) || EMAIL.test(title);
            news.push({ title: redacted ? 'Headline names a person, so it is not shown here; open the link to read it' : title, url: a.url, outlet: a.domain, date: d ? `${d[1]}-${d[2]}-${d[3]}` : '', tags, redacted, source: 'gdelt' });
            if (news.length >= 8)
                break;
        }
        return { status: { ...base, state: news.length ? 'found' : 'not_found', detail: news.length ? `${news.length} headline${news.length === 1 ? '' : 's'} naming ${name} in the last 90 days` : `no English headline naming ${name} in the last 90 days` }, news };
    }
    catch (err) {
        return { status: { ...base, state: 'unavailable', detail: reason(err) }, news: [] };
    }
}
// ---------- SEC EDGAR ----------
let tickerCache = null;
async function secTickers(deadline) {
    if (tickerCache && Date.now() - tickerCache.at < 6 * 3600 * 1000)
        return tickerCache.rows;
    const r = await getJson('https://www.sec.gov/files/company_tickers.json', deadline, SEC_UA);
    if (!r.json)
        throw new Error(r.status === 403 ? 'SEC refused the request (HTTP 403)' : `HTTP ${r.status}`);
    tickerCache = { at: Date.now(), rows: Object.values(r.json).map(x => ({ cik: String(x.cik_str), ticker: x.ticker, title: x.title })) };
    return tickerCache.rows;
}
async function readSec(name, cikIn, ticker, deadline, domain = '', wdBy = '', wdCity = '') {
    const fetched_at = nowIso();
    const base = { id: 'sec', name: SOURCE_NAMES.sec, fetched_at };
    try {
        let cik = cikIn ? cikIn.replace(/^0+/, '') : '';
        let nameOnly = false;
        let secCand = [];
        let tie = '';
        if (!cik) {
            const rows = await secTickers(deadline);
            const byT = ticker ? rows.find(r => r.ticker.toUpperCase() === ticker.toUpperCase()) : undefined;
            const n = (0, exports.normStrict)(name);
            const uniq = (xs) => [...new Map(xs.map(x => [x.cik, x])).values()];
            const byN = uniq(rows.filter(r => (0, exports.normStrict)(r.title) === n));
            const byP = n.length >= 3 ? uniq(rows.filter(r => (0, exports.normStrict)(r.title).startsWith(n + ' '))) : [];
            const pool = byN.length ? byN : byP;
            const cands = pool.slice(0, 4).map(r => `${cleanText(r.title)} (SEC CIK ${r.cik}, ticker ${r.ticker})`);
            if (!byT && pool.length > 1)
                return { status: { ...base, state: 'not_found', detail: `more than one SEC registrant has a name starting ${name}: ${cands.join('; ')}; none is used without the domain or ticker` }, facts: [], filings: [], candidates: cands };
            const hit = byT || pool[0];
            if (hit && !byT)
                nameOnly = true;
            if (!hit)
                return { status: { ...base, state: 'not_found', detail: `no exact name match in the SEC EDGAR company list for ${name}${ticker ? ` or ticker ${ticker}` : ''} (EDGAR lists US listed and US registered companies; give the ticker if it is listed)` }, facts: [], filings: [] };
            cik = hit.cik;
            if (nameOnly)
                secCand = cands;
        }
        const c10 = cik.padStart(10, '0');
        const subUrl = `https://data.sec.gov/submissions/CIK${c10}.json`;
        const concepts = ['Revenues', 'RevenueFromContractWithCustomerExcludingAssessedTax', 'SellingGeneralAndAdministrativeExpense', 'OperatingIncomeLoss'];
        const [sub, ...con] = await Promise.all([
            getJson(subUrl, deadline, SEC_UA),
            ...concepts.map(k => getJson(`https://data.sec.gov/api/xbrl/companyconcept/CIK${c10}/us-gaap/${k}.json`, deadline, SEC_UA).catch(() => ({ status: 0, json: null }))),
        ]);
        if (!sub.json)
            return { status: { ...base, state: 'unavailable', detail: sub.status === 403 ? 'SEC refused the request (HTTP 403)' : `HTTP ${sub.status}` }, facts: [], filings: [] };
        const s = sub.json;
        if (nameOnly) {
            const site = normaliseDomain(String(s.website || ''));
            const siteOk = Boolean(domain && site && (site === domain || site.endsWith('.' + domain) || domain.endsWith('.' + site)));
            // or: its business address city equals the headquarters city of the Wikidata item matched by the company's own website
            const city = (x) => plain(x).replace(/\bcity\b/g, '').replace(/[^a-z]/g, '');
            const secCity = s.addresses?.business?.city || '';
            const cityOk = wdBy === 'website' && Boolean(wdCity) && Boolean(secCity) && city(wdCity) === city(secCity);
            tie = siteOk ? 'the website listed in EDGAR' : 'the same headquarters city as the Wikidata item matched by the website';
            if (!siteOk && !cityOk) {
                return { status: { ...base, state: 'not_found', detail: `an SEC registrant named ${cleanText(s.name)} (CIK ${cik}${secCity ? ', business address ' + cleanText(secCity) : ''}) has a matching name, but nothing ties it to ${domain || name} (no matching website, ticker, Wikidata CIK or headquarters city), so it is not used` }, facts: [], filings: [], candidates: secCand };
            }
        }
        const browse = `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${c10}`;
        const facts = [];
        const add = (field, value, as_of, url = browse) => { if (value)
            facts.push({ field, value, source: 'sec', source_name: SOURCE_NAMES.sec, source_url: url, fetched_at, as_of }); };
        add('SEC registrant', `${cleanText(s.name)} (CIK ${cik})${s.sicDescription ? ', SIC: ' + s.sicDescription : ''}`);
        const fye = s.fiscalYearEnd && /^\d{4}$/.test(s.fiscalYearEnd) ? s.fiscalYearEnd : undefined;
        if (fye)
            add('Fiscal year ends', `${MONTHS[Number(fye.slice(0, 2)) - 1]} ${Number(fye.slice(2))}`);
        const rec = s.filings?.recent;
        const filings = [];
        if (rec) {
            for (let i = 0; i < rec.form.length && filings.length < 8; i++) {
                if (!/^(10-K|10-Q|8-K|20-F|6-K|S-1|DEF 14A)$/.test(rec.form[i]))
                    continue;
                const acc = rec.accessionNumber[i].replace(/-/g, '');
                filings.push({ form: rec.form[i], date: rec.filingDate[i], items: rec.items?.[i] || '', url: `https://www.sec.gov/Archives/edgar/data/${cik}/${acc}/${rec.primaryDocument[i]}` });
            }
            const k = rec.form.findIndex(f => f === '10-K' || f === '20-F');
            if (k >= 0)
                add('Latest annual report', `${rec.form[k]} filed ${rec.filingDate[k]}`, rec.filingDate[k]);
        }
        const annual = (u) => (u || []).filter(x => (x.form === '10-K' || x.form === '20-F') && x.fp === 'FY' && x.start && (Date.parse(x.end) - Date.parse(x.start)) > 300 * 86400000).sort((a, b) => b.end.localeCompare(a.end) || b.filed.localeCompare(a.filed));
        const conceptUrl = (k) => `https://data.sec.gov/api/xbrl/companyconcept/CIK${c10}/us-gaap/${k}.json`;
        const revRows = [...annual(con[0].json?.units?.USD), ...annual(con[1].json?.units?.USD)].sort((a, b) => b.end.localeCompare(a.end));
        const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
        if (revRows[0]) {
            const r0 = revRows[0];
            const prior = revRows.find(r => r.end.slice(0, 4) === String(Number(r0.end.slice(0, 4)) - 1));
            const growth = prior && prior.val > 0 ? ` (prior year ${money(prior.val)}, change ${(((r0.val - prior.val) / prior.val) * 100).toFixed(1)}%)` : '';
            add('Annual revenue (filed)', `${money(r0.val)} for the year ended ${r0.end}, ${r0.form} filed ${r0.filed}${growth}`, r0.filed, conceptUrl(con[0].json && annual(con[0].json.units?.USD)[0]?.end === r0.end ? concepts[0] : concepts[1]));
        }
        const sga = annual(con[2].json?.units?.USD)[0];
        if (sga)
            add('Selling, general and administrative expense (filed)', `${money(sga.val)} for the year ended ${sga.end}, ${sga.form} filed ${sga.filed}`, sga.filed, conceptUrl(concepts[2]));
        const op = annual(con[3].json?.units?.USD)[0];
        if (op)
            add('Operating income or loss (filed)', `${money(op.val)} for the year ended ${op.end}, ${op.form} filed ${op.filed}`, op.filed, conceptUrl(concepts[3]));
        const last = rec?.filingDate?.[0];
        if (last && Date.now() - Date.parse(last) > 540 * 86400000)
            add('SEC filing activity', `last filing on ${last}; nothing filed since, so it may no longer be a listed or reporting company`, last);
        return { status: { ...base, state: 'found', detail: `CIK ${cik}${nameOnly ? ' (name match tied by ' + tie + ')' : ticker ? ' (by ticker ' + ticker.toUpperCase() + ')' : ' (CIK listed in Wikidata)'}; ${filings.length} recent filings listed`, url: browse }, facts, filings, fye };
    }
    catch (err) {
        const m = err instanceof Error ? err.message : '';
        return { status: { ...base, state: 'unavailable', detail: /SEC refused|HTTP/.test(m) ? m : reason(err) }, facts: [], filings: [] };
    }
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
exports.SEC_8K_ITEMS = { '1.01': 'material agreement signed', '1.02': 'material agreement ended', '2.01': 'acquisition or disposal completed', '2.02': 'results announced', '2.05': 'exit or restructuring costs', '2.06': 'material impairment', '5.02': 'change in directors or officers', '5.07': 'shareholder vote', '7.01': 'Regulation FD disclosure', '8.01': 'other events', '9.01': 'financial statements and exhibits', '1.05': 'material cybersecurity incident' };
// ---------- orchestrator ----------
const cache = new Map();
const GENERIC_NAME = /\b(unnamed|anonymous|undisclosed|confidential|series [a-f]|startup|start-up|scale-?up|prospect)\b|^(a|an|some|our|their|one)\s/i;
async function companyLookup(req) {
    const name = cleanText(String(req.name || '')).slice(0, 120);
    let domain = normaliseDomain(String(req.domain || ''));
    const pages = req.pages && req.pages.length ? req.pages : ['about', 'newsroom', 'careers', 'security'];
    const key = JSON.stringify([name.toLowerCase(), domain, pages, req.ticker || '']);
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_MS)
        return hit.value;
    if (globalThis.HELIX_LOOKUP_OFF) {
        const at = nowIso();
        return { query: { name, domain }, started_at: at, sources: ['website', 'wikidata', 'gleif', 'sec'].map(id => ({ id, name: SOURCE_NAMES[id], state: 'skipped', detail: 'lookups are off in this offline test run', fetched_at: at })), facts: [], pages: [], news: [], filings: [], candidates: [], dropped_blocks: 0 };
    }
    if (!domain && (!name || GENERIC_NAME.test(name))) {
        const at = nowIso();
        const detail = name ? 'the name given describes a company but does not name one; give the company name or its website domain' : 'no company name or domain given';
        return { query: { name, domain }, started_at: at, sources: ['website', 'wikidata', 'gleif', 'sec'].map(id => ({ id, name: SOURCE_NAMES[id], state: 'skipped', detail, fetched_at: at })), facts: [], pages: [], news: [], filings: [], candidates: [], dropped_blocks: 0 };
    }
    droppedCounter = 0;
    const deadline = new Deadline(TOTAL_MS);
    const started_at = nowIso();
    // Every source starts at once so the total time is the slowest source, not the sum. Wikidata can add the domain,
    // the SEC CIK and the LEI; those are used when they arrive in time.
    const wdP = readWikidata(name, domain, deadline);
    let siteP = domain ? readWebsite(domain, pages, deadline) : null;
    if (req.sec !== false)
        secTickers(deadline).catch(() => null);
    const wd = await wdP;
    if (!domain && wd.website) {
        domain = normaliseDomain(wd.website);
        if (domain)
            siteP = readWebsite(domain, pages, deadline);
    }
    const label = name || (wd.facts[0]?.value || '').split(':')[0];
    const wdBy = wd.status.state === 'found' ? wd.by || '' : '';
    const gleifP = label || wd.lei ? readGleif(label, wd.lei, wd.country, deadline, wdBy) : null;
    const secP = req.sec !== false && (label || wd.cik) ? readSec(label, wd.cik, req.ticker || wd.ticker, deadline, domain, wdBy, wd.city || '') : null;
    const [site, gleif, sec] = await Promise.all([
        siteP ?? Promise.resolve({ status: { id: 'website', name: SOURCE_NAMES.website, state: 'skipped', detail: req.domain ? 'the domain given is not a public website name (IP addresses, local and internal names are never fetched)' : 'no website domain given and none found in Wikidata', fetched_at: nowIso() }, pages: [] }),
        gleifP ?? Promise.resolve({ status: { id: 'gleif', name: SOURCE_NAMES.gleif, state: 'skipped', detail: 'no company name to search', fetched_at: nowIso() }, facts: [] }),
        secP ?? Promise.resolve(null),
    ]);
    const sources = [site.status, wd.status, gleif.status];
    if (sec)
        sources.push(sec.status);
    const news = [...(site.news || [])].sort((a, b) => b.date.localeCompare(a.date));
    const facts = [...wd.facts, ...gleif.facts, ...(sec?.facts || [])];
    const result = { query: { name, domain }, started_at, sources, facts, pages: site.pages, news, filings: sec?.filings || [], country: wd.country, industry: wd.industry, candidates: [...wd.candidates, ...(sec?.candidates || [])], dropped_blocks: site.pages.reduce((n, p) => n + (p.dropped || 0), 0) };
    // a bare name with no domain that matches nothing for sure but has candidates: the tool asks which one is meant
    const secCands = sec?.candidates || [];
    result.ambiguous = !req.domain && sec?.status.state !== 'found' && (secCands.length > 0 || (wd.status.state !== 'found' && result.candidates.length > 0));
    if (result.ambiguous && wd.status.state === 'found')
        result.candidates.unshift(`${cleanText(wd.label || label)} (Wikidata ${(wd.status.url || '').split('/').pop()}${wd.website ? '; website ' + normaliseDomain(wd.website) : ''})`);
    // a lookup that hit a timeout is not cached, so the next call tries again
    if (!sources.some(s => s.state === 'unavailable' && /timed out|budget/.test(s.detail)))
        cache.set(key, { at: Date.now(), value: result });
    if (cache.size > 200) {
        const first = cache.keys().next().value;
        if (first !== undefined)
            cache.delete(first);
    }
    return result;
}
function foundCount(r) { return r.sources.filter(s => s.state === 'found').length; }
//# sourceMappingURL=lookup.js.map