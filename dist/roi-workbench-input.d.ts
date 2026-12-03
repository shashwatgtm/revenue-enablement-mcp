import { classifyFunding } from './roi-funding.ts';
export declare const STAGES: readonly ["leads", "meetings", "demos", "signups", "sqls", "opportunities", "customers"];
export type Stage = typeof STAGES[number];
export declare const STAGE_NAMES: Record<Stage, string>;
export declare const WORKBENCH_ROUTES: {
    readonly booking: "https://calendly.com/shashwat-gtmhelix/45min";
    readonly abm: "https://icp-intelligence.gtmhelix.com/tools/account-prioritization/";
    readonly events: "https://tools.gtmhelix.com/plugins/b2b-events-pr-and-launches/";
    readonly paid: "https://helix-scale-paid-check.shashwat-helix-gtm.chatgpt.site/";
};
export type Question = 1 | 2 | 5;
type Source = 'ask' | 'record' | 'proposal';
type Values = Record<string, string>;
type Evidence = {
    value: string;
    quote: string;
};
type ConflictingEvidence = {
    conflict: true;
};
export type Chip = {
    key: string;
    label: string;
    source: Source;
    optional: boolean;
} & Partial<Evidence & ConflictingEvidence>;
export type ProgrammeInput = {
    ask: string;
    record: string;
    proposal: string;
};
export type CaseInput = {
    question: Question;
    programmes: ProgrammeInput[];
};
export type ProgrammeIntake = {
    fields: Chip[];
    name: string;
    group: string;
    classification: ReturnType<typeof classifyFunding>['kind'];
    decline?: string;
    unsupportedPromises: string[];
};
export declare const SELLER_SCOPE_DECLINE = "This workbench is for sellers of B2B software and IT services. Add an ask for that business audience.";
export declare function redactContacts(text: string): string;
export declare function caseInput(value: unknown): CaseInput | undefined;
export declare function consumerOnlySeller(text: string): boolean;
export declare const rateKey: (from: Stage, to: Stage) => string;
export declare const RATE_PAIRS: [Stage, Stage][];
export declare function intake(input: CaseInput): ProgrammeIntake[];
export declare function resolveChips(programme: ProgrammeIntake, confirmations?: unknown, useReadValues?: boolean): {
    values: Values;
    issues: string[];
};
export {};
//# sourceMappingURL=roi-workbench-input.d.ts.map