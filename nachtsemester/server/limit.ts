import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const DATEI = join(process.cwd(), 'server', 'daten', 'nutzung.json')
export const tageslimit = () => { const n = Number(process.env.KI_TAGESLIMIT ?? 60); return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 60 }
const heute = () => new Date().toLocaleDateString('sv')
let stand: { tag: string; anzahl: number } | null = null

export function verbraucht(): number {
  if (!stand) { try { stand = JSON.parse(readFileSync(DATEI, 'utf8')) } catch { stand = null } }
  if (!stand || stand.tag !== heute() || !Number.isFinite(stand.anzahl)) stand = { tag: heute(), anzahl: 0 }
  return stand.anzahl
}
/** Zählt vor der Anfrage hoch, damit auch gescheiterte Anfragen (die Geld kosten können) zählen. */
export function belege(): boolean {
  if (verbraucht() >= tageslimit()) return false
  stand!.anzahl++
  try { mkdirSync(dirname(DATEI), { recursive: true }); writeFileSync(DATEI, JSON.stringify(stand)) } catch (e) { console.error('Tageszähler nicht speicherbar:', e) }
  return true
}
