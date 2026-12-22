import { FIGUREN, figur, vorname } from '../inhalte/figuren'
import { FAECHER, HERKUNFT, JOBS, WETTER, WGS } from '../inhalte/welt'
import { KI_ZEITLIMIT_MS, pruefeAntwort, type KiAnfrage } from '../../shared/ki'
import { frageClaude, imArtefakt, kiBereit } from './wolke'
import type { KiEreignis, Spiel } from './typen'
import { datum, kurzDatum } from './kalender'
import { alterJetzt, bezug, faecher, passt } from './kern'

export interface KiStatus { konto?: boolean; bereit: boolean; limit: number; verbraucht: number }
export async function holeStatus(): Promise<KiStatus | null> {
  if (imArtefakt) return { konto: true, bereit: await kiBereit(), limit: Infinity, verbraucht: 0 }
  try { const r = await fetch('/api/status', { signal: AbortSignal.timeout(4000) }); return r.ok ? await r.json() : null } catch { return null }
}

/** Alles, was die KI wissen darf: Werte, Datum, Beziehungen, Lage und die letzten Ereignisse. */
export function baueAnfrage(s: Spiel, art: KiAnfrage['art'], anlass: string, chatMit?: string): KiAnfrage {
  const d = datum(s.tag)
  const bekannt = FIGUREN.filter((f) => s.beziehungen[f.id] || f.wg === s.wg)
    .sort((a, b) => Math.abs(bezug(s, b.id).naehe) - Math.abs(bezug(s, a.id).naehe)).slice(0, 8)
  if (s.partner && !bekannt.some((f) => f.id === s.partner)) bekannt.push(figur(s.partner)!)
  const wichtig = s.chronik.filter((c) => /Sprecher|Kapitän|Stammplatz|Zusammen|Trennung|Odile|Pokal|rat gewählt/.test(c.text)).slice(-5)
  const bisher = [...new Set([...wichtig, ...s.chronik.slice(-8)])].sort((a, b) => a.tag - b.tag).map((c) => `${kurzDatum(c.tag)}: ${c.text}`)
  const f = chatMit ? figur(chatMit) : undefined
  return {
    art, anlass, name: s.name, geschlecht: { w: 'weiblich', m: 'männlich', n: 'nichtbinär' }[s.geschlecht], wg: WGS[s.wg].name, herkunft: HERKUNFT[s.herkunft].name,
    datum: `${kurzDatum(s.tag)}, ${d.ferien ? 'Ferien' : d.pruefungen ? 'Prüfungswoche' : 'Vorlesungszeit'}`, wetter: WETTER[s.wetter].name,
    werte: Object.fromEntries(Object.entries(s.werte).map(([w, x]) => [w, Math.round(x)])) as KiAnfrage['werte'],
    beziehungen: bekannt.map((b) => ({ id: b.id, name: b.name, beschreibung: `${b.wesen}, ${b.wg ? 'WG ' + WGS[b.wg].name : b.beruf}`, naehe: Math.round(bezug(s, b.id).naehe), partner: s.partner === b.id })),
    lage: [
      `Fächer: ${faecher(s).map((x) => FAECHER[x].name).join(', ')}`, `${s.verwarnungen} Verwarnungen`,
      ...(s.job ? [`Job: ${JOBS[s.job].name}`] : []), ...(s.amt ? [s.amt === 'rat' ? 'Mitglied im Studierendenrat' : 'WG-Sprecheramt'] : []),
      ...(s.blitz.kader ? [s.blitz.kapitaen ? 'führt die Querschläger an' : s.blitz.stamm ? 'Stammplatz im Blitzfang' : 'Ersatzbank im Blitzfang'] : []),
      ...(s.odile.offen ? ['nimmt geheimen Privatunterricht bei Odile Ferrant'] : []),
    ],
    bisher,
    chat: f ? { id: f.id, name: vorname(f.id), alter: alterJetzt(s, f), profil: `${f.wesen}. ${f.bio} Mag: ${f.vorlieben}`, verlauf: (s.aufwind.chats[f.id] ?? []).slice(-12), freundschaftlich: !passt(s, f) } : undefined,
  }
}

/** Fragt den eigenen Server. Gibt nach spätestens 10 Sekunden oder bei jedem Fehler null zurück. */
export async function frageServer(a: KiAnfrage): Promise<KiEreignis | null> {
  if (imArtefakt) return frageClaude(a)
  try {
    const r = await fetch('/api/ki', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a), signal: AbortSignal.timeout(KI_ZEITLIMIT_MS) })
    if (!r.ok) return null
    return pruefeAntwort(await r.json(), [...a.beziehungen.map((b) => b.id), ...(a.chat ? [a.chat.id] : [])])
  } catch { return null }
}
