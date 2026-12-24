import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { homedir } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { z } from 'zod';
import { migrate, type ChatMsg } from '../shared/state.ts';

try { process.loadEnvFile('.env'); } catch { /* .env ist optional */ }
const { describeError, MODEL, respond, summarize } = await import('./brain.ts');

const PORT = Number(process.env.PORT || 8787), HOST = process.env.HOST || '127.0.0.1', DIST = resolve(import.meta.dirname, '../dist');
const hasCredentials = () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE || existsSync(join(homedir(), '.config/anthropic')));
const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream' };

async function body(req: IncomingMessage) {
  // JSON-Pflicht erzwingt bei fremden Seiten einen CORS-Preflight, den wir nicht beantworten
  if (!req.headers['content-type']?.startsWith('application/json')) throw Object.assign(new Error('JSON erwartet'), { status: 415 });
  const parts: Buffer[] = []; let n = 0; for await (const p of req) { n += p.length; if (n > 3e6) throw Object.assign(new Error('Anfrage zu groß'), { status: 413 }); parts.push(p); }
  try { return JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { throw Object.assign(new Error('Ungültiges JSON'), { status: 400 }); }
}
const json = (res: ServerResponse, status: number, data: unknown) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };
const ChatReq = z.object({ character: z.unknown(), turn: z.object({ kind: z.enum(['user', 'event', 'proactive']), text: z.string().min(1).max(8000) }) });
const SumReq = z.object({ name: z.string().max(80), summary: z.string().max(20000), messages: z.array(z.object({ role: z.enum(['user', 'char', 'event']), text: z.string() })).max(400) });

async function chat(req: IncomingMessage, res: ServerResponse) {
  const r = ChatReq.safeParse(await body(req)), c = r.success ? migrate(r.data.character) : null; if (!r.success || !c) return json(res, 400, { error: 'Ungültige Anfrage' });
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', 'x-accel-buffering': 'no' });
  const send = (e: unknown) => { if (!res.writableEnded) res.write(`data: ${JSON.stringify(e)}\n\n`); }, ac = new AbortController(); res.on('close', () => ac.abort());
  try { const x = await respond(c, r.data.turn, send, ac.signal); send({ type: 'done', stop: x.stop }); }
  catch (e) { if (!ac.signal.aborted) { console.error('[chat]', e instanceof Error ? e.message : e); send({ type: 'error', ...describeError(e) }); } }
  res.end();
}
const zipped = new Map<string, Buffer>();
async function files(req: IncomingMessage, res: ServerResponse) {
  const p = normalize(decodeURIComponent(new URL(req.url!, 'http://x').pathname)); let f = resolve(DIST, '.' + p); if (f !== DIST && !f.startsWith(DIST + sep)) return json(res, 403, { error: 'Verboten' });
  if (f === DIST || !(await stat(f).then((s) => s.isFile(), () => false))) f = join(DIST, 'index.html');
  try {
    const ext = extname(f), h: Record<string, string> = { 'content-type': MIME[ext] ?? 'application/octet-stream', 'cache-control': /-[\w-]{8}\.(js|css)$/.test(f) ? 'public, max-age=31536000, immutable' : 'no-cache' }; let data = await readFile(f);
    if (['.js', '.css', '.bin', '.json', '.html'].includes(ext) && /gzip/.test(String(req.headers['accept-encoding']))) { if (!zipped.has(f)) zipped.set(f, gzipSync(data)); data = zipped.get(f)! as typeof data; h['content-encoding'] = 'gzip'; } res.writeHead(200, h); res.end(data);
  } catch { json(res, 404, { error: 'Nicht gefunden – zuerst "npm run build" ausführen' }); }
}
createServer(async (req, res) => {
  try {
    const path = req.url?.split('?')[0];
    if (path === '/api/status') return json(res, 200, { ai: hasCredentials(), model: MODEL });
    if (path === '/api/chat' && req.method === 'POST') return await chat(req, res);
    if (path === '/api/summarize' && req.method === 'POST') { const r = SumReq.safeParse(await body(req)); if (!r.success) return json(res, 400, { error: 'Ungültige Anfrage' }); return json(res, 200, { summary: await summarize(r.data.name, r.data.summary, r.data.messages as ChatMsg[]) }); }
    if (path?.startsWith('/api/')) return json(res, 404, { error: 'Unbekannter Endpunkt' });
    await files(req, res);
  } catch (e) { const s = (e as { status?: number }).status; if (!res.headersSent) json(res, s && s < 500 ? s : 500, { error: s ? (e as Error).message : describeError(e).message }); else res.end(); }
}).listen(PORT, HOST, () => console.log(`Character-Simulator: http://${HOST}:${PORT}  (KI: ${hasCredentials() ? MODEL : 'kein API-Zugang – Offline-Modus'})`));
