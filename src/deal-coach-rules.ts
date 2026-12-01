export const DEAL_COACH_RULES = {
  annualWalkAwayBelow: { USD: 25000, GBP: 25000, EUR: 25000, INR: 2000000, AED: 90000, SGD: 35000 },
  minHeavyTerms: 3,
  minSecurityQuestions: 300,
  recoveryWeeks: 2,
  recoveryAttempts: 3,
  lateBuyerPenalty: 15,
  stageDays: { prospecting: 14, discovery: 21, demo: 14, proposal: 21, negotiation: 30, closing: 14, stuck: 21 },
  highRiskStageMultiple: 2,
} as const;

export type DealDecision = 'Re-date' | 'Walk away' | 'Fix first' | 'Push';
