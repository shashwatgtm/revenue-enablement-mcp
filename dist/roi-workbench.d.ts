import { type CaseInput, type Stage } from './roi-workbench-input.ts';
type Counts = Partial<Record<Stage, number>>;
type Rate = {
    from: Stage;
    to: Stage;
    fraction: number;
    source: 'record' | 'stated';
};
type Measures = {
    multiple: number;
    target: string;
    previous: string;
    label: string;
};
type Ladder = {
    revenue: number;
    counts: Counts;
    ratesUsed: Rate[];
    measures?: Measures;
    notes: string[];
};
type Basis = {
    revenue: Ladder;
    margin?: Ladder;
};
type PromiseCheck = {
    quote: string;
    stage: Stage;
    promised: number;
    customersOnRecord?: number;
    paybackOnRecord?: number;
    marginPaybackOnRecord?: number;
};
export declare function buildWorkbench(input: CaseInput, confirmations?: unknown, useReadValues?: boolean): {
    programmes: {
        name: string;
        group: string;
        classification: import("./roi-funding-config.ts").FundingClass;
        decline: string | undefined;
        askSummary: string;
        recordSummary: string;
        rateLines: string[];
        rateGaps: string[];
        headline: string;
        lines: string[];
        primary: Basis | undefined;
        secondary: Basis | undefined;
        board: Basis | undefined;
        sensitivity: {
            more: number | undefined;
            fewer: number | undefined;
            moreCounts: Partial<Record<"customers" | "meetings" | "leads" | "demos" | "signups" | "sqls" | "opportunities", number>> | undefined;
            fewerCounts: Partial<Record<"customers" | "meetings" | "leads" | "demos" | "signups" | "sqls" | "opportunities", number>> | undefined;
        } | undefined;
        thin: boolean;
        firstRun: boolean;
        promises: PromiseCheck[];
        proposalLines: string[];
        finance: string[];
        financeQuestions: string[];
        couldNotSettle: string[];
    }[];
    comparison: {
        rows: {
            index: number;
            name: string;
            comparison: Measures | undefined;
            sensitivity: {
                more: number | undefined;
                fewer: number | undefined;
                moreCounts: Partial<Record<"customers" | "meetings" | "leads" | "demos" | "signups" | "sqls" | "opportunities", number>> | undefined;
                fewerCounts: Partial<Record<"customers" | "meetings" | "leads" | "demos" | "signups" | "sqls" | "opportunities", number>> | undefined;
            } | undefined;
        }[];
        orderChanges: boolean;
    };
    paper: string;
    couldNotSettle: string[];
    routes: {
        label: string;
        url: string;
    }[];
    booking: "https://calendly.com/shashwat-gtmhelix/45min";
};
export type WorkbenchResult = ReturnType<typeof buildWorkbench>;
export {};
//# sourceMappingURL=roi-workbench.d.ts.map