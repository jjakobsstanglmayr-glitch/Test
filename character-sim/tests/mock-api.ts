// Minimaler Ersatz für POST /v1/messages (Streaming), damit Werkzeug-Schleife und Client ohne API-Schlüssel testbar sind.
import { createServer } from 'node:http';
export const requests: any[] = [];
export type Script = (body: any) => { tools?: { name: string; input: unknown }[]; text?: string; status?: number };
export function mockApi(port: number, script: Script) {
  return createServer(async (req, res) => {
    let s = ''; for await (const c of req) s += c; const body = JSON.parse(s || '{}'); requests.push(body); const r = script(body);
    if (r.status) { res.writeHead(r.status, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ type: 'error', error: { type: r.status === 401 ? 'authentication_error' : 'api_error', message: 'x' } })); }
    res.writeHead(200, { 'content-type': 'text/event-stream' }); const ev = (type: string, d: object) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...d })}\n\n`);
    ev('message_start', { message: { id: 'msg_1', type: 'message', role: 'assistant', model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } }); let i = 0;
    for (const t of r.tools ?? []) { ev('content_block_start', { index: i, content_block: { type: 'tool_use', id: `toolu_${requests.length}_${i}`, name: t.name, input: {} } }); ev('content_block_delta', { index: i, delta: { type: 'input_json_delta', partial_json: JSON.stringify(t.input) } }); ev('content_block_stop', { index: i++ }); }
    if (r.text) { ev('content_block_start', { index: i, content_block: { type: 'text', text: '' } }); for (const p of r.text.match(/[\s\S]{1,9}/g)!) ev('content_block_delta', { index: i, delta: { type: 'text_delta', text: p } }); ev('content_block_stop', { index: i }); }
    ev('message_delta', { delta: { stop_reason: r.tools?.length ? 'tool_use' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 5 } }); ev('message_stop', {}); res.end();
  }).listen(port, '127.0.0.1');
}
