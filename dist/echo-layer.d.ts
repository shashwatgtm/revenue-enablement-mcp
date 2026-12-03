type Args = Record<string, unknown>;
type StakeholderKind = 'risk' | 'procurement' | 'finance' | 'legal' | 'it' | 'ops' | 'exec' | 'revenue' | 'other';
export declare function stakeholderKind(t: string): StakeholderKind;
type ReviewKind = 'questionnaire' | 'infosec' | 'materiality' | 'compliance' | 'test' | 'legal' | 'procurement' | 'committee' | 'other';
type StepKind = ReviewKind | 'signature';
export interface BuyerStep {
    name: string;
    kind: StepKind;
    duration: number;
    prerequisites: BuyerStep[];
    start: number;
    end: number;
}
export declare function scheduleBuyerSteps(names: string[]): BuyerStep[];
export declare function renderScheduleRisk(closeStr: string, days: number, steps: BuyerStep[]): string;
type PersonaKind = 'owner' | 'operator' | 'finance' | 'tech' | 'sales' | 'other';
export declare function personaKind(t: string): PersonaKind;
export declare function applyEcho(name: string, args: Args, out: string): string;
export {};
//# sourceMappingURL=echo-layer.d.ts.map