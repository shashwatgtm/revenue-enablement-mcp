import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { LATEST_PROTOCOL_VERSION } from "@modelcontextprotocol/sdk/types.js";
import { parseHTML } from "linkedom";
import handler from "../netlify/functions/mcp.mjs";

const tool = "discovery_question_bank";
const uri = "ui://helix/results/v1.html";
const liveTools = JSON.parse(readFileSync(new URL("../docs/live-tools-list-20261201.json", import.meta.url))).result.tools;
const cases = JSON.parse(readFileSync(new URL("./fixtures/round5-reader-cases.json", import.meta.url)));
const inputs = cases.find((entry) => entry.tool === tool).args;
let id = 0;

async function rpc(method, params = {}) {
  const response = await handler(new Request("https://local.invalid/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }),
  }));
  const message = await response.json();
  assert.ok(!message.error, JSON.stringify(message.error));
  return message.result;
}

test("Discovery Question Bank renders its complete server answer in an output-only MCP resource", async () => {
  const { capabilities } = await rpc("initialize", {
    protocolVersion: LATEST_PROTOCOL_VERSION,
    capabilities: {},
    clientInfo: { name: "discovery-http-test", version: "1" },
  });
  assert.deepEqual(capabilities.resources, {});
  const { tools } = await rpc("tools/list");
  assert.deepEqual(tools.filter((entry) => entry._meta?.ui?.resourceUri === uri).map((entry) => entry.name), [tool]);
  const liveTool = liveTools.find((entry) => entry.name === tool);
  assert.deepEqual(tools.find((entry) => entry.name === tool), {
    ...liveTool,
    _meta: {
      ...liveTool._meta,
      ui: { ...liveTool._meta?.ui, resourceUri: uri },
      "openai/outputTemplate": uri,
    },
  });

  // The host should find the fixed widget under resources and receive an empty template list.
  assert.deepEqual(await rpc("resources/templates/list"), { resourceTemplates: [] });
  const { resources } = await rpc("resources/list");
  assert.equal(resources.filter((entry) => entry.uri === uri).length, 1);
  const { contents: [resource] } = await rpc("resources/read", { uri });
  assert.equal(resource.mimeType, "text/html;profile=mcp-app");
  assert.deepEqual(resource._meta.ui.csp, { connectDomains: [], resourceDomains: [], frameDomains: [] });

  const result = await rpc("tools/call", { name: tool, arguments: inputs });
  assert.ok(!result.isError);
  const text = result.content.filter((part) => part.type === "text").map((part) => part.text).join("\n");
  assert.deepEqual(result._meta.helixResults, { version: 2, tool, title: "Discovery Question Bank", text });

  const html = resource.text;
  const { document, window } = parseHTML(html);
  const csp = document.querySelector('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  const script = document.querySelector("script").textContent;
  for (const [tag, source] of [["script", script], ["style", document.querySelector("style").textContent]]) {
    const hash = createHash("sha256").update(source).digest("base64");
    assert.ok(csp.includes(`${tag}-src 'sha256-${hash}'`));
  }
  assert.ok(csp.includes("form-action 'none'"));
  window.parent = window;
  window.openai = { toolResponseMetadata: result._meta };
  vm.runInNewContext(script, { window, document });
  assert.equal(document.querySelector("h1").textContent, "Discovery Question Bank");
  assert.ok(document.querySelector("#result section h2"));
  assert.ok(document.querySelector("#result").textContent.toLowerCase().includes(inputs.known_pain_points.toLowerCase()));
  assert.equal(document.querySelector("#full").textContent, text);
  assert.equal(document.querySelector("#role-controls").hidden, true);
  assert.equal(document.querySelector("form, input, textarea"), null);
});

test("the compiled MCP host can list both resource types and read the fixed widget", async () => {
  const client = new Client({ name: "discovery-stdio-test", version: "1" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL("../dist/index.js", import.meta.url))],
    stderr: "pipe",
    env: { ...process.env },
  });
  try {
    await client.connect(transport);
    assert.deepEqual(client.getServerCapabilities().resources, {});
    // An omitted params object is valid. No URI substitution is needed for the view.
    assert.deepEqual(await client.listResourceTemplates(), { resourceTemplates: [] });
    const { resources } = await client.listResources();
    assert.equal(resources.filter((resource) => resource.uri === uri).length, 1);
    const { contents } = await client.readResource({ uri });
    assert.equal(contents.length, 1);
    assert.equal(contents[0].uri, uri);
    assert.equal(contents[0].mimeType, "text/html;profile=mcp-app");
  } finally {
    await client.close();
  }
});

test("a missing input returns its normal error without a results view", async () => {
  const result = await rpc("tools/call", { name: tool, arguments: {} });
  assert.equal(result.isError, true);
  assert.equal(result._meta?.helixResults, undefined);
});
