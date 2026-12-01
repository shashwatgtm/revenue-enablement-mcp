import { type DealDecision } from './deal-coach-rules.ts';
import { type SignalReading } from './text-signals.ts';
type Money = {
    value: number;
    currency?: string;
};
export type DealMoney = {
    deal?: Money;
    annual?: number;
    pilot?: Money;
    currency?: string;
    conflict?: string;
};
export declare function readDealMoney(args: Record<string, unknown>): DealMoney;
export declare function formatDealMoney({ value, currency }: Money): string;
export declare function closeDateUtc(text: string): number | undefined;
export declare function buyerDeadline(text: string): string | undefined;
export declare function heavyTerms(text: string): string[];
export declare function factConflict(label: string, typed: unknown, yes: string, no: string, text: SignalReading): string | undefined;
export declare function decideDeal(close: string, money: DealMoney, terms: string[], risks: string[]): {
    decision: DealDecision;
    rule: string;
    thresholdNote?: string;
};
export declare function discountEvidence(text: string): {
    share?: number;
    floor?: number;
    offered: string[];
};
export {};
//# sourceMappingURL=deal-coach-facts.d.ts.map