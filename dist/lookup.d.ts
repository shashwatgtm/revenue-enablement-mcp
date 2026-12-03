export type SourceId = 'website' | 'wikidata' | 'gleif' | 'gdelt' | 'sec';
export type SourceState = 'found' | 'not_found' | 'unavailable' | 'skipped';
export interface SourceStatus {
    id: SourceId;
    name: string;
    state: SourceState;
    detail: string;
    url?: string;
    fetched_at: string;
}
export interface Fact {
    field: string;
    value: string;
    source: SourceId;
    source_name: string;
    source_url: string;
    fetched_at: string;
    as_of?: string;
}
export interface PageRead {
    dropped?: number;
    url: string;
    kind: string;
    title: string;
    description: string;
    blocks: string[];
    fetched_at: string;
    last_modified?: string;
    prices: string[];
    certifications: string[];
    job_links: number;
    dated_items: {
        date: string;
        text: string;
    }[];
}
export interface NewsItem {
    title: string;
    url: string;
    outlet: string;
    date: string;
    tags: string[];
    redacted: boolean;
    source: SourceId;
}
export interface LookupResult {
    query: {
        name: string;
        domain: string;
    };
    started_at: string;
    sources: SourceStatus[];
    facts: Fact[];
    pages: PageRead[];
    news: NewsItem[];
    filings: {
        form: string;
        date: string;
        items: string;
        url: string;
    }[];
    country?: string;
    industry?: string;
    candidates: string[];
    dropped_blocks: number;
    ambiguous?: boolean;
}
export declare const dayOf: (iso: string) => string;
export declare function privateIp(ip: string): boolean;
export declare function cleanText(s: string): string;
export declare function namesPerson(s: string): boolean;
export declare function normaliseDomain(input: string): string;
export declare const normStrict: (s: string) => string;
export declare function tagHeadline(t: string): string[];
export declare const SEC_8K_ITEMS: Record<string, string>;
export interface LookupRequest {
    name?: string;
    domain?: string;
    ticker?: string;
    pages?: string[];
    sec?: boolean;
    news?: boolean;
}
export declare function companyLookup(req: LookupRequest): Promise<LookupResult>;
export declare function foundCount(r: LookupResult): number;
//# sourceMappingURL=lookup.d.ts.map