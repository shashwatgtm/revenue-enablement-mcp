import intakeModule from '../../dist/roi-workbench-input.js';
import workbenchModule from '../../dist/roi-workbench.js';
import { readSiteOnce } from '../lib/roi-site-reader.mjs';

const {caseInput,intake} = intakeModule;
const {buildWorkbench} = workbenchModule;
const MAX_BODY = 90_000;

const response = (body,status=200) => Response.json(body,{status,headers:{'cache-control':'no-store'}});
async function requestJson(request) {
  if (Number(request.headers.get('content-length')) > MAX_BODY || !request.body) return undefined;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = '', total = 0;
  while (true) {
    const {value,done} = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY) {
      await reader.cancel();
      return undefined;
    }
    text += decoder.decode(value,{stream:true});
  }
  return JSON.parse(text + decoder.decode());
}

export default async function handler(request) {
  if (request.method !== 'POST') return response({error:'Use POST for the workbench.'},405);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return response({error:'Send JSON for the workbench.'},415);
  let body;
  try { body = await requestJson(request); }
  catch { return response({error:'Could not read the case. Check the file and try again.'},400); }
  if (!body || typeof body !== 'object') return response({error:'The case is missing or too large.'},400);
  if (body.action === 'site') return response(await readSiteOnce(body.domain));
  const input = caseInput(body.case);
  if (!input) return response({error:'Choose an investment question and enter up to three programmes.'},400);
  if (body.action === 'read') return response({case:input,programmes:intake(input)});
  if (body.action === 'build') return response(buildWorkbench(input,body.confirmed));
  return response({error:'Choose how to read the case.'},400);
}
