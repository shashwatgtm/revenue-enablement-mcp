export interface Role {
    role: string;
    heart: 'H' | 'E' | 'A' | 'T';
    titles: string;
    cares: string;
    win: string;
}
export interface Topic {
    re: RegExp;
    so: string;
    q: string;
    mail: string;
    weight?: number;
}
export interface Profile {
    id: string;
    noun: string;
    nounA?: string;
    area: string;
    outcome: string;
    metrics: string;
    roles: Role[];
    entry: string;
    pilot: string;
    depts: RegExp;
    growth: string;
    cost: string;
    mna: string;
    launch: string;
    expansion: string;
    hiring: string;
    listed: string;
    partner: string;
    questions: [string, string][];
    risks: [string, string][];
    overlap: RegExp;
    overlapNote: string;
    topics: Topic[];
}
export declare const PROFILES: Profile[];
export declare const GENERIC: Profile;
export declare const firstMetric: (m: string) => string;
export declare function deptOf(solution: string): string | undefined;
export declare function profileFromWords(solution: string): Profile;
export declare function profileFor(solution: string): Profile;
export declare const resells: (solution: string) => boolean;
//# sourceMappingURL=profiles.d.ts.map