import { type LookupResult } from './lookup.ts';
type A = Record<string, unknown>;
export type Kind = 'funding' | 'acquisition' | 'partnership' | 'expansion' | 'launch' | 'results' | 'award' | 'customer' | 'news' | 'f_leader' | 'f_restructure' | 'f_acq' | 'f_agreement' | 'f_cyber' | 'f_results' | 'quarterly' | 'annual_report' | 'revenue' | 'opinc' | 'sga' | 'fye' | 'employees' | 'wd_revenue' | 'industry' | 'hq' | 'country' | 'founded' | 'parent' | 'subsidiaries' | 'listing' | 'stale' | 'legal' | 'sec_reg' | 'pricing' | 'noprice' | 'certs' | 'security_page' | 'jobs' | 'customers_claim' | 'priority' | 'product';
export interface F {
    n: number;
    kind: Kind;
    text: string;
    short: string;
    date: string;
    when: string;
    cite: string;
    age: number;
    val?: number;
    extra?: string;
}
export declare function buildFacts(r: LookupResult, label: string): F[];
export declare function factsBlock(fs: F[], label: string, heading?: string): string;
export declare function heartBlock(fs: F[], r: LookupResult, label: string, competitor?: boolean): string;
export interface Answer {
    text: string;
    meta: Record<string, unknown>;
}
export declare function sourcesTable(r: LookupResult, label: string): string;
export declare function metaOf(r: LookupResult, fs: F[], r2?: LookupResult, f2?: F[]): Record<string, unknown>;
export declare function askForCompany(name: string, nameKey: string, domainKey: string, given: string, r: LookupResult): Answer;
export declare function askWhichOne(label: string, domainKey: string, r: LookupResult): Answer;
export declare function factAnswer(tool: string, args: A, r: LookupResult, label: string, r2?: LookupResult, label2?: string): Answer;
export {};
//# sourceMappingURL=fact-body.d.ts.map