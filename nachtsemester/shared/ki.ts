/** Gemeinsames Format und Prüfung der KI-Antworten. Läuft auf dem Server UND im Browser. */
export const WERTNAMEN = ['laune', 'gesundheit', 'wissen', 'ausstrahlung', 'magie', 'ruf', 'geld'] as const
export type KiWert = (typeof WERTNAMEN)[number]
export const GRENZE = 15
export const KI_ZEITLIMIT_MS = 10_000

export interface KiAntwortOption { text: string; ergebnis: string; werte: Partial<Record<KiWert, number>>; naehe: number }
export interface KiAntwort { titel: string; text: string; figur: string; optionen: KiAntwortOption[] }

export interface KiAnfrage {
  art: 'ereignis' | 'frei' | 'chat'
  /** Was gerade getan wird, bei "frei" der eingegebene Text */
  anlass: string
  name: string
  geschlecht: string
  wg: string
  herkunft: string
  datum: string
  wetter: string
  werte: Record<KiWert, number>
  beziehungen: { id: string; name: string; beschreibung: string; naehe: number; partner: boolean }[]
  lage: string[]
  bisher: string[]
  chat?: { id: string; name: string; alter: number; profil: string; verlauf: { von: string; text: string }[]; freundschaftlich: boolean }
}

const zahl = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(-GRENZE, Math.min(GRENZE, Math.round(x))) : 0)
const satz = (x: unknown, max: number): string | null => {
  if (typeof x !== 'string') return null
  const t = x.trim()
  return t.length > 0 && t.length <= max ? t : null
}
/** Prüft eine Antwort streng. Gibt null zurück, wenn das Format nicht stimmt; Werte werden auf ±15 begrenzt. */
export function pruefeAntwort(roh: unknown, bekannt: string[]): KiAntwort | null {
  if (!roh || typeof roh !== 'object') return null
  const o = roh as Record<string, unknown>
  const titel = satz(o.titel, 90)
  const text = satz(o.text, 1400)
  if (!titel || !text || !Array.isArray(o.optionen) || o.optionen.length < 2 || o.optionen.length > 4) return null
  const optionen: KiAntwortOption[] = []
  for (const r of o.optionen as unknown[]) {
    if (!r || typeof r !== 'object') return null
    const p = r as Record<string, unknown>
    const t = satz(p.text, 180)
    const e = satz(p.ergebnis, 900)
    if (!t || !e || !p.werte || typeof p.werte !== 'object') return null
    const werte: KiAntwortOption['werte'] = {}
    for (const w of WERTNAMEN) { const d = zahl((p.werte as Record<string, unknown>)[w]); if (d) werte[w] = d }
    optionen.push({ text: t, ergebnis: e, werte, naehe: zahl(p.naehe) })
  }
  return { titel, text, figur: typeof o.figur === 'string' && bekannt.includes(o.figur) ? o.figur : '', optionen }
}

const ganz = { type: 'integer' } as const
export const ANTWORT_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['titel', 'text', 'figur', 'optionen'],
  properties: {
    titel: { type: 'string' }, text: { type: 'string' },
    figur: { type: 'string', description: 'id der wichtigsten beteiligten Figur aus der Liste oder leer' },
    optionen: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['text', 'ergebnis', 'werte', 'naehe'],
        properties: {
          text: { type: 'string' }, ergebnis: { type: 'string' }, naehe: ganz,
          werte: { type: 'object', additionalProperties: false, required: [...WERTNAMEN], properties: Object.fromEntries(WERTNAMEN.map((w) => [w, ganz])) },
        },
      },
    },
  },
}
