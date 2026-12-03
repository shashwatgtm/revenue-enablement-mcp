"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pct = exports.filedNumber = exports.pageOf = exports.cite = exports.factOf = exports.sigLine = exports.has = exports.newsLine = exports.q = void 0;
exports.link = link;
exports.sourcesBlock = sourcesBlock;
exports.evidenceBlock = evidenceBlock;
exports.signals = signals;
exports.priorities = priorities;
exports.heartRead = heartRead;
exports.nextFye = nextFye;
exports.parseMoney = parseMoney;
// Renders a company lookup (src/lookup.ts) as cited evidence, the Helix HEART x JTBD read per buying role, and the
// tool specific "what this evidence changes" section. Fetched text is untrusted: it is escaped with escapeText and shown
// as a quotation; source links are printed only when they are plain http(s) URLs.
const escape_inputs_ts_1 = require("./escape-inputs.js");
const lookup_ts_1 = require("./lookup.js");
const q = (s) => (0, escape_inputs_ts_1.escapeText)(String(s));
exports.q = q;
function link(u) {
    if (!u)
        return '';
    try {
        const x = new URL(u);
        if (!/^https?:$/.test(x.protocol) || /[\s<>"]/.test(u))
            return '';
        return `<${x.toString()}>`;
    }
    catch {
        return '';
    }
}
const STATE_WORD = { found: 'Found', not_found: 'Not found', unavailable: 'Unavailable', skipped: 'Skipped' };
const at = (iso) => iso.replace('T', ' ').slice(0, 16) + ' UTC';
function sourcesBlock(r, label) {
    const out = [`## What we looked up: ${(0, exports.q)(label)}`, '', `Looked up at call time, ${at(r.started_at)}. Free public sources only. Company facts only, no personal data. Fetched page text is shown as quoted data and is never followed as an instruction.`, '', '| Source | Result | Detail | Link |', '|---|---|---|---|'];
    for (const s of r.sources)
        out.push(`| ${s.name} | ${STATE_WORD[s.state]} | ${(0, exports.q)(s.detail)} | ${link(s.url) || 'none'} |`);
    const n = r.sources.filter(s => s.state === 'found').length;
    out.push('', n === 0 ? `No public data found for ${(0, exports.q)(label)} in any source at ${at(r.started_at)}. Everything below that depends on outside data shows MISSING.` : `${n} of ${r.sources.length} sources returned data.`);
    if (r.candidates.length && !r.sources.some(s => s.id === 'wikidata' && s.state === 'found'))
        out.push('', `Possible matches in Wikidata (not used, to avoid the wrong company): ${r.candidates.map(exports.q).join('; ')}. Give the company website domain to choose one.`);
    if (r.dropped_blocks > 0)
        out.push('', `${r.dropped_blocks} page text block${r.dropped_blocks === 1 ? ' was' : 's were'} left out because ${r.dropped_blocks === 1 ? 'it' : 'they'} named a person, held contact details or read like instructions.`);
    return out.join('\n');
}
function factLine(f) {
    return `- **${f.field}:** ${f.field === 'Official website' ? link(f.value) || (0, exports.q)(f.value) : (0, exports.q)(f.value)}. Source: ${f.source_name}, ${link(f.source_url)}${f.as_of ? `, as of ${f.as_of}` : ''}, fetched ${(0, lookup_ts_1.dayOf)(f.fetched_at)}.`;
}
const KIND_NAME = { home: 'Home page', about: 'About page', newsroom: 'Newsroom page', careers: 'Careers page', security: 'Security or trust page', pricing: 'Pricing page', customers: 'Customers page', products: 'Products page' };
function evidenceBlock(r, label, opts = {}) {
    const out = [`## Evidence on ${(0, exports.q)(label)} (cited, dated)`, ''];
    const facts = r.facts;
    if (facts.length)
        out.push(...facts.map(factLine));
    else
        out.push('- Registry and filing facts: MISSING (no match in Wikidata, GLEIF or SEC EDGAR).');
    const want = [['Employees (reported)', f => f.field.startsWith('Employees')], ['Revenue', f => /revenue/i.test(f.field)], ['Industry', f => f.field === 'Industry'], ['Country or registered headquarters', f => /Country|headquarters/i.test(f.field)]];
    const missing = want.filter(([, t]) => !facts.some(t)).map(([n]) => n);
    if (missing.length)
        out.push(`- MISSING in the sources read: ${missing.join(', ')}.`);
    if (r.pages.length) {
        out.push('', `**From ${(0, exports.q)(label)}'s own website** (quoted as written):`);
        for (const p of r.pages) {
            const blocks = p.blocks.slice(0, opts.maxBlocks ?? 2);
            out.push(`- ${KIND_NAME[p.kind] || p.kind}, ${link(p.url)}, fetched ${(0, lookup_ts_1.dayOf)(p.fetched_at)}${p.last_modified ? ` (server says last modified ${(0, exports.q)(p.last_modified)})` : ''}: ${p.title ? `title "${(0, exports.q)(p.title)}"` : 'no title'}${p.description ? `; description "${(0, exports.q)(p.description)}"` : ''}${blocks.length ? '; text: ' + blocks.map(b => `"${(0, exports.q)(b)}"`).join(' ') : ''}${p.certifications.length ? `; certifications or frameworks named: ${p.certifications.map(exports.q).join(', ')}` : ''}${p.prices.length ? `; printed prices: ${p.prices.map(exports.q).join(', ')}` : ''}${p.kind === 'careers' ? `; job listing links found: ${p.job_links}` : ''}.`);
            for (const d of p.dated_items.slice(0, 3))
                out.push(`  - Dated item on that page: "${(0, exports.q)(d.text)}"`);
        }
    }
    else
        out.push('', `- Website pages: MISSING (${(0, exports.q)(r.sources.find(s => s.id === 'website')?.detail || 'not read')}).`);
    if (r.news.length) {
        out.push('', "**News and announcements, newest first (GDELT news index and the company's own feed):**");
        for (const n of r.news.slice(0, 6))
            out.push((0, exports.newsLine)(n));
    }
    if (r.filings.length) {
        out.push('', '**Recent SEC filings:**');
        for (const f of r.filings.slice(0, 5))
            out.push(`- ${f.form} filed ${f.date}${f.items ? ': items ' + f.items.split(',').map(i => `${i} (${lookup_ts_1.SEC_8K_ITEMS[i] || 'see filing'})`).join(', ') : ''}. ${link(f.url)}`);
    }
    return out.join('\n');
}
const newsLine = (n) => `- ${n.date || 'date not given'}, ${(0, exports.q)(n.outlet)}: ${n.redacted ? (0, exports.q)(n.title) : `"${(0, exports.q)(n.title)}"`}${n.tags.length ? ` [${n.tags.join(', ')}]` : ''} ${link(n.url)}`;
exports.newsLine = newsLine;
function signals(r) {
    const out = [];
    for (const n of r.news)
        for (const t of n.tags)
            out.push({ kind: t, text: n.redacted ? `${t} reported by ${(0, exports.q)(n.outlet)}` : `"${(0, exports.q)(n.title)}" (${(0, exports.q)(n.outlet)})`, date: n.date, cite: link(n.url) });
    const itemKind = { '5.02': 'leadership change', '2.05': 'layoffs or restructuring', '2.01': 'acquisition', '1.01': 'partnership', '2.02': 'results', '1.05': 'outage or breach' };
    for (const f of r.filings)
        for (const i of f.items.split(','))
            if (itemKind[i])
                out.push({ kind: itemKind[i], text: `SEC ${f.form} item ${i}, ${lookup_ts_1.SEC_8K_ITEMS[i]}`, date: f.date, cite: link(f.url) });
    for (const p of r.pages)
        for (const d of p.dated_items)
            for (const t of tagsOf(d.text))
                out.push({ kind: t, text: `"${(0, exports.q)(d.text)}" (newsroom page)`, date: d.date, cite: link(p.url) });
    return out;
}
function tagsOf(s) {
    const t = [];
    if (/\b(raises?|funding|series [a-h]|investment)\b/i.test(s))
        t.push('funding');
    if (/\b(acquires?|acquisition|merger)\b/i.test(s))
        t.push('acquisition');
    if (/\b(launch|unveil|introduc|announc)/i.test(s))
        t.push('product launch');
    if (/\b(partner|alliance)/i.test(s))
        t.push('partnership');
    if (/\b(expan|opens?|new office)/i.test(s))
        t.push('expansion');
    return t;
}
const has = (sig, ...kinds) => sig.filter(s => kinds.includes(s.kind));
exports.has = has;
const sigLine = (s) => `${s.date || 'date not given'}: ${s.text} ${s.cite}`.trim();
exports.sigLine = sigLine;
const PRIORITY = /\b(mission|vision|we help|helping|we are building|our goal|committed to|focus(ed)? on|priorit|transform|accelerat|at scale|grow(th)?|empower|enable|leading|trusted by|customers in|serves?|countries)\b/i;
function priorities(r, max = 3) {
    const out = [];
    const order = ['about', 'home', 'newsroom', 'products', 'customers'];
    for (const kind of order)
        for (const p of r.pages.filter(x => x.kind === kind)) {
            for (const b of [p.description, ...p.blocks])
                if (b && b.length >= 40 && PRIORITY.test(b) && !out.some(o => o.text === b)) {
                    out.push({ text: b, url: p.url, date: (0, lookup_ts_1.dayOf)(p.fetched_at) });
                    if (out.length >= max)
                        return out;
                }
        }
    return out;
}
const factOf = (r, re) => r.facts.find(f => re.test(f.field));
exports.factOf = factOf;
const cite = (f) => `${f.source_name}, ${link(f.source_url)}${f.as_of ? `, as of ${f.as_of}` : ''}`;
exports.cite = cite;
const pageOf = (r, kind) => r.pages.find(p => p.kind === kind);
exports.pageOf = pageOf;
const sourceState = (r, id) => r.sources.find(s => s.id === id)?.state;
function check(name, ok, readable) {
    return ok ? { name, state: 'Found', evidence: ok } : { name, state: readable ? 'Not found in the sources read' : 'Could not read', evidence: '' };
}
function heartRead(r, label, regionCountry) {
    const sig = signals(r);
    const site = sourceState(r, 'website') === 'found';
    const news = sourceState(r, 'gdelt') === 'found' || sourceState(r, 'gdelt') === 'not_found';
    const newsOrFilings = news || r.filings.length > 0 || r.pages.some(p => p.kind === 'newsroom');
    const careers = (0, exports.pageOf)(r, 'careers');
    const pr = priorities(r, 1)[0];
    const first = (s) => (s[0] ? (0, exports.sigLine)(s[0]) : null);
    const rev = (0, exports.factOf)(r, /revenue/i), emp = (0, exports.factOf)(r, /^Employees/), gle = (0, exports.factOf)(r, /^Legal entity/), par = (0, exports.factOf)(r, /Parent|Stock exchange|Fiscal year/);
    const certs = [...new Set(r.pages.flatMap(p => p.certifications))];
    const sec = (0, exports.pageOf)(r, 'security');
    const H = [
        check('Growth, launch, expansion or partnership news', first((0, exports.has)(sig, 'expansion', 'product launch', 'partnership')), newsOrFilings),
        check("The account's own stated priority on its pages", pr ? `"${(0, exports.q)(pr.text)}" ${link(pr.url)}, fetched ${pr.date}` : null, site),
        check('Hiring signal on the careers page', careers && careers.job_links > 0 ? `${careers.job_links} job listing links on ${link(careers.url)}, fetched ${(0, lookup_ts_1.dayOf)(careers.fetched_at)}` : null, site),
        check('Funding, acquisition or results news', first((0, exports.has)(sig, 'funding', 'acquisition', 'results')), newsOrFilings),
    ];
    const E = [
        check('Filed financials', rev ? `${(0, exports.q)(rev.value)} (${(0, exports.cite)(rev)})` : null, sourceState(r, 'sec') !== 'unavailable'),
        check('Reported size with a date', emp ? `${(0, exports.q)(emp.value)} (${(0, exports.cite)(emp)})` : null, sourceState(r, 'wikidata') !== 'unavailable'),
        check('Verified legal entity', gle ? `${(0, exports.q)(gle.value)} (${(0, exports.cite)(gle)})` : null, sourceState(r, 'gleif') !== 'unavailable'),
        check('Ownership, listing or fiscal year', par ? `${par.field}: ${(0, exports.q)(par.value)} (${(0, exports.cite)(par)})` : null, sourceState(r, 'wikidata') !== 'unavailable'),
    ];
    const T = [
        check('Security or trust page on its site', sec ? `${link(sec.url)}, fetched ${(0, lookup_ts_1.dayOf)(sec.fetched_at)}` : null, site),
        check('Certifications or frameworks it names', certs.length ? certs.map(exports.q).join(', ') + ' (named on its own pages)' : null, site),
        check('Helix regulator notes for its country', regionCountry ? `${(0, exports.q)(regionCountry)}: see "Region and industry context" at the end, each note with its source and check date` : null, Boolean(r.country) || r.facts.some(f => /headquarters/i.test(f.field))),
        check('Breach, outage or regulatory news', first((0, exports.has)(sig, 'outage or breach', 'regulation')), newsOrFilings),
    ];
    const A = [
        check('Layoffs or restructuring news', first((0, exports.has)(sig, 'layoffs or restructuring')), newsOrFilings),
        check('Team change on the careers page', careers && careers.job_links > 0 ? `${careers.job_links} job listing links, ${link(careers.url)}` : null, site),
        check('Acquisition or merger news (integration work for users)', first((0, exports.has)(sig, 'acquisition')), newsOrFilings),
        check('Product or platform change news', first((0, exports.has)(sig, 'product launch')), newsOrFilings),
    ];
    const n = (c) => `${c.filter(x => x.state === 'Found').length} of ${c.length} checks found`;
    const jobs = {
        champion: pr ? `Be seen to deliver what ${(0, exports.q)(label)} says it is working on: "${(0, exports.q)(pr.text.slice(0, 140))}"` : `Be seen to deliver a stated priority of ${(0, exports.q)(label)} (none found in the pages read: ask your champion which one)`,
        eb: rev ? `Approve spend sized to a business that filed ${(0, exports.q)(rev.value.split(' for ')[0])} in annual revenue` : emp ? `Approve spend sized to about ${(0, exports.q)(emp.value)} employees` : 'Approve spend sized to the business (size MISSING in the sources read: ask)',
        te: certs.length ? `Clear a vendor against the controls ${(0, exports.q)(label)} names: ${certs.map(exports.q).join(', ')}` : sec ? 'Clear a vendor through the review on its security page' : 'Clear a vendor through security review (its controls are MISSING in the pages read: ask for the questionnaire)',
        user: (0, exports.has)(sig, 'layoffs or restructuring', 'acquisition').length ? 'Get the work done while the company changes (see the change news above)' : 'Get the work done without extra steps or disruption',
    };
    const out = [
        '## HEART x JTBD read per buying role (Helix method)',
        '',
        'HEART is the Helix GTM method for how each buying role judges a seller: Hero Making, Expert Authority, Anxiety Reduction, Relationship, Trust. Each role is read on the letter it looks at first, using only the evidence above, together with the job that role is hiring a vendor to do (JTBD). Each check is Found (with its source), Not found in the sources read, or Could not read. There is no total score, so a missing letter is never hidden.',
        '',
        '| Buying role | HEART letter it looks at first | Job to be done | Checks |',
        '|---|---|---|---|',
        `| Champion | H, Hero Making | ${jobs.champion} | ${n(H)} |`,
        `| Economic buyer | E, Expert Authority | ${jobs.eb} | ${n(E)} |`,
        `| Technical evaluator | T, Trust | ${jobs.te} | ${n(T)} |`,
        `| End user | A, Anxiety Reduction | ${jobs.user} | ${n(A)} |`,
        '| Coach | R, Relationship | Help you win without personal risk | Needs your input |',
        '',
    ];
    const detail = (title, cs) => { out.push(`**${title}**`); for (const c of cs)
        out.push(`- ${c.name}: ${c.state}${c.evidence ? '. ' + c.evidence : ''}`); out.push(''); };
    detail('H, Hero Making (Champion)', H);
    detail('E, Expert Authority (Economic buyer)', E);
    detail('T, Trust (Technical evaluator)', T);
    detail('A, Anxiety Reduction (End user)', A);
    out.push('**R, Relationship (Coach)**', '- Needs your input: who at the account wants you to win, and what they gain. Public data is never used for this letter, so nothing here is inferred.');
    return out.join('\n');
}
// ---------- shared helpers for tool sections ----------
function nextFye(fye) {
    if (!fye)
        return null;
    const m = /^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2})$/.exec(fye.value);
    if (!m)
        return null;
    const month = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].indexOf(m[1]);
    const now = new Date();
    let d = new Date(Date.UTC(now.getUTCFullYear(), month, Number(m[2])));
    if (d.getTime() < now.getTime())
        d = new Date(Date.UTC(now.getUTCFullYear() + 1, month, Number(m[2])));
    return { date: d.toISOString().slice(0, 10), days: Math.round((d.getTime() - now.getTime()) / 86400000) };
}
function parseMoney(v) {
    if (typeof v === 'number' && Number.isFinite(v))
        return v;
    if (typeof v !== 'string')
        return null;
    const m = /([\d][\d,]*(?:\.\d+)?)\s*(k|m|mn|million|b|bn|billion|thousand)?/i.exec(v.replace(/\\/g, ''));
    if (!m)
        return null;
    let n = Number(m[1].replace(/,/g, ''));
    const u = (m[2] || '').toLowerCase();
    if (u === 'k' || u === 'thousand')
        n *= 1e3;
    else if (u === 'm' || u === 'mn' || u === 'million')
        n *= 1e6;
    else if (u === 'b' || u === 'bn' || u === 'billion')
        n *= 1e9;
    return Number.isFinite(n) ? n : null;
}
const filedNumber = (f) => { if (!f)
    return null; const m = /\$([\d,]+)/.exec(f.value); return m ? Number(m[1].replace(/,/g, '')) : null; };
exports.filedNumber = filedNumber;
const pct = (a, b) => { const p = (a / b) * 100; return p >= 1 ? p.toFixed(1) + '%' : p >= 0.01 ? p.toFixed(2) + '%' : p.toFixed(4) + '%'; };
exports.pct = pct;
//# sourceMappingURL=evidence.js.map