export type FundingClass = 'enabler' | 'brand' | 'other' | 'long' | 'direct';
export declare const BOOTH_SPONSORSHIP_CLASS: FundingClass;
export declare const CLASS_NAMES: Record<FundingClass, string>;
export declare const CLASS_TABLE: {
    kind: FundingClass;
    group: string;
    pattern: RegExp;
}[];
//# sourceMappingURL=roi-funding-config.d.ts.map