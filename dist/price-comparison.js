"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QUOTED_AMOUNT = void 0;
exports.rivalQuoteFromLeverage = rivalQuoteFromLeverage;
exports.readPriceComparison = readPriceComparison;
// A free-text percentage is not a price gap unless its own clause compares prices.
// Unknown or mixed quote bases stay unknown; the frozen deal_value field has no period.
const dealtext_ts_1 = require("./dealtext.js");
const text_signals_ts_1 = require("./text-signals.js");
exports.QUOTED_AMOUNT = /(?:[$€£₹]|\b(?:USD|EUR|GBP|INR|AUD|CAD|SGD|AED|SAR|JPY))\s*\d|\b\d[\d,.]*\s*(?:cents?|pence|dollars?|euros?|pounds?|rupees?)\b/i;
const RIVAL = /\b(?:competitor|rival|incumbent|alternative vendor|another (?:vendor|supplier|provider))\b/i;
const QUOTE = /\bquote[sd]?\b/i;
const QUOTE_LABEL = String.raw `(?:(?:signed|written|current|annual|yearly|monthly)\s+)*quote`;
const NAMED_VENDOR = String.raw `[\p{L}\p{N}][\p{L}\p{N}.&'’-]*(?:\s+[\p{L}\p{N}][\p{L}\p{N}.&'’-]*){0,4}`;
const QUOTE_PRICE = new RegExp(String.raw `(?:${RIVAL.source}(?:['’]s)?\s+(?:${QUOTE_LABEL}(?:\s+from\s+${NAMED_VENDOR})?\s*(?::|\s(?:of|at|for|was|is))\s*|quoted\s+)|${QUOTE_LABEL}\s+from\s+(?:the\s+)?${RIVAL.source}\s+(?:of|at|for|was|is)\s+)(?:${exports.QUOTED_AMOUNT.source})`, 'iu');
const NON_DEAL_PRICE = /\b(?:catalogu?e|rate card|list pric(?:e|ing)|price (?:sheet|list)|(?:sample|example|illustrative|indicative|hypothetical) (?:quote|pric(?:e|ing)|rate|proposal|estimate)|(?:as|for) (?:an? )?(?:example|illustration|demonstration)|(?:for|on) (?:an? |the )?(?:another|different|previous|prior) (?:deal|account|project|renewal|contract))\b/i;
const NON_DEAL_REFERENCE = /^(?:that|this|it|(?:that|this|the) (?:amount|price|quote|figure))\s+(?:is|was|comes? from|came from|appears? in)\b/i;
const ILLUSTRATIVE_REFERENCE = /\b(?:(?:just |only )?(?:an? (?:illustration|example|sample)|illustrative|hypothetical|indicative only))\b/i;
function rivalQuoteFromLeverage(value) {
    if (typeof value !== 'string')
        return '';
    // A denial elsewhere in the notes makes an otherwise priced quote ambiguous.
    if ((0, text_signals_ts_1.readSignal)(value, QUOTE).state !== 'affirmed')
        return '';
    const notes = (0, dealtext_ts_1.splitTopLevel)(value, /[;\n]/).flatMap(dealtext_ts_1.sentences);
    if (notes.some(text => NON_DEAL_REFERENCE.test(text) && (NON_DEAL_PRICE.test(text) || ILLUSTRATIVE_REFERENCE.test(text))))
        return '';
    const quotes = notes.filter(text => QUOTE_PRICE.test(text) && !text.includes('?') && !uncertainty.test(text) && !NON_DEAL_PRICE.test(text)
        && (0, text_signals_ts_1.readSignal)(text, QUOTE).state === 'affirmed');
    // Keep discovery attached to one quote. With several amounts, this field
    // cannot reliably distinguish prices, comparison budgets or cost components.
    if (quotes.some(quote => quote.match(new RegExp(exports.QUOTED_AMOUNT.source, 'gi'))?.length !== 1))
        return '';
    return quotes.length === 1 ? quotes[0] : '';
}
const unknown = () => ({ direction: 'unclear', percent: null, annualGap: null });
const operational = /\b(?:handoff|escalation|uptime|downtime|availability|accuracy|conversion|retention|churn|margin|quality|utili[sz]ation|adoption|resolution|success|failure|error|win|latency|speed|discount|commission|interest|tax)\b/i;
const component = /\b(?:setup|set-up|implementation|installation|onboarding|one-time|one time|upfront|deposit)\b/i;
const uncertainty = /\b(?:not confirmed|unconfirmed|unverified|unknown|unclear|cannot confirm|can't confirm|not sure|might|may be|could be|alleged\w*|if|assuming|suppose)\b/i;
const moneySubject = /\b(?:quote[sd]?|price|pricing|costs?|fees?|rate)\b/i;
const bareCompetitor = /^\s*(?:(?:our|your|the)\s+)?(?:competitor|rival|incumbent)(?:\s+(?:is|was|are))?(?:\s+(?:about|approximately|roughly|around))?\s*$/i;
const inverse = /^\s*(?:our|your|my)\s+(?:(?:annual|yearly|monthly|total|all-in)\s+)*(?:price|quote|cost|fee|rate)\b/i;
const lower = /^(?:cheaper|lower|below|less)/i;
const historical = /\b(?:old|previous|prior|historical|last year|last month)\b/i;
const foreignBase = /\bthan\s+(?!(?:ours|us|our|yours|you|your)\b)/i;
const relation = 'cheaper|lower|below|less expensive|less(?: than)?|higher|above|more expensive|more(?: than)?';
function readPriceComparison(text, dealValue) {
    if (!text.trim() || uncertainty.test(text) || text.includes('?'))
        return unknown();
    const found = [];
    // Keep decimal prices intact. Clauses avoid binding one metric to another sentence.
    for (const clause of text.split(/[;\n]|[.!](?:\s|$)/).map(s => s.trim()).filter(Boolean)) {
        if (component.test(clause) || inverse.test(clause) || historical.test(clause) || foreignBase.test(clause) || /\b(?:not|never|neither)\b/i.test(clause))
            continue;
        const periods = [...clause.matchAll(/\b(annual|yearly|monthly|weekly|daily)\b/gi)].map(m => /annual|yearly/i.test(m[1]) ? 'annual' : m[1].toLowerCase());
        if (new Set(periods).size > 1)
            continue;
        const matches = [
            ...[...clause.matchAll(new RegExp('(\\d+(?:\\.\\d+)?)\\s*%\\s*(' + relation + ')', 'gi'))].map(m => ({ index: m.index, text: m[0], amount: m[1], relation: m[2] })),
            ...[...clause.matchAll(new RegExp('\\b(' + relation + ')\\s+by\\s+(\\d+(?:\\.\\d+)?)\\s*%', 'gi'))].map(m => ({ index: m.index, text: m[0], amount: m[2], relation: m[1] })),
        ];
        for (const m of matches) {
            const before = clause.slice(0, m.index), after = clause.slice(m.index + m.text.length);
            if (operational.test(before))
                continue;
            if (!moneySubject.test(before) && !bareCompetitor.test(before) && !/^\s*(?:about|approximately|roughly|around)?\s*$/i.test(before))
                continue;
            // A following metric or another comparator is not the seller's current quote.
            if (after.trim() && !/^\s*(?:(?:than\s+)?(?:ours|us|our|yours|you|your)\b|[,.:]|for\s+(?:the\s+)?same\b)/i.test(after))
                continue;
            if (/[-\d]\s*$/.test(before) || /\b(?:between|from)\b/i.test(before))
                continue;
            const percent = Number(m.amount), direction = lower.test(m.relation) ? 'lower' : 'higher';
            if (!Number.isFinite(percent) || percent <= 0 || (direction === 'lower' && percent > 100))
                continue;
            // Annual arithmetic requires the stated comparator to identify our annual
            // amount, equal to deal_value, and the same scope. A term total is insufficient.
            const ownAnnual = after.match(/^\s*(?:than\s+)?(?:our|your)\s+(?:annual|yearly)\s+(?:price|quote|fee|cost|total)\s+(?:of\s+|is\s+)?(?:USD\s*|\$)([\d,]+(?:\.\d+)?)/i);
            const annualAmount = ownAnnual ? Number(ownAnnual[1].replace(/,/g, '')) : NaN;
            const annualBasis = /\b(?:annual|yearly)\b/i.test(before) && !/\b(?:monthly|weekly|daily|per minute|per seat|per user|except|excludes?|excluding|different)\b/i.test(clause) && /\bsame\s+scope\b/i.test(clause) && annualAmount === dealValue && dealValue > 0;
            found.push({ direction, percent, annualGap: annualBasis ? dealValue * percent / 100 : null });
        }
        if (!matches.length && !operational.test(clause) && !/%/.test(clause)) {
            const relations = [...clause.matchAll(/\b(cheaper|lower|below|less expensive|higher|above|more expensive)\b/gi)];
            if (relations.length === 1) {
                const m = relations[0], before = clause.slice(0, m.index), after = clause.slice(m.index + m[0].length);
                const quoteSubject = moneySubject.test(before) || bareCompetitor.test(before);
                const ownBase = !after.trim() || /^\s*(?:(?:than\s+)?(?:ours|us|our|yours|you|your)\b|[,.:]|for\s+(?:the\s+)?same\b)/i.test(after);
                if (quoteSubject && ownBase)
                    found.push({ direction: lower.test(m[1]) ? 'lower' : 'higher', percent: null, annualGap: null });
            }
        }
    }
    if (!found.length)
        return unknown();
    const first = found[0];
    if (found.some(x => x.direction !== first.direction || x.percent !== first.percent || x.annualGap !== first.annualGap))
        return unknown();
    return first;
}
//# sourceMappingURL=price-comparison.js.map