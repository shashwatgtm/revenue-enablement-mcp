#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SERVER_VERSION = exports.SERVER_NAME = void 0;
exports.createServer = createServer;
const missing_input_ts_1 = require("./missing-input.js");
const input_evidence_ts_1 = require("./input-evidence.js");
const reader_actions_ts_1 = require("./reader-actions.js");
const deal_coach_rules_ts_1 = require("./deal-coach-rules.js");
const deal_coach_facts_ts_1 = require("./deal-coach-facts.js");
const region_reader_ts_1 = require("./region-reader.js");
const echo_layer_ts_1 = require("./echo-layer.js");
const pricing_lines_ts_1 = require("./pricing-lines.js");
const region_adapter_ts_1 = require("./region-adapter.js");
const price_comparison_ts_1 = require("./price-comparison.js");
const verticals_ts_1 = require("./verticals.js");
const software_policy_ts_1 = require("./software-policy.js");
const roi_scope_ts_1 = require("./roi-scope.js");
const build_profile_ts_1 = require("./build-profile.js");
const reserve_tools_ts_1 = require("./reserve-tools.js");
const widget_layer_ts_1 = require("./widget-layer.js");
const wave2_checkers_ts_1 = require("./wave2-checkers.js");
const text_signals_ts_1 = require("./text-signals.js");
const decision_limits_ts_1 = require("./decision-limits.js");
const text_signals_ts_2 = require("./text-signals.js");
const text_signals_ts_3 = require("./text-signals.js");
const text_signals_ts_4 = require("./text-signals.js");
/**
 * Revenue Enablement MCP v1.0.0
 * Deal Strategy, ROI Calculators, Account Planning & Sales Enablement
 *
 * Tools: 12 total
 * 1. account_plan_builder - Strategic account plans with power mapping
 * 2. deal_strategy_coach - Deal-specific winning strategies
 * 3. discovery_question_bank - MEDDPICC/BANT/SPICED contextual questions
 * 4. roi_business_case_builder - Quantified value with sources
 * 5. mutual_action_plan_generator - Collaborative close plans
 * 6. win_loss_analyzer - Pattern detection from deal outcomes
 * 7. proposal_section_writer - Customized proposal content
 * 8. email_sequence_generator - Multi-touch cadences by persona
 * 9. demo_script_builder - Outcome-focused demo flows
 * 10. pricing_negotiation_guide - Value defense frameworks
 * 11. champion_enablement_kit - Internal selling tools
 * 12. competitive_trap_setter - Landmine questions for deals
 */
const index_js_1 = require("@modelcontextprotocol/sdk/server/index.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const types_js_1 = require("@modelcontextprotocol/sdk/types.js");
const escape_inputs_ts_1 = require("./escape-inputs.js");
const dealtext_ts_1 = require("./dealtext.js");
const answers_ts_1 = require("./answers.js");
const rw1_account_ts_1 = require("./rw1-account.js");
const rw1_map_ts_1 = require("./rw1-map.js");
const concern_types_ts_1 = require("./concern-types.js");
const rw1_roi_ts_1 = require("./rw1-roi.js");
const rw_demo_ts_1 = require("./rw-demo.js");
const rw_champion_ts_1 = require("./rw-champion.js");
const rw_discovery_ts_1 = require("./rw-discovery.js");
const sector_read_ts_1 = require("./sector-read.js");
const verticals_ts_2 = require("./verticals.js");
// Text only (run 9): common words that may open an input phrase. Mid-sentence, only these are lowered
// ("Fewer failed deliveries" becomes "fewer failed deliveries"). Any other capitalised word is kept as typed, because it may be a
// name or an acronym ("Salesforce data you can trust", "Microsoft Teams approvals", "AI deal scoring", "CRM hygiene").
const COMMON_WORDS = new Set(('a an the this that these those our your their my its his her we you they it me us them all any each every ' +
    'both either neither no not none some many much more most less least fewer few several other another such ' +
    'same own only just even also still very too so as than then there here what which who whom whose when where ' +
    'why how whether if because while until unless though although since once after before during about above ' +
    'across against along among around at by for from in into inside near of off on onto out outside over past ' +
    'per through throughout to toward towards under underneath up upon via with within without is are was were be ' +
    'been being am do does did done doing have has had having can could will would shall should may might must ' +
    'need needs needed get gets got getting give gives gave make makes made let lets keep keeps put puts take ' +
    'takes took see sees show shows find finds know knows think go goes going come comes one two three four five ' +
    'six seven eight nine ten first second third last next new old big small large tiny long short high low full ' +
    'half whole top bottom early late fast faster fastest quick quicker quickest slow slower easy easier easiest ' +
    'simple simpler hard harder better best good great strong stronger weak weaker clear clearer real true right ' +
    'wrong free open closed live smart smarter lean cheaper cheap safe safer secure accurate reliable consistent ' +
    'predictable visible instant instantly automatic automatically manual custom modern legacy digital online ' +
    'offline mobile remote local global central single multiple multi daily weekly monthly quarterly yearly ' +
    'annual real-time realtime end self self-serve self-service one-tap one-click two-way no-code low-code always ' +
    'never often sometimes usually now today tomorrow soon yet again ever already almost nearly exactly directly ' +
    'fully truly entirely highly deeply readily cut cuts reduce reduces reduction lower lowers raise raises boost ' +
    'boosts grow grows growth increase increases improve improves save saves saving savings win wins earn earns ' +
    'drive drives drove speed speeds scale scales help helps support supports enable enables deliver delivers ' +
    'offer offers provide provides build builds create creates launch launches ship ships track tracks measure ' +
    'measures manage manages plan plans run runs start starts stop stops ends avoid avoids prevent prevents ' +
    'remove removes replace replaces fix fixes solve solves close closes book books send sends share shares sync ' +
    'syncs connect connects integrate integrates automate automates simplify simplifies streamline streamlines ' +
    'centralise centralize unify unifies align aligns turn turns spend spends lose loses miss misses waste wastes ' +
    'struggle struggles fail fails hit hits meet meets reach reaches use uses sell sells buy buys pay pays charge ' +
    'charges hire hires onboard onboards train trains coach coaches forecast forecasts prioritise prioritize ' +
    'qualify qualifies convert converts retain retains renew renews expand expands upsell engage engages nurture ' +
    'nurtures personalise personalize target targets segment segments score scores rank ranks route routes assign ' +
    'assigns approve approves review reviews report reports alert alerts notify notifies remind reminds schedule ' +
    'schedules reschedule reschedules capture captures collect collects clean cleans enrich enriches verify ' +
    'verifies protect protects comply complies audit audits monitor monitors test tests learn learns understand ' +
    'understands explain explains answer answers ask asks call calls email emails text texts chat message ' +
    'messages post posts publish publishes write writes read reads edit edits search searches data insights ' +
    'insight analytics reporting dashboards dashboard pipeline pipelines revenue revenues sales marketing success ' +
    'service services product products platform platforms software tool tools app apps system systems process ' +
    'processes workflow workflows team teams people customers customer clients client users user buyers buyer ' +
    'prospects prospect leads lead accounts account deals deal opportunities opportunity contracts contract ' +
    'renewals renewal churn retention onboarding adoption activation engagement conversion conversions demand ' +
    'cost costs price prices pricing budget budgets value roi time times hours days weeks months minutes setup ' +
    'set-up implementation integration integrations security compliance privacy risk risks errors error mistakes ' +
    'issues issue problems problem pain pains gaps gap delays delay bottlenecks friction complexity visibility ' +
    'control access approvals approval handoffs handoff meetings meeting bookings ' +
    'booking reminders reminder cancellations staff employees employee managers manager ' +
    'leaders leader executives reps rep agents agent partners partner vendors vendor suppliers supplier companies ' +
    'company businesses business organisations organizations enterprises enterprise startups startup founders ' +
    'founder owners owner operations operators finance hr legal procurement engineering developers developer ' +
    'admins admin inbound outbound content campaigns campaign ads events event webinars webinar messaging ' +
    'positioning brand trust quality accuracy efficiency productivity performance results outcomes outcome impact ' +
    'coverage capacity forecasting planning scheduling tracking billing invoicing payments payment payroll hiring ' +
    'recruiting training coaching selling buying spending waiting missing losing paper spreadsheets spreadsheet ' +
    'phone inboxes inbox documents document files file forms form tasks task projects project orders order ' +
    'inventory shipping delivery deliveries returns tickets ticket cases case questions question requests request ' +
    'feedback surveys survey notes note records record lists list numbers number figures figure metrics metric ' +
    'goals goal quotas quota territory territories regions region markets market industry industries verticals ' +
    'vertical category categories competitors competitor alternatives alternative options option features feature ' +
    'modules module add-ons tiers tier seats seat licenses license usage traffic visits visitors signups signup ' +
    'trials trial demos demo proposals proposal quotes quote invoices invoice common key main core major minor ' +
    'basic advanced practical proven essential critical important urgent hidden obvious step steps step-by-step ' +
    'approach approaches guide guides framework frameworks strategy strategies playbook playbooks checklist ' +
    'checklists practice practices trend trends future state lesson lessons tip tips way ways idea ideas reason ' +
    'reasons sign signs rule rules example examples mistake myth myths truth truths secret secrets habit habits ' +
    'principle principles pattern patterns everything nothing something anything everyone nobody someone work ' +
    'world life thing things part parts point points story stories change changes shift shifts move moves loss ' +
    'losses level levels stage stages phase phases week month year day higher bigger smaller larger shorter ' +
    'longer greater happier healthier cleaner smooth smoother seamless effortless painless hassle-free ' +
    'frictionless repeatable scalable flexible affordable transparent unified zero unlimited endless entire ' +
    'complete total actionable measurable shorten shortens stay stays handle handles prove proves focus focuses ' +
    'switch switches eliminate eliminates minimise minimize maximise maximize accelerate accelerates ensure ' +
    'ensures empower empowers unlock unlocks discover discovers spot spots catch catches detect detects predict ' +
    'predicts recover recovers resolve resolves respond responds reply replies follow follows hear hears worst ' +
    'lost won ').split(/\s+/).filter(Boolean));
// A word counts as common when it is in the list, or ends in -ing or -ed ("Automated", "Missing"). A hyphenated
// word counts by its first part ("Two-way", "No-code").
function isCommonWord(word) {
    const head = word.split('-')[0].replace(/[^A-Za-z']+$/, '');
    if (!/^[A-Z][a-z']*$/.test(head) || head === 'I' || /[A-Z]/.test(word.slice(1)))
        return false;
    const w = head.toLowerCase();
    return COMMON_WORDS.has(w) || (w.length > 4 && /(?:ing|ed)$/.test(w));
}
// Text only (run 10): names that keep their capital when they open an input phrase placed mid-sentence. The list holds
// common product and company names and the names found in the test inputs; other names are kept by the rules below.
const KNOWN_NAMES = new Set(('Salesforce Microsoft Slack HubSpot LinkedIn Google Gmail Outlook Excel Zoom Zendesk Jira Notion Shopify Stripe ' +
    'Marketo Pardot Gong Intercom Freshworks Oracle SAP Workday ServiceNow Snowflake Tableau Asana Trello Dropbox ' +
    'Apple Amazon AWS Azure Facebook Instagram WhatsApp YouTube Sam ' +
    // Run 22 round 3: browsers, systems and developer tools that open a weak point or a pain ("Chrome dev tools were not accurate")
    'Chrome Firefox Safari Edge Android iOS Windows Linux macOS GitHub GitLab Docker Kubernetes ' +
    // Run 11: the company and competitor names in the test inputs and the page examples (run 19: the invented example names).
    'Bengaluru Clari Northwind Metricly Lanehop Branchwire Answerloop Cloudmoat Spendrill Shelfwalk').split(/\s+/).filter(Boolean));
function bareWord(word) {
    return word.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');
}
function isKnownName(word) {
    const w = bareWord(word);
    return KNOWN_NAMES.has(w) || KNOWN_NAMES.has(w.split(/['-]/)[0]);
}
// Run 11: a known name typed in lower case gets its capitals back ("bengaluru teams" becomes "Bengaluru teams"). Names
// that are also ordinary words (Slack, Zoom, Notion, Gong, Sam ...) are kept when typed with a capital, never raised.
const PLAIN_WORDS = new Set('slack zoom notion excel oracle stripe apple amazon gong sam outlook workday snowflake asana tableau intercom sap azure chrome safari edge windows android linux docker'.split(' '));
const NAME_BY_LOWER = new Map([...KNOWN_NAMES].filter(n => !PLAIN_WORDS.has(n.toLowerCase())).map(n => [n.toLowerCase(), n]));
function fixNames(phrase) {
    return phrase.replace(/[A-Za-z]+/g, w => (w === w.toLowerCase() && NAME_BY_LOWER.get(w)) || w);
}
// Run 11: a job title in running text is all lower case ("head of marketing", "operations director"); names and
// acronyms in it keep their capitals ("VP of sales", "director of Salesforce operations").
const JOB_WORD = /^(?:head|directors?|managers?|chief|officers?|president|coordinators?|supervisors?|specialists?|administrators?)$/i;
function isJobTitle(phrase) {
    const w = phrase.trim().split(/\s+/).map(bareWord);
    return w.length <= 6 && w.some((x, i) => JOB_WORD.test(x) && (x.toLowerCase() !== 'head' || (w[i + 1] || '').toLowerCase() === 'of'));
}
function lowerJobTitle(phrase) {
    return phrase.trim().split(/(\s+)/).map(w => (/^[A-Z][a-z'-]+\W*$/.test(w) && !isKnownName(w) ? w.charAt(0).toLowerCase() + w.slice(1) : w)).join('');
}
// Run 10: the first word of an input phrase keeps its capital only when it is a known name, has an inner capital or is
// all capitals (HubSpot, AI, CRM), holds a digit (B2B, Q4), or starts a name of two words: the next word is capitalised
// too (New York, Example Logistics Co, Competitor A) and is not a known name on its own ("Native Salesforce" is not a name).
// Run 11: a one-letter word keeps its capital (I, X), and a common first word never makes the next word a name ("For
// Lanehop route planning" becomes "for Lanehop route planning"), unless the next word is a one-letter label after
// a noun (Competitor A) or the phrase opens with three capitalised words (Example Logistics Co).
function keepsFirstCapital(word, next, third = '') {
    const w = bareWord(word);
    if (!/^[A-Z]/.test(w) || (w.length === 1 && !(w === 'A' && next)) || isKnownName(w))
        return true; // the article A is not a one-letter name
    if (/[A-Z0-9]/.test(w.slice(1)))
        return true;
    const n = bareWord(next || '');
    if (!/^[A-Z](?:[a-z]+(?:['-][a-z]+)*)?$/.test(n) || isKnownName(n))
        return false;
    if (!isCommonWord(w) || w === 'New')
        return true; // New York, New Delhi
    if (n.length === 1)
        return !/^(?:for|with|from|to|of|in|on|at|by|and|or|the|a|an|into|about|why|how|what|when|where|who|your|our|their|my|this|that)$/i.test(w);
    return /^[A-Z][a-z]/.test(bareWord(third || ''));
}
// An input phrase placed mid-sentence: its first word is lowered unless keepsFirstCapital() keeps it
// ("Native Salesforce integration" becomes "native Salesforce integration"; "Salesforce data you can trust" stays).
function lowerFirstIfCommon(phrase) {
    const t = fixNames(phrase.trim());
    if (isJobTitle(t))
        return (0, escape_inputs_ts_1.escapePiece)(lowerJobTitle(t));
    const parts = t.split(/(\s+)/);
    if (keepsFirstCapital(parts[0] || '', parts[2] || '', parts[4] || ''))
        return (0, escape_inputs_ts_1.escapePiece)(t);
    parts[0] = parts[0].replace(/[A-Z]/, c => c.toLowerCase());
    // Run 11: after a lowered first word, a capitalised common second word is lowered too ("why forecasting matters now").
    if (parts[2] && isCommonWord(parts[2]))
        parts[2] = parts[2].charAt(0).toLowerCase() + parts[2].slice(1);
    return (0, escape_inputs_ts_1.escapePiece)(parts.join(''));
}
// The same for a whole phrase (this replaces a plain toLowerCase(), which also lowered names and acronyms): the first
// word follows the rule above, and a later word is lowered only when it is a common word. A capitalised word straight
// after a kept name stays too, so a name of two words keeps both ("Microsoft Teams approvals").
function lowerCommonWords(phrase) {
    let afterName = false;
    let first = true;
    const t = fixNames(phrase.trim());
    if (isJobTitle(t))
        return (0, escape_inputs_ts_1.escapePiece)(lowerJobTitle(t));
    const parts = t.split(/(\s+)/);
    return (0, escape_inputs_ts_1.escapePiece)(parts.map((w, i) => {
        if (!w.trim())
            return w;
        const lower = first ? !keepsFirstCapital(w, parts[i + 2] || '', parts[i + 4] || '') : !afterName && isCommonWord(w);
        first = false;
        afterName = !lower && /^[A-Z]/.test(w);
        return lower ? w.replace(/[A-Z]/, c => c.toLowerCase()) : w;
    }).join(''));
}
// Text only (run 9): a phrase that starts a sentence, a heading or a table cell starts with a capital. A first word
// written with a small letter and an inner capital (iPhone, eBay) is a name and is kept as typed.
function cap(phrase) {
    const t = fixNames(phrase.trim());
    if (/^[a-z]+[A-Z]/.test(t.split(/\s+/)[0] || ''))
        return (0, escape_inputs_ts_1.escapePiece)(t);
    return (0, escape_inputs_ts_1.escapePiece)(t.charAt(0).toUpperCase() + t.slice(1));
}
// Run 40S3 (40S2-4): proposal_section_writer puts implementation_approach alone at the start of its own line and then its own
// ".", so a value of only 1 to 9 digits ("2024") became a numbered item. Such a value gets a backslash before its first digit
// ("\\2024."), the same visible backslash the escape pass writes before a digits line the caller started. Any other value is
// returned as it is (ordinary answers do not change).
function lineStartDigits(v) {
    return /^[0-9]{1,9}$/.test(v) ? `\\${v}` : v;
}
// ============================================================================
// TOOL DEFINITIONS
// ============================================================================
const tools = {
    // Tool 1: Account Plan Builder
    account_plan_builder: {
        name: 'account_plan_builder',
        description: "Helps you decide how to grow an account in the next 90 days. You give the account name, plus contacts, products, threats and notes if you have them. You get a strategic account plan: a power map with one row per contact you name, whitespace analysis, competitive questions, an answer for each objection and a 90 day plan. It does not look the account up. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of deal_strategy_coach when you need an account-wide 90-day growth plan spanning contacts and products.",
        inputSchema: {
            type: 'object',
            properties: {
                account_name: {
                    type: 'string',
                    description: "Company/account name. Format is text. For example, \"an approved anonymous manufacturer\"."
                },
                industry: {
                    type: 'string',
                    description: "Industry vertical. Format is text. For example, \"manufacturing\"."
                },
                current_arr: {
                    type: 'number',
                    minimum: 0,
                    description: "Current ARR with this account (0 for prospects). Format is a JSON number. For example, 12."
                },
                known_contacts: {
                    type: 'string',
                    description: "Known contacts and their roles, one per line or separated by semicolons, for example: Head of RevOps (champion); CFO. Each entry becomes one row, so put other notes in account notes. Format is text."
                },
                current_products: {
                    type: 'string',
                    description: "Products/services they currently use from you. Format is text. For example, \"manual invoice review\"."
                },
                expansion_opportunities: {
                    type: 'string',
                    description: "Potential expansion areas or whitespace. Format is text. For example, \"extend the pilot to a second finance team\"."
                },
                competitive_threats: {
                    type: 'string',
                    description: "Known competitors in the account. Format is text. For example, \"renewal decision depends on a documented approval process\"."
                },
                your_solution: {
                    type: 'string',
                    description: "Your product/service offering. Format is text. For example, \"invoice review service\"."
                },
                account_notes: {
                    type: 'string',
                    description: "Any additional context about the account. Format is text. For example, \"quarterly review completed with the finance lead\"."
                }
            },
            required: ['account_name']
        }
    },
    // Tool 2: Deal Strategy Coach
    deal_strategy_coach: {
        name: 'deal_strategy_coach',
        description: "Helps you decide what to do next to move a deal. You give the deal name and stage, plus competitors, stakeholder positions and blockers. You get a deal health score, a strategy for the stage, next steps and risks to handle. Ask the user to confirm blocker status, economic buyer engagement, incumbent status and project status when those facts affect the score; typed facts take precedence over text. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of mutual_action_plan_generator when you need to diagnose deal health and choose the next move.",
        inputSchema: {
            type: 'object',
            properties: {
                blocker_status: { type: 'string', enum: ['none', 'present', 'unknown'], description: "Ask whether any blocker is present. A confirmed typed fact overrides word reading. Format is text using one of the listed labels. For example, \"none\"." },
                economic_buyer_engagement: { type: 'string', enum: ['engaged', 'not_engaged', 'unknown'], description: "Ask whether the budget holder actively participates in this decision. Overrides word reading. Format is text using one of the listed labels. For example, \"engaged\"." },
                incumbent_status: { type: 'string', enum: ['present', 'none', 'unknown'], description: "Ask whether the buyer already uses a competing supplier. Overrides word reading. Format is text using one of the listed labels. For example, \"present\"." },
                project_status: { type: 'string', enum: ['active', 'cancelled', 'unknown'], description: "Ask whether the project is still active. A cancelled project is held, without a close plan. Format is text using one of the listed labels. For example, \"active\"." },
                deal_name: {
                    type: 'string',
                    description: "Deal/opportunity name. Format is text. For example, \"annual renewal\"."
                },
                deal_value: {
                    type: 'number',
                    minimum: 0,
                    description: "Deal value in dollars. Format is a JSON number. For example, 12."
                },
                deal_stage: {
                    type: 'string',
                    enum: ['prospecting', 'discovery', 'demo', 'proposal', 'negotiation', 'closing', 'stuck'],
                    description: "Current deal stage. Format is text using one of the listed labels. For example, \"prospecting\"."
                },
                days_in_stage: {
                    type: 'number',
                    minimum: 0,
                    description: "Days the deal has been in current stage. Format is a JSON number. For example, 12."
                },
                champion_status: {
                    type: 'string',
                    enum: ['no_champion', 'potential_champion', 'confirmed_champion', 'multi_threaded'],
                    description: "Champion identification status. Format is text using one of the listed labels. For example, \"no_champion\"."
                },
                economic_buyer: {
                    type: 'string',
                    description: "Economic buyer name and engagement level. Format is text. For example, \"finance director\"."
                },
                competitors: {
                    type: 'string',
                    description: "Competitors in the deal and their position. Format is text. For example, \"the current manual review process\"."
                },
                blockers: {
                    type: 'string',
                    description: "Known blockers or objections. Format is text. For example, \"budget approval pending\"."
                },
                next_steps: {
                    type: 'string',
                    description: "Currently planned next steps. Format is text. For example, \"schedule an exception review with the finance owner\"."
                },
                close_date: {
                    type: 'string',
                    description: "Target close date. Format is text. For example, \"2026-11-17\"."
                },
                your_solution: {
                    type: 'string',
                    description: "What you are selling. Format is text. For example, \"invoice review service\"."
                }
            },
            required: ['deal_name', 'deal_stage']
        }
    },
    // Tool 3: Discovery Question Bank
    discovery_question_bank: {
        name: 'discovery_question_bank',
        description: "Helps you decide what to ask on a discovery call. You give the framework you use (MEDDPICC, BANT, SPICED, Challenger, Gap Selling or all five) and what you already know about the prospect. You get an opening for the conversation, questions in the language of the prospect's sector and on what your solution covers, questions for each part of the framework, a closing and what to say to an objection. It uses only the inputs you give and says which it did not get. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of customer_interview_kit when you need sales qualification questions for a live opportunity.",
        inputSchema: {
            type: 'object',
            properties: {
                contact_permission: { type: 'string', enum: ['allowed', 'declined', 'unknown'], description: "Optional confirmed fact. Ask whether this person permits further contact; this answer overrides contact-refusal wording in the notes. Format is text using one of the listed labels. For example, \"allowed\"." },
                framework: {
                    type: 'string',
                    enum: ['meddpicc', 'bant', 'spiced', 'challenger', 'gap_selling', 'all'],
                    description: "Discovery framework to use. Format is text using one of the listed labels. For example, \"meddpicc\"."
                },
                prospect_industry: {
                    type: 'string',
                    description: "Prospect industry for context. Format is text. For example, \"manufacturing\"."
                },
                prospect_role: {
                    type: 'string',
                    description: "Role of person you are meeting with. Format is text. For example, \"finance director\"."
                },
                known_pain_points: {
                    type: 'string',
                    description: "Pain points already identified. Format is text. For example, \"invoice exceptions delay month-end close\"."
                },
                known_metrics: {
                    type: 'string',
                    description: "Metrics/KPIs already discussed. Format is text. For example, \"median approval time measured monthly\"."
                },
                deal_stage: {
                    type: 'string',
                    enum: ['first_call', 'discovery', 'deep_dive', 'technical', 'executive'],
                    description: "Stage of conversation. Format is text using one of the listed labels. For example, \"first_call\"."
                },
                your_solution: {
                    type: 'string',
                    description: "Your product/solution for relevant questions. Format is text. For example, \"invoice review service\"."
                },
                gaps_to_fill: {
                    type: 'string',
                    description: "Specific information gaps to address. Format is text. For example, \"confirm who approves invoice exceptions\"."
                }
            },
            required: ['framework']
        }
    },
    // Tool 4: ROI Business Case Builder
    roi_business_case_builder: {
        name: 'roi_business_case_builder',
        description: "Helps you decide how to build an ROI case the buyer's finance team can check. You give your solution, its main value driver and the buyer's own figures: an annual value estimate, or current annual cost with the expected improvement percent. With them you get the ROI, payback, three year value and sensitivity. Without them it shows no ROI: it names the inputs to add and gives the structure of the case (the cost lines to price, your quoted results as reference points, the questions to ask). Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of pricing_negotiation_guide when you need a buyer-checkable financial case before negotiating terms.",
        inputSchema: {
            type: 'object',
            properties: {
                customer_name: {
                    type: 'string',
                    description: "Customer/prospect name. Format is text. For example, \"an approved anonymous manufacturer\"."
                },
                industry: {
                    type: 'string',
                    description: "The customer's industry, in any words. Used for wording and sector notes only: no industry figure is applied to the calculation. A return needs the buyer's own figures (annual value estimate, or current annual cost with expected improvement percent). Format is text. For example, \"manufacturing\"."
                },
                company_size: {
                    type: 'string',
                    enum: ['startup', 'smb', 'mid_market', 'enterprise'],
                    description: "Company size tier. Format is text using one of the listed labels. For example, \"startup\"."
                },
                annual_revenue: {
                    type: 'number',
                    minimum: 0,
                    description: "Customer annual revenue. Shown as your input; it is not turned into a value. Format is a JSON number. For example, 24000."
                },
                employee_count: {
                    type: 'number',
                    minimum: 0,
                    description: "Number of employees. Shown as your input; it is not turned into a value. Format is a JSON number. For example, 12."
                },
                your_solution: {
                    type: 'string',
                    description: "Your product/solution. Format is text. For example, \"invoice review service\"."
                },
                solution_price: {
                    type: 'number',
                    minimum: 0,
                    description: "Annual cost of your solution. Format is a JSON number. For example, 24000."
                },
                primary_value_driver: {
                    type: 'string',
                    enum: ['revenue_increase', 'cost_reduction', 'productivity', 'risk_mitigation', 'multiple'],
                    description: "Primary value category. Format is text using one of the listed labels. For example, \"revenue_increase\"."
                },
                known_metrics: {
                    type: 'string',
                    description: "List prospect metrics or quoted results as reference points. For the first-year investment, also include the one-time implementation cost in USD from the current signed or approved quote. Keep its amount and quote status together. The buyer's value comes from current annual cost and expected improvement percent, or annual value estimate. Format is text."
                },
                current_annual_cost: {
                    type: 'number',
                    minimum: 0,
                    description: "Optional: what the problem or the current process costs the buyer a year, in dollars (their figure). Format is a JSON number. For example, 24000."
                },
                expected_improvement_percent: {
                    type: 'number',
                    minimum: 0,
                    maximum: 100,
                    description: "Optional: the share of that annual cost the buyer expects to save, in percent (their figure). Format is a JSON number. For example, 30."
                },
                annual_value_estimate: {
                    type: 'number',
                    minimum: 0,
                    description: "Optional: the buyer's own estimate of the annual value in dollars; used as the value when given. Format is a JSON number. For example, 24000."
                },
                current_process: {
                    type: 'string',
                    description: "How they do it today. Separate the ways of working with a semicolon: each becomes a cost line to price. Not used in the calculation. Format is text. For example, \"manual invoice review\"."
                },
                implementation_timeline: {
                    type: 'string',
                    description: "Expected implementation time. Shown in the output; not used in the calculation. Format is text. For example, \"six weeks\"."
                }
            },
            required: ['your_solution', 'primary_value_driver']
        }
    },
    // Tool 5: Mutual Action Plan Generator
    mutual_action_plan_generator: {
        name: 'mutual_action_plan_generator',
        description: "Helps you decide what has to happen, by whom and when, for a deal to sign on time. You give the deal name and the target close date, plus the current stage, the buyer's champion, economic buyer and evaluators, known requirements and process steps if you have them. You get a close plan both sides can work from, with milestones, owners and dates. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of deal_strategy_coach when you need dated milestones and owners for an agreed close target.",
        inputSchema: {
            type: 'object',
            properties: {
                deal_name: {
                    type: 'string',
                    description: "Deal/opportunity name. Format is text. For example, \"annual renewal\"."
                },
                target_close_date: {
                    type: 'string',
                    description: "Target close date (YYYY-MM-DD). A Saturday or Sunday date moves to the Friday before, and the plan says so. Format is text in YYYY-MM-DD form. For example, \"2026-11-17\"."
                },
                current_stage: {
                    type: 'string',
                    enum: ['discovery', 'evaluation', 'proposal', 'negotiation', 'procurement'],
                    description: "Current deal stage. Format is text using one of the listed labels. For example, \"discovery\"."
                },
                buyer_champion: {
                    type: 'string',
                    description: "Champion name and title. Format is text. For example, \"finance director\"."
                },
                economic_buyer: {
                    type: 'string',
                    description: "Economic buyer name and title. Format is text. For example, \"finance director\"."
                },
                technical_evaluators: {
                    type: 'string',
                    description: "Technical evaluators involved. Format is text. For example, \"procurement lead and security reviewer\"."
                },
                procurement_contact: {
                    type: 'string',
                    description: "Procurement contact if known. Format is text. For example, \"procurement lead and security reviewer\"."
                },
                known_requirements: {
                    type: 'string',
                    description: "Known requirements or evaluation criteria. Format is text. For example, \"confirm who approves invoice exceptions\"."
                },
                known_process_steps: {
                    type: 'string',
                    description: "Known steps in their buying process, separated by semicolons or new lines (for example: Pilot; security review; procurement). Each step becomes its own milestone. Format is text."
                },
                blockers: {
                    type: 'string',
                    description: "Known blockers or concerns. Format is text. For example, \"budget approval pending\"."
                },
                your_solution: {
                    type: 'string',
                    description: "What you are selling. Format is text. For example, \"invoice review service\"."
                }
            },
            required: ['deal_name', 'target_close_date']
        }
    },
    // Tool 6: Win/Loss Analyzer
    win_loss_analyzer: {
        name: 'win_loss_analyzer',
        description: "Helps you decide why you won or lost and what to change. You give the details of one deal, a competitor pattern or a set of deals. You get a short write up that names the outcome, the stated reason in the buyer's words, what the reason points to and what the buyer weighed, then questions for the review call and sector notes. It adds no figure or reason you did not give, and says what a missing outcome or reason would add. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of deal_strategy_coach when you need to learn from completed outcomes and stated buyer reasons.",
        inputSchema: {
            type: 'object',
            properties: {
                analysis_type: {
                    type: 'string',
                    enum: ['single_deal', 'deal_portfolio', 'competitor_analysis', 'loss_pattern'],
                    description: "Type of analysis. Format is text using one of the listed labels. For example, \"single_deal\"."
                },
                deal_outcome: {
                    type: 'string',
                    enum: ['won', 'lost', 'no_decision', 'mixed'],
                    description: "Deal outcome for single deal analysis. Format is text using one of the listed labels. For example, \"won\"."
                },
                deal_details: {
                    type: 'string',
                    description: "Deal details, can be rough notes, CRM export, or structured data. Format is text. For example, \"renewal was paused because budget approval was delayed\"."
                },
                loss_reason: {
                    type: 'string',
                    description: "Stated loss reason (for lost deals). Format is text. For example, \"two deals paused after budget review\"."
                },
                competitor_won: {
                    type: 'string',
                    description: "Competitor who won (if applicable). Format is text. For example, \"the current manual review process\"."
                },
                deal_value: {
                    type: 'number',
                    minimum: 0,
                    description: "Deal value. Format is a JSON number. For example, 12."
                },
                sales_cycle_days: {
                    type: 'number',
                    minimum: 0,
                    description: "Length of sales cycle. Format is a JSON number. For example, 12."
                },
                stakeholders_involved: {
                    type: 'string',
                    description: "Key stakeholders and their positions. Format is text. For example, \"procurement lead and security reviewer\"."
                },
                your_solution: {
                    type: 'string',
                    description: "What you were selling. Format is text. For example, \"invoice review service\"."
                },
                multiple_deals: {
                    type: 'string',
                    description: "For portfolio analysis: summary of multiple deals. Format is text. For example, \"renewal was paused because budget approval was delayed\"."
                }
            },
            required: ['analysis_type']
        }
    },
    // Tool 7: Proposal Section Writer
    proposal_section_writer: {
        name: 'proposal_section_writer',
        description: "Helps you decide what to write in one proposal section for a buyer. You give the section you need (such as an executive summary, solution overview or pricing justification), your solution, the buyer's challenges, your differentiators, pricing and success measures. You get that section in sentences built from your inputs, with sector notes. It invents no figure, customer or date, and says once which inputs were not given. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of champion_enablement_kit when you need one seller-authored proposal section for the buyer.",
        inputSchema: {
            type: 'object',
            properties: {
                section_type: {
                    type: 'string',
                    enum: ['executive_summary', 'problem_statement', 'solution_overview', 'implementation_plan', 'pricing_justification', 'risk_mitigation', 'success_metrics', 'company_overview', 'case_studies', 'next_steps'],
                    description: "Proposal section to generate. Format is text using one of the listed labels. For example, \"executive_summary\"."
                },
                customer_name: {
                    type: 'string',
                    description: "Customer name. Format is text. For example, \"an approved anonymous manufacturer\"."
                },
                customer_industry: {
                    type: 'string',
                    description: "Customer industry. Format is text. For example, \"manufacturing\"."
                },
                primary_audience: {
                    type: 'string',
                    enum: ['c_suite', 'vp_level', 'director', 'manager', 'technical', 'procurement'],
                    description: "Adds a one-line note at the top of the executive summary on what this audience looks for. Format is text using one of the listed labels. For example, \"c_suite\"."
                },
                customer_challenges: {
                    type: 'string',
                    description: "Key challenges identified. Format is text. For example, \"invoice exceptions delay close\"."
                },
                your_solution: {
                    type: 'string',
                    description: "Your product/solution. Format is text. For example, \"invoice review service\"."
                },
                key_differentiators: {
                    type: 'string',
                    description: "Why you vs alternatives. Format is text. For example, \"checks invoice exceptions before approval\"."
                },
                pricing: {
                    type: 'string',
                    description: "Pricing details if relevant. Format is text. For example, \"USD 24000 per year\"."
                },
                implementation_approach: {
                    type: 'string',
                    description: "How you will implement. Format is text. For example, \"pilot with one finance team before rollout\"."
                },
                success_metrics: {
                    type: 'string',
                    description: "Expected outcomes/metrics. Format is text. For example, \"median approval time measured monthly\"."
                },
                tone: {
                    type: 'string',
                    enum: ['formal', 'consultative', 'bold', 'conservative'],
                    description: "Tone for the proposal (changes only the opening of the executive summary). Format is text using one of the listed labels. For example, \"formal\"."
                }
            },
            required: ['section_type', 'your_solution']
        }
    },
    // Tool 8: Email Sequence Generator
    email_sequence_generator: {
        name: 'email_sequence_generator',
        description: "Helps you decide what to send, and when, to open or restart a conversation. You give the persona, stage and objective (prospecting, nurture, follow up or re engagement), plus your solution, the pain point, value proposition, proof and ask. You get each email with its subject, send day and body, and a note on what you did not give. No placeholder is left in a body, and no result or statistic is invented. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of sales_enablement_content when you need scheduled outreach emails with subjects and send days.",
        inputSchema: {
            type: 'object',
            properties: {
                sequence_type: {
                    type: 'string',
                    enum: ['cold_outreach', 'warm_follow_up', 'post_demo', 'proposal_follow_up', 're_engagement', 'nurture', 'event_follow_up', 'referral_request'],
                    description: "Type of email sequence. cold_outreach, warm_follow_up, post_demo and re_engagement have their own templates; the other types return a general outline. Format is text using one of the listed labels. For example, \"cold_outreach\"."
                },
                target_persona: {
                    type: 'string',
                    description: "Target persona (e.g., VP Sales, CTO, CFO). Format is text."
                },
                target_industry: {
                    type: 'string',
                    description: "Target industry for context. Format is text. For example, \"manufacturing\"."
                },
                your_solution: {
                    type: 'string',
                    description: "Your product/solution. Format is text. For example, \"invoice review service\"."
                },
                key_value_prop: {
                    type: 'string',
                    description: "Primary value proposition. Format is text. For example, \"resolve invoice exceptions before month-end\"."
                },
                specific_pain_point: {
                    type: 'string',
                    description: "Specific pain point to address. Format is text. For example, \"invoice exceptions delay month-end close\"."
                },
                social_proof: {
                    type: 'string',
                    description: "Customer names, stats, or proof points. Format is text. For example, \"Company-reported pilot reduced approval time from 12 to 9 days in October 2026.\"."
                },
                call_to_action: {
                    type: 'string',
                    description: "Desired action (meeting, demo, reply). Format is text. For example, \"book a discovery call\"."
                },
                num_emails: {
                    type: 'number',
                    minimum: 0,
                    description: "Accepted but not used yet: each sequence type has a fixed number of emails. Format is a JSON number. For example, 12."
                },
                tone: {
                    type: 'string',
                    enum: ['professional', 'casual', 'urgent', 'consultative', 'provocative'],
                    description: "Email tone. Format is text using one of the listed labels. For example, \"professional\"."
                },
                sender_context: {
                    type: 'string',
                    description: "Context about sender (role, shared connections, etc.). Format is text. For example, \"account owner following up after discovery\"."
                }
            },
            required: ['sequence_type', 'target_persona', 'your_solution']
        }
    },
    // Tool 9: Demo Script Builder
    demo_script_builder: {
        name: 'demo_script_builder',
        description: "Helps you decide what to show in a demo, and in what order. You give the demo type, the persona and the use case, plus the features you must show and the pains you name. You get a timed run from opening to close, with spoken lines and a step for each feature tied to the pains, then discussion, close and follow up lines and sector notes. The answer says where each step came from and what it did not get. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of sales_enablement_content when you need a timed product demonstration tied to the use case.",
        inputSchema: {
            type: 'object',
            properties: {
                demo_type: {
                    type: 'string',
                    enum: ['first_look', 'technical_deep_dive', 'executive_overview', 'competitive_displacement', 'expansion_upsell', 'proof_of_concept'],
                    description: "Type of demo. Format is text using one of the listed labels. For example, \"first_look\"."
                },
                primary_audience: {
                    type: 'string',
                    description: "Primary demo audience (role/persona). Format is text. For example, \"finance leaders at manufacturers\"."
                },
                attendees: {
                    type: 'string',
                    description: "Other attendees and their roles. Format is text. For example, \"procurement lead and security reviewer\"."
                },
                customer_industry: {
                    type: 'string',
                    description: "Customer industry. Format is text. For example, \"manufacturing\"."
                },
                your_solution: {
                    type: 'string',
                    description: "Your product/solution. Format is text. For example, \"invoice review service\"."
                },
                key_pain_points: {
                    type: 'string',
                    description: "Pain points to address in demo. Format is text. For example, \"invoice exceptions delay month-end close\"."
                },
                competitor_context: {
                    type: 'string',
                    description: "Competitor being displaced or compared. Format is text. For example, \"renewal decision depends on a documented approval process\"."
                },
                demo_duration: {
                    type: 'number',
                    minimum: 0,
                    description: "Demo duration in minutes. Format is a JSON number. For example, 12."
                },
                must_show_features: {
                    type: 'string',
                    description: "Features that must be demonstrated. Format is text. For example, \"exception queue and approval history\"."
                },
                known_objections: {
                    type: 'string',
                    description: "Known objections to address. Format is text. For example, \"The reviewer asked who owns unresolved exceptions.\"."
                },
                desired_outcome: {
                    type: 'string',
                    description: "What you want to achieve from this demo. Format is text. For example, \"resolve invoice exceptions before month-end\"."
                }
            },
            required: ['demo_type', 'your_solution']
        }
    },
    // Tool 10: Pricing Negotiation Guide
    pricing_negotiation_guide: {
        name: 'pricing_negotiation_guide',
        description: "Helps you decide how to answer a discount request without giving away margin. You give the negotiation scenario, plus deal value, the discount asked, each side's leverage and who approves. You get a leverage assessment, a value based negotiation strategy, answers to common pushback and a discount approval framework. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of roi_business_case_builder when you need responses and approval guidance for a discount discussion.",
        inputSchema: {
            type: 'object',
            properties: {
                scenario: {
                    type: 'string',
                    enum: ['discount_request', 'budget_objection', 'competitor_pricing', 'procurement_pressure', 'multi_year_negotiation', 'enterprise_agreement', 'renewal_negotiation'],
                    description: "Negotiation scenario. Format is text using one of the listed labels. For example, \"discount_request\"."
                },
                deal_value: {
                    type: 'number',
                    minimum: 0,
                    description: "Current deal value. Format is a JSON number. For example, 12."
                },
                discount_requested: {
                    type: 'number',
                    minimum: 0,
                    description: "Discount percentage requested. Format is a JSON number. For example, 12."
                },
                your_solution: {
                    type: 'string',
                    description: "Your product/solution. Named in the guide and used, with your leverage, to read the sector and how you charge. Format is text. For example, \"invoice review service\"."
                },
                competitor_price: {
                    type: 'string',
                    description: "Competitor pricing if known. Format is text. For example, \"USD 24000 per year\"."
                },
                value_delivered: {
                    type: 'string',
                    description: "Quantified value your solution delivers. Used in the value reframe, word for word; the guide adds no value figure of its own. Format is text. For example, \"200 to 500 employees\"."
                },
                buyer_leverage: {
                    type: 'string',
                    description: "Buyer leverage points (size, reference potential, etc.). Format is text. For example, \"renewal decision depends on a documented approval process\"."
                },
                your_leverage: {
                    type: 'string',
                    description: "Your leverage points (unique features, timeline, etc.). Format is text. For example, \"renewal decision depends on a documented approval process\"."
                },
                decision_timeline: {
                    type: 'string',
                    description: "When decision needs to be made. Format is text. For example, \"six weeks\"."
                },
                approval_authority: {
                    type: 'string',
                    description: "Who has final approval on pricing. Format is text. For example, \"commercial director approves discounts above 10%\"."
                },
                business_model: {
                    type: 'string',
                    enum: ['saas', 'services', 'connectivity', 'transactions', 'marketplace', 'hardware_software', 'investment'],
                    description: "Optional: how you charge (software subscription, services, connectivity, per transaction, marketplace, hardware plus software, or investment management). Read from your other inputs when left out. Format is text using one of the listed labels. For example, \"saas\"."
                }
            },
            required: ['scenario']
        }
    },
    // Tool 11: Champion Enablement Kit
    champion_enablement_kit: {
        name: 'champion_enablement_kit',
        description: "Helps you decide what to give your champion to sell internally. You give the asset you need (an executive brief, internal business case, objection responses or presentation talking points), your solution, the customer's situation and the objections you expect. You get the asset in the champion's voice with the recommendation, answers to likely questions, the decision requested, a note on the reader and sector notes. It invents no figure or quote. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of proposal_section_writer when you need an internal asset written in the champion's voice.",
        inputSchema: {
            type: 'object',
            properties: {
                asset_type: {
                    type: 'string',
                    enum: ['executive_brief', 'internal_business_case', 'objection_responses', 'presentation_talking_points', 'email_to_stakeholder', 'roi_one_pager', 'competitive_comparison', 'risk_assessment'],
                    description: "Type of enablement asset. Format is text using one of the listed labels. For example, \"executive_brief\"."
                },
                champion_name: {
                    type: 'string',
                    description: "Champion name. Format is text. For example, \"finance director\"."
                },
                champion_role: {
                    type: 'string',
                    description: "Champion role/title. Format is text. For example, \"finance director\"."
                },
                target_stakeholder: {
                    type: 'string',
                    description: "Who the champion needs to convince. Format is text. For example, \"finance director\"."
                },
                your_solution: {
                    type: 'string',
                    description: "Your product/solution. Format is text. For example, \"invoice review service\"."
                },
                key_value_points: {
                    type: 'string',
                    description: "Key value points to emphasize. Format is text. For example, \"resolve invoice exceptions before month-end\"."
                },
                known_objections: {
                    type: 'string',
                    description: "Expected objections from stakeholders. Format is text. For example, \"The reviewer asked who owns unresolved exceptions.\"."
                },
                competitive_context: {
                    type: 'string',
                    description: "Competitive alternatives being considered. Format is text. For example, \"renewal decision depends on a documented approval process\"."
                },
                budget_context: {
                    type: 'string',
                    description: "Budget situation and pricing. Format is text. For example, \"USD 24000 per year\"."
                },
                urgency_drivers: {
                    type: 'string',
                    description: "Why act now. Format is text. For example, \"an audit review due next quarter\"."
                },
                champion_wins: {
                    type: 'string',
                    description: "How this makes the champion look good. Format is text. For example, \"finance teams chose the documented exception process\"."
                }
            },
            required: ['asset_type', 'your_solution']
        }
    },
    // Tool 12: Competitive Trap Setter
    competitive_trap_setter: {
        name: 'competitive_trap_setter',
        description: "Helps you decide which questions expose the gaps in your main competitor, without negative selling. You give the named competitor, your solution, your strengths and its weak points as you know them. You get the set up, discovery questions, criteria to establish, reference call questions, requirement and scenario traps, commercial terms and tactics for your stage, with sector notes. Every line comes from your inputs and the sector, and none from an invented fact about the competitor. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of competitive_intel when you need discovery questions and evaluation criteria for one competitor.",
        inputSchema: {
            type: 'object',
            properties: {
                competitor: {
                    type: 'string',
                    description: "Primary competitor to position against. Format is text. For example, \"the current manual review process\"."
                },
                competitor_weaknesses: {
                    type: 'string',
                    description: "Known competitor weaknesses. Format is text. For example, \"handoffs require manual reconciliation\"."
                },
                your_solution: {
                    type: 'string',
                    description: "Your product/solution. Format is text. For example, \"invoice review service\"."
                },
                your_strengths: {
                    type: 'string',
                    description: "Your key differentiators. Format is text. For example, \"checks invoice exceptions before approval\"."
                },
                evaluation_stage: {
                    type: 'string',
                    enum: ['early', 'mid', 'late', 'finalist'],
                    description: "Stage of competitive evaluation. Format is text using one of the listed labels. For example, \"early\"."
                },
                buyer_priorities: {
                    type: 'string',
                    description: "What the buyer cares most about. Format is text. For example, \"renewal decision depends on a documented approval process\"."
                },
                buyer_persona: {
                    type: 'string',
                    description: "Role of key evaluator. Format is text. For example, \"finance director\"."
                },
                trap_type: {
                    type: 'string',
                    enum: ['discovery_questions', 'evaluation_criteria', 'reference_questions', 'technical_requirements', 'commercial_terms', 'all'],
                    description: "Type of competitive positioning. Format is text using one of the listed labels. For example, \"discovery_questions\"."
                },
                business_model: {
                    type: 'string',
                    enum: ['saas', 'services', 'connectivity', 'transactions', 'marketplace', 'hardware_software', 'investment'],
                    description: "Optional: how you charge (software subscription, services, connectivity, per transaction, marketplace, hardware plus software, or investment management). Read from your other inputs when left out. Format is text using one of the listed labels. For example, \"saas\"."
                }
            },
            required: ['competitor', 'your_solution']
        }
    }
};
// ============================================================================
// TOOL EXECUTION FUNCTIONS
// ============================================================================
// Output labels (owner decision 1): every figure that is not the user's input, and not computed
// only from it, is labelled in the output. These strings change output text only, never a calculation.
const EXAMPLE = '(Example figure: replace with your own)';
const EXAMPLES = 'Example figures: replace with your own.';
const SUGGESTIONS_FOOTER = 'Suggested timings, lengths and counts: adjust them to your own.';
const NOT_SUPPLIED = 'not supplied';
const hasValue = (v) => v !== undefined && v !== null && v !== '';
// Tool 1: Account Plan Builder
// Run 17 R17-41: a figure rounded to whole dollars keeps its cents when it is under $1 (D55); $1 or more is rounded as before.
function wholeDollars(n) {
    return Math.abs(n) < 1 ? n : Math.round(n);
}
// Run 18 D65 (display only; no calculation uses this): an amount rounded to whole cents, half up, as it is read in decimal.
// The toPrecision(15) step removes binary float noise first (0.555 * 100 is 55.50000000000001, 1.005 * 100 is 100.49999999999999).
// A value too large for cents to be exact in a double is returned as it is.
function cents(n) {
    const a = Math.abs(n) * 100;
    if (!Number.isFinite(a) || a >= 1e15)
        return n;
    const r = Math.round(Number(a.toPrecision(15))) / 100;
    return n < 0 ? -r : r;
}
// Run 18 D65: a printed total is the sum of its printed parts. Each term is rounded to cents the way money() prints it, then added.
// If every term that is not 0 prints under $0.01 and the sum would print as $0, the unrounded sum is returned so money() still says
// "under $0.01".
function printedSum(terms) {
    const sum = terms.reduce((acc, t) => acc + cents(t), 0);
    if (cents(sum) === 0 && terms.some((t) => t !== 0 && cents(t) === 0))
        return terms.reduce((acc, t) => acc + t, 0);
    return sum;
}
// Run 17 D55: money under $1 prints 2 decimals; a positive amount that rounds to $0.00 says so (the ICP rule, run 16 N2).
// Run 18 D65: every amount is rounded to cents (cents() above) and prints at most 2 decimals; an amount that is not a whole number
// of dollars prints exactly 2 decimals ("$4.60", "$1,234.50"); a whole amount prints as before ("$5", "$20,000").
function money(n) {
    const a = Math.abs(n);
    const c = cents(a);
    if (a > 0 && a < 1) {
        if (c === 0)
            return n < 0 ? 'a loss under $0.01' : 'under $0.01';
        return `${n < 0 ? '-' : ''}$${c.toFixed(2)}`;
    }
    const digits = Number.isInteger(c) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
    return `${n < 0 ? '-' : ''}$${c.toLocaleString('en-US', digits)}`;
}
// ============================================================================
// Run 19 (owner decision D80): shared helpers for the 8 problems of the real-world test.
// ============================================================================
// A list typed by the user: one item per line or per semicolon. Commas are kept inside an item, so a phrase such as
// "Routes re-planned in under a minute, not overnight" is never cut into a fragment.
function splitItems(s) {
    if (typeof s !== 'string')
        return [];
    const parts = s.split(/\n|;/).map((x) => (0, escape_inputs_ts_1.escapePiece)(x.trim().replace(/^[-*\u2022]\s*/, ''))).filter(Boolean);
    // a plain comma list of short items (each 1 to 6 words, no verb-like comma clause) is split too
    if (parts.length === 1 && /,/.test(parts[0])) {
        const c = parts[0].split(/,(?!\d{3}(?!\d))/).map((x) => (0, escape_inputs_ts_1.escapePiece)(x.trim())).filter(Boolean);
        // a sentence with a comma ("the first and only X, built to replace Y") is not a list: a first fragment that opens with an article and runs
        // to four words or more, or a fragment that opens with a participle or a linking word, makes it one item
        const sentenceLike = /^(?:the|a|an)\s/i.test(c[0] || '') && (c[0] || '').split(/\s+/).length >= 4;
        if (c.length > 1 && !sentenceLike && c.every((x) => /^[A-Z0-9]/.test(x) && x.split(/\s+/).length <= 4) && !c.some((x) => /^(not|but|and|or|so|which|that|built|designed|made|powered|backed|offering|with|using|including|plus|replacing)\b/i.test(x)))
            return c;
    }
    return parts;
}
// Text typed by the user, quoted when it is placed inside one of the tool's own sentences, so a clause never breaks the grammar.
function q(s) {
    return `"${(0, escape_inputs_ts_1.escapePiece)(s.trim().replace(/^"|"$/g, '').replace(/[.]$/, ''))}"`;
}
// The sector and the business model read from the inputs (src/verticals.ts), with one line saying how they were read.
// Run 20 (D92): `seller` is what the seller wrote about its own product (your_solution, category, value points, strengths);
// `context` is free text about the deal (pain points, blockers, objections, notes, competitors); `role` is the buyer's job titles;
// `buyer` says who the buyer is (industry, company name). The seller's words are read first, then context, role and buyer; each
// only when the earlier ones name no sector. A security tool sold to banks is cybersecurity.
function readContext(explicitModel, input) {
    const read = (0, sector_read_ts_1.readSellerSector)(input);
    let v = read.vertical;
    const source = read.source;
    let m = (0, verticals_ts_2.detectModel)(explicitModel, input);
    const via = source === 'context' ? ' (from the deal details: your own description names no sector)' : source === 'role' ? ' (from the buyer job titles: your own description names no sector)' : source === 'buyer' ? ' (from the buyer\'s industry: your own description names no sector, so describe what you sell for notes that fit it)' : '';
    // A seller that manages money gets the investment notes (and an AI native seller of support automation the support notes): src/verticals.ts profileFor.
    v = (0, sector_read_ts_1.profileForSeller)(v, m.model, input);
    m = (0, sector_read_ts_1.modelUnderSetSector)(m, v, input);
    if (m.how === 'sector')
        m = { model: null, how: 'unknown' }; // run 42Q: with your_sector set, the model is business_model, the seller's charge words or that sector's usual model
    const sector = read.set ? (0, sector_read_ts_1.sectorSetPhrase)(v) : v ? `read from your inputs as ${v.name}${via}` : 'not clear from your inputs (name the industry for sector notes)';
    const model = m.model ? `${verticals_ts_2.MODEL_NAME[m.model]} (${m.how === 'input' ? 'from your answer' : m.how === 'sector' ? 'the usual model in this sector, assumed; confirm how you charge' : 'read from your inputs; confirm how you charge'})` : 'not stated. Tell us how you charge and the plan will adjust';
    return { v, model: m.model, line: (0, verticals_ts_1.billingLine)(explicitModel, input, `*Sector: ${sector}. Business model: ${model}.*`) };
}
// A sector's proof shape as a phrase inside a sentence (lower case, no closing full stop).
function proofOf(v) { return lowerFirstIfCommon(v.proofShape).replace(/[.]+$/, ''); }
// Sector notes: the buying committee, what the sector measures and its usual objections (no figures, rule B82).
function sectorNotes(v, what = 'all') {
    if (!v)
        return '';
    const out = [`### Sector notes: ${v.name}`];
    if (what === 'committee' || what === 'committee+metrics' || what === 'committee+objections' || what === 'all')
        out.push(`- **Who usually decides:** ${v.committee}`);
    if (what === 'metrics' || what === 'committee+metrics' || what === 'all')
        out.push(`- **What this sector measures:** ${v.metrics.join(', ')}.`);
    if (what === 'objections' || what === 'committee+objections' || what === 'all')
        out.push(`- **Objections this sector often raises:** ${v.objections.map((o) => o.objection.toLowerCase()).join('; ')}.`);
    if (what !== 'objections')
        out.push(`- **Words this sector's buyers use:** ${(['saas', 'software', 'vertical-saas', 'ai-native'].includes(v.id) ? v.vocabulary : v.vocabulary.filter((w) => !verticals_ts_2.SAAS_ONLY.test(w))).join(', ')}. Use them where they are true for the prospect.`);
    out.push(`- **A proof point that lands:** ${v.proofShape}`);
    return out.join('\n');
}
// The answer pattern for one objection or blocker typed by the user: the sector's pattern when it matches, else a pattern by kind.
function answerFor(text, v) {
    const clearance = (0, text_signals_ts_1.clearanceAdvice)(text);
    if (clearance)
        return clearance;
    const t = text.toLowerCase();
    if (v) {
        for (const o of v.objections) {
            const keys = o.objection.toLowerCase().split(/\W+/).filter((w) => w.length > 2 && !['our', 'the', 'and', 'are', 'not', 'too', 'for', 'already', 'have', 'has', 'does', 'this', 'will', 'than', 'with', 'from', 'your', 'ourselves', 'we', 'can', 'use', 'new', 'own'].includes(w));
            if (keys.filter((k) => t.includes(k)).length >= Math.min(2, keys.length))
                return o.response;
        }
    }
    if (/price|cost|budget|expensive|cheaper|discount|margin/.test(t))
        return 'Agree the cost of the problem in the buyer\'s own numbers first, then compare the price with it; trade any concession for something of equal value.';
    if (/already have|already has|already does|already use|existing|incumbent|current (?:vendor|tool|system|provider|operator)|in-house|built/.test(t))
        return 'Ask what the current setup does not do today and what that costs; position alongside it where you can, and replace only where the buyer sees the gap.';
    if (/adopt|use a new|will not use|won't use|resist|change|training/.test(t))
        return 'Agree a small pilot with the people who will use it, and decide up front how adoption is measured.';
    if (/integrat|migrat|cut-?over|disrupt|setup|set-up|implementation|rollout/.test(t))
        return 'Name the systems and people involved, and offer a staged plan with a rollback point for each stage.';
    if (/security|privacy|compliance|audit|regulat|legal|risk/.test(t))
        return 'Bring the security and compliance answers before they are asked, and map each requirement to the control that meets it.';
    if (/bundle|one vendor|single vendor|suite/.test(t))
        return 'Compare the outcome the buyer needs from each option, not the size of the bundle; show what the bundled tool leaves to manual work.';
    if (/timing|not now|next year|later|priority/.test(t))
        return 'Find the event that makes this urgent (a renewal, an audit, a season, a target) and plan back from it.';
    if (/black box|explain|trust|wrong|accuracy|track record/.test(t))
        return 'Offer evidence the buyer can check: an evaluation on their own data, and references they can call.';
    return 'Ask what lies behind it and what would change their mind, then answer with evidence from a similar customer only if you have it.';
}
// Run 20 round 1b (D92): the account plan reads every contact (one row each, with the role the user stated), answers the objections
// the user typed, turns each competitive threat into a question to ask, and builds the 90 days from the contacts, the sector notes
// and the parts of the solution. The tier and expansion rules are unchanged (D80).
const THREAT_HELP = [
    { re: /\b(?:black box|opaque|unexplain\w*|cannot explain|not explain\w*)\b/i, ask: 'Which results from it can your team not explain today, and what happens when a committee or a regulator asks?', confirm: 'how the product explains each result, shown on the buyer\'s own history' },
    { re: /\b(?:static|fixed|factor|numeric only|rule[- ]based|hard-?coded)\b/i, ask: 'How often is it re-fitted or re-tuned, and what happens to its results when conditions change?', confirm: 'how the product adapts and what evidence you can show, on the buyer\'s own data' },
    { re: /\b(?:built for (?:a |one )?(?:single|one)|single (?:model|motion|type)|one model|cannot change|rigid|fixed)\b/i, ask: 'What do you have to change in this system when your pricing or process changes, and how long does that take?', confirm: 'which of those changes the product handles without custom work, shown on one real example' },
    { re: /\b(?:manual\w*|spreadsheets?|excel|diar(?:y|ies)|paper|by hand)\b/i, ask: 'What does the manual way cost your team each week in hours, errors and delays?', confirm: 'which of those steps the product takes over, from your own documentation' },
    { re: /\b(?:legacy|on-?prem\w*|old |existing|incumbent|traditional|conventional)\b/i, ask: 'What does the current system still do well, and what does it not do today?', confirm: 'what the product covers that the current system does not, and what the current system covers that the product does not' },
    { re: /\b(?:point (?:tools?|solutions?)|separate|siloed|isolated|disconnected|multiple|several|silos?)\b/i, ask: 'How many separate tools or consoles does the team work in, and who connects the findings or records between them by hand?', confirm: 'which of those tools the product replaces and which it connects to' },
    { re: /\b(?:in-?house|build it|internal(?:ly)?)\b/i, ask: 'Who keeps the in-house version running, and what happens when they leave?', confirm: 'the cost and effort of keeping an in-house version, from the buyer\'s own figures' },
    { re: /\b(?:feed|generic|keyword|static|periodic|scans?)\b/i, ask: 'How does the team decide which of today\'s findings matter, and how long does that take?', confirm: 'how the product ranks or validates findings, with a result on the buyer\'s own data' },
];
function threatHelp(t) { return THREAT_HELP.find((h) => h.re.test(t)) || { re: /./, ask: 'What do they use it for today, and what would they change about it?', confirm: 'what the product does that this option does not, and the reverse' }; }
// Run 22: the three tools rewritten in run 22 (account_plan_builder, mutual_action_plan_generator, roi_business_case_builder) are built in src/rw1-*.ts.
// They use these shared helpers of this file, passed in so that those files never import this one.
const RW1_DEPS = {
    cap, money, lowerFirstIfCommon, splitItems, readContext,
    // the stock milestones of one kind of company (MAP_EVAL); the generic and the plain software entries are not used: the rewritten plan builds those from the deal
    stockEval: (v, investment) => { const key = stockKey(v, investment ? 'investment' : v ? v.id : ''); return key === 'generic' || key === 'saas' ? undefined : MAP_EVAL[key]; },
};
function executeAccountPlanBuilder(args) {
    return (0, rw1_account_ts_1.buildAccountPlan)(args, RW1_DEPS);
}
// Tool 2: Deal Strategy Coach
function executeDealStrategyCoach(args) {
    const dealName = args.deal_name || 'Deal';
    const moneyFacts = (0, deal_coach_facts_ts_1.readDealMoney)(args);
    const dealValue = moneyFacts.deal ? (0, deal_coach_facts_ts_1.formatDealMoney)(moneyFacts.deal) + (moneyFacts.conflict ? ' (confirm currency and value)' : moneyFacts.currency ? '' : ' (currency not supplied)') : undefined;
    const dealStage = args.deal_stage || 'discovery';
    const daysInStage = args.days_in_stage;
    const championStatus = args.champion_status;
    const economicBuyer = args.economic_buyer || '';
    const competitors = args.competitors || '';
    const blockers = args.blockers || '';
    const nextSteps = args.next_steps || '';
    const closeDate = args.close_date || '';
    const yourSolution = args.your_solution || 'your solution';
    // Run 20 round 1b: the blockers are answered by their kind and the user's own words (src/answers.ts); the answer says what to confirm.
    const dealCtx = readContext(undefined, { seller: [yourSolution], context: [blockers, competitors, nextSteps, dealName] });
    const brief = (0, dealtext_ts_1.solutionBrief)(args.your_solution ? yourSolution : '');
    const P = brief.short || 'your solution';
    const bctx = { product: brief.short, sectorObjections: dealCtx.v?.objections, sectorName: dealCtx.v?.name, model: dealCtx.model };
    const narrated = [dealName, economicBuyer, competitors, blockers, nextSteps].join('; ');
    const buyerText = [economicBuyer, blockers, nextSteps].join('; ');
    const decisionMakerClauses = (0, text_signals_ts_4.clauses)(buyerText).filter(clause => /\b(?:CFO|economic buyer|budget owner|finance director)\b/i.test(clause));
    const signoff = (0, text_signals_ts_4.readSignal)(decisionMakerClauses.join('; '), /\b(?:signed off|approved (?:the )?(?:purchase|budget|deal)|approved\s*$)\b/i);
    const buyerRead = signoff.state === 'absent' ? (0, text_signals_ts_4.signal)(economicBuyer, 'engaged') : signoff;
    const incumbentText = [competitors, blockers, nextSteps].join('; ');
    const incumbentRead = (0, text_signals_ts_4.signal)(incumbentText, 'incumbent');
    const blockerRead = (0, text_signals_ts_4.blockerReading)([blockers, nextSteps].join('; '));
    const buyerEngaged = args.economic_buyer_engagement ? args.economic_buyer_engagement === 'engaged' : buyerRead.state === 'affirmed';
    const incumbentPresent = args.incumbent_status ? args.incumbent_status === 'present' : incumbentRead.state === 'affirmed';
    const blockerPresent = args.blocker_status ? args.blocker_status === 'present' : blockerRead.state === 'affirmed';
    const projectText = [dealName, blockers, nextSteps].join('; ');
    const cancelledRead = (0, text_signals_ts_4.signal)(projectText, 'cancelled');
    const activeRead = (0, text_signals_ts_4.readSignal)(projectText, /\bproject\s+(?:is\s+|still\s+|remains\s+)?active\b/i);
    const projectRead = activeRead.state === 'affirmed' && cancelledRead.state === 'absent' ? { ...activeRead, state: 'negated' } : cancelledRead;
    const conflicts = [
        (0, deal_coach_facts_ts_1.factConflict)('economic buyer engagement', args.economic_buyer_engagement, 'engaged', 'not_engaged', buyerRead),
        (0, deal_coach_facts_ts_1.factConflict)('incumbent status', args.incumbent_status, 'present', 'none', incumbentRead),
        (0, deal_coach_facts_ts_1.factConflict)('blocker status', args.blocker_status, 'present', 'none', blockerRead),
        (0, deal_coach_facts_ts_1.factConflict)('project status', args.project_status, 'cancelled', 'active', projectRead),
        moneyFacts.conflict,
    ].filter((value) => !!value);
    const cancelled = args.project_status ? args.project_status === 'cancelled' : cancelledRead.state === 'affirmed';
    if (cancelled)
        return `# Deal Strategy Coach: ${dealName}\n\n## Fix first\n\n**Rule that fired:** The deal has a high risk flag. Project cancelled.\n\n## Hold: project cancelled\n\nHealth score: 0/100. Do not advance to signature. Confirm the cancellation with the buyer and remove the deal from the active forecast until a new project is explicitly confirmed.\n\n${args.project_status ? 'Basis: confirmed project status is cancelled.' : (0, text_signals_ts_4.evidenceLine)('Project status', cancelledRead)}${conflicts.length ? '\n\n' + conflicts.join(' ') : ''}\n\nA stage or champion label cannot turn a cancelled project into an active opportunity.`;
    const compItems = splitItems(competitors).filter(c => !/^(?:none|no|n\/a|nobody)\b/i.test(c.trim()) && !['negated', 'unclear'].includes((0, text_signals_ts_4.signal)(c, 'incumbent').state) && (0, text_signals_ts_4.readSignal)(c, /\b(?:competitor\w*|rival|in (?:this|the) deal)\b/i).state !== 'negated');
    // Calculate deal health
    let healthScore = 70; // Start at 70
    let healthFactors = [];
    // Champion impact
    if (championStatus === 'multi_threaded') {
        healthScore += 15;
        healthFactors.push('Multi-threaded (strong)');
    }
    else if (championStatus === 'confirmed_champion') {
        healthScore += 10;
        healthFactors.push('Confirmed champion');
    }
    else if (championStatus === 'potential_champion') {
        healthScore += 0;
        healthFactors.push('Note: Champion not confirmed');
    }
    else if (championStatus === 'no_champion') {
        healthScore -= 20;
        healthFactors.push('High risk: No champion identified');
    }
    // A later stage needs participation by the budget holder, not a title or an opposed text claim.
    const lateStage = ['proposal', 'negotiation', 'closing'].includes(dealStage);
    if (buyerEngaged) {
        healthScore += 10;
        healthFactors.push('Economic buyer engaged');
    }
    else if (lateStage && (economicBuyer || args.economic_buyer_engagement)) {
        healthScore += 10 - deal_coach_rules_ts_1.DEAL_COACH_RULES.lateBuyerPenalty;
        healthFactors.push(`High risk: Economic buyer engagement is required at proposal stage or later. The unengaged deal scores at least ${deal_coach_rules_ts_1.DEAL_COACH_RULES.lateBuyerPenalty} points lower.`);
    }
    else if (economicBuyer && args.economic_buyer_engagement !== 'not_engaged') {
        healthScore += 5;
        healthFactors.push('Note: Economic buyer identified but not engaged');
    }
    else {
        healthScore -= 10;
        healthFactors.push('High risk: Economic buyer unknown');
    }
    // Days in stage penalty
    const threshold = deal_coach_rules_ts_1.DEAL_COACH_RULES.stageDays[dealStage] ?? deal_coach_rules_ts_1.DEAL_COACH_RULES.stageDays.discovery;
    const delayed = daysInStage !== undefined && daysInStage > threshold * deal_coach_rules_ts_1.DEAL_COACH_RULES.highRiskStageMultiple;
    const recovery = dealStage === 'stuck' || delayed;
    if (delayed) {
        healthScore -= 15;
        healthFactors.push(`High risk: ${daysInStage} days in stage exceeds the high risk limit of ${threshold * deal_coach_rules_ts_1.DEAL_COACH_RULES.highRiskStageMultiple} days (${deal_coach_rules_ts_1.DEAL_COACH_RULES.highRiskStageMultiple} times the ${threshold} day example for this stage).`);
    }
    else if (daysInStage !== undefined && daysInStage > threshold) {
        healthScore -= 5;
        healthFactors.push(`Note: ${daysInStage} days in stage is above the ${threshold} day example for this stage.`);
    }
    if (dealStage === 'stuck')
        healthFactors.push('High risk: The deal is marked stuck.');
    // Competitor impact
    if (incumbentPresent) {
        healthScore -= 10;
        healthFactors.push('Note: Competing against incumbent');
    }
    else if (compItems.length && args.incumbent_status !== 'none') {
        healthScore -= 5;
        healthFactors.push('Note: Active competition');
    }
    // Blockers impact
    if (blockerPresent) {
        healthScore -= 10;
        healthFactors.push(`High risk: Known blockers present.${blockers ? ` Blocker supplied: ${q((0, dealtext_ts_1.clip)(blockers, 110))}.` : ''}`);
    }
    const risks = [
        ...conflicts,
        ...healthFactors.filter(factor => factor.startsWith('High risk: ')).map(factor => factor.slice('High risk: '.length)),
    ];
    const terms = (0, deal_coach_facts_ts_1.heavyTerms)([dealName, blockers, nextSteps].join('; '));
    const call = (0, deal_coach_facts_ts_1.decideDeal)(closeDate, moneyFacts, terms, risks);
    if (call.decision === 'Re-date')
        healthFactors.push('High risk: ' + call.rule);
    if (conflicts.length)
        healthFactors.push(...conflicts.map(conflict => 'Warning: ' + conflict));
    healthFactors.push(args.economic_buyer_engagement ? `Economic buyer fact supplied: ${args.economic_buyer_engagement}; typed fact used.` : (0, text_signals_ts_4.evidenceLine)('Economic buyer text', buyerRead));
    healthFactors.push(args.incumbent_status ? `Incumbent fact supplied: ${args.incumbent_status}; typed fact used.` : (0, text_signals_ts_4.evidenceLine)('Competition text', incumbentRead));
    healthFactors.push(args.blocker_status ? `Blocker fact supplied: ${args.blocker_status}; typed fact used.` : (0, text_signals_ts_4.evidenceLine)('Blocker text', blockerRead));
    healthScore = Math.max(0, Math.min(100, healthScore));
    let healthStatus = buyerEngaged ? 'Healthy' : 'Buyer engagement unconfirmed';
    if (healthScore < 50) {
        healthStatus = 'At Risk';
    }
    else if (healthScore < 70 || risks.length > 0 || call.decision === 'Re-date' || call.decision === 'Walk away') {
        healthStatus = 'Needs Attention';
    }
    const healthGaps = [
        !championStatus && (0, missing_input_ts_1.missingInput)('champion_status', 'the confirmed status of your deal champion'),
        !args.economic_buyer_engagement && !economicBuyer && (0, missing_input_ts_1.missingInput)('economic_buyer_engagement', 'whether the budget owner is engaged'),
        daysInStage == null && (0, missing_input_ts_1.missingInput)('days_in_stage', 'the number of days the deal has been in this stage'),
        !args.incumbent_status && !competitors && (0, missing_input_ts_1.missingInput)('incumbent_status', 'whether the buyer is already using an alternative'),
        !args.blocker_status && !blockers && (0, missing_input_ts_1.missingInput)('blocker_status', 'whether any blocker is known'),
    ].filter(Boolean);
    const due = (0, deal_coach_facts_ts_1.buyerDeadline)(narrated);
    const discount = (0, deal_coach_facts_ts_1.discountEvidence)([economicBuyer, blockers, nextSteps, dealName].join('; '));
    const discountAsked = discount.share !== undefined;
    const annualMoney = moneyFacts.annual === undefined || !moneyFacts.currency ? undefined : { value: moneyFacts.annual, currency: moneyFacts.currency };
    const tradeOptions = ['earlier payment', 'narrower scope', 'a customer reference'].filter(trade => !discount.offered.includes(trade));
    const discountBlock = discountAsked ? [
        '### Discount',
        annualMoney
            ? `The requested ${discount.share}% discount is ${(0, deal_coach_facts_ts_1.formatDealMoney)({ ...annualMoney, value: annualMoney.value * discount.share / 100 })} a year.`
            : `The buyer requested ${discount.share}% off. Confirm the annual deal value and currency before putting a money amount on it.`,
        discount.floor === undefined
            ? 'Set your discount floor before you answer'
            : `The requested ${discount.share}% ${discount.share > discount.floor ? 'exceeds' : 'is within'} the ${discount.floor}% discount limit you supplied.`,
        discount.offered.length ? `The buyer already offered ${(0, dealtext_ts_1.joinList)(discount.offered)}.` : '',
        tradeOptions.length ? `If you have room to move, ask for a new commitment such as ${(0, dealtext_ts_1.joinList)(tradeOptions)} if it fits this deal.` : 'Ask what additional commitment the buyer can make before you offer a concession.',
    ].filter(Boolean).join('\n\n') : '';
    const renewal = /\brenew(?:al|ing|s|ed)?\b/i.test(narrated);
    const pilot = /\bpilot\b/i.test(narrated);
    const pilotValue = moneyFacts.pilot;
    const comparablePilot = pilotValue && moneyFacts.deal && moneyFacts.deal.value > 0 && !moneyFacts.conflict
        && (!pilotValue.currency || !moneyFacts.currency || pilotValue.currency === moneyFacts.currency);
    const pilotBlock = pilot ? [
        '### Pilot',
        comparablePilot ? `The pilot is ${Number((100 * pilotValue.value / moneyFacts.deal.value).toFixed(1))}% of the contract (${(0, deal_coach_facts_ts_1.formatDealMoney)({ ...pilotValue, currency: pilotValue.currency ?? moneyFacts.currency })} of ${(0, deal_coach_facts_ts_1.formatDealMoney)(moneyFacts.deal)}).`
            : 'Confirm the pilot value and contract value on the same currency basis to calculate the pilot share.',
        'Agree the success measures, the buyer who signs off, and the date when both sides decide whether the pilot moves to a paid rollout.',
    ].join('\n\n') : '';
    const renewBlock = renewal ? `### Renewal path\n\nReview usage and realised value with the buyer. Confirm the renewal notice date, budget owner, outstanding issues and the scope they intend to keep.${due ? ` Work back from ${due}.` : ''}` : '';
    const miscBlocks = [due && `### Buyer deadline\n\nUse ${due} as the working deadline from the buyer context. Confirm the notice, review and approval dates with the buyer.`,
        closeDate && (0, deal_coach_facts_ts_1.closeDateUtc)(closeDate) === undefined && 'Confirm the target close date with a day, month and year.',
        call.thresholdNote, discountBlock, pilotBlock, renewBlock].filter(Boolean).join('\n\n');
    const thisWeek = [
        call.decision === 'Walk away' && 'Tell the buyer which terms make the deal unworkable. Reopen only if the decision maker can change them.',
        call.decision === 'Re-date' && (due ? `Agree a new close date working back from ${due}.` : 'Agree a new close date and buyer milestone before updating the forecast.'),
        conflicts.length > 0 && 'Reconcile the conflicting facts with the buyer before committing the deal.',
        recovery && `Re-qualify or kill the deal. Agree what can change within ${deal_coach_rules_ts_1.DEAL_COACH_RULES.recoveryWeeks} weeks.`,
        call.decision !== 'Walk away' && discountAsked && `Answer the buyer’s ${discount.share}% price request using the discount calculation and confirm what they will commit to in return.`,
        call.decision !== 'Walk away' && blockerPresent && `Get an owner and a resolution date for ${blockers ? q((0, dealtext_ts_1.clip)(blockers, 110)) : 'the blocker'}.`,
        call.decision !== 'Walk away' && !buyerEngaged && 'Confirm who owns the budget and get that person into the next decision meeting.',
        call.decision !== 'Walk away' && (championStatus === 'no_champion' || championStatus === 'potential_champion') && 'Check who will advocate for this purchase internally and what they need.',
        call.decision !== 'Walk away' && due && call.decision !== 'Re-date' && `Work back from ${due} for the buyer’s review and approval.`,
        call.decision === 'Push' && pilot && 'Agree the pilot acceptance criteria and the rollout decision with the buyer.',
        call.decision === 'Push' && renewal && 'Review usage and renewal scope with the buyer.',
        call.decision === 'Push' && nextSteps && `Confirm the proposed next step with the buyer: ${nextSteps}`,
        call.decision === 'Push' && !nextSteps && !pilot && !renewal && (lateStage ? 'Agree the next written approval with the economic buyer.' : 'Set the next meeting around the problem the buyer needs solved.'),
    ].filter(Boolean).map(step => '- [ ] ' + step).join('\n');
    const healthAssessment = healthGaps.length
        ? healthGaps.join('\n\n')
        : `### Health Score: ${healthScore}/100 (${healthStatus})

*Set by this tool's rule: a base score adjusted for champion status, economic buyer, days in stage, competitors and blockers (the factors below).*`;
    // Stage-specific strategies
    const stageStrategies = {
        prospecting: `
### Prospecting Stage Strategy

**Primary Objective:** Earn the first meeting

**Tactical Priorities:**
1. **Research deeply**: Know their business before outreach
2. **Find a warm path**: Referral, common connection, trigger event
3. **Lead with insight**: Not what you sell, but what you know
4. **Multi-channel approach**: Email, LinkedIn, phone, events

**Key Questions to Answer:**
- Why would they take a meeting NOW?
- What business problem can you help with?
- Who is the right entry point?

**Success Metrics:**
- Meeting scheduled with right persona
- Clear agenda established
- Multiple stakeholders aware`,
        discovery: `
### Discovery Stage Strategy

**Primary Objective:** Understand and quantify the problem

**Tactical Priorities:**
1. **Deep discovery**: Understand the problem better than they do
2. **Quantify impact**: Turn pain into dollars and time
3. **Multi-thread**: Don't rely on single contact
4. **Map the process**: Understand how they buy

**Key Questions to Answer:**
- What's the cost of inaction?
- Who else needs to be involved?
- What's their timeline and process?
- What would success look like?

**Success Metrics:**
- Problem quantified in business terms
- Multiple stakeholders engaged
- Buying process understood
- Next steps committed`,
        demo: `
### Demo Stage Strategy

**Primary Objective:** Connect solution to their specific needs

**Tactical Priorities:**
1. **Customize heavily**: Demo their use case, not features
2. **Confirm understanding**: Validate discovery before showing
3. **Address concerns**: Surface and handle objections
4. **Drive commitment**: Get clear next steps

**Key Questions Before Demo:**
- "What would make this demo a success for you?"
- "Who else should see this?"
- "What's your biggest concern about this type of solution?"

**Success Metrics:**
- Stakeholder buy-in on fit
- Technical validation path clear
- Business case discussion scheduled
- Objections surfaced and addressed`,
        proposal: `
### Proposal Stage Strategy

**Primary Objective:** Present a compelling, differentiated offer

**Tactical Priorities:**
1. **No surprises**: Proposal should confirm what's already discussed
2. **Quantify value**: put the value in the buyer's own numbers${dealCtx.v ? ` (this sector measures ${dealCtx.v.metrics.slice(0, 3).join(', ')})` : ''}
3. **Differentiate**: Why you, not just why change
4. **Create urgency**: Why now matters

**Proposal Must Include:**
- Executive summary (1 page)
- Problem/solution alignment
- Quantified business case
- Implementation approach
- Investment and ROI
- Social proof
- Clear next steps

**Success Metrics:**
- Proposal reviewed with champion first
- Economic buyer sees business case
- Timeline to decision established
- Procurement engaged`,
        negotiation: `
### Negotiation Stage Strategy

**Primary Objective:** Close deal while protecting value

**Tactical Priorities:**
1. **Defend value**: Trade, don't discount
2. **Multi-thread**: Don't let procurement isolate you
3. **Create urgency**: Why close by target date
4. **Stay close to champion**: They fight for you internally

**Negotiation Tactics:**
- Never discount without getting something back
- Bundle value, don't unbundle price
- Use time as leverage
- Keep executive sponsor engaged

**What to Trade (Not Discount):**
- Payment terms
- Contract length
- Implementation timing
- Success services
- Future pricing protection

**Success Metrics:**
- Deal signed at acceptable margin
- Terms support customer success
- Reference/case study committed
- Expansion opportunity identified`,
        closing: `
### Closing Stage Strategy

**Primary Objective:** Get signature and start value delivery

**Tactical Priorities:**
1. **Remove all blockers**: Legal, procurement, technical
2. **Daily communication**: Don't let momentum die
3. **Parallel processing**: Multiple tracks moving
4. **Executive alignment**: Keep sponsors engaged

**Closing Checklist:**
- [ ] All technical validations complete
- [ ] Legal redlines resolved
- [ ] Security/compliance approved
- [ ] Budget confirmed and allocated
- [ ] Procurement process completed
- [ ] Signature authority confirmed

**Success Metrics:**
- Contract executed
- Implementation kickoff scheduled
- Success criteria documented
- Account plan for expansion`,
        stuck: `
### STUCK DEAL: Urgent Recovery Strategy

**Primary Objective:** Re-qualify or kill the deal

**Diagnostic Questions:**
1. **Is there a real problem?** Or did we create perceived need?
2. **Do they have budget?** Confirmed, not assumed
3. **Is timing real?** What happens if they don't act?
4. **Do we have power?** Access to decision maker?

**Recovery Tactics:**
1. **Go high**: Request executive conversation
2. **Create event**: New information, risk, or opportunity
3. **Change the conversation**: Different angle or use case
4. **Walk away test**: "Should we pause this?"

**Kill Criteria (Move On If):**
- Champion has left or disengaged
- Budget moved to other priorities
- Competitor selected
- No response in ${deal_coach_rules_ts_1.DEAL_COACH_RULES.recoveryAttempts} or more attempts ${EXAMPLE}
- Problem not urgent enough

**Decision Framework:**
- Commit to resolution in ${deal_coach_rules_ts_1.DEAL_COACH_RULES.recoveryWeeks} weeks ${EXAMPLE}
- Either unstick or move out of pipeline`
    };
    // Generate specific recommendations
    let specificRecs = '';
    if (championStatus === 'no_champion') {
        specificRecs += `
### CRITICAL: Find Your Champion

Without a champion nobody sells for you when you are not in the room. Immediate action required:

1. **Identify potential champions**: Who has the pain and influence?${dealCtx.v ? ` In ${dealCtx.v.name} the usual champion is: ${dealCtx.v.committee.split(';').find((x) => /champion/i.test(x))?.trim().replace(/[.]+$/, '') || 'the team lead who feels the problem'}.` : ''}
2. **Test for championship**: Will they:
   - Advocate internally when you're not there?
   - Share information about competition and process?
   - Help you access other stakeholders?
3. **Enable your champion**: Give them ammunition:
   - Internal business case
   - Executive talking points
   - ROI one-pager

`;
    }
    if (!economicBuyer && !buyerEngaged) {
        specificRecs += `
### Note: Economic Buyer Unknown

The economic buyer was not supplied.${dealCtx.v ? ` In ${dealCtx.v.name}, ${lowerFirstIfCommon(dealCtx.v.committee.split(';')[0])}; check whether that holds here.` : ''} If you do not know who controls the budget:

1. **Ask directly**: "Who has final approval on budget and vendor selection?"
2. **Map the org**: Who does your champion report to?
3. **Follow the money**: Where does this budget come from?
4. **Request introduction**: "Can you help me understand the approval process?"

`;
    }
    if (compItems.length) {
        specificRecs += `
### Competitive Strategy

${compItems.length > 1 ? 'Each competitor or alternative you named is a row:' : 'The competitor or alternative you named:'}

| Competitor or alternative | A question to ask | What to confirm before you position against it |
|---|---|---|
${compItems.map((c) => { const h = threatHelp(c); return `| ${cap(c)} | "${h.ask}" | ${cap(h.confirm)} |`; }).join('\n')}

**Tactics:**
1. **Know their weaknesses**: take them from the buyer's own words, not from memory
2. **Set traps**: questions that let the buyer test the gap themselves
3. **Don't go negative**: let the buyer discover issues
4. **Change the criteria**: make the buyer's real problem the first requirement

**Landmine Questions to Suggest:**
- "How will you test the scenario you care most about, with your own data?"
- "What does each option cost over three years, including what is outside the quoted price?"
- "Can each vendor show a customer like you, and can you call them?"
${dealCtx.v ? dealCtx.v.discovery.slice(0, 2).map((x) => `- "${x}"`).join('\n') : ''}

`;
    }
    if (blockers?.trim() && args.blocker_status !== 'none' && blockerRead.state !== 'negated') {
        const items = ((0, text_signals_ts_1.clearanceBlocker)(blockers).state === 'absent' ? splitItems(blockers) : (0, text_signals_ts_4.clauses)(blockers)).filter(b => (0, text_signals_ts_4.blockerReading)(b).state !== 'negated');
        specificRecs += `
### Blocker Mitigation

Each blocker you typed is answered on its own. Where the answer needs a fact about ${P}, it says what to confirm instead of stating one.

${items.map((b, i) => `**Blocker ${i + 1}: ${q(b)}**
${(0, answers_ts_1.dealBlockerLines)(b, bctx).join('\n')}`).join('\n\n')}

**For any blocker that is a person:** find out whether they are threatened by the change, own a competing option or have a fair concern; answer their concern too, and ask your champion or an executive sponsor for cover only after that.

`;
    }
    if (dealCtx.v) {
        specificRecs += `
${sectorNotes(dealCtx.v)}

`;
    }
    const stagePlan = call.decision === 'Walk away'
        ? `### Re-qualify or kill the deal\n\nThe buyer would need to revisit these terms: ${terms.join(', ')}.\n\n${stageStrategies.stuck.slice(stageStrategies.stuck.indexOf('**Kill Criteria'))}`
        : recovery ? stageStrategies.stuck
            : discountAsked && ['negotiation', 'closing'].includes(dealStage) ? ''
                : stageStrategies[dealStage] || stageStrategies.discovery;
    return `# Deal Strategy Coach: ${dealName}

## ${call.decision}

**Rule that fired:** ${call.rule}

${miscBlocks}

${call.decision === 'Walk away' ? `${stagePlan}\n\n### This Week\n${thisWeek}` : `## Deal Health Assessment

| Metric | Value |
|--------|-------|
| **Deal Name** | ${dealName} |
| **Deal Value** | ${dealValue ?? NOT_SUPPLIED} |
| **Current Stage** | ${dealStage.charAt(0).toUpperCase() + dealStage.slice(1)} |
| **Days in Stage** | ${hasValue(args.days_in_stage) ? daysInStage : NOT_SUPPLIED} |
| **Target Close** | ${closeDate || 'Not set'} |
| **Solution** | ${args.your_solution || NOT_SUPPLIED} |

${healthAssessment}

**Health Factors:**
${healthFactors.map(f => `- ${f}`).join('\n')}

### The shape of this deal

${[
        `- **Stage:** ${dealStage}${hasValue(args.days_in_stage) ? `, ${daysInStage} days in this stage` : ''}${dealValue !== undefined ? `, worth ${dealValue}` : ''}.`,
        `- **Champion:** ${championStatus === 'no_champion' ? 'none yet. Finding one comes before anything else.' : championStatus === 'potential_champion' ? 'a potential champion. Test them: do they have access to the buyer and a reason to push?' : championStatus === 'confirmed_champion' ? 'confirmed. Give them the material to sell internally.' : championStatus === 'multi_threaded' ? 'several contacts engaged (multi-threaded). Keep each one informed.' : 'status unconfirmed. Ask who advocates for the decision.'}`,
        `- **Economic buyer:** ${economicBuyer ? economicBuyer : `unknown.${dealCtx.v ? ` In ${dealCtx.v.name}, ${lowerFirstIfCommon(dealCtx.v.committee.split(';')[0])}.` : ''}`}`,
        compItems.length ? `- **Competition:** ${compItems.length} named (${(0, dealtext_ts_1.joinList)(compItems.map((c) => (0, dealtext_ts_1.clip)(c, 60)))}). Each is a row in the competitive table below.` : '- **Competition:** none named. Ask what they do today, including doing it by hand.',
        (blockerPresent || (blockers?.trim() && args.blocker_status !== 'none' && blockerRead.state !== 'negated')) ? `- **Blockers:** ${splitItems(blockers).length} typed. Each is answered below; answer them in the proposal before the buyer has to ask.` : '- **Blockers:** none typed. Ask what could stop this deal and write the answers down.',
        dealCtx.v ? `- **How deals usually run in ${dealCtx.v.name}:** ${dealCtx.v.salesMotion}` : '',
    ].filter(Boolean).join('\n')}

---

${stagePlan}

---

${specificRecs}

## Immediate Actions

### This Week
${thisWeek || '- [ ] Confirm the next buyer decision and who will own it.'}

---

## Coaching Questions

Ask yourself:
1. **Why will they buy?** What's the compelling event?
2. **Why will they buy from us?** What's our differentiation?
3. **Why will they buy now?** What creates urgency?
4. **Who decides?** Do we have the right relationships?
5. **What can go wrong?** What are we not seeing?

---

*Strategy generated for ${dealStage} stage deals*
*Review with manager weekly*

${SUGGESTIONS_FOOTER}`}`;
}
// Tool 3: Discovery Question Bank
// Run 21b: the measures of a sector, ordered by the user's own words. A measure that shares a word with the pain the user typed (or, less, with the
// solution description) comes first; the rest keep the sector's order, so nothing is dropped and nothing is added. No match: the sector's order stands.
const MEASURE_STOP = new Set(['rate', 'time', 'share', 'effort', 'cost', 'number', 'count', 'average', 'total', 'per', 'and', 'the', 'for', 'with', 'from', 'that', 'this', 'your']);
const measureStems = (t) => new Set((t.toLowerCase().match(/[a-z]{4,}/g) || []).filter((w) => !MEASURE_STOP.has(w)).map((w) => w.replace(/s$/, '').slice(0, 4)));
// A job title in running text: each capitalised word is lowered, an acronym is kept ("Project Executive" becomes "project executive", "Head of IT" keeps IT).
const lowerRole = (r) => r.replace(/\b([A-Z])([a-z]+)\b/g, (_m, a, b) => `${a.toLowerCase()}${b}`);
function rankMeasures(measures, pain, solution) {
    const p = measureStems(pain), d = measureStems(solution);
    const score = (m) => [...measureStems(m)].reduce((n, w) => n + (p.has(w) ? 2 : 0) + (d.has(w) ? 1 : 0), 0);
    return measures.map((m, i) => ({ m, i, s: score(m) })).sort((x, y) => y.s - x.s || x.i - y.i).map((x) => x.m);
}
// Run 22: discovery_question_bank is built in src/rw-discovery.ts (the pains read one statement at a time, the product's named parts, the buyer's industry, the signer asked as the signer).
function executeDiscoveryQuestionBank(args) {
    return (0, rw_discovery_ts_1.buildDiscoveryBank)(args, {
        readContext, cap, lowerFirstIfCommon, sectorNotes: (v) => sectorNotes(v, 'committee'), splitItems, rankMeasures, proofOf, footer: SUGGESTIONS_FOOTER,
    });
}
// Tool 4: ROI Business Case Builder
function executeRoiBusinessCaseBuilder(args) {
    const customerName = args.customer_name || 'your customer';
    const industry = args.industry || 'Technology';
    const companySize = args.company_size || 'mid_market';
    // D45 (run 16): omitted, null and 0 are told apart with explicit checks, as for the price below. Omitted or null:
    // the missing size is estimated from the other one and labelled as an example. 0: the user's own input, used as 0.
    const revenueGiven = args.annual_revenue !== undefined && args.annual_revenue !== null;
    const employeesGiven = args.employee_count !== undefined && args.employee_count !== null;
    const annualRevenue = revenueGiven ? args.annual_revenue : 0;
    const employeeCount = employeesGiven ? args.employee_count : 0;
    const revenueIsZero = revenueGiven && annualRevenue === 0;
    const employeesIsZero = employeesGiven && employeeCount === 0;
    const yourSolution = args.your_solution || 'your solution';
    // D34 (run 15): omitted, null and 0 are told apart with explicit checks. Omitted or null: the labelled example
    // price is used. 0: the user's own input, so every figure that divides by it says it cannot be computed.
    const priceGiven = args.solution_price !== undefined && args.solution_price !== null;
    const solutionPrice = priceGiven ? args.solution_price : 0;
    const priceIsZero = priceGiven && solutionPrice === 0;
    const primaryValueDriver = args.primary_value_driver || 'productivity';
    const knownMetrics = args.known_metrics || '';
    const currentProcess = args.current_process || '';
    const implementationTimeline = args.implementation_timeline || '90 days';
    // Run 19 D80 (problems 5 and 6): the buyer's own figures come first. annual_value_estimate is used as the annual value;
    // otherwise current_annual_cost x expected_improvement_percent. Only when neither is given does the tool fall back to its
    // example model, and then it says so and rates its confidence Low.
    const num = (k) => (typeof args[k] === 'number' && Number.isFinite(args[k]) && args[k] >= 0 ? args[k] : null);
    const ownEstimate = num('annual_value_estimate');
    const ownCost = num('current_annual_cost');
    const ownPct = num('expected_improvement_percent');
    const userValue = ownEstimate !== null ? ownEstimate : ownCost !== null && ownPct !== null ? ownCost * ownPct / 100 : null;
    const userValueText = ownEstimate !== null ? `your own estimate of the annual value, ${money(ownEstimate)}`
        : ownCost !== null && ownPct !== null ? `${ownPct}% of the current annual cost you supplied (${money(ownCost)})` : '';
    // Run 42 (owner approval, 17 October 2026): without a buyer figure (annual_value_estimate, or current_annual_cost with expected_improvement_percent)
    // this tool calculates no ROI, payback or value. It no longer applies built-in example hours, headcount, hourly rates or shares of revenue. The answer
    // explains the method, uses the figures the input does give only as stated and labelled, and asks for at most three missing numbers (src/rw1-roi.ts).
    if (userValue === null) {
        const structure = (0, rw1_roi_ts_1.buildRoiStructure)(args, { customerName, industry, companySize, yourSolution, primaryValueDriver, knownMetrics, currentProcess, implementationTimeline, revenueGiven, employeesGiven, annualRevenue, employeeCount, priceGiven, solutionPrice, ownCost, ownPct }, RW1_DEPS);
        // the sector's buying committee, words and proof shape (no figures, B82), as the calculated answer carries them
        const sc = readContext(undefined, { seller: [yourSolution], context: [knownMetrics, currentProcess], buyer: [args.industry, customerName] });
        const notes = sc.v ? sectorNotes(sc.v, 'committee') : '';
        return notes && structure.includes('\n## What you gave') ? structure.replace('\n## What you gave', `\n${notes}\n\n## What you gave`) : structure;
    }
    if (!priceGiven) {
        return `# ROI Business Case: ${customerName}\n\nAnnual value from ${userValueText}.\n\n${(0, missing_input_ts_1.missingInput)('solution_price', 'the annual solution price in US dollars for the same scope')}`;
    }
    const { quotedMetrics, avoidedCostLines } = (0, rw1_roi_ts_1.readRoiMetrics)(knownMetrics);
    const metricsSection = quotedMetrics ? `### Customer-Provided Metrics\n${quotedMetrics}\n` : '';
    const costNote = avoidedCostLines ? `\n${avoidedCostLines}\n` : '';
    // Industry benchmarks for ROI calculations
    const benchmarks = {
        Technology: {
            revenue_per_employee: 250000,
            cost_of_manual_work_per_hour: 75,
            average_churn_rate: 0.08,
            sales_cycle_days: 45
        },
        Financial_Services: {
            revenue_per_employee: 350000,
            cost_of_manual_work_per_hour: 100,
            average_churn_rate: 0.05,
            sales_cycle_days: 60
        },
        Healthcare: {
            revenue_per_employee: 150000,
            cost_of_manual_work_per_hour: 65,
            average_churn_rate: 0.06,
            sales_cycle_days: 75
        },
        Manufacturing: {
            revenue_per_employee: 200000,
            cost_of_manual_work_per_hour: 55,
            average_churn_rate: 0.04,
            sales_cycle_days: 60
        },
        Retail: {
            revenue_per_employee: 120000,
            cost_of_manual_work_per_hour: 45,
            average_churn_rate: 0.10,
            sales_cycle_days: 30
        }
    };
    const industryBenchmark = benchmarks[industry] || benchmarks['Technology'];
    // Size multipliers
    const sizeMultipliers = {
        startup: 0.5,
        smb: 0.8,
        mid_market: 1.0,
        enterprise: 1.5
    };
    const sizeMultiplier = sizeMultipliers[companySize] || 1.0;
    // Calculate estimated company metrics if not provided
    // A revenue given as 0 is never estimated from the employees; an employee count given as 0 is never estimated from the revenue.
    const estimatedRevenue = revenueGiven ? annualRevenue : (employeeCount * industryBenchmark.revenue_per_employee * sizeMultiplier);
    const estimatedEmployees = employeesGiven ? employeeCount : Math.round(annualRevenue / (industryBenchmark.revenue_per_employee * sizeMultiplier));
    // Display helpers (output text only; no calculation below changes). The user's own inputs are shown
    // as given; every figure built from this tool's example assumptions carries the EXAMPLE label.
    const fmt = (n) => n.toLocaleString('en-US');
    const usd = (n) => money(n); // run 15: -$17,640, not $-17,640; run 17 D55: money() adds the rule for amounts under $1
    const noSizeData = !revenueGiven && !employeesGiven;
    const NOT_COMPUTED = 'not computed: needs annual revenue or employee count';
    const revenueCell = revenueGiven
        ? (revenueIsZero ? '$0 (your input)' : `${money(annualRevenue)} (your input)`)
        : NOT_SUPPLIED;
    const employeesCell = employeesGiven
        ? (employeesIsZero ? '0 (your input)' : `${fmt(employeeCount)} (your input)`)
        : NOT_SUPPLIED;
    const revenueValueCell = (n) => (noSizeData ? NOT_COMPUTED : `**${money(n)}** ${EXAMPLE}`);
    // Generate ROI calculations based on value driver
    let valueCalculations = '';
    let totalValue = 0;
    // Run 18 D65: the value amounts as they are printed, so the printed Total Quantified Value is the sum of its printed parts.
    const valueParts = [];
    let confidenceLevel = userValue !== null ? 'Medium' : 'Low';
    if (userValue !== null) {
        totalValue = userValue;
        valueParts.push(userValue);
        valueCalculations += `
### Value From Your Figures

**Calculation:**
- Annual value: ${userValueText} = **${money(userValue)}**
${ownEstimate === null && ownCost !== null && ownPct !== null ? `- Check with the buyer: does ${money(ownCost)} cover the whole cost of the problem today, and is ${ownPct}% the improvement they expect, not the best case?\n` : ''}
`;
    }
    if (userValue === null && (primaryValueDriver === 'revenue_increase' || primaryValueDriver === 'multiple')) {
        // Revenue impact calculation
        const revenueImpact = estimatedRevenue * 0.02; // Conservative 2% improvement
        totalValue += revenueImpact;
        valueParts.push(revenueImpact);
        valueCalculations += `
### Revenue Impact

**Calculation Methodology:**
- Estimated Annual Revenue: ${revenueCell}
- Assumed impact: 2% (example range: 1-5%) ${EXAMPLE}
- Annual Revenue Impact: ${revenueValueCell(revenueImpact)}

**Validation Questions:**
- "What's your current win rate?" (Baseline for improvement)
- "What would a 10% improvement in win rate mean in revenue?" ${EXAMPLE}
- "How much revenue is lost to no-decision or competitor?"

`;
    }
    if (userValue === null && (primaryValueDriver === 'cost_reduction' || primaryValueDriver === 'multiple')) {
        // Cost reduction calculation
        const hoursSavedPerEmployee = 5; // hours per week
        // Run 16 R16-41 (D45): an employee figure that is 0 because of a typed 0 (employee_count 0, or employees estimated from an
        // annual revenue of 0) is used as 0; the example minimum of 10 applies only to an employee figure above 0.
        const employeesZeroFromInput = employeesIsZero || (revenueIsZero && !employeesGiven);
        const impactedEmployees = employeesZeroFromInput ? 0 : Math.max(10, estimatedEmployees * 0.1);
        const weeklySavings = hoursSavedPerEmployee * impactedEmployees * industryBenchmark.cost_of_manual_work_per_hour;
        const annualCostSavings = weeklySavings * 50; // 50 working weeks
        totalValue += annualCostSavings;
        valueParts.push(annualCostSavings);
        valueCalculations += `
### Cost Reduction

**Calculation Methodology:**
${EXAMPLES}
- Hours saved per employee per week: ${hoursSavedPerEmployee} hours
- Employees impacted: ${impactedEmployees.toFixed(0)}
- Hourly cost of labor: ${money(industryBenchmark.cost_of_manual_work_per_hour)}
- Weekly savings: ${money(weeklySavings)}
- Annual Cost Savings: **${money(annualCostSavings)}**

**Validation Questions:**
- "How many hours per week do your team spend on the work this would replace?"
- "What's the fully-loaded cost of your team members?"
- "How many people are doing this work today?"

`;
    }
    if (userValue === null && (primaryValueDriver === 'productivity' || primaryValueDriver === 'multiple')) {
        // Productivity calculation
        const productivityGain = estimatedRevenue * 0.01; // 1% productivity improvement
        totalValue += productivityGain;
        valueParts.push(productivityGain);
        valueCalculations += `
### Productivity Gains

**Calculation Methodology:**
- Revenue baseline: ${revenueCell}
- Productivity improvement: 1% (assumed) ${EXAMPLE}
- Annual Productivity Value: ${revenueValueCell(productivityGain)}

**Validation Questions:**
- "How much time does your team spend on low-value tasks?"
- "What could your team achieve with 10% more time?" ${EXAMPLE}
- "Where are the biggest time sinks today?"

`;
    }
    if (userValue === null && (primaryValueDriver === 'risk_mitigation' || primaryValueDriver === 'multiple')) {
        // Risk mitigation calculation
        const riskReduction = estimatedRevenue * 0.005; // 0.5% risk reduction value
        totalValue += riskReduction;
        valueParts.push(riskReduction);
        valueCalculations += `
### Risk Mitigation

**Calculation Methodology:**
- Revenue baseline: ${revenueCell}
- Risk reduction factor: 0.5% ${EXAMPLE}
- Annual Risk Mitigation Value: ${revenueValueCell(riskReduction)}

**Validation Questions:**
- "What's the cost of a compliance incident?"
- "How much revenue is at risk from the problems this addresses?"
- "What would a data breach or outage cost you?"

`;
    }
    // Calculate ROI metrics
    const investment = solutionPrice;
    const roi = ((totalValue - investment) / investment) * 100;
    const paybackMonths = (investment / totalValue) * 12;
    const threeYearValue = totalValue * 3;
    const threeYearNet = threeYearValue - (investment * 3);
    const implausibleValue = revenueGiven && annualRevenue > 0 && totalValue > annualRevenue;
    if (implausibleValue)
        confidenceLevel = 'Low';
    const consistencyHold = implausibleValue ? `**CRITICAL: annual value assumption needs review.** The stated annual value (${money(totalValue)}) exceeds the customer's entire annual revenue (${money(annualRevenue)}). This is not automatically impossible, but the inputs do not justify it. Hold any investment recommendation until the buyer's finance owner reconciles the scope, time period, gross versus net value and double counting. The arithmetic below is unchanged and is not a decision to proceed.\n\n` : '';
    // Run 19 D80 (problem 5): confidence is never raised by metrics the calculation does not use.
    // Display text (output only; every figure above is unchanged)
    const nc = 'not computed';
    const priceSupplied = priceGiven;
    // D45: a revenue of 0 (or an employee count of 0 when no revenue was given) makes the revenue based value 0. The figures
    // that multiply are computed with 0; the ones that divide by that value (or by the example price taken from it) say what to add.
    // Run 16 R16-41: an employee count of 0 also makes the cost reduction value 0, so it is named when the revenue was not 0.
    const zeroWhat = revenueIsZero ? 'annual revenue' : (employeesIsZero ? 'employee count' : '');
    const valueIsZeroFromInput = totalValue === 0 && zeroWhat !== '';
    const valueComputed = totalValue > 0 || valueIsZeroFromInput;
    // A figure that divides by the price: with a price of 0 it prints the line below instead of a number
    const NEEDS_PRICE = 'not computed: add your annual price';
    const NEEDS_VALUE = `not computed: add your ${zeroWhat}`;
    // ROI and the value/cost ratio divide by the investment: a price of 0 (D34), or an example price (a share of the value) that is 0.
    const byInvestment = (text) => (priceIsZero ? NEEDS_PRICE : valueIsZeroFromInput && !priceGiven ? NEEDS_VALUE : text);
    // Payback divides by the value: a price of 0 is reported first (D34), then a value of 0.
    const byValue = (text, scenarioValue = totalValue) => (priceIsZero ? NEEDS_PRICE : valueIsZeroFromInput ? NEEDS_VALUE : scenarioValue <= investment ? 'No payback: annual value does not exceed the recurring annual price' : text);
    const roiSummary = priceIsZero || (valueIsZeroFromInput && !priceGiven) ? `- **ROI:** ${byInvestment('')}` : `- **${roi.toFixed(0)}%** ROI`;
    const paybackSummary = priceIsZero || valueIsZeroFromInput || totalValue <= investment ? `- **Payback:** ${byValue('')}` : `- **${paybackMonths.toFixed(1)} months** payback`;
    const sizeText = companySize === 'smb' ? 'SMB' : companySize.replace(/_/g, ' ');
    const confidenceText = userValue !== null
        ? `${confidenceLevel}: the value comes from your own figures (${userValueText}); confirm them with the buyer`
        : `${confidenceLevel}: the value figures rest on example assumptions, not on the customer's data${knownMetrics ? '. The metrics you supplied are listed below; add current annual cost and expected improvement percent (or annual value estimate) to turn them into the value' : ''}`;
    const exampleOnly = userValue === null;
    const VL = exampleOnly ? ` ${EXAMPLE}` : '';
    const timelineText = hasValue(args.implementation_timeline) ? implementationTimeline : 'not supplied';
    const ignoredInputs = [currentProcess ? 'current process' : '', knownMetrics ? 'known metrics' : ''].filter(Boolean).join(' and ');
    // Without a price, the investment is a share of the value, so it cannot be shown when no value is computed
    const invCell = (n) => (priceSupplied || valueComputed ? `${money(n)}` : nc);
    // Run 18 D65 (display only; every calculation above keeps full precision): the printed totals are sums or differences of the
    // printed parts: Year 1 Total Investment = Solution Cost + Implementation, Total Quantified Value = the printed value parts
    // (one part, or four in "multiple" mode), Net Annual Benefit = Total Quantified Value - Annual Investment.
    const implementationYear1 = (0, rw1_roi_ts_1.readQuotedImplementationCost)(knownMetrics);
    const year1Total = implementationYear1 === null ? null : printedSum([investment, implementationYear1]);
    const implementationGap = implementationYear1 === null
        ? '\n\n' + (0, missing_input_ts_1.missingInput)('implementation cost', 'the one-time implementation cost in USD and the signed or approved quote it comes from, together in known metrics')
        : '';
    const contextGaps = [
        ['company_size', 'the actual company size'],
        ['annual_revenue', 'the actual annual revenue in US dollars'],
        ['employee_count', 'the actual number of employees'],
        ['implementation_timeline', 'the implementation timeline you agreed'],
    ].filter(([key]) => (0, missing_input_ts_1.isMissing)(args[key])).map(([key, instruction]) => (0, missing_input_ts_1.missingInput)(key, instruction));
    const contextNotes = contextGaps.length ? '\n\n' + contextGaps.join('\n\n') : '';
    const printedValue = printedSum(valueParts);
    const printedNet = printedSum([printedValue, -investment]);
    return `# ROI Business Case: ${customerName}

${consistencyHold}*Your inputs are shown as you gave them. Every other figure comes from this tool's example assumptions (not from published research or the customer's data) and is marked as an example: replace those figures with the customer's own.*

## Executive Summary

| Metric | Value |
|--------|-------|
| **Customer** | ${args.customer_name || NOT_SUPPLIED} |
| **Industry** | ${args.industry || NOT_SUPPLIED} |
| **Company Size** | ${args.company_size ? sizeText : NOT_SUPPLIED} |
| **Annual Revenue** | ${revenueCell} |
| **Employees** | ${employeesCell} |
| **Solution** | ${yourSolution} |
| **Confidence Level** | ${confidenceText} |${contextNotes}

---

## Investment Summary

| Investment | Year 1 | Year 2 | Year 3 |
|------------|--------|--------|--------|
| **Solution Cost**${priceSupplied ? '' : ` (${NOT_SUPPLIED}) ${EXAMPLE}`} | ${priceIsZero ? '$0 (your input)' : invCell(investment)} | ${priceIsZero ? '$0 (your input)' : invCell(investment)} | ${priceIsZero ? '$0 (your input)' : invCell(investment)} |
| **Implementation** | ${implementationYear1 === null ? 'MISSING' : invCell(implementationYear1)} | ${invCell(0)} | ${invCell(0)} |
| **Total Investment** | ${year1Total === null ? 'MISSING' : invCell(year1Total)} | ${invCell(investment)} | ${invCell(investment)} |${implementationGap}

---

## Value Breakdown

${valueCalculations}
${ignoredInputs ? `*Not used in this calculation: the ${ignoredInputs} you supplied (listed under Assumptions). Replace the example figures with that data.*\n` : ''}
---

## ROI Analysis

### Total Annual Value
| Category | Annual Value |
|----------|--------------|
| **Total Quantified Value** | ${valueComputed ? `**${money(printedValue)}**${VL}` : nc} |
| **Annual Investment** | ${invCell(investment)}${priceSupplied ? '' : ` ${EXAMPLE}`} |
| **Net Annual Benefit** | ${valueComputed ? `${usd(printedNet)}${VL}` : nc} |
${exampleOnly && valueComputed && priceSupplied && !priceIsZero && roi > 500 ? `\n*This ROI comes from the tool's example assumptions and is too high to show a buyer as it is. Add the buyer's own figures (current annual cost and expected improvement percent, or annual value estimate).*\n` : ''}

### Key Metrics

${EXAMPLES}
| Metric | Value | Example threshold |
|--------|-------|-------------------|
| **ROI** | ${valueComputed ? byInvestment(`${roi.toFixed(0)}%`) : nc} | >100% considered strong |
| **Payback Period** | ${valueComputed ? byValue(`${paybackMonths.toFixed(1)} months`) : nc} | <12 months considered fast |
| **3-Year Net Value** | ${valueComputed ? usd(threeYearNet) : nc} | - |
| **Value/Cost Ratio** | ${valueComputed ? byInvestment(`${(totalValue / investment).toFixed(1)}x`) : nc} | >3x considered excellent |

ROI and three-year net value use the recurring annual price and leave out one-time implementation costs. The payback ratio is shown only when annual value exceeds that recurring price; otherwise no payback is claimed. It is a simple annual price divided by annual value ratio, not a cash-flow forecast.

---

## Assumptions

### Key Assumptions
1. Implementation timeline: ${timelineText}
2. Full value realization: 6-12 months post-implementation ${EXAMPLE}
3. Benchmarks for labor cost, revenue and company size do not enter this calculation.

${currentProcess ? `### Current State\n${currentProcess}\n` : ''}

${knownMetrics ? `${metricsSection}${costNote}` : '### Validation Needed\n- Customer metrics not yet provided\n- Schedule discovery session to validate assumptions\n- Adjust calculations based on actual data'}

### About These Figures
The assumptions above are examples built into this tool, not findings from published research or from the customer's data. Replace them with the customer's own figures before you share this business case.

---

## Sensitivity Analysis

${EXAMPLES}
### Conservative Scenario (50% of projected value)
- Annual Value: ${valueComputed ? `${money(wholeDollars(totalValue * 0.5))}` : nc}
- ROI: ${valueComputed ? byInvestment(`${Math.round(((totalValue * 0.5 - investment) / investment) * 100)}%`) : nc}
- Payback: ${valueComputed ? byValue(`${((investment / (totalValue * 0.5)) * 12).toFixed(1)} months`, totalValue * 0.5) : nc}
### Aggressive Scenario (150% of projected value)
- Annual Value: ${valueComputed ? `${money(wholeDollars(totalValue * 1.5))}` : nc}
- ROI: ${valueComputed ? byInvestment(`${Math.round(((totalValue * 1.5 - investment) / investment) * 100)}%`) : nc}
- Payback: ${valueComputed ? byValue(`${((investment / (totalValue * 1.5)) * 12).toFixed(1)} months`, totalValue * 1.5) : nc}

---

## Risk Factors & Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Delayed implementation | Lower Year 1 ROI | Phase approach, quick wins first |
| User adoption issues | Reduced value capture | Training, change management |
| Integration complexity | Higher implementation cost | Technical validation upfront |
| Market changes | Assumption invalidity | Replace the example assumptions with customer data |

---

## Next Steps

1. **Validate assumptions**: Schedule discovery to confirm metrics
2. **Customize calculations**: Adjust with customer-provided data
3. **Build executive presentation**: Create 1-page summary for CFO
4. **Identify champions**: Find stakeholders who benefit from ROI

---

## One-Page Executive Summary

${consistencyHold}### Why ${yourSolution} for ${customerName}

**The Problem:**
${currentProcess ? currentProcess : "Not given. Add current process, in the customer's own words, and it will be shown here."}

**The Solution:**
${yourSolution} addresses these challenges${(() => { const ps = (0, dealtext_ts_1.solutionBrief)(args.your_solution ? yourSolution : '').parts; return ps.length ? ` through ${(0, dealtext_ts_1.joinList)(ps.slice(0, 4))}` : ''; })()}.

**The Value:**
${valueComputed ? `${EXAMPLES}
- **${money(printedValue)}** in annual value
${roiSummary}
${paybackSummary}` : `- ${NOT_COMPUTED}`}

**Why Now:**
- Cost of delay: ${valueComputed ? `${money(wholeDollars(totalValue / 12))}/month ${EXAMPLE}` : nc}
- Implementation timeline: ${timelineText}

---

*Confidence: ${confidenceLevel.toLowerCase()}. ${exampleOnly ? 'The value figures rest on example assumptions until you replace them with customer-provided metrics.' : 'The value comes from the figures you supplied; confirm them with the buyer before sharing.'}*

${(() => { const c = readContext(undefined, { seller: [yourSolution], context: [knownMetrics, currentProcess], buyer: [args.industry, customerName] }); return c.v ? `${sectorNotes(c.v, 'metrics')}\n- **Turn one of these into the value:** ask the buyer what ${c.v.metrics[0]} costs them today, then use current annual cost and expected improvement percent.\n\n` : ''; })()}${SUGGESTIONS_FOOTER}`;
}
// Run 21b: MAP_EVAL and DEMO_SHOW were written around one kind of company in each vertical (last mile delivery, FMCG retail execution, spend and expense,
// operators and enterprise connectivity, cloud security, API testing). They are used only for that kind; every other company of the vertical gets the generic entry.
const STOCK_KIND = { 'logistics-tech': 'last-mile', 'vertical-saas': 'fmcg-retail-execution', fintech: 'spend-expense', telecom: 'operators-connectivity', cybersecurity: 'cloud-security', software: 'testing' };
function stockKey(v, key) {
    if (v && v.generalOnly && key === v.id)
        return 'generic'; // run 42B: the sector's general notes only: no stock steps written for one kind of company
    const kind = v && key === v.id ? STOCK_KIND[v.id] : undefined;
    return kind && v && v.subtype !== kind ? 'generic' : key;
}
const MAP_EVAL = {
    generic: [
        { m: 'Agree the pilot scope, a baseline and the measure the buyer names', who: 'both' },
        { m: 'Connect the systems and data the pilot needs', who: 'it' },
        { m: 'Run the pilot with the buyer\'s champion over a full business cycle', who: 'champion' },
        { m: 'Review the pilot against the baseline and agree the rollout order', who: 'both' },
    ],
    'logistics-tech': [
        { m: 'Agree the pilot hub, the baseline and the measure (cost per delivery, first-attempt delivery, dispatch planning time)', who: 'both' },
        { m: 'Connect the pilot hub to the order, TMS and WMS data it needs', who: 'it' },
        { m: 'Run a pilot at one hub for a full cycle of busy and quiet weeks, with the driver app live', who: 'champion' },
        { m: 'Review the pilot against the baseline and decide the rollout order of the other hubs', who: 'both' },
    ],
    'vertical-saas': [
        { m: 'Agree the pilot region, a comparable region without the product, and the measure (secondary sales, productive calls, outlet coverage)', who: 'both' },
        { m: 'Connect the pilot region\'s distributor (DMS) and ERP data', who: 'it' },
        { m: 'Run the pilot, including a test in outlets with a weak mobile signal', who: 'champion' },
        { m: 'Review the pilot region against the comparable region and agree the wave plan', who: 'both' },
    ],
    fintech: [
        { m: 'Agree the pilot entity or department and the baseline (days to close the books, reconciliation effort)', who: 'both' },
        { m: 'Connect the pilot to the ERP or ledger it must post into', who: 'it' },
        { m: 'Run the pilot in parallel with the current process for one close cycle', who: 'finance' },
        { m: 'Internal audit and compliance review of the controls and the audit trail', who: 'risk' },
    ],
    'ai-native': [
        { m: 'Build the evaluation set from the buyer\'s own history and agree the pass mark before any test', who: 'both' },
        { m: 'Run the proof of concept with a person approving any action that moves money or changes a record', who: 'champion' },
        { m: 'Review the results against the evaluation set and agree the guardrails for a production pilot', who: 'both' },
    ],
    ites: [
        { m: 'Agree the scope of services and the SLA design (measures, reporting, service credits)', who: 'both' },
        { m: 'Draft the transition plan: knowledge transfer, a parallel run and exit criteria for each stage', who: 'se' },
        { m: 'Agree the governance model: monthly reports, review meetings and escalation', who: 'both' },
        { m: 'Reference call with a similar client on SLA and transition outcomes (only if one has agreed)', who: 'champion' },
    ],
    telecom: [
        { m: 'Site survey of the pilot sites and confirmation of the delivery time of each link', who: 'se' },
        { m: 'Agree the pilot sites (the worst served first) and the baseline for uptime and repair time', who: 'both' },
        { m: 'Bring the pilot sites live and compare uptime and repair time with the current operator\'s record for the same sites', who: 'champion' },
        { m: 'Draft the wave plan by region, with a fallback link and a rollback rule for each wave', who: 'both' },
    ],
    cybersecurity: [
        { m: 'Agree the proof of value in writing: scope, environment and the success criteria', who: 'both' },
        { m: 'Connect the proof environment (cloud accounts, SIEM, ticketing)', who: 'it' },
        { m: 'Run the proof of value and track the exposures found and closed, and the time to fix them', who: 'champion' },
        { m: 'Review the findings with the security team, ranked against the alerts they handle today', who: 'both' },
    ],
    software: [
        { m: 'Choose one real project and one team for the trial and agree the measure (release frequency, escaped defects)', who: 'both' },
        { m: 'Migrate that project\'s existing scripts and tests through the import path', who: 'champion' },
        { m: 'Review the results of the trial with the engineering lead', who: 'both' },
    ],
    saas: [
        { m: 'Choose the workflow and the team for the pilot and agree the measure (time to first value)', who: 'both' },
        { m: 'Connect the tools the pilot must work with', who: 'it' },
        { m: 'Run the pilot to first value and review adoption', who: 'champion' },
    ],
    investment: [
        { m: 'Send the due diligence pack: strategy description, process, risk limits and how results are explained', who: 'seller' },
        { m: 'Present to the investment committee and answer its questions', who: 'both' },
        { m: 'Agree the reporting: the monthly pack and how a bad month is explained', who: 'both' },
        { m: 'Risk and compliance review of the strategy against the buyer\'s limits and reporting needs', who: 'risk' },
        { m: 'Agree the first allocation: its size, its phasing and the date it is reviewed', who: 'eb' },
    ],
};
function executeMutualActionPlanGenerator(args) {
    return (0, rw1_map_ts_1.buildMutualActionPlan)(args, RW1_DEPS);
}
// Tool 6: Win/Loss Analyzer
// Run 22 (writer rev-w3): rewritten in src/rw-winloss.ts (shared helpers in src/rw-common.ts). The handler only hands over the inputs and the
// few helpers that live in this file (RW_DEPS is defined with the email handler above).
const rw_winloss_ts_1 = require("./rw-winloss.js");
function executeWinLossAnalyzer(args) {
    return (0, rw_winloss_ts_1.buildWinLoss)(args, RW_DEPS);
}
// Placeholder for tools 7-12 - will be completed in next part
function executeTool(name, args) {
    (0, sector_read_ts_1.setYourSector)(args.your_sector);
    try {
        const limit = (0, decision_limits_ts_1.decisionLimit)(name, args);
        if (limit.stop)
            return limit.text;
        return limit.text + (0, text_signals_ts_3.sectorChoiceNotice)(name, args, text => { const r = (0, verticals_ts_2.explainSector)({ seller: [text] }); return { id: r.vertical?.id, name: r.vertical?.name, source: r.source }; }) + (0, echo_layer_ts_1.applyEcho)(name, args, runTool(name, args));
    }
    finally {
        (0, sector_read_ts_1.setYourSector)(undefined);
    }
}
function runTool(name, args) {
    switch (name) {
        case 'account_plan_builder':
            return executeAccountPlanBuilder(args);
        case 'deal_strategy_coach':
            return executeDealStrategyCoach(args);
        case 'discovery_question_bank':
            return executeDiscoveryQuestionBank(args);
        case 'roi_business_case_builder':
            return executeRoiBusinessCaseBuilder(args);
        case 'mutual_action_plan_generator':
            return executeMutualActionPlanGenerator(args);
        case 'win_loss_analyzer':
            return executeWinLossAnalyzer(args);
        case 'proposal_section_writer':
            return executeProposalSectionWriter(args);
        case 'email_sequence_generator':
            return executeEmailSequenceGenerator(args);
        case 'demo_script_builder':
            return executeDemoScriptBuilder(args);
        case 'pricing_negotiation_guide':
            return executePricingNegotiationGuide(args);
        case 'champion_enablement_kit':
            return executeChampionEnablementKit(args);
        case 'competitive_trap_setter':
            return executeCompetitiveTrapSetter(args);
        default:
            return `Tool ${name} not recognized. Available tools: Account Plan Builder, Deal Strategy Coach, Discovery Question Bank, ROI Business Case Builder, Mutual Action Plan Generator, Win/Loss Analyzer, Proposal Section Writer, Email Sequence Generator, Demo Script Builder, Pricing Negotiation Guide, Champion Enablement Kit, Competitive Trap Setter`;
    }
}
// Ways to restructure a deal when the budget is the problem, by how the seller charges (no figure but the user's own deal value).
function restructureOptions(model, dealValue, haveValue, pilot) {
    const half = haveValue ? money(dealValue / 2) : '';
    const twelfth = haveValue ? money(dealValue / 12) : '';
    const two = haveValue ? `Pay in two instalments of ${half} instead of ${money(dealValue)} at once (your deal value split in two)` : 'Pay in two instalments instead of all at once';
    const monthly = haveValue ? `Bill monthly: ${twelfth} a month over twelve months (your deal value divided by twelve)` : 'Bill monthly instead of annually';
    const byModel = {
        saas: [`Start smaller: ${pilot}, then expand once the agreed measure is met`, two, monthly, 'Sign now and start the term at the next budget cycle (only if you can hold the terms until then)'],
        services: ['Start with one service or one location and add scope after the first service review', two, 'Tie part of the fee to the service levels both sides agree', 'Pay each stage of the transition when its exit criteria are met'],
        connectivity: ['Phase the contract by wave of sites and pay for each wave when it is live', 'Start with the worst-served sites, where the result will be clearest', two, 'Offer a longer term only if the buyer wants a lower monthly charge per site (your decision)'],
        investment: ['Make the first allocation a first tranche, with the rest committed to a review date', 'Agree a phased allocation over dates both sides set', 'Agree the reporting you will provide in place of a fee reduction', 'Set out the full fee schedule next to what the buyer pays today, on the same basis'],
        transactions: ['Start on one product line or region, then extend once volumes are proven', 'Offer volume tiers (your decision on where they start)', 'Agree a committed monthly volume in return for the rate'],
        marketplace: ['Start in one category or region', 'Offer a take rate that steps with committed volume (your decision)', 'Agree co-marketing in place of a rate cut'],
        hardware_software: ['Order the devices in stages and pay as each stage is delivered', two, 'Sign the software term now and phase the device order'],
    };
    return byModel[model || ''] || [`Start smaller: ${pilot}`, two, 'Sign now and start at the next budget cycle (only if you can hold the terms until then)'];
}
// Approval notes are free text. Hold a disputed term instead of treating it as permission.
function pricingApprovalTermHeld(notes, term) {
    const normalizedNotes = notes
        .replace(/\bno\s+(?:prohibition|restriction|ban)\s+on\b/gi, 'permitted')
        .replace(/\bnot\s+(?:prohibited|forbidden|excluded|disallowed)\b/gi, 'permitted')
        .replace(/\b(?:prohibited|forbidden|excluded|disallowed)\b/gi, 'not allowed');
    const relevant = (0, text_signals_ts_4.clauses)(normalizedNotes).filter(clause => term.test(clause));
    if (relevant.some(clause => /\b(?:unknown|unclear|not confirmed)\b/i.test(clause)))
        return true;
    const state = (0, text_signals_ts_4.readSignal)(normalizedNotes, term).state;
    return state === 'negated' || state === 'unclear';
}
// Tool 10: Pricing Negotiation Guide
function executePricingNegotiationGuide(args) {
    const scenario = args.scenario || 'discount_request';
    const dealValue = args.deal_value || 0;
    const discountRequested = args.discount_requested || 0;
    const yourSolution = args.your_solution || 'our solution';
    const competitorPrice = args.competitor_price || '';
    const valueDelivered = args.value_delivered || '';
    const buyerLeverage = args.buyer_leverage || '';
    const yourLeverage = args.your_leverage || '';
    const decisionTimeline = args.decision_timeline || '';
    const approvalAuthority = args.approval_authority || '';
    // Run 19 D80 (problems 4 and 6): the trades follow the business model; the competitor gap and the value are the user's own.
    // Run 20 round 1b (D92): the deal value, the leverage, the approver and the timeline shape every scenario; restructuring options are
    // worked out from the deal value and the way the seller charges; no bracket is left where the inputs or the sector can supply the words.
    const ctx = readContext(args.business_model, { seller: [yourSolution], context: [yourLeverage, valueDelivered, buyerLeverage, competitorPrice] });
    const brief = (0, dealtext_ts_1.solutionBrief)(args.your_solution ? yourSolution : '');
    // 13 Nov 2026: the guide speaks to the seller, so an unnamed offer is "your offer", never "our solution".
    const P = brief.short || 'your offer';
    const v = ctx.v;
    const holdExclusivity = pricingApprovalTermHeld(approvalAuthority, /\bexclusiv(?:ity|e)(?:\s+(?:rights?|obligations?))?\b/i);
    const holdReference = pricingApprovalTermHeld(approvalAuthority, /\b(?:references?|case stud(?:y|ies)|testimonials?)(?:\s+(?:rights?|obligations?))?\b/i);
    const trades = verticals_ts_2.MODEL_TRADES[ctx.model || 'unknown'].filter(t => !(holdExclusivity && /exclusiv/i.test(t)) && !(holdReference && /reference|case study|testimonial/i.test(t)));
    const heldTerms = [holdExclusivity ? 'exclusivity' : '', holdReference ? 'case study and reference obligations' : ''].filter(Boolean);
    const heldTradesNote = heldTerms.length ? `**Trades held by approval notes:** ${heldTerms.join('; ')}. These are not proposed as concessions or conditions. Confirm any change with the authorized commercial owner and buyer.` : '';
    const modelKey = ctx.model === 'investment' ? 'investment' : v ? v.id : '';
    const evalSteps = MAP_EVAL[stockKey(v, modelKey)] || [{ m: 'a pilot with one team', who: 'both' }];
    const pilot = (evalSteps.find((x) => /\b(?:run|bring)\b.*\b(?:pilot|proof|trial)/i.test(x.m)) || evalSteps[0]).m;
    const comparison = (0, price_comparison_ts_1.readPriceComparison)(competitorPrice, dealValue);
    const priceDirection = comparison.direction;
    const hasSignedOrWrittenQuote = /\b(?:signed|written)\s+(?:written\s+)?quote\b/i.test(competitorPrice) && !/\bno\s+(?:signed|written)\s+quote\b/i.test(competitorPrice);
    const hasUnitPrice = /(?:\b(?:a|an|per)\s+|\/\s*)(?:minutes?|mins?|users?|seats?|months?|transactions?|calls?|invoices?)\b/i.test(competitorPrice);
    const hasQuoteDetail = hasSignedOrWrittenQuote || hasUnitPrice || price_comparison_ts_1.QUOTED_AMOUNT.test(competitorPrice);
    const quoteWord = hasSignedOrWrittenQuote ? (/\bsigned\b/i.test(competitorPrice) ? 'signed quote' : 'written quote') : 'quote';
    const cleanedCompetitorQuote = competitorPrice.trim().replace(/[.]+$/, '');
    const competitorQuestionsBlock = hasQuoteDetail
        ? [
            `1. "On the quote you shared ('${cleanedCompetitorQuote}'), what does the ${quoteWord} exclude across implementation, support tier, telephony or other add ons it names or omits?"`,
            `2. "What contract term does that quote require, and what is the renewal price after the initial term?"`,
            hasUnitPrice
                ? `3. "What volume or minute commitment sits behind that unit price, and what is the overage rate if usage goes above or below the commitment?"`
                : `3. "What usage, seats or services does this price cover, and what charges apply beyond that scope?"`,
            `4. "Have you talked to their customers about total cost of ownership?"`,
        ].join('\n')
        : [
            `1. "What's included in that price? Let's compare apples to apples."`,
            `2. "Is that their initial price or after negotiation?"`,
            `3. "What about implementation, training, and support costs?"`,
            `4. "Have you talked to their customers about total cost of ownership?"`,
        ].join('\n');
    const competitorHiddenCostsBlock = (() => {
        if (!hasQuoteDetail) {
            return [
                `- Implementation fees`,
                `- Training costs`,
                `- Integration complexity`,
                `- Support tiers`,
                `- ${ctx.model === 'saas' ? 'Per-user pricing as you grow' : 'Charges that grow with volume or scope'}`,
                `- Overage or excess charges`,
                `- Contract lock-in`,
            ].join('\n');
        }
        const items = [
            { text: 'Implementation fees', re: /\b(?:implement\w*|setup|set up|onboarding)\b/i },
            { text: 'Support tiers', re: /\bsupport\b/i },
            { text: 'Overage or excess charges', re: /\b(?:overage|excess)\b/i },
            { text: 'Training costs', re: /\btrain\w*\b/i },
            { text: 'Integration complexity', re: /\bintegrat\w*\b/i },
            { text: 'Telephony and platform add ons', re: /\btelephony\b/i },
            { text: ctx.model === 'saas' ? 'Per user pricing as you grow' : 'Charges that grow with volume or scope', re: /\b(?:million|thousand|volume|minutes|users|seats)\b/i },
            { text: 'Contract lock in and renewal increases', re: /\b(?:lock|renewal)\b/i },
        ];
        const unmentioned = items.filter((item) => !item.re.test(competitorPrice)).map((item) => `- ${item.text} (not mentioned in the quote)`);
        const mentioned = items.filter((item) => item.re.test(competitorPrice)).map((item) => `- ${item.text} (mentioned in the quote: confirm scope in writing)`);
        return [...unmentioned, ...mentioned].join('\n');
    })();
    const competitorLine = priceDirection === 'higher' ? `"The competitor quote is higher" (you supplied: ${competitorPrice})` : priceDirection === 'unclear' ? `"The price direction is not clear; compare the written quotes"${competitorPrice ? ` (you supplied: ${competitorPrice})` : ''}` : comparison.percent !== null ? `"Your competitor is ${comparison.percent}% cheaper"` : `"Your competitor is cheaper" (you supplied: ${competitorPrice})`;
    const scopeWord = ctx.model === 'saas' ? 'more users or a wider rollout' : ctx.model === 'connectivity' ? 'more sites or links' : ctx.model === 'services' ? 'a wider scope of services' : 'a wider scope';
    const haveValue = hasValue(args.deal_value) && dealValue > 0;
    const options = restructureOptions(ctx.model, dealValue, haveValue, lowerFirstIfCommon(pilot));
    const discountedValue = dealValue - (dealValue * discountRequested / 100);
    const revenueAtRisk = dealValue * discountRequested / 100;
    // Display text (output only; the figures above are unchanged)
    const dealValueText = hasValue(args.deal_value) ? money(dealValue) : NOT_SUPPLIED;
    const bothPricingInputs = hasValue(args.deal_value) && hasValue(args.discount_requested);
    const pricingNotComputed = 'not computed: needs deal value and discount';
    // The value the user gave: items with their labels; the reframe quotes the strongest one, the budget scenario lists them all.
    const vItems = (0, dealtext_ts_1.parseProof)(valueDelivered);
    const vFirst = (0, dealtext_ts_1.pickProof)(vItems, 1, ['result', 'quote', 'story', 'scale', 'recognition'])[0] || vItems[0];
    const valueQuoted = vFirst ? (0, dealtext_ts_1.proofPhrase)(vFirst).replace(/[.]$/, '') : valueDelivered.trim().replace(/[.]$/, '');
    const valueListText = vItems.length > 1 ? `${vItems.map((x) => `- ${(0, dealtext_ts_1.proofPhrase)(x)}${x.label ? ` (${(0, dealtext_ts_1.proofSource)(x)})` : ''}`).join('\n')}\nThese are claims you gave; check each is current before you quote it.` : '';
    const valueRisk = (0, text_signals_ts_2.claimRisk)(valueDelivered);
    const valueProjection = /\b(?:hypothetical|illustrative|estimat(?:e|es|ed)|forecast|projection|modelled|modeled|unmeasured|not (?:a )?measured)\b/i.test(valueDelivered);
    const valueReframe = valueRisk.hold || valueProjection ? `The value case is not established: ${valueRisk.hold ? valueRisk.reason : 'the supplied value is an estimate or hypothetical scenario, not an established customer result'}. Hold the value-based price defense until the buyer confirms a supported result. Statement read: ${valueDelivered}` : !valueDelivered
        ? `
"Before we discuss price, let's revisit the value we identified together.${v ? ` What does ${v.metrics[0]} cost you today, and what would it be worth to move it?` : ' What does this problem cost you today, and what would it be worth to fix it?'}${hasValue(args.deal_value) ? ` At ${dealValueText}, how does that compare?` : ''}"

(Add value delivered to put the buyer's own value points here instead of a question.)`
        : `
"Before we discuss price, let's revisit what this has already delivered: ${valueQuoted}.
${hasValue(args.deal_value) ? `At ${dealValueText}, is that result worth more to you than the ${hasValue(args.discount_requested) ? `${discountRequested}%` : 'discount'} you are asking for?"` : 'What is that result worth to you in a year?" (add the deal value to compare the price with it)'}`;
    // ---- the deal, the leverage and the approver, shown in every scenario ----
    const claimWords = /\b(?:first|only|largest|leading|best|most|#1|unique|fastest|cheapest)\b/i;
    const leverageLine = (0, text_signals_ts_2.claimRisk)(yourLeverage).hold || /\b(?:no|not|without)\b[^.]{0,30}\b(?:exclusive|unique|advantage|leverage)/i.test(yourLeverage) ? `**Leverage not established:** ${yourLeverage}. Do not use this as a reason to defend the price. Compare the written quotes for the same scope, units, term and service commitments before deciding.` : yourLeverage
        ? `**Your leverage (your input):** ${yourLeverage.trim().replace(/[.]$/, '')}. Use it as a price argument only after the buyer confirms it matters and the evidence supports it. Compare the written quotes for the same scope, units and service commitments.${claimWords.test(yourLeverage) ? ' It contains a claim ("first", "only", "largest", "leading" or similar): keep the source for it to hand, because the buyer will ask.' : ''}`
        : `**Your leverage:** none given. Add your leverage (a capability they need, a timeline, switching costs, an invested champion) and this guide builds the price conversation around it.`;
    const theirLine = buyerLeverage ? `**Their leverage (your input):** ${buyerLeverage.trim().replace(/[.]$/, '')}. Compare the written quote and its scope before deciding whether the value case supports the price.` : '';
    const dealBlock = `## Your deal

| Factor | Value |
|--------|-------|
| **Solution** | ${args.your_solution ? yourSolution : NOT_SUPPLIED} |
| **Deal value** | ${dealValueText} |
${hasValue(args.discount_requested) ? `| **Discount requested** | ${discountRequested}% |\n| **Revenue at risk** | ${bothPricingInputs ? money(revenueAtRisk) : pricingNotComputed} |\n` : ''}| **Decision timeline** | ${decisionTimeline || 'Not specified'} |
| **Who approves** | ${approvalAuthority || 'Not specified'} |
${competitorPrice ? `| **Competitor price** | ${competitorPrice} |\n` : ''}
${leverageLine}
${heldTradesNote ? `\n${heldTradesNote}\n` : ''}${theirLine ? `\n${theirLine}\n` : ''}${approvalAuthority ? `\nPrepare the one-page case for the commercial owner: the value, the price and what you ask in return. Confirm the approver and their limits from the approval notes above before offering terms.\n` : ''}${decisionTimeline ? `\nThe buyer's timeline is ${decisionTimeline}. Land any concession before it, not after.\n` : ''}
---
`;
    const scenarioGuides = {
        discount_request: () => `# Pricing Negotiation Guide: Discount Request

## Situation Analysis

${ctx.line}

| Factor | Value |
|--------|-------|
| **Solution** | ${args.your_solution ? yourSolution : NOT_SUPPLIED} |
| **Deal Value** | ${dealValueText} |
| **Discount Requested** | ${hasValue(args.discount_requested) ? `${discountRequested}%` : NOT_SUPPLIED} |
| **Revenue at Risk** | ${bothPricingInputs ? money(revenueAtRisk) : pricingNotComputed} |
| **Post-Discount Value** | ${bothPricingInputs ? money(printedSum([dealValue, -revenueAtRisk])) : pricingNotComputed} |
| **Decision Timeline** | ${decisionTimeline || 'Not specified'} |
| **Approval Authority** | ${approvalAuthority || 'Not specified'} |

${heldTradesNote}

---

## Leverage Assessment

### Your Leverage
${yourLeverage ? `${yourLeverage}\n\n${leverageLine.replace(/^\*\*Your leverage \(your input\):\*\* [^.]*\.\s*/, '')}` : `
Common leverage points: tick the ones that apply.
- Unique capabilities they need
- Time pressure (implementation timeline)
- Switching costs from current state
- Champions already invested
- Executive relationships`}

### Their Leverage
${buyerLeverage ? buyerLeverage : `
Common leverage points: tick the ones that apply.
- Multiple vendor options
- Budget constraints
- Long timeline (no urgency)
- Volume/reference potential
- Enterprise buying power`}

---

## Negotiation Strategy

### Rule #1: Never Discount Without Getting Something

**Trade options to confirm:**
${EXAMPLES}
| What They Want | What You Ask For In Return |
|----------------|--------------|
${trades.map((t) => `| ${hasValue(args.discount_requested) ? `The ${discountRequested}% discount` : 'A discount'} | ${cap(t)} |`).join('\n')}

### Rule #2: Understand the Real Ask

**Discovery Questions:**
- "Help me understand what's driving the discount request."
- "Is this a budget issue or a value perception issue?"
- "What would need to happen for full price to work?"
- "Who's asking for the discount? What's their concern?"

### Rule #3: Reframe Value, Not Price

**Value Reframe:**
${valueReframe}

---

## Tactical Responses

### "We need a better price"

**Don't Say:** "Let me see what I can do."

**Do Say:**
- "Help me understand what 'better' means. Is this about budget or value?"
- "What specifically is the concern with the price?"
- "What would need to happen for our current pricing to work?"

### ${competitorLine}

**Don't Say:** "We can match that."

**Do Say:**
${hasQuoteDetail ? competitorQuestionsBlock : `- "That's interesting. What's included in their price?"
- "Let's compare apples to apples. What capabilities are you comparing?"
- "Price is one factor. What are the other criteria that matter?"`}

### "We can only pay a lower figure"

**Don't Say:** "I'll talk to my manager."

**Do Say:**
- "I understand budget constraints. Help me understand how that number was determined."
- "Let's look at scope. What would need to change to fit that budget?"
- "What if we structured payments differently?${haveValue ? ` For example ${lowerFirstIfCommon(options[1] || options[0])}.` : ''}"

---

## Discount Approval Framework

### When to Consider Discounting:
- [ ] This is a strategic account (logo value)
- [ ] There's genuine budget constraint (verified)
- [ ] We're getting something valuable in return
- [ ] Competitive pressure is real and verified
- [ ] This won't set bad precedent

### When to Hold the Line:
- [ ] Value case is strong
- [ ] No competitive pressure
- [ ] Buyer is bluffing
- [ ] Would set bad precedent
- [ ] Deal is already won

---

## Escalation Path

If discount approval is needed:

1. **Document the ask**: Why, how much, what we get
2. **Show your work**: What you've tried
3. **Make a recommendation**: Not just the percentage the buyer asked for
4. **Get approval before offering**: Never surprise leadership`,
        budget_objection: () => `# Budget Objection Handling

${ctx.line}

## The Objection: "We don't have budget"

### Diagnose the Real Issue

**Question 1:** "Is this not in the current budget, or are you saying this won't be prioritized?"

**Question 2:** "If budget wasn't a constraint, would this be something you'd move forward with?"

**Question 3:** "How do priorities get funded outside of normal budget cycles?"

---

## Response Strategies

### Strategy 1: Find Hidden Budget

"Is there a discretionary fund for high-impact initiatives? Who would have authority over it?"${approvalAuthority ? ` Use the approval notes above to identify who can confirm that fund and authorize the spend.` : ''}

### Strategy 2: Build Business Case for Budget

"Let's build a business case that makes the return so clear that budget gets reallocated. What would leadership need to see?"

${valueQuoted ? `Build the case on the value you supplied: ${valueListText ? `\n${valueListText}` : `${valueQuoted}.`}` : `${v ? `Build the case on ${v.metrics[0]} and ${v.metrics[1]}: ask the buyer what each costs them today.` : 'Ask the buyer what the problem costs them today.'}`}${haveValue ? ` Compare the ${dealValueText} deal amount with supported value over the same quoted period. Confirm that period before treating either amount as annual.` : ''}

### Strategy 3: Restructure the Deal

**Options${haveValue && options.some((o) => o.includes('$')) ? ` (the amounts are your deal value ${dealValueText}, split or divided)` : ''}:**
${options.map((o) => `- ${o}`).join('\n')}

### Strategy 4: Different Budget Source

"Sometimes this comes from a different budget than you'd expect. Who else benefits from this outcome?"${v ? ` In ${v.name}: ${lowerFirstIfCommon(v.committee.split(';').slice(0, 1)[0])}, and ${lowerFirstIfCommon(v.committee.split(';').find((x) => /finance|checks|review/i.test(x))?.trim().replace(/[.]+$/, '') || 'other functions review the cost')}.` : ''}

---

## When Budget Is Real

If budget genuinely isn't available:

1. **Hold your pricing for a stated date**, if you can honour it: "We can hold this pricing until a date you set."
2. **Secure commitment**: "If we do this, will you move forward?"
3. **Stay engaged**: Monthly check-in until budget cycle
4. **Create urgency** only with a real reason (say this only if it is true)`,
        competitor_pricing: () => `# Competitor Pricing Response

## Situation: ${priceDirection === 'higher' ? 'Competitor quote is higher' : priceDirection === 'lower' ? 'Competitor has lower price' : 'Price direction is not clear'}

${competitorPrice ? `**Competitor Price:** ${competitorPrice}${comparison.percent !== null ? ` (a gap of ${comparison.percent}% in the stated price comparison${comparison.annualGap !== null ? `: on your explicitly stated annual ${dealValueText} quote that is ${money(comparison.annualGap)} a year` : '; no annual money gap calculated'})` : ''}` : 'No competitor price was given (competitor price).'}

Confirm the same scope, units, period and exclusions in both written quotes. Operational percentages, component fees and an unspecified deal period do not establish an annual price gap.

---

## Discovery Before Response

### Questions to Ask:
${competitorQuestionsBlock}

### Hidden Costs to Surface:
${competitorHiddenCostsBlock}

---

## Response Framework

### Option 1: Win on Value, Not Price

"Which required capability would be removed to reach that price? Our pricing owner needs to confirm whether we can offer that scope." Do not promise a concession before that approval.

### Option 2: Total Cost of Ownership

"Let's prepare a total cost comparison over the same agreed period, with implementation, support and the time your own team spends shown separately."${haveValue ? ` Confirm the period covered by your ${dealValueText}, then compare the other option on that basis.` : ''}

### Option 3: Risk Framing

"The question isn't who's cheapest. The question is: what's the cost of getting this wrong?${yourLeverage ? ` With us you get ${lowerFirstIfCommon((0, dealtext_ts_1.clip)(yourLeverage.trim().replace(/[.]$/, ''), 160))}.` : ''} Is that worth the difference in price?"

---

## Landmine Questions for Competitor

Suggest the buyer ask the competitor:
1. "What's NOT included in that price?"
2. "What does your highest-tier customer pay?"
3. "Can I talk to a customer who's been with you three years or more about total cost?"
4. "What happens when we need to scale?"`,
        procurement_pressure: () => `# Procurement Negotiation Guide

## Context: Dealing with Professional Buyers

Procurement's job is to reduce costs. Don't take it personally, but don't cave unnecessarily.

---

## Understanding Procurement

### Their Goals:
- Reduce vendor costs
- Demonstrate value to the organization
- Manage vendor risk
- Standardize terms

### Their Tactics:
- A blanket discount request on everything
- "We only work with vendors who accept our standard terms"
- "Legal won't approve those terms"
- "We're looking at other vendors"

---

## Counter-Strategies

### Tactic 1: Go High Before They Go Low

Before procurement engagement:
- Confirm the business sponsor and the commercial approver${approvalAuthority ? ' using the approval notes above' : ''}
- Align on value with business stakeholders
- Get your champion to advocate internally

### Tactic 2: Separate Value from Price

"I understand you're focused on price. Can we first align on the value this delivers? Once we agree on value, let's discuss appropriate pricing."

### Tactic 3: Trade, Don't Cave

**When they ask for a discount${hasValue(args.discount_requested) ? ` of ${discountRequested}%` : ''}${haveValue && hasValue(args.discount_requested) ? ` (${money(revenueAtRisk)} off ${dealValueText})` : ''}:**
"We're happy to discuss pricing. Here's what we can do at different commitment levels..."

| Commitment | What the buyer gives | What you may give in return (your decision) |
|------------|----------------------|----------------------------------------------|
${trades.map((t) => `| ${cap(t)} | A firm commitment in writing | A concession confirmed in advance by the authorized commercial approver |`).join('\n')}

### Tactic 4: Use Time

If they're pressuring for a discount:
- "When does this need to be closed?"
- "What's driving that timeline?"
- "I can look at what is possible if we can commit by a date that works for both of us."

---

## Terms to Protect

### Don't Give Away:
- Unlimited liability
- Unusual payment terms
- Free services
- Price for future years
- Exclusivity

### Consider Trading:
- Payment timing
- Contract length
- Scope (${scopeWord})
- Services included
- Renewal terms`,
        renewal_negotiation: () => `# Renewal Negotiation Guide

## Context: Existing Customer Renewal

Renewals are different from new business. You have leverage (they already use ${brief.short || 'what you sell'}) but also risk (they might leave).${haveValue ? ` The renewal is worth ${dealValueText}.` : ''}

---

## Pre-Negotiation Preparation

### Health Check:
- Usage metrics: Are they using the product?
- Support tickets: Are they having issues?
- Champion status: Is your champion still there?
- Value delivered: ${valueQuoted ? `you gave: ${valueQuoted}` : 'Can you quantify results?'}

### Expansion Opportunity:
- ${cap(scopeWord)}
- Additional products${brief.parts.length ? ` (${(0, dealtext_ts_1.joinList)(brief.parts.slice(0, 4).map(dealtext_ts_1.partLabel))})` : ''}
- Higher tier
- Professional services

---

## Renewal Scenarios

### Scenario A: Happy Customer
- Lead with expansion opportunity
- Lock in a multi-year term at the current rate, only if you can offer that
${holdReference ? '- Do not request a case study or reference under these approval notes.' : '- Ask whether the buyer freely agrees to a case study or reference.'}

### Scenario B: Dissatisfied Customer
- Address issues before discussing renewal
- Offer a success plan
- Consider a concession for a commitment to improve

### Scenario C: Price Pressure
- Document value delivered
- Propose a longer term in exchange for any concession
- Don't match aggressive new-customer pricing

---

## Response to "We're Looking at Alternatives"

**Don't Say:** "We'll match any price"

**Do Say:**
1. "What's driving you to look? What would need to change for you to stay?"
2. "Let me make sure we're delivering the value we promised. Can we review?"
3. "Before you invest time in evaluation, let's see if we can address your concerns."

---

## Upsell During Renewal

The renewal conversation is a good time to expand:

"Since we're discussing renewal, I wanted to share ${brief.parts.length > 1 ? (0, dealtext_ts_1.partLabel)(brief.parts[1]) : (brief.short ? 'what else ' + P + ' can do for you' : 'what else we can do for you')}. Would you like to see how that could help?" Mention a customer example only if one has agreed.`,
        multi_year_negotiation: () => `# Multi-Year Deal Negotiation

## Value Exchange Framework

Compare the commitment and cost for each proposed term. A longer term is useful only if both parties accept its scope and obligations.${haveValue ? ` Your deal amount is ${dealValueText}; its quoted period must be confirmed before using it as an annual base.` : ''}

---

## What You Get:
- Predictable revenue
- Reduced churn risk
- Less sales effort on renewal

## What They Get:
- A price agreed for the whole term (only if you offer one: say it in your contract's words)
- Budget predictability
- Fewer procurement cycles
- Deeper partnership

---

## Multi-Year Structure

${EXAMPLES}
| Term | What the buyer commits | What you can offer (your decision) |
|------|------------------------|------------------------------------|
| 1 year | A separately confirmed annual quote and scope | Terms approved for that quote |
| 2 years | A second year committed | A concession you set in advance |
| 3 years | Three years committed | A larger concession, or a price lock (if you offer one) |

**Important:** price lock vs. actual discount
- "No price increase" is valuable without being a discount
- A discount for a longer term is your decision; set the amount in advance, not in the meeting

---

## Structuring Multi-Year Deals

### Option 1: Annual Payment
- Lower risk for them
- Consider a payment-milestone concession

### Option 2: Prepaid
- Biggest concession from your side, if any
- Improves your cash position
- Reduced collection effort

### Option 3: Hybrid
- Year 1 upfront
- Later years annual
- Moderate concession

---

## Key Terms to Include:

- [ ] Price lock for term (only if you offer one)
- [ ] Growth pricing agreed in advance
- [ ] Auto-renewal language
- [ ] Early termination clause (or lack thereof)
- [ ] Success criteria for continued value`,
        enterprise_agreement: () => `# Enterprise Agreement Negotiation

## Large Deal Complexity

Enterprise deals have unique dynamics: multiple stakeholders, long cycles, complex terms.${haveValue ? ` This one is ${dealValueText}.` : ''}

---

## Enterprise Buying Reality:

### Decision Makers:
${v ? `In ${v.name}: ${v.committee}` : `- Business sponsor (wants outcomes)
- IT/Technical (wants fit and security)
- Procurement (wants savings)
- Legal (wants low risk)
- Finance (wants predictability)`}

### Each Has Different Concerns:
| Stakeholder | Concern | Your Response |
|-------------|---------|---------------|
| Business | Value/ROI | Business case |
| IT | Integration/Security | Technical validation |
| Procurement | Price | Value-based pricing |
| Legal | Liability/Terms | Reasonable T&Cs |
| Finance | Budget/Payment | Flexible structuring |

---

## Enterprise Negotiation Tactics

### Tactic 1: Don't Get Isolated

Procurement will try to separate you from business sponsors. Resist:
- "Who can approve the terms, and can we include them with the business sponsor in this discussion?"
- "Can we set up a joint meeting to discuss terms and value together?"

### Tactic 2: Package the Deal

Instead of line-item negotiation:
- Bundle products and services${brief.parts.length ? ` (${(0, dealtext_ts_1.joinList)(brief.parts.slice(0, 4).map(dealtext_ts_1.partLabel))})` : ''}
- Create "enterprise packages"
- Make it hard to cherry-pick

### Tactic 3: Use Competition Carefully

Enterprise deals often have multiple vendors. Position on value, not price:
- "We know you're evaluating alternatives. Here's what makes us different: ${yourLeverage ? lowerFirstIfCommon((0, dealtext_ts_1.clip)(yourLeverage.trim().replace(/[.]$/, ''), 180)) : 'the differentiators you can prove'}."
- "Let me walk you through the business case."

---

## Enterprise Terms to Negotiate

### Give Carefully:
- Extended payment terms
- Custom SLAs
- Dedicated support
- Early access to features

### Protect:
- Price integrity
- Intellectual property
- Liability limits
${holdReference ? '- Keep case study and reference obligations out until their scope and approval are clarified.' : '- Case study or reference rights only with separate buyer consent'}`,
    };
    const generator = scenarioGuides[scenario] || scenarioGuides['discount_request'];
    const pricingSector = v ? `\n\n---\n\n${sectorNotes(v, 'objections')}\n- **Words this sector's buyers use:** ${(['saas', 'software', 'vertical-saas', 'ai-native'].includes(v.id) ? v.vocabulary : v.vocabulary.filter((w) => !verticals_ts_2.SAAS_ONLY.test(w))).join(', ')}. Use them where they are true for the prospect.` : '';
    const text = generator().replace(/^# (.+)$/m, (m, t) => brief.short ? `# ${t}: ${P}` : m);
    // every scenario but the discount request (which has its own situation table) opens with the deal, the leverage and the approver
    const withDeal = scenario === 'discount_request' || !scenarioGuides[scenario]
        ? text
        : text.replace(/^(# .+\n)/, (m) => `${m}\n${dealBlock}\n`);
    return `${withDeal}${pricingSector}`;
}
// Tool 11: Champion Enablement Kit
// Run 22: the kit is built in src/rw-champion.ts (the asset in the champion's voice; every objection answered from the product's parts, the alternatives, the value points and the business model).
function executeChampionEnablementKit(args) {
    return (0, rw_champion_ts_1.buildChampionKit)(args, {
        readContext, cap, lowerFirstIfCommon, sectorNotes: (v) => sectorNotes(v, 'committee'), splitItems,
        steps: (v, modelKey) => (MAP_EVAL[stockKey(v, modelKey)] || MAP_EVAL.generic).map((s) => s.m),
        footer: SUGGESTIONS_FOOTER,
    });
}
// Tool 12: Competitive Trap Setter
// Run 22 (writer rev-w3): competitive_trap_setter is rewritten in src/rw-trap.ts (shared helpers in src/rw-common.ts).
const rw_trap_ts_1 = require("./rw-trap.js");
function executeCompetitiveTrapSetter(args) {
    return (0, rw_trap_ts_1.buildTrapSetter)(args, RW_DEPS, SUGGESTIONS_FOOTER, (v) => sectorNotes(v, 'committee'));
}
// Tool 7: Proposal Section Writer
// Run 20 round 1b (D92): the product description is used once and then the short name; a statement the user made that needs a source
// ("first and only", "world's first") is listed to be sourced before the proposal goes out; customer-quote wording is cleaned; nothing
// is left as a bracket or as a made-up figure; the rollout comes from the user's approach or from how the sector buys; the audience
// input adds a note on what that audience looks for.
const CLAIM_WORDS = /\b(?:first and only|the only|only|world'?s (?:first|largest|leading|most)|first|largest|leading|best|most extensive|#1|number one|unique|fastest|cheapest)\b/i;
function claimsIn(...texts) {
    const out = [];
    for (const t of texts)
        for (const item of splitItems(t))
            if (CLAIM_WORDS.test(item) && !out.includes(item))
                out.push(item);
    return out;
}
// A customer's reported result, in words a client can read: "customers on the home page say they cut X (customer words)" becomes
// "Customers report that they cut X (a customer's own words)".
function cleanClaim(item) {
    const pi = (0, dealtext_ts_1.parseProof)(item)[0];
    let text = pi ? pi.text : item.trim();
    text = text.replace(/^customers?\s+(?:on the home page\s+)?say(?:s)?\s+(?:that\s+)?(?:they\s+)?/i, 'Customers report that they ').replace(/\s+on the home page\b/gi, '');
    const src = pi && pi.label ? ` (${(0, dealtext_ts_1.proofSource)(pi)})` : '';
    return `${(0, dealtext_ts_1.upperFirst)(text.replace(/[.]+$/, ''))}${src}`;
}
const AUDIENCE_NOTE = {
    c_suite: 'senior executives: lead with the outcome, the risk and the time to a result, and keep technical detail for an appendix',
    vp_level: 'a vice president: lead with the result for their function, the owner on their side and the first milestone',
    director: 'a director: show the plan, the milestones and what their team must do',
    manager: 'a manager: show how the work changes day to day and what support their team gets',
    technical: 'technical reviewers: lead with how it connects to their systems, how data is handled, and how it was validated',
    procurement: 'procurement: lead with scope, terms, price and the documents their process needs',
};
// Fix 6 Nov 2026 (specific outputs). A supplied success metric becomes its own KPI row. A baseline, a target or a timeline is
// read only from the user's own words ("from 40% to 25%", "baseline 40%", "target 25%", "by Q3", "in the first 90 days");
// anything not written stays a cell for the user. "Within 7 days" is part of a metric's definition, not a timeline, so it stays.
function kpiRow(metric, customer) {
    let t = metric.trim().replace(/[.]+$/, '');
    let baseline = '', target = '', timeline = '';
    const take = (re, set) => { const m = t.match(re); if (m) {
        set(m);
        t = (t.slice(0, m.index) + t.slice((m.index || 0) + m[0].length)).replace(/\s{2,}/g, ' ').replace(/[\s,;:]+$/, '').trim();
    } };
    take(/\bfrom\s+([^,;]*?\d[^,;]*?)\s+to\s+([^,;]*?\d[^,;]*?)(?=\s+by\b|\s+in the first\b|[,;]|$)/i, (m) => { baseline = m[1].trim(); target = m[2].trim(); });
    if (!baseline)
        take(/[,(]?\s*\bbaseline\s*(?:of|is|:|=)?\s*([^,;()]*\d[^,;()]*)\)?/i, (m) => { baseline = m[1].trim(); });
    if (!target)
        take(/[,(]?\s*\b(?:target|goal)\s*(?:of|is|:|=)?\s*([^,;()]*\d[^,;()]*)\)?/i, (m) => { target = m[1].trim(); });
    take(/[,(]?\s*\bby\s+((?:the\s+)?(?:end of\s+)?(?:Q[1-4](?:\s+\d{4})?|(?:january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+\d{4})?|\d{4}-\d{2}-\d{2}|(?:month|week|day)\s+\d+|the end of the pilot|go[- ]live))\b\)?/i, (m) => { timeline = `By ${m[1].trim()}`; });
    if (!timeline)
        take(/[,(]?\s*\b(?:in|within|over) the first\s+(\d+\s+(?:days|weeks|months))\b\)?/i, (m) => { timeline = `The first ${m[1].trim()}`; });
    const cell = (x) => (0, escape_inputs_ts_1.escapePiece)(x).replace(/\|/g, '/');
    return [cap(t || metric).replace(/\|/g, '/'), baseline ? cell(baseline) : `Not given: measure first, with ${customer}`, target ? cell(target) : `Not given: agree with ${customer}`, timeline ? cell(timeline) : `Not given: agree with ${customer}`];
}
const sharesWord = (a, b) => { const w = (x) => new Set((x.toLowerCase().match(/[a-z]{4,}/g) || []).map((y) => y.slice(0, 5))); const A = w(a); return [...w(b)].some((x) => A.has(x)); };
// Probability and impact are filled in only from the challenge's own words: a rating it states, or that it describes something
// already happening (which is a status, not a rating). Otherwise both stay "Not assessed".
function statedRatings(text) {
    const p = text.match(/\b(high|medium|low)\s+(?:likelihood|probability|chance)\b|\b(?:likelihood|probability|chance)\s*(?:is|:)?\s*(high|medium|low)\b/i);
    const i = text.match(/\b(high|medium|low|critical|severe|major|minor)\s+impact\b|\bimpact\s*(?:is|:)?\s*(high|medium|low|critical|severe|major|minor)\b/i);
    const now = /\b(?:has|have)\s+(?:fallen|dropped|risen|grown|failed|slipped|declined|increased)\b|\b(?:is|are)\s+not\b|\bno agreed\b|\balready\b|\bcurrently\b|\btoday\b|\brises\b|\bgrows\b|\bmiss(?:es|ed)\b/i.test(text);
    const word = (m) => (m ? `${cap((m[1] || m[2]).toLowerCase())} (as supplied)` : '');
    return { probability: word(p) || (now ? 'Happening now, as stated; not rated' : 'Not assessed'), impact: word(i) || 'Not assessed' };
}
// The mitigation, the control owner role and the acceptance evidence for each risk type (src/concern-types.ts). Each is a
// proposal to agree with the customer; none says a control exists or has passed.
function riskControl(type, c, approach) {
    const transition = () => {
        if (!approach)
            return 'Move the work in stages with a parallel run, exit criteria for each stage and a rule for rolling back';
        const add = [!/exit criteria/i.test(approach) ? 'exit criteria for each stage' : '', !/roll ?back|pull (?:the )?work back|fall ?back/i.test(approach) ? 'a rule for rolling back' : ''].filter(Boolean);
        return `The approach you supplied: ${approach.trim().replace(/[.]+$/, '')}${add.length ? `. Add ${(0, dealtext_ts_1.joinList)(add)}` : ''}`;
    };
    const R = {
        'data-residency': { mitigation: `Map where the data is handled, stored and accessed, and by which subprocessors, from your own documentation, and agree the permitted locations with ${c} before any live data moves`, owner: `${c}'s data protection or legal reviewer, with your security lead`, evidence: `A data location map that ${c}'s reviewer has signed off` },
        privacy: { mitigation: 'Agree which personal data is processed, why, how long it is kept and how it is redacted or removed', owner: `${c}'s data protection or privacy reviewer, with your security lead`, evidence: `The reviewer's written decision on the personal data use` },
        security: { mitigation: `Answer ${c}'s security questions with the evidence you already hold, and agree in writing how each gap is closed`, owner: `${c}'s security reviewer, with your security lead`, evidence: 'The completed security review, with each open item closed or accepted' },
        compliance: { mitigation: `Check it against the rule or control list it names, with ${c}'s compliance reviewer present`, owner: `${c}'s compliance or risk reviewer, with your delivery lead`, evidence: 'Evidence for each control, kept and accepted by the reviewer' },
        legal: { mitigation: `Send the clause or document it concerns to ${c}'s legal team and agree the position in writing`, owner: `${c}'s legal team, with your account executive`, evidence: 'The agreed wording in the contract' },
        budget: { mitigation: 'Confirm which budget pays, who approves it and when it is released', owner: `${c}'s budget owner`, evidence: 'Written budget approval' },
        'bill-forecast': { mitigation: `Model the bill on ${c}'s own volumes, including the peaks, under the pricing in this proposal, and agree when it is reviewed`, owner: `${c}'s finance contact, with your account executive`, evidence: `A bill forecast built on ${c}'s volumes that finance accepts` },
        price: { mitigation: `Compare the cost with ${c}'s current cost for the same scope, line by line`, owner: `${c}'s finance contact, with your account executive`, evidence: 'A like for like cost comparison that finance accepts' },
        procurement: { mitigation: 'Confirm the purchasing steps, the documents and the lead time with procurement', owner: `${c}'s procurement contact`, evidence: 'Vendor approval completed' },
        'service-level': { mitigation: 'Agree the service level, how it is measured and reported, and what happens when it is missed, before the work moves', owner: `Your delivery lead, with ${c}'s service owner`, evidence: 'The service level and its reporting written into the contract and shown in the first report' },
        quality: { mitigation: 'Agree the quality measure and a calibration on a sample before the work moves, with a quality gate at each stage and the right to pause', owner: `${c}'s quality lead, with your delivery lead`, evidence: `Calibration results on the sample and each stage's quality gate, signed off by ${c}'s quality lead` },
        integration: { mitigation: 'Test the connection with the system owner on a real record before go live, and agree the work each side does', owner: `${c}'s system owner, with your solutions engineer`, evidence: 'A real record passed end to end, checked by the system owner' },
        capacity: { mitigation: 'Agree the volume forecast, including the peaks, and a staffing plan with a trigger to add people before each peak', owner: `Your delivery lead, with ${c}'s operations or planning owner`, evidence: 'The staffing plan against the forecast, and the staffing reached at the first peak' },
        switching: { mitigation: transition(), owner: `Your transition lead, with ${c}'s operations owner`, evidence: `Exit criteria met at each stage, signed off by ${c} before the next stage starts` },
        adoption: { mitigation: 'Name a lead in each team who owns adoption, train people before go live and check use every week', owner: `${c}'s team leads, with your customer success lead`, evidence: 'Weekly use against the level agreed' },
        approval: { mitigation: 'Name the person who decides on it and agree when they see the evidence', owner: `${c}'s executive sponsor`, evidence: "The sponsor's recorded decision" },
        timing: { mitigation: 'Agree what fixes the date and what happens if it slips, and plan back from it', owner: `${c}'s project owner, with your delivery lead`, evidence: 'A dated plan both sides have agreed' },
    };
    return type ? R[type] : { mitigation: `No type in the fixed list matches this challenge, so no mitigation is suggested: agree one with ${c}`, owner: `Owner to confirm: ask ${c} who owns this`, evidence: `Agree the test and the evidence with ${c}` };
}
function executeProposalSectionWriter(args) {
    const sectionType = args.section_type || 'executive_summary';
    const customerName = args.customer_name || 'the customer';
    const customerIndustry = args.customer_industry || '';
    const primaryAudience = args.primary_audience || '';
    const customerChallenges = args.customer_challenges || '';
    const yourSolution = args.your_solution || 'our solution';
    const keyDifferentiators = args.key_differentiators || '';
    const pricing = args.pricing || '';
    const implementationApproach = args.implementation_approach || '';
    const successMetrics = args.success_metrics || '';
    const tone = args.tone || 'consultative';
    // Run 19 D80 (problems 2, 3 and 8): lists are split by line or semicolon only, so a phrase is never cut at a comma into a
    // fragment; the implementation approach is used; sector notes say what evidence lands in this buyer's sector.
    const propCtx = readContext(undefined, { seller: [yourSolution], context: [keyDifferentiators, customerChallenges, successMetrics], buyer: [customerIndustry] });
    const brief = (0, dealtext_ts_1.solutionBrief)(args.your_solution ? yourSolution : '');
    const P = brief.short || 'our solution';
    const v = propCtx.v;
    const modelKey = propCtx.model === 'investment' ? 'investment' : v ? v.id : '';
    const challenges = splitItems(customerChallenges);
    const differenceItems = splitItems(keyDifferentiators);
    const evidenceStatus = differenceItems.filter(dealtext_ts_1.isEvidenceStatus);
    const diffs = differenceItems.filter(item => !(0, dealtext_ts_1.isEvidenceStatus)(item));
    const outcomes = splitItems(successMetrics);
    const claims = claimsIn(keyDifferentiators, yourSolution.length < 200 ? yourSolution : '');
    const rollout = implementationApproach
        ? `${lineStartDigits(cap(implementationApproach.trim().replace(/[.]$/, '')))}.`
        : (MAP_EVAL[stockKey(v, modelKey)] || []).length ? `No rollout plan was given (implementation approach). For a product of this kind${v ? ` (${v.name})` : ''} a rollout usually starts like this, so use it as the first draft and put in your own phases and dates: (1) ${lowerFirstIfCommon((MAP_EVAL[stockKey(v, modelKey)] || [])[0].m)}; (2) ${lowerFirstIfCommon((MAP_EVAL[stockKey(v, modelKey)] || [])[(MAP_EVAL[stockKey(v, modelKey)] || []).length > 2 ? 2 : 1].m)}.` : `No rollout plan was given (implementation approach). Describe the phases, who is involved on both sides and when value starts.`;
    const audienceLine = primaryAudience && AUDIENCE_NOTE[primaryAudience] ? `*Audience: written for ${AUDIENCE_NOTE[primaryAudience]}.*\n\n` : '';
    const claimsBlock = claims.length ? `\n### Claims to source before you send\n\nThese statements are yours. A buyer will ask for the source of each, so add it or soften the wording:\n${claims.map((c) => `- ${q(c)}`).join('\n')}\n` : '';
    const sectorProof = v ? `In ${v.name}, the evidence that lands is this: ${proofOf(v)}.` : '';
    // Tone adjustments
    const toneStyles = {
        formal: { opening: 'We are pleased to present this proposal. It outlines', language: 'professional and structured', lead: 'We are pleased to present this proposal.' },
        consultative: { opening: 'This proposal outlines', language: 'partnership-oriented', lead: '' },
        bold: { opening: 'The opportunity before you is set out below. This proposal outlines', language: 'confident and direct', lead: 'The opportunity before you is set out below.' },
        conservative: { opening: 'We respectfully submit this proposal. It outlines', language: 'measured and thorough', lead: 'We respectfully submit this proposal.' },
    };
    const toneStyle = toneStyles[tone] || toneStyles['consultative'];
    // Run 21c: the opening and the next steps of the executive summary are written from the inputs (challenge, first reason, first result, price, rollout).
    const tidy = (x) => (0, escape_inputs_ts_1.escapePiece)(x.trim().replace(/[.]+$/, ''));
    // A research note typed inside a challenge, "(implied by the page's promise of ...)", is not client text: it comes out of the sentence and is listed for the seller.
    const ANNOT = /\s*\(((?:implied|inferred|assumed|derived|based on|from the|per the|as stated|according to|page|source|note|research)[^)]*)\)/gi;
    const annotations = [];
    const stripAnnot = (x) => x.replace(ANNOT, (_m, a) => { annotations.push(`"${tidy(x.replace(ANNOT, '').trim())}" was marked "(${a.trim()})"`); return ''; }).trim();
    // One typed sentence that is really a list ("a, b, c, and d") becomes its points; any other single item stays whole.
    const asPoints = (items) => {
        if (items.length !== 1)
            return items;
        const top = (0, dealtext_ts_1.splitTopLevel)(items[0]);
        if (top.length >= 3 && /^(?:and|or)\s/i.test(top[top.length - 1]) && top.every((x) => x.replace(/^(?:and|or|so)\s+/i, '').split(/\s+/).length >= 4))
            return top.map((x) => x.replace(/^(?:and|or|so)\s+/i, '').trim());
        return items;
    };
    const xChallenges = asPoints(challenges.map(stripAnnot).filter(Boolean));
    const xDiffs = asPoints(diffs);
    const leadCut = (x) => { if (x.length <= 140)
        return x; const m = x.slice(25).search(/[:,] /); return m >= 0 ? x.slice(0, 25 + m) : x; };
    const industryNote = customerIndustry && dsOverlap(customerName, customerIndustry) === 0 ? `, which works in ${customerIndustry},` : '';
    const kindLine = v ? `For a product like ${P} (${v.name}), buyers usually judge a change like this by ${(0, dealtext_ts_1.joinList)(v.metrics.slice(0, 3))}.` : '';
    // The solution is described, not pasted: what it is, then what it includes.
    const solMatch = brief.full.match(/^[^,:]+,\s+([^:]+?)(?::\s+(.+))?$/);
    const solutionText = !args.your_solution ? P
        : solMatch ? `${P} ${/^(?:a|an|the)\s/i.test(solMatch[1]) ? 'is' : 'is described as'} ${tidy(solMatch[1])}.${solMatch[2] ? ` It includes ${tidy(solMatch[2])}.` : ''}`
            : yourSolution.trim();
    const xClaims = claimsIn(xDiffs.join('\n'), yourSolution.length < 200 ? yourSolution : '');
    const execLead = [
        toneStyle.lead,
        xChallenges.length ? `${customerName}${industryNote} told us about ${xChallenges.length === 1 ? `one problem: ${tidy(leadCut(xChallenges[0]))}` : `${xChallenges.length} problems, starting with this: ${tidy(leadCut(xChallenges[0]))}`}.` : `No challenges were given to this tool: add customer challenges to open on ${customerName}'s own problem.`,
        xDiffs.length ? `${P} is our answer, and the first reason is this: ${tidy(xDiffs[0])}.` : `${P} is our answer.`,
        outcomes.length ? `The result we propose to be held to: ${cleanClaim(outcomes[0])}.` : '',
        pricing ? `The investment is ${tidy(pricing)}.` : '',
    ].filter(Boolean).join(' ');
    const stockFirst = (MAP_EVAL[stockKey(v, modelKey)] || [])[0];
    const stepList = [
        xChallenges.length ? `Confirm the scope with ${customerName}: ${xChallenges.join(' ').length > 160 ? `the ${xChallenges.length === 1 ? 'problem' : `${xChallenges.length} problems`} listed under The Opportunity` : (0, dealtext_ts_1.joinList)(xChallenges.slice(0, 3).map(tidy))}.` : `Confirm the scope with ${customerName} (add customer challenges to name it here).`,
        implementationApproach ? `Agree the rollout: ${tidy(implementationApproach)}.` : stockFirst ? `Agree the rollout, starting from this: ${lowerFirstIfCommon(tidy(stockFirst.m))}.` : '',
        outcomes.length ? `Agree the measure and its baseline: ${cleanClaim(outcomes[0])}.` : '',
        pricing ? `Confirm the investment: ${tidy(pricing)}.` : '',
    ].filter(Boolean);
    const nextSteps = stepList.map((t, i) => `${i + 1}. ${t}`).join('\n');
    const xFigures = xDiffs.filter((d) => /\d[\d,.]*\s?(?:\+|%|x\b)/.test(d) && !xClaims.includes(d));
    const beforeLines = [
        xDiffs.length ? `- Add one piece of evidence for ${xDiffs.length === 1 ? 'the point' : `each of the ${xDiffs.length} points`} under Our Recommendation.${v ? ` For a product of this kind the evidence that lands is: ${proofOf(v)}.` : ''}` : '',
        xClaims.length ? `- Claims to source before you send: a buyer will ask for the source of each, so add it or soften the wording: ${xClaims.map((c) => q(c)).join('; ')}.` : '',
        xFigures.length ? `- Figures to source: ${xFigures.map((c) => q(c)).join('; ')}.` : '',
        annotations.length ? `- Research notes taken out of the client text (confirm each with the customer or drop it): ${annotations.join('; ')}.` : '',
        customerIndustry ? `- customer industry (${customerIndustry.replace(/\b(logistics_tech|vertical_saas|ai_native|enterprise_saas|smb_saas)\b/gi, (m) => m.replace(/_/g, ' '))}) is named in the opening only. Add one sentence on how ${P} is used in ${customerIndustry.replace(/\b(logistics_tech|vertical_saas|ai_native|enterprise_saas|smb_saas)\b/gi, (m) => m.replace(/_/g, ' '))}: the sector notes below describe the seller's side.` : '',
    ].filter(Boolean);
    const beforeSend = beforeLines.length ? `### Before you send (for you, not for the client)\n\n${beforeLines.join('\n')}` : '';
    const bullets = (items, fallback) => (items.length ? items.map((c) => `- ${c.trim()}`).join('\n') : fallback);
    // Fix 6 Nov 2026: the pricing justification is written for its reader. A senior executive reads the outcome and the payback first,
    // procurement reads the terms, the total cost and a like for like comparison, and a technical reviewer reads the implementation
    // effort and the integration. The other audiences, and no audience, keep the section as it was. No amount, payback period or term is
    // written for the user: each is the user's or the customer's own figure.
    const C = customerName;
    const noPrice = 'No pricing was given. Add pricing (the components and the amounts) and this section shows it.';
    const protection = `### Investment Protection\n\n*Include only the protections you actually offer, in your contract's words:*\n- Satisfaction commitment, if you offer one\n- Payment terms and options\n- Price for the term, and for how long`;
    const pricingFooter = `---\n\n*Investment assumes standard scope. Add any custom pricing for specific requirements, only if you offer it.*`;
    const PRICING_BY_AUDIENCE = {
        c_suite: () => `# Investment & Value

## Pricing for ${C}

${audienceLine}### The Outcome This Investment Buys

${outcomes.length ? `The result ${C} would hold ${P} to: ${cleanClaim(outcomes[0])}.${outcomes.length > 1 ? ` Also measured: ${outcomes.slice(1).map((o) => cleanClaim(o)).join('; ')}.` : ''}` : `No success metrics were given. Add the one result ${C}'s leadership will judge this by, and this section leads with it.`}${xChallenges.length ? `\n\nThe problem it pays for, in ${C}'s words: ${tidy(xChallenges[0])}.` : ''}

### Payback

Payback is how long ${C} takes to earn back the investment from the value it gains. Neither the value nor the payback period is made up here: run the ROI Business Case Builder tool with ${C}'s own cost or value figures, and put the payback period here.

| Value category | What leadership will ask of ${C}'s figures |
|----------------|---------------------------------------------|
| Cost reduction | Spend that stops${v ? ` (${v.metrics[0]})` : ''}, and from when |
| Revenue | Revenue gained or kept, and from when |
| Risk | The cost of one incident, and how often one happens |
| Efficiency | Hours saved each week on the work ${P} changes |

### Investment Summary

${pricing || noPrice}

${protection}
${pricingFooter}`,
        procurement: () => `# Investment & Value

## Pricing for ${C}

${audienceLine}### Commercial Terms

${pricing ? `The price, as supplied: ${pricing}` : 'No pricing was given. Add the price and the unit it is charged per, and this section shows it.'}

State each term below in your contract's words; none is filled in for you.

| Term | What to state |
|------|---------------|
| Price and unit | ${pricing ? 'As supplied above; add the unit of charge if it is not stated' : 'Not given'} |
| Payment terms | When invoices are raised and when they are due |
| Price for the term | How long the price holds, and how it changes at renewal |
| Exit and notice | The notice period, and what happens to ${C}'s data at exit |

### Total Cost

The total cost over the term is more than the price. Fill in each line with ${C}'s procurement team; no amount is written for you.

| Cost line | What to fill in |
|-----------|-----------------|
| Fees under the price above | The amount on ${C}'s own volumes for the term |
| Implementation and set up | ${implementationApproach ? `What the supplied approach costs, if you charge for it: ${tidy(implementationApproach).replace(/\|/g, '/')}` : 'Not given: add it if you charge for it'} |
| ${(0, dealtext_ts_1.upperFirst)(`${C}'s own staff time`)} | An estimate agreed with ${C} |
| Renewal | The price at renewal, from the terms above |

### Comparison on the Same Scope

Compare ${P} with ${C}'s current way or the other offers on the same scope: the same volumes, the same service level and the same term. Convert each offer to the same unit before comparing, so that a price per hour or per seat is not set against a price per result.

### Value Justification

The value is ${C}'s own figure. Use the ROI Business Case Builder tool with their cost or value figures; none is made up here.

${protection}
${pricingFooter}`,
        technical: () => `# Investment & Value

## Pricing for ${C}

${audienceLine}### Implementation Effort

${implementationApproach ? `The approach you supplied: ${tidy(implementationApproach)}.` : 'No implementation approach was given. Add the steps, who does each and how long each takes, and this section shows them.'}

Agree with ${C}'s technical reviewers what their team gives and for how long: access to the systems, a test environment and the people's time. List only what the approach needs.

### Integration and Data

| Item | What to confirm with ${C}'s technical reviewers |
|------|---------------------------------------------------|
| Systems to connect | Each system ${P} connects to, with an owner on ${C}'s side |
| Data handled | What data passes, where it is stored and who can access it |
| Security review | The documents their review asks for, only those you hold |
| Effort on their side | The days of their team's time, agreed before the price is final |

### What the Price Covers

${pricing ? `The price, as supplied: ${pricing}` : noPrice}

Say which implementation steps the price includes and which are charged separately, only as your contract says.

### Value Justification

The value is ${C}'s own figure. Use the ROI Business Case Builder tool with their cost or value figures; none is made up here.

${protection}
${pricingFooter}`,
    };
    // Section generators
    const sections = {
        executive_summary: () => `# Executive Summary

## Proposal for ${customerName}

${audienceLine}${execLead}

### The Solution

${solutionText}

### The Opportunity

${customerChallenges ? `Key challenges for ${customerName}:\n\n${bullets(xChallenges, '')}${kindLine ? `\n\n${kindLine}` : ''}` : `No challenges were given. Add customer challenges, in ${customerName}'s own words, to complete this section.`}

### Our Recommendation

What ${P} offers ${customerName}:

${bullets(xDiffs, `- No differentiators were given. Add key differentiators: the two or three reasons ${customerName} should choose ${P}, each with its evidence.`)}

### Expected Outcomes

${outcomes.length ? outcomes.map((o) => `- ${cleanClaim(o)}`).join('\n') : `No success metrics were given. Add success metrics.${v ? ` For a product of this kind (${v.name}) the usual ones are ${(0, dealtext_ts_1.joinList)(v.metrics.slice(0, 4))}; agree the measure and the baseline with ${customerName}.` : ''}`}

### How We Will Get There

${rollout}

### Investment Overview

${pricing ? `Investment: ${pricing}` : 'No pricing was given. Add pricing here, or point to your pricing section.'}

### Why ${P}

${xDiffs.length ? `${P} has supplied differences to verify with ${customerName} on the ${xDiffs.length === 1 ? 'point' : `${xDiffs.length} points`} above. We propose to prove ${xDiffs.length === 1 ? 'it' : 'them'} the way a buyer of this kind of product checks: ${v ? `${proofOf(v)}.` : `on ${customerName}'s own case before any commitment.`}` : `No differentiators were given, so the reasons to choose ${P} are not stated here: add key differentiators.`}

### Next Steps

${nextSteps}

---

*We look forward to partnering with ${customerName} to achieve these outcomes.*

${beforeSend}`,
        problem_statement: () => `# Understanding Your Challenges

## Current State at ${customerName}

This section sets out the problems that ${P} is proposed to solve.

${challenges.length ? `Key challenges for ${customerName}:\n\n${challenges.map((c, i) => `### Challenge ${i + 1}: ${c.trim()}\n\n**Impact:** Ask ${customerName} how this affects their team and their results, and write it here in their words.${v ? ` In ${v.name} this usually shows up in ${(0, dealtext_ts_1.joinList)(v.metrics.slice(i % 3, (i % 3) + 2).length ? v.metrics.slice(i % 3, (i % 3) + 2) : v.metrics.slice(0, 2))}.` : ''}\n\n**Root Cause:** What ${customerName} told you: process gaps, technology limits or resource constraints.\n\n**Cost of Inaction:** What ${customerName} said happens if nothing changes.\n`).join('\n')}` : `No challenges were given. Add customer challenges, in ${customerName}'s own words, and this section writes one block for each.`}

## The Cost of the Current State

Put a number from ${customerName} against each row. Do not enter a figure they did not give you.

| Impact area | What to find out |
|-------------|------------------|
| Time | The hours spent each week on the manual work or the workarounds |
| Money | What the problem costs in a year (the ROI Business Case Builder tool needs this) |
| Risk | What one incident or failure costs, and how often it happens |
| Growth | What the problem stops ${customerName} from doing |

## What Success Looks Like

${outcomes.length ? `What ${customerName} wants, as you gave it:\n${outcomes.map((o) => `- ${cleanClaim(o)}`).join('\n')}` : `No success picture was given. Ask ${customerName} what would make this a success a year from now, and write it here in their words.`}

---

*This understanding informs our recommended approach in the following sections.*`,
        solution_overview: () => `# Solution Overview

## How ${P} Addresses Your Needs

${brief.kind ? `${P} ${(0, dealtext_ts_1.describeWith)(brief)}.` : `${P} is the solution this proposal recommends.`}

### Core Capabilities

${diffs.length ? diffs.map((d, i) => `**${i + 1}. ${d.trim()}**\nSay which of ${customerName}'s challenges this answers, and show it on ${customerName}'s own case.\n`).join('\n') : brief.parts.length ? `${P} includes:\n\n${brief.parts.map((p, i) => `**${i + 1}. ${cap(p)}**\n`).join('\n')}` : `No differentiators or parts were given. Add key differentiators or describe the parts in your solution, after a colon.`}

### Feature-to-Value Mapping

| Your Challenge | Our Capability | Business Value |
|----------------|----------------|----------------|
${(challenges.length ? challenges : ['(add customer challenges)']).slice(0, 4).map((c, i) => `| ${c.trim()} | ${brief.parts[i] ? cap((0, dealtext_ts_1.partLabel)(brief.parts[i])) : 'Choose the part of ' + P + ' that answers it'} | ${v ? `A change in ${v.metrics[i % v.metrics.length]} that you can show` : 'A result you can show'} |`).join('\n')}

### Security & Compliance

State only what is true for ${P}. ${v ? `Buyers in ${v.name} usually ask: ${v.objections.filter((o) => /secur|complian|regul/i.test(o.objection)).map((o) => o.objection.toLowerCase()).join('; ') || 'how data is handled and who can access it'}. ` : ''}List the certificates you hold, where data is stored, how it is protected and how access is controlled, each only if it is true.

---

*Detailed technical specifications available upon request.*`,
        implementation_plan: () => `# Implementation Plan

## Approach for ${customerName}

This plan covers the rollout of ${P}.

${implementationApproach ? implementationApproach : rollout}

### Timeline Overview

${EXAMPLES}
| Phase | Duration | Activities | Outcomes |
|-------|----------|------------|----------|
| **Phase 1: Discovery** | 2 weeks | Requirements, design | Solution design |
| **Phase 2: Configure** | 4 weeks | Setup, integration | Working system |
| **Phase 3: Pilot** | 4 weeks | Test, iterate | Validated solution |
| **Phase 4: Deploy** | 2 weeks | Rollout, training | Full deployment |
| **Phase 5: Optimize** | Ongoing | Monitor, improve | Continuous value |

### Phase Details

The week ranges below follow the example timeline above: replace them with your own.

#### Phase 1: Discovery & Design (Weeks 1-2)
**Activities:**
- Stakeholder interviews and requirements gathering
- Technical architecture review
- Integration mapping
- Success criteria definition

**Deliverables:**
- Solution design document
- Integration specifications
- Project plan

#### Phase 2: Configuration & Build (Weeks 3-6)
**Activities:**
- System configuration
- Integration development
- Custom workflows
- Testing environment setup

**Deliverables:**
- Configured system
- Integration connections
- Test scripts

#### Phase 3: Pilot & Validate (Weeks 7-10)
**Activities:**
- Pilot deployment to select users
- User acceptance testing
- Performance validation
- Iteration based on feedback

**Deliverables:**
- Pilot results report
- Optimized configuration
- Training materials

#### Phase 4: Full Deployment (Weeks 11-12)
**Activities:**
- Production deployment
- User training
- Go-live support
- Documentation handoff

**Deliverables:**
- Live production system
- Trained users
- Support handoff

### Success Criteria

${outcomes.length ? outcomes.map((o) => `- ${cleanClaim(o)}`).join('\n') : `No success metrics were given. Agree with ${customerName} the measure and the pass mark for each phase.`}

### Risk Mitigation

*Typical risks (not from your input): replace the ratings with your own.*

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Timeline delay | Medium | Buffer time, parallel workstreams |
| Integration complexity | Medium | Early technical validation |
| User adoption | Medium | Change management, training |
| Resource availability | Low | Clear resource planning |

---

*Timeline is indicative and will be finalized during contracting.*`,
        pricing_justification: () => (PRICING_BY_AUDIENCE[primaryAudience] ? PRICING_BY_AUDIENCE[primaryAudience]() : `# Investment & Value

## Pricing for ${customerName}

${pricing ? `### Investment Summary\n\n${pricing}` : `### Investment Summary\n\nNo pricing was given. Add pricing (the components and the amounts) and this section shows it.`}

### Value Justification

The value is ${customerName}'s own figure. Use the ROI Business Case Builder tool with their cost or value figures to produce the return, payback and three-year value; none is made up here.

| Value category | What to measure with ${customerName} |
|----------------|--------------------------------------|
| Efficiency | Hours saved each week on the work ${P} changes |
| Cost reduction | Spend that stops${v ? ` (${v.metrics[0]})` : ''} |
| Revenue | Revenue gained or kept |
| Risk | The cost of one incident, and how often one happens |

### Investment Protection

*Include only the protections you actually offer, in your contract's words:*
- Satisfaction commitment, if you offer one
- Payment terms and options
- Price for the term, and for how long

---

*Investment assumes standard scope. Add any custom pricing for specific requirements, only if you offer it.*`),
        // Fix 6 Nov 2026: each supplied challenge is read against the fixed list of risk types (src/concern-types.ts), and the type sets
        // the mitigation to agree, the control owner role and the acceptance evidence. Ratings come only from the challenge's own words.
        // With no challenges the section is as it was.
        risk_mitigation: () => (challenges.length ? `# Risk Assessment & Mitigation

## Supplied risks and controls for ${customerName}

The risk statements below concern ${P} for ${customerName} and come from the supplied customer challenges. Each is read against a fixed list of risk types, and the type sets the mitigation to agree, the control owner role and the acceptance evidence. Probability and impact are filled in only where a challenge states them; otherwise they have not been assessed. A mitigation here is a proposal to agree with ${customerName}, not evidence that a control has passed.

| Supplied risk or requirement | Risk type | Probability | Impact | Mitigation to agree | Control owner (role) | Acceptance evidence |
| --- | --- | --- | --- | --- | --- | --- |
${challenges.map((ch) => { const type = (0, concern_types_ts_1.concernOf)(ch); const r = statedRatings(ch); const k = riskControl(type ? type.id : null, customerName, implementationApproach); return [ch.trim(), type ? cap(type.label) : 'No type matched', r.probability, r.impact, (0, dealtext_ts_1.upperFirst)(k.mitigation), (0, dealtext_ts_1.upperFirst)(k.owner), (0, dealtext_ts_1.upperFirst)(k.evidence)].map((x) => x.replace(/\|/g, '/')).join(' | '); }).map((row) => `| ${row} |`).join('\n')}

## Next decision

Confirm the owner of each control and the evidence the buyer will accept. For access and retained evidence requirements, review the permissions and retained audit record from the supplied pilot before granting live access. Assess probability and impact with the customer before adding a risk rating.

${implementationApproach ? `The approach you supplied: ${implementationApproach}` : 'No implementation control was supplied.'}

No probability, impact rating, service level or acceptance result is invented.` : `# Risk Assessment & Mitigation

## Supplied risks and controls for ${customerName}

The risk statements below concern ${P} for ${customerName} and come from the supplied customer challenges. Probability and impact have not been assessed. The supplied implementation approach is a proposed control, not evidence that the control has passed.

| Supplied risk or requirement | Probability | Impact | Supplied control to validate | Control owner | Acceptance evidence |
| --- | --- | --- | --- | --- | --- |
${(challenges.length ? challenges : ['Unknown; identify the customer risk or requirement']).map(c => `| ${c.trim().replace(/\|/g, '/')} | Not assessed | Not assessed | ${implementationApproach ? implementationApproach.replace(/\|/g, '/') : 'Unknown; agree a control'} | Unknown; name the accountable control owner | Unknown; agree the test, retained evidence and buyer signoff |`).join('\n')}

## Next decision

Confirm the owner of each control and the evidence the buyer will accept. For access and retained evidence requirements, review the permissions and retained audit record from the supplied pilot before granting live access. Assess probability and impact with the customer before adding a risk rating.

${implementationApproach ? `The approach you supplied: ${implementationApproach}` : 'No implementation control was supplied.'}

No probability, impact rating, service level or acceptance result is invented.`),
        success_metrics: () => `# Success Metrics & Measurement

## How We'll Measure Success

These are the measures by which ${customerName} will judge ${P}.

${outcomes.length ? `### Agreed Success Metrics\n\n${outcomes.map((o) => `- ${cleanClaim(o)}`).join('\n')}` : '### Proposed Success Metrics'}

### Key Performance Indicators

| KPI | Baseline | Target | Timeline |
|-----|----------|--------|----------|
${outcomes.length ? `${outcomes.map((o) => `| ${kpiRow(o, customerName).join(' | ')} |`).join('\n')}

Each row is one of the success metrics you gave. A baseline, target or timeline is filled in only where your metric states it, with the words from and to, baseline, target or by; every other cell is left for you to agree with ${customerName}.${v && v.metrics.some((m) => !outcomes.some((o) => sharesWord(o, m))) ? ` Measures buyers in ${v.name} often track that are not in your list: ${(0, dealtext_ts_1.joinList)(v.metrics.filter((m) => !outcomes.some((o) => sharesWord(o, m))).slice(0, 3))}. Add one as a row only if ${customerName} agrees to it.` : ''}` : (v ? v.metrics.slice(0, 4) : ['The measure the customer names']).map((m) => `| ${cap(m)} | Measure first, with ${customerName} | Agree with ${customerName} | Agree with ${customerName} |`).join('\n')}

### Measurement Framework

#### Phase 1: Baseline (Pre-Implementation)
- Document current state metrics
- Establish measurement methodology
- Set realistic targets

#### Phase 2: Early Indicators
- System usage and adoption
- Initial process improvements
- User satisfaction

#### Phase 3: Business Outcomes
- Efficiency gains
- Cost reductions
- Quality improvements

#### Phase 4: Strategic Impact
- Revenue impact
- Competitive advantage
- Scalability achieved

${EXAMPLES}
### Reporting Cadence

| Report | Frequency | Audience |
|--------|-----------|----------|
| Dashboard | Real-time | All users |
| Weekly Summary | Weekly | Project team |
| Monthly Review | Monthly | Sponsors |
| Executive Report | Quarterly | Leadership |

---

*Metrics will be finalized during implementation planning.*`,
        company_overview: () => `# About Us

## Your Partner for Success

### Who We Are

${brief.kind ? `${P} ${(0, dealtext_ts_1.describeWith)(brief)}.` : `${P} is the solution this proposal recommends.`} Add who it helps and what it does for them in your solution.

### Why Companies Choose Us

${diffs.length ? diffs.map((d) => `- ${d.trim()}`).join('\n') : '- No differentiators were given. Add key differentiators.'}
${claimsBlock}
### By the Numbers

No figures are written here: add your own, each only if you can show it (customers, industries served, years in business, customer satisfaction).

### Industry Recognition

Add the awards and analyst recognition you hold, each with its source.

### Your Team

Your ${customerName} team: account executive, solutions engineer, customer success manager and support. Add names and availability.

---

*We look forward to being your trusted partner.*`,
        case_studies: () => `# Customer Success Stories

## Companies Like ${customerName} Achieving Results

This tool has no customer stories of its own and does not make any up. For each story you may share, give the customer, the challenge, what was done and the result with its source.

${(challenges.length ? challenges : ['the challenge ' + customerName + ' named']).slice(0, 3).map((c, i) => `### Story ${i + 1}: a customer with this challenge

**Challenge:** ${c.trim()}

**Solution:** how ${P} was used

**Result:** the customer's own result, with its source and period

**Quote:** only a quote the customer has approved
`).join('\n')}
### References Available

Add references only if the customers have agreed to talk to ${customerName}.`,
        next_steps: () => `# Recommended Next Steps

## Path Forward for ${customerName}

The steps from this proposal to a live ${P}.

### Immediate Actions

| # | Action | Owner | Timeline |
|---|--------|-------|----------|
| 1 | Review and discuss this proposal | ${customerName} | This week |
| 2 | Address questions and feedback | Both teams | Within 1 week |
| 3 | Finalize scope and terms | Both teams | Within 2 weeks |
| 4 | Execute agreement | Both teams | Within 3 weeks |
| 5 | Kick off implementation | Both teams | Following week |

### Questions to Address

Before moving forward, let's align on:
- [ ] Scope and requirements confirmed
- [ ] Success metrics agreed
- [ ] Timeline acceptable
- [ ] Investment approved
- [ ] Resources identified

### How to Proceed

**Option 1: Ready to Move Forward**
Let's schedule a call to finalize terms and begin implementation planning.

**Option 2: Need More Information**
We're happy to provide additional details, demos, or references if you have them.

**Option 3: Not Right Now**
We understand timing is important. Let's discuss what would make this the right time.

### Contact

Add your account executive and solutions engineer, with their email, and a link for booking a call.

---

*We're excited about the opportunity to partner with ${customerName} and look forward to helping you achieve your goals.*

${SUGGESTIONS_FOOTER}`,
    };
    // Generate the requested section
    const generator = sections[sectionType];
    if (generator) {
        return `${generator()}${evidenceStatus.length ? `\n\n### Evidence still to establish\n\n${evidenceStatus.map(item => `- ${item}`).join('\n')}\n\nThese are limits on the supplied claims, not reasons to choose the offer. Confirm the baseline, result and source with the buyer before making an outcome claim.` : ''}${v ? `\n\n---\n\n${sectorNotes(v, sectionType === 'problem_statement' ? 'committee+metrics' : sectionType === 'pricing_justification' ? 'committee+objections' : 'committee')}` : ''}`;
    }
    return `Section type '${sectionType}' not recognized. Available sections: ${Object.keys(sections).join(', ')}`;
}
// Tool 8: Email Sequence Generator
// Text only: the plural of a persona in a sentence. A persona that already ends in s ("operations directors")
// is kept as it is (no "directorss"); otherwise an s is added, as before.
// Run 11 addendum 1 (R11-A1-1): the persona in running-text case ("head of Marketing" becomes "heads of marketing").
// Run 21c: the kind and the parts of a product description. solutionBrief reads a list after a colon; a description written as "X, a platform for Y,
// covering a, b, c and d" has no colon, so its list after "covering", "including" or "spanning" is read here (only a clean list of short items:
// it stops at the first item that turns into a clause).
// A short noun phrase for what the product is, from its description: the name is dropped, the phrase is cut at "that", "which", "for", "with" or "covering",
// and a long one keeps its last four words ("a single API led intelligent platform of platforms" gives "API led intelligent platform of platforms" cut to its end).
function shortKind(kind, name) {
    let k = kind.trim().replace(/^(?:a|an|the)\s+/i, '');
    if (name && k.toLowerCase().startsWith(name.toLowerCase()))
        k = k.slice(name.length).replace(/^[,:\s]+/, '').replace(/^(?:a|an|the)\s+/i, '');
    k = k.split(/\s+(?:that|which|for|with|covering|including|made)\s+|[,;:]\s*/i)[0].trim();
    const w = k.split(/\s+/);
    return w.length > 5 ? w.slice(-4).join(' ') : k;
}
// The separate pains in a typed pain statement, up to 16 words each (painClauses stops at 9): split at semicolons and commas outside brackets.
function painClausesWide(text) {
    if (!text.trim())
        return [];
    // a list after "across", "between" or "among" ("across marketing, sales and service") stays inside its clause
    const guarded = text.replace(/\b(across|between|among)\s+([^,;]+(?:,\s+[^,;]+)*?),?\s+(and|or)\s+([^,;]+)/gi, (m) => m.replace(/,/g, '\u0001'));
    const raw = guarded.split(/\n|;/).flatMap((x) => (0, dealtext_ts_1.splitTopLevel)(x)).map((x) => x.replace(/\u0001/g, ','));
    const out = raw.map((x) => x.replace(/^(?:and|with|plus|while|but|also)\s+/i, '').replace(/[.]+$/, '').trim())
        .filter((x) => { const n = x.split(/\s+/).length; return n >= 2 && n <= 40 && x.length > 4 && !/^(?:so|most|which|that|this|it|they|these|those)\b/i.test(x) && !/\b(?:that|this|it|them)$/i.test(x); });
    const uniq = [];
    for (const o of out)
        if (!uniq.includes(o))
            uniq.push(o);
    return uniq.slice(0, 6);
}
// A role in the plural ("developers who integrate the API", "technology leaders") is spoken to as "you".
function isPluralRole(role) {
    const head = role.trim().split(/\s+(?:who|that|responsible|in|at|of|for)\s+/i)[0];
    const last = head.split(/\s+/).pop() || '';
    return /s$/i.test(last) && !/(?:ss|us|is|sales|operations|analytics|business|logistics|success|services|news)$/i.test(last);
}
// The parts of a product that share a word with the pain or the value the user gave (generic words such as sales, service, customer do not count),
// the closest first. A part that shares none is not made the topic of an email or a question.
const NEAR_STOP = new Set(['sale', 'serv', 'cust', 'mark', 'team', 'tool', 'data', 'mana', 'syst', 'plat', 'proc', 'work', 'with', 'more', 'from', 'that', 'this', 'have', 'they', 'your', 'their', 'into', 'over', 'only', 'also', 'each', 'such', 'than', 'solu', 'prod', 'busi', 'comp', 'enab', 'help', 'real', 'time', 'fast', 'lowe', 'fewe', 'high', 'effi', 'when', 'what', 'ente', 'need', 'many', 'much', 'across']);
const stemSet = (t) => new Set((t.toLowerCase().match(/[a-z]{4,}/g) || []).map((w) => w.replace(/s$/, '').slice(0, 4)).filter((w) => !NEAR_STOP.has(w)));
function partsNearPain(parts, text) {
    const st = stemSet(text);
    return parts.map((x, i) => ({ x, i, n: [...stemSet(x)].filter((w) => st.has(w)).length })).filter((o) => o.n > 0).sort((a, b) => b.n - a.n || a.i - b.i).map((o) => o.x);
}
function productKindAndParts(b) {
    if (b.parts.length)
        return { kind: b.kind, parts: b.parts.map(dealtext_ts_1.partLabel).filter(Boolean) };
    const m = b.full.match(/,?\s+(?:covering|including|spanning)\s+(.+)$/i);
    const kind = (b.kind || '').replace(/,?\s+(?:covering|including|spanning)\b.*$/i, '').trim();
    if (!m)
        return { kind, parts: [] };
    const items = [];
    for (const raw of (0, dealtext_ts_1.splitTopLevel)(m[1].replace(/[.]+$/, ''))) {
        const t = raw.replace(/^and\s+/i, '').trim();
        if (!t || /\b(?:that|which|who|read|reads)\b/i.test(t) || t.split(/\s+/).length > 6)
            break;
        items.push((0, dealtext_ts_1.partLabel)(t));
    }
    return { kind, parts: items.length >= 3 ? items.slice(0, 12) : [] };
}
// Run 22 (writer rev-w3): email_sequence_generator is rewritten in src/rw-email.ts (shared helpers in src/rw-common.ts). This handler only hands over
// the inputs, the few helpers that live in this file, and the sector block for the notes under the draft.
const rw_email_ts_1 = require("./rw-email.js");
const RW_DEPS = { lower: (s) => lowerFirstIfCommon(s), cap: (s) => cap(s), isCommon: (w) => isCommonWord(w), money: (n) => money(n) };
function executeEmailSequenceGenerator(args) {
    return (0, rw_email_ts_1.buildEmailSequence)(args, RW_DEPS, SUGGESTIONS_FOOTER, (v) => sectorNotes(v, 'metrics'));
}
// Tool 9: Demo Script Builder
// What a demo for each kind of seller shows (formats of evidence, not claims about any product: show only what the product really does).
const DEMO_SHOW = {
    generic: ['The workflow the buyer described, end to end, with their own example', 'The controls, reports and audit trail the buyer\'s reviewers will ask for', 'Where it sits among the systems the buyer already runs'],
    'logistics-tech': ['A live re-plan when an order changes after the vehicles have left', 'The dispatcher view and the driver view of the same day', 'A before-and-after of cost per delivery or first-attempt delivery for one hub, if you have one you may show'],
    'vertical-saas': ['An order captured in the outlet on a low-end phone, including with no signal', 'Secondary sales by outlet and by SKU as the sales head sees them', 'A beat plan and a trade scheme reaching the rep'],
    fintech: ['One expense from capture to approval to posting in the ledger', 'The controls and the audit trail an internal auditor would ask for', 'What the finance team stops doing by hand at month end'],
    'ai-native': ['Results on an evaluation set built from the buyer\'s own history', 'Where a person approves an action before it happens', 'How a wrong answer is caught, logged and corrected'],
    ites: ['A sample monthly service report with SLA attainment', 'The transition plan for a similar client, anonymised', 'The governance calendar: reviews, escalation and who attends'],
    telecom: ['The monitoring view of a set of sites', 'A sample outage and repair report', 'The wave plan for a rollout by region, with the fallback for each wave'],
    cybersecurity: ['Exposures found and ranked in a sample environment', 'How a finding reaches the person who can fix it', 'What a proof of value would cover in the buyer\'s own environment'],
    software: ['A real project imported through the path from the tools the team uses today', 'The same workflow run by a developer and read by a team lead', 'What the security reviewer can see about code and data access'],
    saas: ['The workflow the buyer described, end to end, with their own example', 'The time from sign-up to first value', 'Where it sits among the tools they already use'],
    investment: ['How a signal or a position is explained in plain words', 'A sample monthly report, including a month that went badly', 'Where the strategy sits in the buyer\'s investment process'],
};
// Run 21c (draft rewrite): the demo script is a script, not an outline. Spoken lines ("Say:", "Ask:") and on-screen steps ("On screen:") are written
// from the user's own inputs: the pains become the opening and the playback, every feature or flow to show becomes a step, the objections are answered
// where they would come up, the outcome builds the close. A credential, a figure or a claim is said, not shown, and keeps its source label.
// Nothing here states a fact about the user's product: where a fact is needed, a "Confirm before you say it" line says which one.
const DS_STOP = new Set(['that', 'this', 'with', 'from', 'your', 'have', 'does', 'will', 'what', 'about', 'into', 'their', 'them', 'they', 'when', 'where', 'which', 'more', 'most', 'some', 'such', 'each', 'only', 'over', 'under', 'very', 'need', 'needs', 'make', 'makes', 'already', 'long', 'take', 'much', 'platform', 'software', 'solution', 'product', 'also', 'than', 'then', 'there', 'would', 'could', 'should', 'every', 'work', 'works']);
const dsStems = (t) => new Set((t.toLowerCase().match(/[a-z]{4,}/g) || []).filter((w) => !DS_STOP.has(w)).map((w) => w.replace(/(?:ing|ed|es|s)$/, '').slice(0, 5)));
function dsOverlap(a, b, skip) {
    const x = dsStems(a), y = dsStems(b);
    let n = 0;
    for (const w of x)
        if (y.has(w) && !(skip && skip.has(w)))
            n++;
    return n;
}
// Run 22: demo_script_builder is built in src/rw-demo.ts (the product's own parts matched to the pains and the people; statistics are proof lines, never steps).
function executeDemoScriptBuilder(args) {
    return (0, rw_demo_ts_1.buildDemoScript)(args, {
        readContext, cap, lowerFirstIfCommon, sectorNotes: (v, what) => sectorNotes(v, what), splitItems,
        stock: (v, modelKey) => ({ show: DEMO_SHOW[stockKey(v, modelKey)] || [], next: (MAP_EVAL[stockKey(v, modelKey)] || [{ m: 'Pilot discussion' }])[0].m }),
        footer: SUGGESTIONS_FOOTER,
    });
}
// ============================================================================
// MCP SERVER SETUP
// ============================================================================
// List tools handler
// =============================================================================
// SERVER (shared by the stdio entry below and netlify/functions/mcp.mjs)
// Added for the hosted connector: tool titles and annotations, and a clear
// message when a required input is missing. Tool code above is unchanged.
// =============================================================================
exports.SERVER_NAME = 'revenue-enablement-mcp';
exports.SERVER_VERSION = '1.2.33';
// Every tool only builds text from its inputs: no storage, no network, no side effects.
const TOOL_TITLES = {
    "account_plan_builder": "Account Plan Builder",
    "deal_strategy_coach": "Deal Strategy Coach",
    "discovery_question_bank": "Discovery Question Bank",
    "roi_business_case_builder": "ROI Business Case Builder",
    "mutual_action_plan_generator": "Mutual Action Plan Generator",
    "win_loss_analyzer": "Win/Loss Analyzer",
    "proposal_section_writer": "Proposal Section Writer",
    "email_sequence_generator": "Email Sequence Generator",
    "demo_script_builder": "Demo Script Builder",
    "pricing_negotiation_guide": "Pricing Negotiation Guide",
    "champion_enablement_kit": "Champion Enablement Kit",
    "competitive_trap_setter": "Competitive Trap Setter"
};
// Run 42B: every tool takes the same optional your_sector (the seller's own industry).
for (const t of Object.values(tools)) {
    const props = (t.inputSchema.properties ??= {});
    props.your_sector = { type: 'string', enum: [...sector_read_ts_1.YOUR_SECTOR_VALUES], description: sector_read_ts_1.YOUR_SECTOR_DESCRIPTION };
}
function withMeta(tool) {
    const title = TOOL_TITLES[tool.name] ?? tool.name;
    return {
        ...tool,
        title,
        annotations: { title, readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    };
}
const NEGATIVE_AMOUNT = /\$\s*[-\u2212]\s*\d|(^|[\s(:=,;])[-\u2212](?:\$|usd|inr|eur|gbp|rs\.?|\u20b9|\u20ac|\u00a3)?\s?\d[\d,]*(?:\.\d+)?(?![\d,.]|\s*%)/i;
const NEGATIVE_MONEY = /[-−]\s?[$₹€£]\s*\d|[$₹€£]\s*[-−]\s*\d|\b(?:mrr|arr|cac|ltv|acv)\b[:\s]*[-−]\s*\d/i;
const AMOUNT_RANGE = /\d\s*[kmb]?\s*(?:-|\u2013|\u2014|to)\s*[$\u20b9\u20ac\u00a3]?\s*\d/i;
function checkValue(schema, holder, key, path, problems) {
    const box = holder;
    const value = box[key];
    if (value === undefined || value === null)
        return;
    if (schema.properties && typeof value === "object" && !Array.isArray(value)) {
        for (const [k, p] of Object.entries(schema.properties))
            checkValue(p, value, k, path ? `${path}.${k}` : k, problems);
        return;
    }
    if (schema.items && Array.isArray(value)) {
        value.forEach((_, i) => checkValue(schema.items, value, i, `${path}[${i}]`, problems));
        return;
    }
    if (Array.isArray(schema.enum) && typeof value === "string" && !schema.enum.includes(value)) {
        problems.push(`${path} must be one of: ${schema.enum.join(", ")}`);
        return;
    }
    if (schema.type !== "number" && schema.type !== "integer")
        return;
    let v = value;
    if (typeof v === "string") {
        const n = v.trim() === "" ? NaN : Number(v.replace(/,/g, "").trim());
        if (!Number.isFinite(n)) {
            problems.push(`${path} must be a number, written with digits only (for example 220000)`);
            return;
        }
        box[key] = n;
        v = n;
    }
    if (typeof v !== "number" || !Number.isFinite(v)) {
        problems.push(`${path} must be a number`);
        return;
    }
    if (typeof schema.minimum === "number" && v < schema.minimum)
        problems.push(`${path} must be ${schema.minimum} or more`);
    if (typeof schema.exclusiveMinimum === "number" && v <= schema.exclusiveMinimum)
        problems.push(`${path} must be more than ${schema.exclusiveMinimum}`);
    if (typeof schema.maximum === "number" && v > schema.maximum)
        problems.push(`${path} must be ${schema.maximum} or less`);
}
const MONEY_TEXT = { pricing_negotiation_guide: ["competitor_price", "value_delivered"], champion_enablement_kit: ["budget_context"], proposal_section_writer: ["pricing"] };
const METRIC_TEXT = {};
const ONE_AMOUNT = {};
// Run 42B: "R and D", "M and A", "Q and A" and "P and L" are one thing each; written out with "and" the list readers would cut them in two ("digital engineering and R" / "D solutions").
const ABBREVIATION_AND = /\b([RMQP]) and ([DAL])\b(?=[\s,.;:)]|$)/g;
function joinAbbreviations(value) {
    if (typeof value === 'string')
        return value.replace(ABBREVIATION_AND, (m, a, b) => (['RD', 'MA', 'QA', 'PL'].includes(a + b) ? `${a}&${b}` : m));
    if (Array.isArray(value))
        return value.map(joinAbbreviations);
    if (value && typeof value === 'object')
        return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, joinAbbreviations(v)]));
    return value;
}
function checkRequiredInputs(name, args) {
    const tool = tools[name];
    if (!tool) {
        return `Unknown tool: ${(0, escape_inputs_ts_1.escapeText)(String(name))}. Available tools: ${Object.keys(tools).map(text_signals_ts_2.readerLabel).join(', ')}.`;
    }
    const missing = (0, missing_input_ts_1.requiredInputMessages)(args, tool.inputSchema);
    if (missing.length)
        return missing.join('\n\n');
    // Decision N2 (run 6) and run 7: schema limits at any depth, choices, money text and single amounts.
    const problems = [];
    if (args) {
        for (const [k, p] of Object.entries(tool.inputSchema.properties ?? {}))
            checkValue(p, args, k, k, problems);
    }
    for (const key of MONEY_TEXT[name] ?? []) {
        const raw = args?.[key];
        if (typeof raw === "string" && NEGATIVE_AMOUNT.test(raw))
            problems.push(`${key} must not contain a negative amount`);
    }
    for (const key of METRIC_TEXT[name] ?? []) {
        const raw = args?.[key];
        if (typeof raw === "string" && NEGATIVE_MONEY.test(raw))
            problems.push(`${key} must not contain a negative amount of money`);
    }
    for (const key of ONE_AMOUNT[name] ?? []) {
        const raw = args?.[key];
        if (typeof raw === "string" && AMOUNT_RANGE.test(raw))
            problems.push(`${key} must be one amount, not a range (for example $75,000)`);
    }
    // Run 15 R15-32 (edge-case matrix): a discount is a percentage, so over 100 cannot be priced; a target close date must not be past.
    if (name === "pricing_negotiation_guide" && typeof args?.discount_requested === "number" && args.discount_requested > 100) {
        problems.push("discount requested must be 100 or less (it is a percentage of the deal value)");
    }
    if (name === "mutual_action_plan_generator" && typeof args?.target_close_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.target_close_date.trim())) {
        const close = new Date(args.target_close_date.trim() + "T23:59:59Z");
        if (!isNaN(close.getTime()) && close.getTime() < Date.now())
            problems.push(`target close date ${(0, escape_inputs_ts_1.escapeText)(args.target_close_date.trim())} is in the past; use a future date in the format YYYY-MM-DD`);
    }
    if (problems.length > 0) {
        return `Invalid input for ${(0, text_signals_ts_2.readerLabel)(name)}: ${problems.map(text_signals_ts_2.readerIssue).join("; ")}.`;
    }
    return null;
}
for (const tool of Object.values(tools)) {
    Object.assign((tool.inputSchema.properties ??= {}), (0, decision_limits_ts_1.decisionInputs)(tool.name));
    tool.description += (0, decision_limits_ts_1.decisionHelp)(tool.name);
}
function createServer() {
    const server = new index_js_1.Server({ name: exports.SERVER_NAME, version: exports.SERVER_VERSION }, { capabilities: { tools: {} } });
    if (build_profile_ts_1.BUILD_PROFILE.profile !== "current")
        (0, widget_layer_ts_1.attachWidgets)(server);
    server.setRequestHandler(types_js_1.ListToolsRequestSchema, async () => ({
        tools: [...Object.values(tools).map((tool) => withMeta(tool)), ...(build_profile_ts_1.BUILD_PROFILE.profile === "wave" ? wave2_checkers_ts_1.waveTools : []), ...(build_profile_ts_1.BUILD_PROFILE.profile === "wave" ? (0, reserve_tools_ts_1.reserveTools)() : [])],
    }));
    server.setRequestHandler(types_js_1.CallToolRequestSchema, async (request) => {
        if (build_profile_ts_1.BUILD_PROFILE.profile === "wave" && (0, reserve_tools_ts_1.isReserveTool)(request.params.name))
            return (0, reserve_tools_ts_1.callReserveTool)(request.params.name, request.params.arguments);
        if (build_profile_ts_1.BUILD_PROFILE.profile === "wave" && (0, wave2_checkers_ts_1.isWaveTool)(request.params.name))
            return (0, wave2_checkers_ts_1.callWaveTool)(request.params.name, request.params.arguments);
        // Run 20 round 1d (D086), the one choke point: every tools/call (stdio, hosted /mcp and /api/tools all come through here)
        // reaches a tool here. Run 40S (D6, safe by design): the input checks read the text as typed (hidden characters removed); then every text is escaped once, so nothing the caller typed can form markup in any answer. The words stay (src/escape-inputs.ts).
        let typed = joinAbbreviations((0, escape_inputs_ts_1.cleanDeep)(request.params.arguments));
        const inputEvidence = (0, input_evidence_ts_1.guardInputs)(typed, tools[request.params.name]?.inputSchema);
        typed = inputEvidence.args;
        const problem = checkRequiredInputs(request.params.name, typed);
        const safeArgs = (0, escape_inputs_ts_1.escapeDeep)(typed);
        if (problem || inputEvidence.stop) {
            return { content: [{ type: 'text', text: (problem || 'Missing required input. Supply the missing evidence before continuing.') + (inputEvidence.notice ? '\n\n' + inputEvidence.notice : '') }], isError: true };
        }
        const { name } = request.params;
        const rivalQuote = name === 'pricing_negotiation_guide' && !String(safeArgs?.competitor_price ?? '').trim()
            ? (0, price_comparison_ts_1.rivalQuoteFromLeverage)(safeArgs?.buyer_leverage)
            : '';
        const args = rivalQuote ? { ...safeArgs, competitor_price: rivalQuote } : safeArgs;
        const dealCoach = name === 'deal_strategy_coach';
        const dealTitle = (dealCoach || name === 'mutual_action_plan_generator') && typeof typed?.deal_name === 'string' ? typed.deal_name : undefined;
        const dealRegionTitle = dealCoach ? dealTitle?.replace(/\bPune\b/gi, 'Pune, India').replace(/\bSaudi\b(?!\s+Arabia)/gi, 'Saudi Arabia') : dealTitle;
        const advice = (0, software_policy_ts_1.softwareAdvice)(typed);
        if (advice)
            return { content: [{ type: 'text', text: advice }] };
        // Owner decision, 13 Nov 2026: ROI cases for GTM and marketing investments only (src/roi-scope.ts).
        const outOfScope = (0, roi_scope_ts_1.roiScopeDecline)(name, typed);
        if (outOfScope)
            return { content: [{ type: 'text', text: outOfScope }] };
        try {
            const result = (0, pricing_lines_ts_1.pricingLines)(name, executeTool(name, args));
            return {
                content: [
                    {
                        type: 'text',
                        text: inputEvidence.notice + (inputEvidence.notice ? '\n\n' : '') + (0, reader_actions_ts_1.withReadingGuide)(name, (0, input_evidence_ts_1.holdBuyerCopy)(name, args, (0, dealtext_ts_1.capitaliseSolutionPhrase)(result.replace(/\n{3,}/g, '\n\n'))), args) + ((0, decision_limits_ts_1.decisionLimit)(name, args).stop ? '' : (0, region_reader_ts_1.regionNotes)((0, region_adapter_ts_1.regionalInputs)(typed, 'buyer'), dealRegionTitle, dealCoach)),
                    },
                ],
            };
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            return {
                content: [
                    {
                        type: 'text',
                        text: `Error executing ${(0, escape_inputs_ts_1.escapeText)(String(name))}: ${errorMessage}`,
                    },
                ],
                isError: true,
            };
        }
    });
    return server;
}
// Start server
async function main() {
    const server = createServer();
    const transport = new stdio_js_1.StdioServerTransport();
    await server.connect(transport);
    console.error(`Revenue Enablement MCP v${exports.SERVER_VERSION} running on stdio`);
}
// Run over stdio only when started directly (npm bin). The hosted function imports this
// file as an ES module bundle, where require is not defined.
if (typeof module !== 'undefined' && typeof require !== 'undefined' && require.main === module) {
    main().catch(console.error);
}
//# sourceMappingURL=index.js.map