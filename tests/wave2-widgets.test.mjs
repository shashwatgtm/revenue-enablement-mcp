import {BUILD_PROFILE} from '../dist/build-profile.js';
import test from 'node:test';import assert from 'node:assert/strict';import {parseSections,splitRow,widgetPayload} from '../dist/widget-model.js';import {WIDGET_HTML} from '../dist/widget-document.js';import {WIDGETS} from '../dist/widget-registry.js';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js';
const entry=process.env.WAVE_SERVER_ENTRY||'index';const mod=await import(`../dist/${entry}.js`);const createServer=mod.createServer??mod.default?.createServer;
test('presentation parser retains text, tables, empty values and escaped pipes without recalculating',()=>{const text='# Review\nEvidence incomplete\n\n| Measure | Value |\n| --- | --- |\n| Retention | 40% |\n| Unknown | |\n| A\\|B | not supplied |\n';const p=widgetPayload('test','Test result',text);assert.equal(p.plainText,text);assert.equal(p.sections[0].tables[0].rows[0][1],'40%');assert.equal(p.sections[0].tables[0].rows[1][1],'');assert.deepEqual(splitRow('| A\\|B | C |'),['A\\|B','C']);assert.doesNotMatch(JSON.stringify(p),/healthy|recommended|probability/);});
test('weak and hostile source results remain data with a visible complete fallback',()=>{const text='## Missing facts\nNo baseline supplied. <script>alert(1)</script>\n';const p=widgetPayload('x','Result',text);assert.equal(p.plainText,text);assert.match(p.sections[0].body,/<script>/);assert.doesNotMatch(WIDGET_HTML,/innerHTML|eval\(|localStorage|sessionStorage|document\.cookie|fetch\(/);assert.match(WIDGET_HTML,/textContent/);assert.match(WIDGET_HTML,/event\.source\s*!==\s*window\.parent/);assert.match(WIDGET_HTML,/ui\/notifications\/tool-result/);assert.match(WIDGET_HTML,/ui\/initialize/);assert.match(WIDGET_HTML,/word-break:\s*normal/);});
test('profile widget metadata and resources coexist with the Discovery Question Bank view', async () => {
  const server = createServer();
  const client = new Client({ name: 'wave-widget-test', version: 'test' });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  try {
    const { tools } = await client.listTools();
    const selected = BUILD_PROFILE.profile === 'wave' ? Object.keys(WIDGETS) : [];
    // Optional Wave widgets also have fixed addresses, so none belongs in the template list.
    assert.deepEqual(await client.listResourceTemplates({}), { resourceTemplates: [] });
    const { resources } = await client.listResources();
    const discoveryUri = 'ui://helix/results/v1.html';
    const { contents: [discovery] } = await client.readResource({ uri: discoveryUri });
    assert.equal(discovery.mimeType, 'text/html;profile=mcp-app');
    assert.equal(resources.length, selected.length + 1);
    assert.equal(resources.filter(resource => resource.uri === discoveryUri).length, 1);
    assert.equal(tools.find(tool => tool.name === 'discovery_question_bank')._meta.ui.resourceUri, discoveryUri);
    assert.equal(tools.filter(tool => tool._meta?.ui?.resourceUri).length, resources.length);
    for (const name of selected) {
      const tool = tools.find(tool => tool.name === name);
      assert.ok(tool, name);
      const uri = tool._meta.ui.resourceUri;
      assert.equal(uri, `ui://helix-wave3-${BUILD_PROFILE.buildHash}/${name}.html`);
      const { contents: [resource] } = await client.readResource({ uri });
      assert.equal(resource.mimeType, 'text/html;profile=mcp-app');
      assert.equal(resource.text, WIDGET_HTML);
      assert.deepEqual(resource._meta.ui.csp, { connectDomains: [], resourceDomains: [] });
    }
    await assert.rejects(() => client.readResource({ uri: 'ui://helix-wave2/unknown.html' }));
  } finally {
    await client.close();
    await server.close();
  }
});

import {createHash} from 'node:crypto';
test('embedded script and style match their declared CSP hashes',()=>{for(const tag of ['script','style']){const body=WIDGET_HTML.match(new RegExp('<'+tag+'>([\\s\\S]*?)</'+tag+'>'))?.[1];assert.ok(body);const digest=createHash('sha256').update(body).digest('base64');assert.ok(WIDGET_HTML.includes(tag+"-src 'sha256-"+digest+"'"));}assert.match(WIDGET_HTML,/connect-src 'none'/);assert.match(WIDGET_HTML,/SIL OPEN FONT LICENSE/);});
