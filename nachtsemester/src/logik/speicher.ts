import type { Spiel } from './typen'

export interface Einstellungen { ki: boolean; kiLimit: number; bewegung: boolean }
const STANDARD: Einstellungen = { ki: true, kiLimit: 25, bewegung: true }
const slot = (n: number) => `nachtsemester.stand.${n}`

export function lade(n: number): Spiel | null {
  try {
    const s = JSON.parse(localStorage.getItem(slot(n)) ?? 'null')
    return s && s.version === 1 && s.werte && s.aufwind && Array.isArray(s.chronik) ? s : null
  } catch { return null }
}
/** Gibt false zurück, wenn der Browser das Speichern verweigert. */
export function sichere(n: number, s: Spiel): boolean { try { localStorage.setItem(slot(n), JSON.stringify(s)); return true } catch { return false } }
export function loesche(n: number) { try { localStorage.removeItem(slot(n)) } catch { /* nichts zu löschen */ } }

export function ladeEinstellungen(): Einstellungen { try { return { ...STANDARD, ...JSON.parse(localStorage.getItem('nachtsemester.einstellungen') ?? '{}') } } catch { return STANDARD } }
export function sichereEinstellungen(e: Einstellungen) { try { localStorage.setItem('nachtsemester.einstellungen', JSON.stringify(e)) } catch { /* Einstellungen gelten dann nur für diese Sitzung */ } }

const heute = () => new Date().toLocaleDateString('sv')
export function kiHeute(): number { try { const x = JSON.parse(localStorage.getItem('nachtsemester.ki') ?? '{}'); return x.tag === heute() ? x.n : 0 } catch { return 0 } }
export function kiZaehlen() { const n = kiHeute() + 1; try { localStorage.setItem('nachtsemester.ki', JSON.stringify({ tag: heute(), n })) } catch { /* der Server zählt unabhängig davon */ } }
