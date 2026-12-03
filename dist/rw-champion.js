"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildChampionKit = buildChampionKit;
const text_signals_ts_1 = require("./text-signals.js");
// Run 22 (rewrite of champion_enablement_kit). The old kit pasted an objection label into a sentence ("the owner of 'Integration effort'"), answered
// with "I do not have a fact", repeated the whole value statement under every answer, and spoke of questions "you raised" when none were given.
// This builder writes the asset in the champion's voice from the inputs: the value points once, with the vendor's claims labelled as the vendor's;
// every objection answered from the product's own parts, the alternatives, the value points and the business model (answerObjection, champion voice);
// the risks from the objections and the sector; and what was not given named once, at the end, with what it would change.
// No figure, quote or promise is added: where a fact is needed, the asset says what to confirm before it is forwarded.
const dealtext_ts_1 = require("./dealtext.js");
const answers_ts_1 = require("./answers.js");
const rw_kit_ts_1 = require("./rw-kit.js");
const dealtext_ts_2 = require("./dealtext.js");
const say = (s) => s.replace(/"/g, "'");
/** A step of the stock pilot plan, said by a champion on the buyer's side. */
const own = (s) => s.replace(/\bthe buyer names\b/gi, 'we name').replace(/\bthe buyer's\b/gi, 'our').replace(/\bthe buyer\b/gi, 'we').replace(/\bbuyer's\b/gi, 'our').replace(/\bbuyer\b/gi, 'our team');
const FIGURE_NUMBER = String.raw `[+\-−]?\d[\d,]*(?:\.\d+)?`;
const RETURN_LABEL = String.raw `\b(?:ROI|return(?: on investment)?)\b`;
const RETURN_VALUE = String.raw `(?:${FIGURE_NUMBER}\s*(?:%|percent\b|[x×](?!\w)|times?\b)|(?:[$€£₹]|\b(?:USD|EUR|GBP|INR))\s*${FIGURE_NUMBER})`;
const PAYBACK_PERIOD = String.raw `\d+(?:\.\d+)?[ -]+(?:days?|weeks?|months?|years?)\b`;
const FIGURE_LINK = String.raw `\s*(?:(?:[:=]|\b(?:is|was|of|at|in|within|about|around|estimated at|projected at)\b)\s*){0,3}`;
const RETURN_FIGURE = new RegExp([
    String.raw `${RETURN_LABEL}${FIGURE_LINK}${RETURN_VALUE}`, String.raw `${RETURN_VALUE}\s+${RETURN_LABEL}`,
    String.raw `\bpayback\b${FIGURE_LINK}${PAYBACK_PERIOD}`, String.raw `${PAYBACK_PERIOD}\s+payback\b`,
].join('|'), 'i');
function buildChampionKit(args, d) {
    const given = (k) => (typeof args[k] === 'string' ? args[k].trim() : '');
    const assetType = given('asset_type') || 'executive_brief';
    const championRole = (0, rw_kit_ts_1.splitNotes)(given('champion_role')).text;
    const championName = given('champion_name');
    // a bracket that only says where a title came from is a source note: the memo uses the title without it
    const targetGiven = (0, rw_kit_ts_1.splitNotes)(given('target_stakeholder')).text;
    const yourSolution = given('your_solution');
    const keyValuePoints = given('key_value_points');
    const valueRisk = (0, text_signals_ts_1.claimRisk)(keyValuePoints);
    if (valueRisk.hold)
        return `# Recommendation on the proposed purchase

**Hold the purchase recommendation.** The supplied value points include ${valueRisk.reason}. They do not support recommending that the buyer proceed.

**From:** ${championRole || 'Champion role to confirm'}

**To:** ${targetGiven || 'Approver to confirm'}

**Statement read:** ${keyValuePoints}

## Decision needed
1. Confirm the result, its period and source with the customer.
2. Establish whether the proposed change caused it and whether the problem is resolved.
3. Have the budget owner review the corrected value case before anyone forwards a positive recommendation.`;
    const knownObjections = given('known_objections');
    const competitiveContext = given('competitive_context');
    const budgetContext = given('budget_context');
    const urgencyDrivers = given('urgency_drivers');
    const championWins = given('champion_wins');
    const target = targetGiven || 'leadership';
    const ctx = d.readContext(undefined, { seller: [yourSolution], context: [keyValuePoints, knownObjections, competitiveContext], role: [target, championRole] });
    const v = ctx.v;
    const investment = ctx.model === 'investment';
    const modelKey = investment ? 'investment' : v ? v.id : '';
    const brief = (0, dealtext_ts_1.solutionBrief)(yourSolution);
    const P = (0, rw_kit_ts_1.productName)(brief, yourSolution) || 'the solution';
    const nameTyped = (0, rw_kit_ts_1.productHead)(brief, yourSolution);
    let product = (0, rw_kit_ts_1.readProduct)(yourSolution, brief.name || P);
    if (product.caps.length < 2 && brief.parts.length >= 2) {
        const fromParts = brief.parts.map((x) => (0, rw_kit_ts_1.toCapability)(x)).filter((x) => !!x);
        if (fromParts.length >= 2)
            product = { kind: product.kind, caps: fromParts };
    }
    const low = d.lowerFirstIfCommon;
    // a check that starts with the product's own name or a name written in capitals keeps its capital
    const lcCheck = (t) => {
        const w = (t.split(/\s+/)[0] || '').replace(/['\u2019]s?$/, '');
        const own = (P || '').toLowerCase().split(/\s+/).includes(w.toLowerCase());
        return own || /^[A-Z]{2,}|[a-z][A-Z]|\d/.test(w) ? t : `${t.charAt(0).toLowerCase()}${t.slice(1)}`;
    };
    const sameRole = !!championRole && !!targetGiven && championRole.toLowerCase() === targetGiven.toLowerCase();
    const who = [championName, championRole].filter(Boolean).join(', ');
    const fromLine = sameRole && !championName ? '' : sameRole ? championName : who;
    const sign = championName || (sameRole ? '' : championRole);
    const targetRole = (0, answers_ts_1.roleFor)(target, investment);
    // ---- the value points: once, with the vendor's claims labelled as the vendor's ----
    const ACTION_RE = /^(?:get|keep|protect|manage|streamline|raise|cut|close|reduce|increase|improve|speed|shorten|lower|grow|win|make|plan|launch|cover|avoid|stop|simplify|automate|scale|ship|move|find|build|run|track|see|bring|boost|connect|deliver|hit|meet|stay|retain|expand|consolidate|replace|lift|gain|save|prove|show|handle|trust|know|reach|fix|end|free|prevent|detect|respond|onboard|pay|collect|bill|reclaim|shrink|turn|modernize|modernise|migrate|unify|enable|ensure|give|offer|provide|use|work|spend|drive|accelerate|eliminate|standardi[sz]e|centrali[sz]e|capture|apply|test|release|secure|comply|verify|forecast|price|resolve|put|act|catch|empower|unlock|allow|help|let|do|take|cover|align|free|see|learn|find|stop|start|build|buy|sell|win|renew|retain)\b/i;
    const actionStart = (x) => ACTION_RE.test(x);
    // one point typed as a run of three or more claims ("a, b, c and d") is listed as separate points; a short tail ("not days") stays with the one before it
    const runOfClaims = (text) => {
        if (text.includes(': '))
            return [];
        const merged = [];
        for (const piece of (0, dealtext_ts_1.splitTopLevel)(text).map((x) => x.replace(/^and\s+/i, '').trim()).filter(Boolean)) {
            if (merged.length && piece.split(/\s+/).length < 3)
                merged[merged.length - 1] = `${merged[merged.length - 1]}, ${piece}`;
            else
                merged.push(piece);
        }
        if (!(merged.length >= 3 && merged.every((x) => x.split(/\s+/).length >= 3)))
            return [];
        // two figures joined by "and" are two claims; the words that only say where the first came from ("the page states ...") are not part of it
        return merged.flatMap((x, k) => (k === 0 ? x.replace(/^(?:the\s+)?(?:[\w-]+\s+){0,3}(?:page|site|website|study|report|survey|brochure)\s+(?:states?|says?|claims?|shows?|reports?)\s+/i, '') : x).split(/\s+and\s+(?=\d)/i));
    };
    // a run of claims that carry a label each ("a (page claim), b (page claim), c, and d (page claim)") is cut into claims, each with its own label once;
    // a piece that is only the tail of a list ("warehousing, pick and pack services") stays with the claim before it
    const LABEL_TAIL = /^(.*?)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/;
    const isLabelText = (x) => /\b(?:claims?|headline|story|survey|quote|page|case study|customer|figures?|vendor|service level|own)\b/i.test(x);
    const labelledPieces = (raw) => {
        const body = raw.replace(/[.]+$/, '').trim();
        if (body.includes(': ') || (body.match(/\([^()]*\b(?:claims?|headline|story|survey|quote|page|figures?|vendor)\b[^()]*\)/gi) || []).length < 2)
            return [];
        const merged = [];
        for (const piece of (0, dealtext_ts_1.splitTopLevel)(body).map((x) => x.replace(/^and\s+/i, '').trim()).filter(Boolean)) {
            const prev = merged[merged.length - 1];
            const prevLabelled = !!prev && LABEL_TAIL.test(prev) && isLabelText((prev.match(LABEL_TAIL) || [])[2] || '');
            if (prev && !prevLabelled && piece.split(/\s+/).length <= 8 && !actionStart(piece) && !/^\d/.test(piece))
                merged[merged.length - 1] = `${prev}, ${piece}`;
            else
                merged.push(piece);
        }
        return merged.map((x) => { const lm = x.match(LABEL_TAIL); return lm && isLabelText(lm[2]) ? { text: lm[1].trim(), label: lm[2].trim() } : { text: x, label: '' }; });
    };
    const outs = d.splitItems(keyValuePoints).flatMap((raw) => {
        const lp = labelledPieces(raw);
        if (lp.length >= 2)
            return lp.map((x) => outcomeOf(x.text, x.label));
        const m = raw.replace(/[.]+$/, '').match(/^(.*?)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/);
        const label = m && /\b(?:claims?|headline|story|survey|quote|page|case study|customer|figures?|vendor|service level|own)\b/i.test(m[2]) ? m[2].trim() : '';
        const whole = (label ? m[1] : raw).replace(/[.]+$/, '').trim();
        const run = runOfClaims(whole);
        return (run.length ? run : [whole]).map((text) => outcomeOf(text, label));
    });
    function outcomeOf(text, label) {
        // a closing bracket that is a remark ("(the Zero Friction Enterprise idea)") stays with the point, not with its last item
        const nm = text.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
        const body = nm && nm[1].includes(': ') ? nm[1] : text;
        const colon = body.indexOf(': ');
        const rawSubs = colon > 0 ? (0, dealtext_ts_1.splitTopLevel)(body.slice(colon + 2)).map((x) => x.replace(/^and\s+/i, '').trim()).filter(Boolean) : [];
        // a short fragment that is not an action ("control and scale") is the end of the item before it
        const actionish = (x) => actionStart(x);
        const subs = rawSubs.reduce((acc, x) => { if (acc.length && x.split(/\s+/).length <= 3 && !actionish(x) && !/\d/.test(x))
            acc[acc.length - 1] += `, ${x}`;
        else
            acc.push(x); return acc; }, []);
        // the pieces after a colon are listed apart only when they are plain items: a figure, a "with ..." tail or a long clause stays in the sentence
        // (a list is split only when every item is a whole action of its own; otherwise the run-on stays one whole bullet, never a fragment)
        const plain = subs.length >= 2 && subs.every((x) => !/\d/.test(x) && !/^with\b/i.test(x) && x.split(/\s+/).length <= 16 && x.split(/\s+/).length >= 3 && actionish(x));
        return { text, label, head: (0, rw_kit_ts_1.outcomeHead)(text), subs: plain ? subs : [], note: plain && nm && !label ? nm[2].trim() : '' };
    }
    const outClaims = outs.filter((o) => o.label || (0, rw_kit_ts_1.isStat)(o.text)).map((o) => ({ text: o.text, label: o.label || 'a claim you gave' }));
    const claimy = outClaims.length > 0;
    const alts = d.splitItems(competitiveContext).map((x) => x.replace(/[.]+$/, ''));
    const budgetClauses = budgetContext.split(/[;\n.]/).map(x => x.trim()).filter(Boolean);
    const affirmativeBudget = budgetClauses.filter(x => !/\b(?:not|no|unknown|unconfirmed|tentative|proposed|pending)\b/i.test(x));
    const approvedCost = affirmativeBudget.find(x => /\b(?:approved|authori[sz]ed|confirmed)\b/i.test(x) && /(?:[$€£]\s*\d|\b(?:USD|EUR|GBP)\s*\d)/i.test(x));
    const approvedAmount = approvedCost?.match(/(?:[$€£]\s*[\d,]+(?:\.\d+)?|\b(?:USD|EUR|GBP)\s*[\d,]+(?:\.\d+)?)/i)?.[0] ?? '';
    const authority = affirmativeBudget.map(x => x.match(/\b(?:decision owner|approval owner|budget authority)\s*:\s*(.+)/i)?.[1]).find(Boolean) ?? '';
    const parseMoneyToken = (s) => {
        const cleanToken = s.replace(/\s+/g, '');
        const num = Number(cleanToken.replace(/^\$/, '').replace(/,/g, ''));
        if (!Number.isFinite(num) || num <= 0)
            return null;
        return { raw: cleanToken, num };
    };
    const findAnnualValue = (text) => {
        const reAfter = /(\$\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|(?<![.\dA-Za-z€£₹])(?:\d{1,3}(?:,\d{3})+|\d{3,})(?:\.\d+)?)(?!\s*(?:million|billion|thousand|lakh|crore|%|minutes?|mins?|calls?|hours?|days?|weeks?|months?|users?|seats?|cents?)\b)\s*(?:a\s+year|per\s+year|annually|\/year)\b/i;
        const reBefore = /\b(?:a\s+year|per\s+year|annually|\/year)\b[^.;,\d$€£₹]{0,20}?(\$\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|(?<![.\dA-Za-z€£₹])(?:\d{1,3}(?:,\d{3})+|\d{3,})(?:\.\d+)?)(?!\s*(?:million|billion|thousand|lakh|crore|%|minutes?|mins?|calls?|hours?|days?|weeks?|months?|users?|seats?|cents?)\b)/i;
        const m = text.match(reAfter) || text.match(reBefore);
        return m ? parseMoneyToken(m[1]) : null;
    };
    const findPriceValue = (text) => {
        if (/\b(?:not|no|unknown|unconfirmed)\s+(?:price|budget|cost)\b/i.test(text) && !/\$\s*\d/.test(text))
            return null;
        const re = /(\$\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|(?<![.\dA-Za-z€£₹])(?:\d{1,3}(?:,\d{3})+|(?!19\d\d\b|20\d\d\b)\d{4,})(?:\.\d+)?)(?!\s*(?:million|billion|thousand|lakh|crore|%|minutes?|mins?|calls?|hours?|days?|weeks?|months?|users?|seats?|cents?)\b)/i;
        const m = text.match(re);
        if (!m)
            return null;
        const before = text.slice(Math.max(0, (m.index ?? 0) - 8), m.index ?? 0);
        if (/(?:€|£|₹|\b(?:Rs|INR|EUR|GBP)\s*)$/i.test(before))
            return null;
        return parseMoneyToken(m[1]);
    };
    const annualValue = findAnnualValue(keyValuePoints);
    const priceValue = findPriceValue(budgetContext);
    const bud = /(?:[$€£]\s*\d|\b(?:USD|EUR|GBP)\s*\d)/i.test(budgetContext) ? budgetContext.replace(/[.]+$/, '') : '';
    const canRecommend = Boolean(approvedAmount && authority);
    const request = canRecommend ? 'recommend that we approve' : 'request validation of the business case for';
    const budgetReview = `## Business case confirmation for ${P}

Approved cost for ${P}: ${approvedAmount || 'Unknown; confirm the approved amount and its source'}.
Value to establish for ${P}: ${keyValuePoints ? 'validate the supplied claims against a customer baseline, period and full costs' : 'Unknown; establish the value case'}.
Decision owner and authority for this purchase: ${authority || 'Unknown; identify who can authorize it'}.
Budget timing and context, as supplied: ${budgetContext || 'Unknown'}.
${canRecommend ? 'The named owner must still confirm the value evidence and scope before approving this purchase.' : `Request a business case review of ${P}; cost, value and decision authority must be confirmed before purchase approval.`}`;
    const urg = urgencyDrivers.replace(/[.]+$/, '');
    const wins = championWins.replace(/[.]+$/, '');
    const typed = d.splitItems(knownObjections).map((x) => x.replace(/^"|"$/g, '').trim()).filter(Boolean);
    const fromSector = !typed.length && !!v;
    const objections = typed.length ? typed : fromSector ? v.objections.slice(0, 3).map((o) => d.cap(o.objection)) : [];
    // ---- the answers ----
    const actx = {
        P, kind: product.kind, caps: product.caps, alts, pains: [], claims: outClaims, outcomes: outs.flatMap((o) => (o.subs.length ? o.subs : [o.text])), model: ctx.model, voice: 'champion',
        sectorObjections: v?.objections, sectorName: v?.name, budget: bud, seen: {},
    };
    const answers = objections.map((o) => ({ o, a: (0, rw_kit_ts_1.answerObjection)(o, actx) }));
    (0, rw_kit_ts_1.dedupeAnswers)(answers.map((x) => x.a));
    // ---- pieces of text ----
    // the parts closest to the points are chosen by the value points and the objections; what the buyer has today (the alternatives) is not a reason to call a part close, and when nothing matches no part is called close
    const relOf = (text) => product.caps.filter((c) => (0, rw_kit_ts_1.overlap)(`${c.name} ${c.desc}`, text, (0, rw_kit_ts_1.wordsOf)(P, false)) > 0).slice(0, 3);
    const rel = relOf(`${keyValuePoints} ${knownObjections}`);
    const kind = product.kind;
    const kindSentence = !kind || (0, rw_kit_ts_1.wordsOf)(kind, false).every((w) => (0, rw_kit_ts_1.wordsOf)(P, false).includes(w)) ? '' : /^(?:a|an|the)\s/i.test(kind) ? `${(0, rw_kit_ts_1.upFirst)(P)} is ${kind.replace(/^(?:a|an|the)\s+/i, (m) => m.toLowerCase())}.` : /^[a-z]/.test(kind) ? `${(0, rw_kit_ts_1.upFirst)(P)} is ${(0, dealtext_ts_1.aAn)(kind)}.` : `${(0, rw_kit_ts_1.upFirst)(P)} is described as ${kind}.`;
    const partsSentence = product.caps.length >= 2 ? `It covers ${(0, dealtext_ts_1.joinList)(product.caps.slice(0, 8).map(rw_kit_ts_1.capText))}.${rel.length && rel.length < product.caps.length ? ` The ${rel.length === 1 ? 'part' : 'parts'} closest to our points ${rel.length === 1 ? 'is' : 'are'} ${(0, dealtext_ts_1.joinList)(rel.map((c) => c.name))}.` : ''}` : '';
    const overview = [kindSentence || (brief.name ? `We are looking at ${P}.` : ''), partsSentence].filter(Boolean).join(' ');
    const stepsAll = d.steps(v, modelKey).slice(0, 4).map(own);
    // a case whose value points are about modernising starts with the first application to modernise, not with the design of the service levels
    const modernising = /\bmoderni[sz]\w*|\bmigrat\w*|\blegacy\b|technical debt/i.test(outs.map((o) => o.text).join(' '));
    const steps = modernising && (ctx.model === 'services' || /\bengineering services firm\b/i.test(yourSolution)) && /service levels?|sla\b/i.test(stepsAll[0] || '') ? [`agree the first application or workload to modernise, the measure that shows it worked, and the scope of the service`, ...stepsAll.slice(1)] : stepsAll;
    const stepFirst = low(steps[0] || 'agree the scope, the owners and the measure');
    const stepLast = low(steps[steps.length - 1] || 'review the result and decide the wider rollout');
    const askLine = `${canRecommend ? `approve ${P} at ${bud}` : `validate the business case for ${P}`} and the first step: ${stepFirst}`;
    const aim = outs[0] ? low(outs[0].head) : '';
    const claimNote = claimy ? `A figure with a label in brackets comes from the vendor's own pages or stories, as labelled. It is not measured at our company.` : '';
    const suppliedReturn = [...outs.filter(o => !o.label).map(o => o.text), ...(0, dealtext_ts_1.splitTopLevel)(budgetContext, /[;\n]/)]
        .flatMap(dealtext_ts_1.sentences).find(text => RETURN_FIGURE.test(text));
    const quotedReturn = outs.find(o => o.label && RETURN_FIGURE.test(o.text));
    const returnLine = suppliedReturn
        ? `Return as supplied: ${suppliedReturn.replace(/(?:\\?\.)+$/, '')}. Confirm the source, period and cost basis with finance.`
        : annualValue && priceValue
            ? `From the figures given: ${annualValue.raw} a year, against a price of ${priceValue.raw}. Confirm both are for the same period and in the same currency, then work out the return.`
            : annualValue
                ? `From the figures given: ${annualValue.raw} a year; a price is needed for a return.`
                : quotedReturn
                    ? `The only return stated is the vendor's figure, "${(quotedReturn.text.match(/\d[\d,.]*\s*%?\s*(?:ROI|return on investment|payback[^,;]*|return[^,;]*)/i) || [(0, dealtext_ts_1.clip)(quotedReturn.text.replace(/[.]+$/, ''), 90)])[0].trim()}"; it is the vendor's figure and was not measured at our company, so no return of our own is stated here. Work out the return from our own cost figures and add it.`
                    : `No return figure is stated here, because none was given. Work out the return from our own cost figures and add it.`;
    const outBullets = outs.map((o) => `- ${(0, rw_kit_ts_1.upFirst)(o.subs.length ? o.head : o.text)}${o.label ? ` (${o.label})` : ''}${o.subs.length && o.note ? ` (${o.note})` : ''}${o.subs.length ? `:\n${o.subs.map((x) => `  - ${(0, rw_kit_ts_1.upFirst)(x)}`).join('\n')}` : ''}`).join('\n');
    const altList = alts.length > 1 && alts.some((a) => /,|\band\b/i.test(a)) ? alts.join('; ') : (0, dealtext_ts_1.joinList)(alts);
    const altsSentence = alts.length ? `The alternatives we looked at are ${altList}.` : '';
    const stake = wins ? `Not for the reader. Your own stake, as you put it: "${say(wins)}".` : '';
    const head = (title) => `# ${title}`;
    const memoLines = (subject) => [subject, `To: ${target}`, fromLine ? `From: ${fromLine}` : ''].filter(Boolean).join('\n');
    const qa = (full = true) => answers.map((x) => `### ${x.o}\n\n${x.a.say}${full && x.a.sector && v ? `\n\nUsual answer in ${v.name}: ${x.a.sector}` : ''}`).join('\n\n');
    const sectorRisks = v ? v.objections.filter((o) => !answers.some((x) => x.a.sector === o.response)).slice(0, 3) : [];
    const FACT_KINDS = new Set(['define', 'billing', 'planchoice']);
    const factAnswers = answers.filter((x) => FACT_KINDS.has(x.a.kind) || (x.a.kind === 'terms' && /\bcarry over\b/.test(x.a.say)));
    const riskBlock = () => {
        const settled = new Set();
        const risksSeen = new Set();
        return [
            // questions whose answer is a fact still to get (what a credit is, whether it expires, how billing works) are one risk, not one risk for each: the facts are listed in the checklist at the end
            ...(factAnswers.length ? [`### Risk: figures and terms not yet in hand\n\nThe inputs do not give the facts behind ${(0, dealtext_ts_1.joinList)(factAnswers.map((x) => `"${x.o.replace(/[?]+$/, '')}"`))}. Until they are in hand, no figure or term on these should be quoted from this note; the list at the end says what to get.`] : []),
            ...answers.filter((x) => !factAnswers.includes(x)).map((x) => {
                const chk = lcCheck(x.a.check);
                const settle = settled.has(chk) ? '' : ` To settle it, confirm: ${chk}.`;
                settled.add(chk);
                const risk = risksSeen.has(x.a.risk) ? '' : x.a.risk;
                risksSeen.add(x.a.risk);
                return `### Risk: ${x.o.replace(/[?]+$/, '')}\n\n${`${risk}${settle}`.trim() || 'Covered by the risk above.'}${x.a.sector && v ? `\n\nHow this sector usually covers it: ${x.a.sector}` : ''}`;
            }),
            ...sectorRisks.map((o) => `### Risk usual in ${v.name}: ${d.cap(o.objection)}\n\nHow it is usually covered: ${o.response}`),
        ].join('\n\n');
    };
    const plural = /s$/i.test(target.trim().split(/\s+/).pop() || '') && !/(?:ss|us|is|ics)$/i.test(target.trim());
    const readerNotes = [
        `### About the reader`,
        targetGiven ? `Owner: the champion with ${d.cap(target)}. Before forwarding this case for ${P}, ask which acceptance condition ${target} will check and obtain the source record. Check: the forwarded brief names that condition, its evidence and the person who can approve it.` : '',
        v ? `In ${v.name} the case is usually judged on ${(0, dealtext_ts_1.joinList)(v.metrics.slice(0, 4))}.` : '',
        v ? d.sectorNotes(v, 'committee') : '',
    ].filter(Boolean).join('\n\n');
    const checks = answers.length ? `## Before you forward this\n\n${answers.map((x) => `- "${say(x.o.replace(/[?]+$/, ''))}": ${x.a.check}.`).join('\n')}` : '';
    // ---- what was not given, once ----
    const sharpen = [];
    if (!championName)
        sharpen.push('champion name (it would sign the asset)');
    if (!championRole)
        sharpen.push('champion role (it would fill the From line and the voice of the asset)');
    if (!targetGiven)
        sharpen.push('target stakeholder (it would set who the asset is written for; now it is written for leadership)');
    else if (sameRole)
        sharpen.push(`target stakeholder (it would change the To line and the reader notes: it now names the same role as champion role, ${championRole}, so name the person above the champion who must approve)`);
    if (!outs.length)
        sharpen.push('key value points (it would state what the reader should expect; now no outcome is stated)');
    if (!typed.length)
        sharpen.push(fromSector ? `known objections (it would replace the usual questions of ${v.name} with the ones you expect)` : 'known objections (it would add an answer to each; none is answered now)');
    if (!alts.length)
        sharpen.push('competitive context (it would name the alternatives and the way of working today)');
    if (!approvedAmount)
        sharpen.push('approved amount and decision authority in the budget context (it would allow a purchase recommendation after the value case is validated)');
    if (!urg)
        sharpen.push('urgency drivers (it would give a reason to act now and a date; now none is set)');
    if (!wins)
        sharpen.push('champion wins (it would add your own stake as a note to you; now there is none)');
    if (product.caps.length < 2)
        sharpen.push('your solution (list the parts of the product with a few words on what each does; it would let the answers point to the part that fits each question)');
    const sharpenLine = sharpen.length ? `To sharpen this, give: ${sharpen.join('; ')}.` : '';
    const assets = {
        executive_brief: () => [
            head(`Executive Brief for ${d.cap(target)}`),
            `${memoLines(`Re: Recommendation on ${P}`)}`,
            `## Recommendation\n\nI ${request} ${P}.${bud ? ` The cost is ${bud}.` : ''}${urg ? ` The timing: ${urg}.` : ''}`,
            overview ? `## What it is\n\n${overview}` : '',
            outs.length ? `## What we expect to get\n\n${outBullets}${claimNote ? `\n\n${claimNote}` : ''}` : '',
            alts.length ? `## What else we looked at\n\n${altsSentence}${aim ? ` I ${canRecommend ? 'recommend' : 'propose evaluating'} ${P}; the point that decides it is ${aim}.` : ''}` : '',
            bud || annualValue || suppliedReturn || quotedReturn ? `## What it costs\n\n${bud ? `${bud}. ` : ''}${returnLine}` : '',
            answers.length ? `## Questions you may have\n\n${qa(false)}` : "",
            `## Decision requested\n\nI am asking you to ${askLine}.`,
            stake, readerNotes, checks,
        ].filter(Boolean).join('\n\n'),
        internal_business_case: () => [
            head('Internal Business Case'),
            memoLines(`Subject: Business case for ${P}`),
            `I ${request} ${P}${bud ? `, at ${bud}` : ''}.${aim ? ` The aim: ${aim}.` : ''}${urg ? ` The timing: ${urg}.` : ''} The rest of this note says what it is, what we expect to get, what it costs, what could go wrong and how I would start.`,
            alts.length ? `## Where we are today\n\n${alts.length > 1 ? `The options in front of us are ${altList}.` : `The option in front of us is ${altList}.`}${aim ? ` What we want instead: ${aim}.` : ''}` : '',
            `## What we propose\n\n${overview || `We are proposing ${P}.`}`,
            outs.length ? `## What we expect to get\n\n${outBullets}${claimNote ? `\n\n${claimNote}` : ''}` : '',
            `## What it costs\n\n${bud ? `${bud}. ` : 'No price has been given yet. '}${returnLine}`,
            answers.length ? `## Questions I expect, and my answers\n\n${qa(true)}` : '',
            answers.length || sectorRisks.length ? `## Risks\n\n${riskBlock()}` : '',
            urg ? `## Why now\n\n${d.cap(urg)}.` : '',
            `## Next steps\n\n1. ${d.cap(askLine)}.\n2. ${d.cap(low(steps[1] || stepFirst))}.\n3. ${d.cap(stepLast)}.`,
            checks, stake, readerNotes,
        ].filter(Boolean).join('\n\n'),
        objection_responses: () => [
            head('Objection Response Guide'),
            `For: ${who || 'the champion'}\nSituation: selling ${P} inside the company${targetGiven ? `, to ${target}` : ''}`,
            outs.length ? `## What the answers rest on\n\n${outBullets}${claimNote ? `\n\n${claimNote}` : ''}` : '',
            answers.length ? `## Answers to say\n\n${answers.map((x) => `### ${x.o}\n\nSay: "${say(x.a.say)}"\nIf they push: "${say((0, rw_kit_ts_1.youify)(x.a.ask))}"\nConfirm before you say it: ${x.a.check}.${x.a.sector && v ? `\nUsual answer in ${v.name}, not for saying aloud: ${x.a.sector}` : ''}`).join('\n\n')}` : '',
            urg && !answers.some((x) => x.a.kind === 'timing') ? `### This can wait\n\nSay: "It can wait only if we accept this: ${say(urg)}. If we wait, that is the date we are choosing to miss."` : '',
            outs.length ? `## If the room drifts\n\nSay: "Whatever we decide on the details, what we are buying is ${say((0, dealtext_ts_1.joinList)(outs.map((o) => low(o.head))))}${bud ? `, for ${say(bud)}` : ''}.${alts.length ? ` ${say(altsSentence)}` : ''}"` : bud ? `## If the room drifts\n\nSay: "The figure we have is ${say(bud)}."` : '',
            stake, readerNotes,
        ].filter(Boolean).join('\n\n'),
        presentation_talking_points: () => [
            head('Presentation Talking Points'),
            `For: ${who || 'the champion'}, presenting to ${target}\nTopic: ${P}`,
            `## Opening (2 minutes)\n\nSay: "I am here to ask for a decision on ${say(P)}.${aim ? ` The aim: ${say(aim)}.` : ''}"\n\nSay: "In the next 15 minutes: where we are today, what ${say(P)} is, what we expect to get, what it costs and what I am asking you to decide."`,
            `## Where we are today (3 minutes)\n\n${alts.length ? `Say: "${say(altsSentence)}"` : `Say: "I will tell you what we use today."`}\n\n${v ? `Say: "A decision like this is judged on ${say((0, dealtext_ts_1.joinList)(v.metrics.slice(0, 3)))}. I will put our own numbers against each."` : `Say: "I will put our own numbers against what we do today."`}`,
            `## What ${P} is (4 minutes)\n\n${overview ? `Say: "${say(overview)}"` : `Say: "We are looking at ${say(P)}."`}\n\n${outs.map((o, i) => `Say: "${i === 0 ? 'What we expect to get: ' : i === outs.length - 1 && outs.length > 1 ? 'And ' : 'Then '}${say(low(o.text))}${o.label ? ` (${say(o.label)})` : ''}."`).join('\n\n')}${claimNote ? `\n\nSay: "${say(claimNote)}"` : ''}`,
            `## What it costs (4 minutes)\n\n${bud ? `Say: "The figure we have is ${say(bud)}."` : `Say: "No price has been given to me, so I will bring the full price in writing."`}\n\nNote: ${returnLine}`,
            `## The decision (2 minutes)\n\nSay: "I recommend that we go ahead with ${say(P)}.${urg ? ` The reason to move now: ${say(urg)}.` : ''}"\n\nSay: "If you agree, the first step is to ${say(stepFirst)}, and the last is to ${say(stepLast)}."`,
            answers.length ? `## Questions to expect\n\n${answers.map((x) => `### ${x.o}\n\nSay: "${say(x.a.say)}"`).join('\n\n')}` : '',
            checks, stake,
        ].filter(Boolean).join('\n\n'),
        email_to_stakeholder: () => [
            head(`Email to ${target}`),
            `Subject: ${P}: a recommendation for your decision`,
            `Hi,`,
            `I am writing to ${canRecommend ? 'recommend' : 'request a business case review for'} ${P}${kind ? `, ${/^(?:a|an|the)\s/i.test(kind) ? low(kind) : /^[a-z]/.test(kind) ? (0, dealtext_ts_1.aAn)(kind) : `described as ${kind}`}` : ''}${bud ? `, at ${bud}` : ''}.${urg ? ` The timing matters: ${urg}.` : ''}`,
            outs.length ? `What we expect to get:\n${outBullets}${claimNote ? `\n\n${claimNote}` : ''}` : '',
            alts.length ? `${altsSentence}${aim ? ` I ${canRecommend ? 'recommend' : 'propose evaluating'} ${P}; the point that decides it is ${aim}.` : ''}` : '',
            answers.length ? `Questions I expect, with short answers:\n${answers.map((x) => `- ${x.o} ${x.a.say.split(/(?<=[.?!])\s+(?=[A-Z])/)[0]}`).join('\n')}` : '',
            `Could we take 15 minutes to go through it? I would ask you to ${askLine}.`,
            `Thanks,${sign ? `\n${sign}${championName && championRole ? `\n${championRole}` : ''}` : ''}`,
            `## Short version\n\nHi,\n\nI ${canRecommend ? 'recommend' : 'propose evaluating'} ${P}${bud ? `, at ${bud}` : ''}.${aim ? ` The aim: ${aim}.` : ''} Could I have 15 minutes with you?${urg ? ` The timing: ${urg}.` : ''}${sign ? `\n\n${sign}` : ''}`,
            checks, stake,
        ].filter(Boolean).join('\n\n'),
        roi_one_pager: () => [
            head(`ROI One-Pager: ${P}`),
            `Prepared for ${target}${who ? ` by ${who}` : ''}`,
            `## The problem\n\n${alts.length ? `Today we are working with, or weighing, ${altList}.` : 'No current way of working was given, so none is described.'}${aim ? ` What we want instead: ${aim}.` : ''}`,
            `## The proposal\n\n${overview || `We propose ${P}.`}`,
            outs.length ? `## What we expect\n\n${outBullets}${claimNote ? `\n\n${claimNote}` : ''}` : '',
            `## Investment\n\n${bud || 'No price has been given yet.'}`,
            `## Return\n\n${returnLine}`,
            urg ? `## Why now\n\n${d.cap(urg)}.` : '',
            answers.length ? `## Questions to settle first\n\n${answers.map((x) => `- ${x.o} ${x.a.say.split(/(?<=[.?!])\s+(?=[A-Z])/)[0]}`).join('\n')}` : '',
            `## The ask\n\n${d.cap(askLine)}.`,
            `Contact: ${who || 'the champion'}`,
            checks, stake,
        ].filter(Boolean).join('\n\n'),
        competitive_comparison: () => [
            head('Competitive Comparison'),
            `${P} against the alternatives\nPrepared for: ${target}${who ? `\nBy: ${who}` : ''}`,
            `## Summary\n\n${alts.length ? `${altsSentence} ` : 'No alternative was named, so none is compared. '}${aim ? `I ${canRecommend ? 'recommend' : 'propose evaluating'} ${P}; the point that decides it is ${aim}.` : `I ${canRecommend ? 'recommend' : 'propose evaluating'} ${P}.`}`,
            alts.length ? `## How each option stands\n\n${(() => {
                const pool = outs.filter((o) => !o.label && !(0, rw_kit_ts_1.isStat)(o.text)).length ? outs.filter((o) => !o.label && !(0, rw_kit_ts_1.isStat)(o.text)) : outs;
                const used = new Set();
                const blocks = alts.map((a, i) => {
                    const hit = pool.filter((o) => !used.has(o)).sort((x, y) => (0, rw_kit_ts_1.overlap)(a, y.text, (0, rw_kit_ts_1.wordsOf)(P, false)) - (0, rw_kit_ts_1.overlap)(a, x.text, (0, rw_kit_ts_1.wordsOf)(P, false)))[0] || pool[i % Math.max(1, pool.length)];
                    if (hit)
                        used.add(hit);
                    const part = product.caps.find((c) => (0, rw_kit_ts_1.overlap)(`${c.name} ${c.desc}`, a, (0, rw_kit_ts_1.wordsOf)(P, false)) > 0);
                    return `### Option ${i + 1}: ${a}\n\nAs we have it, this option is ${a}.${hit ? `\n\nOn ${P}'s side: ${low(hit.head)}${part ? `, through ${(0, rw_kit_ts_1.capText)(part)}` : ''}. The test: ask this option to show ${low(hit.head)} on our own work.` : `\n\nAsk this option to run one case of ours, and compare.`}`;
                });
                return `${blocks.join('\n\n')}\n\nAll we have on each option is its description, so nothing else is claimed about it. Confirm what each one does today from its own documentation or a quote we hold, not from memory.`;
            })()}` : '',
            `## ${P}\n\n${overview || `We are looking at ${P}.`}${outs.length ? `\n\n${outBullets}${claimNote ? `\n\n${claimNote}` : ''}` : ''}${bud ? `\n\nCost: ${bud}.` : ''}`,
            answers.length ? `## Questions to put to every option\n\n${answers.map((x) => `- ${x.o}`).join('\n')}` : '',
            urg ? `## Timing\n\n${d.cap(urg)}.` : '',
            stake,
        ].filter(Boolean).join('\n\n'),
        risk_assessment: () => [
            head(`Risk Assessment: ${P}`),
            `For: ${target}${who ? `\nBy: ${who}` : ''}`,
            `Likelihood and impact are not rated here: set them from our own assessment.`,
            `## Summary\n\nThis assessment covers the risks raised against ${P} and how each one is covered.${outs.length ? ` The investment is meant to deliver:\n\n${outBullets}${claimNote ? `\n\n${claimNote}` : ''}` : ''}`,
            answers.length || sectorRisks.length ? `## The risks\n\n${(() => {
                const settled = new Set(), risksSeen = new Set();
                return [
                    ...answers.map((x) => {
                        const chk = lcCheck(x.a.check);
                        const settle = settled.has(chk) ? '' : `\n\nTo settle it, confirm: ${chk}.`;
                        settled.add(chk);
                        const risk = risksSeen.has(x.a.risk) ? 'The same kind of risk as one above, on a different point.' : x.a.risk;
                        risksSeen.add(x.a.risk);
                        return `### ${x.o}\n\nWhat it means here: ${risk}\n\nHow we cover it: ${x.a.say}${settle}${x.a.sector && v ? `\n\nHow this sector usually covers it: ${x.a.sector}` : ''}`;
                    }),
                    ...sectorRisks.map((o) => `### Risk usual in ${v.name}: ${d.cap(o.objection)}\n\nHow it is usually covered: ${o.response}`),
                ].join('\n\n');
            })()}` : '',
            `## The risk of doing nothing\n\n${alts.length ? `The options in front of us today are ${altList}. ` : ''}${v ? `The numbers to put against staying as we are: ${(0, dealtext_ts_1.joinList)(v.metrics.slice(0, 3))}.` : ''}${urg ? ` The timing: ${urg}.` : ''}`,
            `## Conclusion\n\nI ${request} ${P}${answers.length ? `, on the condition that the pilot settles the points above` : ''}.${bud ? ` The cost is ${bud}.` : ''}`,
            stake,
        ].filter(Boolean).join('\n\n'),
    };
    const body0 = (assets[assetType] || assets.executive_brief)();
    // the name as typed is written once, under the title, when the text calls the product by a shorter name
    const body = nameTyped && nameTyped !== P && P !== 'the solution' ? body0.replace(/^(#[^\n]*)/, `$1\n\nThe seller's description opens with "${nameTyped}"; this note calls it ${P}.`) : body0;
    const familyKnown = (0, dealtext_ts_2.familyOf)(target, investment) !== 'other';
    void familyKnown;
    void dealtext_ts_1.clip;
    return `${body}\n\n${budgetReview}\n\n${sharpenLine ? `${sharpenLine}\n\n` : ''}${d.footer}`.replace(/\n{4,}/g, '\n\n\n');
}
//# sourceMappingURL=rw-champion.js.map