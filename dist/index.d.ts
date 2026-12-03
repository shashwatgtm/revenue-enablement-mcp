#!/usr/bin/env node
import { lookupAccountResearch } from './account-research.ts';
/**
 * Revenue Enablement MCP
 * Deal Strategy, ROI Calculators, Account Planning & Sales Enablement
 *
 * Tools: 13 total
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
 * 13. account_research_lookup - Cited research from a public company website
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
export declare const SERVER_NAME = "revenue-enablement-mcp";
export declare const SERVER_VERSION = "1.3.0";
export declare function createServer({ lookupAccountResearch: lookup }?: {
    lookupAccountResearch?: typeof lookupAccountResearch;
}): Server;
//# sourceMappingURL=index.d.ts.map