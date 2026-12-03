"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RATE_PAIRS = exports.rateKey = exports.SELLER_SCOPE_DECLINE = exports.WORKBENCH_ROUTES = exports.STAGE_NAMES = exports.STAGES = void 0;
exports.redactContacts = redactContacts;
exports.caseInput = caseInput;
exports.consumerOnlySeller = consumerOnlySeller;
exports.intake = intake;
exports.resolveChips = resolveChips;
const roi_funding_ts_1 = require("./roi-funding.js");
const roi_funding_chat_ts_1 = require("./roi-funding-chat.js");
const roi_scope_ts_1 = require("./roi-scope.js");
exports.STAGES = ['leads', 'meetings', 'demos', 'signups', 'sqls', 'opportunities', 'customers'];
exports.STAGE_NAMES = {
    leads: 'leads', meetings: 'first meetings', demos: 'demos', signups: 'sign ups',
    sqls: 'SQLs', opportunities: 'opportunities', customers: 'customers',
};
exports.WORKBENCH_ROUTES = {
    booking: 'https://calendly.com/shashwat-gtmhelix/45min',
    abm: 'https://icp-intelligence.gtmhelix.com/tools/account-prioritization/',
    events: 'https://tools.gtmhelix.com/plugins/b2b-events-pr-and-launches/',
    paid: 'https://helix-scale-paid-check.shashwat-helix-gtm.chatgpt.site/',
};
const AMOUNT = String.raw `(?:Rs\.?|INR|₹|S\$|SGD|AED|USD|GBP|EUR|\$|£|€)\s*-?\d[\d,]*(?:\.\d+)?(?:\s*(?:lakhs?|crores?|million|billion|thousand|[km])\b)?`;
const MONEY = String.raw `(?:${AMOUNT}|-?\d[\d,]*(?:\.\d+)?\s*(?:lakhs?|crores?)\b)`;
const NUMBER_WORDS = Object.fromEntries('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ').map((word, index) => [word, index]));
const QUANTITY = String.raw `(?:-?\d[\d,]*(?:\.\d+)?|${Object.keys(NUMBER_WORDS).join('|')})`;
const STAGE_PATTERNS = {
    leads: 'leads?', meetings: '(?:first |sales )?meetings?', demos: 'demos?',
    signups: 'sign[ -]?ups?|trials?', sqls: 'SQLs?|sales qualified leads?',
    opportunities: 'opportunities|opportunity|opps?', customers: 'customers?|logos?|clients?|deals?|wins?',
};
const NEGATED = /\b(?:not|never|excluding|instead of|rather than)\s*(?:about\s*)?(?:\w+\s+){0,2}$/i;
const REVENUE_BASIS = ['annual', 'first 12 months', 'monthly'];
const PERIOD_NAME = String.raw `(?:first (?:year|12 months)|annual(?:ly)?|yearly|(?:per|a) year|monthly|(?:per|a) month|ACV|ARR per (?:new )?customer)\b`;
const REVENUE_PERIOD = String.raw `(?:(?:in (?:its|their|the) )?${PERIOD_NAME}|\s*/\s*(?:year|yr|month|mo)\b)`;
const PERIOD_WORDS = new RegExp(String.raw `\b(${PERIOD_NAME})|/\s*(year|yr|month|mo)\b`, 'gi');
const PERIOD_LABEL = /\brevenue (?:period|basis)\s*[:=]\s*([^;.!?\n]*)/gi;
const PERIOD_DECLARATION = new RegExp(String.raw `^\s*${PERIOD_NAME}(?:\s*(?:,|/|\bor\b|\band\b)\s*${PERIOD_NAME})*\s*$`, 'i');
const CONSUMER_AUDIENCE = String.raw `(?:(?:(?:end|individual) )?consumers?|(?:private )?(?:individuals?|households?)|families|B2C|D2C)`;
const BUSINESS_AUDIENCE = String.raw `(?:(?:B2B|business|commercial|corporate|enterprise) (?:customers?|clients?|buyers?|accounts?)|B2B|businesses|companies|organi[sz]ations|enterprises)`;
const SELLER_SUBJECT = String.raw `(?:we|i|(?:our|my) (?:business|company|firm|service|team))`;
const CONSUMER_ONLY = new RegExp(String.raw `\b(?:(?:B2C|D2C|consumer)[ -]only|(?:only|exclusively)\s+(?:sell(?:s|ing)?\s+(?:\S+\s+){0,6}?to\s+|serve(?:s|ing)?\s+|to\s+)?${CONSUMER_AUDIENCE}|${CONSUMER_AUDIENCE}\s+(?:only|exclusively))\b`, 'i');
const SELLER_CONSUMER_SALES = new RegExp(String.raw `\b${SELLER_SUBJECT}\s+(?:(?:sells?|offers?|provides?|delivers?)\b.{0,100}?\bto|serves?)\s+${CONSUMER_AUDIENCE}\b`, 'i');
const NO_BUSINESS_CUSTOMERS = new RegExp(String.raw `^(?:${SELLER_SUBJECT}\s+)?(?:(?:(?:have|has)\s+)?(?:no|zero)|(?:do(?:es)? not|don['’]t|doesn['’]t|never)\s+(?:have|serve|sell to)|(?:not|never)\s+to)\s+(?:any\s+)?${BUSINESS_AUDIENCE}\b`, 'i');
const ADDS_BUSINESS_CUSTOMERS = new RegExp(String.raw `^\s+(?:and|or)\s+(?:also\s+)?(?:sell to\s+)?${BUSINESS_AUDIENCE}\b`, 'i');
const OTHER_SELLER = /^(?:(?:a|an|the|our|my|your|their)\s+(?:prospects?|customers?|clients?|buyers?|competitors?|partners?)|they)\b/i;
const OWN_CUSTOMER_BASE = new RegExp(String.raw `^(?:our|my)\s+(?:customers|clients|buyers)\s+are\s+(?:(?:only|exclusively)\s+)?${CONSUMER_AUDIENCE}\b`, 'i');
exports.SELLER_SCOPE_DECLINE = 'This workbench is for sellers of B2B software and IT services. Add an ask for that business audience.';
const GROUP_NAMES = {
    abm: 'ABM', events: 'Events', media: 'Paid media', outbound: 'Outbound',
    marketing: 'Demand generation', agency: 'Agency proposal', content: 'Content marketing',
    search: 'Search', partner: 'Partnerships', other: 'Marketing programme',
};
const safeString = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {};
function redactContacts(text) {
    return text.normalize('NFKC')
        .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u206f\uFEFF]/g, '')
        .replace(/[\p{L}\d.!#$%&'*+/=?^_{|}~-]+@(?:[\p{L}\d-]+\.)+[\p{L}]{2,}/gu, '[email removed]')
        .replace(/(?:\b(?:phone|mobile|tel|whatsapp)\s*[:.]?\s*|\+)\d[\d ().-]{5,24}\d(?![\w,])/gi, '[phone removed]')
        .replace(/(?<![\w,])(?:\(\d{2,4}\)[ .-]?\d{3,4}[ .-]\d{3,4}|\d{3}[ .-]\d{3}[ .-]\d{4}|0\d{2} \d{4} \d{4}|0\d{4} \d{6}|\d{5} \d{5}|\d{10,15})(?!\w|,\d)/g, (contact, offset, sentence) => {
        const before = sentence.slice(Math.max(0, offset - 8), offset);
        return /(?:Rs\.?|INR|₹|S\$|SGD|AED|USD|GBP|EUR|\$|£|€)\s*$/i.test(before) ? contact : '[phone removed]';
    });
}
function caseInput(value) {
    const input = object(value);
    const question = Number(input.question);
    if (question !== 1 && question !== 2 && question !== 5)
        return undefined;
    if (!Array.isArray(input.programmes) || input.programmes.length < 1 || input.programmes.length > (question === 1 ? 3 : 1))
        return undefined;
    const programmes = input.programmes.map(object).map(p => ({
        ask: redactContacts(safeString(p.ask, 6000)),
        record: redactContacts(safeString(p.record, 6000)),
        proposal: redactContacts(safeString(p.proposal, 16000)),
    }));
    return { question, programmes };
}
function positiveMatches(text, pattern) {
    return [...text.matchAll(new RegExp(pattern, pattern.flags.replace('g', '') + 'g'))]
        .filter(match => !NEGATED.test(text.slice(Math.max(0, match.index - 25), match.index)));
}
function evidence(text, patterns, convert = value => value.trim()) {
    for (const pattern of patterns) {
        const unique = new Map(positiveMatches(text, pattern).map(match => [convert(match[1]), match[0].trim()]));
        if (unique.size > 1)
            return undefined;
        const match = [...unique][0];
        if (match)
            return { value: match[0], quote: match[1] };
    }
    return undefined;
}
const pattern = (expression) => new RegExp(expression, 'i');
const quantity = (value) => String(NUMBER_WORDS[value.toLowerCase()] ?? Number(value.replaceAll(',', '')));
const moneyToken = (value) => value.trim().replace(/,$/, '').replace(/\b(lakh|crore)s\b/gi, '$1');
function count(text, unit, qualifier = '') {
    return evidence(text, [
        pattern(String.raw `(?<![\w.,%-])(${QUANTITY})\s+${qualifier}(?:${unit})\b(?!\s+(?:pays|brings|is worth)\b)`),
        pattern(String.raw `\b(?:${unit})\s*[:=]\s*(${QUANTITY})\b`),
    ], quantity);
}
function amount(text, label) {
    return evidence(text, [pattern(String.raw `\b(?:${label})\s*(?:(?:of|is|was|came to)\s+|[:=]\s*)?(${MONEY})`)], moneyToken);
}
function revenueAmount(text, fee) {
    const perCustomer = String.raw `(?:each|per (?:new )?customer)\b`;
    const withPeriod = String.raw `(?:\s+${REVENUE_PERIOD})?`;
    const labelledPatterns = [
        pattern(String.raw `\b(?:ACV|ARR per (?:new )?customer|(?:(?:annual|monthly) )?revenue per (?:new )?customer|(?:a|one|each) (?:new )?customer pays|each pays|per customer)\s*(?:(?:of|is|about|roughly)\s+|[:=]\s*)?(${MONEY})${withPeriod}`),
        pattern(String.raw `(${MONEY})\s+${REVENUE_PERIOD}\s+${perCustomer}`),
        pattern(String.raw `(${MONEY})\s+${perCustomer}${withPeriod}`),
    ];
    const unlabelledPatterns = [pattern(String.raw `(${MONEY})\s+${REVENUE_PERIOD}`)];
    const found = evidence(text, labelledPatterns, moneyToken);
    const unlabelled = found ? undefined : evidence(text, unlabelledPatterns, moneyToken);
    const amount = found ?? unlabelled;
    if (!amount || !found && amount.value === fee?.value)
        return undefined;
    const statements = text.split(/[;!\n]|(?<!\d)\.|\.(?!\d)|\?/);
    const amountStatements = statements.flatMap(statement => {
        const amounts = [...statement.matchAll(new RegExp(MONEY, 'gi'))];
        return amounts.flatMap((entry, index) => {
            if (moneyToken(entry[0]) !== amount.value)
                return [];
            const previous = amounts[index - 1];
            const next = amounts[index + 1];
            const start = previous ? statement.lastIndexOf(',', entry.index) + 1 : 0;
            const separator = next ? statement.lastIndexOf(',', next.index) : -1;
            const end = separator > entry.index ? separator : next?.index;
            return [statement.slice(start, end)];
        });
    });
    const declarations = [...text.matchAll(PERIOD_LABEL)].map(match => match[1]);
    const uncertainPeriod = amountStatements.some(statement => [...statement.matchAll(PERIOD_WORDS)].some(match => {
        const before = statement.slice(Math.max(0, match.index - 45), match.index);
        const after = statement.slice(match.index + match[0].length);
        return NEGATED.test(before) || /\b(?:maybe|possibly|perhaps|whether|unclear|unsure|might|could|if)\b/i.test(before)
            || /^\s*(?:only if|if|depending on|subject to|\?)/i.test(after);
    }));
    if (uncertainPeriod || declarations.some(declaration => !PERIOD_DECLARATION.test(declaration))) {
        return { amount, basis: { conflict: true } };
    }
    const possible = new Map([...amountStatements, ...declarations].flatMap(statement => [...statement.matchAll(PERIOD_WORDS)].map(match => {
        const quote = match[0];
        const value = /first/i.test(quote) ? 'first 12 months' : /month|^\/\s*mo$/i.test(quote) ? 'monthly' : 'annual';
        return [value, quote];
    })));
    if (possible.size > 1)
        return { amount, basis: { conflict: true } };
    const unique = possible.size === 1 ? [...possible][0] : undefined;
    return { amount, basis: unique && { value: unique[0], quote: unique[1] } };
}
function consumerOnlySeller(text) {
    const clauses = text.replace(/"[^"\n]*"|“[^”\n]*”/g, '').split(/[,.;!?\n]+|\bbut\b/i)
        .map(clause => clause.trim()).filter(clause => !OTHER_SELLER.test(clause) || OWN_CUSTOMER_BASE.test(clause));
    const exclusive = clauses.some(clause => {
        return positiveMatches(clause, CONSUMER_ONLY).some(match => {
            const before = clause.slice(0, match.index);
            const after = clause.slice(match.index + match[0].length);
            const buyerDescription = /^(?:B2C|D2C|consumer)[ -]only\b/i.test(match[0]) &&
                (/\b(?:for|to|targeting)\s+(?:(?:the|a|an)\s+)?$/i.test(before) ||
                    /^\s+(?:prospects?|customers?|clients?|buyers?|competitors?|partners?)\b/i.test(after));
            const anotherSeller = /\b(?:who|that|which)\s+(?:only\s+)?(?:sell(?:s|ing)?|serve(?:s|ing)?)\b.{0,100}$/i.test(before);
            return !buyerDescription && !anotherSeller && !/\b(?:and|or)\s+$/i.test(before) &&
                !/\b(?:isn['’]t|aren['’]t|don['’]t|doesn['’]t|no longer)\s+(?:\w+\s+){0,2}$/i.test(before) &&
                !ADDS_BUSINESS_CUSTOMERS.test(after);
        });
    });
    if (exclusive)
        return true;
    return clauses.some(clause => SELLER_CONSUMER_SALES.test(clause)) && clauses.some(clause => {
        if (NO_BUSINESS_CUSTOMERS.test(clause))
            return true;
        return SELLER_CONSUMER_SALES.test(clause) && clause.split(/\s+and\s+/i).slice(1).some(next => NO_BUSINESS_CUSTOMERS.test(next));
    });
}
function singleAmount(text, exclude) {
    const excluded = exclude.filter(Boolean).map(item => item.value);
    const tokens = [...text.matchAll(new RegExp(MONEY, 'gi'))]
        .filter(match => !NEGATED.test(text.slice(Math.max(0, match.index - 25), match.index)))
        .map(match => moneyToken(match[0])).filter(value => !excluded.includes(value));
    return new Set(tokens).size === 1 ? { value: tokens[0], quote: tokens[0] } : undefined;
}
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const formatMonth = (value) => MONTHS.findIndex(month => month.toLowerCase() === value.toLowerCase()) + 1;
const monthPattern = MONTHS.join('|');
const CASE_PERIOD = '(?:last (?:quarter|year|month|cycle)|(?:this|next) (?:quarter|year|month)|(?:Q[1-4]|FY)\\s*20\\d\\d(?:\\s+to\\s+\\d{2,4})?|calendar 20\\d\\d)';
const duration = (text, label) => evidence(text, [
    pattern(String.raw `\b(?:${label})\s*(?:(?:is|was|of|takes?|at|in|within|by|under)\s+|[:=]\s*)?(${QUANTITY})\s+months?\b`),
], quantity);
const USAGE = /\b(?:usage (?:based|pricing|priced)|usage-based|pay as you go|credits pricing|priced by (?:use|usage|credits))\b/i;
const rateKey = (from, to) => from + 'To' + to[0].toUpperCase() + to.slice(1);
exports.rateKey = rateKey;
exports.RATE_PAIRS = exports.STAGES.flatMap((from, index) => exports.STAGES.slice(index + 1).map((to) => [from, to])).filter(([from, to]) => from === 'leads' || to === 'opportunities' || to === 'customers');
function readRate(text, from, to) {
    const title = (from === 'opportunities' && to === 'customers')
        ? String.raw `(?:win rate|(?:opportunity|opp)s?\s*(?:to|→|-to-)\s*(?:customer|win|closed won)s?)`
        : String.raw `(?:${STAGE_PATTERNS[from]})\s*(?:to|→|-to-)\s*(?:${STAGE_PATTERNS[to]})`;
    return evidence(text, [
        pattern(String.raw `\b${title}(?:\s+(?:rate|conversion))?\s*[:=]?\s*(\d+(?:\.\d+)?)\s*%`),
        pattern(String.raw `(?<![\w.])(\d+(?:\.\d+)?)\s*%\s+${title}\b`),
    ]);
}
function readProgramme(p, question) {
    const { ask, record, proposal } = p;
    const work = ask || (proposal ? 'Demand generation agency programme' : '');
    const classification = (0, roi_funding_ts_1.classifyFunding)(work);
    const standaloneEvent = /\b(?:events?)\b(?!\s*(?:logs?|streams?|processing|sourcing|bus|handlers?|telemetry)\b)/i.test(work);
    const eligible = (0, roi_scope_ts_1.roiInScope)({ your_solution: work }) || (classification.group === 'events' && standaloneEvent)
        || (question === 5 && Boolean(proposal) && /\bagency\b/i.test(work));
    const group = question === 5 && eligible && ['marketing', 'other'].includes(classification.group) ? 'agency' : classification.group;
    const quotedFee = amount(proposal, 'spend|cost|fee|retainer|budget|price');
    const quotedRevenue = revenueAmount(proposal, quotedFee);
    const proposalSpend = quotedFee ?? singleAmount(proposal, [quotedRevenue?.amount]);
    const boardTarget = amount(ask, '(?:new )?ARR target|board target|target (?:new )?ARR');
    const statedSpend = amount(ask, 'spend|cost|budget|fee|investment|commit(?:ting)?');
    const statedRevenue = revenueAmount(ask, statedSpend);
    const perCustomer = statedRevenue ?? quotedRevenue;
    const spend = statedSpend ?? singleAmount(ask, [statedRevenue?.amount, boardTarget]) ?? proposalSpend;
    const separateProposalBasis = Boolean(statedRevenue && quotedRevenue);
    const chat = (0, roi_funding_chat_ts_1.readFundingChat)(ask, new Date('2000-01-01T00:00:00Z'));
    const payback = duration(ask, '(?:payback )?limit|finance (?:wants|accepts|allows)(?: payback)?|payback(?: target| within)?|recover (?:the )?spend')
        ?? (chat.limit === undefined ? undefined : evidence(ask, [pattern(String.raw `\b(${chat.limit})\s+months?\b`)]));
    const cycle = duration(ask, 'sales cycle|cycle|deals? take|first touch to signed deal');
    const margin = evidence([ask, proposal].join('\n'), [/\b(?:gross )?margin\s*[:=]?\s*(\d+(?:\.\d+)?)\s*%/i, /(\d+(?:\.\d+)?)\s*%\s*gross margin\b/i]);
    const period = evidence(ask, [pattern(String.raw `\b(${CASE_PERIOD})\b`), pattern(String.raw `\bfor\s+(${QUANTITY}\s+months?)\b`)]);
    const start = evidence(ask, [
        /\bstart(?:ing|s)?\s*(?:(?:in|on)\s+|[:=]\s*)?(\d{4}-(?:0[1-9]|1[0-2]))\b/i,
        pattern(String.raw `\bstart(?:ing|s)?\s+(?:in\s+)?((?:${monthPattern})\s+20\d{2})\b`),
    ], value => {
        if (/^\d/.test(value))
            return value;
        const [month, year] = value.split(/\s+/);
        return year + '-' + String(formatMonth(month)).padStart(2, '0');
    });
    const fyStart = evidence(ask, [pattern(String.raw `\b(?:financial year|FY)\s+starts?\s+(?:in\s+)?(${monthPattern})\b`),
        /\b(?:financial year|FY)\s+start(?: month)?\s*[:=]?\s*(\d{1,2})\b/i], value => /^\d+$/.test(value) ? value : String(formatMonth(value)));
    const geography = (0, roi_funding_ts_1.fundingGeo)({ your_solution: ask }, '', (0, roi_funding_ts_1.readFundingMoney)(spend?.value).currency);
    const namedRegion = evidence(ask, [/\b(India|UK|United Kingdom|US|United States|Gulf|UAE|Middle East and Africa|Southeast Asia|Singapore|Western Europe)\b/]);
    const region = namedRegion && geography ? { value: geography, quote: namedRegion.quote } : undefined;
    const usageWords = ask.match(USAGE)?.[0];
    const revenuePeriod = ['revenueBasis', 'Revenue period (annual, first 12 months, or monthly)', perCustomer?.basis];
    const source = evidence(record, [/\b(CRM|(?:spread)?sheet|memory)\b/i]);
    const recordPeriod = evidence(record, [pattern(String.raw `\b(${CASE_PERIOD})\b`),
        /\b(a quarter|the last list|last time|previous run|the previous list)\b/i]);
    const firstRun = /\b(?:never (?:ran|run|tried)|first run|no (?:past )?record|first time)\b/i.exec(record);
    const recordFirstYear = amount(record, 'first[ -]year revenue|revenue in the first (?:year|12 months)')
        ?? evidence(record, [pattern(String.raw `(${MONEY})\s+(?:of )?first[ -]year revenue\b`)], moneyToken);
    const recordSpend = amount(record, 'spend|spent|cost|budget') ?? singleAmount(record, [recordFirstYear]);
    const askFields = [
        ['spend', 'Programme spend', spend], ['perCustomer', 'Revenue per new customer', perCustomer?.amount],
        ['payback', 'Payback finance accepts (months)', payback], ['cycle', 'Sales cycle (months)', cycle],
        ['period', 'Spend period', period], ['start', 'Spend start (year and month)', start, true],
        ['fyStart', 'Financial year start (month number)', fyStart, true], ['region', 'Region', region, true],
        ['margin', 'Gross margin (%)', margin, true], ['boardTarget', 'New ARR target', boardTarget, true],
        ['pricing', 'Usage pricing', usageWords ? { value: 'usage', quote: usageWords } : undefined, true],
        ['motion', 'How you sell (demo or self serve)', evidence(ask, [/\b(self[ -]serve|start free|sold by demo)\b/i], value => /demo/i.test(value) ? 'demo' : 'self serve'), true],
    ];
    if (statedRevenue || !quotedRevenue)
        askFields.push(revenuePeriod);
    const recordFields = [
        ['recordSource', 'Where the record came from', source], ['recordPeriod', 'Record period', recordPeriod],
        ['recordSpend', 'Recorded spend', recordSpend, group !== 'media'], ['recordFirstYear', 'Recorded first year revenue', recordFirstYear, !usageWords],
        ['firstRun', 'First run', firstRun ? { value: 'yes', quote: firstRun[0] } : undefined, true],
    ];
    const ownUnits = {
        abm: [['accounts', 'Accounts', 'target accounts?|accounts?|companies']],
        events: [['events', 'Events', 'events?|conferences?|webinars?|shows?']],
        outbound: [['sdrs', 'SDRs', 'SDRs?|BDRs?|reps?']],
    };
    for (const [key, label, unit] of ownUnits[group] ?? []) {
        const listCount = key === 'accounts' ? evidence(record, [pattern(String.raw `\b(?:list|cohort)\s+of\s+(${QUANTITY})\b`)], quantity) : undefined;
        askFields.push([key, label, count(ask, unit)]);
        recordFields.push(['record' + key, 'Recorded ' + label, listCount ?? count(record, unit)]);
    }
    if (group === 'outbound') {
        const askMonths = evidence(ask, [pattern(String.raw `\b(?:for|over)\s+(${QUANTITY})\s+months?\b`)], quantity);
        const recordMonths = evidence(record, [pattern(String.raw `\b(?:for|over)\s+(${QUANTITY})\s+months?\b`)], quantity);
        const quarter = (text) => evidence(text, [/\b((?:in|for) (?:a|one) quarter|(?:last|next|this) quarter)\b/i], () => '3');
        const ramp = evidence(ask, [pattern(String.raw `\b(${QUANTITY})\s+months?\s+(?:to ramp|of ramp)\b`)], quantity) ?? duration(ask, 'ramp');
        const hiring = /\b(?:new|more|hire|add|hiring|adding)\s+(?:\d+\s+)?(?:SDRs?|BDRs?|reps?)\b/i.test(ask);
        askFields.push(['months', 'Programme duration (months)', askMonths ?? quarter(ask)], ['ramp', 'Months to ramp', ramp, !hiring]);
        recordFields.push(['recordmonths', 'Recorded duration (months)', recordMonths ?? quarter(record)]);
    }
    if (group === 'media') {
        const changedCost = evidence(record, [/\b((?:cost|CPL|CPA|CPD).{0,70}\b(?:rose|fell|increased|decreased|changed).{1,55})(?:[.;\n]|$)/i]);
        recordFields.push(['changeAtScale', 'What happened to cost the last time spend increased?', changedCost, true]);
    }
    const focus = group === 'abm' || group === 'events' || group === 'outbound' ? ['meetings'] :
        group === 'agency' ? ['sqls', 'leads'] : group === 'media' ? ['demos', 'leads'] : ['meetings'];
    for (const stage of exports.STAGES) {
        const stated = count(record, STAGE_PATTERNS[stage], stage === 'customers' ? '(?:new |closed )?' : '');
        const label = exports.STAGE_NAMES[stage][0].toUpperCase() + exports.STAGE_NAMES[stage].slice(1);
        recordFields.push([stage, label, stated, Boolean(firstRun) || ![...focus, 'customers', 'opportunities'].includes(stage)]);
    }
    for (const [from, to] of exports.RATE_PAIRS) {
        const rate = readRate(ask, from, to);
        const firstRunRate = firstRun && ((focus[0] === from && to === 'opportunities') || (from === 'opportunities' && to === 'customers'));
        if (rate || firstRunRate)
            askFields.push([(0, exports.rateKey)(from, to), exports.STAGE_NAMES[from] + ' to ' + exports.STAGE_NAMES[to] + ' (%)', rate, true]);
    }
    const proposalFields = [];
    for (const stage of exports.STAGES) {
        const parsed = count(proposal, STAGE_PATTERNS[stage], stage === 'customers' ? '(?:new |closed )?' : '');
        if (parsed)
            proposalFields.push(['promise' + stage, 'Promised ' + exports.STAGE_NAMES[stage], parsed]);
    }
    const quotedPayback = duration(proposal, 'payback|recoupment') ??
        evidence(proposal, [pattern(String.raw `\b(${QUANTITY})\s+months?\s+payback\b`)], quantity);
    if (proposalSpend)
        proposalFields.push(['proposalSpend', 'Quoted fee', proposalSpend]);
    if (quotedRevenue) {
        proposalFields.push(['proposalRevenue', 'Quoted revenue per customer', quotedRevenue.amount]);
        proposalFields.push(separateProposalBasis
            ? ['proposalRevenueBasis', 'Quoted revenue period (annual, first 12 months, or monthly)', quotedRevenue.basis]
            : revenuePeriod);
    }
    if (quotedPayback)
        proposalFields.push(['promisePayback', 'Quoted payback (months)', quotedPayback]);
    const recognized = proposalFields.flatMap(([, , item]) => item && 'quote' in item ? [item.quote] : []);
    const unsupportedPromises = proposal.split(/\n+|[!?;]+|\.(?=\s+[A-Z])/).map(line => line.trim())
        .filter(line => line && (!recognized.some(quote => line.includes(quote)) ||
        /\b(?:guarantee|promise|commit|pipeline|lift|increase|improve|growth)\b/i.test(line.replace(recognized.find(quote => line.includes(quote)) ?? '', ''))))
        .slice(0, 8).map(line => line.slice(0, 320));
    const chips = (items, source) => items.map(([key, label, found, optional]) => ({ key, label, source, optional: Boolean(optional), ...found }));
    return {
        fields: [...chips(askFields, 'ask'), ...chips(recordFields, 'record'), ...chips(proposalFields, 'proposal')],
        name: GROUP_NAMES[group] ?? (classification.kind === 'enabler' ? 'Software or data purchase' : 'Marketing programme'),
        group, classification: classification.kind,
        decline: work && !eligible ? roi_scope_ts_1.ROI_SCOPE_DECLINE : undefined,
        unsupportedPromises,
    };
}
function intake(input) {
    const consumerOnly = input.programmes.some(programme => consumerOnlySeller(programme.ask));
    return input.programmes.map(programme => {
        const parsed = readProgramme(programme, input.question);
        return consumerOnly ? { ...parsed, decline: exports.SELLER_SCOPE_DECLINE } : parsed;
    });
}
const AMOUNTS = new Set(['spend', 'perCustomer', 'recordSpend', 'recordFirstYear', 'boardTarget', 'proposalSpend', 'proposalRevenue']);
const FREE_TEXT = new Set(['period', 'recordPeriod', 'recordSource', 'changeAtScale']);
const CHOICES = {
    revenueBasis: REVENUE_BASIS, proposalRevenueBasis: REVENUE_BASIS, motion: ['demo', 'self serve'], pricing: ['usage'],
    firstRun: ['yes'], region: ['India', 'Middle East and Africa', 'Southeast Asia', 'United Kingdom', 'United States', 'Western Europe'],
};
function resolveChips(programme, confirmations, useReadValues = false) {
    const supplied = object(confirmations);
    const values = {};
    const issues = [];
    for (const field of programme.fields) {
        const value = safeString(useReadValues ? field.value : supplied[field.key], 220);
        if (!value)
            continue;
        const input = redactContacts(value);
        const number = Number(input);
        let valid = false;
        if (AMOUNTS.has(field.key)) {
            const money = (0, roi_funding_ts_1.readFundingMoney)(input);
            valid = Boolean(money.currency && money.value !== undefined && money.value > 0 && money.value <= 1e12);
        }
        else if (FREE_TEXT.has(field.key))
            valid = true;
        else if (field.key === 'start')
            valid = /^(?:19|20)\d{2}-(?:0[1-9]|1[0-2])$/.test(input);
        else if (CHOICES[field.key])
            valid = CHOICES[field.key].includes(input);
        else if (field.key === 'payback' || field.key === 'promisePayback')
            valid = number > 0 && number <= (field.key === 'payback' ? 60 : 120);
        else if (field.key === 'cycle')
            valid = number >= 0 && number <= 36;
        else if (field.key === 'fyStart')
            valid = Number.isInteger(number) && number >= 1 && number <= 12;
        else if (field.key === 'margin' || /To[A-Z]/.test(field.key))
            valid = number > 0 && number <= 100;
        else
            valid = Number.isInteger(number) && number >= 0 && number <= 1e9;
        if (valid)
            values[field.key] = input;
        else
            issues.push(field.label + (AMOUNTS.has(field.key) ? ' needs a positive amount and its currency.' : ' needs a value in the units shown.'));
    }
    if (!values.perCustomer)
        delete values.revenueBasis;
    if (programme.fields.some(field => field.key === 'proposalRevenue') && !values.proposalRevenue) {
        delete values.proposalRevenueBasis;
    }
    return { values, issues };
}
//# sourceMappingURL=roi-workbench-input.js.map