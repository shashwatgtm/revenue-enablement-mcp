"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.attachHelixResults = attachHelixResults;
const types_js_1 = require("@modelcontextprotocol/sdk/types.js");
const helix_results_html_ts_1 = require("./helix-results-html.js");
const TOOL = "discovery_question_bank";
const URI = "ui://helix/results/v1.html";
const MIME = "text/html;profile=mcp-app";
// Register after the tool and widget handlers so the view uses the final server response.
function attachHelixResults(server, domain) {
    // The pinned SDK has no public handler getter. Use the same registry as resource-handlers.ts.
    const handlers = server._requestHandlers;
    if (!(handlers instanceof Map))
        throw new Error("MCP handler registry changed; the results view requires review.");
    const listTools = handlers.get("tools/list");
    const callTool = handlers.get("tools/call");
    if (!listTools || !callTool)
        throw new Error("Register tools before the results view.");
    const listResources = handlers.get("resources/list");
    const readResource = handlers.get("resources/read");
    const metadata = {
        ui: {
            prefersBorder: true,
            ...(domain ? { domain } : {}),
            csp: { connectDomains: [], resourceDomains: [], frameDomains: [] },
        },
        "openai/widgetDescription": "Helix results view: the complete server answer in sections, with a copy control. It calculates nothing.",
        "openai/widgetPrefersBorder": true,
        ...(domain ? { "openai/widgetDomain": domain } : {}),
        "openai/widgetCSP": { connect_domains: [], resource_domains: [], frame_domains: [] },
        "openai/ui": { availableDisplayModes: ["inline", "fullscreen"] },
    };
    server.registerCapabilities({ resources: {} });
    if (!handlers.has("resources/templates/list")) {
        // The results view has a fixed URI. Other resource providers can supply templates.
        server.setRequestHandler(types_js_1.ListResourceTemplatesRequestSchema, async () => ({ resourceTemplates: [] }));
    }
    handlers.set("tools/list", async (request, extra) => {
        const result = await listTools(request, extra);
        return {
            ...result,
            tools: result.tools.map((tool) => tool.name === TOOL ? {
                ...tool,
                _meta: {
                    ...tool._meta,
                    ui: { ...tool._meta?.ui, resourceUri: URI },
                    "openai/outputTemplate": URI,
                },
            } : tool),
        };
    });
    handlers.set("tools/call", async (request, extra) => {
        const result = await callTool(request, extra);
        if (request.params.name !== TOOL || result.isError)
            return result;
        const text = result.content?.filter((part) => part.type === "text")
            .map((part) => part.text).join("\n");
        if (typeof text !== "string" || !text.trim())
            return result;
        return {
            ...result,
            _meta: {
                ...result._meta,
                helixResults: { version: 2, tool: TOOL, title: "Discovery Question Bank", text },
            },
        };
    });
    const resource = { uri: URI, name: "helix-results", mimeType: MIME, _meta: metadata };
    handlers.set("resources/list", async (request, extra) => {
        const result = listResources ? await listResources(request, extra) : { resources: [] };
        return { ...result, resources: [...(result.resources ?? []).filter((item) => item.uri !== URI), resource] };
    });
    handlers.set("resources/read", async (request, extra) => {
        if (request.params.uri === URI) {
            return { contents: [{ uri: URI, mimeType: MIME, text: helix_results_html_ts_1.HELIX_RESULTS_HTML, _meta: metadata }] };
        }
        if (readResource)
            return readResource(request, extra);
        throw new types_js_1.McpError(types_js_1.ErrorCode.InvalidParams, "Unknown result resource");
    });
}
//# sourceMappingURL=helix-results.js.map