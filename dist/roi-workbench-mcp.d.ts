import { type WorkbenchResult } from './roi-workbench.ts';
type SellerDecline = {
    decline: string;
};
/** Use the workbench when the caller brings a funding ask and record in today's free text fields. */
export declare function mcpWorkbench(args: Record<string, unknown> | undefined): WorkbenchResult | SellerDecline | undefined;
export declare function workbenchText(result: WorkbenchResult | SellerDecline): string;
export {};
//# sourceMappingURL=roi-workbench-mcp.d.ts.map