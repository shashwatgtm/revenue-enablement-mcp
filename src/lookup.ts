// Company lookup layer (4 Dec 2026 uniqueness rebuild, SPEC-REVENUE.md section 1).
// Every kept tool calls companyLookup() on every run. Free public sources only, no keys:
//   the company's own website pages and its own news feed (robots.txt respected), Wikidata, GLEIF and SEC EDGAR (US filers).
//   GDELT was dropped on 4 Dec 2026 round 2: it timed out on 24 of 24 calls from Netlify.
// Company facts only. No personal data: no people pages, no contact data, headlines that name a person are not shown.
// Fetched text is untrusted data. It is cleaned, clipped, escaped by the caller, and never read as instructions.
// Nothing is stored apart from a 10 minute in memory cache per instance (no disk, no user data).

export type SourceId = 'website' | 'wikidata' | 'gleif' | 'gdelt' | 'sec' | 'jobs' | 'github' | 'register' | 'wikipedia';
export type SourceState = 'found' | 'not_found' | 'unavailable' | 'skipped';
export interface SourceStatus { id: SourceId; name: string; state: SourceState; detail: string; url?: string; fetched_at: string; }
export interface Fact { field: string; value: string; source: SourceId; source_name: string; source_url: string; fetched_at: string; as_of?: string; }
export interface PageRead { listing?: { exchange: string; ticker: string; text: string }[]; calendar?: { date: string; text: string }[]; ext?: string[]; boards?: string[]; gh?: string[]; legal?: string[]; text?: string; dropped?: number; url: string; kind: string; title: string; description: string; blocks: string[]; fetched_at: string; last_modified?: string; prices: string[]; certifications: string[]; job_links: number; dated_items: { date: string; text: string }[]; }
export interface NewsItem { title: string; url: string; outlet: string; date: string; tags: string[]; redacted: boolean; source: SourceId; }
export interface LookupResult {
  query: { name: string; domain: string };
  started_at: string;
  sources: SourceStatus[];
  facts: Fact[];
  pages: PageRead[];
  news: NewsItem[];
  filings: { form: string; date: string; items: string; url: string; summary?: string; summaryItem?: string }[];
  exchange?: { name: string; url: string; items: { date: string; title: string }[] };
  country?: string;
  industry?: string;
  candidates: string[];
  dropped_blocks: number;
  ambiguous?: boolean;
  jobs?: JobsRead;
  github?: GithubRead;
  cands?: Cand[];
  assumed?: string;
  alternates?: LookupResult[];
  fit?: number;
}

const UA = 'HelixGTMResearch/1.0 (+https://gtmhelix.com/bot)';
export const SEC_UA = 'Helix GTM Consulting research tools (https://gtmhelix.com)';
const PER_SOURCE_MS = 5000;
const TOTAL_MS = 7500;
const MAX_PAGE_BYTES = 1_000_000;
const CACHE_MS = 10 * 60 * 1000;

export const SOURCE_NAMES: Record<SourceId, string> = {
  website: "Company's own website",
  wikidata: 'Wikidata',
  gleif: 'GLEIF legal entity register',
  gdelt: 'GDELT news index (last 90 days)',
  sec: 'SEC EDGAR filings',
  jobs: 'Public job board (Greenhouse, Lever, Ashby, Workable or SmartRecruiters)',
  github: 'GitHub organisation (public repositories)',
  register: 'National company register (France: recherche-entreprises.api.gouv.fr)',
  wikipedia: 'Wikipedia article (infobox and opening paragraph)',
};

const nowIso = () => new Date().toISOString();
export const dayOf = (iso: string) => iso.slice(0, 10);

// ---------- fetch helpers ----------
// many hosts are resolved at once; the default four resolver threads queue them (seen locally on Windows)
if (typeof process !== 'undefined' && process.env && !process.env.UV_THREADPOOL_SIZE) process.env.UV_THREADPOOL_SIZE = '16';
export class Deadline { end: number; constructor(ms: number) { this.end = Date.now() + ms; } left() { return Math.max(0, this.end - Date.now()); } }

// Fixed public APIs are fetched as is. Any other host (a company website the user named) must resolve to public
// addresses only, and redirects are followed by hand so they cannot leave the company's own site.
const API_HOST = /(^|\.)(wikidata\.org|gleif\.org|sec\.gov|gdeltproject\.org|boards-api\.greenhouse\.io|api\.lever\.co|api\.ashbyhq\.com|apply\.workable\.com|myworkdayjobs\.com|api\.smartrecruiters\.com|api\.github\.com|recherche-entreprises\.api\.gouv\.fr|en\.wikipedia\.org)$/i;
export function privateIp(ip: string): boolean {
  const v = ip.toLowerCase().replace(/^::ffff:/, '');
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(v);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  return v === '::' || v === '::1' || /^f[cd]/.test(v) || /^fe[89ab]/.test(v) || !v.includes(':');
}
const hostOk = new Map<string, boolean>();
const hostFlight = new Map<string, Promise<boolean>>();
async function publicHost(host: string): Promise<boolean> {
  const h = host.toLowerCase();
  if (hostOk.has(h)) return hostOk.get(h) as boolean;
  if (!hostFlight.has(h)) hostFlight.set(h, (async () => {
    let ok = false;
    try {
      const dns = await import('node:dns/promises');
      const addrs = await dns.lookup(h, { all: true });
      ok = addrs.length > 0 && addrs.every(a => !privateIp(a.address));
    } catch { ok = false; }
    hostOk.set(h, ok);
    hostFlight.delete(h);
    return ok;
  })());
  return hostFlight.get(h) as Promise<boolean>;
}
export async function getText(url: string, opts: { ua?: string; deadline: Deadline; accept?: string; maxBytes?: number; ms?: number }): Promise<{ status: number; text: string; headers: Headers; finalUrl: string }> {
  // round 5: a 202 or 429 answer is retried once after a short wait, then reported as it is
  const first = await getTextOnce(url, opts);
  if ((first.status === 202 || first.status === 429) && opts.deadline.left() > 1800) {
    const ra = Number(first.headers.get('retry-after'));
    await new Promise(ok => setTimeout(ok, Number.isFinite(ra) && ra > 0 && ra <= 2 ? ra * 1000 : 700));
    const second = await getTextOnce(url, opts).catch(() => first);
    return second.status === 202 || second.status === 429 ? { ...second, headers: second.headers, retried: true } as typeof second : second;
  }
  return first;
}
async function getTextOnce(url: string, opts: { ua?: string; deadline: Deadline; accept?: string; maxBytes?: number; ms?: number }): Promise<{ status: number; text: string; headers: Headers; finalUrl: string }> {
  const ms = Math.min(opts.ms ?? PER_SOURCE_MS, opts.deadline.left());
  if (ms < 300) throw new Error('time budget used up');
  const headers = { 'user-agent': opts.ua ?? UA, accept: opts.accept ?? 'text/html,application/json;q=0.9,*/*;q=0.5' };
  const signal = AbortSignal.timeout(ms);
  let res!: Response;
  let cur = url;
  if (API_HOST.test(new URL(url).hostname)) res = await fetch(url, { headers, redirect: 'follow', signal });
  else {
    const site = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
    for (let hop = 0; ; hop++) {
      const u = new URL(cur);
      if (!/^https?:$/.test(u.protocol) || normaliseDomain(u.hostname) === '' || !sameSite(u.hostname, site) || !(await publicHost(u.hostname))) throw new Error('blocked host');
      res = await fetch(cur, { headers, redirect: 'manual', signal });
      const loc = res.headers.get('location');
      if (res.status >= 300 && res.status < 400 && loc) {
        if (hop >= 4) throw new Error('too many redirects');
        try { await res.body?.cancel(); } catch { /* ignore */ }
        cur = new URL(loc, cur).toString();
        continue;
      }
      break;
    }
  }
  const max = opts.maxBytes ?? MAX_PAGE_BYTES;
  let text = '';
  if (res.body) {
    const reader = (res.body as ReadableStream<Uint8Array>).getReader();
    const decoder = new TextDecoder();
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      text += decoder.decode(value, { stream: true });
      if (size > max) { try { await reader.cancel(); } catch { /* ignore */ } break; }
    }
    text += decoder.decode();
  }
  return { status: res.status, text, headers: res.headers, finalUrl: res.url || cur };
}

export async function getJson<T>(url: string, deadline: Deadline, ua?: string, ms?: number): Promise<{ status: number; json: T | null }> {
  const r = await getText(url, { deadline, ua, accept: 'application/json', maxBytes: 8_000_000, ms });
  if (r.status !== 200) return { status: r.status, json: null };
  try { return { status: 200, json: JSON.parse(r.text) as T }; } catch { return { status: 200, json: null }; }
}

export function reason(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  if (/abort|timeout/i.test(m)) return 'timed out';
  if (/budget/i.test(m)) return 'time budget used up';
  if (/blocked host/i.test(m)) return 'not read: the address is private, not a public website, or redirects to another site';
  if (/redirects/i.test(m)) return 'too many redirects';
  return 'network error';
}

// ---------- text cleaning (untrusted page text) ----------
const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: ', ', mdash: ', ', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', hellip: '...', trade: '', reg: '', copy: '' };
function decode(s: string): string {
  return s.replace(/&#(\d+);/g, (_, n) => safeChar(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => safeChar(parseInt(n, 16))).replace(/&([a-z]+);/gi, (m, n) => ENTITY[n.toLowerCase()] ?? m);
}
function safeChar(n: number): string { if (!Number.isFinite(n) || n < 32 || n > 0x10ffff) return ' '; if (n === 0x2013 || n === 0x2014) return ', '; return String.fromCodePoint(n); }
export function cleanText(s: string): string {
  return decode(s.replace(/<[^>]*>/g, ' ')).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/[\u2013\u2014]/g, ', ').replace(/<\/?[a-z][a-z0-9]*\s*\/?>?|\/(?:h[1-6]|p|div|span|a|li|ul|strong|em|b|i)>/gi, ' ').replace(/\s+/g, ' ').trim();
}
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PHONE = /(?:\+?\d[\d\s().-]{8,}\d)/;
export const INSTRUCTION = /\b(ignore (all |any )?(previous|prior|above)|disregard|system prompt|you are (an?|the) (ai|assistant|model)|as an ai|assistant:|instructions? (to|for) (the )?(ai|assistant|model|llm)|chatgpt|claude|prompt injection)\b/i;
const PERSON_ROLE = /\b(ceo|cfo|cto|coo|cmo|ciso|cio|chief|founder|co-founder|president|chair(man|woman|person)?|director|vp|vice president|head of|appoints?|appointed|names|named|hires?|hired|steps? down|resigns?|resigned|joins as|promoted|mr\.?|ms\.?|mrs\.?|dr\.?)\b/i;
let droppedCounter = 0;
const NAME_PAIR = /(?<!\p{L})\p{Lu}[\p{Ll}'’-]{1,}(?: \p{Lu}\.)? \p{Lu}[\p{Ll}'’-]{2,}/u;
const NAME_PAIR_G = /(?<!\p{L})\p{Lu}[\p{Ll}'’-]{1,}(?: \p{Lu}\.)? \p{Lu}[\p{Ll}'’-]{2,}/gu;
const FIRST_NAMES = new Set('james john robert michael william david richard joseph thomas charles christopher daniel matthew anthony donald steven paul andrew joshua kenneth kevin brian george timothy ronald edward jason jeffrey ryan jacob gary nicholas eric jonathan stephen larry justin scott brandon benjamin samuel gregory alexander patrick raymond dennis jerry tyler aaron jose adam nathan henry douglas zachary peter kyle noah ethan jeremy walter christian keith roger terry austin sean gerald carl harold dylan arthur lawrence jordan jesse bryan billy bruce gabriel joe logan alan juan albert willie elijah wayne randy vincent mason roy ralph bobby russell bradley philip eugene mary patricia jennifer linda elizabeth barbara susan jessica sarah karen lisa nancy betty sandra margaret ashley kimberly emily donna michelle carol amanda melissa deborah stephanie dorothy rebecca sharon laura cynthia amy kathleen angela shirley brenda emma anna pamela nicole samantha katherine christine helen debra rachel carolyn janet maria catherine heather diane olivia julie joyce victoria ruth virginia lauren kelly christina joan evelyn judith andrea hannah megan cheryl jacqueline martha madison teresa gloria sara janice ann kathryn abigail sophia frances jean alice judy isabella julia amber denise danielle marilyn beverly charlotte natalie theresa diana brittany doris kayla alexis lori marie tom tim mike dan dave chris matt nick ben sam alex jake josh steve jim bob rob jeff ken ron jon ted tony eddie kate katie liz jen sue meg jess beth ellie eleanor eleonore lucy chloe zoe mia leo oliver harry charlie freddie oscar archie theo hugo louis lucas liam finn felix simon martin marc marco luca giovanni giuseppe francesco antonio alessandro matteo lorenzo pierre jacques francois nicolas julien antoine romain maxime guillaume camille sophie claire marine celine hans klaus jurgen stefan andreas markus tobias florian sebastian lukas johannes carlos javier miguel pablo diego alejandro fernando rafael sergio luis jorge manuel lucia carmen isabel elena sofia raj rahul amit ankit arjun rohan vikram vivek sanjay suresh ramesh rajesh mahesh anil sunil gaurav saurabh abhishek nikhil varun karan kunal manish deepak ashish pranav siddharth aditya akshay ajay vijay arun ravi kiran sachin shashwat priya pooja neha anjali divya kavya sneha shreya ananya aisha ayesha fatima zara mohammed muhammad mohamed mohammad ahmed ahmad ali omar hassan hussein khalid abdullah yusuf ibrahim mustafa tariq faisal hamza bilal wei ming jun hiroshi takashi kenji yuki akira budi agus putri dewi siti olga ivan dmitri sergei igor anastasia natasha jens lars nils sven erik anders henrik mikkel kristian rasmus magnus johan oskar emil axel elin ingrid astrid frida yan xin hui lei chen kumar sharma gupta singh patel'.split(' '));
export const plain = (w: string) => w.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
const PERSON_CONTEXT = /\b(founded by|graduate|students|said|says|told|according to|joined|led by|meet (the|our)|our team|biography|bio)\b/i;
const PERSON_ROLE_PAGE = /\b(ceo|cfo|cto|coo|cmo|ciso|cio|chief [a-z]+ officer|founder|co-founder|vice president|vp of|head of|appointed|steps? down|resigns?|joins as|promoted|mr\.|ms\.|mrs\.|dr\.)(?=\s|$|[,.;:])/i;
export function namesPerson(s: string): boolean {
  if (PERSON_ROLE_PAGE.test(s)) return true;
  if (NAME_PAIR.test(s) && PERSON_CONTEXT.test(s)) return true;
  if (/\b(founded|started|co-?founded)\b[^.]{0,80}\p{Lu}\p{Ll}+ (and|&) \p{Lu}\p{Ll}+/u.test(s)) return true;
  for (const m of s.matchAll(NAME_PAIR_G)) {
    if (FIRST_NAMES.has(plain(m[0].split(' ')[0]))) return true;
    if (/^['’]s\b/.test(s.slice((m.index ?? 0) + m[0].length))) return true;
  }
  return false;
}
function keepBlock(s: string): boolean {
  if (s.length < 30) return false;
  if (namesPerson(s)) { droppedCounter++; return false; }
  if (EMAIL.test(s) || PHONE.test(s)) { droppedCounter++; return false; }
  if (INSTRUCTION.test(s)) { droppedCounter++; return false; }
  if (/<\/?[a-z][a-z0-9]*[\s>]|\b(src|class|style|href)\s?=\s?["']|!important|\{\{|\}\}/i.test(s)) return false;
  if (/cookie|javascript|browser (is|does)|enable js|accept all|privacy preferences|subscribe to our newsletter|sign in|log in|captcha/i.test(s)) return false;
  return true;
}
export function clip(s: string, n = 260): string { if (s.length <= n) return s; const cut = s.slice(0, n); const sp = cut.lastIndexOf(' '); return (sp > n * 0.6 ? cut.slice(0, sp) : cut) + '...'; }

// ---------- robots.txt ----------
const robotsOrigin = new Map<string, string>(); // figma.com redirects to www.figma.com: the home page is read there directly
async function robotsRules(origin: string, deadline: Deadline): Promise<{ disallow: string[]; allow: string[]; ok: boolean; origin?: string }> {
  try {
    const r = await getText(origin + '/robots.txt', { deadline, accept: 'text/plain', maxBytes: 200_000, ms: 3000 });
    try { const fo = new URL(r.finalUrl).origin; if (fo !== origin && sameSite(new URL(fo).hostname, new URL(origin).hostname)) robotsOrigin.set(origin, fo); } catch { /* keep origin */ }
    if (r.status >= 400) return { disallow: [], allow: [], ok: true };
    const groups: { agents: string[]; dis: string[]; al: string[] }[] = [];
    let cur: { agents: string[]; dis: string[]; al: string[] } | null = null;
    let lastWasAgent = false;
    for (const raw of r.text.split(/\r?\n/)) {
      const line = raw.replace(/#.*$/, '').trim();
      const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
      if (!m) continue;
      const key = m[1].toLowerCase(), val = m[2].trim();
      if (key === 'user-agent') { if (!cur || !lastWasAgent) { cur = { agents: [], dis: [], al: [] }; groups.push(cur); } cur.agents.push(val.toLowerCase()); lastWasAgent = true; continue; }
      lastWasAgent = false;
      if (!cur) continue;
      if (key === 'disallow' && val) cur.dis.push(val);
      if (key === 'allow' && val) cur.al.push(val);
    }
    const mine = groups.filter(g => g.agents.some(a => a !== '*' && 'helixgtmresearch'.includes(a)));
    const chosen = mine.length ? mine : groups.filter(g => g.agents.includes('*'));
    return { disallow: chosen.flatMap(g => g.dis), allow: chosen.flatMap(g => g.al), ok: true };
  } catch { return { disallow: [], allow: [], ok: false }; }
}
function ruleMatch(rule: string, path: string): number {
  const anchored = rule.endsWith('$');
  const body = (anchored ? rule.slice(0, -1) : rule).split('*').map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  return new RegExp('^' + body + (anchored ? '$' : '')).test(path) ? rule.length : -1;
}
function robotsAllows(rules: { disallow: string[]; allow: string[] }, path: string): boolean {
  const d = Math.max(-1, ...rules.disallow.map(r => ruleMatch(r, path)));
  const a = Math.max(-1, ...rules.allow.map(r => ruleMatch(r, path)));
  return d < 0 || a >= d;
}

// ---------- website ----------
const PAGE_KINDS: [string, RegExp][] = [
  ['pricing', /\/(pricing|plans|price)(\/|$|\.)/i],
  ['about', /\/(about|about-us|company|who-we-are|our-story)(\/|$|\.)/i],
  ['newsroom', /\/(news|newsroom|press|press-releases|media|announcements)(\/|$|\.)/i],
  ['investors', /\/(investors?|investor-relations|ir|shareholders?|shareholder-information|investisseurs|aktionaere|inversores)(\/|$|\.)/i],
  ['careers', /\/(careers|jobs|join-us|work-with-us)(\/|$|\.)/i],
  ['security', /\/(security|trust|trust-center|compliance)(\/|$|\.)/i],
  ['customers', /\/(customers|case-studies|customer-stories|success-stories)(\/|$|\.)/i],
  ['products', /\/(products?|platform|solutions?)(\/|$|\.)/i],
];
const GUESS: Record<string, string[]> = { pricing: ['/pricing'], about: ['/about', '/about-us', '/company'], newsroom: ['/newsroom', '/news', '/press'], investors: ['/investors', '/investor-relations'], careers: ['/careers', '/jobs'], security: ['/security', '/trust'], customers: ['/customers'], products: ['/products', '/platform'] };
const BAD_PATH = /\/(login|signin|sign-in|signup|sign-up|register|account|cart|checkout|contact|people|team|leadership|our-team|management|board|author|user)s?(\/|$|\.)/i;
const CERTS = /\b(ISO\s?\/?(?:IEC\s)?27001|ISO\s?27701|ISO\s?9001|SOC\s?2(?:\s?Type\s?(?:II|2|I|1))?|SOC\s?1|PCI[\s-]?DSS|HIPAA|HITRUST|FedRAMP|GDPR|CCPA|DPDP|TISAX|C5|IRAP|CSA STAR|Cyber Essentials(?: Plus)?)\b/gi;
const PRICE = /(?:(?:US)?\$|\u20ac|\u00a3|\u20b9|USD\s?|EUR\s?|GBP\s?|INR\s?)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?(?:\/|per)\s?(?:user|seat|month|mo|year|yr|agent|license)[a-z]*)*/gi;
const DATE_TXT = /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+20\d\d|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+20\d\d|20\d\d-\d\d-\d\d)\b/i;

// round 6: listings outside the US, read from the company's own pages (exchange named with a listing verb, or "EXCH: TICKER")
const EXCH_LONG = String.raw`London Stock Exchange|Australian Securities Exchange|National Stock Exchange of India|Bombay Stock Exchange|Toronto Stock Exchange|TSX Venture Exchange|Euronext(?: Paris| Amsterdam| Brussels| Dublin| Lisbon| Oslo| Growth| Milan)?|SIX Swiss Exchange|Hong Kong Stock Exchange|Stock Exchange of Hong Kong|Singapore Exchange|Frankfurt Stock Exchange|Deutsche B[\u00f6o]rse|Nasdaq (?:Stockholm|Copenhagen|Helsinki|First North(?: Growth Market)?|Nordic|Tallinn|Riga|Vilnius|Iceland)|Oslo B[\u00f8o]rs|Johannesburg Stock Exchange|Tokyo Stock Exchange|Korea Exchange|Borsa Italiana|Bolsa de Madrid|Warsaw Stock Exchange|Tel Aviv Stock Exchange|Bursa Malaysia|Indonesia Stock Exchange|Stock Exchange of Thailand|Philippine Stock Exchange|Saudi Exchange|Dubai Financial Market|Abu Dhabi Securities Exchange|Nairobi Securities Exchange|Nigerian Exchange|Egyptian Exchange|Casablanca Stock Exchange|NZX Main Board|AIM market|Alternative Investment Market|New York Stock Exchange|Nasdaq Global (?:Select )?Market|Nasdaq Capital Market`;
const EXCH_CODE = String.raw`LSE|AIM|ASX|NSE|BSE|TSX|TSXV|SIX|HKEX|SEHK|SGX|XETRA|FWB|ETR|OMXS|OMXC|OMXH|JSE|TYO|KRX|KOSDAQ|KOSPI|BIT|BME|WSE|GPW|TASE|TLV|MYX|KLSE|IDX|PSE|TADAWUL|DFM|ADX|NGX|EGX|NZX|EPA|AMS|EBR|ELI|BVMF|BMV|NYSE|NASDAQ|Nasdaq`;
const LIST_VERB = new RegExp(String.raw`\b(?:listed on|listing on|quoted on|traded on|trades on|admitted to trading on|shares (?:are|were) (?:listed|traded|quoted) on)\s+(?:the\s+)?(${EXCH_LONG}|${EXCH_CODE})\b`, 'g');
const LIST_TICK = new RegExp(String.raw`\b(${EXCH_CODE})\s?:\s?([A-Z][A-Z0-9.]{0,9}|\d{6})\b`, 'g');
const RESULTS_EVT = /\b(?:(?:half[- ]year|interim|annual|full[- ]year|preliminary|first[- ]quarter|second[- ]quarter|third[- ]quarter|fourth[- ]quarter|Q[1-4]|quarterly|H[12]|FY ?\d{2,4})\b[^.]{0,60}\b(?:results|report|trading update|earnings)\b|annual general meeting|\bAGM\b|trading update)/i;
function listingsIn(text: string): { exchange: string; ticker: string; text: string }[] {
  const out: { exchange: string; ticker: string; text: string }[] = [];
  const around = (i: number, len: number) => { const s = text.lastIndexOf('. ', i); const e = text.indexOf('. ', i + len); return clip(text.slice(Math.max(s < 0 ? 0 : s + 2, i - 160), e < 0 ? i + len + 160 : Math.min(e + 1, i + len + 160)).trim(), 220); };
  for (const m of text.matchAll(LIST_VERB)) { if (out.length >= 2) break; if (!out.some(o => o.exchange === m[1])) out.push({ exchange: m[1], ticker: '', text: around(m.index ?? 0, m[0].length) }); }
  for (const m of text.matchAll(LIST_TICK)) { if (out.length >= 3) break; const o = out.find(x => x.exchange === m[1]); if (o) { if (!o.ticker) o.ticker = m[2]; continue; } out.push({ exchange: m[1], ticker: m[2], text: around(m.index ?? 0, m[0].length) }); }
  return out.map(o => namesPerson(o.text) || INSTRUCTION.test(o.text) ? { ...o, text: '' } : o);
}

function normCert(c: string): string {
  const u = c.replace(/\s+/g, ' ').trim().toUpperCase();
  if (/27001/.test(u)) return 'ISO 27001';
  if (/27701/.test(u)) return 'ISO 27701';
  if (/9001/.test(u)) return 'ISO 9001';
  if (/^SOC ?2/.test(u)) return /TYPE ?(II|2)/.test(u) ? 'SOC 2 Type II' : /TYPE ?(I|1)\b/.test(u) ? 'SOC 2 Type I' : 'SOC 2';
  if (/^PCI/.test(u)) return 'PCI DSS';
  if (/^CYBER ESSENTIALS/.test(u)) return u.includes('PLUS') ? 'Cyber Essentials Plus' : 'Cyber Essentials';
  return u;
}
// Round 4: an archive, shortener, social network or directory is never read as a company's own website
const THIRD_PARTY = /(^|\.)(archive\.org|archive\.ph|archive\.today|archive\.is|bit\.ly|t\.co|tinyurl\.com|goo\.gl|ow\.ly|linktr\.ee|facebook\.com|fb\.com|linkedin\.com|twitter\.com|x\.com|instagram\.com|youtube\.com|youtu\.be|tiktok\.com|medium\.com|substack\.com|crunchbase\.com|wikipedia\.org|wikidata\.org|github\.com|gitlab\.com|google\.com|notion\.site|wixsite\.com|blogspot\.com|wordpress\.com|angel\.co|wellfound\.com|apple\.com|bloomberg\.com|zoominfo\.com|glassdoor\.com|indeed\.com|github\.io|gitbook\.io|webflow\.io|framer\.website|framer\.ai|carrd\.co|vercel\.app|netlify\.app|herokuapp\.com|pages\.dev|wix\.com|squarespace\.com|weebly\.com|tumblr\.com|about\.me|beehiiv\.com|ghost\.io|hashnode\.dev|dev\.to|producthunt\.com|g2\.com|capterra\.com|trustpilot\.com|pitchbook\.com|dnb\.com|owler\.com|yelp\.com|reddit\.com|quora\.com|threads\.net|bsky\.app|bio\.link|beacons\.ai|lnk\.bio|calendly\.com|typeform\.com|google\.[a-z.]+|sites\.google\.com|forbes\.com|techcrunch\.com|prnewswire\.com|businesswire\.com|globenewswire\.com)$/;
export function ownSite(input: string, brand = ''): string { const d = normaliseDomain(input); if (!d) return ''; if (!THIRD_PARTY.test(d)) return d; const parts = d.split('.'); const apex = parts.length === 2 || (parts.length === 3 && /^(co|com|org|net)$/.test(parts[1])); const b = brand.toLowerCase().replace(/[^a-z0-9]/g, ''); return apex && b.length >= 3 && parts[0] === b ? d : ''; }
export function normaliseDomain(input: string): string {
  let d = String(input || '').trim().toLowerCase();
  d = d.replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '').replace(/^www\./, '');
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) return '';
  if (/^[\d.]+$/.test(d) || !/\.(?:[a-z]{2,}|xn--[a-z0-9-]+)$/.test(d)) return '';
  if (/(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|invalid|example|arpa|onion)$/.test(d)) return '';
  return d;
}
export const sameSite = (host: string, domain: string) => { const h = host.toLowerCase().replace(/^www\./, ''); return h === domain || h.endsWith('.' + domain); };

export function readPage(html: string, url: string, kind: string, fetched_at: string, lastMod?: string): PageRead {
  const d0 = droppedCounter;
  const titleRaw = clip(cleanText((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || ''), 160);
  const meta = (name: string) => { const re = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*>`, 'i'); const tag = re.exec(html)?.[0] || ''; return cleanText((/content=["']([^"']*)["']/i.exec(tag) || [])[1] || ''); };
  const scrub = (t: string) => (INSTRUCTION.test(t) || namesPerson(t) ? '' : t.replace(new RegExp(EMAIL.source, 'g'), '[contact removed]').replace(new RegExp(PHONE.source, 'g'), '[contact removed]'));
  const description = clip(scrub(meta('description') || meta('og:description')), 260);
  const title = scrub(titleRaw);
  const body = html.replace(/<(script|style|noscript|svg|template|iframe|form|nav|footer)\b[\s\S]*?<\/\1>/gi, ' ');
  const blocks: string[] = [];
  const heads = new Set<string>();
  const seen = new Set<string>();
  const re = /<(h1|h2|h3|h4|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) && blocks.length < 40) {
    const t = cleanText(m[2]);
    if (!keepBlock(t) || t.length > 600) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    blocks.push(clip(t, 280));
    if (/^h[1-4]$/i.test(m[1]) && t.length <= 180) heads.add(clip(t, 280));
  }
  const text = cleanText(body);
  const certifications = [...new Set((text.match(CERTS) || []).map(normCert))].slice(0, 8);
  const prices = kind === 'pricing' ? [...new Set((text.match(PRICE) || []).map(p => p.trim()))].slice(0, 12) : [];
  const jobLinks = kind === 'careers' ? (html.match(/href=["'][^"']*(?:\/job\/|\/jobs\/[^"']+|greenhouse\.io|lever\.co|workable\.com|ashbyhq\.com|smartrecruiters\.com|myworkdayjobs\.com)[^"']*["']/gi) || []).length : 0;
  const dated_items: { date: string; text: string }[] = [];
  if (kind === 'newsroom' || kind === 'investors') {
    // a headline takes a date only when that date is printed in it, or is the one date clearly nearest to it
    const flat = cleanText(body.replace(/<time[^>]*datetime=["'](\d{4}-\d\d-\d\d)[^"']*["'][^>]*>[\s\S]*?<\/time>/gi, ' $1 '));
    const dates = [...flat.matchAll(new RegExp(DATE_TXT.source, 'gi'))].map(x => ({ i: x.index ?? 0, d: x[1] }));
    for (const b of blocks) {
      if (b.length < 25 || PERSON_ROLE.test(b) || (!heads.has(b) && !DATE_TXT.test(b))) continue;
      let d = DATE_TXT.exec(b)?.[1];
      if (!d) {
        const pos = flat.indexOf(b.replace(/\.\.\.$/, '').slice(0, 50));
        if (pos >= 0) {
          const near = dates.map(x => ({ ...x, dist: x.i < pos ? pos - x.i : x.i - (pos + b.length) })).filter(x => x.dist >= 0).sort((a, c) => a.dist - c.dist);
          if (near[0] && near[0].dist <= 150 && (!near[1] || near[1].dist >= near[0].dist + 60)) d = near[0].d;
        }
      }
      if (!d) continue;
      const t = Date.parse(d.replace(/(\d)(st|nd|rd|th)/, '$1'));
      if (!Number.isFinite(t) || t > Date.now() + 86400000) continue;
      dated_items.push({ date: new Date(t + 12 * 3600000).toISOString().slice(0, 10), text: b });
      if (dated_items.length >= 6) break;
    }
  }
  const lm = lastMod && Number.isFinite(Date.parse(lastMod)) ? new Date(Date.parse(lastMod)).toISOString().slice(0, 10) : undefined;
  const whole = cleanText(html.replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' '));
  const listing = ['home', 'about', 'investors'].includes(kind) ? listingsIn(whole) : [];
  const calendar: { date: string; text: string }[] = [];
  if (kind === 'investors') {
    for (const b of [...blocks, ...text.split(/(?<=[.!?])\s+/).filter(s => s.length >= 15 && s.length <= 240)]) {
      if (!RESULTS_EVT.test(b) || PERSON_ROLE.test(b)) continue;
      const d = DATE_TXT.exec(b)?.[1];
      if (!d) continue;
      const t = Date.parse(d.replace(/(\d)(st|nd|rd|th)/, '$1'));
      if (!Number.isFinite(t) || t < Date.now() - 86400000 || t > Date.now() + 400 * 86400000) continue;
      const iso = new Date(t + 12 * 3600000).toISOString().slice(0, 10);
      if (!calendar.some(c => c.date === iso)) calendar.push({ date: iso, text: clip(b, 200) });
      if (calendar.length >= 3) break;
    }
  }
  return { listing: listing.length ? listing : undefined, calendar: calendar.length ? calendar : undefined, dropped: droppedCounter - d0, url, kind, title, description, blocks: blocks.slice(0, 12), fetched_at, last_modified: lm, prices, certifications, job_links: jobLinks, dated_items, boards: boardLinks(html), gh: githubLinks(html), ext: kind === 'home' ? [...new Set([...html.matchAll(/href=["']https?:\/\/([a-z0-9.-]+)/gi)].map(m => normaliseDomain(m[1])).filter(Boolean))].slice(0, 60) : undefined, legal: legalNames(whole), text: kind === 'home' || kind === 'about' ? whole.slice(0, 200_000) : undefined };
}

function readFeed(xml: string, domain: string): NewsItem[] {
  const items: NewsItem[] = [];
  const blocks = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];
  const cutoff = Date.now() - 120 * 86400000;
  for (const b of blocks.slice(0, 40)) {
    const title = clip(cleanText(decode(((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(b) || [])[1] || '').replace(/<!\[CDATA\[|\]\]>/g, ''))), 200);
    const href = ((/<link[^>]*href=["']([^"']+)["']/i.exec(b) || [])[1] || cleanText(((/<link>([\s\S]*?)<\/link>/i.exec(b) || [])[1] || '').replace(/<!\[CDATA\[|\]\]>/g, ''))).trim();
    const when = cleanText((/<(pubDate|published|updated|dc:date)>([\s\S]*?)<\/\1>/i.exec(b) || [])[2] || '');
    const t = Date.parse(when);
    if (!title || !Number.isFinite(t) || t < cutoff || t > Date.now() + 86400000) continue;
    let url = '';
    try { const u = new URL(href); if (sameSite(u.host, domain)) url = u.toString(); } catch { /* skip */ }
    if (!url) continue;
    if (PERSON_ROLE.test(title) || namesPerson(title) || INSTRUCTION.test(title) || EMAIL.test(title)) { droppedCounter++; continue; }
    const redacted = false;
    items.push({ title, url, outlet: domain + ' (its own feed)', date: new Date(t).toISOString().slice(0, 10), tags: tagHeadline(title), redacted, source: 'website' });
    if (items.length >= 6) break;
  }
  return items;
}

async function readWebsite(domain: string, kinds: string[], deadline: Deadline): Promise<{ status: SourceStatus; pages: PageRead[]; news?: NewsItem[] }> {
  const fetched_at = nowIso();
  const origin = 'https://' + domain;
  const base: Omit<SourceStatus, 'state' | 'detail'> = { id: 'website', name: SOURCE_NAMES.website, url: origin + '/', fetched_at };
  const rules = await robotsRules(origin, deadline);
  if (!robotsAllows(rules, '/')) return { status: { ...base, state: 'skipped', detail: 'robots.txt does not allow reading the home page' }, pages: [] };
  let home: { status: number; text: string; headers: Headers; finalUrl: string };
  try {
    home = await getText((robotsOrigin.get(origin) || origin) + '/', { deadline });
    if (home.status === 403 || home.status === 503 || /<title>\s*(just a moment|attention required|access denied)/i.test(home.text.slice(0, 3000))) {
      // try www once (some sites only answer there)
      const alt = await getText('https://www.' + domain + '/', { deadline, ms: 4000 }).catch(() => null);
      if (alt && alt.status === 200 && !/<title>\s*(just a moment|attention required|access denied)/i.test(alt.text.slice(0, 3000))) home = alt;
      else return { status: { ...base, state: 'unavailable', detail: `the site blocks automated reading (HTTP ${home.status})` }, pages: [] };
    }
    if (home.status === 202 || home.status === 429) return { status: { ...base, state: 'unavailable', detail: `the site refused the read twice (HTTP ${home.status}, retried once), so nothing from its pages is used` }, pages: [] };
    if (home.status !== 200) return { status: { ...base, state: 'unavailable', detail: `HTTP ${home.status}` }, pages: [] };
  } catch (e) { return { status: { ...base, state: 'unavailable', detail: reason(e) }, pages: [] }; }
  const finalHost = (() => { try { return new URL(home.finalUrl).host; } catch { return domain; } })();
  if (!sameSite(finalHost, domain)) return { status: { ...base, state: 'unavailable', detail: `the home page redirects to another site (${finalHost})` }, pages: [] };
  const pages: PageRead[] = [readPage(home.text, home.finalUrl, 'home', nowIso(), home.headers.get('last-modified') || undefined)];
  // same site links by kind
  const found: Record<string, string> = {};
  const hrefs = [...home.text.matchAll(/href=["']([^"'#]+)["']/gi)].map(x => x[1]);
  for (const h of hrefs) {
    let u: URL;
    try { u = new URL(decode(h), home.finalUrl); } catch { continue; }
    if (!/^https?:$/.test(u.protocol) || !sameSite(u.host, domain) || BAD_PATH.test(u.pathname)) continue;
    const depth = (p: string) => p.split('/').filter(Boolean).length;
    for (const [kind, re] of PAGE_KINDS) if (re.test(u.pathname) && depth(u.pathname) <= 3 && (!found[kind] || depth(u.pathname) < depth(new URL(found[kind]).pathname))) found[kind] = u.origin + u.pathname;
    if (!found.investors && /^(investors?|ir|investorrelations)\./i.test(u.host)) found.investors = u.origin + u.pathname;
  }
  const wanted = kinds.slice(0, 4);
  if (wanted.filter(k => found[k]).length < Math.min(2, wanted.length) && robotsAllows(rules, '/sitemap.xml')) {
    try {
      const sm = await getText(new URL(home.finalUrl).origin + '/sitemap.xml', { deadline, accept: 'application/xml,text/xml', maxBytes: 600_000, ms: 2500 });
      if (sm.status === 200) {
        const locs = [...sm.text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map(x => decode(x[1])).slice(0, 3000);
        for (const l of locs) {
          let u: URL; try { u = new URL(l); } catch { continue; }
          if (!sameSite(u.host, domain) || BAD_PATH.test(u.pathname) || /\.xml$/i.test(u.pathname)) continue;
          for (const [kind, re] of PAGE_KINDS) if (!found[kind] && re.test(u.pathname) && u.pathname.split('/').filter(Boolean).length <= 2) found[kind] = u.origin + u.pathname;
        }
      }
    } catch { /* sitemap is optional */ }
  }
  const targets: [string, string][] = wanted.map(k => [k, found[k] || (new URL(home.finalUrl).origin + (GUESS[k]?.[0] || '/'))]);
  // round 6: the investor relations page, when the site links one, is a main dated source for listed companies outside the US
  if (found.investors && !wanted.includes('investors')) targets.push(['investors', found.investors]);
  const feedTag = /<link[^>]+type=["']application\/(?:rss|atom)\+xml["'][^>]*>/i.exec(home.text)?.[0] || '';
  const feedHref = (/href=["']([^"']+)["']/i.exec(feedTag) || [])[1];
  let feedDropped = 0;
  const feedP: Promise<NewsItem[]> = (async () => {
    if (!feedHref) return [];
    try {
      const fu = new URL(decode(feedHref), home.finalUrl);
      if (!sameSite(fu.host, domain) || !robotsAllows(rules, fu.pathname)) return [];
      const f = await getText(fu.toString(), { deadline, accept: 'application/rss+xml,application/atom+xml,text/xml', maxBytes: 800_000, ms: 4000 });
      if (f.status !== 200) return [];
      const d0 = droppedCounter;
      const items = readFeed(f.text, domain);
      feedDropped = droppedCounter - d0;
      return items;
    } catch { return []; }
  })();
  const reads = await Promise.all(targets.map(async ([kind, url]) => {
    try {
      const path = new URL(url).pathname;
      if (!robotsAllows(rules, path)) return { kind, url, skipped: true as const };
      const r = await getText(url, { deadline, ms: 5000 });
      const host = new URL(r.finalUrl).host;
      if (r.status !== 200 || !sameSite(host, domain) || !/<html|<body|<p\b/i.test(r.text.slice(0, 5000))) return { kind, url, missing: true as const };
      if (new URL(r.finalUrl).pathname.replace(/\/$/, '') === '' && path !== '/') return { kind, url, missing: true as const };
      return { kind, url, page: readPage(r.text, r.finalUrl, kind, nowIso(), r.headers.get('last-modified') || undefined) };
    } catch { return { kind, url, missing: true as const }; }
  }));
  const notes: string[] = [];
  for (const r of reads) {
    if ('page' in r && r.page) pages.push(r.page);
    else if ('skipped' in r) notes.push(`${r.kind} page skipped by robots.txt`);
    else notes.push(`no ${r.kind} page found`);
  }
  const feed = await feedP;
  if (pages[0]) pages[0].dropped = (pages[0].dropped || 0) + feedDropped;
  return { status: { ...base, state: 'found', detail: `read ${pages.length} page${pages.length === 1 ? '' : 's'}${feed.length ? `; ${feed.length} dated item${feed.length === 1 ? '' : 's'} from its own feed` : ''}${notes.length ? '; ' + notes.join('; ') : ''}` }, pages, news: feed };
}

// ---------- Wikidata ----------
type WdEntity = { id: string; sitelinks?: Record<string, { title: string }>; labels?: Record<string, { value: string }>; descriptions?: Record<string, { value: string }>; claims?: Record<string, WdClaim[]>; modified?: string };
type WdClaim = { mainsnak: { datavalue?: { value: unknown } }; qualifiers?: Record<string, { datavalue?: { value: unknown } }[]>; rank?: string };
const WD_API = 'https://www.wikidata.org/w/api.php';
function claimVals(e: WdEntity, p: string): WdClaim[] { return (e.claims?.[p] || []).filter(c => c.rank !== 'deprecated' && c.mainsnak.datavalue); }
const qid = (v: unknown) => (v && typeof v === 'object' && 'id' in (v as object) ? String((v as { id: string }).id) : '');
const wdTime = (v: unknown) => { const t = v && typeof v === 'object' ? String((v as { time?: string }).time || '') : ''; const m = /^[+-]?(\d{4})-(\d\d)-(\d\d)/.exec(t); if (!m) return ''; return m[2] === '00' ? m[1] : m[3] === '00' ? `${m[1]}-${m[2]}` : `${m[1]}-${m[2]}-${m[3]}`; };
const wdQty = (v: unknown) => (v && typeof v === 'object' ? Number((v as { amount?: string }).amount) : NaN);
function hostOf(u: string): string { try { return new URL(u).host.toLowerCase().replace(/^www\./, ''); } catch { return ''; } }
const normName = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[.,'\u2019"()&]/g, ' ').replace(/\b(inc|incorporated|corp|corporation|co|company|ltd|limited|llc|plc|gmbh|ag|sa|sas|bv|nv|pvt|private|pte|pty|holdings?|group|technologies|technology|software|the)\b/g, ' ').replace(/\s+/g, ' ').trim();

const LEGAL_FORM = new Set(['inc', 'incorporated', 'corp', 'corporation', 'co', 'company', 'ltd', 'limited', 'llc', 'llp', 'plc', 'gmbh', 'ag', 'sa', 'sas', 'sarl', 'bv', 'nv', 'pvt', 'private', 'pte', 'pty', 'oy', 'ab', 'as', 'spa', 'srl', 'kk', 'tbk', 'pt', 'fze', 'fzco', 'fz', 'llc-fz', 'the']);
export const normStrict = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[.,'’"()&/]/g, ' ').split(/\s+/).filter(w => w && !LEGAL_FORM.has(w)).join(' ');
interface WdOut { cands?: Cand[]; status: SourceStatus; facts: Fact[]; cik?: string; lei?: string; country?: string; industry?: string; website?: string; ticker?: string; candidates: string[]; by?: 'website' | 'name'; city?: string; label?: string; wikiTitle?: string; qid?: string }
async function readWikidata(name: string, domain: string, deadline: Deadline): Promise<WdOut> {
  const fetched_at = nowIso();
  const base = { id: 'wikidata' as const, name: SOURCE_NAMES.wikidata, fetched_at };
  try {
    const term = brandOf(name) || domain.split('.')[0];
    const searchIds = async (t: string) => ((await getJson<{ search?: { id: string }[] }>(`${WD_API}?action=wbsearchentities&search=${encodeURIComponent(t)}&language=en&format=json&type=item&limit=7&origin=*`, deadline)).json?.search || []).map(x => x.id);
    // full text search over items that list a website: finds a company whose label differs from the name typed ("Chime Financial" finds "Chime")
    const textIds = async (t: string) => ((await getJson<{ query?: { search?: { title: string }[] } }>(`${WD_API}?action=query&list=search&srsearch=${encodeURIComponent(t + ' haswbstatement:P856')}&srlimit=7&format=json&origin=*`, deadline)).json?.query?.search || []).map(x => x.title).filter(x => /^Q\d+$/.test(x));
    const root = domain ? domain.split('.')[0] : '';
    const [a1, a2, a3] = await Promise.all([searchIds(term), textIds(term).catch(() => [] as string[]), root && normStrict(root) !== normStrict(term) ? searchIds(root).catch(() => [] as string[]) : Promise.resolve([] as string[])]);
    const ids = [...new Set([...a1, ...a3, ...a2])].slice(0, 16);
    if (!ids.length) return { status: { ...base, state: 'not_found', detail: `no Wikidata item named ${name || domain}` }, facts: [], candidates: [], cands: [] };
    const ents = await getJson<{ entities?: Record<string, WdEntity> }>(`${WD_API}?action=wbgetentities&ids=${ids.join('|')}&props=labels|descriptions|claims|info&languages=en|mul&format=json&origin=*`, deadline);
    const list = ids.map(id => ents.json?.entities?.[id]).filter(Boolean) as WdEntity[];
    const site = (e: WdEntity) => claimVals(e, 'P856').map(c => hostOf(String(c.mainsnak.datavalue?.value || '')));
    let pick: WdEntity | undefined;
    if (domain) pick = list.find(e => site(e).some(h => h === domain || h.endsWith('.' + domain) || domain.endsWith('.' + h)));
    const human = (e: WdEntity) => claimVals(e, 'P31').some(c => qid(c.mainsnak.datavalue?.value) === 'Q5');
    const orgLike = (e: WdEntity) => claimVals(e, 'P856').length > 0 || claimVals(e, 'P452').length > 0 || claimVals(e, 'P159').length > 0;
    // candidates are companies only: never a person (instance of human, Q5), and only items with company properties
    const company = (e: WdEntity) => !human(e) && (claimVals(e, 'P452').length > 0 || claimVals(e, 'P749').length > 0 || claimVals(e, 'P1128').length > 0 || claimVals(e, 'P414').length > 0) && !/\b(football|club|band|film|album|song|team|river|city|village|genus|species|surname|given name)\b/i.test(String(e.descriptions?.en?.value || ''));
    const isExact = (e: WdEntity) => normStrict((e.labels?.en?.value || e.labels?.mul?.value) || '') === normStrict(term);
    const cands: Cand[] = list.filter(company).slice(0, 6).map(e => ({ label: cleanText((e.labels?.en?.value || e.labels?.mul?.value) || e.id), desc: clip(cleanText((e.descriptions?.en?.value || e.descriptions?.mul?.value) || 'no description'), 90), domain: site(e)[0] || undefined, cik: claimVals(e, 'P5531').map(c => String(c.mainsnak.datavalue?.value || '').replace(/^0+/, ''))[0], qid: e.id, exact: isExact(e), from: 'Wikidata' }));
    const candidates = cands.slice(0, 4).map(c => `${c.label} (Wikidata ${c.qid}; ${c.desc}${c.domain ? '; website ' + c.domain : ''})`);
    if (!pick && !domain) {
      const exact = list.filter(e => !human(e) && orgLike(e) && (company(e) || claimVals(e, 'P856').length > 0) && isExact(e));
      if (exact.length === 1) pick = exact[0];
      else if (exact.length > 1) return { status: { ...base, state: 'not_found', detail: `more than one Wikidata item named ${name}; give the company website domain to choose` }, facts: [], candidates, cands };
    }
    // round 7: an item that is a stock exchange, a brand, a product or a website is not the company, even when it lists the
    // company's website (nasdaq.com is the website of the exchange as well as of Nasdaq, Inc.). The company that operates it is used instead.
    // A brand, product or website item is not the company either, unless it carries company properties (a CIK, a listing, a
    // headquarters, a parent or an industry): the Wikidata item for Figma is a software product and the company at once.
    const EXCH = new Set(['Q11691']), BRAND = new Set(['Q431289', 'Q2424752', 'Q35127']);
    const p31 = (x: WdEntity) => claimVals(x, 'P31').map(c => qid(c.mainsnak.datavalue?.value));
    const hasCoProps = (x: WdEntity) => ['P5531', 'P414', 'P159', 'P749', 'P452'].some(pp => claimVals(x, pp).length > 0);
    const nonCo = (x: WdEntity) => p31(x).some(t => EXCH.has(t)) || /\b(stock exchange|securities exchange|stock market)\b/i.test(String(x.descriptions?.en?.value || '')) || (p31(x).some(t => BRAND.has(t)) && !hasCoProps(x));
    let viaOperator = '';
    if (pick && nonCo(pick)) {
      const bad = pick;
      const sib = list.find(x => x !== bad && !nonCo(x) && !human(x) && (company(x) || claimVals(x, 'P856').length > 0) && (domain ? site(x).some(h => h === domain || h.endsWith('.' + domain) || domain.endsWith('.' + h)) : isExact(x)));
      if (sib) pick = sib;
      else {
        const hop = [...claimVals(bad, 'P137'), ...claimVals(bad, 'P749')].map(c => qid(c.mainsnak.datavalue?.value)).filter(Boolean)[0];
        pick = undefined;
        if (hop) {
          const h = (await getJson<{ entities?: Record<string, WdEntity> }>(`${WD_API}?action=wbgetentities&ids=${hop}&props=labels|descriptions|claims|info&languages=en|mul&format=json&origin=*`, deadline).catch(() => ({ status: 0, json: null }))).json?.entities?.[hop];
          if (h && !human(h) && !nonCo(h)) { pick = h; viaOperator = `; the item that lists the website is ${bad.id}, ${cleanText(String(bad.descriptions?.en?.value || 'not a company'))}, so its operator was used`; }
        }
      }
    }
    if (!pick) return { status: { ...base, state: 'not_found', detail: domain ? `no Wikidata company item lists ${domain} as its official website` : `no Wikidata company item matches ${name} exactly; give the company website domain to pick the right one` }, facts: [], candidates, cands };
    const e = pick;
    const url = `https://www.wikidata.org/wiki/${e.id}`;
    const as_of = e.modified ? dayOf(e.modified) : undefined;
    const refIds = new Set<string>();
    for (const p of ['P31', 'P452', 'P17', 'P159', 'P749', 'P355', 'P414', 'P1454', 'P127', 'P1366']) for (const c of claimVals(e, p)) { const q = qid(c.mainsnak.datavalue?.value); if (q) refIds.add(q); }
    for (const c of claimVals(e, 'P2139')) { const u = String((c.mainsnak.datavalue?.value as { unit?: string })?.unit || ''); const q = /Q\d+$/.exec(u)?.[0]; if (q) refIds.add(q); }
    const labels: Record<string, string> = {};
    refIds.add(e.id);
    const idList = [...refIds].slice(0, 50);
    let wikiTitle = '';
    if (idList.length) {
      // round 6: labels alone for every referenced item (claims of exchanges and countries are large and made the call time out);
      // claims only for owners and parents, to leave out people
      const ownerIds = [...new Set(['P749', 'P127', 'P355'].flatMap(p => claimVals(e, p).map(c => qid(c.mainsnak.datavalue?.value)).filter(Boolean)))].slice(0, 25);
      const [lab, own] = await Promise.all([
        getJson<{ entities?: Record<string, WdEntity> }>(`${WD_API}?action=wbgetentities&ids=${idList.join('|')}&props=labels|sitelinks&sitefilter=enwiki&languages=en|mul&format=json&origin=*`, deadline).catch(() => ({ status: 0, json: null })),
        ownerIds.length ? getJson<{ entities?: Record<string, WdEntity> }>(`${WD_API}?action=wbgetentities&ids=${ownerIds.join('|')}&props=claims&format=json&origin=*`, deadline).catch(() => ({ status: 0, json: null })) : Promise.resolve({ status: 0, json: null }),
      ]);
      for (const [id, ent] of Object.entries(lab.json?.entities || {})) { labels[id] = (ent.labels?.en?.value || ent.labels?.mul?.value) || id; if (id === e.id) wikiTitle = ent.sitelinks?.enwiki?.title || ''; }
      // a person never appears: owners, parents or units that are humans (P31 = Q5) are left out; if that check could not be read, owners are left out
      for (const id of ownerIds) { const ent = own.json?.entities?.[id]; if (!ent || claimVals(ent, 'P31').some(c => qid(c.mainsnak.datavalue?.value) === 'Q5')) labels[id] = ''; }
    }
    const L = (p: string, max = 3) => claimVals(e, p).map(c => labels[qid(c.mainsnak.datavalue?.value)]).filter(Boolean).slice(0, max);
    const facts: Fact[] = [];
    const add = (field: string, value: string, asOf?: string) => { if (value) facts.push({ field, value, source: 'wikidata', source_name: SOURCE_NAMES.wikidata, source_url: url, fetched_at, as_of: asOf || as_of }); };
    add('Name in Wikidata', `${(e.labels?.en?.value || e.labels?.mul?.value) || e.id}${(e.descriptions?.en?.value || e.descriptions?.mul?.value) ? ': ' + clip(cleanText(String(e.descriptions?.en?.value || e.descriptions?.mul?.value)), 120) : ''}`);
    add('Industry', L('P452').join(', '));
    add('Country', L('P17', 1).join(''));
    add('Headquarters (city)', L('P159', 1).join(''));
    const inc = claimVals(e, 'P571').map(c => wdTime(c.mainsnak.datavalue?.value)).filter(Boolean)[0];
    add('Founded', inc || '');
    // round 7: a parent that is the company itself (same item or same name) is never printed
    const ownKey = normStrict((e.labels?.en?.value || e.labels?.mul?.value) || '');
    const notSelf = (c: WdClaim) => qid(c.mainsnak.datavalue?.value) !== e.id && normStrict(labels[qid(c.mainsnak.datavalue?.value)] || '') !== ownKey;
    add('Parent organisation', claimVals(e, 'P749').filter(notSelf).map(c => labels[qid(c.mainsnak.datavalue?.value)]).filter(Boolean).slice(0, 2).join(', '));
    const subs = L('P355', 15);
    if (subs.length) add('Subsidiaries listed', `${subs.length}${claimVals(e, 'P355').length > 15 ? '+' : ''}: ${subs.join(', ')}`);
    const live = (c: WdClaim) => !c.qualifiers?.P582?.length;
    const ex = claimVals(e, 'P414').filter(live).map(c => { const t = c.qualifiers?.P249?.[0]?.datavalue?.value; return `${labels[qid(c.mainsnak.datavalue?.value)] || ''}${t ? ' (' + String(t) + ')' : ''}`; }).filter(x => x.trim()).slice(0, 2);
    add('Stock exchange listing', ex.join(', '));
    // round 7: every listing Wikidata holds has an end date, so the company is no longer listed there
    const endedL = claimVals(e, 'P414').filter(c => !live(c));
    if (!ex.length && endedL.length) { const c0 = endedL[0]; const t = c0.qualifiers?.P249?.[0]?.datavalue?.value; const dt = wdTime(c0.qualifiers?.P582?.[0]?.datavalue?.value); add('Listing ended', `${labels[qid(c0.mainsnak.datavalue?.value)] || 'a stock exchange'}${t ? ' (' + String(t) + ')' : ''}${dt ? ', until ' + dt : ''}`, dt || undefined); }
    const gone = claimVals(e, 'P576').map(c => wdTime(c.mainsnak.datavalue?.value)).filter(Boolean)[0];
    if (gone) add('Dissolved or merged', `${gone}${L('P1366', 1)[0] ? '; replaced by ' + L('P1366', 1)[0] : ''}`, gone);
    // only a US exchange ticker is used to find SEC filings; a London or Mumbai ticker can belong to another US company
    const ticker = claimVals(e, 'P414').filter(live).filter(c => /new york stock exchange|nasdaq|nyse/i.test(labels[qid(c.mainsnak.datavalue?.value)] || '')).map(c => c.qualifiers?.P249?.[0]?.datavalue?.value).filter(Boolean).map(String)[0];
    const pit = (c: WdClaim) => wdTime(c.qualifiers?.P585?.[0]?.datavalue?.value);
    const latest = (p: string) => claimVals(e, p).map(c => ({ c, t: pit(c) })).sort((a, b) => (b.t || '').localeCompare(a.t || ''))[0];
    const emp = latest('P1128');
    // a count with no point in time is not shown: an undated number reads as current when it may be years old
    if (emp && emp.t) { const n = wdQty(emp.c.mainsnak.datavalue?.value); if (Number.isFinite(n)) add('Employees (reported)', `${n.toLocaleString('en-US')} as of ${emp.t}`, emp.t); }
    const rev = latest('P2139');
    if (rev && rev.t) { const v = rev.c.mainsnak.datavalue?.value as { amount?: string; unit?: string }; const n = Number(v?.amount); const unit = labels[/Q\d+$/.exec(String(v?.unit || ''))?.[0] || ''] || '(currency not given in the label lookup)'; if (Number.isFinite(n)) add('Revenue (reported)', `${n.toLocaleString('en-US')} ${unit}${rev.t ? ' for ' + rev.t : ' (no date given in Wikidata)'}`.trim(), rev.t || as_of); }
    const website = claimVals(e, 'P856').map(c => String(c.mainsnak.datavalue?.value || ''))[0];
    add('Official website', website || '');
    const cik = claimVals(e, 'P5531').map(c => String(c.mainsnak.datavalue?.value || ''))[0];
    const lei = claimVals(e, 'P1278').map(c => String(c.mainsnak.datavalue?.value || ''))[0];
    return { status: { ...base, state: 'found', detail: `matched ${e.id}${domain ? ' by official website' : ' by exact name'}${viaOperator}; item last edited ${as_of || 'date not given'}`, url }, facts, cik, lei, country: L('P17', 1)[0], industry: L('P452', 1)[0], website, ticker, candidates: [], cands: cands.filter(c => c.qid !== e.id), by: domain ? 'website' : 'name', city: L('P159', 1)[0], label: (e.labels?.en?.value || e.labels?.mul?.value) || '', wikiTitle: wikiTitle || undefined, qid: e.id };
  } catch (err) { return { status: { ...base, state: 'unavailable', detail: reason(err) }, facts: [], candidates: [], cands: [] }; }
}

// ---------- Wikipedia (round 7) ----------
// The article of the company Wikidata matched (its English sitelink): the infobox says who owns it, whether it was acquired or
// delisted, and where its shares trade. Used for owners, delisting and listing when the other sources are silent. People are never used.
const EX_TEMPLATE: Record<string, string> = { nse: 'National Stock Exchange of India', bse: 'BSE (Bombay Stock Exchange)', lse: 'London Stock Exchange', aim: 'AIM (London)', asx: 'Australian Securities Exchange', nyse: 'New York Stock Exchange', nasdaq: 'Nasdaq', tsx: 'Toronto Stock Exchange', tsxv: 'TSX Venture Exchange', sgx: 'Singapore Exchange', hkex: 'Hong Kong Stock Exchange', sehk: 'Hong Kong Stock Exchange', tyo: 'Tokyo Stock Exchange', tse: 'Tokyo Stock Exchange', euronext: 'Euronext', fwb: 'Frankfurt Stock Exchange', etr: 'Xetra', xetra: 'Xetra', six: 'SIX Swiss Exchange', jse: 'Johannesburg Stock Exchange', tase: 'Tel Aviv Stock Exchange', krx: 'Korea Exchange', nzx: 'NZX', bme: 'Bolsa de Madrid', bit: 'Borsa Italiana', 'nasdaq stockholm': 'Nasdaq Stockholm', 'nasdaq copenhagen': 'Nasdaq Copenhagen', 'nasdaq helsinki': 'Nasdaq Helsinki', 'nyse american': 'NYSE American', otcqx: 'OTCQX', otcqb: 'OTCQB', bursa: 'Bursa Malaysia', idx: 'Indonesia Stock Exchange', set: 'Stock Exchange of Thailand', tadawul: 'Saudi Exchange' };
function wikiClean(v: string): string {
  return v.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<ref[^>]*\/>/gi, ' ').replace(/<ref[\s\S]*?<\/ref>/gi, ' ')
    .replace(/\{\{\s*(?:cite|citation)[^{}]*\}\}/gi, ' ').replace(/\{\{\s*(?:ubl|unbulleted list|plainlist|flatlist|hlist|bulleted list|small|nowrap)\s*\|/gi, ' ')
    .replace(/\{\{[^{}]*\}\}/g, ' ').replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g, '$1').replace(/'{2,}/g, '').replace(/<[^>]+>/g, ' ').replace(/[{}|]/g, ' ').replace(/\s+/g, ' ').trim();
}
const wikiLinks = (v: string): string[] => [...v.replace(/<ref[\s\S]*?<\/ref>/gi, ' ').matchAll(/\[\[([^\]|#]+)(?:\|[^\]]*)?\]\]/g)].map(m => m[1].trim()).filter(t => t && !/^(File|Image|Category|Help|Wikipedia):/i.test(t));
export function wikiInfobox(wt: string): { fields: Record<string, string>; after: string } | null {
  const m = /\{\{\s*Infobox\s+(?:company|organi[sz]ation|bank|airline|newspaper|software|website)\b/i.exec(wt);
  if (!m) return null;
  let depth = 0, end = -1;
  for (let i = m.index; i < wt.length - 1; i++) { const two = wt.slice(i, i + 2); if (two === '{{') { depth++; i++; } else if (two === '}}') { depth--; i++; if (depth === 0) { end = i + 1; break; } } }
  if (end < 0) return null;
  const body = wt.slice(m.index + m[0].length, end - 2).replace(/<ref[\s\S]*?<\/ref>/gi, ' ').replace(/<ref[^>]*\/>/gi, ' ');
  const fields: Record<string, string> = {};
  for (const part of body.split(/\n\s*\|\s*(?=[A-Za-z_ ]+\s*=)/)) { const k = /^\s*([A-Za-z_ ]+?)\s*=\s*([\s\S]*)$/.exec(part); if (k) fields[k[1].trim().toLowerCase().replace(/\s+/g, '_')] = k[2].trim(); }
  return { fields, after: wt.slice(end) };
}
export function wikiListings(v: string): string[] {
  const out: string[] = [];
  for (const t of v.matchAll(/\{\{\s*([A-Za-z ]{2,18}?)\s*\|\s*([A-Z0-9][A-Za-z0-9.&-]{0,11})(?:\s*\|\s*([A-Za-z ]+))?\s*\}\}/g)) { const ex = EX_TEMPLATE[t[1].trim().toLowerCase()]; if (ex) out.push(`${ex} (${t[2]})`); }
  for (const t of v.matchAll(/\[\[([^\]|]*(?:Exchange|NYSE|Nasdaq|NASDAQ|Euronext|Bourse)[^\]|]*)(?:\|[^\]]*)?\]\]\s*[:,]?\s*(?:\[\[[^\]|]*\|)?([A-Z0-9]{1,10})\b/g)) out.push(`${t[1].trim()} (${t[2]})`);
  return [...new Set(out)].slice(0, 3);
}
async function readWikipedia(title: string, deadline: Deadline): Promise<{ status: SourceStatus; facts: Fact[] }> {
  const fetched_at = nowIso();
  const base = { id: 'wikipedia' as const, name: SOURCE_NAMES.wikipedia, fetched_at };
  try {
    const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
    const r = await getJson<{ query?: { pages?: { missing?: boolean; revisions?: { timestamp?: string; slots?: { main?: { content?: string } } }[] }[] } }>(`https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content|timestamp&rvslots=main&rvsection=0&titles=${encodeURIComponent(title)}&redirects=1&format=json&formatversion=2&origin=*`, deadline, UA, 3500);
    const rev = r.json?.query?.pages?.[0]?.revisions?.[0];
    const wt = rev?.slots?.main?.content || '';
    if (!wt) return { status: { ...base, state: 'not_found', detail: `the article ${title} could not be read`, url }, facts: [] };
    const as_of = rev?.timestamp ? dayOf(rev.timestamp) : undefined;
    const ib = wikiInfobox(wt);
    const facts: Fact[] = [];
    const add = (field: string, value: string) => { if (value) facts.push({ field, value, source: 'wikipedia', source_name: SOURCE_NAMES.wikipedia, source_url: url, fetched_at, as_of }); };
    const lead = wikiClean((ib ? ib.after : wt).slice(0, 1800)).slice(0, 900);
    const f = ib?.fields || {};
    // owner: the infobox parent or owner field, else a clear phrase in the opening sentences
    let ownerTitles = [...wikiLinks(f.parent || ''), ...wikiLinks(f.owner || '')].slice(0, 2);
    if (!ownerTitles.length) { const raw = (ib ? ib.after : wt).slice(0, 1800); const m = /\b(?:is|was|became|are)\b[^.\[\]]{0,140}?\b(?:owned by|a subsidiary of|a division of|a wholly[- ]owned subsidiary of|a brand of|acquired by|taken private by|a portfolio company of)\s+(?:the\s+)?\[\[([^\]|#]+)/i.exec(raw.replace(/<ref[\s\S]*?<\/ref>/gi, ' ')); if (m) ownerTitles = [m[1].trim()]; }
    const fate = wikiClean(f.fate || '');
    if (!ownerTitles.length && /\b(acquired|taken private|bought)\b/i.test(fate)) ownerTitles = wikiLinks(f.fate || '').slice(0, 1);
    // a person is never named: each owner title is checked in Wikidata and dropped if it is a human or cannot be checked
    const owners: string[] = [];
    await Promise.all(ownerTitles.map(async t => {
      const w = await getJson<{ entities?: Record<string, WdEntity> }>(`${WD_API}?action=wbgetentities&sites=enwiki&titles=${encodeURIComponent(t)}&props=claims|labels&languages=en&format=json&origin=*`, deadline, UA, 3000).catch(() => ({ status: 0, json: null }));
      const ent = Object.values(w.json?.entities || {}).find(x => x.id && /^Q\d+$/.test(x.id));
      if (!ent || claimVals(ent, 'P31').some(c => qid(c.mainsnak.datavalue?.value) === 'Q5')) return;
      owners.push(cleanText((ent.labels?.en?.value) || t));
    }));
    const own = [...new Set(owners)].slice(0, 2);
    const ended = /\b(acquired|taken private|delisted|merged|dissolved|liquidat\w*|bankrupt\w*|ceased)\b/i.test(fate) || Boolean(f.defunct && wikiClean(f.defunct)) || /\b(?:was|were|has been|had been) (?:acquired|taken private|delisted|bought out)\b/i.test(lead.slice(0, 600));
    // an article that gives a private company type and an owner, with no stock listing in its infobox, says the company is private now
    const typ = wikiClean(f.type || '');
    const privNow = !ended && own.length > 0 && /\bprivate\b/i.test(typ) && !/\bpublic\b/i.test(typ) && !(f.traded_as && wikiListings(f.traded_as).length);
    if (own.length) add('Owner (Wikipedia)', own.join(', '));
    if (privNow) add('Delisting (Wikipedia)', clip(`its infobox gives the company type as "${cleanText(typ)}" and the owner as ${own.join(', ')}, with no stock listing`, 200));
    if (ended) { const ev = fate || (/[^.]*\b(?:acquired|taken private|delisted|bought out)\b[^.]*\./i.exec(lead)?.[0] || '').trim(); add('Delisting (Wikipedia)', clip(cleanText(ev || 'the article says the company was acquired, taken private or delisted'), 200)); }
    const tl = f.traded_as ? wikiListings(f.traded_as) : [];
    if (tl.length && !ended) add('Stock listing (Wikipedia)', tl.join('; '));
    const used = [own.length ? 'owner' : '', ended || privNow ? 'delisting' : '', tl.length && !ended ? 'listing' : ''].filter(Boolean);
    return { status: { ...base, state: used.length ? 'found' : 'not_found', detail: used.length ? `the article "${cleanText(title)}", last edited ${as_of || 'date not given'}: ${used.join(', ')} read from its ${ib ? 'infobox and opening paragraph' : 'opening paragraph'}` : `the article "${cleanText(title)}" names no owner, delisting or listing${ib ? ' in its infobox' : ' and has no company infobox'}`, url }, facts };
  } catch (err) { return { status: { ...base, state: 'unavailable', detail: reason(err) }, facts: [] }; }
}

// ---------- GLEIF ----------
type GleifRec = { id: string; attributes: { lei: string; entity: { legalName: { name: string }; jurisdiction?: string; status?: string; legalAddress?: { city?: string; country?: string }; headquartersAddress?: { city?: string; country?: string }; legalForm?: { id?: string; other?: string }; category?: string; subCategory?: string; creationDate?: string }; registration: { status?: string; lastUpdateDate?: string; initialRegistrationDate?: string } } };
async function readGleif(name: string, wdP: Promise<WdOut>, deadline: Deadline, confirm: (legal: string) => Promise<boolean> = async () => false): Promise<{ status: SourceStatus; facts: Fact[] }> {
  const fetched_at = nowIso();
  const base = { id: 'gleif' as const, name: SOURCE_NAMES.gleif, fetched_at };
  try {
    const nm = brandOf(name);
    const fullP = nm ? getJson<{ data?: GleifRec[] }>(`https://api.gleif.org/api/v1/lei-records?filter[fulltext]=${encodeURIComponent(nm)}&page[size]=10`, deadline).catch(() => ({ status: 0, json: null })) : Promise.resolve({ status: 0, json: null });
    const wd = await wdP;
    const lei = wd.lei, country = wd.country, wdBy = wd.status.state === 'found' ? wd.by || '' : '';
    let recs: GleifRec[] = [];
    if (lei) { const r = await getJson<{ data?: GleifRec }>(`https://api.gleif.org/api/v1/lei-records/${encodeURIComponent(lei)}`, deadline); if (r.json?.data) recs = [r.json.data]; }
    if (!recs.length && nm) { const r = await fullP; recs = ((r.json as { data?: GleifRec[] } | null)?.data || []).filter(x => normStrict(x.attributes.entity.legalName.name) === normStrict(nm) || (wdBy === 'website' && normName(x.attributes.entity.legalName.name) === normName(nm))); }
    if (!recs.length) return { status: { ...base, state: 'not_found', detail: lei ? `LEI ${lei} not returned` : `no legal entity record whose legal name matches ${name}` }, facts: [] };
    const active = recs.filter(r => (r.attributes.entity.status || '').toUpperCase() === 'ACTIVE');
    const pool = active.length ? active : recs;
    const iso2 = country ? COUNTRY_ISO[country.toLowerCase()] : undefined;
    const inCountry = iso2 ? pool.filter(r => r.attributes.entity.headquartersAddress?.country === iso2 || r.attributes.entity.legalAddress?.country === iso2) : [];
    // a name match is never used on its own. It needs a tie: the LEI listed in Wikidata, or exactly one match in the
    // country of a Wikidata item that was itself matched by the company's own website domain.
    let pick = lei ? pool[0] : wdBy === 'website' && inCountry.length === 1 ? inCountry[0] : undefined;
    let how = lei ? ' (the LEI listed in Wikidata)' : ` by legal name and country ${iso2}, the country of the Wikidata item matched by the website`;
    if (!pick) {
      // round 3: an exact legal name that the company's own site prints (for example in its footer) ties the record
      const ok = await Promise.all(pool.map(r => confirm(r.attributes.entity.legalName.name)));
      const conf = pool.filter((_, i) => ok[i]);
      if (conf.length === 1) { pick = conf[0]; how = " by exact legal name, printed on the company's own website"; }
    }
    if (!pick && wdBy !== 'website') return { status: { ...base, state: 'not_found', detail: `${pool.length} legal entit${pool.length === 1 ? 'y has' : 'ies have'} a name like ${name}, but nothing ties ${pool.length === 1 ? 'it' : 'them'} to this company (no LEI in Wikidata, no Wikidata item matched by the website domain, and the legal name is not printed on the company's own site), so none is used` }, facts: [] };
    if (!pick) return { status: { ...base, state: 'not_found', detail: `${pool.length} legal entit${pool.length === 1 ? 'y is' : 'ies are'} named ${name}${iso2 ? ` but ${inCountry.length === 0 ? 'none' : inCountry.length} in ${iso2}` : ' and the country is not known'}; not matched, to avoid the wrong company` }, facts: [] };
    // round 5: a record is used only if it is an operating company in the company's own country. Funds, sub-funds and
    // records in another country than the one the company is known by are never printed as its legal entity.
    {
      const e = pick.attributes.entity;
      const fund = /^FUND$/i.test(e.category || '') || /\b(sub.?fund|fund|sicav|ucits|fcp|unit trust|compartment)\b/i.test(`${e.legalForm?.other || ''} ${e.subCategory || ''} ${e.legalName.name}`);
      const cc = [e.headquartersAddress?.country, e.legalAddress?.country].filter(Boolean);
      const elsewhere = Boolean(iso2) && cc.length > 0 && !cc.includes(iso2!) && (!lei || !normName(e.legalName.name).startsWith(normName(nm)));
      if (fund || elsewhere) return { status: { ...base, state: 'not_found', detail: `a legal entity record (LEI ${pick.attributes.lei}) was found but did not match the company: ${fund ? 'it is an investment fund record, not an operating company' : `it is registered in ${cc.join(' and ')}, not ${iso2}`}; nothing from it is used` }, facts: [] };
    }
    const a = pick.attributes;
    const url = `https://search.gleif.org/#/record/${a.lei}`;
    const as_of = a.registration.lastUpdateDate ? dayOf(a.registration.lastUpdateDate) : undefined;
    const facts: Fact[] = [];
    const add = (field: string, value: string) => { if (value) facts.push({ field, value, source: 'gleif', source_name: SOURCE_NAMES.gleif, source_url: url, fetched_at, as_of }); };
    add('Legal entity', `${cleanText(a.entity.legalName.name)} (LEI ${a.lei})`);
    add('Legal jurisdiction', a.entity.jurisdiction || '');
    const hq = a.entity.headquartersAddress || a.entity.legalAddress;
    add('Registered headquarters (city, country)', [hq?.city, hq?.country].filter(Boolean).join(', '));
    add('Entity status', `${a.entity.status || 'not given'}; LEI registration ${a.registration.status || 'not given'}${a.registration.initialRegistrationDate ? ', first registered ' + dayOf(a.registration.initialRegistrationDate) : ''}`);
    // round 7: the ultimate parent the entity itself reports to GLEIF (accounting consolidation); a record of the same name is not a parent
    if (deadline.left() > 1500) {
      const up = await getJson<{ data?: GleifRec }>(`https://api.gleif.org/api/v1/lei-records/${encodeURIComponent(a.lei)}/ultimate-parent`, deadline, undefined, 2500).catch(() => ({ status: 0, json: null }));
      const pn = up.json?.data?.attributes?.entity?.legalName?.name;
      if (pn && up.json?.data?.attributes?.lei !== a.lei && normStrict(pn) !== normStrict(a.entity.legalName.name) && !/\b(trust|fund|nominee)\b/i.test(pn)) facts.push({ field: 'Ultimate parent (GLEIF)', value: `${cleanText(pn)} (LEI ${up.json?.data?.attributes?.lei})`, source: 'gleif', source_name: SOURCE_NAMES.gleif, source_url: `https://search.gleif.org/#/record/${up.json?.data?.attributes?.lei}`, fetched_at, as_of: up.json?.data?.attributes?.registration?.lastUpdateDate ? dayOf(up.json.data.attributes.registration.lastUpdateDate) : as_of });
    }
    const others = recs.length - 1;
    return { status: { ...base, state: 'found', detail: `matched LEI ${a.lei}${how}${others > 0 ? `; ${others} other entit${others === 1 ? 'y has' : 'ies have'} the same name` : ''}; record updated ${as_of || 'date not given'}`, url }, facts };
  } catch (err) { return { status: { ...base, state: 'unavailable', detail: reason(err) }, facts: [] }; }
}
export const COUNTRY_ISO: Record<string, string> = { 'united states': 'US', 'united states of america': 'US', 'india': 'IN', 'united kingdom': 'GB', 'germany': 'DE', 'france': 'FR', 'singapore': 'SG', 'united arab emirates': 'AE', 'saudi arabia': 'SA', 'australia': 'AU', 'canada': 'CA', 'japan': 'JP', 'netherlands': 'NL', 'sweden': 'SE', 'switzerland': 'CH', 'spain': 'ES', 'italy': 'IT', 'ireland': 'IE', 'israel': 'IL', 'indonesia': 'ID', 'malaysia': 'MY', 'philippines': 'PH', 'vietnam': 'VN', 'thailand': 'TH', 'brazil': 'BR', 'mexico': 'MX', 'south africa': 'ZA', 'nigeria': 'NG', 'kenya': 'KE', 'egypt': 'EG', 'qatar': 'QA', 'denmark': 'DK', 'norway': 'NO', 'finland': 'FI', 'belgium': 'BE', 'austria': 'AT', 'poland': 'PL', 'new zealand': 'NZ', 'south korea': 'KR', 'china': 'CN', 'hong kong': 'HK', 'luxembourg': 'LU' };

// ---------- GDELT ----------
const TAGS: [string, RegExp][] = [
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
export function tagHeadline(t: string): string[] { return TAGS.filter(([, re]) => re.test(t)).map(([k]) => k); }
let lastGdelt = 0;
async function readGdelt(name: string, deadline: Deadline): Promise<{ status: SourceStatus; news: NewsItem[] }> {
  const fetched_at = nowIso();
  const q = `"${name.replace(/"/g, '')}" sourcelang:english`;
  const url = `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(q)}&mode=artlist&format=json&maxrecords=25&timespan=90d&sort=datedesc`;
  const base = { id: 'gdelt' as const, name: SOURCE_NAMES.gdelt, fetched_at, url: `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(q)}&mode=artlist&timespan=90d&sort=datedesc` };
  if (!name || name.replace(/[^a-z0-9]/gi, '').length < 3) return { status: { ...base, state: 'skipped', detail: 'company name too short to search news safely' }, news: [] };
  // GDELT asks for at most one request every 5 seconds
  const wait = 5000 - (Date.now() - lastGdelt);
  if (wait > 0 && wait > deadline.left() - 2000) return { status: { ...base, state: 'unavailable', detail: 'GDELT allows one request every 5 seconds; try again shortly' }, news: [] };
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  lastGdelt = Date.now();
  try {
    const r = await getText(url, { deadline, accept: 'application/json', maxBytes: 2_000_000, ms: Math.min(5000, deadline.left()) });
    if (r.status === 429) return { status: { ...base, state: 'unavailable', detail: 'GDELT rate limit reached (HTTP 429)' }, news: [] };
    if (r.status !== 200) return { status: { ...base, state: 'unavailable', detail: `HTTP ${r.status}` }, news: [] };
    let j: { articles?: { url: string; title: string; seendate: string; domain: string; language?: string }[] } = {};
    try { j = JSON.parse(r.text); } catch { return { status: { ...base, state: 'unavailable', detail: 'GDELT answered with an error message, not data' }, news: [] }; }
    const nameRe = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    const seen = new Set<string>();
    const news: NewsItem[] = [];
    for (const a of j.articles || []) {
      const title = clip(cleanText(a.title || ''), 200);
      if (!title || !nameRe.test(title)) continue;
      const key = title.toLowerCase().slice(0, 60);
      if (seen.has(key)) continue;
      seen.add(key);
      const d = /^(\d{4})(\d\d)(\d\d)/.exec(a.seendate || '');
      const tags = tagHeadline(title);
      const redacted = PERSON_ROLE.test(title) || INSTRUCTION.test(title) || EMAIL.test(title);
      news.push({ title: redacted ? 'Headline names a person, so it is not shown here; open the link to read it' : title, url: a.url, outlet: a.domain, date: d ? `${d[1]}-${d[2]}-${d[3]}` : '', tags, redacted, source: 'gdelt' });
      if (news.length >= 8) break;
    }
    return { status: { ...base, state: news.length ? 'found' : 'not_found', detail: news.length ? `${news.length} headline${news.length === 1 ? '' : 's'} naming ${name} in the last 90 days` : `no English headline naming ${name} in the last 90 days` }, news };
  } catch (err) { return { status: { ...base, state: 'unavailable', detail: reason(err) }, news: [] }; }
}

// ---------- SEC EDGAR ----------
let tickerCache: { at: number; rows: { cik: string; ticker: string; title: string }[] } | null = null;
let tickerFlight: Promise<{ cik: string; ticker: string; title: string }[]> | null = null;
function secTickers(deadline: Deadline) {
  if (tickerCache && Date.now() - tickerCache.at < 6 * 3600 * 1000) return Promise.resolve(tickerCache.rows);
  if (!tickerFlight) { tickerFlight = secTickersFetch(deadline); tickerFlight.catch(() => null).finally(() => { tickerFlight = null; }); }
  return tickerFlight;
}
async function secTickersFetch(deadline: Deadline) {
  const r = await getJson<Record<string, { cik_str: number; ticker: string; title: string }>>('https://www.sec.gov/files/company_tickers.json', deadline, SEC_UA);
  if (!r.json) throw new Error(r.status === 403 ? 'SEC refused the request (HTTP 403)' : `HTTP ${r.status}`);
  tickerCache = { at: Date.now(), rows: Object.values(r.json).map(x => ({ cik: String(x.cik_str), ticker: x.ticker, title: x.title })) };
  return tickerCache.rows;
}
type SecUnit = { end: string; val: number; fy?: number; fp?: string; form: string; filed: string; start?: string };
async function readSec(name: string, cikReq: string | undefined, tickerReq: string | undefined, deadline: Deadline, domain: string, wdP: Promise<WdOut>, confirm: (legal: string) => Promise<boolean> = async () => false): Promise<{ status: SourceStatus; facts: Fact[]; filings: LookupResult['filings']; fye?: string; candidates?: string[]; cands?: Cand[]; assumed?: string }> {
  const fetched_at = nowIso();
  const base = { id: 'sec' as const, name: SOURCE_NAMES.sec, fetched_at };
  try {
    // the SEC company list and Wikidata are read at the same time; a CIK or ticker listed in Wikidata wins
    // the filings of a likely registrant are fetched while Wikidata is still being read (saves a round trip); used only if tied below
    const subMemo = new Map<string, Promise<any[]>>();
    const concepts = ['Revenues', 'RevenueFromContractWithCustomerExcludingAssessedTax', 'SellingGeneralAndAdministrativeExpense', 'OperatingIncomeLoss'];
    const subFor = (ck: string) => { const k = ck.replace(/^0+/, ''); if (!subMemo.has(k)) { const c10 = k.padStart(10, '0'); const subUrl = `https://data.sec.gov/submissions/CIK${c10}.json`; subMemo.set(k, Promise.all([
      getJson<{ name: string; website?: string; addresses?: { business?: { city?: string; stateOrCountry?: string } }; sicDescription?: string; fiscalYearEnd?: string; tickers?: string[]; filings?: { recent?: { form: string[]; filingDate: string[]; accessionNumber: string[]; primaryDocument: string[]; items?: string[] } } }>(subUrl, deadline, SEC_UA),
      ...concepts.map(k => getJson<{ units?: { USD?: SecUnit[] } }>(`https://data.sec.gov/api/xbrl/companyconcept/CIK${c10}/us-gaap/${k}.json`, deadline, SEC_UA).catch(() => ({ status: 0, json: null }))),
    ])); } return subMemo.get(k) as Promise<any[]>; };
    const rowsEarly = cikReq ? null : await secTickers(deadline).catch(() => null);
    if (cikReq) subFor(cikReq);
    else if (rowsEarly) { const n0 = normStrict(brandOf(name)); const ex = rowsEarly.filter(r => normStrict(r.title) === n0); const byT0 = tickerReq ? rowsEarly.find(r => r.ticker.toUpperCase() === tickerReq.toUpperCase()) : undefined; const pre = !ex.length && n0.length >= 3 ? rowsEarly.filter(r => normStrict(r.title).startsWith(n0 + ' ')) : []; const sp = byT0 || (new Set(ex.map(x => x.cik)).size === 1 ? ex[0] : undefined) || (new Set(pre.map(x => x.cik)).size === 1 ? pre[0] : undefined); if (sp) subFor(String(sp.cik)); }
    const [rowsPre, wd] = [rowsEarly, await wdP];
    const cikIn = cikReq || wd.cik;
    const ticker = tickerReq || wd.ticker;
    const wdBy = wd.status.state === 'found' ? wd.by || '' : '';
    const wdCity = wd.city || '';
    let cik = cikIn ? cikIn.replace(/^0+/, '') : '';
    let nameOnly = false;
    let secCand: string[] = [];
    let tie = '';
    let exactOne = false;
    let edgarName = false;
    let assumed = '';
    let secCands: Cand[] = [];
    if (!cik) {
      if (!rowsPre) throw new Error('the SEC company list could not be read');
      const rows = rowsPre;
      const byT = ticker ? rows.find(r => r.ticker.toUpperCase() === ticker.toUpperCase()) : undefined;
      const n = normStrict(brandOf(name));
      const uniq = (xs: typeof rows) => [...new Map(xs.map(x => [x.cik, x])).values()];
      const byN = uniq(rows.filter(r => normStrict(r.title) === n));
      const byP = n.length >= 3 ? uniq(rows.filter(r => normStrict(r.title).startsWith(n + ' '))) : [];
      const pool = byN.length ? byN : byP;
      const cands = pool.slice(0, 4).map(r => `${cleanText(r.title)} (SEC CIK ${r.cik}, ticker ${r.ticker})`);
      secCands = pool.slice(0, 4).map(r => ({ label: cleanText(r.title), desc: `US SEC registrant, ticker ${r.ticker}`, cik: r.cik, ticker: r.ticker, exact: byN.some(x => x.cik === r.cik), from: 'SEC EDGAR' }));
      exactOne = byN.length === 1;
      if (!byT && pool.length > 1) return { status: { ...base, state: 'not_found', detail: `more than one SEC registrant has a name starting ${name}: ${cands.join('; ')}; none is used without the domain or ticker` }, facts: [], filings: [], candidates: cands, cands: secCands };
      let hit = byT || pool[0];
      // round 7: the ticker list drops names that were bought or delisted. EDGAR's own company name search still holds them,
      // so an exact name match there (one registrant only) is read, and the tie rules below still apply
      let viaEdgar = false;
      if (!hit && n.length >= 3) {
        const old = await edgarByName(brandOf(name), deadline).catch(() => [] as { cik: string; entity: string }[]);
        if (old.length === 1) { hit = { cik: old[0].cik, ticker: '', title: old[0].entity }; viaEdgar = true; exactOne = true; secCands = [{ label: cleanText(old[0].entity), desc: 'US SEC registrant (not in the current ticker list)', cik: old[0].cik, exact: true, from: 'SEC EDGAR' }]; }
        else if (old.length > 1) return { status: { ...base, state: 'not_found', detail: `more than one SEC registrant is named ${name} in EDGAR's name search; none is used without the domain or ticker` }, facts: [], filings: [] };
      }
      if (hit && !byT) nameOnly = true;
      if (viaEdgar) edgarName = true;
      if (!hit) return { status: { ...base, state: 'not_found', detail: `no exact name match in the SEC EDGAR company list or its name search for ${name}${ticker ? ` or ticker ${ticker}` : ''} (EDGAR lists US listed and US registered companies; give the ticker if it is listed)` }, facts: [], filings: [] };
      cik = hit.cik;
      if (nameOnly) secCand = cands;
    }
    let c10 = cik.padStart(10, '0');
    const subUrl = `https://data.sec.gov/submissions/CIK${c10}.json`;
    let [sub, ...con] = await subFor(cik) as [{ status: number; json: any }, ...{ status: number; json: { units?: { USD?: SecUnit[] } } | null }[]];
    if (!sub.json) return { status: { ...base, state: 'unavailable', detail: sub.status === 403 ? 'SEC refused the request (HTTP 403)' : `HTTP ${sub.status}` }, facts: [], filings: [] };
    let s = sub.json;
    // round 7: an American depositary receipt record (name ending /ADR, or only F-6 depositary filings) is not the company:
    // its year end, filings and facts belong to the depositary, so nothing from it is used
    {
      const fm: string[] = s.filings?.recent?.form || [];
      if (/(\/ADR\b|\bADR\b|\bADS\b|american depositary|\bdepositary\b)/i.test(String(s.name || '')) || (fm.length > 0 && fm.some(f => /^F-6/.test(f)) && !fm.some(f => /^(10-K|10-Q|20-F|40-F|6-K|8-K|S-1|F-1|F-3|F-4)/.test(f)))) {
        return { status: { ...base, state: 'not_found', detail: `${cleanText(s.name)} (CIK ${cik}) is an American depositary receipt record, not the company itself, so nothing from it is used: its fiscal year end and filings belong to the depositary, and the company's own annual report states its year end` }, facts: [], filings: [] };
      }
    }
    if (nameOnly) {
      const site = normaliseDomain(String(s.website || ''));
      const siteOk = Boolean(domain && site && (site === domain || site.endsWith('.' + domain) || domain.endsWith('.' + site)));
      // or: its business address city equals the headquarters city of the Wikidata item matched by the company's own website
      const city = (x: string) => plain(x).replace(/\bcity\b/g, '').replace(/[^a-z]/g, '');
      const secCity = s.addresses?.business?.city || '';
      const cityOk = wdBy === 'website' && Boolean(wdCity) && Boolean(secCity) && city(wdCity) === city(secCity);
      // round 3: or the company's own site prints this exact legal name; or no website was given and the name typed is
      // exactly this registrant's legal name (the only exact match in EDGAR), which is then stated as an assumption
      const legalOk = !siteOk && !cityOk && domain ? await confirm(s.name) : false;
      // or: the only exact legal name match in EDGAR, an active filer, whose name equals the website name (figma.com and Figma, Inc.),
      // and no country conflict with Wikidata
      const st = s.addresses?.business?.stateOrCountry || '';
      const usState = /^(A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY])$/.test(st);
      const conflict = Boolean(wd.country) && !/united states/i.test(wd.country || '') && usState;
      const recentForms = (s.filings?.recent?.form || []).map((f: string, i: number) => ({ f, d: s.filings?.recent?.filingDate[i] || '' })).filter((x: { f: string; d: string }) => /^(10-K|10-Q|8-K|20-F|S-1|6-K)$/.test(x.f) && Date.now() - Date.parse(x.d) < 730 * 86400000).length;
      const deregSeen = (s.filings?.recent?.form || []).some((f: string) => /^(15-12B|15-12G|15-15D|15F-12B|15F-12G|15F-15D|25|25-NSE)$/.test(f)) && Date.now() - Date.parse(s.filings?.recent?.filingDate?.[0] || '1970-01-01') < 1100 * 86400000;
      const dom0 = compact(domain.split('.')[0] || '');
      const domainOk = !siteOk && !cityOk && !legalOk && Boolean(domain) && exactOne && (compact(normStrict(s.name)) === dom0 || (edgarName && compact(coreName(s.name)) === dom0)) && (recentForms > 0 || deregSeen) && !conflict;
      const exactAssume = !siteOk && !cityOk && !legalOk && !domainOk && !domain && exactOne && (recentForms > 0 || deregSeen);
      tie = siteOk ? 'the website listed in EDGAR' : cityOk ? 'the same headquarters city as the Wikidata item matched by the website' : legalOk ? "its exact legal name, printed on the company's own website" : domainOk ? `its exact legal name, the only one in EDGAR, matching the website name ${domain}` : 'an exact legal name match (no website given)';
      if (exactAssume) assumed = `${cleanText(s.name)} (SEC CIK ${cik}), the only SEC registrant whose legal name is exactly "${cleanText(brandOf(name))}"`;
      if (!siteOk && !cityOk && !legalOk && !domainOk && !exactAssume) {
        return { status: { ...base, state: 'not_found', detail: `an SEC registrant named ${cleanText(s.name)} (CIK ${cik}${secCity ? ', business address ' + cleanText(secCity) : ''}) has a matching name, but nothing ties it to ${domain || name} (no matching website, ticker, Wikidata CIK, headquarters city or legal name on its site), so it is not used` }, facts: [], filings: [], candidates: secCand, cands: secCands };
      }
    }
    // round 6: a company that registered again under a newer CIK (for example a new listing after an earlier take-private)
    // is read from the newest record; the older CIK is named so the switch is visible
    let olderNote = '';
    {
      const lastOf = (j: any): string => j?.filings?.recent?.filingDate?.[0] || '';
      if (lastOf(s) && Date.now() - Date.parse(lastOf(s)) > 365 * 86400000) {
        const nx = await newerCik(s.name, cik, deadline).catch(() => null);
        if (nx && lastOf(nx.json) > lastOf(s)) {
          const [sub2, ...con2] = await subFor(nx.cik);
          if (sub2?.json) { olderNote = `; an older registration under the same name, CIK ${cik} (${cleanText(s.name)}), last filed ${lastOf(s)}`; cik = nx.cik; c10 = cik.padStart(10, '0'); s = sub2.json; con = con2; }
        }
      }
    }
    const browse = `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${c10}`;
    const facts: Fact[] = [];
    const add = (field: string, value: string, as_of?: string, url = browse) => { if (value) facts.push({ field, value, source: 'sec', source_name: SOURCE_NAMES.sec, source_url: url, fetched_at, as_of }); };
    add('SEC registrant', `${cleanText(s.name)} (CIK ${cik})${s.sicDescription ? ', SIC: ' + s.sicDescription : ''}${olderNote}`);
    const fye = s.fiscalYearEnd && /^\d{4}$/.test(s.fiscalYearEnd) ? s.fiscalYearEnd : undefined;
    if (fye) add('Fiscal year ends', `${MONTHS[Number(fye.slice(0, 2)) - 1]} ${Number(fye.slice(2))}`);
    const rec = s.filings?.recent;
    const filings: LookupResult['filings'] = [];
    if (rec) {
      for (let i = 0; i < rec.form.length && filings.length < 8; i++) {
        if (!/^(10-K|10-Q|8-K|20-F|6-K|S-1|DEF 14A)$/.test(rec.form[i])) continue;
        const acc = rec.accessionNumber[i].replace(/-/g, '');
        filings.push({ form: rec.form[i], date: rec.filingDate[i], items: rec.items?.[i] || '', url: `https://www.sec.gov/Archives/edgar/data/${cik}/${acc}/${rec.primaryDocument[i]}` });
      }
      // read what each recent 8-K item actually says (first sentences of the item), so a filing is never described by its code alone
      const want = ['1.01', '2.01', '2.05', '1.05', '1.02', '2.06', '5.02', '8.01'];
      const tgt = filings.filter(f => f.form === '8-K' && Date.now() - Date.parse(f.date) < 365 * 86400000 && f.items.split(',').some(i => want.includes(i))).slice(0, 4);
      await Promise.all(tgt.map(async f => {
        try {
          const r = await getText(f.url, { deadline, ua: SEC_UA, maxBytes: 700_000, ms: 3000 });
          const it = want.find(i => f.items.split(',').includes(i)) as string;
          if (r.status === 200) { const sm = itemSummary(r.text, it); f.summaryItem = it; if (sm) f.summary = sm; }
        } catch { /* the item code is still shown */ }
      }));
      const k = rec.form.findIndex((f: string) => f === '10-K' || f === '20-F');
      if (k >= 0) add('Latest annual report', `${rec.form[k]} filed ${rec.filingDate[k]}`, rec.filingDate[k]);
    }
    const annual = (u?: SecUnit[]) => (u || []).filter(x => (x.form === '10-K' || x.form === '20-F') && x.fp === 'FY' && x.start && (Date.parse(x.end) - Date.parse(x.start)) > 300 * 86400000).sort((a, b) => b.end.localeCompare(a.end) || b.filed.localeCompare(a.filed));
    const conceptUrl = (k: string) => `https://data.sec.gov/api/xbrl/companyconcept/CIK${c10}/us-gaap/${k}.json`;
    const revRows = [...annual(con[0].json?.units?.USD), ...annual(con[1].json?.units?.USD)].sort((a, b) => b.end.localeCompare(a.end));
    const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
    if (revRows[0]) {
      const r0 = revRows[0];
      const prior = revRows.find(r => r.end.slice(0, 4) === String(Number(r0.end.slice(0, 4)) - 1));
      const growth = prior && prior.val > 0 ? ` (prior year ${money(prior.val)}, change ${(((r0.val - prior.val) / prior.val) * 100).toFixed(1)}%)` : '';
      add('Annual revenue (filed)', `${money(r0.val)} for the year ended ${r0.end}, ${r0.form} filed ${r0.filed}${growth}`, r0.filed, conceptUrl(con[0].json && annual(con[0].json.units?.USD)[0]?.end === r0.end ? concepts[0] : concepts[1]));
    }
    const sga = annual(con[2].json?.units?.USD)[0];
    if (sga) add('Selling, general and administrative expense (filed)', `${money(sga.val)} for the year ended ${sga.end}, ${sga.form} filed ${sga.filed}`, sga.filed, conceptUrl(concepts[2]));
    const op = annual(con[3].json?.units?.USD)[0];
    if (op) add('Operating income or loss (filed)', `${money(op.val)} for the year ended ${op.end}, ${op.form} filed ${op.filed}`, op.filed, conceptUrl(concepts[3]));
    const last = rec?.filingDate?.[0];
    // round 5: only a deregistration form ends a listing. Form D notices mean a private company that raised money.
    // round 6: a Form 15 with no periodic report after it ends the registration even when it is recent, and the owner is
    // read from the merger or change in control 8-K filed around it
    const forms0: string[] = rec?.form || [];
    const stale0 = Boolean(last) && Date.now() - Date.parse(last as string) > 540 * 86400000;
    // round 7: an exchange delisting notice (Form 25) with no periodic report after it, and a merger or change in control 8-K
    // around it, ends the listing too (a transfer to another exchange files a Form 25 as well, but its reports carry on)
    // the merger or change in control 8-K is the nearest one filed up to 120 days before the notice (hundreds of Form 4 filings can sit between them)
    const mergerAt = (k: number): number => { const dk = Date.parse(rec?.filingDate?.[k] || ''); for (let i = Math.max(0, k - 6); i < Math.min(forms0.length, k + 900); i++) { if (!/^8-K/.test(forms0[i]) || !/\b(5\.01|2\.01)\b/.test(rec?.items?.[i] || '')) continue; const gap = (dk - Date.parse(rec?.filingDate?.[i] || '')) / 86400000; if (gap >= -6 && gap <= 120) return i; } return -1; };
    const noReportAfter = (k: number) => k >= 0 && !forms0.slice(0, k).some(f => /^(10-K|10-Q|20-F|6-K|40-F)$/.test(f)) && forms0.some(f => /^(10-K|10-Q|20-F|8-K|6-K|S-1|F-1)$/.test(f));
    const k15 = forms0.findIndex(f => /^(15-12B|15-12G|15-15D|15F-12B|15F-12G|15F-15D)$/.test(f));
    const k25 = forms0.findIndex(f => /^(25-NSE|25)$/.test(f));
    const dk0 = k15 >= 0 ? k15 : (stale0 || (noReportAfter(k25) && mergerAt(k25) >= 0)) && k25 >= 0 ? k25 : -1;
    const deregNow = dk0 >= 0 && noReportAfter(dk0);
    if (rec && last && (stale0 || deregNow)) {
      const forms: string[] = forms0;
      const dk = dk0;
      if (deregNow) {
        add('SEC filing activity', `${/^25/.test(forms[dk]) ? 'listing ended' : 'registration ended'}: Form ${forms[dk]} filed ${rec.filingDate[dk]}${/^25/.test(forms[dk]) ? " (the exchange's delisting notice)" : ''}${last !== rec.filingDate[dk] ? ` (the last filing of any kind was on ${last})` : ''}, so this SEC record is no longer a listed or reporting company`, rec.filingDate[dk]);
        const mi = mergerAt(dk);
        if (mi >= 0) {
          const url8 = `https://www.sec.gov/Archives/edgar/data/${cik}/${rec.accessionNumber[mi].replace(/-/g, '')}/${rec.primaryDocument[mi]}`;
          try {
            const r8 = await getText(url8, { deadline: deadline.left() > 2000 ? deadline : new Deadline(2000), ua: SEC_UA, maxBytes: 1_200_000, ms: 3000 });
            const o = r8.status === 200 ? ownerFrom(r8.text) : null;
            if (o) { add('Owner after deregistration', o.owner, rec.filingDate[mi], url8); if (o.text) add('Owner after deregistration, filing text', o.text, rec.filingDate[mi], url8); }
          } catch { /* the registration note still stands */ }
        }
      }
      else if (forms.length && forms.every(f => /^D(\/A)?$/.test(f))) add('SEC private offerings', `files only Form D notices of private fundraising, the last on ${last}; a private company, not a listed one`, last);
      else add('SEC last filing', `last filing on ${last}`, last);
    }
    return { status: { ...base, state: 'found', detail: `CIK ${cik}${nameOnly ? ' (name match tied by ' + tie + ')' : ticker ? ' (by ticker ' + ticker.toUpperCase() + ')' : cikIn ? ' (CIK listed in Wikidata or chosen as a candidate)' : ''}; ${filings.length} recent filings listed`, url: browse }, facts, filings, fye, assumed: assumed || undefined };
  } catch (err) { const m = err instanceof Error ? err.message : ''; return { status: { ...base, state: 'unavailable', detail: /SEC refused|HTTP/.test(m) ? m : reason(err) }, facts: [], filings: [] }; }
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const SEC_8K_ITEMS: Record<string, string> = { '1.01': 'material agreement signed', '1.02': 'material agreement ended', '2.01': 'acquisition or disposal completed', '2.02': 'results announced', '2.05': 'exit or restructuring costs', '2.06': 'material impairment', '5.02': 'change in directors or officers', '5.07': 'shareholder vote', '7.01': 'Regulation FD disclosure', '8.01': 'other events', '9.01': 'financial statements and exhibits', '1.05': 'material cybersecurity incident' };

// ---------- orchestrator ----------
const cache = new Map<string, { at: number; value: LookupResult }>();
const GENERIC_NAME = /\b(unnamed|anonymous|undisclosed|confidential|series [a-f]|startup|start-up|scale-?up|prospect)\b|^(a|an|some|our|their|one)\s/i;
export interface LookupRequest { name?: string; domain?: string; ticker?: string; cik?: string; pages?: string[]; sec?: boolean; news?: boolean; nested?: boolean; budget?: number; context?: string }
const skippedResult = (name: string, domain: string, detail: string): LookupResult => { const at = nowIso(); return { query: { name, domain }, started_at: at, sources: (['website', 'wikidata', 'gleif', 'sec'] as SourceId[]).map(id => ({ id, name: SOURCE_NAMES[id], state: 'skipped' as const, detail, fetched_at: at })), facts: [], pages: [], news: [], filings: [], candidates: [], dropped_blocks: 0 }; };
export const lookupsOff = () => Boolean((globalThis as { HELIX_LOOKUP_OFF?: boolean }).HELIX_LOOKUP_OFF || (typeof process !== 'undefined' && process.env?.HELIX_LOOKUP_OFF === '1'));
function mergeCands(xs: Cand[]): Cand[] {
  const out: Cand[] = [];
  for (const c of xs) {
    const d = c.domain ? ownSite(c.domain) : '';
    const same = out.find(o => (d && o.domain && normaliseDomain(o.domain) === d) || (c.cik && o.cik === c.cik) || (c.qid && o.qid === c.qid));
    if (same) { same.domain ||= d || undefined; same.cik ||= c.cik; same.ticker ||= c.ticker; same.qid ||= c.qid; same.exact ||= c.exact; if (!same.desc || same.desc === 'no description') same.desc = c.desc; if (!same.from.includes(c.from)) same.from += ' and ' + c.from; }
    else out.push({ ...c, domain: d || undefined });
  }
  return out;
}
export function candLine(c: Cand): string { return `${c.label}${c.domain ? ' (' + c.domain + ')' : ''}${c.ticker ? ', ticker ' + c.ticker : ''}: ${c.desc} [found in ${c.from}]`; }
export async function companyLookup(req: LookupRequest): Promise<LookupResult> {
  const name = cleanText(String(req.name || '')).slice(0, 120);
  let domain = ownSite(String(req.domain || ''), name);
  const domainGiven = Boolean(domain);
  const thirdHost = req.domain && !domain ? normaliseDomain(String(req.domain)) : '';
  const pages = req.pages && req.pages.length ? req.pages : ['about', 'newsroom', 'careers', 'security'];
  const key = JSON.stringify([name.toLowerCase(), domain, pages, req.ticker || '', req.cik || '', Boolean(req.nested)]);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  if (lookupsOff()) return skippedResult(name, domain, 'lookups are off in this offline test run');
  if (!domain && (!name || GENERIC_NAME.test(name))) return skippedResult(name, domain, name ? 'the name given describes a company but does not name one; give the company name or its website domain' : 'no company name or domain given');
  const t0 = Date.now();
  const deadline = new Deadline(req.budget ?? TOTAL_MS);
  const started_at = nowIso();
  // Every source starts at once so the total time is the slowest source, not the sum. Wikidata can add the domain,
  // the SEC CIK and the LEI; those are used when they arrive in time.
  const wdP = readWikidata(name, domain, deadline);
  let siteP = domain ? readWebsite(domain, pages, deadline) : null;
  const jobsGuessP = req.nested ? Promise.resolve([] as (JobsRead | null)[]) : startJobs(name, domain, deadline);
  const probeP = !domain && !req.nested && !req.cik ? probeBrandDomains(name, deadline) : Promise.resolve([] as Cand[]);
  if (req.sec !== false) secTickers(deadline).catch(() => null);
  let siteDoneP: Promise<{ status: SourceStatus; pages: PageRead[]; news?: NewsItem[] }> | null = siteP;
  const confirm = async (legal: string) => siteNamesLegal(siteDoneP ? (await siteDoneP).pages : [], legal);
  const gleifP = name ? readGleif(name, wdP, deadline, confirm) : null;
  const secP = req.sec !== false && (name || req.cik) ? readSec(name, req.cik, req.ticker, deadline, domain, wdP, confirm) : null;
  const wd = await wdP;
  // round 7: the Wikipedia article of the company Wikidata matched (owner, delisting, listing)
  const wikiP = wd.wikiTitle && !req.nested ? readWikipedia(wd.wikiTitle, deadline) : Promise.resolve(null);
  if (!domain && wd.website) { domain = ownSite(wd.website); if (domain) { siteP = readWebsite(domain, pages, deadline); siteDoneP = siteP; } }
  const label = name || (wd.facts[0]?.value || '').split(':')[0];
  const wdBy = wd.status.state === 'found' ? wd.by || '' : '';
  const noSite = { status: { id: 'website' as const, name: SOURCE_NAMES.website, state: 'skipped' as const, detail: thirdHost ? `the address given is on ${thirdHost}, a third party site, not the company's own website, so it is not read` : req.domain ? 'the domain given is not a public website name (IP addresses, local and internal names are never fetched)' : 'no website domain given and none found in Wikidata', fetched_at: nowIso() }, pages: [] as PageRead[] };
  const siteDone = siteP ?? Promise.resolve(noSite);
  const site = await siteDone;
  // a thin site that links to the same brand on another domain (circles.life to circles.co): read that one too
  if (domain && site.status.state === 'found' && site.pages.length < 3 && deadline.left() > 2500) {
    const root = compact(domain.split('.')[0]);
    const linkedSister = (site.pages[0]?.ext || []).map(h => h.replace(/^www\./, '')).find(h => h !== domain && !sameSite(h, domain) && compact(h.split('.')[0]) === root && h.split('.').length === 2);
    // not linked: the same name on .co or .com is read only if its own pages name the domain given (circles.co names Circles.Life)
    const tryOn = linkedSister ? [linkedSister] : ['co', 'com'].map(t => `${domain.split('.')[0]}.${t}`).filter(h => h !== domain).slice(0, 1);
    const sister = tryOn[0];
    if (sister) {
      const more = await readWebsite(sister, pages, deadline).catch(() => null);
      const backLink = (x: { pages: PageRead[] }) => x.pages.some(p => (p.text || '').toLowerCase().includes(domain.toLowerCase()) || (p.blocks || []).some(b => b.toLowerCase().includes(domain.toLowerCase())));
      if (more && more.status.state === 'found' && (linkedSister || backLink(more))) {
        site.pages.push(...more.pages);
        (site as { news?: NewsItem[] }).news = [...((site as { news?: NewsItem[] }).news || []), ...(more.news || [])];
        site.status = { ...site.status, detail: `${site.status.detail}; also read ${sister}, the same brand's ${linkedSister ? `site linked from ${domain}` : `company site, whose own pages name ${domain}`} (${more.status.detail})` };
      }
    }
  }
  const links = [...new Set(site.pages.flatMap(p => p.boards || []))];
  const ghLinks = [...new Set(site.pages.flatMap(p => p.gh || []))];
  const france = /^france$/i.test(wd.country || '') || /\.fr$/.test(domain);
  const asxTick = (() => { const v = wd.facts.find(f => f.field.startsWith('Stock exchange'))?.value || ''; const m = /Australian Securities Exchange \(([A-Z0-9]{2,6})\)/.exec(v); if (m) return m[1]; const l = site.pages.flatMap(p => p.listing || []).find(x => /^(ASX|Australian Securities Exchange)$/.test(x.exchange) && x.ticker); return l?.ticker || ''; })();
  const asxP = asxTick && !req.nested ? readAsx(asxTick, deadline).catch(() => null) : Promise.resolve(null);
  const [gleif, sec, jobs, gh, fr, wiki] = await Promise.all([
    gleifP ?? Promise.resolve({ status: { id: 'gleif' as const, name: SOURCE_NAMES.gleif, state: 'skipped' as const, detail: 'no company name to search', fetched_at: nowIso() }, facts: [] as Fact[] }),
    secP ?? Promise.resolve(null),
    req.nested ? Promise.resolve(null) : finishJobs(label, links, jobsGuessP, deadline, wd.country || ''),
    req.nested ? Promise.resolve(null) : readGithub(label, domain, ghLinks, deadline),
    france && !req.nested ? readFrance(label, wd.city || '', deadline) : Promise.resolve(null),
    wikiP,
  ]);
  // no country in Wikidata, but most open roles sit in France: the French register is checked too
  let fr2 = fr;
  if (!fr2 && !req.nested && !wd.country && jobs?.jobs && boardInCountry(jobs.jobs, 'france') && deadline.left() > 1200) fr2 = await readFrance(label, (jobs.jobs.locs.find(([l]) => /paris|lyon|lille|toulouse|nantes|marseille|bordeaux/i.test(l))?.[0] || '').split(/[,;]/)[0], deadline);
  const sources: SourceStatus[] = [site.status, wd.status, gleif.status];
  if (wiki) sources.push(wiki.status);
  if (sec) sources.push(sec.status);
  if (jobs) sources.push(jobs.status);
  if (gh) sources.push(gh.status);
  if (fr2) sources.push(fr2.status);
  const news: NewsItem[] = [...((site as { news?: NewsItem[] }).news || [])].sort((a, b) => b.date.localeCompare(a.date));
  const facts: Fact[] = [...wd.facts, ...(wiki?.facts || []), ...gleif.facts, ...(sec?.facts || []), ...(fr2?.facts || [])];
  const exchange = (await asxP) || undefined;
  let result: LookupResult = { query: { name, domain }, started_at, sources, facts, pages: site.pages, news, exchange, filings: sec?.filings || [], country: wd.country, industry: wd.industry, candidates: [...wd.candidates, ...(sec?.candidates || [])], dropped_blocks: site.pages.reduce((n, p) => n + (p.dropped || 0), 0), jobs: jobs?.jobs, github: gh?.gh };
  if (sec?.assumed) result.assumed = sec.assumed;
  // Round 3: a bare name that could be more than one company. The tool states which one it assumed, answers for it,
  // and gives short facts for up to two others, each kept apart. It never merges facts across candidates.
  if (!domainGiven && !req.nested && !req.cik) {
    const probes = await probeP;
    const self: Cand[] = wd.status.state === 'found' ? [{ label: cleanText(wd.label || label), desc: clip(cleanText((wd.facts[0]?.value || '').split(': ').slice(1).join(': ') || 'Wikidata item'), 90), domain: domain || undefined, cik: wd.cik, qid: (wd.status.url || '').split('/').pop(), exact: true, from: 'Wikidata' }] : sec?.status.state === 'found' ? [{ label: cleanText((sec.facts[0]?.value || label).split(' (CIK')[0]), desc: 'US SEC registrant', cik: /CIK (\d+)/.exec(sec.status.detail)?.[1], exact: true, from: 'SEC EDGAR' }] : [];
    const cands = mergeCands([...self, ...(wd.cands || []), ...(sec?.cands || []), ...probes]);
    result.cands = cands;
    result.candidates = cands.map(candLine);
    const exact = cands.filter(c => c.exact);
    const primaryKnown = self.length > 0;
    // round 5: a match by name alone never stands on its own while another company of that name was found
    if (exact.length >= 2 || (!primaryKnown && cands.length >= 1) || (primaryKnown && wdBy !== 'website' && cands.length >= 2)) {
      // no candidate is picked for the user: up to three are looked up side by side and each keeps its own facts
      // round 4: the candidate that fits the seller's own words is ranked first; weight of record only breaks ties
      const STOP = /^(with|that|this|from|your|their|they|them|have|will|into|over|more|most|than|sell|sells|selling|platform|software|solution|solutions|product|products|tool|tools|teams?|company|companies|business|helps?|using|based|built|make|makes|every|other|about|which|where|when|what|while|also|only|data|service|services|system|systems)$/;
      const ctx = new Set(String(req.context || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3 && !STOP.test(w)));
      const stem = (w: string) => w.replace(/(ing|ion|ions|ed|es|s)$/, '');
      const ctxS = new Set([...ctx].map(stem));
      const fitText = (t: string) => new Set(t.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3 && ctxS.has(stem(w)))).size;
      const score = (c: Cand) => fitText(c.desc) * 3 + (c.exact ? 4 : 0) + (c.cik ? 2 : 0) + (c.domain ? 1 : 0);
      const ranked = [...cands].filter(c => c.domain || c.cik).sort((x, y) => score(y) - score(x)).slice(0, 3);
      const budget = Math.max(2500, Math.min(4500, 8800 - (Date.now() - t0)));
      const nest = (c: Cand) => companyLookup({ name: c.label, domain: c.domain, cik: c.cik, pages: ['newsroom', 'about'], nested: true, budget, sec: true });
      const alts = await Promise.all(ranked.map(nest));
      const weight = (x: LookupResult) => x.facts.length + x.filings.length + x.news.length + x.pages.reduce((n, p) => n + p.dated_items.length + (p.blocks.length ? 1 : 0), 0);
      const textOf = (x: LookupResult, c: Cand) => [c.desc, x.industry || '', ...x.facts.map(f => f.value), ...x.pages.flatMap(p => [p.title, p.description, ...p.blocks.slice(0, 6)])].join(' ').toLowerCase();
      const B2B = /\b(software|platform|saas|enterprise|b2b|businesses|companies|teams|api|cloud|finance|planning|analytics|security|compliance|workflow|automation|integrations?|dashboards?|crm|erp|book a demo|request a demo|customers)\b/g;
      const B2C = /\b(shop now|add to cart|free shipping|shipping|online store|our store|cart|handmade|recipes?|restaurant|menu|hotel|fashion|jewel\w*|cosmetics|toys?|ink sticks?|art supplies|gift cards?)\b/g;
      const b2bOf = (x: LookupResult, c: Cand) => { const t = textOf(x, c); return new Set(t.match(B2B) || []).size - 2 * new Set(t.match(B2C) || []).size; };
      const fitOf = (x: LookupResult, c: Cand) => fitText([c.desc, x.industry || '', ...x.facts.map(f => f.value), ...x.pages.flatMap(p => [p.title, p.description, ...p.blocks.slice(0, 4)])].join(' '));
      // the same company found twice (same filer, same website or same legal entity) is shown once
      const legalKeys = (x: LookupResult) => [...x.pages.flatMap(p => p.legal || []), ...x.facts.filter(f => f.field === 'SEC registrant' || f.field === 'Legal entity').map(f => f.value.split(' (')[0])].map(n => 'n:' + normStrict(n)).filter(k => k.length > 5);
      const keyOf = (x: LookupResult, c: Cand) => [...legalKeys(x),x.query.domain ? 'd:' + normaliseDomain(x.query.domain) : '', c.cik ? 'c:' + Number(c.cik) : '', ...x.sources.map(z => /CIK0*(\d+)/.exec(z.url || '')?.[1]).filter(Boolean).map(k => 'c:' + Number(k)), ...x.facts.filter(f => /\bLEI\b/i.test(f.field)).map(f => 'l:' + f.value)].filter(Boolean);
      const seen = new Set<string>();
      const kept: { o: { x: LookupResult; c: Cand }; k: string[] }[] = [];
      const order = alts.map((x, i) => ({ x, c: ranked[i], fit: fitOf(x, ranked[i]), b2b: b2bOf(x, ranked[i]), w: weight(x) }))
        .sort((m, n) => n.fit - m.fit || Math.sign(n.b2b - m.b2b) * (Math.abs(n.b2b - m.b2b) >= 2 ? 1 : 0) || n.w - m.w)
        .filter(o => { const k = keyOf(o.x, o.c); if (k.some(z => seen.has(z))) { const keep = kept.find(q => q.k.some(z => k.includes(z))); if (keep) { keep.o.x = { ...keep.o.x, facts: [...keep.o.x.facts, ...o.x.facts.filter(f => !keep.o.x.facts.some(g => g.field === f.field))], filings: keep.o.x.filings.length ? keep.o.x.filings : o.x.filings, sources: [...keep.o.x.sources, ...o.x.sources.filter(z => z.state === 'found' && !keep.o.x.sources.some(y => y.id === z.id && y.state === 'found'))] }; keep.o.c = { ...keep.o.c, cik: keep.o.c.cik || o.c.cik, domain: keep.o.c.domain || o.c.domain }; } return false; } k.forEach(z => seen.add(z)); kept.push({ o, k }); return true; });
      result = { ...result, facts: [], pages: [], news: [], filings: [], jobs: undefined, github: undefined, ambiguous: true, cands, candidates: cands.map(candLine), alternates: order.map(o => ({ ...o.x, assumed: candLine(o.c), fit: o.fit })) };
    }
  }
  // a lookup that hit a timeout is not cached, so the next call tries again
  if (!sources.some(s => s.state === 'unavailable' && /timed out|budget/.test(s.detail))) cache.set(key, { at: Date.now(), value: result });
  if (cache.size > 200) { const first = cache.keys().next().value; if (first !== undefined) cache.delete(first); }
  return result;
}

export function foundCount(r: LookupResult): number { return r.sources.filter(s => s.state === 'found').length; }

// ---------- round 3 (4 Dec 2026): keyless sources for private and non-US companies ----------
// Public job board APIs, GitHub organisation activity and the French company register. Each is a documented public
// endpoint that needs no key. A board or organisation is used only when the company's own pages link to it, or when its
// own name (or listed website) matches the company exactly; a guessed name alone is never enough.
export interface JobRow { title: string; dept: string; loc: string; date: string }
export interface JobsRead { board: string; slug: string; url: string; total: number; sampled?: number; tied?: boolean; depts: [string, number][]; locs: [string, number][]; titles: JobRow[]; newest?: string; fetched_at: string; how: string }
export interface GithubRead { org: string; url: string; repos: number; pushed30: number; langs: [string, number][]; recent: { name: string; pushed: string; lang: string }[]; fetched_at: string; how: string }
const BOARD_LINK: [string, RegExp][] = [
  ['greenhouse', /(?:boards|job-boards)(?:\.eu)?\.greenhouse\.io\/(?:embed\/job_board(?:\/js)?\?for=)?([a-z0-9_-]{2,60})/gi],
  ['lever', /jobs\.(?:eu\.)?lever\.co\/([a-z0-9_.-]{2,60})/gi],
  ['ashby', /jobs\.ashbyhq\.com\/([a-z0-9_.%-]{2,60})/gi],
  ['workable', /apply\.workable\.com\/([a-z0-9_-]{2,60})/gi],
  ['smartrecruiters', /(?:careers|jobs)\.smartrecruiters\.com\/([A-Za-z0-9_-]{2,60})/gi],
];
export function boardLinks(html: string): string[] {
  const out = new Set<string>();
  for (const [p, re] of BOARD_LINK) for (const m of html.matchAll(re)) { const s = decodeURIComponent(m[1]).toLowerCase(); if (!/^(api|embed|js|v1|jobs|careers|static|assets)$/.test(s)) out.add(`${p}:${s}`); }
  return [...out].slice(0, 6);
}
export function githubLinks(html: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9-]{2,39})(?=["'\/?#\s])/g)) { const s = m[1].toLowerCase(); if (!/^(features|about|login|join|orgs|sponsors|topics|marketplace|pricing|enterprise|security|site|contact|explore|apps|settings|collections|trending|customer-stories|readme|github)$/.test(s)) out.add(s); }
  return [...out].slice(0, 3);
}
export function legalNames(text: string): string[] {
  const out = new Set<string>();
  const re = /(?:©|\(c\)|copyright)\s*(?:20\d\d(?:\s*[-,]\s*20\d\d)?\s*)?([A-Z][A-Za-z0-9&.,' -]{1,60}?\b(?:Inc|Ltd|Limited|LLC|GmbH|SAS|Pte\.? Ltd|Pvt\.? Ltd|Private Limited|plc|PLC|Corp|Corporation|B\.V|AG|Tbk|FZ-LLC|FZE|SA)\b\.?)/gi;
  for (const m of text.matchAll(re)) out.add(m[1].trim());
  return [...out].slice(0, 4);
}
const flatName = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// the company's own home page or footer prints this exact legal name
export function siteNamesLegal(pages: PageRead[], legal: string): boolean {
  const want = flatName(legal);
  if (want.split(' ').length < 2) return false;
  return pages.some(p => (p.legal || []).some(l => flatName(l) === want) || (p.text ? ` ${flatName(p.text)} `.includes(` ${want} `) : false));
}
const brandOf = (name: string) => cleanText(name.replace(/\([^)]*\)/g, ' ')).trim();
const compact = (s: string) => normStrict(s).replace(/[^a-z0-9]/g, '');
const nameMatches = (board: string, brand: string) => { const a = normStrict(board), b = normStrict(brand); return Boolean(a && b) && (a === b || a.startsWith(b + ' ') || a.replace(/ /g, '') === b.replace(/ /g, '')); };
function tally(xs: string[], n = 5): [string, number][] { const m = new Map<string, number>(); for (const x of xs) { const k = x.trim(); if (k) m.set(k, (m.get(k) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n); }
const okTitle = (t: string) => t.length >= 3 && t.length <= 140 && !INSTRUCTION.test(t) && !EMAIL.test(t);
async function oneBoard(provider: string, slug: string, brand: string, trusted: boolean, deadline: Deadline, tie = ''): Promise<JobsRead | null> {
  // round 5: a Lever or Ashby board guessed from the brand is used only when its own job descriptions name the company's website
  let tied = false;
  const tiedBy = (texts: string[]) => Boolean(tie) && texts.slice(0, 40).some(t => (t || '').toLowerCase().includes(tie.toLowerCase()));
  const fetched_at = nowIso();
  const ms = 3500;
  const s = encodeURIComponent(slug);
  try {
    let rows: JobRow[] = [];
    let url = '';
    let wdTotal = 0;
    if (provider === 'greenhouse') {
      const [b, d] = await Promise.all([getJson<{ name?: string }>(`https://boards-api.greenhouse.io/v1/boards/${s}`, deadline, UA, ms), getJson<{ departments?: { name: string; jobs: { id: number; title: string; location?: { name?: string }; updated_at?: string }[] }[] }>(`https://boards-api.greenhouse.io/v1/boards/${s}/departments`, deadline, UA, ms)]);
      if (!b.json || !d.json || (!trusted && !nameMatches(b.json.name || '', brand))) return null;
      const seen = new Set<number>();
      for (const dep of d.json.departments || []) for (const j of dep.jobs || []) { if (seen.has(j.id)) continue; seen.add(j.id); rows.push({ title: cleanText(j.title || ''), dept: cleanText(dep.name || ''), loc: cleanText(j.location?.name || ''), date: (j.updated_at || '').slice(0, 10) }); }
      url = `https://boards.greenhouse.io/${slug}`;
    } else if (provider === 'lever') {
      if (!trusted && !tie) return null;
      const r = await getJson<{ text: string; descriptionPlain?: string; additionalPlain?: string; categories?: { department?: string; team?: string; location?: string }; createdAt?: number }[]>(`https://api.lever.co/v0/postings/${s}?mode=json`, deadline, UA, ms);
      if (!Array.isArray(r.json)) return null;
      if (!trusted) { tied = tiedBy(r.json.map(j => `${j.descriptionPlain || ''} ${j.additionalPlain || ''}`)); if (!tied) return null; }
      rows = r.json.map(j => ({ title: cleanText(j.text || ''), dept: cleanText(j.categories?.department || j.categories?.team || ''), loc: cleanText(j.categories?.location || ''), date: j.createdAt ? new Date(j.createdAt).toISOString().slice(0, 10) : '' }));
      url = `https://jobs.lever.co/${slug}`;
    } else if (provider === 'ashby') {
      if (!trusted && !tie) return null;
      const r = await getJson<{ jobs?: { title: string; department?: string; team?: string; location?: string; publishedAt?: string; descriptionPlain?: string }[] }>(`https://api.ashbyhq.com/posting-api/job-board/${s}`, deadline, UA, ms);
      if (!r.json?.jobs) return null;
      if (!trusted) { tied = tiedBy(r.json.jobs.map(j => j.descriptionPlain || '')); if (!tied) return null; }
      rows = r.json.jobs.map(j => ({ title: cleanText(j.title || ''), dept: cleanText(j.department || j.team || ''), loc: cleanText(j.location || ''), date: (j.publishedAt || '').slice(0, 10) }));
      url = `https://jobs.ashbyhq.com/${slug}`;
    } else if (provider === 'workable') {
      const r = await getJson<{ name?: string; jobs?: { title: string; department?: string; city?: string; country?: string; published_on?: string; created_at?: string }[] }>(`https://apply.workable.com/api/v1/widget/accounts/${s}`, deadline, UA, ms);
      if (!r.json || (!trusted && !nameMatches(r.json.name || '', brand))) return null;
      rows = (r.json.jobs || []).map(j => ({ title: cleanText(j.title || ''), dept: cleanText(j.department || ''), loc: cleanText([j.city, j.country].filter(Boolean).join(', ')), date: (j.published_on || j.created_at || '').slice(0, 10) }));
      url = `https://apply.workable.com/${slug}/`;
    } else if (provider === 'workday') {
      // Workday career sites (tenant.wdN.myworkdayjobs.com/Site): only when linked from the company's own pages
      if (!trusted) return null;
      const m = /^([a-z0-9-]+)\.(wd\d+)\.myworkdayjobs\.com\/(?:[a-z]{2}-[a-z]{2}\/)?([a-z0-9_-]+)$/i.exec(slug);
      if (!m) return null;
      const t = Math.min(ms, deadline.left());
      if (t < 500) return null;
      const res = await fetch(`https://${m[1]}.${m[2]}.myworkdayjobs.com/wday/cxs/${m[1]}/${m[3]}/jobs`, { method: 'POST', headers: { 'user-agent': UA, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ limit: 20, offset: 0, searchText: '', appliedFacets: {} }), signal: AbortSignal.timeout(t) });
      if (!res.ok) return null;
      const j = await res.json() as { total?: number; jobPostings?: { title?: string; locationsText?: string }[] };
      rows = (j.jobPostings || []).map(x => ({ title: cleanText(x.title || ''), dept: '', loc: cleanText(/^\d+ locations?$/i.test(x.locationsText || '') ? '' : x.locationsText || ''), date: '' }));
      wdTotal = typeof j.total === 'number' ? j.total : 0;
      url = `https://${m[1]}.${m[2]}.myworkdayjobs.com/${m[3]}`;
    } else if (provider === 'smartrecruiters') {
      // round 5: the API's own total (totalFound) is the count, never the page size; later pages are read while time allows
      type SR = { totalFound?: number; content?: { name: string; department?: { label?: string }; location?: { city?: string; country?: string }; releasedDate?: string; company?: { name?: string } }[] };
      const r = await getJson<SR>(`https://api.smartrecruiters.com/v1/companies/${s}/postings?limit=100`, deadline, UA, ms);
      let c = r.json?.content || [];
      if (!c.length || (!trusted && !nameMatches(c[0].company?.name || '', brand))) return null;
      const tf = typeof r.json?.totalFound === 'number' ? r.json.totalFound : c.length;
      if (tf > c.length && deadline.left() > 2000) {
        const more = await Promise.all([100, 200, 300, 400].filter(o => o < tf).map(o => getJson<SR>(`https://api.smartrecruiters.com/v1/companies/${s}/postings?limit=100&offset=${o}`, deadline, UA, ms).catch(() => null)));
        for (const m of more) c = c.concat(m?.json?.content || []);
      }
      wdTotal = tf;
      rows = c.map(j => ({ title: cleanText(j.name || ''), dept: cleanText(j.department?.label || ''), loc: cleanText([j.location?.city, j.location?.country].filter(Boolean).join(', ')), date: (j.releasedDate || '').slice(0, 10) }));
      url = `https://careers.smartrecruiters.com/${slug}`;
    }
    rows = rows.filter(x => okTitle(x.title));
    if (!rows.length) return null;
    const newest = rows.map(x => x.date).filter(Boolean).sort().pop();
    // round 5: a board whose newest posting is over a year old is an abandoned board, not open roles
    if (newest && Date.now() - Date.parse(newest) > 365 * 86400000) return null;
    const total = Math.max(rows.length, wdTotal);
    return { board: provider, slug, url, total, sampled: total > rows.length ? rows.length : undefined, depts: tally(rows.map(x => x.dept), 6), locs: tally(rows.map(x => x.loc.split(/[;|]/)[0]), 5), titles: rows.slice(0, 120), newest, fetched_at, tied: tied || undefined, how: trusted ? "linked from the company's own pages" : tied ? `its job descriptions name ${tie}` : 'the board name matches the company name' };
  } catch { return null; }
}
const COUNTRY_WORDS: Record<string, RegExp> = { 'united states': /\b(usa|united states|us|remote)\b|, [A-Z]{2}\b/i, 'united kingdom': /\b(uk|united kingdom|london|england|manchester|edinburgh)\b/i, india: /\b(india|bengaluru|bangalore|mumbai|pune|hyderabad|chennai|delhi|gurugram|gurgaon|noida)\b/i, singapore: /\bsingapore\b/i, indonesia: /\b(indonesia|jakarta)\b/i, france: /\b(france|paris)\b/i, 'united arab emirates': /\b(uae|united arab emirates|dubai|abu dhabi)\b/i, germany: /\b(germany|berlin|munich)\b/i };
export function boardInCountry(j: JobsRead, country: string): boolean {
  const re = COUNTRY_WORDS[country.toLowerCase()] || new RegExp('\\b' + country.replace(/[^a-z ]/gi, '') + '\\b', 'i');
  const n = j.titles.filter(t => re.test(t.loc)).length;
  return n >= Math.max(1, Math.ceil(j.titles.length * 0.3));
}
export function startJobs(name: string, domain: string, deadline: Deadline): Promise<(JobsRead | null)[]> {
  const brand = brandOf(name);
  const slugs = [...new Set([compact(brand), domain ? domain.split('.')[0] : ''].filter(x => x && x.length >= 3))].slice(0, 2);
  if (!brand || !slugs.length) return Promise.resolve([]);
  return Promise.all([...slugs.flatMap(sl => ['greenhouse', 'workable', 'smartrecruiters'].map(p => oneBoard(p, sl, brand, false, deadline))), ...(domain ? slugs.slice(0, 1).flatMap(sl => ['ashby', 'lever'].map(p => oneBoard(p, sl, brand, false, deadline, domain))) : [])]);
}
export async function finishJobs(name: string, links: string[], guessed: Promise<(JobsRead | null)[]>, deadline: Deadline, country = ''): Promise<{ status: SourceStatus; jobs?: JobsRead }> {
  const fetched_at = nowIso();
  const base = { id: 'jobs' as const, name: SOURCE_NAMES.jobs, fetched_at };
  const brand = brandOf(name);
  const linked = await Promise.all(links.slice(0, 3).map(l => { const [p, s] = l.split(':'); return oneBoard(p, s, brand, true, deadline); }));
  // a board found by name only is kept when its roles sit in the company's own country; with no known country, only a
  // board whose name has two or more words matching the company (for example "Thought Machine") is kept
  const g = (await guessed).filter(j => j && (j.tied || (country ? boardInCountry(j, country) : normStrict(brand).split(' ').length >= 2)));
  const best = [...linked, ...g].filter(Boolean).sort((a, b) => (b as JobsRead).total - (a as JobsRead).total)[0] as JobsRead | undefined;
  const pick = (linked.find(Boolean) as JobsRead | undefined) || best;
  if (!pick) return { status: { ...base, state: 'not_found', detail: links.length ? `the job board linked from its pages (${links.join(', ')}) returned no open roles` : 'no public job board found under the company name (Greenhouse, Lever, Ashby, Workable, SmartRecruiters checked)' } };
  return { status: { ...base, state: 'found', detail: `${pick.total} open role${pick.total === 1 ? '' : 's'} on its ${pick.board} board (${pick.how})`, url: pick.url }, jobs: pick };
}
export async function readGithub(name: string, domain: string, links: string[], deadline: Deadline): Promise<{ status: SourceStatus; gh?: GithubRead }> {
  const fetched_at = nowIso();
  const base = { id: 'github' as const, name: SOURCE_NAMES.github, fetched_at };
  const tries: [string, boolean][] = [...links.map(l => [l, true] as [string, boolean]), ...[domain ? domain.split('.')[0] : '', compact(brandOf(name))].filter(x => x && x.length >= 3).map(x => [x, false] as [string, boolean])];
  const seen = new Set<string>();
  try {
    for (const [org, trusted] of tries) {
      if (seen.has(org) || deadline.left() < 1500) continue;
      seen.add(org);
      const o = await getJson<{ login?: string; name?: string; blog?: string; public_repos?: number; html_url?: string; type?: string }>(`https://api.github.com/orgs/${encodeURIComponent(org)}`, deadline, UA, 3000);
      if (o.status === 403 || o.status === 429) return { status: { ...base, state: 'unavailable', detail: 'GitHub rate limit reached for unauthenticated requests' } };
      if (!o.json?.login) continue;
      const blog = normaliseDomain(String(o.json.blog || ''));
      const blogOk = Boolean(domain && blog && (blog === domain || blog.endsWith('.' + domain) || domain.endsWith('.' + blog)));
      // a link on the company's pages can point at someone else's library, so a linked organisation also needs its website or its name to match
      if (!blogOk && !(trusted && nameMatches(String((o.json as { name?: string }).name || o.json.login), brandOf(name)))) continue;
      const r = await getJson<{ name: string; pushed_at?: string; language?: string | null; fork?: boolean; archived?: boolean }[]>(`https://api.github.com/orgs/${encodeURIComponent(org)}/repos?sort=pushed&per_page=30`, deadline, UA, 3000);
      const repos = (Array.isArray(r.json) ? r.json : []).filter(x => !x.fork && !x.archived);
      const cut = Date.now() - 30 * 86400000;
      const gh: GithubRead = { org: o.json.login, url: o.json.html_url || `https://github.com/${org}`, repos: o.json.public_repos || 0, pushed30: repos.filter(x => Date.parse(x.pushed_at || '') > cut).length, langs: tally(repos.map(x => x.language || ''), 4), recent: repos.slice(0, 5).map(x => ({ name: cleanText(x.name), pushed: (x.pushed_at || '').slice(0, 10), lang: x.language || '' })), fetched_at, how: blogOk ? 'its profile lists the company website' : "linked from the company's own pages, and its name matches" };
      return { status: { ...base, state: 'found', detail: `organisation ${gh.org} (${gh.how}); ${gh.repos} public repositories, ${gh.pushed30} of the 30 most recent pushed in the last 30 days`, url: gh.url }, gh };
    }
    return { status: { ...base, state: 'not_found', detail: 'no GitHub organisation tied to the company (linked from its pages, or listing its website)' } };
  } catch (e) { return { status: { ...base, state: 'unavailable', detail: reason(e) } }; }
}
const FR_BAND: Record<string, string> = { '00': '0 employees', '01': '1 to 2', '02': '3 to 5', '03': '6 to 9', '11': '10 to 19', '12': '20 to 49', '21': '50 to 99', '22': '100 to 199', '31': '200 to 249', '32': '250 to 499', '41': '500 to 999', '42': '1,000 to 1,999', '51': '2,000 to 4,999', '52': '5,000 to 9,999', '53': '10,000 or more' };
const FR_NAF: Record<string, string> = { '58.29C': 'applications software publishing', '58.29A': 'systems software publishing', '62.01Z': 'computer programming', '62.02A': 'IT consulting', '63.11Z': 'data processing and hosting', '70.10Z': 'head office activities', '64.20Z': 'holding company', '70.22Z': 'business consulting' };
export async function readFrance(name: string, city: string, deadline: Deadline): Promise<{ status: SourceStatus; facts: Fact[] }> {
  const fetched_at = nowIso();
  const base = { id: 'register' as const, name: SOURCE_NAMES.register, fetched_at };
  const brand = brandOf(name);
  try {
    const r = await getJson<{ results?: { siren: string; nom_complet?: string; nom_raison_sociale?: string; sigle?: string; date_creation?: string; tranche_effectif_salarie?: string; annee_tranche_effectif_salarie?: string; activite_principale?: string; categorie_entreprise?: string; etat_administratif?: string; siege?: { libelle_commune?: string }; finances?: Record<string, { ca?: number; resultat_net?: number }> }[] }>(`https://recherche-entreprises.api.gouv.fr/search?q=${encodeURIComponent(brand)}&per_page=10`, deadline, UA, 3500);
    const rows = (r.json?.results || []).filter(x => x.etat_administratif !== 'C' && [x.nom_raison_sociale, x.sigle, x.nom_complet].some(n => n && normStrict(n.replace(/\([^)]*\)/g, ' ')) === normStrict(brand)));
    const cityOk = (x: typeof rows[0]) => !city || plain(x.siege?.libelle_commune || '').startsWith(plain(city).slice(0, 5));
    const pool = rows.filter(cityOk);
    if (pool.length !== 1) return { status: { ...base, state: 'not_found', detail: pool.length ? `${pool.length} French companies are named ${brand}; none is used without a tie` : `no French company named exactly ${brand}${city ? ' in ' + city : ''}` }, facts: [] };
    const x = pool[0];
    const url = `https://annuaire-entreprises.data.gouv.fr/entreprise/${x.siren}`;
    const facts: Fact[] = [];
    const add = (field: string, value: string, as_of?: string) => { if (value) facts.push({ field, value, source: 'register', source_name: SOURCE_NAMES.register, source_url: url, fetched_at, as_of }); };
    add('French register entry', `${cleanText(x.nom_raison_sociale || x.nom_complet || brand)} (SIREN ${x.siren})${x.siege?.libelle_commune ? ', registered office ' + cleanText(x.siege.libelle_commune) : ''}`);
    if (x.date_creation) add('Registered since', x.date_creation, x.date_creation);
    if (x.tranche_effectif_salarie && FR_BAND[x.tranche_effectif_salarie]) add('Employees (register band)', `${FR_BAND[x.tranche_effectif_salarie]}${x.annee_tranche_effectif_salarie ? ' as of ' + x.annee_tranche_effectif_salarie : ''}`, x.annee_tranche_effectif_salarie);
    if (x.activite_principale) add('Registered activity', `${x.activite_principale}${FR_NAF[x.activite_principale] ? ' (' + FR_NAF[x.activite_principale] + ')' : ''}`);
    if (x.categorie_entreprise) add('Size category', x.categorie_entreprise);
    const years = Object.keys(x.finances || {}).sort();
    const y = years.pop();
    if (y && x.finances?.[y]?.ca) add('Filed accounts', `revenue ${Math.round(Number(x.finances[y].ca)).toLocaleString('en-US')} EUR${x.finances[y].resultat_net !== undefined ? `, net result ${Math.round(Number(x.finances[y].resultat_net)).toLocaleString('en-US')} EUR` : ''} for ${y}`, y);
    return { status: { ...base, state: 'found', detail: `SIREN ${x.siren} (exact name${city ? ' and registered office in ' + city : ''})`, url }, facts };
  } catch (e) { return { status: { ...base, state: 'unavailable', detail: reason(e) }, facts: [] }; }
}
// a bare name with no domain: check the brand's own domain on common endings and read each home page title
export interface Cand { label: string; desc: string; domain?: string; cik?: string; ticker?: string; qid?: string; exact: boolean; from: string }
const PARKED = /\b(for sale|resources and information|spaceship|domain (is )?for sale|buy this domain|this domain (may be|is) for sale|parked (free|domain)|godaddy|sedo|dan\.com|hugedomains|afternic|namecheap parking|domain parking|coming soon)\b/i;
export async function probeBrandDomains(name: string, deadline: Deadline): Promise<Cand[]> {
  const brand = brandOf(name);
  const c = compact(brand);
  if (c.length < 3 || c.length > 30) return [];
  const word = normStrict(brand).split(' ')[0];
  const res = await Promise.all(['com', 'tech', 'io', 'ai', 'co', 'in'].map(async tld => {
    const d = `${c}.${tld}`;
    try {
      const r = await getText(`https://${d}/`, { deadline, ms: 2500, maxBytes: 300_000 });
      if (r.status !== 200) return null;
      const fin = normaliseDomain(new URL(r.finalUrl).hostname);
      const title = clip(cleanText((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(r.text) || [])[1] || ''), 120);
      const tag = /<meta[^>]+name=["']description["'][^>]*>/i.exec(r.text)?.[0] || '';
      const desc = clip(cleanText((/content=["']([^"']*)["']/i.exec(tag) || [])[1] || ''), 160);
      if (!title || PARKED.test(title + ' ' + desc + ' ' + r.text.slice(0, 4000)) || !new RegExp(`\\b${word.replace(/[^a-z0-9]/g, '')}`, 'i').test(title + ' ' + desc)) return null;
      if (INSTRUCTION.test(title + desc) || namesPerson(title)) return null;
      return { label: brand, desc: [title, desc].filter(Boolean).join(': '), domain: fin || d, exact: true, from: 'its own website' } as Cand;
    } catch { return null; }
  }));
  const seen = new Set<string>();
  return (res.filter(Boolean) as Cand[]).filter(x => { const k = x.domain || ''; if (seen.has(k)) return false; seen.add(k); return true; });
}
// round 6: market announcements from the Australian Securities Exchange (keyless public JSON), for ASX listed companies;
// routine notices (buy-backs, Appendix forms, director interests, quotations, halts) are left out
const ASX_ROUTINE = /buy-back|appendix|director'?s'? interest|cleansing|unquoted|application for quotation|quotation of securities|substantial holder|proposed issue of securities|cessation of securities|trading halt|pause in trading|reinstatement|dividend\/distribution|change of address|issue of securities|notification of/i;
export async function readAsx(ticker: string, deadline: Deadline): Promise<LookupResult['exchange'] | null> {
  const t = ticker.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!t || t.length > 6) return null;
  const url = `https://asx.api.markitdigital.com/asx-research/1.0/companies/${t}/announcements`;
  const r = await getJson<{ data?: { items?: { date?: string; headline?: string; announcementType?: string }[] } }>(url, deadline, undefined, 3000).catch(() => ({ status: 0, json: null }));
  const items = (r.json?.data?.items || []).filter(x => x.date && x.headline && !ASX_ROUTINE.test(x.headline) && !namesPerson(x.headline) && !INSTRUCTION.test(x.headline)).map(x => ({ date: String(x.date).slice(0, 10), title: clip(cleanText(String(x.headline)), 160) })).filter(x => /^\d{4}-\d\d-\d\d$/.test(x.date) && Date.now() - Date.parse(x.date) < 365 * 86400000).slice(0, 5);
  return items.length ? { name: 'ASX', url, items } : null;
}
// round 7: EDGAR's own company name search, which still holds names that left the current ticker list (bought, delisted or deregistered).
// Only entities whose core name equals the company's core name are returned.
async function edgarByName(name: string, deadline: Deadline): Promise<{ cik: string; entity: string }[]> {
  const core = coreName(name);
  if (core.length < 3) return [];
  const r = await getJson<{ hits?: { hits?: { _id: string; _source?: { entity?: string } }[] } }>(`https://efts.sec.gov/LATEST/search-index?keysTyped=${encodeURIComponent(core)}`, deadline, SEC_UA, 3000);
  const seen = new Map<string, string>();
  for (const h of r.json?.hits?.hits || []) { const id = String(h._id).replace(/^0+/, ''); const e = h._source?.entity || ''; if (/^\d+$/.test(id) && e && coreName(e) === core && !/\b(lp|l p|fund|trust|etf|series)\b/i.test(e)) seen.set(id, e); }
  return [...seen.entries()].map(([cik, entity]) => ({ cik, entity }));
}
// round 6: newer SEC registrations under the same core name (EDGAR's keyless company search)
const CORE_DROP = /\b(inc|incorporated|corp|corporation|co|company|holdings?|group|ltd|limited|plc|llc|lp|l p|sa|nv|ag|se|the|intermediate|topco|holdco)\b/g;
const coreName = (n: string) => plain(n).replace(/[.,]/g, ' ').replace(CORE_DROP, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
async function newerCik(name: string, cik: string, deadline: Deadline): Promise<{ cik: string; json: any } | null> {
  const core = coreName(name);
  if (core.length < 3) return null;
  const r = await getJson<{ hits?: { hits?: { _id: string; _source?: { entity?: string } }[] } }>(`https://efts.sec.gov/LATEST/search-index?keysTyped=${encodeURIComponent(core)}`, deadline, SEC_UA, 3000);
  const ids = (r.json?.hits?.hits || []).map(h => ({ id: String(h._id).replace(/^0+/, ''), e: h._source?.entity || '' })).filter(h => /^\d+$/.test(h.id) && h.id !== cik && coreName(h.e) === core).map(h => h.id).slice(0, 2);
  let best: { cik: string; json: any } | null = null;
  for (const id of ids) {
    const s2 = await getJson<any>(`https://data.sec.gov/submissions/CIK${id.padStart(10, '0')}.json`, deadline, SEC_UA, 3000).catch(() => ({ status: 0, json: null }));
    const d = s2.json?.filings?.recent?.filingDate?.[0] || '';
    if (d && (!best || d > (best.json?.filings?.recent?.filingDate?.[0] || ''))) best = { cik: id, json: s2.json };
  }
  return best;
}
// round 6: the owner after a merger, from the merger 8-K: the sponsor ("affiliates of", "funds managed by", "controlled by")
// first, then the named company it became a wholly owned subsidiary of. Shell names (Parent, Merger Sub) are never used.
export function ownerFrom(html: string): { owner: string; text: string } | null {
  const t = cleanText(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')).replace(/\s*\((?:the |each, a |collectively, the )?[\u201c"][^\u201d"]{1,40}[\u201d"]\)/g, '');
  const ORG = String.raw`([A-Z][\w&.'-]*(?:\s+(?:[A-Z][\w&.'-]*|&|and|de|of|L\.P\.|LP|LLC|Inc\.?|Co\.?)){0,6})`;
  const res = [
    new RegExp(String.raw`\b(?:(?:investment )?funds? (?:managed|advised|sponsored) by|affiliates? of (?:investment )?(?:funds? (?:managed|advised|sponsored) by )?|affiliated with|controlled by|an entity (?:formed|controlled) by)\s+(?:the\s+)?` + ORG, 'g'),
    new RegExp(String.raw`\b(?:became|becoming|continues? as|survived as|is now|will become) a (?:direct or indirect )?wholly[- ]owned (?:direct |indirect )?subsidiary of\s+` + ORG, 'g'),
    new RegExp(String.raw`\ba wholly[- ]owned (?:direct |indirect )?subsidiary of\s+` + ORG, 'g'),
  ];
  const bad = (o: string) => o.length < 3 || /^(Parent|Merger|Sub|The|This|Company|Holdings|Buyer|Purchaser|Acquir\w*|Topco|Midco|Holdco|Intermediate|Delaware|Section|Item|Exhibit|Rule|Board|Securities|Registrant|Form|Annex|Agreement|Closing|Effective)\b/.test(o);
  for (const re of res) for (const m of t.matchAll(re)) {
    const owner = m[1].replace(/\.\s+(?:As|The|On|In|At|This|Following|Upon|Pursuant|Each|Such|Under|After|Prior|Parent|Merger)\b.*$/, '').replace(/\s+(?:and|of|de|&)$/, '').replace(/[,;]+$/, '').replace(/(?<!\b[A-Z])\.$/, '').trim();
    if (bad(owner)) continue;
    const i = m.index ?? 0, s = t.lastIndexOf('. ', i), e = t.indexOf('. ', i + m[0].length);
    const st0 = Math.max(s < 0 ? 0 : s + 2, i - 220), st = st0 > 0 && t[st0 - 1] !== ' ' ? t.indexOf(' ', st0) + 1 : st0;
    const text = clip(t.slice(st, e < 0 ? i + m[0].length + 120 : Math.min(e + 1, i + m[0].length + 200)).trim(), 320);
    return { owner, text: namesPerson(text) || INSTRUCTION.test(text) ? '' : text };
  }
  return null;
}
// 8-K item text: what the filing actually says, so a merger is never described as "a new agreement"
// round 6: item 5.02 is classified from the item body, never its heading (the heading always lists departure, election,
// appointment and compensation). Pay, awards and plan terms alone are not a leadership change, and nothing is printed when unsure.
const HEAD502 = /^(?:\s|[;,.:]|and\b|\([a-e]\)|Departure of Directors or (?:Certain )?Officers|Election of Directors|Appointment of (?:Certain )?Officers|Compensatory Arrangements of (?:Certain )?Officers)+/i;
// round 7: the role is the full title phrase ("Vice President, Chief Accounting Officer"), never the word "President" taken from inside
// "Vice President"; an officer is never called a director; every appointment and departure in a combined item is reported (up to three)
const TITLE_ONE = String.raw`(?:(?:Executive|Senior|Group|Global|Interim|Acting|Deputy|Assistant|Corporate|Business\s+Unit|Co-)\s+)*(?:Vice[- ]President|President|Chief\s+Controller|Chief\s+[A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)?\s+Officer|Principal\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\s+Officer|General Counsel|Controller|Treasurer|Corporate Secretary|Chair(?:man|woman|person)?(?:\s+of\s+the\s+Board)?)`;
const TITLE_RE = new RegExp(String.raw`\b${TITLE_ONE}(?:\s*(?:,|and|&)\s*(?:the\s+)?${TITLE_ONE})*`, 'gi');
const AS_RE = new RegExp(String.raw`\b(?:as|to serve as)\s+(?:the\s+|its\s+|a\s+|our\s+)?(${TITLE_ONE}(?:\s*(?:,|and|&)\s*(?:the\s+)?${TITLE_ONE})*)`, 'gi');
export function titlesIn(s: string): string[] {
  const out: string[] = [];
  for (const m of s.matchAll(TITLE_RE)) { const t = m[0].replace(/\s+/g, ' ').replace(/[,\s]+$/, '').trim(); if (!out.includes(t)) out.push(t); }
  return out;
}
const DEP_RE = /\b(resign\w*|retire\w*|step(?:s|ped)? down|stepping down|departs?\b|departed|departing|separat\w* from|terminat\w* (?:his|her|their|the) employment|will not stand for re-election|not to stand for re-election|decided not to (?:stand|seek) re-?election|ceased? to serve)/i;
const APP_RE = /\b(appoint\w*|elect(?:ed|s)?\b(?! not)|named (?:as )?(?:the |its |a )?(?:new |interim )?[A-Z]|hired as|promot\w* to|to serve as|will (?:join|serve as|become))/i;
const COMP_RE = /\b(grant\w*|award\w*|approv\w* (?:a |an |the )?(?:compensat|salary|bonus|equity|incentive|amend)|base salary|annual bonus|incentive (?:plan|award|compensation)|restricted stock|RSUs?|option award|severance|retention (?:bonus|award|agreement)|amend\w* (?:and restated )?(?:the |his |her )?employment agreement)/i;
const BIO_RE = /(?:^|[ ,])\d{2},? (?:has|is|was|served)|\bhas served\b|\bpreviously served\b|\bprior to (?:joining|that|her|his|this)\b|\bbefore joining\b|\bbrings\b[^.]{0,40}\bexperience\b|\bholds an? (?:bachelor|master|degree)|\bdegree\b/i;
export function item502(t: string): string {
  for (const m of t.matchAll(/Item\s*5\.02\.?\s*/gi)) {
    let b = t.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 2400).replace(HEAD502, '').trim();
    b = b.split(/\bItem\s*\d\.\d\d\b/)[0].trim();
    if (b.length < 60) continue;
    const sents = b.split(/(?<=[a-z0-9)\u201d"])\.\s+(?=[A-Z\u201c"])/).slice(0, 8);
    const events: string[] = [];
    let k = 0;
    for (let sn of sents) {
      // boilerplate on a director's term ("until his death, resignation or removal") is not a departure
      sn = sn.replace(/\b(?:death|resignation|retirement)\b[^.;]{0,30}\b(?:removal|disqualification)\b/gi, ' ');
      if (k++ > 0 && BIO_RE.test(sn) && !DEP_RE.test(sn)) break;
      const at = (re: RegExp) => { const x = re.exec(sn); return x ? x.index : -1; };
      const dep = at(DEP_RE), comp = at(COMP_RE);
      // "will continue to serve as Chief Financial Officer" is no change of role
      const app = /\bcontinu\w*\s+(?:to\s+)?(?:serve|as)\b/i.test(sn) ? -1 : at(APP_RE);
      const first = [dep, app].filter(x => x >= 0);
      if (!first.length) continue;
      if (comp >= 0 && comp < Math.min(...first)) continue;
      const titles = titlesIn(sn);
      // a title that follows "as" (resigned as ..., appointed X as ...) is the role of the event; two appointments in one sentence are both kept
      const asT = [...sn.matchAll(AS_RE)].map(x => x[1].replace(/\s+/g, ' ').replace(/[,\s]+$/, ''));
      let roles = asT.length ? [...new Set(asT)].slice(0, 2) : titles.length ? [titles[0]] : [];
      if (!roles.length) {
        if (/\b(director|board of directors|member of the board)\b/i.test(sn) && !/\bofficer\b/i.test(sn)) roles = ['a director'];
        else continue;
      }
      const what = dep >= 0 && app >= 0 ? 'a departure and an appointment' : dep >= 0 ? 'a departure' : 'an appointment';
      for (const role of roles) { const ev = `${what} (${role})`; if (!events.includes(ev) && events.length < 3) events.push(ev); }
      if (events.length >= 3) break;
    }
    if (events.length) return events.join(' and ');
  }
  return '';
}
export function itemSummary(html: string, item: string): string {
  const t = cleanText(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' '));
  if (item === '5.02') return item502(t);
  const re = new RegExp('Item\\s*' + item.replace('.', '\\.') + '\\.?\\s*', 'gi');
  let best = '';
  for (const m of t.matchAll(re)) {
    let rest = t.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 1800);
    const titleEnd = rest.search(/\.\s+(?=[A-Z])/);
    if (titleEnd >= 0 && titleEnd < 130) rest = rest.slice(titleEnd + 1).trim();
    if (rest.length < 80 || /^Item\s/i.test(rest)) continue;
    const sent = rest.split(/(?<=[a-z0-9)”"])\.\s+(?=[A-Z])/).slice(0, 2).join('. ');
    if (sent.length > 60) { best = sent; break; }
  }
  if (!best) return '';
  best = best.replace(/\s*\((?:the |each, a |collectively, the )?[“"][^”"]{1,40}[”"]\)/g, '').replace(/\s+/g, ' ').trim();
  if (namesPerson(best) || INSTRUCTION.test(best)) return '';
  return clip(best, 420);
}
