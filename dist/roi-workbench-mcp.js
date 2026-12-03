"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mcpWorkbench = mcpWorkbench;
exports.workbenchText = workbenchText;
const escape_inputs_ts_1 = require("./escape-inputs.js");
const roi_workbench_ts_1 = require("./roi-workbench.js");
const roi_workbench_input_ts_1 = require("./roi-workbench-input.js");
const text = (value) => typeof value === 'string' ? value.trim() : '';
const field = /(?:^|[;\n])\s*(ask|record|proposal|programme\s+[1-3])\s*:/gi;
const workedBefore = /\b(?:last (?:time|quarter|year|cycle|list)|previous run|never (?:ran|run))\b/i;
const historicalCounts = /\d+\s+(?:meetings?|demos?|SQLs?|opportunities|customers?)\b/i;
const ownBudget = /\b(?:fund|spend|budget|payback|finance (?:accepts|wants))\b/i;
/** Use the workbench when the caller brings a funding ask and record in today's free text fields. */
function mcpWorkbench(args) {
    if (!args)
        return undefined;
    const solution = text(args.your_solution);
    const metrics = text(args.known_metrics);
    const process = text(args.current_process);
    const lines = [solution, metrics, process].filter(Boolean).join('\n');
    const fields = [...lines.matchAll(field)];
    if (!fields.length) {
        if ((0, roi_workbench_input_ts_1.consumerOnlySeller)(solution))
            return { decline: roi_workbench_input_ts_1.SELLER_SCOPE_DECLINE };
        const record = [metrics, process].filter(value => workedBefore.test(value)).join('\n');
        if (!record || !ownBudget.test(solution) || (!historicalCounts.test(record) && !/\bnever (?:ran|run)\b/i.test(record)))
            return undefined;
        const one = (0, roi_workbench_input_ts_1.caseInput)({ question: 1, programmes: [{ ask: solution, record, proposal: '' }] });
        return one && (0, roi_workbench_ts_1.buildWorkbench)(one, undefined, true);
    }
    const programmes = [];
    const newProgramme = (ask = '') => ({ ask, record: '', proposal: '' });
    const unlabelled = lines.slice(0, fields[0].index).trim();
    if ((0, roi_workbench_input_ts_1.consumerOnlySeller)(unlabelled))
        return { decline: roi_workbench_input_ts_1.SELLER_SCOPE_DECLINE };
    let active = newProgramme(unlabelled);
    for (const [index, match] of fields.entries()) {
        const name = match[1].toLowerCase();
        const value = lines.slice(match.index + match[0].length, fields[index + 1]?.index).trim();
        if (name.startsWith('programme')) {
            if (active.record || active.proposal || programmes.length || index > 0 && active.ask)
                programmes.push(active);
            active = newProgramme(value);
        }
        else if (name === 'ask' || name === 'record' || name === 'proposal')
            active[name] = value;
    }
    programmes.push(active);
    if (programmes.some(programme => (0, roi_workbench_input_ts_1.consumerOnlySeller)(programme.ask)))
        return { decline: roi_workbench_input_ts_1.SELLER_SCOPE_DECLINE };
    const question = programmes.length === 1 && active.proposal ? 5 : 1;
    const input = (0, roi_workbench_input_ts_1.caseInput)({ question, programmes });
    return input && (0, roi_workbench_ts_1.buildWorkbench)(input, undefined, true);
}
function workbenchText(result) {
    if ('decline' in result)
        return result.decline;
    const sections = result.programmes.flatMap(programme => programme.decline ? [programme.decline, ''] : [
        '## ' + programme.name, '### The ask', programme.askSummary,
        '### Your record', programme.recordSummary, ...programme.rateLines, ...programme.rateGaps,
        '### ' + programme.headline, ...programme.lines, ...programme.proposalLines, '',
    ]);
    if (result.comparison.rows.length > 1) {
        sections.push('## Programmes side by side');
        for (const row of result.comparison.rows) {
            sections.push(row.name + ': ' + (row.comparison ? row.comparison.multiple.toFixed(2).replace(/\.?0+$/, '') + ' times your record' : 'MISSING'));
        }
        if (result.comparison.orderChanges)
            sections.push('Order changes if one deal moves.');
        sections.push('');
    }
    if (result.programmes.some(programme => !programme.decline)) {
        sections.push('## The paper for finance', result.paper, '');
    }
    return (0, escape_inputs_ts_1.escapeText)(sections.join('\n')) + '\n' +
        result.routes.map(route => '[' + route.label + '](' + route.url + ')\n').join('') +
        '[Book 45 minutes to fine tune](' + roi_workbench_input_ts_1.WORKBENCH_ROUTES.booking + ')';
}
//# sourceMappingURL=roi-workbench-mcp.js.map