import { type LookupResult, type Fact, type NewsItem, type PageRead } from './lookup.ts';
export declare const q: (s: string) => string;
export declare function link(u: string | undefined): string;
export declare function sourcesBlock(r: LookupResult, label: string): string;
export declare function evidenceBlock(r: LookupResult, label: string, opts?: {
    maxBlocks?: number;
}): string;
export declare const newsLine: (n: NewsItem) => string;
export interface Signal {
    kind: string;
    text: string;
    date: string;
    cite: string;
}
export declare function signals(r: LookupResult): Signal[];
export declare const has: (sig: Signal[], ...kinds: string[]) => Signal[];
export declare const sigLine: (s: Signal) => string;
export declare function priorities(r: LookupResult, max?: number): {
    text: string;
    url: string;
    date: string;
}[];
export declare const factOf: (r: LookupResult, re: RegExp) => Fact | undefined;
export declare const cite: (f: Fact) => string;
export declare const pageOf: (r: LookupResult, kind: string) => PageRead | undefined;
export declare function heartRead(r: LookupResult, label: string, regionCountry: string | null): string;
export declare function nextFye(fye?: Fact): {
    date: string;
    days: number;
} | null;
export declare function parseMoney(v: unknown): number | null;
export declare const filedNumber: (f?: Fact) => number | null;
export declare const pct: (a: number, b: number) => string;
export type { PageRead };
//# sourceMappingURL=evidence.d.ts.map