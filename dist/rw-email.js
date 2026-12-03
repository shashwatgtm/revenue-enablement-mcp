"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EMAIL_COUNTS = void 0;
exports.painAtoms = painAtoms;
exports.buildEmailSequence = buildEmailSequence;
// Run 22 (writer rev-w3): email_sequence_generator, rewritten. Every email is written from the inputs in whole sentences:
// the pain is cut into clauses and each clause is used once, a figure is split from its list and used once with the source it came
// with said in the sentence (not only in the checklist), a customer quote keeps its speaker, an award is never the opening, the
// persona is never made plural by adding a letter, and an executive is asked who else should join, not whether the topic is theirs.
// What is not given is named once, at the end, with what it would change. Nothing is invented (B82): no figure, customer, date or promise
// that the user did not give. Text only: no network, file or environment access.
const dealtext_ts_1 = require("./dealtext.js");
const answers_ts_1 = require("./answers.js");
const rw_kit_ts_1 = require("./rw-kit.js");
const input_evidence_ts_1 = require("./input-evidence.js");
const rw_common_ts_1 = require("./rw-common.js");
exports.EMAIL_COUNTS = { cold_outreach: 5, warm_follow_up: 3, post_demo: 4, re_engagement: 3, proposal_follow_up: 4, nurture: 4, event_follow_up: 3, referral_request: 3 };
const TITLES = { cold_outreach: 'Cold Outreach', warm_follow_up: 'Warm Follow-Up', post_demo: 'Post-Demo', re_engagement: 'Re-Engagement', proposal_follow_up: 'Proposal follow up', nurture: 'Nurture', event_follow_up: 'Event follow up', referral_request: 'Referral request' };
const VERB = /\b(?:is|are|was|were|has|have|had|does|do|did|can|cannot|can't|will|would|travel\w*|pile\w*|spread\w*|tak(?:e|es)|slow\w*|fail\w*|arriv\w+|los(?:e|es)|runs?|work\w*|forc(?:e|es)|break\w*|leav(?:e|es)|cost\w*|gets?|need\w*|rel(?:y|ies)|reli\w+|guess\w*|digs?|digging|struggl\w+|goes|go|com(?:e|es)|becom\w+|stay\w*|remain\w*|hold\w*|miss\w*|sits?|drop\w*|chase\w*|sends?|lack\w*|wait\w*|fall\w*|generat\w+|giv(?:e|es)|mak(?:e|es)|show\w*|spend\w*|rise|rises|grow\w*|depend\w*|creat\w+|bring\w*|expos\w+|hid(?:e|es)|wast\w+|lag\w*|fragment\w*|trust\w*|use[sd]?|prevent\w*|resolv\w+|reduc\w+|cut|cuts|sav(?:e|es|ed)|increas\w+|deliver\w*|rais\w+|improv\w+|lower\w*|keep|keeps|stop|stops|turn|turns|ship|ships)\b/i;
const clauseLike = (a) => /^(?:when|if|because|as|while|after|before|once|since|every)\b/i.test(a) || VERB.test(a.split(/\s+/).slice(0, 8).join(' '));
/** The separate pains of a typed pain statement: each clause is used once. A long clause is cut at ", and" or "while" where both sides can stand. */
function painAtoms(text) {
    const clean = text.replace(/\s*\((?:page claim|customer words|customer quote|a seller's words|implied by[^)]*|reviewers' words[^)]*)\)/gi, '').replace(/[.]+$/, '').trim();
    const segs = clean.split(/;|\.\s+(?=[A-Z“"'])/).map((s) => s.trim().replace(/^(?:and|while|also|plus)\s+/i, '')).filter(Boolean);
    const out = [];
    const balanced = (s) => (s.match(/\(/g) || []).length === (s.match(/\)/g) || []).length;
    // "<a problem>: <clause>, <clause>, and <clause>": the head is one problem and each clause of the list after the colon is another (a part with no verb joins the next one)
    const hasVerb = (x) => VERB.test(x.split(/\s+/).slice(0, 10).join(' '));
    const colonList = (sg) => {
        const ci = sg.indexOf(': ');
        if (ci < 0)
            return [sg];
        const head = sg.slice(0, ci).trim();
        const tail = sg.slice(ci + 2).trim();
        if (head.split(/\s+/).length < 3 || !hasVerb(head.split(/\s+/).slice(1).join(' ')) || !balanced(head) || !balanced(tail))
            return [sg];
        const clauses = [];
        let cur = '';
        for (const piece of tail.split(/,\s+(?:and\s+)?/).map((x) => x.trim()).filter(Boolean)) {
            cur = cur ? `${cur}, ${piece}` : piece;
            if (hasVerb(cur.split(/\s+/).slice(1).join(' ')) && cur.split(/\s+/).length >= 4) {
                clauses.push(cur);
                cur = '';
            }
        }
        if (cur) {
            if (clauses.length)
                clauses[clauses.length - 1] += `, ${cur}`;
            else
                return [sg];
        }
        return clauses.length >= 2 ? [head, ...clauses] : [sg];
    };
    const split = (s, depth = 0) => {
        if (s.length <= 130 || depth > 2)
            return [s];
        for (const m of s.matchAll(/,\s+(?:and|while|but)\s+|\s+while\s+/gi)) {
            const i = m.index ?? 0;
            const left = s.slice(0, i), right = s.slice(i + m[0].length);
            // run 42Q: a clause that only sets the scene stays with the problem that follows it (one sentence, one problem)
            if (/^,/.test(m[0]) && !rw_kit_ts_1.PROBLEM_WORD.test(left) && rw_kit_ts_1.PROBLEM_WORD.test(right))
                continue;
            if (left.length >= 40 && right.length >= 30 && balanced(left) && balanced(right))
                return [...split(left, depth + 1), ...split(right.replace(/^(?:and|while|but)\s+/i, ''), depth + 1)];
        }
        return [s];
    };
    for (const sg of segs)
        for (const c of colonList(sg))
            for (const x of split(c))
                if ((0, dealtext_ts_1.typedLength)(x.trim()) > 3 && !out.includes(x.trim()))
                    out.push(x.trim());
    return out.slice(0, 6);
}
const STEM_STOP = new Set(['sale', 'serv', 'cust', 'mark', 'team', 'tool', 'data', 'mana', 'syst', 'plat', 'proc', 'work', 'with', 'more', 'from', 'that', 'this', 'have', 'they', 'your', 'their', 'into', 'over', 'only', 'also', 'each', 'such', 'than', 'solu', 'prod', 'busi', 'comp', 'enab', 'help', 'real', 'time', 'fast', 'lowe', 'fewe', 'high', 'effi', 'when', 'what', 'ente', 'need', 'many', 'much', 'across']);
const stems = (t) => new Set((t.toLowerCase().match(/[a-z]{4,}/g) || []).map((w) => w.replace(/s$/, '').slice(0, 4)).filter((w) => !STEM_STOP.has(w)));
const overlap = (a, b) => { const sb = stems(b); return [...stems(a)].filter((w) => sb.has(w)).length; };
// Words that name the same job from the problem side and from the product side ("cart abandonment" and "checkout", "payouts" and "disbursing"): a problem and a product part, result or headline that
// share no word but sit in one group speak to each other. Text about kinds of work only: no company, figure or claim.
const RELATED = [
    ['cart', 'checkout', 'basket', 'abandon'], ['payout', 'disburs', 'payable', 'remittance'], ['reconcil', 'settle', 'ledger'], ['refund', 'dispute', 'chargeback'],
    ['fraud', 'phish', 'scam', 'spoof', 'spam'], ['scan', 'vulnerab', 'assess', 'penetrat', 'pentest', 'binar'], ['search', 'knowledge', 'retriev', 'discover'],
    // run 42Q: finding a time to meet is answered by booking and scheduling; notes and follow-ups by summaries and recaps; bids by estimating and quoting
    ['schedul', 'booking', 'calendar', 'meet', 'appointment', 'back-and-forth'], ['notes', 'notetak', 'transcri', 'summar', 'recap', 'follow-up', 'action item'], ['bid', 'tender', 'quot', 'estimat', 'takeoff'],
    ['invoice', 'billing', 'receivable'], ['shipment', 'freight', 'tracking', 'carrier'], ['recruit', 'candidate', 'applicant', 'hiring'], ['forecast', 'demand', 'inventory'],
];
const hasStem = (text, stem) => new RegExp(`\\b${stem}`, 'i').test(text);
const related = (a, b) => RELATED.some((g) => g.some((w) => hasStem(a, w)) && g.some((w) => hasStem(b, w)));
/** A list of figures ("a 3.7%, 49% more work, 15 days faster") is cut into atoms, each used once; atoms with the same figures count as one. */
function atomsOf(items, rank, fitText) {
    const out = [];
    const sig = (t) => (t.match(/\d[\d,.]*/g) || []).map((n) => n.replace(/[,.]+$/, '')).sort().join('|');
    const seen = new Set();
    for (const it of items) {
        let pieces = [it.text];
        if (it.kind === 'result' || it.kind === 'scale') {
            const stripped = it.text.replace(/^(?:the )?(?:vendor |company |product )?(?:page|pages|site|website)\s+(?:cites|claims|says|shows|reports|states)\s+/i, '').replace(/^(?:examples? (?:the )?pages? give (?:are|is)\s+)/i, '');
            const commaParts = (0, dealtext_ts_1.splitTopLevel)(stripped).map((x) => x.replace(/^(?:and|plus)\s+/i, '').trim());
            // a list of figures is cut; a sentence that carries several figures ("X achieved 95%, cut time by 99% and saw ...") stays whole
            // a later part that opens with a capital ("..., ATP prevented over 30 million attacks") is the rest of one sentence, not another figure
            // a list of figures has a figure at the start of every part after the first ("3.7%, 49% more work, 15 days faster"); any other later part is the rest of the sentence
            const figureList = commaParts.slice(1).every((x) => /^(?:an? |the )?(?:up to |an average of |about |over |more than |nearly |almost )?[$£€]?\d/i.test(x));
            const dependent = !figureList || commaParts.slice(1).some((x) => /^[A-Z][A-Za-z0-9]*\s/.test(x) || (/^[a-z]/.test(x) && !/^\d/.test(x) && !/^(?:an?|the)\s/.test(x) && /^(?:saw|decreased|reduced|increased|cut|raised|improved|lowered|achieved|grew|saved|automated|added|boosted|and|which|so|with)\b/.test(x)));
            const parts = dependent ? [stripped] : commaParts.flatMap((x) => { const m2 = commaParts.length >= 2 ? x.match(/^(.*\d.*?)\s+and\s+((?:\d|[a-z]+ing\b).*\d.*)$/) : null; return m2 && m2[1].split(/\s+/).length >= 3 && m2[2].split(/\s+/).length >= 3 ? [m2[1], m2[2]] : [x]; });
            // each figure says whose it is: "Zillow: 80% adoption, 3,400+ agents created" is cut into "Zillow: 80% adoption" and "Zillow: 3,400+ agents created"
            const lead = (stripped.match(/^([A-Z][A-Za-z0-9.&' -]{1,40}?):\s/) || [])[1];
            if (parts.length >= 2 && parts.every((x) => /\d/.test(x)))
                pieces = parts.map((x, i) => (i > 0 && lead && !x.startsWith(lead) ? `${lead}: ${x}` : x));
            else
                pieces = [stripped];
        }
        for (const p of pieces) {
            const s = sig(p);
            const key = s || p.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
            if (seen.has(key))
                continue;
            seen.add(key);
            let kind = it.kind;
            if (kind === 'recognition' && /["“'‘][^"”'’]{20,}["”'’]/.test(p))
                kind = 'quote';
            else if (kind !== 'quote' && kind !== 'recognition' && /\b(?:partner of the year|award|winner|ranked|recogni[sz]ed|certified|named a|visionary|magic quadrant|forrester|gartner|idc\b|g2\b)/i.test(p) && !/\d\s?%/.test(p))
                kind = 'recognition';
            out.push({ text: p.replace(/[.]+$/, '').trim(), kind, label: it.label, src: (0, rw_common_ts_1.sourceOf)(it.label), item: it, score: overlap(p, rank), fit: overlap(p, fitText) + (related(p, fitText) ? 1 : 0) });
        }
    }
    return out;
}
const QUOTE_BODY = /^["“'‘](.+?)["”'’]\.?$/s;
function quoteParts(text) {
    let m = text.match(/^(?:customer\s+)?(?:quote|words)\s+(?:from|by)\s+([^:]+?):\s*(.+)$/i);
    let who = '', rest = '';
    if (m) {
        who = m[1];
        rest = m[2];
    }
    else if ((m = text.match(/^(?:a |one )?customer(?: named)?\s+(.+?)\s+(?:says?|said)\s*:?\s*(.+)$/i))) {
        who = m[1];
        rest = m[2];
    }
    else if ((m = text.match(/^([^:"“]{3,80}):\s*(["“'‘].+)$/))) {
        who = m[1];
        rest = m[2];
    }
    else
        rest = text;
    const [w, about] = who.split(/,\s+on\s+/);
    const body = rest.trim();
    const qm = body.match(QUOTE_BODY);
    return { who: (w || '').trim(), about: (about || '').trim(), quote: (qm ? qm[1] : body).trim(), direct: !!qm };
}
function buildEmailSequence(args, D, footer, sectorBlock) {
    const sequenceType = args.sequence_type || 'cold_outreach';
    const personaRaw = (args.target_persona || '').trim();
    const persona = (0, rw_common_ts_1.isNotGiven)(personaRaw) ? '' : personaRaw;
    const industry = (args.target_industry || '').trim();
    const solution = (args.your_solution || '').trim();
    const valueText = (args.key_value_prop || '').trim();
    const painText = (args.specific_pain_point || '').trim();
    const proofText = (args.social_proof || '').trim();
    const ctaIn = (args.call_to_action || '').trim();
    const tone = args.tone || 'professional';
    const senderIn = (args.sender_context || '').trim();
    const ctx = (0, rw_common_ts_1.readSector)(undefined, { seller: [solution], context: [valueText, painText], role: [persona], buyer: [industry] });
    const P = (0, rw_common_ts_1.productOf)(solution, D);
    const v = (0, rw_common_ts_1.fitSector)(ctx.v, ctx.fixedLink, ctx.model, solution);
    const investment = ctx.model === 'investment';
    const sellerSw = !!v && v.id === 'saas' && !/software|saas|technology|internet|app\b/i.test(industry);
    const vv = v && !sellerSw ? v : null;
    const fam = persona ? (0, dealtext_ts_1.familyOf)(persona, investment) : 'other';
    const lvl = persona ? (0, dealtext_ts_1.levelOf)(persona) : 'staff';
    const rk = (0, answers_ts_1.roleFor)(persona || 'stakeholder', investment);
    const technical = ['engineering', 'it', 'security', 'data'].includes(fam);
    const senior = lvl === 'exec' || lvl === 'head';
    const indLow = industry ? D.lower(industry) : '';
    // the industry is not said twice when the persona already holds it ("founders at startups" in "startups")
    const indInPersona = !!indLow && persona.toLowerCase().includes(indLow);
    const inIndSubj = indLow && !indInPersona && indLow.length <= 24 ? (/(?:ers|ors|ists|ants)$/i.test(indLow) ? ` at ${indLow}` : ` in ${indLow}`) : '';
    const inInd = indLow && !indInPersona ? (/(?:ers|ors|ists|ants)$/i.test(indLow) ? ` at ${indLow}` : ` in ${indLow}`) : '';
    const anOf = (w) => `${/^(?:[aeiou]|8\b|8\d|11|18)/i.test(w.trim()) ? 'an' : 'a'} ${w.trim()}`;
    // Fix 6 Nov 2026: a product given only as a possessive or an article ("our", "my", "the") is not a name: the subject read
    // "Thank you for the demo of our". It falls back to "the product", as an empty product does.
    const name = P.name || (/^(?:our|my|your|their|its|his|her|this|that|these|those|the|a|an)$/i.test((solution || '').trim()) ? 'the product' : solution) || P.ref;
    // ---- the pain, in clauses used once each ----
    const atomsP = painAtoms(painText);
    let pi = 0;
    const nextPain = () => atomsP[pi++] || '';
    // a clause with no verb of its own ("no single view of ...", "too many tools", "slow setup") is introduced, never used as an opening line
    // (a clause that opens with such a word but has a verb of its own, "outdated tools leave apps exposed", is a sentence)
    const fragment = (a) => (/^(?:\d|[a-z]+ing\b)/i.test(a) && !/^(?:when|if|while|as)\b/i.test(a)) || (/^(?:no|not|lack|lacking|too|poor|slow|manual|high|low|limited|missing|weak|siloed|disconnected|fragmented|rising|growing|long|late|costly|expensive|inefficient|outdated|legacy|dependence|reliance)\b/i.test(a) && !VERB.test(a.split(/\s+/).slice(1, 9).join(' ')));
    const painStatement = (a) => (fragment(a) ? (0, rw_common_ts_1.endSentence)(`The problem in short${inInd ? ` for people${inInd}` : ''}: ${a}`) : (0, rw_common_ts_1.endSentence)((0, rw_common_ts_1.sentenceCase)(a)));
    const painRef = (a) => { const t = (0, dealtext_ts_1.clip)(a, 110); const balance = (t.match(/\(/g) || []).length - (t.match(/\)/g) || []).length; return `“${t}${')'.repeat(Math.max(0, balance))}”`; };
    // ---- the product ----
    const parts = (0, rw_common_ts_1.partsIn)(P);
    const painAndValue = `${painText} ${valueText}`;
    // the part that answers the problem the first email opens with counts double; a part that answers only a later clause is not pitched in email 1
    const atom0First = atomsP[0] || '';
    const scoredParts = parts.map((x, i) => ({ x, i, n: 2 * overlap(x, atom0First) + overlap(x, painAndValue) })).filter((o) => o.n > 0).sort((a, b) => b.n - a.n || a.i - b.i);
    const nearAll = scoredParts.map((o) => o.x);
    const topPart = scoredParts.length ? scoredParts[0].n : 0;
    const nearStrong = scoredParts.filter((o) => o.n * 2 >= topPart).map((o) => o.x);
    // a part that is a cut piece of a longer item ("one setup for local" from "one setup for local, regional and global payment methods") is never a topic
    const cleanPart = (x) => x.length <= 28 && !/^(?:one|two|three|single|all|any|every)\b/i.test(x) && !/\b(?:for|to|of|with|and|or|the|a|an|on|in|local|regional|global|national|domestic|international|digital|cloud|secure|unified|single)$/i.test(x);
    const nearClean = nearStrong.filter((x) => cleanPart(x) && !/\band\b/i.test(x));
    const nearParts = nearClean.length ? nearClean : nearStrong.filter((x) => cleanPart(x) || x.length <= 40);
    const kindShort = P.kind ? (0, dealtext_ts_1.clip)(P.kind.replace(/^(?:a|an|the)\s+/i, '').split(/\s+(?:for|that|which|with|of|covering|including|made)\s+/i)[0], 40) : '';
    const kindTopicCut = kindShort.replace(/\s+(?:platform|service|services|software|tool|tools|solution|solutions|system|product|products|suite|application|app)$/i, '').trim();
    // Fix 6 Nov 2026: a generic or possessive product name ("our product", "my platform", "the product", "this tool") is never a topic:
    // cutting its last word left "our" or "product", and the subject read "A question on our". The words after the possessive are kept
    // only when they name something ("our scheduling software" gives "scheduling"); otherwise the topic falls back to the next source.
    const GENERIC_WORD = /^(?:platforms?|services?|software|tools?|solutions?|systems?|products?|suites?|applications?|apps?|offerings?|offer|thing|stuff)?$/i;
    const OWNER_START = /^(?:our|my|your|their|its|his|her|this|that|these|those|the|a|an)\b\s*/i;
    const kindTopicOwn = OWNER_START.test(kindTopicCut) ? kindTopicCut.replace(OWNER_START, '').replace(/\s*\b(?:platforms?|services?|software|tools?|solutions?|systems?|products?|suites?|applications?|apps?|offerings?)$/i, '').trim() : kindTopicCut;
    const kindTopicRaw = GENERIC_WORD.test(kindTopicOwn) || OWNER_START.test(kindTopicOwn) ? '' : kindTopicOwn;
    // the kind is a topic only when it is a short noun phrase of plain words ("CI/CD", "IoT connectivity"), not a run of adjectives ("single API led intelligent")
    const kindTopic = kindTopicRaw.split(/\s+/).length <= 3 && !/\b(?:single|intelligent|led|first|leading|unified|modern|next|new|smart|powerful|complete|connected|global|integrated|end|based|native)\b/i.test(kindTopicRaw) ? kindTopicRaw : '';
    const measuresRanked = vv ? vv.metrics.map((m, i) => ({ m, i, n: overlap(m, `${painText} ${valueText}`) })).sort((a, b) => b.n - a.n || a.i - b.i).map((o) => o.m) : [];
    // a word of the sector's own vocabulary that the user used in the pain (first) or in the value (second) names the topic best
    const stemWords = (t) => new Set((t.toLowerCase().match(/[a-z]{3,}/g) || []).map((w) => (w.length > 3 ? w.replace(/s$/, '') : w).slice(0, 5)));
    const vocabHit = (text) => {
        if (!vv)
            return '';
        const have = stemWords(text);
        let best = '';
        let bestN = 0;
        for (const c of [...vv.vocabulary, ...vv.metrics]) {
            const all = (c.toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => !/^(?:per|the|and|for|off)$/.test(w));
            const ws = all.map((w) => (w.length > 3 ? w.replace(/s$/, '') : w).slice(0, 5));
            if (!ws.length)
                continue;
            const hit = ws.filter((w) => have.has(w)).length;
            if (hit === 0 || hit / ws.length < 0.75 || (ws.length >= 2 && hit < 2))
                continue;
            const score = hit * 10 - c.length / 100;
            if (score > bestN) {
                bestN = score;
                best = c;
            }
        }
        if (!best)
            return '';
        // the user's own plural ("payouts") is kept when the sector word is the singular ("payout")
        const last = (best.toLowerCase().match(/[a-z]+$/) || [''])[0];
        const pl = last && text.toLowerCase().match(new RegExp(`\\b${last}(?:s|es)\\b`));
        const out = pl ? best.replace(new RegExp(`${last}$`, 'i'), pl[0]) : best;
        // run 42C: a one word sector term that is only the front of the user's noun phrase ("carrier" in "carrier onboarding") is said with its noun
        if (!/\s/.test(out)) {
            const nx = text.match(new RegExp(`\\b${out}\\s+([a-z]{5,})\\b`, 'i'));
            if (nx && !/(?:ed|ly|[^s]s)$/i.test(nx[1]) && !/^(?:that|which|their|these|those|about|because|before|after|where|while|across|every|other|often|still|never|always|rather|should|would|could|there|since)$/i.test(nx[1]))
                return `${out} ${nx[1].toLowerCase()}`;
        }
        return out;
    };
    // the words before the first verb of the first pain clause ("selling across MENA", "phishing and scam messages"); a leading "high" or "rising" is dropped
    const atom0 = atomsP[0] || '';
    const painSubject = () => {
        const a = atom0.replace(/^(?:when|if|because|as|while|no|most|many|the|our|their)\s+/i, '').replace(/^(?:high|rising|growing|poor|low|long|late|outdated|legacy|excessive)\s+/i, '');
        const m = a.match(VERB);
        const cuts = [m && m.index ? m.index : a.length, a.search(/\s+for\s+/), a.search(/\s+across\s+/), a.search(/\s*\(/)].filter((i) => i > 0);
        const head = a.slice(0, Math.min(...cuts)).trim().split(/\s+/).slice(0, 8).join(' ').replace(/[,;:]+$/, '');
        const generic = /^(?:processes|things|people|teams|companies|costs|businesses|organi[sz]ations|enterprises|customers|users|it|they|this|that|work|data|tools|systems)$/i.test(head);
        return head.length >= 5 && (head.split(/\s+/).length >= 2 || head.length >= 7) && !generic && !/\b(?:receptionists?|dispatchers?|drivers?|agents?|nurses?|operators?|staff|employees?|managers?|analysts?|engineers?)$/i.test(head) && !/\d/.test(head) && !/\b(?:and|or|of|the|a|an|to|for|with)$/i.test(head) ? head : '';
    };
    const topic = vocabHit(atom0) || painSubject() || vocabHit(painText) || vocabHit(valueText) || nearParts.find((x) => cleanPart(x)) || kindTopic || measuresRanked[0] || 'this problem';
    const kindSentence = (0, rw_common_ts_1.isKind)(P, D) ? (0, rw_common_ts_1.endSentence)((0, rw_common_ts_1.isKind)(P, D)) : '';
    // a product known only by its name and kind is also told by what it does, in the user's words ("It unifies digital interactions across SMS and voice.")
    const does = (0, rw_common_ts_1.doesLine)(P);
    const whatIs = kindSentence && does && !kindSentence.toLowerCase().includes(does.toLowerCase().replace(/^it \w+ /, '').replace(/[.]+$/, '')) ? `${kindSentence} ${does}` : kindSentence;
    // a part written as an action ("make payouts") is not something a product "covers": it lets you do it
    const VERB_PART = /^(?:accept|make|send|run|manage|track|create|pay|collect|automate|build|get|use|see|plan|issue|open|give|offer|file|book|buy|sell|ship|detect|block|score|route|verify|reconcile|split|monitor|protect|find|set|schedule|invite|generate|share|connect)\b/i;
    const partsPhrase = (ps) => (ps.length > 3 ? `${ps.slice(0, 3).join(', ')} and more` : (0, dealtext_ts_1.joinList)(ps));
    const partsVerb = (ps) => {
        const acts = ps.filter((x) => VERB_PART.test(x));
        const things = ps.filter((x) => !VERB_PART.test(x));
        return [things.length ? `covers ${partsPhrase(things)}` : '', acts.length ? `lets you ${partsPhrase(acts)}` : ''].filter(Boolean).join(' and ');
    };
    const coversOf = (ps, lead) => (0, rw_common_ts_1.endSentence)(`${lead} ${partsVerb(ps)}`);
    const covers = nearParts.length ? coversOf(nearParts, whatIs ? 'It' : name) : '';
    // the part that answers a given clause of the problem: the clause's own whole words first (payouts, reconciliation), the earliest of them winning a tie, then the related words; '' when none matches
    const PART_STOP = new Set(['with', 'from', 'that', 'this', 'into', 'have', 'over', 'their', 'your', 'manual', 'hard', 'high', 'many', 'more', 'most', 'very', 'make', 'accept', 'every', 'each', 'when', 'what', 'while']);
    const wholeWords = (t) => (t.toLowerCase().match(/[a-z]{4,}/g) || []).map((w) => w.replace(/s$/, '')).filter((w) => !PART_STOP.has(w));
    const partFor = (a) => {
        const aw = wholeWords(a);
        let best = '';
        let bestN = 0;
        let bestAt = 99;
        for (const pt of parts.filter(cleanPart)) {
            const pw = new Set(wholeWords(pt));
            const hits = aw.map((w, i) => ({ w, i })).filter((o) => pw.has(o.w));
            const n = hits.length * 2 + (related(a, pt) ? 1 : 0);
            const at = hits.length ? hits[0].i : 99;
            if (n > bestN || (n === bestN && n > 0 && at < bestAt)) {
                best = pt;
                bestN = n;
                bestAt = at;
            }
        }
        return best;
    };
    const partLine = (part) => {
        if (!part)
            return '';
        const k = (part.length + name.length) % 3;
        if (VERB_PART.test(part))
            return (0, rw_common_ts_1.endSentence)(k === 0 ? `Within ${name}, the part that speaks to this lets you ${part}` : k === 1 ? `${name} lets you ${part}, which is the part to look at for this` : `For this problem, ask how ${name} lets you ${part}`);
        return (0, rw_common_ts_1.endSentence)(k === 0 ? `Within ${name}, the part that speaks to this is ${part}` : k === 1 ? `${(0, dealtext_ts_1.upperFirst)(part)} is the part of ${name} to look at for this` : `For this problem, the part of ${name} to ask about is ${part}`);
    };
    // ---- the value: the aim, and the figures that came with it ----
    const valueItems = (0, rw_common_ts_1.listItems)(valueText).map((x) => (0, dealtext_ts_1.parseProof)(x)[0] || { text: x, label: '', kind: 'story' });
    const mainItem = valueItems.find((x) => !x.held && !x.label) || valueItems.find(x => !x.held);
    let aim = (mainItem?.text || '').replace(/[.]+$/, '').trim();
    // "<an aim in words>: 40% faster ..., 30% lower ...": the figures after the colon are proof (used once, with the same source), the aim stays short
    const extraClaims = [];
    const aimColon = aim.indexOf(': ');
    if (mainItem && aimColon >= 30 && !/\d/.test(aim.slice(0, aimColon)) && /\d/.test(aim.slice(aimColon + 2))) {
        extraClaims.push({ ...mainItem, text: aim.slice(aimColon + 2).trim(), kind: 'result' });
        aim = aim.slice(0, aimColon).trim();
    }
    if (aim.length > 150) {
        const cutAt = aim.search(/,\s+(?:with|from|so|and|while|without)\s+/);
        if (cutAt >= 40) {
            // what is cut off is kept when it holds a figure: it becomes proof with the same source
            const tail = aim.slice(cutAt).replace(/^,\s+(?:with|from|so|and|while|without)\s+/i, '').trim();
            if (mainItem && /\d/.test(tail))
                extraClaims.push({ ...mainItem, text: tail, kind: 'result' });
            aim = aim.slice(0, cutAt).trim();
        }
    }
    const aimSrc = mainItem ? (0, rw_common_ts_1.sourceOf)(mainItem.label) : (0, rw_common_ts_1.sourceOf)('');
    const aimLine = aim ? (0, rw_common_ts_1.endSentence)(aimSrc.type === 'page' ? `On its own site, ${name} puts the aim this way: ${aim}${aimSrc.basis ? ` (${aimSrc.basis})` : ''}` : `What we aim for with ${name}: ${aim}`) : '';
    const valueClaims = [...valueItems.filter((x) => x.label && x !== mainItem), ...extraClaims];
    // ---- the proof: split into atoms, ranked for this reader, each used once ----
    const proofItems = (0, dealtext_ts_1.parseProof)(proofText);
    const rank = `${painText} ${persona} ${industry} ${(vv?.metrics || []).join(' ')}`;
    const heldProof = [...proofItems, ...valueItems].filter(p => p.held);
    const bag0 = [...proofItems, ...valueClaims].filter(p => !p.held);
    const bag = atomsOf(bag0, rank, `${painText} ${persona} ${industry}`);
    // the sender's own headline figure (from the value proposition) is used before a customer's figure of the same weight
    for (const a of bag)
        if (valueClaims.includes(a.item))
            a.score += 2;
    const usedItems = [];
    const usedNow = (a) => { if (!usedItems.includes(a.item))
        usedItems.push(a.item); };
    // proof about another part of the product than the one the pain is about ("set up payroll in a few hours" for a checkout pain) waits for the last email (rest) instead of being pitched in the middle ones
    const otherParts = parts.filter((pt) => !nearAll.includes(pt));
    const offTopic = (a) => a.kind !== 'recognition' && a.fit === 0 && otherParts.some((pt) => overlap(a.text, pt) > 0);
    const take = (kinds, n) => {
        const out = [];
        // proof from the reader's own sector (a financial case study for a bank) comes before proof of the same kind from another sector; otherwise the order is by kind, then by fit with the pain
        const cands = kinds.flatMap((k, ki) => bag.filter((x) => x.kind === k).map((a) => ({ a, ki, ind: industry && overlap(a.text, industry) > 0 ? 1 : 0 })));
        cands.sort((x, y) => y.ind - x.ind || x.ki - y.ki || y.a.score - x.a.score);
        for (const { a } of cands) {
            if (out.length < n && !offTopic(a)) {
                out.push(a);
                bag.splice(bag.indexOf(a), 1);
            }
        }
        out.forEach(usedNow);
        return out;
    };
    const lowerKeep = (t) => (P.name && t.toLowerCase().startsWith(P.name.toLowerCase()) ? t : D.isCommon((t.split(/\s+/)[0] || '').replace(/[,:;]+$/, '')) ? D.lower(t) : t);
    let siteUses = 0;
    const siteLead = () => { const k = siteUses++ % 3; const who = P.name ? (/s$/i.test(P.name) ? `${P.name}'` : `${P.name}'s`) : 'The company\'s'; return k === 0 ? `${who} own site reports:` : k === 1 ? `On its own site, ${P.name || 'the company'} lists:` : `According to ${who} own site:`; };
    const one = (a) => {
        const t = a.text;
        if (a.kind === 'recognition') {
            if (/^named\b/i.test(t))
                return (0, rw_common_ts_1.endSentence)(`${name} was ${lowerKeep(t)}`);
            if (/^certified\b/i.test(t))
                return (0, rw_common_ts_1.endSentence)(`${name} is ${lowerKeep(t)}`);
            // "Findwell Named a Market Shaper ..." is said as "Findwell was named a Market Shaper ..."
            const own = P.name ? t.match(new RegExp(`^${P.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+(named|ranked|rated|recogni[sz]ed|certified)\\b(.*)$`, 'i')) : null;
            if (own)
                return (0, rw_common_ts_1.endSentence)(`${P.name} ${/^certified$/i.test(own[1]) ? 'is' : 'was'} ${own[1].toLowerCase()}${own[2]}`);
            return P.name && t.toLowerCase().startsWith(P.name.toLowerCase()) ? (0, rw_common_ts_1.endSentence)(t) : (0, rw_common_ts_1.endSentence)(`Recognition: ${t}`);
        }
        if (a.src.type === 'quote' || a.kind === 'quote') {
            const q = quoteParts(t);
            if (!q.direct)
                return (0, rw_common_ts_1.endSentence)((0, rw_common_ts_1.sentenceCase)(t.replace(/^(?:customer\s+)?(?:quote|words)\s+(?:from|by)\s+/i, '')));
            const spoken = /[.?!]$/.test(q.quote) ? q.quote : `${q.quote}.`;
            return q.who ? `In the words of ${q.who}${q.about ? `, on ${q.about}` : ''}: “${spoken}”` : `One customer put it this way: “${spoken}”`;
        }
        if (a.src.type === 'title')
            return (0, rw_common_ts_1.endSentence)(`One ${P.name ? `${P.name} ` : ''}case study carries the title “${t}”`);
        if (a.src.type === 'other')
            return (0, rw_common_ts_1.endSentence)(`${(0, rw_common_ts_1.sentenceCase)(t)} (${a.label})`);
        // a phrase typed in small letters is a fragment, not a sentence: it gets a lead-in and keeps its words as typed
        return /^[a-z]/.test(t) && !/^[a-z]+[A-Z]/.test(t) ? (0, rw_common_ts_1.endSentence)(`${a.kind === 'story' ? 'One example' : 'On record'}: ${t}`) : (0, rw_common_ts_1.endSentence)((0, rw_common_ts_1.sentenceCase)(t));
    };
    // proof from another sector than the reader's (an airline for a bank) gets one sentence that says so, the first time it is used
    const OTHER_SECTOR = [[/\bairlines?\b/i, 'airlines'], [/\bretail(?:ers?)?\b/i, 'retail'], [/\bhospitals?\b/i, 'hospitals'], [/\bmanufactur\w+/i, 'manufacturing'], [/\butilit(?:y|ies)\b/i, 'utilities'], [/\buniversit(?:y|ies)\b/i, 'universities'], [/\bgovernment\b/i, 'government'], [/\bshipping\b/i, 'shipping']];
    let bridged = false;
    const bridge = (as) => {
        if (bridged || !indLow)
            return '';
        const hit = OTHER_SECTOR.find(([re]) => as.some((a) => re.test(a.text)) && !re.test(indLow) && !re.test(persona));
        if (!hit)
            return '';
        bridged = true;
        return (0, rw_common_ts_1.endSentence)(`Examples like this come from ${hit[1]}, not from ${indLow}, so read them as pointers and not as results for your sector`);
    };
    // facts that share a source are said together once ("X's own site reports: a; b (basis)"), never one sentence each with the same lead
    const facts = (as) => {
        const out = [];
        const pageGroups = new Map();
        for (const a of as)
            if (a.src.type === 'page' && a.kind !== 'recognition' && a.kind !== 'quote')
                pageGroups.set(`${a.src.type}|${a.src.basis}`, [...(pageGroups.get(`${a.src.type}|${a.src.basis}`) || []), a]);
        for (const g of pageGroups.values())
            out.push((0, rw_common_ts_1.endSentence)(`${siteLead()} ${g.map((x) => lowerKeep(x.text)).join('; ')}${g[0].src.basis ? ` (${g[0].src.basis})` : ''}`));
        const rest2 = as.filter((a) => !(a.src.type === 'page' && a.kind !== 'recognition' && a.kind !== 'quote'));
        const quotes = rest2.filter((a) => a.kind === 'quote' || a.src.type === 'quote');
        const others0 = rest2.filter((a) => !quotes.includes(a));
        // case study headlines are said together once ("Two X case studies carry the titles “A” and “B”")
        const titled = others0.filter((a) => a.src.type === 'title' && a.kind !== 'recognition');
        const others = titled.length >= 2 ? others0.filter((a) => !titled.includes(a)) : others0;
        if (titled.length >= 2)
            out.push((0, rw_common_ts_1.endSentence)(`${titled.length === 2 ? 'Two' : 'Several'} ${P.name ? `${P.name} ` : ''}case studies carry the titles ${(0, rw_common_ts_1.andList)(titled.map((a) => `“${a.text}”`))}`));
        if (others.length)
            out.push(others.map(one).join(' '));
        for (const q of quotes)
            out.push(one(q));
        const br = bridge(as);
        if (br)
            out.push(br);
        return out.join('\n\n');
    };
    // ---- the people and the questions ----
    const otherRoles = vv ? vv.buyerRoles.filter((r) => !/\b(?:the (?:function|team|process|business function|contractor|service business|property management company)|who uses|that uses|that answers|the agent|the AI|who manages|department head)\b/i.test(r) && (0, dealtext_ts_1.familyOf)(r, investment) !== fam && !['risk', 'procurement'].includes((0, dealtext_ts_1.familyOf)(r, investment))).sort((x, y) => Number(/ or /.test(x)) - Number(/ or /.test(y))).slice(0, 2).map((r) => r.replace(/\b([A-Z])([a-z]+)\b/g, (_m, a, b) => `${a.toLowerCase()}${b}`)) : [];
    // a user is spoken to as someone who works in the field every day; a practitioner persona ("developers who integrate the SMS API") is named as typed
    const isUser = /\buser\b/i.test(persona);
    const practitioner = !isUser && !senior && !!persona && (/\b(?:developers?|engineers?|analysts?|agents|admins?|administrators?|teams|specialists|operators|managers)\b/i.test(persona) || /s$/i.test(persona.trim()));
    const famWord = fam === 'it' ? 'IT' : fam === 'other' ? 'this field' : fam;
    // role questions are written for one kind of work: operations questions belong to physical operations, and a question that names a way of charging, shipping or renewing only fits a seller whose own words use it
    const ownWords = `${solution} ${valueText} ${painText} ${proofText}`;
    const MOTION = /\b(?:charg\w+|pric\w+|billing|invoic\w+|ship\w*|subscription\w*|renewal\w*|before value|sign-?up|free trial|paywall)\b/i;
    const motionFit = (x) => { const m = x.match(MOTION); return !m || new RegExp(`\\b${m[0].replace(/\w+$/, (w) => w.slice(0, Math.max(4, w.length - 2)))}`, 'i').test(ownWords); };
    const opsFit = fam !== 'operations' || !vv || ['logistics-tech', 'ites', 'vertical-saas'].includes(vv.id);
    // a question that says "they" or "that task" with nothing before it to point at is left out; the sector's questions are put in the order of how much they share with the pain
    const askable = (x) => !/\b(?:they|them|their)\b/i.test(x) && !/\bthat (?:task|process|work|step|activity)\b/i.test(x);
    let roleQs = persona && opsFit ? rk.questions.filter((x) => !/\bthat\b/i.test(x) && motionFit(x) && askable(x)) : [];
    const sectorQs = vv ? vv.discovery.filter((x) => motionFit(x) && askable(x)) : roleQs;
    const qPool0 = [...(technical || practitioner || !opsFit ? sectorQs : roleQs), ...(technical || practitioner || !opsFit ? roleQs : sectorQs)].filter((x, i, a) => a.indexOf(x) === i);
    // run 42Q: a stock question that shares no word with the pain, the value or the product is off topic for this product ("how does a rep record a deal" for a
    // scheduling tool); it is used only when too few others are left. Questions built on the pain the user gave come next, so every question is about this problem.
    const topicText = `${painText} ${valueText} ${solution}`;
    // a long problem is asked about by its own part: the clause after ", and" that names the difficulty, or else its first piece of some length
    const askPart = (t) => {
        if (t.length <= 110)
            return t;
        const tail = t.match(/,\s+and\s+([^,]{20,})$/);
        if (tail && rw_kit_ts_1.PROBLEM_WORD.test(tail[1]) && tail[1].split(/\s+/).length >= 5)
            return tail[1].trim();
        const cut = t.indexOf(', ', 40);
        return cut > 0 ? t.slice(0, cut) : t;
    };
    const painQs = atomsP.slice(0, 3).map((a) => {
        const raw = askPart(a.replace(/[.:;,]+$/, '').replace(/:.*$/, ''));
        const balance = (raw.match(/\(/g) || []).length - (raw.match(/\)/g) || []).length;
        const t = raw + ')'.repeat(Math.max(0, balance));
        const low = /^[A-Z][a-z]/.test(t) && !/^[A-Z][a-z]+[A-Z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
        const nounPhrase = /^(?:the|a|an|too|no|slow|manual|long|lost|missed|late)\b|^\w+ing\b/i.test(low) && !/\b(?:is|are|was|were|takes?|costs?|leaves?|means?)\b/i.test(low);
        return nounPhrase ? `How much of the week goes on ${low} today, and who picks it up?` : `When ${low}, what does it cost the team in a week, and who picks it up?`;
    });
    const qRanked = qPool0.map((x, i) => ({ x, i, n: overlap(x, topicText) })).sort((a, b) => b.n - a.n || a.i - b.i);
    const onTopic = qRanked.filter((o) => o.n >= 2).map((o) => o.x);
    const offTopicQs = qRanked.filter((o) => o.n < 2).map((o) => o.x);
    // when fewer than three are left, questions about the problem itself fill the pool before any stock question that is off topic
    const fillQs = [`What have you tried so far on ${painText ? 'this' : 'it'}, and what stopped it from working?`, 'Who else feels this problem, and who would decide on a change?'];
    const qPool = [...onTopic, ...painQs, ...(onTopic.length + painQs.length >= 3 ? [] : fillQs), ...(onTopic.length + painQs.length + fillQs.length >= 3 ? [] : offTopicQs)].filter((x, i, arr) => x && arr.indexOf(x) === i);
    let qi = 0;
    const nextQ = () => qPool.length ? qPool[qi++ % qPool.length] : '';
    const freshQ = () => (qi < qPool.length ? qPool[qi++] : '');
    // a developer measure ("time to first live payment", "uptime") is not offered to a reader who is not a developer or an engineer
    const DEV_METRIC = /\b(?:time to first|time to go live|time to integrate|uptime|latency|api|webhook|sandbox|error rate|deploy\w*|release frequency|build time)\b/i;
    const metricPool = vv ? (technical || practitioner || vv.metrics.filter((x) => !DEV_METRIC.test(x)).length < 2 ? vv.metrics : vv.metrics.filter((x) => !DEV_METRIC.test(x))) : [];
    const measures = vv ? metricPool.map((m, i) => ({ m, i, n: overlap(m, `${painText} ${aim}`) })).sort((a, b) => b.n - a.n || a.i - b.i).slice(0, 3).map((o) => o.m) : [];
    const personaPlain = D.lower(persona).replace(/\s*\([^)]*\)\s*/g, ' ').trim();
    const careLine = isUser ? (0, rw_common_ts_1.endSentence)(`For someone who works in ${famWord} every day, the test of a change is whether it makes the day's work quicker and easier to record`)
        : practitioner && personaPlain.length <= 80 ? (0, rw_common_ts_1.endSentence)(`For ${personaPlain}, the test of a change is whether it fits the tools and the work already in place`)
            : persona && rk.label !== 'stakeholder' && opsFit ? (0, rw_common_ts_1.endSentence)(`For ${anOf(rk.label)}, what usually matters is ${rk.cares}`) : '';
    const measuresLine = measures.length ? (0, rw_common_ts_1.endSentence)(`The measures${inInd ? ` ${inInd.trim()}` : ''} that usually show whether this is working are ${(0, dealtext_ts_1.joinList)(measures)}`) : '';
    const roleLead = isUser ? ` to someone who works in ${famWord} every day` : practitioner && personaPlain.length <= 80 ? ` to ${/s\b/i.test(personaPlain.split(/\s+/)[0]) || /s$/i.test(personaPlain.split(/\s+(?:who|that|at|in|of)\s+/)[0]) ? '' : 'a '}${personaPlain}` : persona && rk.label !== 'stakeholder' && opsFit ? ` to ${anOf(rk.label)}${inInd}` : '';
    const qLead = (q) => (q ? `The question that usually decides whether a change like this matters${roleLead} is this: ${q}` : '');
    const objs = vv ? vv.objections.slice(0, 2) : [];
    const toYou = (t) => t.replace(/on the buyer side/gi, 'on your side').replace(/the buyer's/gi, 'your').replace(/the buyer/gi, 'your team');
    const objPara = (o, i) => (0, rw_common_ts_1.endSentence)(`${i === 0 ? 'A concern worth naming before you raise it' : 'Another'}: ${D.lower(o.objection).replace(/[.]+$/, '')}. We would ${toYou(D.lower(o.response)).replace(/[.]+$/, '')}`);
    // ---- tone, sender, ask ----
    const hello = tone === 'casual' ? 'Hi,' : 'Hello,';
    const closing = { professional: 'Regards,', casual: 'Thanks,', urgent: 'Regards,', consultative: 'Best regards,', provocative: 'Regards,' }[tone] || 'Regards,';
    const sig = senderIn ? `${closing}\n${senderIn}` : '';
    const ctaRaw = (ctaIn || 'short call').replace(/[.?!]+$/, '');
    const ctaVerb = /^(confirm|name|identify|agree|choose|select|share|send|introduce|approve|book|see|join|register|reply|try|get|schedule|watch|read|download|start|meet|talk|chat|review|attend|visit|sign|take)\b/i.test(ctaRaw);
    const ctaText = ctaVerb ? D.lower(ctaRaw) : (/^(a|an|the|one|our|my)\b/i.test(ctaRaw) ? D.lower(ctaRaw) : anOf(D.lower(ctaRaw)));
    const WHEN = tone === 'urgent' ? ['this week', 'early next week', 'by the end of next week', 'this month'] : ['next week', 'in the next two weeks', 'later this month', 'at a time that suits you'];
    const ask = (i) => {
        const when = WHEN[i % WHEN.length];
        if (ctaVerb)
            return (0, rw_common_ts_1.endSentence)((0, rw_common_ts_1.sentenceCase)(ctaRaw));
        if (tone === 'casual')
            return `Up for ${ctaText} ${when}?`;
        if (tone === 'urgent')
            return `Can we fit in ${ctaText} ${when}?`;
        if (tone === 'provocative')
            return `If I am wrong about this, ${ctaText} will show it quickly. ${(0, dealtext_ts_1.upperFirst)(when)}?`;
        if (tone === 'professional')
            return `I would welcome ${ctaText} ${when}.`;
        return `Would ${ctaText} ${when} be a useful way to look at this?`;
    };
    // ---- the emails ----
    const requested = args.num_emails;
    if (requested != null && !Number.isInteger(requested))
        return 'Supply the email count as a whole number.';
    const emails = [];
    const seenSentences = new Set();
    const mail = (day, title, subject, paras) => {
        if (requested != null && emails.length >= requested)
            return;
        const n = emails.length + 1;
        const seenQ = new Set();
        const kept = (0, rw_common_ts_1.dropRepeats)(paras.filter(Boolean).filter((x) => { const k = x.split(': ').pop() || x; if (/\?$/.test(k)) {
            if (seenQ.has(k))
                return false;
            seenQ.add(k);
        } return true; }), seenSentences);
        emails.push(`### Email ${n}: ${title}${day ? ` (${day})` : ''}\n\n**Subject:** ${(0, dealtext_ts_1.clip)(subject, 70)}\n\n**Body:**\n\n${hello}\n\n${kept.join('\n\n')}\n\n${sig}`);
    };
    const rest = (n = 3) => { const r = bag.splice(0, n); r.forEach(usedNow); return r.length ? facts(r) : ''; };
    const lateRecognition = () => take(['recognition'], 1);
    // an executive reader gets the strongest figure in the first email: a return on investment first, then hours, cost or revenue, then any percentage
    const cLevel = /\b(?:c[a-z]o|chief)\b/i.test(persona);
    const strongest = () => {
        if (!senior)
            return '';
        const cand = bag.filter((a) => (a.kind === 'result' || a.kind === 'scale') && !offTopic(a)).map((a) => ({ a, w: (/\bROI\b|return on investment/i.test(a.text) ? 5 : 0) + (/\b(?:hours?|saved?|saves?|cost|revenue|reduc\w+|faster|fewer)\b/i.test(a.text) ? 2 : 0) + (/\d+(?:\.\d+)?\s?%/.test(a.text) ? 1 : 0) + a.fit })).filter((o) => o.w >= (cLevel ? 3 : 5)).sort((x, y) => y.w - x.w);
        if (!cand.length)
            return '';
        const a = cand[0].a;
        bag.splice(bag.indexOf(a), 1);
        usedNow(a);
        return facts([a]);
    };
    // in a regulated industry, the part of the product that is about safe use, control or audit is named once
    const regulated = /\b(?:financ\w*|bank\w*|insur\w*|health\w*|government|public sector)\b/i.test(industry);
    const controlPart = regulated ? parts.find((x) => /protect|secur|govern|complian|privacy|safe|audit|control/i.test(x) && !nearParts.includes(x)) : '';
    const subjPain = (a, fallback) => (a && clauseLike(a) && a.length <= 60 && painSubject() ? `Question: ${(0, rw_common_ts_1.sentenceCase)(a)}` : fallback);
    const openPain = () => {
        const a = nextPain();
        if (!a)
            return `I am writing${inInd ? ` to people${inInd}` : ''} about ${topic}.${nextQ() ? ` ${nextQ()}` : ''}`;
        return tone === 'provocative' ? `A direct question: ${painRef(a)} Is that true on your side?` : `Does this describe your team: “${(fragment(a) ? painStatement(a) : a).replace(/(?:\\[.!?]|[.!?])+$/, '')}”?`;
    };
    // the second and third part of the problem: a clause with its own verb is added to the first in a sentence of its own; a fragment is introduced
    const alsoPain = (p2, p3) => {
        const whole = (x) => !!x && !fragment(x) && clauseLike(x);
        const lc = (x) => lowerKeep(x).replace(/[.]+$/, '');
        if (whole(p2)) {
            const k = (p2.length + p3.length) % 3;
            const first = k === 0 ? `On top of that, ${lc(p2)}.` : k === 1 ? `Another part of the same problem is that ${lc(p2)}.` : `Also, ${lc(p2)}.`;
            const second = !p3 ? '' : !whole(p3) ? ` And a third part: ${p3}.` : k === 0 ? ` And there is more: ${lc(p3)}.` : k === 1 ? ` Then there is this: ${lc(p3)}.` : ` Finally, ${lc(p3)}.`;
            return `${first}${second}`;
        }
        return `${clauseLike(p2) ? `The second part of the problem: ${p2}.` : `The second part of the problem is this: ${p2}.`}${p3 ? ` And a third part: ${p3}.` : ''}`;
    };
    const stayWith = (a) => (a ? `I have written a few times about ${painRef(a)}` : `I have written a few times about ${topic}`);
    const builders = {
        cold_outreach: () => {
            const first = atomsP[0] || '';
            mail('Day 1', 'Opening', subjPain(first, `A question on ${topic}`), [openPain(), [whatIs, covers].filter(Boolean).join(' '), aimLine, strongest(), technical || practitioner ? (0, rw_common_ts_1.endSentence)(`A question to start with${inInd ? ` for teams${inInd}` : ''}: ${nextQ()}`) : '', ask(0)]);
            const r2 = take(technical ? ['result', 'scale', 'story'] : ['result', 'scale'], 2);
            mail('Day 3', 'Result and question', r2.length ? `A result on ${topic}` : `One question on ${topic}`, [r2.length ? facts(r2) : measuresLine, qLead(nextQ()), ask(1)]);
            const r3 = take(['quote', 'story'], 2);
            const p2 = nextPain();
            const p3 = nextPain();
            mail('Day 7', r3.some((x) => x.kind === 'quote') ? 'In a customer\'s words' : r3.length ? 'An example' : 'Another angle', r3.some((x) => x.kind === 'quote') ? `What a customer said about ${topic}` : r3.length ? 'An example to check' : `${(0, dealtext_ts_1.upperFirst)(topic)} on the ground`, [
                r3.length ? facts(r3) : measuresLine,
                p2 ? alsoPain(p2, p3) : (r3.length ? '' : (0, rw_common_ts_1.endSentence)(`A question from the same place: ${nextQ()}`)),
                !r3.length && p2 ? qLead(nextQ()) : '',
                partLine(p2 ? partFor(p2) : (nearParts[0] || '')),
                controlPart ? (0, rw_common_ts_1.endSentence)(`For ${indLow}, ${controlPart} is the part to look at for risk and control`) : '',
                ask(2)
            ]);
            const roles = otherRoles.length ? (0, rw_common_ts_1.andList)(otherRoles.map((r) => `your ${r}`), 'or') : '';
            mail('Day 12', senior ? 'Who else?' : 'Right person?', senior ? `Who should look at ${topic} with you?` : `Who looks after ${topic}${inIndSubj}?`, [
                `I have written a few times about ${atomsP[0] && atomsP[0].length <= 120 ? `“${atomsP[0]}”` : topic} and have not heard back, so I will ask plainly: ${senior ? `is there someone on your side${roles ? `, for example ${roles},` : ''} who should look at this with you, or is it better left for now?` : `is this yours, or does it sit with someone else${roles ? `, for example ${roles}` : ''}?`}`,
                `If the problem is real but the timing is wrong, tell me which quarter suits you and I will come back then.`
            ]);
            const r5 = lateRecognition();
            // two more figures at most, so the last note does not stack statistics; the rest stay on the checklist
            const leftover = rest(2);
            // the parts of the problem that no earlier email used are named here, once
            const morePain = atomsP.slice(pi).filter((x) => x.length <= 150);
            pi = atomsP.length;
            mail('Day 17', 'Questions to keep', `Questions on ${topic}${inIndSubj}`, [
                `This is my last note. Here are the questions to ask before changing how you handle ${topic}${inInd}, useful even if we never speak:\n${(() => { const f = [freshQ(), freshQ(), freshQ()].filter(Boolean); if (!f.length)
                    f.push(nextQ()); return f.filter((x, i, a) => x && a.indexOf(x) === i).map((x, i) => `${i + 1}. ${x}`).join('\n'); })()}`,
                morePain.length ? `${morePain.length === 1 ? 'One more part of the problem' : `${['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][morePain.length] || morePain.length} more parts of the problem`}, in case ${morePain.length === 1 ? 'it is' : 'they are'} yours too: ${morePain.map((x) => x.replace(/[.]+$/, '')).join('; ')}.` : '',
                r5.length ? facts(r5) : '', leftover,
                ctaVerb ? ask(3) : `If you want to talk any of it through, reply and I will make the time for ${ctaText}.`
            ]);
        },
        warm_follow_up: () => {
            const a1 = nextPain();
            mail('same day or next morning', 'After the call', `Next step on ${topic}`, [
                a1 ? `Thank you for the conversation. What I took from it: ${a1}.` : `Thank you for the conversation about ${topic}.`,
                [whatIs, aimLine].filter(Boolean).join(' '),
                `The next step I would suggest is simple. ${ask(0)}`
            ]);
            const r2 = take(['result', 'scale'], 2);
            mail('Day 3', 'Something useful', `For ${persona && rk.label !== 'stakeholder' ? anOf(rk.label) : 'your team'}: ${measures[0] || topic}`, [
                nextPain() ? `We also touched on this: ${atomsP[pi - 1]}.` : '', (0, rw_common_ts_1.endSentence)(`One question I have been thinking about since we spoke: ${nextQ()}`), measuresLine, r2.length ? facts(r2) : ''
            ]);
            const r3 = take(['quote', 'story', 'recognition'], 2);
            mail('Day 7', 'Checking in', `Checking in on ${topic}`, [
                r3.length ? facts(r3) : (0, rw_common_ts_1.endSentence)(`A question I would put to your own team: ${nextQ()}`), rest(), r3.length ? careLine : measuresLine, r3.length ? '' : aimLine, ask(1)
            ]);
        },
        post_demo: () => {
            mail('same day', 'Thank you', `Thank you for the demo of ${name}`, [
                `Thank you for the time today. You saw ${name}${nearParts.length ? `, which ${partsVerb(nearParts)}` : ''}.`,
                atomsP[0] ? `The problem we set out to address: ${atomsP[0]}.` : '', aimLine,
                `If anything about ${topic} was unclear after the demo, send me the question and I will answer it in writing.`
            ]);
            mail('Day 2', 'Likely concerns', objs[0] ? `Before you decide: ${D.lower(objs[0].objection).replace(/[.]+$/, '')}` : `Questions after the demo of ${name}`, [
                objs.length ? objs.map((o, i) => objPara(o, i)).join('\n\n') : (0, rw_common_ts_1.endSentence)(`A question to settle before you decide: ${nextQ()}`), ask(1)
            ]);
            const r3 = take(['quote', 'story', 'result'], 2);
            mail('Day 5', 'Team material', otherRoles[0] ? `For your ${otherRoles[0]}: ${topic}` : `Material for your team on ${topic}`, [
                `As you take ${name} to the people on your side${otherRoles.length ? `, such as your ${(0, dealtext_ts_1.joinList)(otherRoles)}` : ''}, I can prepare what each one will ask about.${measures[0] ? ` ${(0, dealtext_ts_1.upperFirst)(measures[0])} is usually where people start.` : ''}`,
                r3.length ? facts(r3) : ''
            ]);
            const r4 = take(['recognition', 'scale', 'result'], 1);
            mail('Day 10', 'Next step', `Next step on ${name}`, [
                `I would like to agree the next step with you. ${ask(2)}`, r4.length ? facts(r4) : '', rest(),
                `If budget or timing holds ${name} back, tell me which and I will plan around it.`
            ]);
        },
        re_engagement: () => {
            const a1 = nextPain();
            mail('', 'Still a problem?', a1 && a1.length <= 60 && clauseLike(a1) ? `Is this still true: ${D.lower(a1)}?` : `Is ${topic} still on your list?`, [
                a1 ? `When we last spoke, the problem was this: ${a1}.` : `When we last spoke, ${topic} was on the table.`,
                `I do not know what has changed on your side since, so I will ask: has it become more of a priority, less, or has someone else taken it on${otherRoles.length ? ` (for example your ${(0, dealtext_ts_1.joinList)(otherRoles, 'or')})` : ''}?`, ask(0)
            ]);
            const r2 = take(['result', 'scale', 'quote', 'story'], 2);
            mail('', 'What is new', `What ${name} has to show on ${topic}`, [r2.length ? facts(r2) : (0, rw_common_ts_1.endSentence)(`A question while you think about it: ${nextQ()}`), aimLine]);
            const r3 = take(['recognition'], 1);
            mail('', 'A direct question', `Close the loop on ${topic}?`, [
                `I do not want to keep writing if ${topic} is off your list. Is it still something you are working on, or should I check back at a different time?`, r3.length ? facts(r3) : '', rest(), ask(2)
            ]);
        },
        proposal_follow_up: () => {
            mail('Day 1', 'The proposal', `Your proposal for ${topic}`, [
                `I have sent the proposal for ${name}${inInd ? `, written for people${inInd}` : ''}. ${atomsP[0] ? `It starts from the problem you described: ${atomsP[0]}.` : `It starts from ${topic}.`}`,
                [whatIs, covers].filter(Boolean).join(' '), aimLine,
                `${ask(0)} I would walk through it section by section and take your questions as we go.`
            ]);
            mail('Day 3', 'Questions', objs[0] ? `On the proposal: ${D.lower(objs[0].objection).replace(/[.]+$/, '')}` : `Questions on the proposal for ${topic}`, [
                objs.length ? objs.map((o, i) => objPara(o, i)).join('\n\n') : '', (0, rw_common_ts_1.endSentence)(`One question for whoever reviews it: ${nextQ()}`), measuresLine,
                !objs.length && atomsP[1] ? `The second part of the problem, which the proposal also covers: ${atomsP[1]}.` : ''
            ]);
            const r3 = take(['result', 'quote', 'story', 'scale'], 2);
            mail('Day 7', 'Reviewers', otherRoles[0] ? `Who else reviews the proposal: your ${otherRoles[0]}?` : `Evidence for the proposal on ${topic}`, [
                r3.length ? facts(r3) : [whatIs, aimLine].filter(Boolean).join(' '),
                otherRoles.length ? `Who on your side besides you reviews it: your ${(0, dealtext_ts_1.joinList)(otherRoles, 'or')}? I can prepare a short version for each.` : `Who on your side besides you reviews it? I can prepare a short version for each.`
            ]);
            const r4 = take(['recognition'], 1);
            mail('Day 12', 'Decision', `Where the proposal for ${name} stands`, [
                `I would like to know where the proposal stands. What has to happen on your side before a decision on ${name}, and by when?`,
                (0, rw_common_ts_1.endSentence)(`A question to settle before a decision: ${nextQ()}`), r4.length ? facts(r4) : '', rest(), ask(1)
            ]);
        },
        nurture: () => {
            const a1 = nextPain();
            mail('Week 1', 'The problem', `How to look at ${topic}`, [
                a1 ? `This note is about one problem: ${a1}.` : `This note is about ${topic}.`, measuresLine, (0, rw_common_ts_1.endSentence)(`A question to start with: ${nextQ()}`)
            ]);
            mail('Week 2', 'One part', nearParts[0] ? `${(0, dealtext_ts_1.upperFirst)(nearParts[0])}: what it does` : `What ${name} does`, [
                [whatIs, covers].filter(Boolean).join(' '), nearParts[0] ? (VERB_PART.test(nearParts[0]) ? `For the problem above, the part to look at first is the one that lets you ${nearParts[0]}.` : `For the problem above, ${nearParts[0]} is the part to look at first.`) : '', aimLine, (0, rw_common_ts_1.endSentence)(`A question for you: ${nextQ()}`)
            ]);
            const r3 = take(['result', 'quote', 'story', 'scale'], 2);
            mail('Week 4', 'A customer', r3.length ? `What a customer saw on ${topic}` : `${(0, dealtext_ts_1.upperFirst)(topic)} for people${inInd}`, [
                r3.length ? facts(r3) : [careLine, measuresLine].filter(Boolean).join(' '), nextPain() ? `The other half of the problem: ${atomsP[pi - 1]}.` : '', r3.length ? '' : aimLine, (0, rw_common_ts_1.endSentence)(`A question for you: ${nextQ()}`)
            ]);
            const r4 = take(['recognition'], 1);
            mail('Week 6', 'An open door', `If ${topic} is on your list`, [
                ctaVerb ? ask(3) : `If ${topic} is on your list, I am happy to set up ${ctaText} at a time that suits you.`, r4.length ? facts(r4) : '', rest(), (0, rw_common_ts_1.endSentence)(`A last question: ${nextQ()}`)
            ]);
        },
        event_follow_up: () => {
            const a1 = nextPain();
            mail('next day', 'After the event', `Good to meet you at the event: ${topic}`, [
                a1 ? `It was good to meet you at the event. The problem I wanted to follow up on: ${a1}.` : `It was good to meet you at the event. I wanted to follow up on ${topic}.`,
                [whatIs, aimLine].filter(Boolean).join(' '), ask(0)
            ]);
            const r2 = take(['result', 'scale', 'quote', 'story'], 2);
            mail('Day 4', 'Follow-up', `Following the event: ${topic}`, [r2.length ? facts(r2) : [measuresLine, (0, rw_common_ts_1.endSentence)(`A question for you: ${nextQ()}`)].filter(Boolean).join(' '), covers, !r2.length && nextPain() ? `The second part of the problem: ${atomsP[pi - 1]}.` : careLine]);
            const r3 = take(['recognition'], 1);
            mail('Day 9', 'A direct ask', `Still worth ${ctaVerb ? 'a conversation' : ctaText}?`, [
                `I met a lot of people at the event and I would rather ask than guess: is ${topic} something you are working on?`, r3.length ? facts(r3) : '', rest(), ask(1)
            ]);
        },
        referral_request: () => {
            mail('Day 1', 'Introduction', `An introduction on ${topic}?`, [
                `I am looking to speak with people${inInd} about ${atomsP[0] ? painRef(atomsP[0]) : topic}.`,
                `Is that you, or is there someone you would point me to${otherRoles.length ? `, perhaps your ${(0, dealtext_ts_1.joinList)(otherRoles, 'or')}` : ''}?`,
                ctaVerb ? ask(0) : `I would ask them for ${ctaText}, nothing more.`
            ]);
            const r2 = take(['result', 'scale', 'quote', 'story'], 1);
            mail('Day 4', 'A note to forward', `A note to forward on ${topic}`, [
                `Here are a few lines about ${name} that you can forward as they are.`,
                [whatIs, aimLine, atomsP[0] ? `The problem it starts from: ${atomsP[0]}.` : '', r2.length ? facts(r2) : ''].filter(Boolean).join(' '),
                ctaVerb ? ask(1) : `They can reply to me directly for ${ctaText}.`
            ]);
            const r3 = take(['recognition', 'quote', 'story', 'result', 'scale'], 1);
            mail('Day 9', 'Last ask', `Thank you, and one last ask on ${topic}`, [
                `If nobody comes to mind for ${topic}, a one-line reply saying so helps me too.`, r3.length ? facts(r3) : '', rest(),
                `And if you are the right person after all: ${ask(2)}`
            ]);
        },
    };
    const build = builders[sequenceType];
    if (!build)
        return `Sequence type '${sequenceType}' not recognized. Available sequence types: ${Object.keys(builders).join(', ')}`;
    build();
    // ---- what the sender checks, then what was not given (once, at the end) ----
    const checks = [`Add the recipient's name after "${hello.replace(',', '')}" if you have it; the emails do not guess it.`];
    if (sequenceType === 'event_follow_up')
        checks.push('Name the event in email 1; the emails do not guess it.');
    const everyItem = [...(mainItem && mainItem.label ? [mainItem] : []), ...proofItems, ...valueClaims].filter((x, i, a) => !x.held && a.indexOf(x) === i && !(extraClaims.includes(x) && mainItem && mainItem.label));
    // An item the copy review holds (an absolute claim, or a named customer without publication permission) never reaches the emails,
    // so the checklist must say it is held, not that it was used, and must not invite the sender to add it.
    const heldNames = (0, input_evidence_ts_1.unapprovedCustomerNames)(args).map((n) => String(n).toLowerCase());
    const isHeld = (p) => { const s = (0, dealtext_ts_1.proofPhrase)(p); return (0, input_evidence_ts_1.hasAbsoluteClaim)(s) || heldNames.some((n) => s.toLowerCase().includes(n)); };
    const anyHeld = everyItem.some(isHeld);
    if (everyItem.length)
        checks.push(`Check these before sending. Each is ${anyHeld ? 'listed' : 'used'} as you gave it, with the source it came with${anyHeld ? '. Items marked held are not in these emails' : ''}:\n${everyItem.map((p) => isHeld(p) ? `- ${(0, dealtext_ts_1.proofPhrase)(p)} (held: not in these emails until proof or permission is confirmed)` : `- ${(0, dealtext_ts_1.proofPhrase)(p)} (${p.label || 'as you gave it'})${usedItems.includes(p) || bag.every((b2) => b2.item !== p) ? '' : ' (not used in these emails: add it where it fits)'}`).join('\n')}`);
    // a part of the problem that nothing the user gave (product, aim, proof) answers is said, so the sender can add what answers it
    const spokenTo = `${solution} ${valueText} ${proofText}`;
    const unspoken = atomsP.filter((a) => overlap(a, spokenTo) < 2 && !related(a, spokenTo));
    if (atomsP.length && unspoken.length)
        checks.push(`Nothing you gave speaks to: ${unspoken.map((x) => `“${(0, dealtext_ts_1.clip)(x, 90)}”`).join('; ')}. Add a part of the product, a result or a customer line that answers ${unspoken.length === 1 ? 'it' : 'them'}; until then the emails can only name ${unspoken.length === 1 ? 'it' : 'them'}.`);
    const sharpen = [];
    if (!persona)
        sharpen.push('`target persona` (a role): it would change the questions and the worries in the emails from general ones to those of that role, and the subject lines to suit it.');
    if (!industry)
        sharpen.push('`target industry`: it would change the emails from the persona alone to the sector\'s own roles and measures.');
    if (!painText)
        sharpen.push('`specific pain point`: it would change email 1 from a question about the topic to the problem in your words, and give email 3 a second angle.');
    if (!valueText)
        sharpen.push('`key value prop`: it would change the emails from saying what the product is to saying what you aim for.');
    if (!proofText)
        sharpen.push('`social proof` (a result, a customer quote or an award you may name): it would change emails 2, 3 and 5 from questions to quoted evidence; without it no email quotes a result or a customer.');
    if (!ctaIn)
        sharpen.push('`call to action`: it would change the ask from a short call to your own wording.');
    if (!senderIn)
        sharpen.push(`\`sender context\` (your name and role): add your name and role before sending.`);
    const sharpenBlock = sharpen.length ? `\n\n## To sharpen this, give:\n\nWhat was not given, and what each input would change:\n\n${sharpen.map((x) => `- ${x}`).join('\n')}` : '';
    const fixed = exports.EMAIL_COUNTS[sequenceType] || emails.length;
    const fixedNote = requested === fixed
        ? `\n*This sequence type has ${fixed} emails and num emails is not used yet: add or remove emails to match the number you need.*`
        : requested != null && requested > emails.length
            ? '\nThis sequence has no more prepared steps. Supply the purpose and timing for any additional emails.'
            : '';
    const notes = ctx.v ? `\n\n---\n\n${sellerSw ? `### Sector notes: ${ctx.v.name}\n- The notes for this sector describe a software company's own customers, so they are left out for a buyer${indLow ? ` in ${indLow}` : ' in another industry'}.` : sectorBlock(ctx.v)}` : '';
    const solutionLine = solution.length <= 160 ? solution : P.label || (0, dealtext_ts_1.clip)(solution, 120);
    return `# ${TITLES[sequenceType] || sequenceType} Sequence

${heldProof.length ? `**Evidence held:** Adverse or unconfirmed statements are not used as proof in these emails. Confirm a positive result before adding customer proof. Sentence read: ${heldProof.map(p => p.text).join("; ")}.\n` : ""}
## Target: ${persona ? `${persona}${indLow && !indInPersona ? ` in ${indLow}` : ''}` : indLow ? `buyers in ${indLow}` : 'not given'}
## Solution: ${solutionLine}
## Tone: ${tone}
## Emails: ${emails.length.toLocaleString('en-US')}${fixedNote}

${emails.join('\n\n---\n\n')}

---

## Before you send

${checks.join('\n\n')}${notes}${sharpenBlock}

${footer}`;
}
//# sourceMappingURL=rw-email.js.map