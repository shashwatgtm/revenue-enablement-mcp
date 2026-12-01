"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readDealMoney = readDealMoney;
exports.formatDealMoney = formatDealMoney;
exports.closeDateUtc = closeDateUtc;
exports.buyerDeadline = buyerDeadline;
exports.heavyTerms = heavyTerms;
exports.factConflict = factConflict;
exports.decideDeal = decideDeal;
exports.discountEvidence = discountEvidence;
const deal_coach_rules_ts_1 = require("./deal-coach-rules.js");
const text_signals_ts_1 = require("./text-signals.js");
const AMOUNT = '(?:[0-9]{1,3}(?:,[0-9]{2,3})+|[0-9]+)(?:\\.[0-9]+)?';
const UNITS = 'crores?|cr|lakhs?|lacs?|l|millions?|m|thousands?|k|billions?|b';
const CURRENCIES = 'US\\$|S\\$|SG\\$|A\\$|C\\$|HK\\$|NZ\\$|R\\$|[$£€₹¥]|\\b(?:USD|GBP|EUR|INR|Rs\\.?|rupees?|AED|dirhams?|SGD|SAR|riya[lr]s?|CAD|AUD|NZD|HKD|CHF|JPY|CNY|RMB|ZAR|BRL|MXN|KES|NGN|BDT|MYR|IDR|THB|VND|PHP|KRW|PLN|SEK|NOK|DKK|ILS|TRY|PKR|pounds?|euros?)\\b';
const MULTIPLIERS = { k: 1000, thousand: 1000, l: 100000, lakh: 100000, lac: 100000, m: 1000000, million: 1000000, cr: 10000000, crore: 10000000, b: 1000000000, billion: 1000000000 };
const CURRENCY_CODES = {
    '$': 'USD', 'US$': 'USD', '£': 'GBP', POUND: 'GBP', POUNDS: 'GBP', '€': 'EUR', EURO: 'EUR', EUROS: 'EUR',
    '₹': 'INR', RS: 'INR', 'RS.': 'INR', RUPEE: 'INR', RUPEES: 'INR', DIRHAM: 'AED', DIRHAMS: 'AED',
    'S$': 'SGD', 'SG$': 'SGD', 'A$': 'AUD', 'C$': 'CAD', 'HK$': 'HKD', 'NZ$': 'NZD', 'R$': 'BRL', RMB: 'CNY',
    RIYAL: 'SAR', RIYALS: 'SAR', RIYAR: 'SAR', RIYARS: 'SAR',
};
const DISPLAY_CURRENCY = { GBP: '£', EUR: '€', USD: '$', INR: '₹', SGD: 'S$', AED: 'AED ' };
const normalizeCurrency = (token) => CURRENCY_CODES[token.toUpperCase()] || token.toUpperCase();
const amountPattern = () => new RegExp(`(?<![\\w.%−/+-])(?:(${CURRENCIES})\\s*)?(${AMOUNT})(?:\\s*(${UNITS})\\b)?(?:\\s*(${CURRENCIES}))?(?![\\w.%])`, 'gi');
const givenString = (value) => typeof value === 'string' ? value.trim() : '';
function readAmounts(text, inDealName) {
    const result = [];
    // The transport escapes a dollar sign inside a currency token such as S$.
    text = text.replace(/\\(?=\$)/g, '');
    const matches = text.matchAll(amountPattern());
    for (const match of matches) {
        const [token, prefix, digits, scale, suffix] = match;
        const from = match.index;
        const to = from + token.length;
        const before = text.slice(0, from).split(/[;\n]|(?<!\d)\.(?!\d)/).pop() || '';
        const after = text.slice(to).split(/[;\n]|(?<!\d)\.(?!\d)/)[0];
        const followsContract = /^\s*(?:a year\b|per year\b|(?:annual\s+)?(?:contract|deal|arr|acv)\b)/i.test(after);
        const followsPilot = /^\s*(?:for\s+(?:the\s+)?|paid\s+)?pilot\b/i.test(after);
        const atContract = /\b(?:deal|contract|renewal|annual (?:price|value)|arr|acv)\s*(?:(?:worth|value|total|for|at|is|of)\s*)*[:=]?\s*$/i.test(before);
        const atPilot = /\bpilot\s*(?:(?:costs?|price|value|for|at|is|of)\s*)*[:=]?\s*$/i.test(before);
        const otherPrice = /\b(?:rival|competitor|alternative|discount|concession|saving|implementation fee|security questions)\b/i.test(before) && !atContract;
        if (/^\s*%/.test(after) || /\b(?:not|target|forecast|hypothetical|projected|example)\s*$/i.test(before)
            || !prefix && !suffix && !scale && !atContract && !atPilot && !followsContract && !followsPilot)
            continue;
        const statedBasis = /\b(?:over|for)\s+(?:\d+|one|two|three|four|five)\s+years\b|\b(?:total contract value|one time fee|one off)\b/i.test(before.slice(-48) + token + after.slice(0, 30)) ? 'total'
            : /^\s*(?:per month|a month|monthly)\b/i.test(after) ? 'monthly'
                : followsContract && /\b(?:year|annual)\b/i.test(after.slice(0, 16)) || /\bannual\s+(?:price|contract|value|fee)\b/i.test(before) ? 'annual' : 'unknown';
        const context = atPilot || followsPilot ? 'pilot' : otherPrice ? 'other' : atContract || followsContract || inDealName ? 'contract' : 'unclear';
        const value = Number(digits.replace(/,/g, '')) * (scale ? MULTIPLIERS[scale.toLowerCase().replace(/s$/, '')] : 1);
        const currency = prefix || suffix ? normalizeCurrency(prefix || suffix) : undefined;
        // An amount cannot occupy two currencies and a range cannot supply a single price.
        if (!Number.isFinite(value) || prefix && suffix && normalizeCurrency(prefix) !== normalizeCurrency(suffix))
            continue;
        if (/^\s*(?:to|[-–—])\s*(?:(?:[$£€₹]|[A-Z]{3})\s*)?\d/.test(after) || /\b\d[\d,.]*\s*(?:to|[-–—])\s*$/i.test(before))
            continue;
        result.push({ value, currency, context, priority: context === 'contract' ? 2 : 1, basis: statedBasis });
    }
    return result;
}
function readDealMoney(args) {
    const name = readAmounts(givenString(args.deal_name), true);
    const notes = [args.blockers, args.next_steps].flatMap(value => readAmounts(givenString(value), false));
    const typedValue = typeof args.deal_value === 'number' && Number.isFinite(args.deal_value) ? args.deal_value : undefined;
    const typedUnit = givenString(args.currency);
    const typedCurrency = typedUnit && new RegExp(`^(?:${CURRENCIES})$`, 'i').test(typedUnit) ? normalizeCurrency(typedUnit) : undefined;
    const candidates = [...name, ...notes].filter(amount => amount.context !== 'pilot' && amount.context !== 'other');
    const bestPriority = Math.max(0, ...candidates.map(amount => amount.priority));
    const asked = candidates.filter(amount => amount.priority === bestPriority);
    const value = typedValue ?? asked[0]?.value;
    const currencies = [...new Set(asked.flatMap(amount => amount.currency ? [amount.currency] : []))];
    const currency = typedCurrency ?? (currencies.length === 1 ? currencies[0] : undefined);
    const differentCurrency = typedCurrency && currencies.find(unit => unit !== typedCurrency);
    const differentValue = value !== undefined && asked.find(amount => amount.value !== value);
    const conflict = differentCurrency ? `You chose ${typedCurrency} but the deal text gives ${differentCurrency}. Which currency is right?`
        : currencies.length > 1 ? `The deal text gives both ${currencies.join(' and ')}. Which currency is right?`
            : differentValue ? `The deal value is given as both ${formatDealMoney({ value })} and ${formatDealMoney({ value: differentValue.value })}. Which amount and currency are right?`
                : undefined;
    const basis = asked.find(amount => amount.value === value)?.basis;
    const annual = value === undefined || conflict || basis === 'total' ? undefined : basis === 'monthly' ? value * 12 : value;
    const pilot = [...name, ...notes].find(amount => amount.context === 'pilot');
    const deal = value === undefined ? undefined : { value, currency: conflict ? undefined : currency };
    return { deal, annual, pilot, currency, conflict };
}
function formatDealMoney({ value, currency }) {
    const amount = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 4 });
    if (currency === 'USD' && value > 0 && value < 1)
        return value < 0.005 ? 'under $0.01' : '$' + value.toFixed(2);
    if (currency === 'INR') {
        if (value >= 10000000)
            return `₹${amount(value / 10000000)} crore`;
        if (value >= 100000)
            return `₹${amount(value / 100000)} lakh`;
    }
    return (currency ? DISPLAY_CURRENCY[currency] ?? currency + ' ' : '') + amount(value);
}
const MONTHS = 'Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?';
const NAMED_DATE = `(?:\\d{1,2}(?:st|nd|rd|th)?\\s+)?(?:${MONTHS})(?:(?:\\s+\\d{1,2}(?:st|nd|rd|th)?,?)?\\s+20\\d{2})?\\b`;
function closeDateUtc(text) {
    const raw = text.trim();
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    let year, month, day;
    if (iso) {
        [, year, month, day] = iso.map(Number);
        month--;
    }
    else {
        const dayFirst = new RegExp(`^(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTHS})\\.?\\s+(20\\d{2})$`, 'i').exec(raw);
        const monthFirst = new RegExp(`^(${MONTHS})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d{2})$`, 'i').exec(raw);
        if (!dayFirst && !monthFirst)
            return undefined;
        const [label, date, yr] = dayFirst ? [dayFirst[2], dayFirst[1], dayFirst[3]] : monthFirst.slice(1);
        month = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(label.slice(0, 3).toLowerCase());
        year = Number(yr);
        day = Number(date);
    }
    const date = new Date(Date.UTC(year, month, day));
    if (date.getUTCDate() === day && date.getUTCMonth() === month && date.getUTCFullYear() === year)
        return date.valueOf();
    return undefined;
}
function buyerDeadline(text) {
    const date = `(20\\d{2}-\\d{2}-\\d{2}|${NAMED_DATE})`;
    const expiry = new RegExp(`\\b(?:incumbent|existing|current|their)(?:'s)?(?:\\s+(?:vendor|supplier))?(?:\\s+(?:contract|agreement|subscription|term))?\\s+(?:ends?|ending|expires?|expiring|renews?|renewing|is up)(?:\\s+(?:in|on|by|at the end of))?\\s+${date}`, 'i').exec(text);
    const needs = new RegExp(`\\b(?:buyer|customer|procurement|cfo)\\b[^.;!?\\n]{0,75}\\b(?:by|before|deadline\\s+(?:is|of))\\s+${date}`, 'i').exec(text);
    return expiry?.[1] ?? needs?.[1];
}
function heavyTerms(text) {
    const term = (pattern) => (0, text_signals_ts_1.readSignal)(text, pattern).state === 'affirmed';
    const questions = [...text.matchAll(/\b([\d,]+)\s+(?:security|due diligence) questions\b/gi)]
        .filter(match => Number(match[1].replace(/,/g, '')) >= deal_coach_rules_ts_1.DEAL_COACH_RULES.minSecurityQuestions)
        .find(match => term(new RegExp(`\\b${match[0]}\\b`, 'i')));
    const missingCert = (0, text_signals_ts_1.clauses)(text).some(clause => /\b(?:SOC\s*2\s*(?:Type\s*)?(?:II|2)|ISO\s*\d+|certification)\b/i.test(clause)
        && /\b(?:we|seller|our (?:company|team))\b[^.!?]{0,40}\b(?:lack(?:s|ing)?|do not have|don't have|does not have|doesn't have|have no|not (?:yet )?certified)\b|\b(?:we|seller)\s+(?:haven't|have not)\s+(?:got|obtained|completed|passed)\b/i.test(clause)
        && !/\b(?:not required|do not require|does not require|waived)\b/i.test(clause));
    return [
        term(/\bunlimited liability\b/i) && 'unlimited liability',
        missingCert && 'certification the seller says it lacks',
        term(/\bon[ -]?site (?:security )?audit\b/i) && 'on site audit',
        questions && `${questions[1]} security questions (at least ${deal_coach_rules_ts_1.DEAL_COACH_RULES.minSecurityQuestions})`,
        term(/\buncapped (?:contractual )?penalt(?:y|ies)\b/i) && 'uncapped penalties',
        term(/\b(?:IP assignment|assignment of (?:the seller's |our )?(?:IP|intellectual property)|assign(?:ment|ing)? (?:all |our |the )?(?:IP|intellectual property))\b/i) && 'IP assignment',
    ].filter((value) => typeof value === 'string');
}
function factConflict(label, typed, yes, no, text) {
    if (typed !== yes && typed !== no)
        return undefined;
    const opposite = typed === yes ? 'negated' : 'affirmed';
    if (text.state !== opposite)
        return undefined;
    return `These two facts disagree. The ${label} field says ${String(typed).replaceAll('_', ' ')}, but the text says “${text.evidence[0]}”. The score uses the field.`;
}
function decideDeal(close, money, terms, risks) {
    const date = closeDateUtc(close);
    const today = new Date().toISOString().slice(0, 10);
    const threshold = money.currency && Object.hasOwn(deal_coach_rules_ts_1.DEAL_COACH_RULES.annualWalkAwayBelow, money.currency)
        ? deal_coach_rules_ts_1.DEAL_COACH_RULES.annualWalkAwayBelow[money.currency] : undefined;
    const thresholdNote = money.currency && threshold === undefined ? 'Walk away threshold not set for this currency.' : undefined;
    if (date !== undefined && date < Date.parse(today)) {
        const display = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(date);
        return { decision: 'Re-date', rule: `The close date of ${display} is before today. Re-date it with the buyer before forecasting this deal.`, thresholdNote };
    }
    if (terms.length >= deal_coach_rules_ts_1.DEAL_COACH_RULES.minHeavyTerms && threshold !== undefined && money.annual !== undefined && money.annual < threshold) {
        return {
            decision: 'Walk away',
            rule: `There are ${terms.length} heavy terms, at least the required ${deal_coach_rules_ts_1.DEAL_COACH_RULES.minHeavyTerms}: ${terms.join(', ')}. The annual value of ${formatDealMoney({ value: money.annual, currency: money.currency })} is below ${formatDealMoney({ value: threshold, currency: money.currency })} a year.`,
        };
    }
    if (risks.length)
        return { decision: 'Fix first', rule: risks.join(' '), thresholdNote };
    return { decision: 'Push', rule: 'No past close date, qualifying combination of heavy terms and annual value, or high risk flag was found in the supplied facts.', thresholdNote };
}
function discountEvidence(text) {
    const shares = /\b(\d+(?:\.\d+)?)\s*%\s*(?:off|discount|price reduction)\b|\b(?:discount|price reduction)\s*(?::|of|at|is|to)?\s*(\d+(?:\.\d+)?)\s*%\b/gi;
    const share = [...text.matchAll(shares)].find(match => {
        const prefix = text.slice(0, match.index).split(/[;\n,]|(?<!\d)\.(?!\d)/).pop() || '';
        return !/\b(?:rival|competitor|incumbent quote)\b/i.test(prefix) && Number(match[1] ?? match[2]) <= 100;
    });
    const floor = /\b(?:discount floor|maximum discount|max(?:imum)? acceptable discount)\s*(?::|=|of|at|is)?\s*(\d+(?:\.\d+)?)\s*%/i.exec(text);
    const offered = [
        /\b(?:\d+|one|two|three|four|five)[ -]year (?:term|commitment|contract)\b|\b(?:term|commitment|contract) of (?:\d+|one|two|three|four|five) years\b/i.test(text) && 'contract length',
        /\b(?:paid?|paying|payment)\s+(?:annual(?:ly)?\s+)?up[ -]?front\b/i.test(text) && 'earlier payment',
        /\b(?:accept(?:s|ed)?|offer(?:s|ed)?|agreed? to)\s+(?:reduced|narrower|less) scope\b/i.test(text) && 'narrower scope',
        /\b(?:agreed?|accept(?:s|ed)?|offer(?:s|ed)?)\s+(?:to be |a |an )?(?:customer reference|reference customer)\b/i.test(text) && 'a customer reference',
    ].filter((value) => typeof value === 'string');
    return { share: share ? Number(share[1] ?? share[2]) : undefined, floor: floor && Number(floor[1]) <= 100 ? Number(floor[1]) : undefined, offered };
}
//# sourceMappingURL=deal-coach-facts.js.map