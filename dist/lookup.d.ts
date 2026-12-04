export type SourceId = 'website' | 'wikidata' | 'gleif' | 'gdelt' | 'sec' | 'jobs' | 'github' | 'register';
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
    ext?: string[];
    boards?: string[];
    gh?: string[];
    legal?: string[];
    text?: string;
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
        summary?: string;
    }[];
    country?: string;
    industry?: string;
    candidates: string[];
    dropped_blocks: number;
    ambiguous?: boolean;
    jobs?: JobsRead;
    github?: GithubRead;
    cands?: Cand[];
    assumed?: string;
    alternates?: LookupResult[];
    fit?: number;
}
export declare const SEC_UA = "Helix GTM Consulting research tools (https://gtmhelix.com)";
export declare const SOURCE_NAMES: Record<SourceId, string>;
export declare const dayOf: (iso: string) => string;
export declare class Deadline {
    end: number;
    constructor(ms: number);
    left(): number;
}
export declare function privateIp(ip: string): boolean;
export declare function getText(url: string, opts: {
    ua?: string;
    deadline: Deadline;
    accept?: string;
    maxBytes?: number;
    ms?: number;
}): Promise<{
    status: number;
    text: string;
    headers: Headers;
    finalUrl: string;
}>;
export declare function getJson<T>(url: string, deadline: Deadline, ua?: string, ms?: number): Promise<{
    status: number;
    json: T | null;
}>;
export declare function reason(e: unknown): string;
export declare function cleanText(s: string): string;
export declare const INSTRUCTION: RegExp;
export declare const plain: (w: string) => string;
export declare function namesPerson(s: string): boolean;
export declare function clip(s: string, n?: number): string;
export declare function ownSite(input: string): string;
export declare function normaliseDomain(input: string): string;
export declare const sameSite: (host: string, domain: string) => boolean;
export declare function readPage(html: string, url: string, kind: string, fetched_at: string, lastMod?: string): PageRead;
export declare const normStrict: (s: string) => string;
export declare function tagHeadline(t: string): string[];
export declare const SEC_8K_ITEMS: Record<string, string>;
export interface LookupRequest {
    name?: string;
    domain?: string;
    ticker?: string;
    cik?: string;
    pages?: string[];
    sec?: boolean;
    news?: boolean;
    nested?: boolean;
    budget?: number;
    context?: string;
}
export declare const lookupsOff: () => boolean;
export declare function candLine(c: Cand): string;
export declare function companyLookup(req: LookupRequest): Promise<LookupResult>;
export declare function foundCount(r: LookupResult): number;
export interface JobRow {
    title: string;
    dept: string;
    loc: string;
    date: string;
}
export interface JobsRead {
    board: string;
    slug: string;
    url: string;
    total: number;
    sampled?: number;
    tied?: boolean;
    depts: [string, number][];
    locs: [string, number][];
    titles: JobRow[];
    newest?: string;
    fetched_at: string;
    how: string;
}
export interface GithubRead {
    org: string;
    url: string;
    repos: number;
    pushed30: number;
    langs: [string, number][];
    recent: {
        name: string;
        pushed: string;
        lang: string;
    }[];
    fetched_at: string;
    how: string;
}
export declare function boardLinks(html: string): string[];
export declare function githubLinks(html: string): string[];
export declare function legalNames(text: string): string[];
export declare function siteNamesLegal(pages: PageRead[], legal: string): boolean;
export declare function boardInCountry(j: JobsRead, country: string): boolean;
export declare function startJobs(name: string, domain: string, deadline: Deadline): Promise<(JobsRead | null)[]>;
export declare function finishJobs(name: string, links: string[], guessed: Promise<(JobsRead | null)[]>, deadline: Deadline, country?: string): Promise<{
    status: SourceStatus;
    jobs?: JobsRead;
}>;
export declare function readGithub(name: string, domain: string, links: string[], deadline: Deadline): Promise<{
    status: SourceStatus;
    gh?: GithubRead;
}>;
export declare function readFrance(name: string, city: string, deadline: Deadline): Promise<{
    status: SourceStatus;
    facts: Fact[];
}>;
export interface Cand {
    label: string;
    desc: string;
    domain?: string;
    cik?: string;
    ticker?: string;
    qid?: string;
    exact: boolean;
    from: string;
}
export declare function probeBrandDomains(name: string, deadline: Deadline): Promise<Cand[]>;
export declare function itemSummary(html: string, item: string): string;
//# sourceMappingURL=lookup.d.ts.map