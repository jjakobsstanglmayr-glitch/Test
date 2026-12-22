import Anthropic from '@anthropic-ai/sdk'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { KiAnfrage } from '../shared/ki.ts'
import { frageKi, hatSchluessel } from './ki.ts'
import { belege, tageslimit, verbraucht } from './limit.ts'

export function ladeEnv() { try { process.loadEnvFile('.env') } catch { /* ohne .env läuft das Spiel mit festen Ereignissen */ } }

const senden = (r: ServerResponse, code: number, x: unknown) => { r.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); r.end(JSON.stringify(x)) }
async function lies(q: IncomingMessage): Promise<unknown> {
  const teile: Buffer[] = []
  let n = 0
  for await (const t of q) { n += (t as Buffer).length; if (n > 30_000) throw new Error('zu groß'); teile.push(t as Buffer) }
  return JSON.parse(Buffer.concat(teile).toString('utf8'))
}
function grund(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return 'Der API-Schlüssel wurde abgelehnt.'
  if (e instanceof Anthropic.PermissionDeniedError) return 'Der API-Schlüssel darf dieses Modell nicht nutzen.'
  if (e instanceof Anthropic.NotFoundError) return 'Das Modell aus KI_MODELL gibt es nicht.'
  if (e instanceof Anthropic.RateLimitError) return 'Zu viele Anfragen in kurzer Zeit.'
  if (e instanceof Anthropic.APIConnectionTimeoutError) return 'Die KI hat zu lange gebraucht.'
  if (e instanceof Anthropic.APIConnectionError) return 'Keine Verbindung zur KI.'
  if (e instanceof Anthropic.APIError) return `Fehler der KI-Schnittstelle (${e.status}).`
  return 'Die KI hat unbrauchbar geantwortet.'
}

/** Behandelt /api/… und gibt false zurück, wenn der Pfad nicht dazugehört. */
export async function api(q: IncomingMessage, r: ServerResponse): Promise<boolean> {
  const pfad = (q.url ?? '').split('?')[0]
  if (!pfad.startsWith('/api/')) return false
  if (pfad === '/api/status' && q.method === 'GET') { senden(r, 200, { bereit: hatSchluessel(), limit: tageslimit(), verbraucht: verbraucht() }); return true }
  if (pfad === '/api/ki' && q.method === 'POST') {
    // Erzwingt bei fremden Webseiten eine CORS-Vorabfrage, die hier nie erlaubt wird
    if (!q.headers['content-type']?.startsWith('application/json')) { senden(r, 415, { fehler: 'JSON erwartet' }); return true }
    let a: KiAnfrage
    try { a = (await lies(q)) as KiAnfrage; if (!a || !['ereignis', 'frei', 'chat'].includes(a.art)) throw new Error('art') } catch { senden(r, 400, { fehler: 'Ungültige Anfrage' }); return true }
    if (!hatSchluessel()) { senden(r, 503, { fehler: 'Kein API-Schlüssel eingetragen.' }); return true }
    if (!belege()) { senden(r, 429, { fehler: 'Das Tageslimit ist erreicht.' }); return true }
    try { senden(r, 200, await frageKi(a)) } catch (e) { console.error('[KI]', grund(e), e instanceof Error ? e.message : ''); senden(r, 502, { fehler: grund(e) }) }
    return true
  }
  senden(r, 404, { fehler: 'Unbekannt' })
  return true
}
