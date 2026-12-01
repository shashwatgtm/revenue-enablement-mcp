export declare const DEAL_COACH_RULES: {
    readonly annualWalkAwayBelow: {
        readonly USD: 25000;
        readonly GBP: 25000;
        readonly EUR: 25000;
        readonly INR: 2000000;
        readonly AED: 90000;
        readonly SGD: 35000;
    };
    readonly minHeavyTerms: 3;
    readonly minSecurityQuestions: 300;
    readonly recoveryWeeks: 2;
    readonly recoveryAttempts: 3;
    readonly lateBuyerPenalty: 15;
    readonly stageDays: {
        readonly prospecting: 14;
        readonly discovery: 21;
        readonly demo: 14;
        readonly proposal: 21;
        readonly negotiation: 30;
        readonly closing: 14;
        readonly stuck: 21;
    };
    readonly highRiskStageMultiple: 2;
};
export type DealDecision = 'Re-date' | 'Walk away' | 'Fix first' | 'Push';
//# sourceMappingURL=deal-coach-rules.d.ts.map