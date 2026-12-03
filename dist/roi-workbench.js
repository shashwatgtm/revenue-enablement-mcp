"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildWorkbench = buildWorkbench;
const roi_funding_ts_1 = require("./roi-funding.js");
const roi_workbench_input_ts_1 = require("./roi-workbench-input.js");
const show = (value) => value.toLocaleString('en-GB', { maximumFractionDigits: 2 });
const percent = (fraction) => show(fraction * 100) + '%';
const months = (value) => show((0, roi_funding_ts_1.fundingMonths)(value)) + ' months';
const suppliedNumber = (values, key) => values[key] === undefined ? undefined : Number(values[key]);
const suppliedMoney = (values, key) => (0, roi_funding_ts_1.readFundingMoney)(values[key]);
const recordCounts = (values) => Object.fromEntries(roi_workbench_input_ts_1.STAGES.map(stage => [stage, suppliedNumber(values, stage)]));
const countName = (count, stage) => count === 1
    ? ({ leads: 'lead', meetings: 'first meeting', demos: 'demo', signups: 'sign up', sqls: 'SQL', opportunities: 'opportunity', customers: 'customer' })[stage]
    : roi_workbench_input_ts_1.STAGE_NAMES[stage];
const countText = (count, stage) => show(count) + ' ' + countName(count, stage);
const divide = (numerator, denominator) => numerator !== undefined && denominator !== undefined && denominator > 0 ? numerator / denominator : undefined;
const missing = (value) => value || 'MISSING';
const annualRevenue = (amount, basis) => amount === undefined || basis === undefined ? undefined : basis === 'monthly' ? amount * 12 : amount;
function deriveRates(counts) {
    const rates = new Map();
    for (const [from, to] of roi_workbench_input_ts_1.RATE_PAIRS) {
        const fraction = divide(counts[to], counts[from]);
        if (fraction !== undefined && fraction <= 1)
            rates.set((0, roi_workbench_input_ts_1.rateKey)(from, to), { from, to, fraction, source: 'record' });
    }
    return rates;
}
function statedRates(values) {
    const rates = new Map();
    for (const [from, to] of roi_workbench_input_ts_1.RATE_PAIRS) {
        const number = suppliedNumber(values, (0, roi_workbench_input_ts_1.rateKey)(from, to));
        if (number !== undefined)
            rates.set((0, roi_workbench_input_ts_1.rateKey)(from, to), { from, to, fraction: number / 100, source: 'stated' });
    }
    return rates;
}
function entryStage(group, values, counts) {
    if (group === 'abm' || group === 'events' || group === 'outbound')
        return 'meetings';
    if (values.motion === 'self serve')
        return 'signups';
    if (group === 'media')
        return counts.demos === undefined && counts.meetings !== undefined ? 'meetings' : 'demos';
    return ['sqls', 'demos', 'meetings', 'signups'].find(stage => counts[stage] !== undefined) ?? 'sqls';
}
function backwards(revenue, yearlyCustomer, entry, record, rates, stated, basis) {
    const counts = {};
    const ratesUsed = [];
    const required = yearlyCustomer === undefined ? undefined : (0, roi_funding_ts_1.wholeCount)(revenue / yearlyCustomer);
    if (!required || !Number.isFinite(required))
        return { revenue, counts, ratesUsed, notes: [] };
    counts.customers = required;
    const stages = ['leads', entry, 'opportunities', 'customers'];
    for (let destination = stages.length - 1; destination > 0;) {
        const to = stages[destination];
        const candidates = stages.slice(0, destination).reverse();
        const choose = (list) => candidates.map(from => list.get((0, roi_workbench_input_ts_1.rateKey)(from, to))).find(rate => rate && rate.fraction > 0);
        const rate = basis === 'stated' ? choose(stated) :
            choose(rates) ?? (basis === 'mixed' && to === 'customers' && !record.customers ? choose(stated) : undefined);
        if (!rate)
            break;
        const count = (0, roi_funding_ts_1.wholeCount)(counts[to] / rate.fraction);
        if (!Number.isFinite(count))
            break;
        counts[rate.from] = count;
        ratesUsed.unshift(rate);
        destination = stages.indexOf(rate.from);
    }
    return { revenue, counts, ratesUsed, notes: [] };
}
function programmeMeasures(ladder, group, entry, values, record, spend, currency, options) {
    const { counts, notes } = ladder;
    const entries = counts[entry];
    const pastEntries = record[entry];
    const compare = (label, needed, previous, targetText, previousText) => {
        const multiple = divide(needed, previous);
        if (options.comparable && multiple !== undefined)
            ladder.measures = { multiple, target: targetText, previous: previousText, label };
    };
    if (group === 'abm') {
        const accounts = suppliedNumber(values, 'accounts');
        const pastAccounts = suppliedNumber(values, 'recordaccounts');
        const share = divide(entries, accounts);
        const pastShare = divide(pastEntries, pastAccounts);
        if (share !== undefined)
            notes.push(show(entries) + ' of ' + show(accounts) + ' accounts need a first meeting (' + percent(share) + ').');
        const customerShare = divide(counts.customers, accounts);
        if (customerShare !== undefined)
            notes.push(countText(counts.customers, 'customers') + ' would be ' + percent(customerShare) + ' of the list.');
        compare('Share taking a first meeting', share, pastShare, share === undefined ? '' : percent(share), pastShare === undefined ? '' : percent(pastShare));
    }
    else if (group === 'events') {
        const events = suppliedNumber(values, 'events');
        const priorEvents = suppliedNumber(values, 'recordevents');
        const perEvent = divide(entries, events);
        const target = perEvent === undefined ? undefined : (0, roi_funding_ts_1.wholeCount)(perEvent);
        const priorPerEvent = divide(pastEntries, priorEvents);
        const opps = divide(counts.opportunities, events);
        if (target !== undefined)
            notes.push(countText(target, entry) + ' per event.');
        if (opps !== undefined)
            notes.push(countText((0, roi_funding_ts_1.wholeCount)(opps), 'opportunities') + ' per event.');
        compare('First meetings per event', target, priorPerEvent, target === undefined ? '' : show(target), priorPerEvent === undefined ? '' : show(priorPerEvent));
    }
    else if (group === 'outbound') {
        const sdrs = suppliedNumber(values, 'sdrs');
        const duration = suppliedNumber(values, 'months');
        const ramp = suppliedNumber(values, 'ramp');
        const active = duration !== undefined && (!options.needsRamp || ramp !== undefined) ? duration - (ramp ?? 0) : undefined;
        const recordSdrs = suppliedNumber(values, 'recordsdrs');
        const recordMonths = suppliedNumber(values, 'recordmonths');
        const perSdr = divide(entries, sdrs !== undefined && active !== undefined ? sdrs * active : undefined);
        const priorPerSdr = divide(pastEntries, recordSdrs !== undefined && recordMonths !== undefined ? recordSdrs * recordMonths : undefined);
        if (perSdr !== undefined)
            notes.push(countText(perSdr, entry) + ' per SDR per active month' + (ramp ? ' after ' + show(ramp) + (ramp === 1 ? ' ramp month.' : ' ramp months.') : '.'));
        compare('First meetings per SDR per active month', perSdr, priorPerSdr, perSdr === undefined ? '' : show(perSdr), priorPerSdr === undefined ? '' : show(priorPerSdr));
    }
    else if (group === 'media') {
        const previousSpend = suppliedMoney(values, 'recordSpend').value;
        const actualFirstYear = suppliedMoney(values, 'recordFirstYear');
        if (options.usage && values.revenueBasis === 'first 12 months') {
            const yieldNow = actualFirstYear.currency === currency && options.sameCurrency ? divide(actualFirstYear.value, previousSpend) : undefined;
            const yieldNeeded = ladder.revenue / spend;
            const yieldLabel = ' of first year revenue per ' + currency + ' 1 spent';
            notes.push((0, roi_funding_ts_1.fundingMoney)(yieldNeeded, currency, false) + yieldLabel + ' required.');
            if (yieldNow !== undefined) {
                compare('First year revenue per unit spent', yieldNeeded, yieldNow, (0, roi_funding_ts_1.fundingMoney)(yieldNeeded, currency, false), (0, roi_funding_ts_1.fundingMoney)(yieldNow, currency, false));
            }
        }
        const caps = [entry, 'opportunities', 'leads'];
        for (const stage of caps) {
            const cap = divide(spend, counts[stage]);
            if (cap === undefined)
                continue;
            notes.push((0, roi_funding_ts_1.fundingMoney)(cap, currency) + ' maximum per ' + countName(1, stage) + '.');
            if (stage === entry && options.sameCurrency && !ladder.measures) {
                const prior = divide(previousSpend, record[stage]);
                if (prior !== undefined)
                    compare('Cost per ' + countName(1, stage), prior, cap, (0, roi_funding_ts_1.fundingMoney)(cap, currency), (0, roi_funding_ts_1.fundingMoney)(prior, currency));
            }
        }
    }
    else {
        const desired = entries ?? counts.opportunities;
        const previous = entries === undefined ? record.opportunities : pastEntries;
        const stage = entries === undefined ? 'opportunities' : entry;
        if (desired !== undefined)
            compare(roi_workbench_input_ts_1.STAGE_NAMES[stage], desired, previous, countText(desired, stage), previous === undefined ? '' : countText(previous, stage));
    }
}
function basisText(ladder, currency, usageFirstYear) {
    return [
        (0, roi_funding_ts_1.fundingMoney)(ladder.revenue, currency) + (usageFirstYear ? ' of first year revenue' : ' of new annual revenue'),
        ...['customers', 'opportunities', 'sqls', 'signups', 'demos', 'meetings', 'leads'].flatMap(stage => {
            const count = ladder.counts[stage];
            return count === undefined ? [] : [countText(count, stage)];
        }),
    ].join(', ');
}
function checkPromises(values, intake, rates, required) {
    const promises = [];
    const narratives = [];
    const proposalFee = suppliedMoney(values, 'proposalSpend');
    const hasQuotedRevenue = intake.fields.some(field => field.key === 'proposalRevenue');
    const periodField = intake.fields.find(field => field.key === 'proposalRevenueBasis') ?? intake.fields.find(field => field.key === 'revenueBasis');
    const per = suppliedMoney(values, hasQuotedRevenue ? 'proposalRevenue' : 'perCustomer');
    const basis = periodField && values[periodField.key];
    const proposalMonths = suppliedNumber(values, 'promisePayback');
    const promisedCustomers = suppliedNumber(values, 'promisecustomers');
    const annual = annualRevenue(per.value, basis);
    const fee = proposalFee.value;
    const grossMargin = suppliedNumber(values, 'margin');
    const payback = (customers) => fee !== undefined && annual !== undefined && proposalFee.currency === per.currency ? (0, roi_funding_ts_1.cacPayback)(fee, customers, annual) : undefined;
    if (!basis && intake.fields.some(field => field.source === 'proposal')) {
        narratives.push('Proposal payback: MISSING. Enter and confirm the ' + (periodField?.key === 'proposalRevenueBasis' ? 'quoted ' : '') +
            'revenue period as annual, first 12 months, or monthly.');
        if (periodField?.conflict)
            narratives.push('There are conflicting revenue periods. Choose the single period that applies to the revenue per customer.');
    }
    if (basis && proposalMonths !== undefined)
        narratives.push('The proposal quotes ' + months(proposalMonths) + ' of payback.');
    const own = promisedCustomers === undefined ? undefined : payback(promisedCustomers);
    if (own) {
        narratives.push('Using its ' + countText(promisedCustomers, 'customers') + ' and quoted fee, the proposal implies ' + months(own.months) +
            ' on revenue' + (grossMargin === undefined ? '.' : ' and ' + months(own.months / (grossMargin / 100)) + ' on gross margin.'));
    }
    for (const stage of roi_workbench_input_ts_1.STAGES) {
        const promised = suppliedNumber(values, 'promise' + stage);
        if (promised === undefined)
            continue;
        const quote = intake.fields.find(field => field.key === 'promise' + stage)?.quote ?? countText(promised, stage);
        const check = { quote, stage, promised };
        promises.push(check);
        if (stage === 'customers') {
            narratives.push('The proposal quotes “' + quote + '”. The earlier funnel counts show what that promise would require.');
            continue;
        }
        const rate = rates.get((0, roi_workbench_input_ts_1.rateKey)(stage, 'customers'));
        if (!rate) {
            narratives.push('“' + quote + '” has no recorded conversion to customers for this unit.');
            continue;
        }
        const customers = promised * rate.fraction;
        const result = payback(customers);
        check.customersOnRecord = customers;
        check.paybackOnRecord = result?.months;
        check.marginPaybackOnRecord = result && grossMargin !== undefined ? result.months / (grossMargin / 100) : undefined;
        const needed = required?.revenue.counts.customers;
        const neededMargin = required?.margin?.counts.customers;
        narratives.push('At your record, “' + quote + '” gives ' + countText(customers, 'customers') +
            (needed === undefined ? '.' : '. The ask needs ' + countText(needed, 'customers') + ' on revenue' + (neededMargin === undefined ? '.' : ' and ' + countText(neededMargin, 'customers') + ' on gross margin.')) +
            (result ? ' That is ' + months(result.months) + ' of payback on revenue' +
                (check.marginPaybackOnRecord === undefined ? '.' : ' and ' + months(check.marginPaybackOnRecord) + ' on gross margin.') : ''));
    }
    if (proposalFee.value !== undefined && per.value !== undefined && proposalFee.currency !== per.currency) {
        narratives.push('The quoted fee and revenue use different currencies. A proposal payback needs figures in the same currency.');
    }
    for (const quote of intake.unsupportedPromises)
        narratives.push('Could not settle from a count or a rate: “' + quote + '”.');
    return { promises, narratives };
}
function assessProgramme(intake, values, issues) {
    const { group, name, classification, decline } = intake;
    const required = [...issues];
    const require = (key, description) => { if (!values[key])
        required.push(description); };
    const spend = suppliedMoney(values, 'spend');
    const per = suppliedMoney(values, 'perCustomer');
    const lastSpend = suppliedMoney(values, 'recordSpend');
    const target = suppliedMoney(values, 'boardTarget');
    const limit = suppliedNumber(values, 'payback');
    const margin = suppliedNumber(values, 'margin');
    const cycle = suppliedNumber(values, 'cycle');
    const counts = recordCounts(values);
    const recordRate = deriveRates(counts);
    const stated = statedRates(values);
    const hasRecord = roi_workbench_input_ts_1.STAGES.some(stage => counts[stage] !== undefined);
    const firstRun = values.firstRun === 'yes' && !hasRecord;
    const thin = hasRecord && counts.customers !== undefined && counts.customers < 3;
    const noCustomers = hasRecord && !counts.customers;
    const entry = entryStage(group, values, counts);
    const useMargin = margin !== undefined;
    const modeled = !decline && (classification === 'direct' || classification === 'enabler' || group === 'agency');
    const showFunnel = modeled && classification !== 'enabler';
    const usage = values.pricing === 'usage';
    const usageFirstYear = values.revenueBasis === 'first 12 months';
    const sameCurrency = !lastSpend.currency || spend.currency === lastSpend.currency;
    const mismatchedAsk = Boolean(spend.currency && per.currency && spend.currency !== per.currency);
    const needsRamp = intake.fields.some(chip => chip.key === 'ramp' && !chip.optional);
    const firstYearNeedsTime = usageFirstYear && limit !== undefined && limit < 12;
    const yearly = mismatchedAsk || firstYearNeedsTime ? undefined : annualRevenue(per.value, values.revenueBasis);
    if (!decline) {
        require('spend', 'Programme spend and its currency');
        require('period', 'Spend period');
        require('region', 'Region for finance');
        require('fyStart', 'Month the financial year starts');
        require('start', 'Month and year programme spend begins');
    }
    if (modeled) {
        if (classification !== 'enabler')
            require('payback', 'Payback finance accepts in months');
        require('perCustomer', 'Revenue per new customer with its currency');
        require('revenueBasis', 'Period covered by revenue per new customer');
        if (intake.fields.some(field => field.key === 'proposalRevenueBasis')) {
            require('proposalRevenueBasis', 'Period covered by the proposal revenue per new customer');
        }
        if (showFunnel) {
            require('cycle', 'First touch to signed deal in months');
            if (!firstRun) {
                require('recordSource', 'Where the record came from');
                require('recordPeriod', 'Period covered by the record');
                if (!hasRecord)
                    required.push('What happened the last time you ran this');
            }
            if (!sameCurrency)
                required.push('Programme spend and recorded spend in the same currency for the cost comparison');
            if (group === 'media')
                require('recordSpend', 'Recorded spend and its currency');
            if (group === 'media' && usage && usageFirstYear)
                require('recordFirstYear', 'First year revenue brought in by the recorded spend');
            if (group === 'abm' || group === 'events' || group === 'outbound') {
                for (const chip of intake.fields.filter(field => /^(?:record)?(?:accounts|events|sdrs|months)$/.test(field.key))) {
                    if (!firstRun || chip.source !== 'record')
                        require(chip.key, chip.label);
                }
            }
            if (needsRamp) {
                require('ramp', 'Months before new SDRs ramp');
                if (values.ramp && values.months && Number(values.ramp) >= Number(values.months)) {
                    required.push('Active SDR months after ramp');
                }
            }
        }
    }
    if (mismatchedAsk)
        required.push('Spend and revenue amounts in the same currency');
    if (firstYearNeedsTime)
        required.push('Monthly revenue once ramped for a payback limit under 12 months');
    const targetCurrency = spend.currency || per.currency || target.currency;
    if (target.value !== undefined && targetCurrency !== target.currency)
        required.push('Board ARR target in the programme currency');
    const badCohort = roi_workbench_input_ts_1.RATE_PAIRS.some(([from, to]) => (counts[to] ?? 0) > (counts[from] ?? Infinity));
    if (hasRecord && badCohort)
        required.push('Funnel counts for the same cohort');
    const makeBasis = (revenue, selected, source, useYearly = yearly) => {
        const prior = deriveRates(selected);
        const run = (annualRevenue) => {
            const line = backwards(annualRevenue, useYearly, entry, selected, showFunnel ? prior : new Map(), showFunnel ? stated : new Map(), source);
            if (spend.value !== undefined && showFunnel) {
                programmeMeasures(line, group, entry, values, selected, spend.value, spend.currency, { usage, comparable: source !== 'stated', sameCurrency, needsRamp });
            }
            return line;
        };
        return { revenue: run(revenue), margin: useMargin ? run(revenue / (margin / 100)) : undefined };
    };
    // First year usage receipts cover spend within that first year when finance allows at least 12 months.
    const revenue = !modeled || spend.value === undefined || mismatchedAsk || firstYearNeedsTime ? undefined :
        classification === 'enabler' || usageFirstYear && limit !== undefined ? spend.value :
            limit !== undefined ? (0, roi_funding_ts_1.requiredAnnualRevenue)(spend.value, limit) : undefined;
    const primary = revenue === undefined ? undefined : makeBasis(revenue, counts, hasRecord ? 'mixed' : 'stated');
    const secondary = revenue !== undefined && hasRecord && stated.size
        ? makeBasis(revenue, {}, 'stated') : undefined;
    if (showFunnel && primary?.revenue.counts.customers !== undefined && primary.revenue.counts[entry] === undefined) {
        required.push('Recorded conversion into customers and ' + roi_workbench_input_ts_1.STAGE_NAMES[entry] + (firstRun ? ', or your stated conversion for this first run' : ''));
    }
    const board = modeled && showFunnel && target.value !== undefined && target.currency === targetCurrency && !mismatchedAsk
        ? makeBasis(target.value, counts, hasRecord ? 'mixed' : 'stated') : undefined;
    const variation = (customers) => customers > 0 && revenue !== undefined ? makeBasis(revenue, { ...counts, customers }, 'record') : undefined;
    const more = thin ? variation(counts.customers + 1) : undefined;
    const fewer = thin ? variation(counts.customers - 1) : undefined;
    const sensitivity = thin && revenue !== undefined ? {
        more: more?.revenue.measures?.multiple,
        fewer: fewer?.revenue.measures?.multiple,
        moreCounts: more?.revenue.counts,
        fewerCounts: fewer?.revenue.counts,
    } : undefined;
    const { promises, narratives } = decline ? { promises: [], narratives: [] } : checkPromises(values, intake, recordRate, primary);
    const actualCounts = roi_workbench_input_ts_1.STAGES.flatMap(stage => counts[stage] === undefined ? [] : [countText(counts[stage], stage)]);
    const observedRates = [...recordRate.values()].filter(rate => rate.from === entry || rate.from === 'opportunities' || rate.to === entry);
    const recordSummary = hasRecord ? (actualCounts.join(', ') + '. Period: ' + missing(values.recordPeriod) + '. Source: ' + missing(values.recordSource) + '.' +
        (lastSpend.value === undefined ? '' : ' Recorded spend: ' + (0, roi_funding_ts_1.fundingMoney)(lastSpend.value, lastSpend.currency, false) + '.')) :
        firstRun ? 'First run. Any conversion below uses rates you stated.' : 'Record: MISSING. Add what happened the last time.';
    const rateLines = observedRates.map(rate => roi_workbench_input_ts_1.STAGE_NAMES[rate.from] + ' to ' + roi_workbench_input_ts_1.STAGE_NAMES[rate.to] + ': ' + percent(rate.fraction) + ' on your record.');
    for (const stage of roi_workbench_input_ts_1.STAGES.filter(stage => stage !== 'customers')) {
        const unitCost = divide(lastSpend.value, counts[stage]);
        if (unitCost !== undefined)
            rateLines.push((0, roi_funding_ts_1.fundingMoney)(unitCost, lastSpend.currency) + ' per ' + countName(1, stage) + ' on your record.');
    }
    const abmShare = divide(counts.meetings, suppliedNumber(values, 'recordaccounts'));
    if (abmShare !== undefined)
        rateLines.push(percent(abmShare) + ' of recorded accounts took a first meeting.');
    const rateGaps = [...stated].flatMap(([key, statedRate]) => {
        const observed = recordRate.get(key);
        return observed && observed.fraction !== statedRate.fraction ?
            ['You stated ' + percent(statedRate.fraction) + ' from ' + roi_workbench_input_ts_1.STAGE_NAMES[statedRate.from] + ' to ' + roi_workbench_input_ts_1.STAGE_NAMES[statedRate.to] + '. Your record shows ' + percent(observed.fraction) + '.'] : [];
    });
    const need = primary?.revenue;
    const marginNeed = primary?.margin;
    const multiple = need?.measures?.multiple;
    const headline = decline === roi_workbench_input_ts_1.SELLER_SCOPE_DECLINE ? 'This workbench serves B2B software and IT services sellers' :
        decline ? 'This ask falls outside marketing and GTM' :
            classification === 'enabler' ? 'Annual break even for a software or data purchase' :
                classification === 'brand' ? 'Brand, analyst relations and PR' :
                    thin ? 'Your record has fewer than 3 customers' :
                        multiple !== undefined && counts.customers !== undefined && counts.customers >= 3 ? show(multiple) + ' times your record' :
                            firstRun ? 'What the first run must deliver' : 'What the programme must deliver';
    const notes = [];
    if (thin)
        notes.push('A record needs at least 3 customers to lead the answer. Read the counts alongside the one customer sensitivity.');
    if (noCustomers && need?.ratesUsed.some(rate => rate.source === 'stated'))
        notes.push('The record has no closing conversion to use. The closing step uses your stated rate.');
    else if (noCustomers)
        notes.push('There is no closing conversion to use from this record.');
    if (!hasRecord && need?.ratesUsed.length)
        notes.push('These conversion counts use your stated rates.');
    if (usageFirstYear && !firstYearNeedsTime)
        notes.push('This uses the first 12 months of revenue per customer.');
    if (values.revenueBasis === 'monthly')
        notes.push('This uses your monthly revenue per customer once ramped.');
    if (classification === 'brand')
        notes.push('Take the amount and the period to finance. Review with the brand, analyst relations and PR question in the next release.');
    if (classification === 'long' || classification === 'other' && group !== 'agency')
        notes.push('A longer build uses its own investment question in the next release.');
    if (group === 'media' && sameCurrency && spend.value !== undefined && lastSpend.value !== undefined && spend.value > lastSpend.value) {
        notes.push('Your record is your average at ' + (0, roi_funding_ts_1.fundingMoney)(lastSpend.value, spend.currency, false) + '. Extra spend usually costs more for each ' + countName(1, entry) + '. A later test reads the extra spend only.');
        if (values.changeAtScale)
            notes.push('When you last raised spend: ' + values.changeAtScale + '.');
    }
    const currency = targetCurrency;
    const lines = decline ? [decline] : [
        ...(need ? [(classification === 'enabler' ? 'Annual coverage: ' : 'On revenue: ') + basisText(need, currency, usageFirstYear) + '.', ...need.notes] : []),
        ...(marginNeed ? ['On gross margin: ' + basisText(marginNeed, currency, usageFirstYear) + '.', ...marginNeed.notes] : []),
        ...(secondary ? ['At the rates you stated: ' + basisText(secondary.revenue, currency, usageFirstYear) + '.',
            ...(secondary.margin ? ['At the rates you stated on gross margin: ' + basisText(secondary.margin, currency, usageFirstYear) + '.'] : [])] : []),
        ...(board ? ['To reach the board ARR target: ' + basisText(board.revenue, currency, false) + '.',
            ...(need ? ['The target and the payback requirement differ by ' + (0, roi_funding_ts_1.fundingMoney)(Math.abs(board.revenue.revenue - need.revenue), currency) + ' of annual revenue.'] : [])] : []),
        ...(need?.measures ? [need.measures.label + ': ' + need.measures.target + ' needed, ' + need.measures.previous + ' on the record. ' + show(need.measures.multiple) + ' times your record.'] : []),
        ...(marginNeed?.measures ? [marginNeed.measures.label + ' on gross margin: ' + marginNeed.measures.target + ' needed, ' + marginNeed.measures.previous + ' on the record. ' + show(marginNeed.measures.multiple) + ' times your record.'] : []),
        ...(sensitivity ? ['With one customer more: ' + sensitivityText(more, entry) +
                '. With one customer fewer: ' + sensitivityText(fewer, entry) + '.'] : []),
        ...notes,
    ];
    if (!lines.length)
        lines.push('Confirm your figures to see what the programme must deliver.');
    const askSummary = (spend.value === undefined ? 'Spend: MISSING' : (0, roi_funding_ts_1.fundingMoney)(spend.value, spend.currency, false) + ' for ' + name.toLowerCase()) +
        '. Spend period: ' + missing(values.period) + '. Revenue per new customer: ' +
        (per.value === undefined ? 'MISSING' : (0, roi_funding_ts_1.fundingMoney)(per.value, per.currency, false) + ' (' + missing(values.revenueBasis) + ')') +
        '. Payback finance accepts: ' + (limit === undefined ? 'MISSING' : months(limit)) + '. Sales cycle: ' + (cycle === undefined ? 'MISSING' : months(cycle)) + '.';
    const financeNeeds = marginNeed ?? need;
    const minCustomers = financeNeeds?.counts.customers;
    const contribution = yearly === undefined ? undefined : margin === undefined ? yearly : yearly * margin / 100;
    const recovery = spend.value !== undefined && minCustomers !== undefined && contribution !== undefined && showFunnel
        ? (0, roi_funding_ts_1.cacPayback)(spend.value, minCustomers, contribution) : undefined;
    const date = values.start && values.fyStart && recovery && cycle !== undefined ?
        (0, roi_funding_ts_1.fundingRecovery)(values.start, cycle + (usageFirstYear ? 12 : recovery.months), Number(values.fyStart)) : '';
    const basis = margin !== undefined ? show(margin) + '% gross margin' : 'revenue. Gross margin: MISSING';
    const cash = recovery ? 'At that customer count, CAC is ' + (0, roi_funding_ts_1.fundingMoney)(recovery.cac, currency) +
        (usageFirstYear ? '. Payback uses the full first year receipts on ' : ' and payback is ' + months(recovery.months) + ' on ') + basis + '.' :
        'Payback basis: ' + basis + '.';
    const finance = [
        'Region: ' + missing(values.region) + '.',
        ...(financeNeeds ? [basisText(financeNeeds, currency, usageFirstYear) + ' required.'] : []), cash,
        date || (values.region === 'India' && !values.fyStart ? 'India convention: April to March. Confirm your financial year and start month.' : 'Spend and return financial years: MISSING.'),
        'Held out accounts and stop rule: part of the next release.',
    ];
    if (cycle !== undefined && cycle * 30 > 90)
        finance.push('At day 90 the sales cycle is open. Read meetings and opportunities.');
    const couldNotSettle = [...new Set(required)];
    return {
        name, group, classification, decline, askSummary, recordSummary, rateLines, rateGaps, headline, lines,
        primary, secondary, board, sensitivity, thin, firstRun, promises, proposalLines: narratives,
        finance, financeQuestions: (0, roi_funding_ts_1.fundingFinanceQuestions)(values.region), couldNotSettle,
    };
}
function sensitivityText(basis, entry) {
    const count = basis?.revenue.counts[entry];
    const multiple = basis?.revenue.measures?.multiple;
    const lines = [count === undefined ? undefined : countText(count, entry),
        multiple === undefined ? undefined : show(multiple) + ' times your record'];
    return lines.filter(Boolean).join(', ') || 'MISSING';
}
function rank(programmes) {
    const rows = programmes.map((programme, index) => ({
        index, name: programme.name, comparison: programme.primary?.revenue.measures, sensitivity: programme.sensitivity,
    }));
    const ranked = [...rows].sort((a, b) => (a.comparison?.multiple ?? Infinity) - (b.comparison?.multiple ?? Infinity) || a.index - b.index);
    const orderChanges = ranked.some((row, index) => {
        const nominal = row.comparison?.multiple;
        if (nominal === undefined)
            return false;
        return [row.sensitivity?.more, row.sensitivity?.fewer].some(test => test !== undefined && ranked.some((other, otherIndex) => other.comparison !== undefined && (index < otherIndex ? test > other.comparison.multiple : index > otherIndex && test < other.comparison.multiple)));
    });
    return { rows: ranked, orderChanges };
}
function buildWorkbench(input, confirmations, useReadValues = false) {
    const review = (0, roi_workbench_input_ts_1.intake)(input);
    const programmes = review.map((programme, index) => {
        const { values, issues } = (0, roi_workbench_input_ts_1.resolveChips)(programme, Array.isArray(confirmations) ? confirmations[index] : undefined, useReadValues);
        return assessProgramme(programme, values, issues);
    });
    const comparison = rank(programmes);
    const couldNotSettle = [...new Set(programmes.flatMap(programme => programme.couldNotSettle))];
    const inScope = programmes.filter(programme => !programme.decline);
    const financeQuestions = [...new Set(inScope.flatMap(programme => programme.financeQuestions))];
    const paper = inScope.length ? [
        'Funding case for finance', 'Worked backwards from your figures. Not a forecast.',
        ...programmes.flatMap(programme => programme.decline ? ['', programme.name, programme.decline] : [
            '', programme.name, programme.askSummary, programme.recordSummary,
            ...programme.finance.filter(line => !line.startsWith('Held out')),
            ...programme.rateGaps, ...programme.proposalLines.filter(line => line.startsWith('At your record')),
        ]),
        '', 'What your CFO will ask', ...financeQuestions,
        'Held out accounts and stop rule: part of the next release.',
        '', 'Could not settle', ...(couldNotSettle.length ? couldNotSettle : ['Does the record apply to this programme?']),
    ].join('\n') : '';
    const routes = [...new Set(programmes.map(programme => programme.group))].flatMap(group => {
        if (group === 'abm')
            return [{ label: 'Prioritise the accounts', url: roi_workbench_input_ts_1.WORKBENCH_ROUTES.abm }];
        if (group === 'events')
            return [{ label: 'Plan the event', url: roi_workbench_input_ts_1.WORKBENCH_ROUTES.events }];
        if (group === 'media')
            return [{ label: 'Scale Paid check', url: roi_workbench_input_ts_1.WORKBENCH_ROUTES.paid }];
        return [];
    });
    return { programmes, comparison, paper, couldNotSettle, routes, booking: roi_workbench_input_ts_1.WORKBENCH_ROUTES.booking };
}
//# sourceMappingURL=roi-workbench.js.map