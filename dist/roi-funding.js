"use strict";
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
exports.fundingMonths = void 0;
exports.readFundingMoney = readFundingMoney;
exports.fundingMoney = fundingMoney;
exports.classifyFunding = classifyFunding;
exports.fundingGeo = fundingGeo;
exports.fundingRecovery = fundingRecovery;
exports.fundingFinanceQuestions = fundingFinanceQuestions;
exports.requiredAnnualRevenue = requiredAnnualRevenue;
exports.wholeCount = wholeCount;
exports.cacPayback = cacPayback;
// Shared calculations and classification from the funding draft (48e6574).
const echo_layer_ts_1 = require("./echo-layer.js");
const region_reader_ts_1 = require("./region-reader.js");
const roi_scope_ts_1 = require("./roi-scope.js");
const rules = __importStar(require("./roi-funding-config.js"));
const text = (x) => typeof x === 'string' ? x.trim() : '';
const code = (s) => /^(?:Rs\.?|INR|₹)$/i.test(s) ? 'INR' : /^(?:\$|USD)$/i.test(s) ? 'USD' : /^(?:£|GBP)$/i.test(s) ? 'GBP' : /^(?:€|EUR)$/i.test(s) ? 'EUR' : /^(?:S\$|SGD)$/i.test(s) ? 'SGD' : /^AED$/i.test(s) ? 'AED' : '';
/** The page mirrors this small rule; a shared input list checks parity. No conversion. */
function readFundingMoney(value, currency = '') {
    const raw = String(value ?? '').trim().replace(/\\(?=\$)/g, '');
    const mark = raw.match(/Rs\.?|INR|₹|S\$|SGD|AED|USD|GBP|EUR|\$|£|€/i);
    const normal = raw.replace(/\bGBP\b/i, '£').replace(/\bEUR\b/i, '€');
    const unsigned = normal.replace(/-\s*(?=\d)/, '');
    const parsed = (0, echo_layer_ts_1.readMoney)(mark ? unsigned : 'USD ' + unsigned, true);
    const valid = /^(?:(?:Rs\.?|INR|₹|S\$|SGD|AED|USD|GBP|EUR|\$|£|€)\s*)?-?\d[\d,]*(?:\.\d+)?\s*(?:lakh|crore|million|billion|thousand|k|m)?$/i.test(raw);
    return { value: valid && parsed ? parsed.value * (/-\s*\d/.test(raw) ? -1 : 1) : undefined, currency: mark ? code(mark[0]) : /\b(?:lakh|crore)\b/i.test(raw) ? 'INR' : code(currency), marked: !!mark || /\b(?:lakh|crore)\b/i.test(raw), raw };
}
function fundingMoney(value, currency, derived = true) {
    const n = derived ? Math.round(value) : value;
    if (currency === 'INR') {
        if (Math.abs(n) >= 1e7)
            return `Rs ${Number((n / 1e7).toFixed(2))} crore`;
        if (Math.abs(n) >= 1e5)
            return `Rs ${Number((n / 1e5).toFixed(2))} lakh`;
        return 'Rs ' + n.toLocaleString('en-IN', { maximumFractionDigits: derived ? 0 : 20 });
    }
    const symbols = { USD: '$', GBP: '£', EUR: '€', AED: 'AED ', SGD: 'S$' };
    return (symbols[currency] ?? '') + n.toLocaleString('en-US', { maximumFractionDigits: derived ? 0 : 20 });
}
const fundingMonths = (n) => Math.floor((n + Number.EPSILON) * 10 + 0.5) / 10;
exports.fundingMonths = fundingMonths;
const NEGATION = /\b(?:not|no|non|without|never|excluding|except|nor|neither|isn['’]t|aren['’]t|rather than|instead of|other than)\b/i;
function classifyFunding(value) {
    const subject = /^\s*(?:a |an |the |our )?vendor\b/i.test(value) ? value : (0, roi_scope_ts_1.roiFundingSubject)(value);
    // A funder's industry and an audience description cannot turn a programme into a purchase.
    const bought = subject.split(/\b(?:for|targeting|aimed at|sold to|serving)\b/i)[0];
    const paid = /\b(?:paid (?:media|social|search|ads|advertising|campaigns?|acquisition|(?:LinkedIn|Google|Meta)(?: (?:programmes?|programs?|campaigns?|ads))?)|social (?:media )?ads|(?:LinkedIn|Google|Meta) (?:ads|campaigns?)|sponsored posts bought as ads)\b/i.test(bought);
    const hits = [];
    for (const row of rules.CLASS_TABLE) {
        if (paid && row.group === 'audience')
            continue;
        for (const clause of bought.replace(/\bnot (?:only|just|merely)\b/gi, ' ').split(/[.;:!?\n,()[\]]+|\bbut\b|\bwhile\b|\bwhereas\b/i)) {
            for (const match of clause.matchAll(row.pattern)) {
                const before = clause.slice(0, match.index);
                const after = clause.slice((match.index ?? 0) + match[0].length);
                if (NEGATION.test(before))
                    continue;
                const people = /\b(?:SDRs?|BDRs?|sales development|outbound team|appointment setting)\b/i.test(clause);
                const purchase = /\b(?:platforms?|tools?|software|licen[cs]es?|seats|subscriptions?|databases?|automation|stack|suite|analytics|attribution|apps?|vendors?)\b/i.test(clause);
                if (row.group === 'data' && /^sales engagement$/i.test(match[0]) && people && !purchase)
                    continue;
                if (row.group === 'purchase' && /^\s+(?:firm|company|startup|business)\b/i.test(after))
                    continue;
                if (row.group === 'sponsorship') {
                    if (rules.BOOTH_SPONSORSHIP_CLASS === 'direct' && /^sponsoring$/i.test(match[0]) && /^\s+(?:an?\s+)?(?:trade[- ]?show\s+|exhibition\s+)?booth\b/i.test(after))
                        continue;
                    if (rules.BOOTH_SPONSORSHIP_CLASS === 'direct' && /\b(?:booth|exhibition|trade[- ]?show)\s*$/i.test(before))
                        continue;
                    if (/^sponsored posts?$/i.test(match[0]) && /^\s+bought as ads\b/i.test(after))
                        continue;
                }
                hits.push({ kind: row.kind, group: row.group, word: match[0] });
            }
        }
    }
    if ((0, roi_scope_ts_1.roiAnalystReportWords)(bought))
        hits.push({ kind: 'brand', group: 'relations', word: 'an analyst report' });
    const priority = ['enabler', 'brand', 'other', 'long', 'direct'];
    const chosen = hits.sort((a, b) => priority.indexOf(a.kind) - priority.indexOf(b.kind))[0];
    return chosen ? { kind: chosen.kind, group: chosen.group, reason: chosen.word, mixed: new Set(hits.map(h => h.kind)).size > 1 } : { kind: 'other', group: 'other', reason: 'no direct revenue line', mixed: false };
}
const GEO_NAMES = { 'india': 'India', 'middle-east': 'Middle East and Africa', 'southeast-asia': 'Southeast Asia', 'uk': 'United Kingdom', 'north-america': 'United States', 'western-europe': 'Western Europe' };
function fundingGeo(args, explicit, currency) {
    if (Object.values(GEO_NAMES).includes(explicit))
        return explicit;
    const words = [text(args.your_solution), text(args.known_metrics), text(args.current_process)].join(' ');
    if (/\b(?:Africa|Nairobi|Kenya|Nigeria|Lagos|South Africa|Cape Town|Johannesburg)\b/i.test(explicit + ' ' + words))
        return 'Middle East and Africa';
    if (/\b(?:Netherlands|Dutch|Germany|German|France|French|Spain|Spanish|Ireland|Irish|Belgium|Belgian|Austria|Austrian|Switzerland|Swiss|Portugal|Portuguese|Italy|Italian|Luxembourg)\b/i.test(explicit + ' ' + words))
        return 'Western Europe';
    const regions = (0, region_reader_ts_1.readRegionContext)({ ...args, region: explicit }).regions;
    if (regions.length === 1)
        return GEO_NAMES[regions[0].region_id] ?? '';
    return { INR: 'India', GBP: 'United Kingdom', AED: 'Middle East and Africa', SGD: 'Southeast Asia' }[currency] ?? '';
}
function fundingRecovery(start, T, fy) {
    const [year, month] = start.split('-').map(Number);
    const at = new Date(Date.UTC(year, month - 1 + Math.floor(T), 1));
    const label = at.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    if (!fy)
        return `On your figures it is recovered in ${label}. Which month starts your financial year?`;
    const fyYear = (y, m) => m >= fy ? y : y - 1;
    if (fy === 4) {
        const first = fyYear(year, month), last = fyYear(at.getUTCFullYear(), at.getUTCMonth() + 1);
        return `Spend starts in FY ${first} to ${String(first + 1).slice(-2)}. On your figures it is recovered in ${label}, which is FY ${last} to ${String(last + 1).slice(-2)}.`;
    }
    const ending = (y, m) => { const beginning = fyYear(y, m); return new Date(Date.UTC(beginning + 1, fy - 2, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }); };
    return `Spend starts in the financial year ending ${ending(year, month)}. On your figures it is recovered in ${label}, in the financial year ending ${ending(at.getUTCFullYear(), at.getUTCMonth() + 1)}.`;
}
const FINANCE = {
    India: ['Is the figure before GST, and can we claim the input credit?', 'For a foreign media or software bill, what tax do we withhold or pay ourselves?'],
    'Middle East and Africa': ['Which entity pays, and in which country?', 'Is VAT on this recoverable for that entity?'],
    'Southeast Asia': ['Which entity pays, and in which country?', 'Is GST or VAT on this recoverable for that entity?'],
    'United Kingdom': ['Is the figure before VAT, and is the VAT recoverable?', 'Do we judge payback on revenue or on gross margin?'],
    'United States': ['Does any state sales tax apply to this bill?'],
    'Western Europe': ['Is the figure before VAT?', 'For a supplier in another country, who accounts for the VAT?'],
};
function fundingFinanceQuestions(region) {
    return [
        'How many customers would have come without this spend?',
        'Which financial years contain the spend and the return?',
        ...(FINANCE[region] ?? ['Is the spend before or after recoverable tax?']),
    ];
}
function requiredAnnualRevenue(spend, limitMonths) {
    return 12 * spend / limitMonths;
}
function wholeCount(requirement) {
    const integer = Math.round(requirement);
    const rounded = Math.abs(requirement - integer) <= Number.EPSILON * Math.abs(requirement) * 4
        ? integer : Math.ceil(requirement);
    return Number.isSafeInteger(rounded) ? rounded : Infinity;
}
function cacPayback(spend, customers, annualRevenuePerCustomer) {
    if (customers <= 0 || annualRevenuePerCustomer <= 0)
        return undefined;
    const cac = spend / customers;
    return { cac, months: cac / (annualRevenuePerCustomer / 12) };
}
//# sourceMappingURL=roi-funding.js.map