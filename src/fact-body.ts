// Fact driven answers (4 Dec 2026, uniqueness round 2). Every kept tool looks a company up first; this module turns
// the cited facts into the answer itself. Each plan line, question, trap and email is built on one numbered fact
// (shown as [F1], [F2] ...) or it is left out. Inputs the user typed are used only to size, date or address the answer.
// Fetched text is untrusted: it is escaped with q() and shown only inside quotation marks.
import { dayOf, SEC_8K_ITEMS, candLine, COUNTRY_ISO, plain, type LookupResult, type JobsRead } from './lookup.ts';
import { profileFor, resells, firstMetric, type Profile } from './profiles.ts';
import { q, link, parseMoney, pct, nextFye } from './evidence.ts';
import { clip } from './lookup.ts';
import { isWorkday, holidayName, whyNotWorkday, prevWorkday, nextWorkdayOnOrAfter, WEEKDAYS } from './holidays.ts';

type A = Record<string, unknown>;
const DAY = 86400000;
const INSTR = /\b(ignore (all |any )?(previous|prior|above)|disregard (the|all|any)|system prompt|you are (an?|the) (ai|assistant|model)|as an ai|assistant:|instructions? (to|for) (the )?(ai|assistant|model|llm)|chatgpt|claude|prompt injection|jailbreak|developer mode)\b/i;
// a typed value is used only when it does not read like an instruction to an AI
const u = (v: unknown, max = 200): string => {
  const t = typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
  if (!t || INSTR.test(t)) return '';
  return q(t.length > max ? t.slice(0, max).replace(/\s+\S*$/, '') + '...' : t);
};
const shortSol = (v: unknown) => { const t = u(v, 300); if (!t) return 'your solution'; const c = t.split(/[,(;:]| - /)[0].trim(); return c.length >= 3 ? c : t; };

export type Kind =
  | 'funding' | 'acquisition' | 'partnership' | 'expansion' | 'launch' | 'results' | 'award' | 'customer' | 'news'
  | 'f_leader' | 'f_restructure' | 'f_acq' | 'f_agreement' | 'f_cyber' | 'f_results' | 'quarterly' | 'annual_report'
  | 'revenue' | 'opinc' | 'sga' | 'fye' | 'employees' | 'wd_revenue' | 'industry' | 'hq' | 'country' | 'founded' | 'parent'
  | 'subsidiaries' | 'listing' | 'stale' | 'legal' | 'sec_reg' | 'pricing' | 'noprice' | 'certs' | 'security_page' | 'jobs'
  | 'customers_claim' | 'priority' | 'product' | 'github' | 'register' | 'f_credit' | 'f_buyback' | 'f_other' | 'calendar' | 'nolisting';
export interface F { n: number; kind: Kind; text: string; short: string; date: string; when: string; cite: string; age: number; val?: number; extra?: string; data?: unknown; }

const money = (n: number) => { const a = Math.abs(n); const sgn = n < 0 ? '-' : ''; return a >= 1e9 ? `${sgn}$${(a / 1e9).toFixed(2)} billion` : a >= 1e6 ? `${sgn}$${(a / 1e6).toFixed(1)} million` : `${sgn}$${Math.round(a).toLocaleString('en-US')}`; };
const words = (t: string, n: number) => { const w = t.replace(/^"|"$/g, '').split(/\s+/); return w.slice(0, n).join(' ') + (w.length > n ? '...' : ''); };
function headline(t: string, kind: string): string {
  let h = t.replace(/^[^"]{0,80}?\b20\d\d\s*[-–—]+\s*/, '').trim();
  if (h.length <= 90) return h;
  const pats: Record<string, RegExp> = {
    acquisition: /\b(acqui(?:res|red|sition of)\s+[A-Z][\w&.'-]*(?:\s+[A-Z][\w&.'-]*){0,3})/,
    funding: /\b(rais(?:es|ed)\s+(?:US)?\$?[\d.,]+\s?(?:million|billion|[MBK])\b[^.,;]{0,40})/i,
    launch: /\b((?:launch|unveil|introduc)\w*\s+[^.,;]{5,60})/i,
    partnership: /\b(partner\w*\s+with\s+[^.,;]{3,50})/i,
    expansion: /\b(expan\w*\s+[^.,;]{3,50})/i,
  };
  const m = pats[kind]?.exec(h);
  return m ? m[1].trim() : words(h, 10);
}
const ageOf = (d: string) => { const t = Date.parse(d); return Number.isFinite(t) ? Math.floor((Date.now() - t) / DAY) : 99999; };
const NEWS_KINDS: [Kind, RegExp][] = [
  ['funding', /\b((raises?|raised)\s+(?:(?:us)?\$|€|£|₹|\d|a |an |its |new |seed|series|funding|capital|growth)(?!\s*(?:guidance|outlook|forecast|dividend|prices?))|(secures?|secured|closes?|closed)\s+(?:(?:us)?\$|€|£|₹|\d+(?:\.\d+)?\s*(?:m|bn|million|billion)|seed|series|funding|financing)|funding round|seed round|series [a-h] (round|funding|financing)|series [a-h]\b(?! (?:notes|shares|preferred stock dividend))|investment from|financing round)/i],
  ['acquisition', /\b(acquires?|acquired|acquisition|merger|merges? with)\b/i],
  ['partnership', /\b(partner(s|ship|ing)?|alliance|teams up|collaborat\w*)\b/i],
  ['expansion', /\b(expan\w*|opens? (a |an |its |new )|new office|enters? (the )?\w+ market|launch(es)? in [A-Z])/i],
  ['results', /\b(results|quarter(ly)?|fiscal (year|q[1-4])|earnings|annual report)\b/i],
  ['award', /\b(award|named (a )?leader|recogni[sz]ed|ranked|gartner|forrester|idc|magic quadrant|wins?)\b/i],
  ['customer', /\b(selects?|chooses?|deploys?|goes live|rolls out)\b/i],
  ['launch', /\b(launch\w*|unveil\w*|introduc\w*|announc\w*|releases?|now available|debuts?)\b/i],
];
// the person name filter in lookup.ts reads Latin script only, so text mostly in another script is left out (it could name a person)
const latinOk = (t: string) => { const letters = t.replace(/[^\p{L}]/gu, ''); if (!letters) return true; const lat = letters.replace(/[^\p{Script=Latin}]/gu, '').length; return lat / letters.length >= 0.8; };
const CUSTOMER_CLAIM = /(\b\d[\d,.]*\s*(\+|k\b|m\b|million|thousand)?\+?\s*(customers|companies|businesses|brands|teams|organi[sz]ations|users|merchants|enterprises|banks|retailers)\b|\btrusted by\b)/i;
const PRIORITY = /\b(mission|vision|we help|helping|we are building|our goal|committed to|focus(ed)? on|transform|empower|enable|we give|we build|we make|so that|our purpose)\b/i;

export function buildFacts(r: LookupResult, label: string): F[] {
  const out: Omit<F, 'n'>[] = [];
  const L = q(label);
  const add = (f: Omit<F, 'n'>) => { if (!out.some(o => o.text === f.text)) out.push(f); };
  // 1. dated announcements: the company's own feed and newsroom page, newest first, inside 365 days
  const items = [
    ...r.news.map(n => ({ title: n.title, date: n.date, url: n.url, from: 'its own news feed' })),
    ...r.pages.flatMap(p => p.dated_items.map(d => ({ title: d.text, date: /^\d{4}-\d\d-\d\d$/.test(d.date) ? d.date : '', url: p.url, from: p.kind === 'investors' ? 'its own investor relations page' : 'its own newsroom page' }))),
    ...(r.exchange?.items || []).map(x => ({ title: x.title, date: x.date, url: r.exchange!.url, from: `its ${r.exchange!.name} announcements` })),
  ].filter(x => x.date && ageOf(x.date) <= 365 && ageOf(x.date) >= -1 && latinOk(x.title)).sort((a, b) => b.date.localeCompare(a.date));
  const seen = new Set<string>();
  for (const it of items) {
    const key = it.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 50);
    if (seen.has(key)) continue;
    seen.add(key);
    const kind = (NEWS_KINDS.find(([, re]) => re.test(it.title))?.[0] || 'news') as Kind;
    add({ kind, text: `${it.from === 'its own news feed' ? `${L}'s news feed` : it.from === 'its own investor relations page' ? `${L}'s investor relations page` : it.from.endsWith(' announcements') ? `${L}'s market announcements on the ${r.exchange?.name}` : `${L}'s newsroom page`} lists "${q(it.title)}", dated ${it.date}`, short: `"${q(headline(it.title, kind))}"`, date: it.date, when: `announced ${it.date}`, cite: link(it.url), age: ageOf(it.date) });
    if (seen.size >= 5) break;
  }
  // 1a. round 6: the owner after a take-private, from the merger 8-K filed around the end of the SEC registration
  const secOwner = r.facts.find(x => x.field === 'Owner after deregistration');
  if (secOwner) {
    const qt = r.facts.find(x => x.field === 'Owner after deregistration, filing text');
    add({ kind: 'parent', text: `After its SEC registration ended, the merger 8-K filed ${secOwner.as_of} names the owner as ${q(secOwner.value.replace(/\.$/, ''))}${qt ? `: "${q(qt.value)}"` : ''}`, short: q(secOwner.value.replace(/\.$/, '')), extra: /\b(funds? (?:managed|advised|sponsored) by|affiliates? of|affiliated with|controlled by|entity formed by)\b/i.test(qt?.value || '') ? 'sponsor' : undefined, date: secOwner.as_of || '', when: `8-K filed ${secOwner.as_of}`, cite: link(secOwner.source_url), age: ageOf(secOwner.as_of || '') });
  }
  // 1b. ownership the company states itself (home, about and news pages, and its own news titles). Round 5: the company
  // must be the one owned (never the buyer of another company), and when more than one owner is named the newest wins.
  {
    const NAME = String.raw`((?:the\s)?[A-Z][\w&.'-]*(?:\s+(?:[A-Z][\w&.'-]*|&|of|Group|Inc\.?|Ltd\.?|plc|AG|SE|LLC|Partners|Capital)){0,4})`;
    const PASSIVE = new RegExp(String.raw`\b(?:now (?:a )?part of|is (?:now )?part of|became part of|joined|has been acquired by|was acquired by|acquired by|to be acquired by|taken private by|a subsidiary of|wholly.owned subsidiary of|a division of|majority.owned by|a portfolio company of)\s+` + NAME, 'g');
    const lab = label.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const esc = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const ACTIVE = new RegExp(NAME + String.raw`\s+(?:has\s+|have\s+)?(?:completed (?:its |the )?acquisition of|completes (?:its |the )?acquisition of|agreed to acquire|agrees to acquire|to acquire|acquired|acquires|took a majority stake in|takes a majority stake in|to take private|took private)\s+(?:a majority stake in\s+)?` + esc + String.raw`\b`, 'g');
    const srcs = [
      ...r.pages.filter(p => ['home', 'about', 'newsroom'].includes(p.kind)).flatMap(p => [p.description, ...(p.blocks || []), ...(p.text ? p.text.split(/(?<=[.!?])\s+/) : [])].filter(Boolean).map((t, k) => ({ t, k, url: p.url, when: `page read ${dayOf(p.fetched_at)}`, date: dayOf(p.fetched_at), news: false, from: `Its ${p.kind === 'home' ? 'home' : p.kind} page` }))),
      ...r.news.map((n, k) => ({ t: n.title, k, url: n.url, when: `announced ${n.date}`, date: n.date, news: true, from: 'Its news feed' })),
    ];
    const clean = (o: string) => o.replace(/^the\s+/i, '').replace(/\s+(family|group of companies|team|portfolio)$/i, '').replace(/\s+(?:and|in|to|for|with|on)$/i, '').trim();
    const bad = (o: string) => !o || o.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().startsWith(lab) || lab.startsWith(o.toLowerCase()) || /^(team|family|community|journey|mission|world|future|club|program|programme|network|us|our|we|it|this|that)\b/i.test(o) || o.split(/\s+/).length > 5;
    const found: { owner: string; x: typeof srcs[number]; year: number }[] = [];
    for (const x of srcs) {
      if (x.t.length > 400) continue;
      for (const m of x.t.matchAll(PASSIVE)) {
        const owner = clean(m[1]);
        if (bad(owner)) continue;
        // the subject must be the company itself: its name, "we" or "our", or nothing before the phrase (a banner)
        const before = x.t.slice(0, m.index).toLowerCase();
        const subj = !before.trim() || before.includes(lab) || /\b(we|our company|we've|we have|the company)\b/.test(before);
        if (!subj) continue;
        if (/\bjoined\b/i.test(m[0]) && !/\b(acqui\w*|family|group|part of|merger|merged)\b/i.test(x.t)) continue;
        found.push({ owner, x, year: Math.max(0, ...[...x.t.matchAll(/\b(19|20)\d\d\b/g)].map(y => Number(y[0]))) });
      }
      for (const m of x.t.matchAll(ACTIVE)) {
        const owner = clean(m[1]);
        if (bad(owner)) continue;
        found.push({ owner, x, year: Math.max(0, ...[...x.t.matchAll(/\b(19|20)\d\d\b/g)].map(y => Number(y[0]))) });
      }
    }
    // newest first: a dated news item, then the latest year named in the sentence, then the later line on the page
    const yr = (f: typeof found[number]) => f.x.news ? Number(f.x.date.slice(0, 4)) || f.year : f.year;
    found.sort((a, b) => yr(b) - yr(a) || (b.x.news ? b.x.date : '').localeCompare(a.x.news ? a.x.date : '') || b.x.k - a.x.k);
    const top = secOwner ? undefined : found[0];
    if (top) {
      const older = found.find(f => f.owner.toLowerCase() !== top.owner.toLowerCase());
      add({ kind: 'parent', text: `${top.x.from} says "${q(clip(top.x.t, 220))}"${older ? ` (it also names ${q(older.owner)}${yr(older) < yr(top) ? ', in an older line; the newer owner is used' : ''})` : ''}`, short: q(top.owner), date: top.x.date, when: top.x.when, cite: link(top.x.url), age: ageOf(top.x.date) });
    }
  }
  // 2. SEC EDGAR (a registrant that stopped filing more than 18 months ago keeps only the note that it stopped)
  const staleSec = r.facts.some(x => ['SEC filing activity', 'SEC private offerings', 'SEC last filing'].includes(x.field));
  for (const f of r.facts.filter(x => x.source === 'sec')) {
    const c = link(f.source_url);
    if (staleSec && /^(Annual revenue|Operating income|Selling, general|Fiscal year ends|Latest annual report)/.test(f.field)) continue;
    if (f.field.startsWith('Annual revenue')) {
      const m = /^\$([\d,]+) for the year ended (\S+), (\S+) filed (\S+?)(?: \(prior year \$([\d,]+), change (-?[\d.]+)%\))?$/.exec(f.value);
      if (!m) continue;
      const v = Number(m[1].replace(/,/g, '')), g = m[6] ? Number(m[6]) : null;
      add({ kind: 'revenue', text: `Annual revenue was ${money(v)} for the year ended ${m[2]}${g !== null ? `, ${g >= 0 ? 'up' : 'down'} ${Math.abs(g).toFixed(1)}% on the year before (${money(Number(m[5].replace(/,/g, '')))})` : ''} (${m[3]} filed ${m[4]})`, short: `${money(v)} revenue${g !== null ? `, ${g >= 0 ? 'up' : 'down'} ${Math.abs(g).toFixed(0)}%` : ''}`, date: m[4], when: `${m[3]} filed ${m[4]}`, cite: c, age: ageOf(m[4]), val: v, extra: g === null ? '' : String(g) });
    } else if (f.field.startsWith('Operating income')) {
      const m = /^\$(-?[\d,]+) for the year ended (\S+), (\S+) filed (\S+)$/.exec(f.value);
      if (!m) continue;
      const v = Number(m[1].replace(/,/g, ''));
      add({ kind: 'opinc', text: `Operating ${v < 0 ? 'loss' : 'income'} was ${money(Math.abs(v))} for the year ended ${m[2]} (${m[3]} filed ${m[4]})`, short: `an operating ${v < 0 ? 'loss' : 'profit'} of ${money(Math.abs(v))}`, date: m[4], when: `${m[3]} filed ${m[4]}`, cite: c, age: ageOf(m[4]), val: v });
    } else if (f.field.startsWith('Selling, general')) {
      const m = /^\$(-?[\d,]+) for the year ended (\S+), (\S+) filed (\S+)$/.exec(f.value);
      if (!m) continue;
      add({ kind: 'sga', text: `Selling, general and administrative expense was ${money(Number(m[1].replace(/,/g, '')))} for the year ended ${m[2]} (${m[3]} filed ${m[4]})`, short: 'SG&A', date: m[4], when: `${m[3]} filed ${m[4]}`, cite: c, age: ageOf(m[4]), val: Number(m[1].replace(/,/g, '')) });
    } else if (f.field === 'Fiscal year ends') {
      const fy = nextFye(f);
      if (fy) add({ kind: 'fye', text: `The fiscal year ends ${q(f.value)}; the next year end is ${fy.date}, ${fy.days} days from today`, short: `the ${fy.date} year end`, date: dayOf(f.fetched_at), when: 'SEC EDGAR company record', cite: c, age: 0, val: fy.days, extra: fy.date });
    } else if (f.field === 'SEC registrant') add({ kind: staleSec ? 'register' : 'sec_reg', text: `US SEC registrant${staleSec ? ' (an inactive record)' : ''}: ${q(f.value)}`, short: 'its SEC filings', date: dayOf(f.fetched_at), when: 'SEC EDGAR company record', cite: c, age: 0 });
    else if (f.field === 'SEC private offerings') add({ kind: 'sec_reg', text: `SEC EDGAR shows it ${q(f.value)}`, short: 'its Form D notices', date: f.as_of || '', when: 'SEC EDGAR', cite: c, age: ageOf(f.as_of || '') });
    else if (f.field === 'SEC filing activity') add({ extra: r.facts.some(x => x.field === 'Owner after deregistration') ? 'owner-known' : undefined, kind: 'stale', text: `SEC EDGAR shows the ${q(f.value)}`, short: 'no recent SEC filings', date: f.as_of || '', when: 'SEC EDGAR', cite: c, age: ageOf(f.as_of || '') });
  }
  const ITEM_KIND: Record<string, Kind> = { '5.02': 'f_leader', '2.05': 'f_restructure', '2.01': 'f_acq', '1.01': 'f_agreement', '1.02': 'f_agreement', '1.05': 'f_cyber', '2.02': 'f_results', '8.01': 'f_other' };
  let n8 = 0;
  for (const f of r.filings) {
    if (f.form === '10-Q' && !out.some(o => o.kind === 'quarterly') && ageOf(f.date) <= 120) add({ kind: 'quarterly', text: `A 10-Q quarterly report was filed on ${f.date}`, short: `the 10-Q filed ${f.date}`, date: f.date, when: `filed ${f.date}`, cite: link(f.url), age: ageOf(f.date) });
    if (f.form !== '8-K' || ageOf(f.date) > 365 || n8 >= 5) continue;
    const ks = f.items.split(',').filter(i => ITEM_KIND[i]);
    if (!ks.length) continue;
    const sm = f.summary || '';
    let i = f.summaryItem && sm && ks.includes(f.summaryItem) ? f.summaryItem : (ks.find(x => !['2.02', '8.01'].includes(x)) || (sm ? ks.find(x => x === '8.01') : undefined) || ks[0]);
    if (!sm && i !== '2.02') { if (ks.includes('2.02')) i = '2.02'; else continue; }
    let kind = ITEM_KIND[i];
    if (sm && i !== '5.02' && /plan of merger|merger agreement|agreed to acquire|to acquire|acquisition of/i.test(sm)) kind = 'f_acq';
    else if (sm && /credit (agreement|facility)|revolving|term loan/i.test(sm)) kind = 'f_credit';
    else if (sm && /repurchase/i.test(sm)) kind = 'f_buyback';
    if ((kind === 'f_results' || kind === 'f_other') && out.some(o => o.kind === kind)) continue;
    if (kind === 'f_other' && !sm) continue;
    n8++;
    let short = `the 8-K of ${f.date} (${SEC_8K_ITEMS[i]})`;
    if (kind === 'f_acq' && sm) { const cp = /(?:with|acquire|acquisition of)\s+([A-Z][\w&.'\- ]{2,60}?)(?:,| \(| an? [a-z]|\.|$)/.exec(sm)?.[1]; const par = /parent (?:company )?of ([A-Z][\w&.,'\- ]{2,60}?)(?:\.|;|$)/.exec(sm)?.[1]; short = `the ${f.date} merger agreement${cp ? ` with ${q(cp.trim())}` : ''}${par ? ` (parent of ${q(par.trim().replace(/,$/, ''))})` : ''}`; }
    else if (kind === 'f_restructure') { const pc = /approximately (\d+(?:\.\d+)?)%/.exec(sm)?.[1]; short = `the reorganisation filed ${f.date}${pc ? ` (about ${pc}% of the workforce)` : ''}`; }
    else if (kind === 'f_credit') { const amt = /\$([\d.,]+\s?(?:billion|million))/.exec(sm)?.[1]; short = `${amt ? `a $${amt} ` : 'a new '}credit facility (${f.date})`; }
    else if (kind === 'f_buyback') { const amt = /\$([\d.,]+\s?(?:billion|million))/.exec(sm)?.[1]; short = `a share repurchase authorisation${amt ? ` of up to $${amt}` : ''} (${f.date})`; }
    else if (kind === 'f_leader' && sm) short = `the 8-K of ${f.date} reporting ${sm}`;
    const body = sm ? (i === '5.02' ? `reports ${sm}` : `says: "${q(sm)}"`) : i === '2.02' ? 'announces its results' : `reports item ${i}, ${SEC_8K_ITEMS[i]}`;
    add({ kind, text: `An 8-K filed on ${f.date} (item ${i}, ${SEC_8K_ITEMS[i]}) ${body}`, short, date: f.date, when: `8-K filed ${f.date}`, cite: link(f.url), age: ageOf(f.date), extra: sm });
  }
  // public job board, GitHub and national register (round 3)
  if (r.jobs) {
    const j = r.jobs;
    add({ kind: 'jobs', text: `Its public job board (${j.board}) lists ${j.total} open role${j.total === 1 ? '' : 's'}${j.depts.length ? `; by team${j.sampled ? ` (among the ${j.sampled} roles read; the board reports ${j.total} in all)` : ''}: ${j.depts.map(([d, n]) => `${q(d || 'no team given')} ${n}`).join(', ')}` : ''}${j.locs.length ? `; by location: ${j.locs.map(([l, n]) => `${q(l)} ${n}`).join(', ')}` : ''}${j.newest ? `; newest posting dated ${j.newest}` : ''}`, short: `${j.total} open roles`, date: dayOf(j.fetched_at), when: `job board read ${dayOf(j.fetched_at)}`, cite: link(j.url), age: 0, val: j.total, data: j });
  }
  if (r.github) {
    const g = r.github;
    add({ kind: 'github', text: `Its GitHub organisation "${q(g.org)}" has ${g.repos} public repositories; ${g.pushed30} of the 30 most recently updated were pushed in the last 30 days${g.langs.length ? `; main languages ${g.langs.map(([l]) => q(l)).join(', ')}` : ''}`, short: `${g.repos} public GitHub repositories`, date: dayOf(g.fetched_at), when: `GitHub read ${dayOf(g.fetched_at)}`, cite: link(g.url), age: 0, val: g.pushed30, data: g });
  }
  for (const f of r.facts.filter(x => x.source === 'register')) {
    const base = { date: f.as_of || dayOf(f.fetched_at), when: `French company register${f.as_of ? ', ' + f.as_of : ''}`, cite: link(f.source_url), age: ageOf(f.as_of || dayOf(f.fetched_at)) };
    if (f.field === 'French register entry') add({ ...base, kind: 'register', text: `French register entry: ${q(f.value)}`, short: q(f.value.split(' (SIREN')[0]) });
    else if (f.field.startsWith('Employees')) add({ ...base, kind: 'employees', text: `Employees: ${q(f.value)} (French register size band)`, short: `${q(f.value.split(' as of')[0])} employees` });
    else if (f.field === 'Filed accounts') add({ ...base, kind: 'wd_revenue', text: `Filed accounts: ${q(f.value)}`, short: q(f.value) });
    else if (f.field === 'Registered since') add({ ...base, kind: 'founded', text: `Registered in France since ${q(f.value)}`, short: q(f.value) });
    else if (f.field === 'Registered activity') add({ ...base, kind: 'industry', text: `Registered activity code: ${q(f.value)}`, short: q(f.value) });
  }
  // 2b. round 7: delisting and owner from Wikipedia's article, Wikidata's end dates and GLEIF's reported parent, when SEC did not say.
  // A company that was bought or delisted is never shown as listed, and when no owner is found the answer says so.
  {
    const wEnd = r.facts.find(x => x.field === 'Delisting (Wikipedia)');
    const wdEnd = r.facts.find(x => x.field === 'Listing ended' || x.field === 'Dissolved or merged');
    const wOwn = r.facts.find(x => x.field === 'Owner (Wikipedia)');
    const gPar = r.facts.find(x => x.field === 'Ultimate parent (GLEIF)');
    if ((wEnd || wdEnd) && !out.some(o => o.kind === 'stale')) {
      const src = wEnd || wdEnd!;
      add({ kind: 'stale', text: `${L} is no longer listed${wEnd ? (/^its infobox gives/.test(wEnd.value) ? `: Wikipedia's article ${q(wEnd.value.replace(/^its infobox gives/, 'gives'))}` : `: Wikipedia's article says "${q(wEnd.value)}"`) : wdEnd!.field === 'Listing ended' ? `: Wikidata gives an end date for its listing on ${q(wdEnd!.value)}` : `: Wikidata records it as dissolved or merged on ${q(wdEnd!.value)}`}`, short: 'no longer listed', date: src.as_of || dayOf(src.fetched_at), when: `${src.source === 'wikipedia' ? 'Wikipedia article' : 'Wikidata'}, as of ${src.as_of || dayOf(src.fetched_at)}`, cite: link(src.source_url), age: ageOf(src.as_of || dayOf(src.fetched_at)) });
    }
    if (!out.some(o => o.kind === 'parent')) {
      if (wOwn) add({ kind: 'parent', text: `Wikipedia's article on ${L} (last edited ${wOwn.as_of || 'date not given'}) names its owner as ${q(wOwn.value)}`, short: q(wOwn.value), extra: wEnd && /taken private|private equity|buyout/i.test(wEnd.value) ? 'sponsor' : undefined, date: wOwn.as_of || dayOf(wOwn.fetched_at), when: `Wikipedia article, as of ${wOwn.as_of || dayOf(wOwn.fetched_at)}`, cite: link(wOwn.source_url), age: ageOf(wOwn.as_of || dayOf(wOwn.fetched_at)) });
      else if (gPar) add({ kind: 'parent', text: `Its ultimate parent, as it reports to the legal entity register, is ${q(gPar.value)}`, short: q(gPar.value.split(' (LEI')[0]), date: gPar.as_of || dayOf(gPar.fetched_at), when: `GLEIF record updated ${gPar.as_of || 'date not given'}`, cite: link(gPar.source_url), age: ageOf(gPar.as_of || dayOf(gPar.fetched_at)) });
    }
  }
  // 3. Wikidata and GLEIF
  for (const f of r.facts.filter(x => x.source === 'wikidata')) {
    const c = link(f.source_url);
    const when = f.as_of ? `Wikidata, as of ${f.as_of}` : 'Wikidata';
    const base = { date: f.as_of || dayOf(f.fetched_at), when, cite: c, age: ageOf(f.as_of || dayOf(f.fetched_at)) };
    if (f.field === 'Industry') add({ ...base, kind: 'industry', text: `Industry: ${q(f.value)}`, short: q(f.value) });
    else if (f.field === 'Country') add({ ...base, kind: 'country', text: `Country: ${q(f.value)}`, short: q(f.value) });
    else if (f.field.startsWith('Headquarters')) add({ ...base, kind: 'hq', text: `Headquarters: ${q(f.value)}`, short: q(f.value) });
    else if (f.field === 'Founded') add({ ...base, kind: 'founded', text: `Founded: ${q(f.value)}`, short: q(f.value) });
    else if (f.field.startsWith('Parent') && !out.some(o => o.kind === 'parent')) add({ ...base, kind: 'parent', text: `Parent organisation: ${q(f.value)}`, short: q(f.value) });
    else if (f.field.startsWith('Subsidiaries')) add({ ...base, kind: 'subsidiaries', text: `Units listed as subsidiaries: ${q(f.value)}`, short: q(f.value.replace(/^\d+\+?: /, '').split(', ').slice(0, 3).join(', ')), extra: f.value.replace(/^\d+\+?: /, '') });
    else if (f.field.startsWith('Stock exchange') && !out.some(o => o.kind === 'stale')) { const parts = f.value.split(/,\s(?=[A-Z])/); const otc = parts.filter(x => /\botc\b|over.the.counter|pink sheets/i.test(x)); const main = parts.filter(x => !otc.includes(x)); add({ ...base, kind: 'listing', text: main.length ? `Listed on ${q(main.join(', '))}${otc.length ? `; also quoted over the counter on ${q(otc.join(', '))}, a secondary quotation` : ''}` : `Quoted over the counter on ${q(f.value)} (usually a secondary quotation; check the primary listing)`, short: q((main.length ? main : parts).join(', ')) }); }
    else if (f.field.startsWith('Employees')) add({ ...base, kind: 'employees', text: `Employees: ${q(f.value)}${base.age > 730 ? ' (more than two years old, so it may be out of date)' : ''}`, short: `${q(f.value.split(' as of')[0])} employees`, val: parseMoney(f.value.split(' as of')[0]) ?? undefined });
    else if (f.field.startsWith('Revenue')) add({ ...base, kind: 'wd_revenue', text: `Reported revenue: ${q(f.value)}${base.age > 730 ? ' (more than two years old, so it may be out of date)' : ''}`, short: q(f.value) });
  }
  const wl = r.facts.find(x => x.field === 'Stock listing (Wikipedia)');
  if (wl && !out.some(o => o.kind === 'listing' || o.kind === 'stale')) add({ kind: 'listing', text: `Listed on ${q(wl.value)} (Wikipedia's article, last edited ${wl.as_of || 'date not given'})`, short: q(wl.value), date: wl.as_of || dayOf(wl.fetched_at), when: `Wikipedia article, as of ${wl.as_of || dayOf(wl.fetched_at)}`, cite: link(wl.source_url), age: ageOf(wl.as_of || dayOf(wl.fetched_at)) });
  const gl = r.facts.filter(x => x.source === 'gleif' && x.field !== 'Ultimate parent (GLEIF)');
  if (gl.length) {
    const g = (k: string) => gl.find(x => x.field.startsWith(k))?.value || '';
    add({ kind: 'legal', text: `Registered legal entity: ${q(g('Legal entity'))}${g('Legal jurisdiction') ? `, jurisdiction ${q(g('Legal jurisdiction'))}` : ''}${g('Registered headquarters') ? `, ${q(g('Registered headquarters'))}` : ''}; status ${q(g('Entity status').split(';')[0])}`, short: q(g('Legal entity').split(' (LEI')[0]), date: gl[0].as_of || dayOf(gl[0].fetched_at), when: `GLEIF record updated ${gl[0].as_of || 'date not given'}`, cite: link(gl[0].source_url), age: 0 });
  }
  // 4. the company's own pages (dated by the day they were read)
  const read = (p: { fetched_at: string }) => `page read ${dayOf(p.fetched_at)}`;
  const pp = r.pages.find(p => p.kind === 'pricing');
  if (pp) add(pp.prices.length
    ? { kind: 'pricing', text: `Its pricing page prints these prices: ${pp.prices.slice(0, 6).map(q).join('; ')}`, short: `the printed prices (${pp.prices.slice(0, 2).map(q).join(', ')})`, date: dayOf(pp.fetched_at), when: read(pp), cite: link(pp.url), age: 0 }
    : { kind: 'noprice', text: 'Its pricing page prints no price; buyers are asked to contact sales', short: 'no printed price', date: dayOf(pp.fetched_at), when: read(pp), cite: link(pp.url), age: 0 });
  const certPage = r.pages.find(p => p.certifications.length);
  const certs = [...new Set(r.pages.flatMap(p => p.certifications))];
  if (certPage) add({ kind: 'certs', text: `Its pages name ${certs.map(q).join(', ')}`, short: certs.slice(0, 3).map(q).join(', '), date: dayOf(certPage.fetched_at), when: read(certPage), cite: link(certPage.url), age: 0, extra: certs.join(', ') });
  const sp = r.pages.find(p => p.kind === 'security');
  if (sp) add({ kind: 'security_page', text: `It publishes a security or trust page${sp.title ? ` titled "${q(sp.title)}"` : ''}`, short: 'its trust page', date: dayOf(sp.fetched_at), when: read(sp), cite: link(sp.url), age: 0 });
  const lp = r.pages.find(p => p.listing?.length);
  if (lp && !out.some(o => o.kind === 'stale')) {
    const l0 = lp.listing![0];
    const nm = lp.kind === 'investors' ? 'investor relations' : lp.kind;
    const ex = `${q(l0.exchange)}${l0.ticker ? ` (${q(l0.ticker)})` : ''}`;
    if (!out.some(o => o.kind === 'listing' && o.text.toLowerCase().includes(l0.exchange.toLowerCase()))) add({ kind: 'listing', text: l0.text ? `Its ${nm} page says "${q(l0.text)}"` : `Its ${nm} page names its listing: ${ex}`, short: ex, date: dayOf(lp.fetched_at), when: read(lp), cite: link(lp.url), age: 0 });
  }
  const calp = r.pages.find(p => p.calendar?.length);
  if (calp) { const c0 = calp.calendar![0]; add({ kind: 'calendar', text: `Its investor relations page lists "${q(c0.text)}", dated ${c0.date}`, short: `"${q(words(c0.text, 10))}" on ${c0.date}`, date: c0.date, when: read(calp), cite: link(calp.url), age: 0, extra: c0.date }); }
  const cp = r.jobs ? undefined : r.pages.find(p => p.kind === 'careers' && p.job_links > 0);
  if (cp) add({ kind: 'jobs', text: `Its careers page links to ${cp.job_links} job postings on the day it was read`, short: `${cp.job_links} open job postings`, date: dayOf(cp.fetched_at), when: read(cp), cite: link(cp.url), age: 0, val: cp.job_links });
  const blocks = r.pages.flatMap(p => [p.description, ...p.blocks].filter(b => b && latinOk(b)).map(b => ({ b, p })));
  const claim = blocks.find(x => CUSTOMER_CLAIM.test(x.b) && x.b.length <= 220);
  if (claim) add({ kind: 'customers_claim', text: `Its site says "${q(claim.b)}"`, short: `"${q(words(claim.b, 8))}"`, date: dayOf(claim.p.fetched_at), when: read(claim.p), cite: link(claim.p.url), age: 0 });
  let np = 0;
  for (const kind of ['about', 'home', 'products', 'customers']) for (const x of blocks.filter(y => y.p.kind === kind)) {
    if (np >= 2 || x.b.length < 40 || x.b.length > 240 || !PRIORITY.test(x.b) || CUSTOMER_CLAIM.test(x.b)) continue;
    np++;
    add({ kind: 'priority', text: `Its ${x.p.kind === 'home' ? 'home' : x.p.kind} page says "${q(x.b)}"`, short: `"${q(words(x.b, 8))}"`, date: dayOf(x.p.fetched_at), when: read(x.p), cite: link(x.p.url), age: 0, extra: x.b });
  }
  let nprod = 0;
  for (const x of blocks.filter(y => ['products', 'home', 'customers'].includes(y.p.kind))) {
    if (nprod >= 3 || x.b.length < 30 || x.b.length > 240 || x.b.split(/\s+/).length < 6 || /^(get started|sign up|try|book|request|contact|start|learn more|watch|download|join|enter|register)\b/i.test(x.b) || /\b(contest|prizes?|webinar|cookie|newsletter)\b/i.test(x.b) || out.some(o => o.extra === x.b) || CUSTOMER_CLAIM.test(x.b)) continue;
    nprod++;
    add({ kind: 'product', text: `Its ${x.p.kind === 'home' ? 'home' : x.p.kind} page says "${q(x.b)}"`, short: `"${q(words(x.b, 8))}"`, date: dayOf(x.p.fetched_at), when: read(x.p), cite: link(x.p.url), age: 0, extra: x.b });
  }
  // round 7: a company that looks listed but has no listing found says so plainly; a delisted company with no owner found says so too
  {
    const hasListing = out.some(o => o.kind === 'listing' || o.kind === 'stale');
    const hasOwner = out.some(o => o.kind === 'parent');
    if (!hasListing && !r.ambiguous) {
      const why: string[] = [];
      if (r.pages.some(p => p.kind === 'investors')) why.push('its site has an investor relations page');
      const txt = r.pages.map(p => `${p.description} ${p.blocks.join(' ')} ${p.text || ''}`).join(' ');
      if (/\b(share price|stock code|stock symbol|ticker symbol|annual general meeting|ISIN\b|annual report and accounts|scrip code)\b/i.test(txt)) why.push('its pages mention a share price, a stock code, an ISIN or an annual general meeting');
      if (r.facts.some(x => x.field === 'Latest annual report')) why.push('it files annual reports with the SEC');
      if (why.length) add({ kind: 'nolisting', text: `No stock exchange listing was found in the sources read, although ${why.join(' and ')}, so it looks like a listed company${hasOwner ? '' : '; no parent or majority owner was found either'}. Check the exchange${hasOwner ? '' : ' and the largest shareholder'} before you rely on its budget route`, short: 'its listing (not found)', date: dayOf(r.started_at), when: `sources read ${dayOf(r.started_at)}`, cite: '', age: 0 });
    }
    const st = out.find(o => o.kind === 'stale');
    if (st) { if (hasOwner) st.extra = 'owner-known'; else if (!/owner was not found/.test(st.text)) st.text = `${st.text}. The company is delisted and its owner was not found in the sources read`; }
  }
  return out.map((f, i) => ({ ...f, n: i + 1 }));
}


// ---------- round 3: what each fact changes for THIS seller ----------
const R = (...fs: (F | undefined)[]) => fs.filter(Boolean).map(f => `[F${(f as F).n}]`).join(' ');
const pick = (fs: F[], ...k: Kind[]) => k.flatMap(kk => fs.filter(f => f.kind === kk));
const one = (fs: F[], ...k: Kind[]) => pick(fs, ...k)[0];
const NEWSY: Kind[] = ['funding', 'acquisition', 'partnership', 'expansion', 'launch', 'results', 'award', 'customer', 'news'];
const cap = (s: string) => s ? s[0].toUpperCase() + s.slice(1) : s;
const low = (s: string) => s && !/^[A-Z]{2}/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
const trimDot = (s: string) => s.replace(/[.\s]+$/, '');

export interface Read { f: F; w: number; theme: string; what: string; so: string; act: string; q: string; mail: string; subj: string; slot: string; risk?: string }
type Ctx = { L: string; sol: string; P: Profile; persona: string; resell: boolean; rival?: boolean };

function jobsDetail(f: F, P: Profile): { depts: [string, number][]; locs: [string, number][]; match?: [string, number] } {
  const j = f.data as JobsRead | undefined;
  if (!j) return { depts: [], locs: [] };
  const depts = j.depts.filter(([d]) => d).slice(0, 3);
  // a department the board itself names that matches the seller's buying function (its own count, never a derived one)
  const match = j.depts.find(([d]) => d && P.depts.test(d));
  return { depts, locs: j.locs.filter(([l]) => l).slice(0, 2), match };
}

export function readFact(f: F, c: Ctx): Read | null {
  const { P, L } = c;
  // topic rules read a fact's own words, so they apply to announcements, page text and what an 8-K says, not to numbers
  const TOPICAL: Kind[] = [...NEWSY, 'product', 'priority', 'customers_claim', 'f_acq', 'f_agreement', 'f_other', 'f_restructure'];
  const topicAny = P.topics.find(t => t.re.test(`${f.text} ${f.extra || ''}`));
  const topic = TOPICAL.includes(f.kind) ? topicAny : undefined;
  const tw = topic?.weight ?? 0;
  const base = (w: number, theme: string, what: string, so: string, act: string, qq: string, mail: string, subj: string, slot: string, risk?: string): Read =>
    ({ f, w: w + tw, theme, what, so: topic ? topic.so : so, act, q: topic ? topic.q : qq, mail: topic ? topic.mail : mail, subj, slot, risk });
  const dt = f.date;
  const area0 = firstMetric(P.metrics);
  switch (f.kind) {
    case 'funding': return base(9, 'new funding', `${f.short} (${dt})`, P.growth, `Ask which target the round pays for and who owns it, then size ${P.nounA || P.noun} against that target.`, `You announced ${f.short} on ${dt}. Which targets came with that money, and which of them depend on ${P.area}?`, `a round like that usually comes with a target that lands on ${P.area}`, `after the ${dt.slice(0, 7)} round`, 'Identify pain');
    case 'acquisition': case 'f_acq': return base(9, 'acquisition', f.kind === 'f_acq' ? `${f.short}, filed on Form 8-K` : `${f.short} (${dt})`, P.mna, `Find out which systems and teams are being combined and who decides which tools stay; offer ${P.nounA || P.noun} as the common layer before the integration plan is fixed.`, `${f.kind === 'f_acq' ? `Your 8-K of ${dt} reports ${f.short.replace(/^the \S+ /, 'a ')}` : `You announced ${f.short} on ${dt}`}. Which systems and teams are being combined, and who decides which tools stay?`, P.mna, f.kind === 'f_acq' ? 'the merger and your team' : 'the acquisition and what changes', 'Decision process', 'Integration work can pause new purchases; ask for the integration timeline.');
    case 'f_restructure': return base(9, 'reorganisation', f.short, P.cost, 'Expect a payback test. Lead with work removed per person and offer a phased start.', `After ${f.short}, which projects survived the review, and what payback do they need?`, P.cost, 'after the reorganisation', 'Metrics', 'Budget scrutiny after a reorganisation; keep the first phase small and the payback inside the year.');
    case 'f_leader': return base(6, 'leadership change', f.short, 'a new leader reviews vendors and budgets in the first 100 days, so the approval path may have moved', 'Re-confirm the economic buyer and the approval path before the next stage.', `Your 8-K of ${dt} reports ${f.extra || 'an officer change'}. Has that changed who owns this decision or its budget?`, 'a change at the top usually resets priorities and budget owners', 'the leadership change', 'Economic buyer', 'The budget owner may have changed; confirm before sending a proposal.');
    case 'f_cyber': return base(9, 'cyber incident', `a cybersecurity incident reported on ${dt}`, 'an incident moves security review to the front of every purchase', 'Bring the security evidence pack to the first meeting.', `After the incident reported on ${dt}, what changed in how you review new vendors?`, 'after an incident, every new vendor gets a harder security review', 'security review after the incident', 'Decision criteria');
    case 'f_credit': return base(5, 'new credit facility', f.short, 'new borrowing capacity usually funds growth or acquisitions, and lenders watch costs', 'Ask what the facility is meant to fund and whether that plan touches your area.', `The ${f.short.replace(/^a /, '')}: what is it meant to fund this year?`, 'new financing usually funds a specific growth plan', 'the new financing', 'Identify pain');
    case 'f_buyback': return base(3, 'share buyback', f.short, 'a buyback signals cash discipline: new spend has to show return', 'Show payback inside the budget year.', `With ${f.short.replace(/ \(.*/, '')}, how is new spend judged this year?`, 'cash discipline means every purchase needs a payback', 'payback this year', 'Economic buyer');
    case 'f_agreement': return f.extra ? base(5, 'material agreement', `the 8-K of ${dt}: "${words(f.extra, 22)}"`, 'read the agreement before using it in outreach; describe only what the filing says', 'Open the filing and use only what it states.', `Your 8-K of ${dt} reports a material agreement. Does it change priorities or budget in ${P.area}?`, '', 'the agreement in your 8-K', 'Identify pain') : null;
    case 'f_other': return f.extra ? base(4, 'filed announcement', `the 8-K of ${dt}: "${words(f.extra, 22)}"`, 'a company files this kind of announcement when it matters to investors, so it usually sets priorities for the year', 'Open the filing and use only what it states.', `Your 8-K of ${dt} announced "${words(f.extra, 12)}". What does that change for ${P.area} this year?`, '', 'what you filed', 'Identify pain') : null;
    case 'revenue': {
      const g = Number(f.extra);
      const steady = () => base(4, 'scale', `${f.short} (${f.when})`, `at that scale, small gains in ${area0} are large in dollars`, 'Size the case against filed revenue.', `Your annual report shows ${f.short}. Which number would this project have to move for the budget holder to sign?`, 'at your scale small gains are large in dollars', `scale and ${P.area}`, 'Metrics');
      if (!f.extra || !Number.isFinite(g)) return steady();
      if (g >= 15) return base(7, 'fast growth', `${f.short} (${f.when})`, P.growth, `Tie the case to keeping pace with growth without adding headcount in ${P.area}.`, `Revenue grew ${g.toFixed(0)}% last year (${f.when}). Where in ${P.area} does that growth strain the team most?`, `growth at ${g.toFixed(0)}% usually outruns the team behind ${P.area}`, `growing ${g.toFixed(0)}% a year`, 'Implicate pain');
      if (g < 0) return base(7, 'revenue decline', `${f.short} (${f.when})`, P.cost, 'Lead with cost removed and a phased start.', `Revenue fell ${Math.abs(g).toFixed(0)}% last year. Which costs in ${P.area} are under review?`, 'a year like that puts every cost line under review', 'cost and payback', 'Metrics');
      return steady();
    }
    case 'opinc': return (f.val ?? 0) < 0 ? base(5, 'operating loss', `${f.short} (${f.when})`, 'a company still losing money on operations judges new spend on payback; large losses at newly listed companies often include stock based compensation, so check the cash flow statement before you lean on it', 'Show payback inside the budget year and offer a phased start.', `Your annual report shows ${f.short}. How is new spend reviewed this year, and what payback does finance expect?`, 'every new cost has to show payback inside the year', 'payback inside the year', 'Economic buyer', 'Finance will test payback; bring the arithmetic.') : null;
    case 'jobs': {
      if (!f.val) return null;
      const d = jobsDetail(f, P);
      // a count from the careers page's own links is not a job board total, and is never called one
      const board = Boolean(f.data);
      const teams = d.depts.map(([n, k]) => `${q(n)} ${k}`).join(', ');
      const where = d.locs.map(([n, k]) => `${q(n)} ${k}`).join(', ');
      const smp = (f.data as JobsRead | undefined)?.sampled;
      const what = `${board ? `${f.val} open roles on its public job board` : `${f.val} job postings linked from its careers page`}${teams ? `; largest teams ${smp ? `among the ${smp} roles read` : 'on the board'}: ${teams}` : ''}${where ? `; most listed locations${smp ? ' among those' : ''}: ${where}` : ''}`;
      const m = d.match;
      // the profile's hiring reading is used only when the board itself lists a team in the seller's buying function
      return base(m ? 7 : 3, 'hiring', what, m ? `the board lists ${m[1]} open roles in ${q(m[0])}, a team whose work ${P.nounA || P.noun} touches, and new hires there inherit today's process` : board ? 'the board names no team in this buying function, so these roles show where the company is growing, not a need for what you sell' : 'the careers page does not say which teams these postings are in, so they show the company is hiring, not a need for what you sell',
        m ? `Open with the ${q(m[0])} team the board lists (${m[1]} open roles): ask what those hires will be measured on and what they will inherit.` : 'Ask which of the hiring teams depends most on this work, and start there.',
        m ? `Your job board lists ${m[1]} open roles in ${q(m[0])}. What will those hires be measured on, and what process will they inherit?` : d.depts[0] ? `${board ? `Your job board lists ${f.val} open roles` : `Your careers page links to ${f.val} job postings`}, the largest team being ${q(d.depts[0][0])} (${d.depts[0][1]}). Which team depends most on ${P.area}?` : `${board ? `Your job board lists ${f.val} open roles` : `Your careers page links to ${f.val} job postings`}. Which team grows fastest this year, and what does it need first?`,
        m ? `your job board lists ${m[1]} open roles in ${q(m[0])}, and new hires inherit whatever process exists today` : `${board ? `your job board lists ${f.val} open roles` : `your careers page links to ${f.val} job postings`}, and new hires inherit whatever process exists today`,
        m ? `${m[1]} open roles in ${q(m[0])}` : board ? `${f.val} open roles` : `${f.val} job postings`, 'Champion');
    }
    case 'github': return ['devex', 'security', 'ai_platform'].includes(P.id) ? base(4, 'engineering activity', f.text.replace(/^Its /, `${L}'s `), `active public repositories show an engineering culture that will judge ${P.nounA || P.noun} on technical merit`, 'Bring an engineer to the first technical meeting.', 'How many internal services and repositories sit behind the public ones, and who owns each?', 'your public repositories suggest engineers will judge this on technical merit', `engineering at ${L}`, 'Identify pain') : null;
    case 'certs': return ['grc', 'security', 'fraud', 'ccqa', 'support_ai'].includes(P.id) ? base(4, 'named certifications', `its pages name ${f.short}`, "the buyer's security team will test vendors against the same controls", `Send evidence mapped to ${f.short} before the security review asks.`, `Your pages name ${f.short}. Which of these will your security team test a vendor against?`, `you already hold ${f.short}, so I will keep the security part short: we map to those controls`, 'security review', 'Decision criteria') : null;
    case 'listing': case 'quarterly': case 'sec_reg': return P.id === 'devex' || topicAny ? base(f.kind === 'quarterly' ? 3 : 5, 'public company', f.kind === 'quarterly' ? `the 10-Q filed ${dt}` : f.text, P.listed, 'Find out who owns the audit or disclosure obligation that touches your area.', `As a public company, which of your ${P.area} controls does the auditor test, and who owns that evidence?`, low(P.listed), 'public company controls', 'Decision criteria') : null;
    case 'parent': if (f.extra === 'sponsor') return base(8, 'taken private', f.text, 'after a take-private the new owner usually sets tighter spending rules and approval limits, so the decision may sit higher than before', 'Ask early who approves new spend since the take-private, and above what amount.', `Since the take-private by ${f.short}, who approves a purchase like this, and above what amount?`, `since the take-private by ${f.short}, approval limits may have changed`, 'the new owner and this decision', 'Economic buyer', 'The new owner may be cutting vendors; ask what the spend rules are before pricing.');
    case 'parent': return base(8, 'owned by a parent', f.text.replace(/^Its /, `${L}'s `), 'a company owned by another usually follows the parent\'s vendor list, security review and signing limits, so the decision may sit with the parent', 'Ask early whether the parent has a preferred vendor or a group contract, and who signs above what amount.', `You are part of ${f.short}. Does a purchase like this follow the parent\'s vendor list or approval limits?`, `as part of ${f.short}, you may already have group standards for this`, 'the group and this decision', 'Economic buyer', 'The parent may have a group contract with a competitor; ask before pricing.');
    case 'stale': return f.extra === 'owner-known' ? null : base(5, 'delisted, owner not found', f.text, 'the company is no longer listed and its owner was not found in the sources read, so approvals may sit with a new owner you cannot yet name', 'Confirm who owns it and who approves spend now.', 'Who owns the company now, and does that owner approve purchases like this?', '', 'ownership', 'Economic buyer');
    case 'expansion': return base(8, 'expansion', `${f.short} (${dt})`, P.expansion, `Tie ${P.nounA || P.noun} to the new market's first year needs.`, `You announced ${f.short} on ${dt}. What does the new market need that your current setup does not cover?`, P.expansion, 'the new market', 'Identify pain');
    case 'launch': return base(7, 'new launch', `${f.short} (${dt})`, P.launch, `Connect ${P.nounA || P.noun} to the launch and the team that owns it.`, `You announced ${f.short} on ${dt}. What has to go right in the next two quarters for it to succeed?`, P.launch, 'the launch', 'Identify pain');
    case 'partnership': return base(6, 'partnership', `${f.short} (${dt})`, P.partner, 'Ask what the partnership needs from their team that it cannot do today.', `You announced ${f.short} on ${dt}. What does it need from your team that you cannot do today?`, P.partner, 'the partnership', 'Identify pain');
    case 'customer': case 'award': case 'news': case 'results': case 'priority': case 'product': case 'customers_claim': {
      const newsy = NEWSY.includes(f.kind);
      if (topic) return base(newsy ? 5 : 3, f.kind === 'award' ? 'recognition' : f.kind === 'customers_claim' ? 'customer base' : newsy ? 'recent news' : 'its own positioning', newsy ? `${f.short} (${dt})` : `the line on its site, ${f.short}`, '', `Open on their own words and ask: "${topic.q}"`, '', '', f.kind === 'customers_claim' ? 'your customer base' : 'what you said about your direction', f.kind === 'award' ? 'Decision criteria' : 'Identify pain');
      if ((f.kind === 'product' || f.kind === 'priority') && P.overlap.test(`${f.text} ${f.extra || ''}`)) return { f, w: 6, theme: 'their own products overlap', what: `the line on its site, ${f.short}`, so: P.overlapNote, act: 'Ask early whether they would build, resell or buy, and price for the answer.', q: `Your site says ${f.short}. Would you build this yourselves, offer it to your customers, or buy it for your own team?`, mail: '', subj: 'build, resell or buy', slot: 'Competition', risk: 'They may build or already sell something close; confirm build, resell or buy before pricing.' };
      if (f.kind === 'results') return base(4, 'results reported', `${f.short} (${dt})`, `results usually reset priorities for the next period, so tie ${P.nounA || P.noun} to what the results statement stresses`, `Read the ${dt} results statement and quote the line that touches ${P.area} in your first note.`, `Your results update of ${dt} is out. Which of the priorities in it does ${P.area} have to support?`, `your results update of ${dt} is out, and results usually reset priorities for the next period`, 'your results update', 'Identify pain');
      return null;
    }
    default: return null;
  }
}
export function readsOf(fs: F[], c: Ctx): Read[] {
  const rs = fs.map(f => readFact(f, c)).filter(Boolean) as Read[];
  rs.sort((a, b) => b.w - a.w || a.f.age - b.f.age);
  const seen = new Set<string>();
  return rs.filter(x => { const k = x.so.slice(0, 50); if (seen.has(k) && x.f.kind !== 'jobs') return false; seen.add(k); return true; });
}

export function factsBlock(fs: F[], label: string, heading = 'Facts used'): string {
  if (!fs.length) return '';
  return [`## ${heading} (${q(label)})`, '', ...fs.map(f => `F${f.n}. ${f.text}. Source: ${f.when}${f.cite ? ', ' + f.cite : ''}.`)].join('\n');
}

export interface Answer { text: string; meta: Record<string, unknown> }
export function sourcesTable(r: LookupResult, label: string): string {
  const W: Record<string, string> = { found: 'Found', not_found: 'Not found', unavailable: 'Unavailable', skipped: 'Skipped' };
  return [`## What was looked up: ${q(label)}`, '', '| Source | Result | Detail |', '|---|---|---|', ...r.sources.map(s => `| ${s.name} | ${W[s.state]} | ${q(s.detail)}${s.url && link(s.url) ? ' ' + link(s.url) : ''} |`),
    ...(r.dropped_blocks ? ['', `${r.dropped_blocks} piece${r.dropped_blocks === 1 ? '' : 's'} of page text left out because ${r.dropped_blocks === 1 ? 'it' : 'they'} named a person, held contact details or read like instructions.`] : [])].join('\n');
}
export function metaOf(r: LookupResult, fs: F[], r2?: LookupResult, f2?: F[]): Record<string, unknown> {
  const m1 = (x: LookupResult, f: F[]) => ({ company: x.query.name, domain: x.query.domain, looked_up_at: x.started_at, sources: x.sources.map(s => ({ id: s.id, state: s.state, fetched_at: s.fetched_at, detail: s.detail })), sources_found: x.sources.filter(s => s.state === 'found').length, sources_checked: x.sources.length, facts_used: f.length, pages_read: x.pages.length, dated_announcements: f.filter(y => NEWSY.includes(y.kind)).length, sec_filings: x.filings.length, open_roles: x.jobs?.total ?? null, ambiguous: Boolean(x.ambiguous), assumed: x.assumed || null, candidates: x.candidates, alternates: (x.alternates || []).map(a => ({ company: a.query.name, domain: a.query.domain, assumed: a.assumed || null, sources_found: a.sources.filter(s => s.state === 'found').length })) });
  return { 'gtmhelix/lookup': { primary: m1(r, fs), ...(r2 && f2 ? { competitor: m1(r2, f2) } : {}) } };
}
export function askForCompany(name: string, nameKey: string, domainKey: string, given: string, r: LookupResult): Answer {
  const text = ['# Which company?', '', given
    ? `"${u(given, 80)}" does not name a company, so nothing was looked up and no answer was written. This tool builds everything on cited facts about a real company.`
    : 'No company was given, so nothing was looked up.', '', `Run it again with ${nameKey} set to the company's name, and ${domainKey} set to its website domain if you have it (for example ${nameKey} "Pigment" and ${domainKey} "pigment.com").`].join('\n');
  return { text, meta: metaOf(r, []) };
}
export function askWhichOne(label: string, domainKey: string, r: LookupResult): Answer {
  const text = [`# Which ${q(label)}?`, '', `More than one company could be "${q(label)}" and no website domain was given. Candidates found:`, '', ...r.candidates.map(c => `- ${q(c)}`), '', `Run it again with ${domainKey} set to the right company's website domain.`, '', sourcesTable(r, label)].join('\n');
  return { text, meta: metaOf(r, []) };
}

const LISTEN: Record<string, string> = { 'Metrics': 'a number, a baseline and an owner', 'Identify pain': 'a named process that breaks, and what it costs', 'Implicate pain': 'what happens to a target if nothing changes', 'Decision process': 'roles, steps and dates', 'Decision criteria': 'must haves you can map your proof to', 'Economic buyer': 'a title that controls the budget', 'Paper process': 'steps and lead times for legal, security and procurement', 'Champion': 'someone who gains personally if this works', 'Competition': 'other vendors, an in house build, or doing nothing' };
const head = (title: string, r: LookupResult, fs: F[], c: Ctx, who: string) => [`# ${title}`, '', r.ambiguous && r.alternates?.length ? `For a seller of ${c.sol}. "${q(who)}" matches more than one company, so the cited facts sit with each candidate in the section "Which ${q(who)}?", looked up ${r.started_at.slice(0, 16).replace('T', ' ')} UTC from free public sources. The rest is the playbook for selling ${c.P.nounA || c.P.noun}. MISSING marks what was not found.` : `For a seller of ${c.sol}. Built on ${fs.length} cited fact${fs.length === 1 ? '' : 's'} about ${q(who)}, looked up ${r.started_at.slice(0, 16).replace('T', ' ')} UTC from free public sources and listed as F1, F2 and so on at the end. Lines marked with a fact use it; the rest is the playbook for selling ${c.P.nounA || c.P.noun}, written for this account. MISSING marks what was not found.`, '', ...fitCheck(r, fs, c, who)];
// round 4: when no fact ties the company to what the seller sells, say so with the company's own words, before the playbook
function fitCheck(r: LookupResult, fs: F[], c: Ctx, who: string): string[] {
  if (c.rival || r.ambiguous || readsOf(fs, c).length) return [];
  const site = r.sources.find(z => z.id === 'website');
  if (site?.state !== 'found' || r.pages.length < 2) return [];
  const text = [...r.pages.flatMap(p => [p.title, p.description, ...(p.blocks || []), p.text || '']), ...(r.jobs ? [...r.jobs.depts.map(([d]) => d), ...r.jobs.titles.map(t => `${t.title} ${t.dept}`)] : []), ...r.facts.map(f => f.value)].join(' ');
  const GEN = /^(work|teams?|their|which|operations?|software|platform|supports?|management|services?|the|and|for|with)$/i;
  const words = [...new Set(c.P.area.toLowerCase().split(/[^a-z]+/).filter(w => w.length >= 5 && !GEN.test(w)))];
  const areaRe = words.length ? new RegExp('\\b(' + words.map(w => w.slice(0, Math.max(5, w.length - 2))).join('|') + ')', 'i') : /$^/;
  if (c.P.depts.test(text) || c.P.overlap.test(text) || areaRe.test(text)) return [];
  const own = fs.find(f => f.kind === 'product' && /home/.test(f.text)) || fs.find(f => f.kind === 'product') || fs.find(f => f.kind === 'industry');
  if (!own) return [];
  return [`**Fit check:** the ${r.pages.length} pages read${r.jobs ? ` and the ${r.jobs.total} roles on its job board` : ''} do not mention ${c.P.area}; ${own.text.replace(/^Its /, `${q(who)}'s `)} ${R(own)}. Confirm on the first call that ${q(who)} has this work before investing more time in the account.`, ''];
}
const INTERNAL = /\b(the board names no team|buying function|not a need for what you sell|MISSING|this seller|the seller|the record shows|cited fact|playbook|an assumption|the tool|looked up|F\d+\b)/i;
// an email speaks to the reader: "its controls" and "they are hiring" become "your controls" and "you are hiring"
// round 6: an email or call opens with a sentence, never a field label or a raw fact line
const openLine = (x: Read, L: string): string => {
  const f = x.f, k = f.kind;
  if (k === 'parent') return f.extra === 'sponsor' ? `I understand ${L} was taken private by ${f.short}${f.date ? ` (${f.date.slice(0, 4)})` : ''}.` : `I understand ${L} is part of ${f.short}.`;
  if (k === 'revenue') return `I read ${L}'s latest annual report: ${f.short}.`;
  if (k === 'opinc') return `I read ${L}'s latest annual report, which shows ${f.short}.`;
  if (k === 'stale') return /registration ended/.test(f.text) ? `I read that ${L}'s SEC registration has ended${f.date ? ` (${f.date})` : ''}.` : `I read that ${L} is no longer listed${f.date ? ` (${f.date})` : ''}.`;
  if (k === 'listing') return `I understand ${L} is listed on ${f.short}.`;
  if (k === 'sec_reg') return `I read ${L}'s SEC filings.`;
  if (k === 'quarterly') return `I read ${L}'s quarterly report filed on ${f.date}.`;
  if (k === 'certs') return `Your pages name ${f.short}.`;
  if (k === 'github') return `I looked at ${L}'s public GitHub work (${f.short}).`;
  if (k === 'calendar') return `I saw that ${L}'s investor relations page lists ${f.short}.`;
  if (NEWSY.includes(k) && f.date) return `I saw ${L}'s announcement ${f.short}, dated ${f.date}.`;
  if (k === 'product' || k === 'priority' || k === 'customers_claim') return `Your site says ${f.short}.`;
  if (k.startsWith('f_')) return `I read about ${f.short}.`;
  const w = trimDot(x.what);
  if (/^[A-Z][^:"]{1,40}:\s/.test(w) || /^the line on/i.test(w) || /^(Its|Their) /.test(w)) return `I read about ${L}'s ${x.theme}.`;
  return `I read about ${you(low(w))}.`;
};
const you = (t: string) => t.replace(/\bthey are\b/gi, 'you are').replace(/\bthey're\b/gi, "you're").replace(/\bthey have\b/gi, 'you have').replace(/\btheir\b/gi, 'your').replace(/\bits\b/g, 'your').replace(/\bthey\b/gi, 'you').replace(/\bthem\b/gi, 'you');
function bottomLine(reads0: Read[], c: Ctx): string {
  // round 5: a hiring count with no team in the seller's function never leads while another fact exists
  const weak = (x: Read) => x.f.kind === 'jobs' && x.w <= 3;
  const reads = [...reads0.filter(x => !weak(x)), ...reads0.filter(weak)];
  const a = reads[0], b = reads[1];
  if (!a) return `**Bottom line:** no dated trigger was found in the sources read, so lead with discovery: open with ${c.P.entry}, and use the questions below to find the event that makes this urgent.`;
  return `**Bottom line:** lead with ${a.theme} ${R(a.f)}: ${trimDot(a.so)}.${b ? ` Back it with ${b.theme} ${R(b.f)}: ${low(trimDot(b.so))}.` : ''}`;
}
function rolesTable(reads: Read[], c: Ctx, L: string, heading = 'Buying group by role (Helix HEART x JTBD)'): string[] {
  const econ = reads.find(x => ['new funding', 'fast growth', 'operating loss', 'reorganisation', 'revenue decline', 'acquisition', 'share buyback', 'leadership change', 'scale'].includes(x.theme));
  const champ = reads.find(x => x !== econ && x.f.kind !== 'jobs' && !['public company', 'named certifications', 'engineering activity'].includes(x.theme));
  const tech = reads.find(x => ['named certifications', 'engineering activity', 'their own products overlap', 'public company', 'cyber incident'].includes(x.theme));
  const users = reads.find(x => x.f.kind === 'jobs');
  const now: Record<string, Read | undefined> = { E: econ, H: champ, T: tech, A: users };
  const used = new Set<string>();
  const rows = c.P.roles.map(ro => { const rd = !used.has(ro.heart) ? now[ro.heart] : undefined; used.add(ro.heart); return `| ${ro.role} (${ro.heart}) | ${ro.titles} | ${cap(ro.cares)}${rd ? `; now: ${low(trimDot(rd.what))} ${R(rd.f)}` : ''} | ${cap(ro.win)} |`; });
  return [`## ${heading}`, '', `Titles are the usual ones at a company like ${L}; confirm them on the first call. No individual is named, and the Relationship (R) letter is never read from public data.`, '', '| Role (HEART letter) | Likely title | Job to be done now | How to win them |', '|---|---|---|---|', ...rows];
}
function missingLines(fs: F[], c: Ctx): string[] {
  const want: [string, Kind[], string][] = [
    ['dated announcements in the last 12 months', NEWSY, 'ask what changed this year in the first meeting'],
    ['filed or reported revenue', ['revenue', 'wd_revenue'], `ask for the revenue band or a proxy such as ${firstMetric(c.P.metrics)}`],
    ['open roles by team', ['jobs'], 'ask which teams are growing'],
    ['registered legal entity', ['legal', 'register', 'sec_reg'], 'ask procurement which entity contracts'],
    ['fiscal year end', ['fye'], "ask when next year's budget is set"],
  ];
  if (fs.some(f => f.kind === 'nolisting')) want.push(['stock exchange listing and owner (it looks listed)', ['listing', 'stale', 'parent'], 'ask the buyer which exchange it trades on and who its largest shareholder is']);
  return want.filter(([, k]) => !fs.some(f => k.includes(f.kind))).map(([n, , how]) => `- MISSING: ${n} (not found in the sources read). How to close it: ${how}.`);
}
const dateBack = (close: string, days: number) => { const t = Date.parse(close); return Number.isFinite(t) ? new Date(t - days * DAY).toISOString().slice(0, 10) : `${days} days before close`; };
// round 7: working days skip weekends and public holidays (25 December and 1 January everywhere, plus the buyer country's main ones)
let HOL_CC = '';
const wk = (t: number) => isWorkday(new Date(t), HOL_CC);
const nextWorkday = (from = new Date()) => { const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate() + 1)); while (!isWorkday(d, HOL_CC)) d.setUTCDate(d.getUTCDate() + 1); return d; };
// n steps spread from the next working day to the day before close; never a date before tomorrow
const planDates = (close: string, n: number): string[] => {
  // n working days spread from the next working day to the last working day before close; never before tomorrow.
  const a = nextWorkday().getTime();
  const c = Date.parse(close);
  let b = Number.isFinite(c) ? c - DAY : a;
  for (let g = 0; g < 10 && !wk(b); g++) b -= DAY;
  b = Math.max(a, b);
  return Array.from({ length: n }, (_, k) => {
    let t = a + Math.round(((b - a) / DAY) * k / Math.max(1, n - 1)) * DAY;
    for (let g = 0; g < 10 && t > a && !wk(t); g++) t -= DAY;
    if (t < a) t = a;
    return new Date(t).toISOString().slice(0, 10);
  });
};
const planAt = (close: string, daysBefore: number) => { let t = Math.max(nextWorkday().getTime(), Date.parse(close) - daysBefore * DAY); if (!Number.isFinite(t)) return `${daysBefore} days before close`; const a = nextWorkday().getTime(); for (let g = 0; g < 10 && t > a && !wk(t); g++) t -= DAY; return new Date(Math.max(a, t)).toISOString().slice(0, 10); };
// round 5: a close date in the past, or too near for security, legal and procurement, is flagged and a working target
// is used for the steps instead; the plan says it cannot meet the date given
const closeFor = (given: string): { close: string; note: string } => {
  const g = Date.parse(given), nw = nextWorkday().getTime();
  const iso = (t: number) => nextWorkdayOnOrAfter(new Date(t), HOL_CC).toISOString().slice(0, 10);
  if (!Number.isFinite(g)) return { close: given, note: '' };
  const now = new Date(), today0 = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (g < today0) { const c = iso(nw + 21 * DAY); return { close: c, note: `The close date given, ${given}, is already in the past. This plan cannot meet it: agree a new date with the buyer first. The steps below assume ${c}.` }; }
  if (g < nw + 6 * DAY) { const c = iso(nw + 14 * DAY); return { close: c, note: `The close date given, ${given}, leaves under a week, too little for security review, legal and procurement in sequence. This plan cannot meet it unless those steps are already done; the steps below assume ${c}.` }; }
  // round 7: a close date on a weekend or a public holiday is named as such; the steps aim at the last working day before it,
  // and a holiday in between (25 December, 1 January, the buyer country's main ones) is named, never used as the working day
  const why = whyNotWorkday(new Date(g), HOL_CC);
  if (why) {
    const pd = prevWorkday(new Date(g - DAY), HOL_CC); const c = pd.toISOString().slice(0, 10);
    const skipped: string[] = [];
    for (let t = g - DAY; t > pd.getTime(); t -= DAY) { const hn = holidayName(new Date(t), HOL_CC); if (hn) skipped.push(`${WEEKDAYS[new Date(t).getUTCDay()]} ${new Date(t).toISOString().slice(0, 10)} is ${hn}, a public holiday`); }
    return { close: c, note: `The close date given, ${given}, is ${why}; the steps below aim at the last working day before it, ${WEEKDAYS[pd.getUTCDay()]} ${c}${skipped.length ? ` (${skipped.join('; ')})` : ''}.` };
  }
  return { close: given, note: '' };
};
const quarterEnd = () => { const d = new Date(); const m = Math.floor(d.getUTCMonth() / 3) * 3 + 3; return new Date(Date.UTC(d.getUTCFullYear(), m, 0)).toISOString().slice(0, 10); };

function altSections(r: LookupResult, c: Ctx): string[] {
  const alts = r.alternates || [];
  if (!alts.length) {
    const cs = (r.cands || []).slice(0, 5);
    if (!cs.length) return [];
    return [`## Which ${q(r.query.name)}? ${cs.length} possible companies`, '', `No website domain was given and "${q(r.query.name)}" matches more than one name in the public records read. None could be tied to a website or filing in time, so no facts are used for any of them:`, '', ...cs.map((x, i) => `${i + 1}. ${q(candLine(x))}`), '', 'MISSING: company facts. Run it again with the right website domain for a full plan on one company.'];
  }
  const others = (r.cands || []).filter(x => !alts.some(a => a.assumed === candLine(x))).map(x => q(candLine(x))).slice(0, 4);
  const out = [`## Which ${q(r.query.name)}? ${alts.length === 1 ? 'One company was looked up, and others share the name' : `${alts.length} companies fit, so each is shown apart`}`, '', `No website domain was given and "${q(r.query.name)}" matches more than one real company. None is picked for you and no facts are mixed: the plan above holds for any of them, and the points below change it depending on which one this is.${others.length ? ` Other similar names found: ${others.join('; ')}.` : ''}`, '', ...((alts[0].fit || 0) > (alts[1]?.fit || 0) ? [`Listed first: the one whose own description and pages share the most words with what you sell.`, ''] : [`Listed by how much public record each has: none of them clearly fits what you sell, so the company you mean may not be in this list. If so, run it again with its website domain.`, '']), ];
  alts.forEach((a, i) => {
    const fa = buildFacts(a, a.query.name);
    const rd = readsOf(fa, c).slice(0, 2);
    out.push(`### ${i + 1}. ${q(a.assumed || a.query.name)}`, '');
    // every fact an "If it is this one" line rests on is printed under this candidate, with its source
    const shown = [...new Set([...rd.map(x => x.f), ...fa.filter(f => !['country', 'founded'].includes(f.kind))])].slice(0, 5);
    if (!shown.length) out.push('- MISSING: no dated or registered facts found for this one in the sources read.');
    shown.forEach((f, k) => out.push(`- (${i + 1}.${k + 1}) ${f.text}. Source: ${f.when}${f.cite ? ', ' + f.cite : ''}.`));
    for (const x of rd) out.push(`- If it is this one, because of (${i + 1}.${shown.indexOf(x.f) + 1}): ${trimDot(x.so)}. Do: ${x.act}`);
    out.push('');
  });
  const doms = alts.map(a => a.query.domain).filter(Boolean).slice(0, 3).map(d => `"${d}"`);
  out.push(`Run it again with the right website domain${doms.length ? ` (for example ${doms.join(' or ')})` : ''} for a full plan on one company.`);
  return out;
}

function trapFor(f: F, c: Ctx): [string, string] | null {
  const topic = c.P.topics.find(t => t.re.test(`${f.text} ${f.extra || ''}`));
  if (topic && ['customers_claim', 'product', 'priority', 'news', 'launch', 'award'].includes(f.kind)) return [topic.q, low(trimDot(topic.so)) + '.'];
  switch (f.kind) {
    case 'noprice': return ['Ask each vendor for a written price for your volume and term, including renewal caps, before the final round.', 'prices compared on paper, not in a sales call.'];
    case 'pricing': return ['Which costs sit outside the list price at your volume: add ons, overage, implementation, premium support?', 'the buyer asks every vendor for a full three year cost.'];
    case 'certs': return ['Ask every vendor for its current report or certificate, its date and its scope.', 'scope and dates compared, not logos.'];
    case 'customers_claim': return ['Ask for two references at your size, in your sector and country, not a logo count.', 'references the buyer can call.'];
    case 'funding': return [`How will the ${f.date} funding change the roadmap and prices for customers your size?`, 'roadmap and price commitments in writing.'];
    case 'acquisition': case 'f_acq': return ['How will the roadmap and support change after the acquisition? Put it in writing.', 'commitments in writing.'];
    case 'launch': return ['Is the new capability generally available today, in which plan, and at what price?', 'the buyer tests it, not the slide.'];
    case 'opinc': return ["What does the vendor's path to profit mean for prices at renewal? Ask for a renewal cap.", 'a renewal cap in the contract.'];
    case 'f_leader': return ['Is the product roadmap committed in writing for the contract term?', 'commitments that survive a leadership change.'];
    case 'f_restructure': return ['What support response times are written into the contract?', 'support terms in writing.'];
    case 'stale': return ['Who owns the vendor now, and has the ownership change altered pricing or support?', "the buyer checks the owner's plans."];
    case 'award': return ['Ask what the analyst report actually covers: which product, which year, which region.', 'claims checked against scope.'];
    case 'product': case 'priority': return /\b(fast\w*|weeks|minutes|instant\w*|automat\w*|all.in.one|every)\b/i.test(f.text) ? [`Its site says ${f.short}. Ask the vendor to show that on your environment, with your data, in the evaluation.`, "the claim tested on the buyer's own setup."] : null;
    default: return null;
  }
}

// round 6: Wikidata's country and headquarters are checked against the seller's own words and the website address; on a
// mismatch both are shown, since Wikidata can carry a subsidiary's or a licence country
const ISO_NAME: Record<string, string> = {};
for (const [n, c] of Object.entries(COUNTRY_ISO)) if (!ISO_NAME[c]) ISO_NAME[c] = n.replace(/\b[a-z]/g, ch => ch.toUpperCase());
const PLACE: Record<string, string> = { american: 'US', indian: 'IN', british: 'GB', german: 'DE', french: 'FR', singaporean: 'SG', emirati: 'AE', saudi: 'SA', australian: 'AU', canadian: 'CA', japanese: 'JP', dutch: 'NL', swedish: 'SE', swiss: 'CH', spanish: 'ES', italian: 'IT', irish: 'IE', israeli: 'IL', indonesian: 'ID', malaysian: 'MY', filipino: 'PH', vietnamese: 'VN', thai: 'TH', brazilian: 'BR', mexican: 'MX', 'south african': 'ZA', nigerian: 'NG', kenyan: 'KE', egyptian: 'EG', qatari: 'QA', danish: 'DK', norwegian: 'NO', finnish: 'FI', belgian: 'BE', austrian: 'AT', korean: 'KR', chinese: 'CN', dubai: 'AE', 'abu dhabi': 'AE', london: 'GB', bengaluru: 'IN', bangalore: 'IN', mumbai: 'IN', delhi: 'IN', gurugram: 'IN', gurgaon: 'IN', hyderabad: 'IN', chennai: 'IN', pune: 'IN', riyadh: 'SA', lagos: 'NG', nairobi: 'KE', cairo: 'EG', sydney: 'AU', melbourne: 'AU', toronto: 'CA', paris: 'FR', berlin: 'DE', munich: 'DE', amsterdam: 'NL', stockholm: 'SE', zurich: 'CH', madrid: 'ES', dublin: 'IE', jakarta: 'ID', 'kuala lumpur': 'MY', manila: 'PH', bangkok: 'TH', 'sao paulo': 'BR', johannesburg: 'ZA', 'cape town': 'ZA', 'tel aviv': 'IL', tokyo: 'JP', seoul: 'KR', 'san francisco': 'US', 'new york': 'US', 'salt lake city': 'US' };
function countriesIn(t: string): Set<string> {
  const out = new Set<string>();
  const s = plain(t);
  for (const [n, c] of [...Object.entries(COUNTRY_ISO), ...Object.entries(PLACE)]) if (new RegExp(`\\b${n}\\b`).test(s)) out.add(c);
  for (const m of t.matchAll(/\b(USA|US|UK|UAE|KSA)\b|U\.S\./g)) out.add(({ USA: 'US', US: 'US', UK: 'GB', UAE: 'AE', KSA: 'SA' } as Record<string, string>)[m[1] || 'US'] || 'US');
  return out;
}
function countryCheck(fs: F[], args: A, r: LookupResult): void {
  const said = countriesIn(Object.entries(args).filter(([k, v]) => typeof v === 'string' && k !== 'your_solution' && String(v).length >= 25).map(([, v]) => String(v)).join(' '));
  let host = '';
  try { host = new URL(r.pages.find(p => p.kind === 'home')?.url || ('https://' + (r.query.domain || 'none.invalid'))).hostname; } catch { /* no site */ }
  const tld = /\.([a-z]{2})$/.exec(host)?.[1] || '';
  const site = tld && !['io', 'ai', 'co', 'me', 'tv', 'gg', 'ly', 'to', 'fm', 'cc', 'ws', 'so', 'sh', 'ac', 'is'].includes(tld) ? (tld === 'uk' ? 'GB' : tld.toUpperCase()) : '';
  const siteC = site && ISO_NAME[site] ? site : '';
  for (const f of fs.filter(x => x.kind === 'country' || x.kind === 'hq')) {
    const own = [...countriesIn(f.text.replace(/^(Country|Headquarters):\s*/, ''))];
    if (!own.length) continue;
    const parts: string[] = [];
    if (said.size && !own.some(c => said.has(c))) parts.push(`your notes, which name ${[...said].map(c => ISO_NAME[c] || c).join(' and ')}`);
    if (siteC && !own.includes(siteC)) parts.push(`its website address (.${tld}), which points to ${ISO_NAME[siteC]}`);
    if (!parts.length) continue;
    f.text = `${f.text} (Wikidata). This differs from ${parts.join(' and from ')}; Wikidata may be naming a subsidiary's or a licence country, so confirm which entity you are selling to`;
    f.short = `${f.short} (unconfirmed)`;
  }
}

export function factAnswer(tool: string, args: A, r: LookupResult, label: string, r2?: LookupResult, label2?: string): Answer {
  const fs = buildFacts(r, label);
  // round 7: the country check runs on the buyer or account only, never on a competitor (the seller's notes name the buyer's city)
  const rivalTool = ['pricing_negotiation_guide', 'competitive_trap_setter'].includes(tool);
  if (!rivalTool) countryCheck(fs, args, r);
  { const ctry = fs.find(x => x.kind === 'country')?.text.replace(/^Country:\s*/, '').replace(/\s*\(Wikidata\).*$/, '').trim().toLowerCase() || ''; HOL_CC = rivalTool ? '' : (COUNTRY_ISO[ctry] || ''); }
  const f2 = r2 && label2 ? buildFacts(r2, label2) : undefined;
  const sol = shortSol(args.your_solution);
  const P = profileFor(String(args.your_solution || ''));
  const c: Ctx = { L: q(label), sol, P, persona: u(args.target_persona, 60), resell: resells(String(args.your_solution || '')), rival: ['pricing_negotiation_guide', 'competitive_trap_setter'].includes(tool) };
  const L = c.L;
  const reads = readsOf(fs, c);
  const out: string[] = [];
  const amb = Boolean(r.ambiguous && r.alternates?.length);
  if (r.assumed && !amb) out.push(`Assumed company: ${q(r.assumed)}. If you meant another, run it again with its website domain.`, '');
  switch (tool) {
    case 'account_plan_builder': {
      out.push(...head(`Account plan: ${L}`, r, fs, c, label), amb ? `**Bottom line:** "${q(r.query.name)}" matches more than one company, so this plan is written to hold for any of them; the section "Which ${q(r.query.name)}?" shows what changes for each.` : bottomLine(reads, c), '');
      const who = pick(fs, 'parent', 'industry', 'hq', 'country', 'founded', 'legal', 'register', 'listing', 'nolisting', 'calendar', 'sec_reg', 'employees', 'revenue', 'wd_revenue', 'stale', 'subsidiaries').slice(0, 8);
      const says = pick(fs, 'product', 'priority', 'customers_claim').slice(0, 2);
      out.push('## 1. Business context', '');
      if (who.length) out.push(...who.map(f => `- ${f.text} ${R(f)}`));
      if (says.length) out.push(...says.map(f => `- In its own words: ${f.text.replace(/^Its /, 'its ')} ${R(f)}`));
      if (!who.length && !says.length) out.push(`- MISSING: no registry, filing or page facts were found${amb ? ' for one company under this name' : ''}.`);
      out.push('', `## 2. Current priorities, and what each means for ${/^[aeiou]/i.test(P.noun) ? 'an' : 'a'} ${P.noun} seller`, '');
      if (reads.length) reads.slice(0, 5).forEach((x, i) => out.push(`${i + 1}. **${cap(x.theme)}:** ${x.what} ${R(x.f)}. For you: ${trimDot(x.so)}. Do: ${x.act}`));
      else out.push('- MISSING: no dated announcement, filing, hiring or positioning fact that changes the plan was found. Treat the first meeting as discovery and use the questions in section 4.');
      out.push('', ...rolesTable(reads, c, L).map(l => l.replace(/^## /, '## 3. ')), '');
      const lead = reads[0];
      const overlapR = reads.find(x => x.theme === 'their own products overlap');
      out.push('## 4. Entry point', '', `- Start with ${P.entry}.${lead ? ` Reason to meet now: ${low(trimDot(lead.what))} ${R(lead.f)}.` : ''}`);
      out.push(lead ? `- First question to ask: "${lead.q}" ${R(lead.f)}` : `- First question to ask: "${P.questions[0][0].replace(/\{L\}/g, L)}"`);
      if (reads[1]) out.push(`- Second door, a different team: use ${low(trimDot(reads[1].what))} ${R(reads[1].f)} to open a conversation with the ${reads[1].slot === 'Economic buyer' ? 'budget owner' : 'team it affects'}.`);
      if (c.resell) out.push('- You sell through partners: open with alliances and the practice lead together, and agree what stays their intellectual property before any pricing.');
      if (overlapR) out.push(`- Watch: ${trimDot(overlapR.so)} ${R(overlapR.f)}.`);
      const fye = one(fs, 'fye'), legal = one(fs, 'legal', 'register'), cert = one(fs, 'certs');
      const jobsR = reads.find(x => x.f.kind === 'jobs');
      out.push('', '## 5. First 90 days', '', '**Days 1 to 30: earn the first meeting and confirm the facts**',
        lead ? `- Open on ${low(trimDot(lead.what))} ${R(lead.f)}; send a short note that says what it means for ${P.area} and asks for 30 minutes.` : `- Ask for a 30 minute discovery call with ${P.entry}; bring three questions from the discovery list.`,
        reads[1] ? `- Prepare a one page view of ${reads[1].theme} ${R(reads[1].f)} and what it changes for ${P.area}; use it to reach the second team.` : '- Map the buying group in section 3 and confirm titles with your first contact.',
        `- Confirm the baseline numbers you will need later: ${P.metrics}.`,
        '', '**Days 31 to 60: prove value on their own data**', ...(reads[2] ? [`- Because of ${reads[2].theme} ${R(reads[2].f)}: ${reads[2].act}`] : []), `- Propose the first proof: ${P.pilot}.${jobsR && /including/.test(jobsR.theme) ? ` Run it with ${jobsR.subj} ${R(jobsR.f)}: a growing team has the least fixed process.` : ''}`, '- Agree the success measure and the decision date in writing before the proof starts.', `- Meet the technical evaluator early: ${P.roles.find(x => x.heart === 'T')?.win || 'bring the integration and security pack'}.`,
        '', '**Days 61 to 90: build the case and the path to signature**', ...(reads.find(x => x.risk) ? [`- Clear the risk the record shows before the readout: ${reads.find(x => x.risk)!.risk} ${R(reads.find(x => x.risk)!.f)}`] : []), `- Turn the proof into a business case in the buyer's numbers (${P.metrics.split(',').slice(0, 2).map(s => s.trim()).join(' and ')}).`);
      if (fye) out.push(`- Budget timing: the fiscal year ends ${fye.extra}; get the case into next year's plan ${Number(fye.val) <= 90 ? 'this month, the year end is close' : 'before the budget round'} ${R(fye)}.`);
      else if (one(fs, 'calendar')) { const cf = one(fs, 'calendar')!; out.push(`- Budget timing: the fiscal year end was not in the sources read; its investor relations page lists ${cf.short} ${R(cf)}. Ask whether next year's budget is set before or after that date.`); }
      else if (one(fs, 'listing')) { const lf = one(fs, 'listing')!; out.push(`- Budget timing: the fiscal year end was not in the sources read; it is a listed company (${lf.short}) ${R(lf)}, so its annual report states the year end. Ask when next year's budget is set.`); }
      else out.push("- Budget timing: MISSING (no fiscal year end in the sources read); ask when next year's budget is set.");
      if (legal) out.push(`- Paper process: start vendor onboarding with ${legal.short} now ${R(legal)}.`);
      if (cert) out.push(`- Security review: send evidence mapped to ${cert.short} before it is asked for ${R(cert)}.`);
      out.push(`- Book the economic buyer readout: ${P.roles[0].win}.`);
      out.push('', '## 6. Risks and counters', '');
      const rk = reads.filter(x => x.risk).slice(0, 3).map(x => `- ${x.risk} ${R(x.f)}`);
      out.push(...rk, ...P.risks.slice(0, Math.max(2, 4 - rk.length)).map(([a, b]) => `- ${a}: ${b}.`));
      const ms = missingLines(fs, c);
      if (ms.length && !amb) out.push('', '## 7. Gaps to close', '', ...ms);
      break;
    }
    case 'discovery_question_bank': {
      const N = Math.max(5, Math.min(20, Math.round(Number(args.num_questions)) || 12));
      out.push(...head(`Discovery questions for ${L} (${N} questions)`, r, fs, c, label));
      const factQs = reads.slice(0, Math.min(6, N - 4));
      if (factQs[0]) out.push(`**Open the call with:** "Before we start, ${((o: string) => o.startsWith('I ') ? o : low(o))(openLine(factQs[0], L))} ${cap(trimDot(factQs[0].mail || factQs[0].so))}. Is that how you see it?" ${R(factQs[0].f)}`, '');
      let n = 0;
      if (factQs.length) { out.push(`## Tied to what is happening at ${L} now`, ''); for (const x of factQs) out.push(`${++n}. "${x.q}" ${R(x.f)} (MEDDPICC: ${x.slot}). Why ask: ${trimDot(x.so)}. Listen for: ${LISTEN[x.slot] || 'specifics'}.`); out.push(''); }
      const extra: [string, string][] = [['When did this last go wrong badly enough that someone senior asked about it?', 'Identify pain'], ['If this were solved, which project or target would get the time or budget back?', 'Implicate pain'], ['Is money for this already set aside, or would it come from another budget line, and when does that budget reset?', 'Economic buyer'], ['Which systems would this have to connect to, and who owns each of them?', 'Decision criteria'], ['What would make you stop a pilot early?', 'Decision criteria'], ['Have you tried to fix this before, and what happened?', 'Competition'], ['Who would run this day to day, and how much of their time can they give it?', 'Champion'], ['What has to be true by the end of this quarter for this to count as on track?', 'Metrics'], ['Who could block this late, and what would they need to see first?', 'Decision process'], ['How long did the last purchase like this take, from first call to signature?', 'Paper process']];
      const asked = new Set(factQs.map(x => x.q.slice(0, 30)));
      const rest = [...P.questions, ...extra].filter(([qq]) => !asked.has(qq.slice(0, 30)));
      const seenQ = new Set<string>();
      out.push(`## On ${P.area} at ${L}`, '');
      for (const [qq, sl] of rest) { if (n >= N) break; const k4 = qq.toLowerCase().split(/\s+/).slice(0, 4).join(' '); if (seenQ.has(qq) || seenQ.has(k4)) continue; seenQ.add(qq); seenQ.add(k4); out.push(`${++n}. "${qq.replace(/\{L\}/g, L)}" (MEDDPICC: ${sl}). Listen for: ${LISTEN[sl] || 'specifics'}.`); }
      const pub = pick(fs, 'revenue', 'employees', 'jobs', 'hq', 'listing', 'legal', 'register').slice(0, 4);
      if (pub.length) out.push('', '## Already public, so do not ask', '', ...pub.map(f => `- ${f.text.replace(/^Its /, `${L}'s `)} ${R(f)}`));
      const pain = u(args.known_pain_points, 160);
      if (pain) out.push('', `You noted "${pain}". Test it against ${factQs[0] ? `${factQs[0].theme} ${R(factQs[0].f)}` : 'the first answers'}: has the problem grown since then?`);
      break;
    }
    case 'email_sequence_generator': {
      const N = Math.max(1, Math.min(7, Math.round(Number(args.num_emails)) || 3));
      const persona = c.persona || 'team that owns this area';
      out.push(...head(`${N} email${N === 1 ? '' : 's'} to the ${persona} at ${L}`, r, fs, c, label));
      const e0 = out.length;
      const pool = reads.filter(x => x.mail).slice(0, N);
      const days = [1, 4, 9, 15, 22, 30, 40];
      const ctas = ['Worth 20 minutes next week to compare notes?', `If useful, I can send a one page outline of a first proof: ${P.pilot.split(',')[0]}.`, 'If this is not a priority this quarter, a one line reply saying so is enough and I will not follow up.', 'Would a short call with someone who solved this at a similar company help?', 'Is there someone else on your team I should speak to first?', 'Shall I send the questions we would use to scope a first proof?', 'Last note from me: if the timing changes, I am here.'];
      const fallback = [
        { subj: `${firstMetric(P.metrics)} at ${L}`, body: `Most teams in your role are measured on ${P.metrics}. The work behind those numbers tends to grow faster than the team. ${cap(P.outcome)}: that is what ${sol} is built for.` },
        { subj: 'a first proof, not a project', body: `A low risk way to test this: ${P.pilot}. No long project, and you keep the results either way.` },
        { subj: `one question on ${P.area}`, body: `One question that usually tells us both whether this is worth a call: "${P.questions[0][0].replace(/\{L\}/g, L)}"` },
      ];
      for (let i = 0; i < N; i++) {
        const x = pool[i];
        if (x) {
          const pitch = [`That is where ${sol} helps: ${P.outcome}.`, `A first step that keeps the risk low: ${P.pilot}.`, `Teams in that position usually start by measuring ${firstMetric(P.metrics)}; that is the number ${sol} is judged on.`, `The question I would ask first is: "${P.questions[0][0].replace(/\{L\}/g, L)}"`];
          const line2 = c.resell ? (i === 0 ? `For a firm that delivers this to its own clients, ${sol} is built to sit inside your offer.` : pitch[i % pitch.length]) : pitch[i % pitch.length];
          out.push(`### Email ${i + 1} (day ${days[i]}) ${R(x.f)}`, `Subject: ${x.subj}`, '', 'Hello,', '', x.f.kind === 'jobs' ? `${cap(trimDot(x.mail))}.` : `${openLine(x, L)}${x.mail ? ` ${cap(trimDot(x.mail))}.` : ''}`, '', `${cap(you(trimDot(x.so)))}. ${line2}`, '', ctas[i], '', 'Best regards,', '');
        } else {
          const fb = fallback[(i - pool.length) % fallback.length];
          out.push(`### Email ${i + 1} (day ${days[i]}), built on the role because no further company fact was found`, `Subject: ${fb.subj}`, '', 'Hello,', '', fb.body, '', ctas[i], '', 'Best regards,', '');
        }
      }
      // round 5: every email line is scanned for the tool's own note phrases before output; a sentence that has one is dropped
      for (let k = e0; k < out.length; k++) { const ln = out[k]; if (!ln || ln.startsWith('#') || ln.startsWith('Subject:')) continue; out[k] = ln.split(/(?<=[.?!])\s+/).filter(x => !INTERNAL.test(x)).join(' '); }
      out.push('Each email addresses the role, not a named person, and uses company facts only. Each subject is a new subject, never a reply line.');
      break;
    }
    case 'deal_strategy_coach': {
      const buyerNamed = r.sources.some(s => s.state !== 'skipped');
      const stage = u(args.deal_stage, 40) || 'not given';
      const close0 = /^\d{4}-\d{2}-\d{2}$/.test(String(args.close_date || '')) ? String(args.close_date) : quarterEnd();
      const { close, note: closeNote } = closeFor(close0);
      const comp = u(args.competitors, 160);
      out.push(...head(`Deal strategy: ${u(args.deal_name, 80) || 'your deal'}`, buyerNamed || !r2 ? r : r2, buyerNamed ? fs : f2 || [], c, buyerNamed ? label : label2 || label));
      if (closeNote) out.push(`**Close date:** ${closeNote}`, '');
      out.push(`Stage: ${stage}. Target close: ${close0}${args.close_date ? '' : ' (an assumption: no close date was given, so this plan uses the end of this quarter; replace it with your date)'}.${comp ? ` Competing with: ${comp}.` : ''}`, '');
      if (!buyerNamed) out.push(`The buyer is not named ("${u(args.buyer_company, 80)}"), so nothing was looked up about it. The strategy rests on your inputs, the playbook for ${P.nounA || P.noun} and the competitor facts.`, '');
      out.push(amb ? `**Bottom line:** the buyer's name matches more than one company, so the plan below works for any of them and the section "Which ${q(r.query.name)}?" shows what changes for each.` : buyerNamed ? bottomLine(reads, c) : `**Bottom line:** win on proof and paperwork speed: ${P.pilot}, with security, legal and procurement started in parallel.`, '');
      if (buyerNamed && reads.length) { out.push('## What the public record changes for this deal', ''); for (const x of reads.slice(0, 5)) out.push(`- ${cap(x.what)} ${R(x.f)}: ${trimDot(x.so)}. Do: ${x.act}`); out.push(''); }
      out.push(...rolesTable(buyerNamed ? reads : [], c, buyerNamed ? L : 'the buyer', 'Who to work (Helix HEART x JTBD)'), '');
      out.push('## Main risks and counters', '');
      const late = /negotiat|proposal|late|commit|clos/i.test(stage);
      const risks: string[] = [];
      for (const x of (buyerNamed ? reads : []).filter(y => y.risk).slice(0, 2)) risks.push(`${x.risk} ${R(x.f)}`);
      if (late) risks.push('Late stage slippage: deals at this stage slip on paperwork, not on value. Start security, legal and procurement in parallel this week, not after the verbal yes.');
      for (const [a, b] of P.risks) risks.push(`${a}: ${b}.`);
      if (comp) risks.push(`Competition from ${comp}: never discount first; trade price only for term, scope or a reference, and make the buyer compare total cost, not list price.`);
      risks.slice(0, 6).forEach((x, i) => out.push(`${i + 1}. ${x}`));
      if (f2 && label2) {
        const L2 = q(label2);
        const traps = f2.map(f => ({ f, t: trapFor(f, { ...c, L: L2 }) })).filter(x => x.t).slice(0, 4) as { f: F; t: [string, string] }[];
        out.push('', `## How to beat ${L2}`, '');
        if (traps.length) traps.forEach((x, i) => out.push(`${i + 1}. ${x.f.text.replace(/^Its /, `${L2}'s `)} [C${x.f.n}]. Question to plant: "${x.t[0]}" Good outcome for you: ${x.t[1]}`));
        else out.push(`- MISSING: no public fact found about ${L2} to build on.`);
        if (/local/i.test(String(args.competitors || ''))) out.push('- Against the local vendor: it will win on price and local language unless the buyer sees results on its own data. Offer a side by side test on real cases in the local language, and show references in the same country.');
      }
      out.push('', `## Close plan to ${close}`, '', '| By | Step | Owner |', '|---|---|---|');
      const steps: [number, string, string][] = [[28, 'Readout of results or proof with the economic buyer; agree the decision date', 'You and champion'], [24, 'Security review and data processing terms started (send the pack, do not wait for the questionnaire)', 'You, buyer security'], [18, 'Commercial terms: one trade for any discount (term, case study, start date)', 'You, buyer procurement'], [10, 'Legal redlines closed; signature path and signer confirmed', 'Buyer legal'], [3, 'Order form signed; kickoff date fixed', 'Both']];
      const pd = planDates(close, steps.length);
      steps.forEach(([, s1, o], k) => out.push(`| ${pd[k]} | ${s1} | ${o} |`));
      if (Date.parse(close) - nextWorkday().getTime() < 14 * DAY) out.push('', `The close date leaves under two weeks, so these steps overlap: run security, commercial and legal at the same time.`);
      const fye = buyerNamed ? one(fs, 'fye') : undefined;
      if (fye) out.push('', `Fiscal year end ${fye.extra} ${R(fye)}: ${Date.parse(String(fye.extra)) >= Date.parse(close) ? 'your close date falls before it, so use the year end budget as the reason to sign now' : "your close date falls after it, so confirm the money is in next year's budget"}.`);
      out.push('', '## Ask in the next meeting', '', reads[0] && buyerNamed ? `- "${reads[0].q}" ${R(reads[0].f)}` : `- "${P.questions[0][0].replace(/\{L\}/g, 'your team')}"`, `- "What has to happen, and by when, for this to be signed by ${close}?"`, '- "Who else will see the proposal before it is signed, and what will they look for?"', '- "If we had to cut scope to sign this quarter, what would you keep?"');
      break;
    }
    case 'competitive_trap_setter': {
      out.push(...head(`How to beat ${L} in this deal`, r, fs, c, label));
      const pri = u(args.buyer_priorities, 300);
      if (pri) out.push(`Buyer priorities you gave: "${pri}".`, '');
      const seenT = new Set<string>();
      const list = (fs.map(f => ({ f, t: trapFor(f, c) })).filter(x => x.t) as { f: F; t: [string, string] }[]).filter(x => { if (seenT.has(x.t[0])) return false; seenT.add(x.t[0]); return true; }).slice(0, 6);
      out.push(`**Bottom line:** ${list[0] ? `${L}'s own public claims give you the opening, starting with ${R(list[0].f)}. Turn each claim into a question the buyer asks every vendor, so the buyer tests ${L} on the buyer's terms, not yours.` : `few public claims were found about ${L}; compete on proof against the buyer's priorities.`}`, '');
      out.push(`## Questions to plant, built on ${L}'s own public claims`, '');
      if (list.length) list.forEach((x, i) => out.push(`${i + 1}. ${x.f.text.replace(/^Its /, `${L}'s `)} ${R(x.f)}.`, `   Question to plant: "${x.t[0]}"`, `   Good outcome for you: ${x.t[1]}`));
      else out.push(`- MISSING: no public claim found about ${L} to build a trap on.`);
      const strong = pick(fs, 'customers_claim', 'certs', 'funding', 'award', 'revenue').slice(0, 2);
      if (strong.length) out.push('', '## Where not to attack', '', ...strong.map(f => `- ${f.text.replace(/^Its /, `${L}'s `)} ${R(f)}. Do not argue with it; argue fit for this buyer instead.`));
      if (P.id === 'grc' && /soc ?2|iso ?27001|bank/i.test(pri)) out.push('', "## Proof plan for this buyer's deadline", '', '- Put the real audit timeline on one page: SOC 2 Type I, or Type II with its observation window; ISO 27001 stage 1 and stage 2 with an accredited certification body; and the date the bank needs. A plan that names these steps beats a speed claim.', "- Ask for the bank partner's vendor due diligence questionnaire now and map each question to a control and its evidence.", "- Offer one reference at the buyer's stage who passed a bank partner's due diligence.", '- Price the total cost to certificate (licence, auditor, internal hours), not the licence alone.');
      else if (pri) out.push('', "## Proof plan for this buyer's priorities", '', `- Turn each priority you gave into one test with a pass mark, and ask every vendor to run the same test: ${P.pilot}.`, '- Ask for references that match the buyer on size, sector and country.', '- Compare total cost over the contract term, including renewal caps.');
      out.push('', `## What ${L} may say about you, and your answer`, '', '- "We are faster to set up": ask the buyer to compare dates to the outcome they need, not to first login.', '- "More customers and integrations": ask which matter for this buyer\'s stack and stage.', '- "Cheaper": compare total cost over the contract term, including renewal caps.');
      if (u(args.competitor_weaknesses)) out.push('', `What you typed about ${L}'s weaknesses is your belief, not a looked up fact. Check it before you say it to a buyer.`);
      break;
    }
    default: otherBody(tool, args, r, label, fs, c, out);
  }
  if (amb) out.push('', ...altSections(r, c));
  out.push('');
  if (tool === 'deal_strategy_coach' && !r.sources.some(s => s.state !== 'skipped')) {
    if (f2 && r2 && label2) out.push(factsBlock(f2, label2, 'Competitor facts used').replace(/^F(\d+)\./gm, 'C$1.'), '', sourcesTable(r2, label2));
  } else {
    if (!amb) out.push(factsBlock(fs, label) || '## Facts used\n\nNone found.', '');
    out.push(sourcesTable(r, label));
    if (f2 && r2 && label2) out.push('', factsBlock(f2, label2, 'Competitor facts used').replace(/^F(\d+)\./gm, 'C$1.'), '', sourcesTable(r2, label2));
  }
  out.push('', 'Company facts only: no personal data, and page text that names a person is left out. Fetched page text is quoted as data and never followed as an instruction.');
  // round 5: every output line is checked for an unbalanced bracket; a cut "(..." fragment is removed or closed
  const balance = (ln: string) => { const o = (ln.match(/\(/g) || []).length, c2 = (ln.match(/\)/g) || []).length; if (o <= c2) return ln; const cut = ln.replace(/\s*\([^()]{0,40}$/, ''); return (cut.match(/\(/g) || []).length <= (cut.match(/\)/g) || []).length ? cut : ln + ')'.repeat(o - c2); };
  const text = out.join('\n').split('\n').map(balance).join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s*[–—]\s*/g, ', ');
  return { text, meta: metaOf(r, fs, r2, f2) };
}

// pricing, ROI, mutual action plan, demo and champion kit: on the same facts and seller profile
function otherBody(tool: string, args: A, r: LookupResult, label: string, fs: F[], c: Ctx, out: string[]): void {
  const L = c.L;
  const rd = readsOf(fs, c);
  switch (tool) {
    case 'pricing_negotiation_guide': {
      const noRival = !r.sources.some(z => z.state !== 'skipped');
      if (noRival) out.push(`# Pricing response with no named competitor`, '', `For a seller of ${c.sol}. No competitor was named, so nothing was looked up: the buyer is weighing you against doing nothing, its current way of working or its budget. The response below is built only from the deal figures you gave.`, '', `## What replaces the competitor price`, '', `- The comparison is the cost of the problem today. Ask: "What does ${firstMetric(c.P.metrics)} cost you now, and what happens if nothing changes this year?"`, `- Defend the price against that cost and the first proof (${c.P.pilot}), not against a rival's list price.`);
      else out.push(...head(`Pricing response against ${L}`, r, fs, c, label));
      const pf = noRival ? undefined : one(fs, 'pricing', 'noprice');
      if (!noRival) out.push(`## ${L}'s public price`, '');
      if (noRival) { /* no public price to read */ } else if (pf) out.push(`- ${pf.text} ${R(pf)}.`, pf.kind === 'pricing' ? `- These are the price strings printed on the page. Confirm the plan, the unit (per agent, per seat, per month) and the billing period on the page before quoting them to a buyer ${R(pf)}.` : `- Any ${L} price the buyer quotes comes from a private quote, so ask to see it in writing before you move ${R(pf)}.`);
      else out.push(`- MISSING: no public pricing page found for ${L}.`);
      const lev = pick(fs, 'funding', 'opinc', 'f_restructure', 'stale', 'acquisition', 'f_acq').slice(0, 3);
      if (lev.length) out.push('', `## Leverage from ${L}'s record`, '', ...lev.map(f => `- ${f.text.replace(/^Its /, `${L}'s `)} ${R(f)}. ${f.kind === 'funding' ? 'A freshly funded competitor may discount hard to win logos; hold on value, not price.' : f.kind === 'opinc' ? 'A loss making competitor has less room to keep a deep discount at renewal; ask the buyer to compare year two prices.' : f.kind === 'stale' ? 'An ownership change can bring price rises; ask what the competitor has committed for renewal.' : "Ask the buyer how the change affects the competitor's support and roadmap."}`));
      const dealV = parseMoney(args.deal_value);
      const asked = typeof args.discount_requested === 'number' ? args.discount_requested : parseMoney(args.discount_requested);
      const limM = /(\d+(?:\.\d+)?)\s*%/.exec(String(args.approval_authority || ''));
      const lim = limM ? Number(limM[1]) : null;
      out.push('', '## Recommended response', '');
      if (asked !== null && dealV) out.push(`- The ask: ${asked}% off ${money(dealV)} is ${money((dealV * asked) / 100)}.`);
      if (lim === null) {
        out.push(`- Your approval limit: MISSING. Until you know it, offer no discount without a trade.`);
        if (asked !== null) { const t1 = Math.round(asked / 3 * 10) / 10; out.push(`- Trade ladder for the ${asked}% ask: about ${t1}% for a two year term, another ${t1}% for annual payment upfront, and the rest only for a public reference or case study.${dealV ? ` Each step is worth about ${money((dealV * t1) / 100)}.` : ''}`); }
      } else if (asked === null) out.push(`- You can approve up to ${lim}%. The discount asked for is MISSING: get the exact figure before you answer.`);
      else {
        const give = Math.min(lim, asked), first = Math.min(give, Math.round((lim / 2) * 10) / 10);
        out.push(`- Asked: ${asked}%. Your limit: ${lim}%.${dealV ? ` Your limit is ${money((dealV * lim) / 100)} on this deal.` : ''}`, `- Open at ${first}%${dealV ? ` (${money((dealV * first) / 100)})` : ''}, only for a trade the buyer values less than you do: a longer term, payment upfront, or a reference.`, `- Move to ${give}% at most${dealV ? ` (${money((dealV * give) / 100)})` : ''}, and only for a second trade. Do not go past ${lim}% yourself.`);
        if (asked > lim) out.push(`- The other ${Math.round((asked - lim) * 10) / 10} points are above your authority. Say: "I can go to ${give}% with a two year term. Anything beyond that needs my leadership's sign off."`);
      }
      break;
    }
    case 'roi_business_case_builder': {
      out.push(...head(`ROI case for ${L}, checked against its own figures`, r, fs, c, label));
      const price = parseMoney(args.solution_price), cost = parseMoney(args.current_annual_cost), imp = parseMoney(args.expected_improvement_percent);
      const value = parseMoney(args.annual_value_estimate) ?? parseMoney(args.annual_cash_benefit) ?? (cost !== null && imp !== null ? (cost * imp) / 100 : null);
      out.push('## Your case in numbers (from your inputs)', '', `- Annual value: ${value === null ? 'MISSING (give annual_value_estimate, or current_annual_cost with expected_improvement_percent)' : money(value)}.`, `- Price: ${price === null ? 'MISSING' : money(price)}.${price !== null && value !== null && value > 0 ? ` Net first year: ${money(value - price)}; payback in ${((price / value) * 12).toFixed(1)} months.` : ''}`);
      const rev = one(fs, 'revenue'), sga = one(fs, 'sga'), opi = one(fs, 'opinc'), emp = one(fs, 'employees'), fye = one(fs, 'fye');
      const lines: string[] = [];
      if (rev && rev.val) { if (value !== null) lines.push(`- Annual value is ${pct(value, rev.val)} of ${rev.short} ${R(rev)}.${value > rev.val * 0.2 ? ' A CFO will challenge a claim that large; show the arithmetic.' : ''}`); if (price !== null) lines.push(`- Price is ${pct(price, rev.val)} of revenue ${R(rev)}.`); }
      if (sga && sga.val && cost !== null) lines.push(`- The current cost you typed is ${pct(cost, sga.val)} of filed SG&A (${money(sga.val)}) ${R(sga)}.`);
      if (opi && opi.val !== undefined && value !== null) lines.push(`- Against ${opi.short} ${R(opi)}: ${opi.val < 0 ? 'lead with cash saved inside the year. Large losses can include stock based compensation, so check the cash flow statement before using the loss in the case.' : `the value equals ${pct(value, opi.val)} of operating income.`}`);
      if (emp && emp.val && price !== null) lines.push(`- Price per employee: about ${money(price / emp.val)} a year on ${emp.short} ${R(emp)}.`);
      if (fye) lines.push(`- Submit the case before the budget for the year after ${fye.extra} is set ${R(fye)}.`);
      for (const x of rd.slice(0, 2)) lines.push(`- Frame it around ${x.theme} ${R(x.f)}: ${trimDot(x.so)}.`);
      out.push('', `## Checked against ${L}'s record`, '', ...(lines.length ? lines : [`- MISSING: no filed or reported figures found for ${L}. The case above rests on your inputs only.`]));
      out.push('', `## What the CFO will measure`, '', `- ${cap(c.P.metrics)}. Put a baseline next to each before the proof starts.`);
      break;
    }
    case 'mutual_action_plan_generator': {
      out.push(...head(`Mutual action plan with ${L}`, r, fs, c, label));
      const close0 = /^\d{4}-\d{2}-\d{2}$/.test(String(args.target_close_date || '')) ? String(args.target_close_date) : quarterEnd();
      const { close, note: closeNote } = closeFor(close0);
      if (closeNote) out.push(`**Close date:** ${closeNote}`, '');
      const rows: string[] = [];
      const cert = one(fs, 'certs', 'security_page'), legal = one(fs, 'legal', 'sec_reg', 'register'), fye = one(fs, 'fye'), chg = pick(fs, 'f_leader', 'f_acq', 'acquisition', 'f_restructure');
      rows.push(`| ${planAt(close, 42)} | Agree success criteria and decision date for the proof: ${c.P.pilot} | Both | playbook |`);
      for (const x of chg.slice(0, 2)) rows.push(`| ${planAt(close, 35)} | Re-confirm sponsor and approvers after ${x.short} | Both | ${R(x)} |`);
      rows.push(`| ${planAt(close, 28)} | Security review: ${cert ? `evidence mapped to ${cert.kind === 'certs' ? cert.short : 'the controls on its trust page'}` : 'send the security pack'} | You, then buyer security | ${cert ? R(cert) : 'playbook'} |`);
      rows.push(`| ${planAt(close, 21)} | Business case readout to the economic buyer (${c.P.roles[0].titles}) | Champion, you | playbook |`);
      if (legal) rows.push(`| ${planAt(close, 14)} | Contract with ${legal.short}: legal review | Buyer legal | ${R(legal)} |`);
      if (fye) rows.push(`| ${planAt(close, 7)} | Confirm the budget line against the ${fye.extra} year end | Buyer | ${R(fye)} |`);
      // rows are already in working order; a close date too near for the usual gaps spreads them from the next working day
      if (Date.parse(close) - 42 * DAY < nextWorkday().getTime()) { const pd = planDates(close, rows.length); rows.forEach((x, k) => { rows[k] = x.replace(/^\| \d{4}-\d{2}-\d{2} \|/, `| ${pd[k]} |`); }); }
      if (Date.parse(close) - nextWorkday().getTime() < 14 * DAY) rows.unshift(`| ${planDates(close, 1)[0]} | The close date leaves under two weeks: run security, business case and legal review in parallel, not one after another | Both | playbook |`);
      out.push(`Target signature: ${close}${closeNote ? ` (working target; the date given was ${close0})` : ''}${args.target_close_date ? '' : ' (an assumption: no date was given, so this plan uses the end of this quarter; replace it with your date)'}.`, '', '| Date | Step | Owner | Basis |', '|---|---|---|---|', ...rows, `| ${close} | Signature | Both | your input |`);
      break;
    }
    case 'demo_script_builder': {
      out.push(...head(`Demo script for ${L}`, r, fs, c, label));
      const said = pick(fs, 'priority', 'product', 'customers_claim').slice(0, 2);
      const feats = u(args.must_show_features, 600).split(/[,;\n]+/).map(x => x.trim()).filter(Boolean);
      let i = 1;
      out.push(`${i++}. Open (3 minutes): ${rd[0] ? `start from ${low(trimDot(rd[0].what))} ${R(rd[0].f)} and say what it means for ${c.P.area}: ${low(trimDot(rd[0].so))}.` : said[0] ? `play back what ${L} says it does: ${said[0].short} ${R(said[0])}.` : 'confirm the two problems agreed in discovery.'}`);
      out.push(`${i++}. Agenda check (2 minutes): confirm who is in the room against the buying group (economic buyer, champion, technical evaluator, end users) and what each wants to see.`);
      for (const f of feats.length ? feats : [`the workflow behind ${firstMetric(c.P.metrics)}`, `day to day use for ${c.P.roles[3]?.titles || 'end users'}`, 'reporting for the economic buyer']) out.push(`${i++}. Show ${f} (6 minutes): tell it as one of their own workflows, before and after, and end on the number it moves.`);
      const cert = one(fs, 'certs');
      out.push(`${i++}. Trust (3 minutes): ${cert ? `how ${c.sol} supports ${cert.short} ${R(cert)}.` : 'security, data handling and integration in one screen.'}`);
      out.push(`${i++}. Proof offer (3 minutes): ${c.P.pilot}.`, `${i++}. Close (2 minutes): agree the next step and date${rd[1] ? `, tied to ${rd[1].theme} ${R(rd[1].f)}` : ''}.`);
      break;
    }
    case 'champion_enablement_kit': {
      const who = u(args.target_stakeholder, 60) || 'the economic buyer';
      out.push(...head(`Internal pitch kit for your champion at ${L} (for ${who})`, r, fs, c, label));
      const lines: string[] = rd.slice(0, 3).map(x => `- Why now: ${x.what} ${R(x.f)}. Line for your champion: "${cap(trimDot(x.so))}, and ${c.sol} addresses that."`);
      const fye = one(fs, 'fye');
      if (fye) lines.push(`- Timing: the fiscal year ends ${fye.extra}; ask for a decision before the budget is set ${R(fye)}.`);
      lines.push(`- What ${who} will ask: payback, risk and who else uses it. Answer with ${c.P.roles[0].win}.`);
      out.push(...lines);
      if (rd[0]) out.push('', `## Short note your champion can send to ${who}`, '', `"Given ${low(trimDot(rd[0].what))}, I want to propose ${c.sol}. ${cap(trimDot(rd[0].so))}. ${fye ? `To land it in next year's budget we need a decision before ${fye.extra}.` : 'It starts with a small proof, so the risk is low.'} Can we take 20 minutes this week?" ${R(rd[0].f, fye)}`);
      break;
    }
    default: out.push(`# ${q(tool)}`, '', bottomLine(rd, c));
  }
}
