import { crawlPublicWebsite } from './public-website.ts';
declare const MISSING = "MISSING";
type Missing = typeof MISSING;
type Website = Awaited<ReturnType<typeof crawlPublicWebsite>>;
type ResearchRequest = NonNullable<Parameters<typeof crawlPublicWebsite>[1]>['request'];
type Source = {
    sourceUrl: string;
    fetchedAt: string;
};
type Evidence = Source & {
    date: string;
};
type Fact = Evidence & {
    text: string;
};
type Leader = Evidence & {
    name: string;
    title: string;
};
export interface AccountResearch {
    domain: string;
    status: Website['status'];
    pages: Source[];
    announcements: Fact[] | Missing;
    products: Fact[] | Missing;
    leaders: Leader[] | Missing;
    technologyAndPartners: Fact[] | Missing;
    priorities: Fact[] | Missing;
}
export declare function extractAccountResearch(website: Website): AccountResearch;
export declare function lookupAccountResearch(domain: string, options?: {
    request?: ResearchRequest;
}): Promise<AccountResearch>;
export declare function formatAccountResearch(research: AccountResearch): string;
export declare function formatAccountResearchActions(tool: string, research: AccountResearch): string;
export {};
//# sourceMappingURL=account-research.d.ts.map