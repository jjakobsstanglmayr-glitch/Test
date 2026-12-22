/**
 * Läuft das Spiel als Claude-Artefakt, gibt es keinen eigenen Server. Dann übernimmt die Plattform:
 * Spielstände liegen zusätzlich privat im Konto, KI-Ereignisse laufen über das Claude-Konto der spielenden Person.
 */
import { AUSGABE_HINWEIS, auftrag, SYSTEM } from '../../shared/auftrag'
import { KI_ZEITLIMIT_MS, pruefeAntwort, type KiAnfrage, type KiAntwort } from '../../shared/ki'

interface Schnappschuss { exists: boolean; data(): Record<string, unknown> | undefined; metadata?: { fromCache?: boolean } }
interface Dokument { get(): Promise<Schnappschuss>; set(x: object): Promise<unknown> }
type Sample = { json(eingabe: string, o: object): Promise<unknown> }
type Benutze = (name: string) => Promise<unknown>
const claude = (window as unknown as { claude?: { use?: Benutze } }).claude
export const imArtefakt = typeof claude?.use === 'function'
const benutze = async <T,>(n: string): Promise<T | null> => { try { return (await claude!.use!(n)) as T | null } catch { return null } }

let sample: Sample | null = null
export async function kiBereit(): Promise<boolean> { sample ??= await benutze<Sample>('sample'); return !!sample }
export async function frageClaude(a: KiAnfrage): Promise<KiAntwort | null> {
  if (!sample) return null
  const { text, bekannt } = auftrag(a)
  const abbruch = new AbortController()
  let uhr = 0
  try {
    const zeit = new Promise<null>((ok) => { uhr = window.setTimeout(() => { abbruch.abort(); ok(null) }, KI_ZEITLIMIT_MS) })
    const antwort = sample.json(`${SYSTEM}\n\n${AUSGABE_HINWEIS}\n\n${text}`, { signal: abbruch.signal, modelTier: 'default', cache: false })
    antwort.catch(() => {})
    return pruefeAntwort(await Promise.race([antwort, zeit]), bekannt)
  } catch { return null } finally { clearTimeout(uhr) }
}

// ---------- Spielstände im Konto ----------
export interface Ablage { zeit: number; stand: string | null }
let dok: ((n: number) => Dokument) | null = null
/** Holt alle drei Stände. null: Konto nicht erreichbar, dann wird in dieser Sitzung auch nichts dorthin geschrieben. */
export async function holeStaende(): Promise<Ablage[] | null> {
  const hole = async () => {
    const [db, user] = await Promise.all([benutze<{ doc(p: string): Dokument }>('db'), benutze<{ id(): Promise<string | null> }>('user')])
    const id = await user?.id()
    if (!db || !id) return null
    const d = (n: number) => db.doc(`data/users/${id}/stand-${n}`)
    const r = await Promise.all([0, 1, 2].map((n) => d(n).get()))
    if (r.some((x) => !x.exists && x.metadata?.fromCache)) return null
    return { d, liste: r.map((x): Ablage => { const v = x.exists ? x.data() : undefined; return { zeit: Number(v?.zeit) || 0, stand: typeof v?.stand === 'string' ? v.stand : null } }) }
  }
  const r = await Promise.race([hole().catch(() => null), new Promise<null>((ok) => setTimeout(() => ok(null), 10_000))])
  if (!r) return null
  dok = r.d
  return r.liste
}
const offen = new Map<number, Ablage>()
let uhr = 0
let schreibt = false
/** Sammelt Änderungen kurz und schreibt immer nur einen Stand nach dem anderen. */
export function merke(n: number, a: Ablage) { if (!dok) return; offen.set(n, a); clearTimeout(uhr); uhr = window.setTimeout(schreibe, 1200) }
async function schreibe() {
  if (schreibt || !dok) return
  schreibt = true
  for (const [n, a] of [...offen]) {
    offen.delete(n)
    try { await dok(n).set({ ...a }) } catch { if (!offen.has(n)) offen.set(n, a) }
  }
  schreibt = false
  if (offen.size) { clearTimeout(uhr); uhr = window.setTimeout(schreibe, 5000) }
}
if (imArtefakt) document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(uhr); void schreibe() } })
