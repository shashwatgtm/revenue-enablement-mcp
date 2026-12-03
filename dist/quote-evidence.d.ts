export type QuoteClaim<T> = {
    value: T;
    current: boolean;
};
export declare function readQuote<T>(text: string, readClaim: (note: string) => QuoteClaim<T> | null, unrelated?: (note: string) => boolean): T | null;
//# sourceMappingURL=quote-evidence.d.ts.map