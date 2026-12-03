import * as rules from './roi-funding-config.ts';
type Args = Record<string, unknown>;
export interface FundingMoney {
    value: number | undefined;
    currency: string;
    marked: boolean;
    raw: string;
}
/** The page mirrors this small rule; a shared input list checks parity. No conversion. */
export declare function readFundingMoney(value: unknown, currency?: string): FundingMoney;
export declare function fundingMoney(value: number, currency: string, derived?: boolean): string;
export declare const fundingMonths: (n: number) => number;
export interface FundingClassification {
    kind: rules.FundingClass;
    group: string;
    reason: string;
    mixed: boolean;
}
export declare function classifyFunding(value: string): FundingClassification;
export declare function fundingGeo(args: Args, explicit: string, currency: string): string;
export declare function fundingRecovery(start: string, T: number, fy: number | undefined): string;
export declare function fundingFinanceQuestions(region: string): string[];
export declare function requiredAnnualRevenue(spend: number, limitMonths: number): number;
export declare function wholeCount(requirement: number): number;
export declare function cacPayback(spend: number, customers: number, annualRevenuePerCustomer: number): {
    cac: number;
    months: number;
} | undefined;
export {};
//# sourceMappingURL=roi-funding.d.ts.map