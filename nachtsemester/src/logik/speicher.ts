import type { Spiel } from './typen'
import { holeStaende, imArtefakt, merke } from './wolke'

export interface Einstellungen { ki: boolean; kiLimit: number; bewegung: boolean }
const STANDARD: Einstellungen = { ki: true, kiLimit: 25, bewegung: true }
const slot = (n: number) => `nachtsemester.stand.${n}`

const zeitSlot = (n: number) => `nachtsemester.zeit.${n}`
// Falls der Browser nichts speichern darf, bleibt der Stand wenigstens für diese Sitzung erhalten
const sitzung = new Map<string, string>()
const lies = (k: string) => { if (sitzung.has(k)) return sitzung.get(k)!; try { return localStorage.getItem(k) } catch { return null } }
const schreib = (k: string, x: string) => { try { localStorage.setItem(k, x); sitzung.delete(k); return true } catch { sitzung.set(k, x); return false } }
let imKonto = false

export function lade(n: number): Spiel | null {
  try {
    const s = JSON.parse(lies(slot(n)) || 'null')
    return s && s.version === 1 && s.werte && s.aufwind && Array.isArray(s.chronik) ? s : null
  } catch { return null }
}
/** Gibt false zurück, wenn der Stand nirgends dauerhaft gespeichert werden kann. */
export function sichere(n: number, s: Spiel): boolean {
  const stand = JSON.stringify(s), zeit = Date.now()
  const lokal = schreib(slot(n), stand)
  schreib(zeitSlot(n), String(zeit))
  merke(n, { zeit, stand })
  return lokal || imKonto
}
export function loesche(n: number) { const zeit = Date.now(); schreib(slot(n), ''); schreib(zeitSlot(n), String(zeit)); merke(n, { zeit, stand: null }) }

/** Gleicht beim Start Gerät und Konto ab: Der jeweils neuere Stand gewinnt. */
export async function abgleichen(): Promise<void> {
  if (!imArtefakt) return
  const konto = await holeStaende()
  if (!konto) return
  imKonto = true
  konto.forEach((k, n) => {
    const zeit = Number(lies(zeitSlot(n))) || 0
    if (k.zeit > zeit) { schreib(slot(n), k.stand ?? ''); schreib(zeitSlot(n), String(k.zeit)) }
    else if (zeit > k.zeit) merke(n, { zeit, stand: lies(slot(n)) || null })
  })
}

export function ladeEinstellungen(): Einstellungen { try { return { ...STANDARD, ...JSON.parse(localStorage.getItem('nachtsemester.einstellungen') ?? '{}') } } catch { return STANDARD } }
export function sichereEinstellungen(e: Einstellungen) { try { localStorage.setItem('nachtsemester.einstellungen', JSON.stringify(e)) } catch { /* Einstellungen gelten dann nur für diese Sitzung */ } }

const heute = () => new Date().toLocaleDateString('sv')
export function kiHeute(): number { try { const x = JSON.parse(localStorage.getItem('nachtsemester.ki') ?? '{}'); return x.tag === heute() ? x.n : 0 } catch { return 0 } }
export function kiZaehlen() { const n = kiHeute() + 1; try { localStorage.setItem('nachtsemester.ki', JSON.stringify({ tag: heute(), n })) } catch { /* der Server zählt unabhängig davon */ } }
