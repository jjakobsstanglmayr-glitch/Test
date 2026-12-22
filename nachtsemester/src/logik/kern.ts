import { FIGUREN, LEHRENDE, figur, vorname, type Figur } from '../inhalte/figuren'
import { FAECHER, ORTE, SEMESTERPLAN, WERTE, WGS } from '../inhalte/welt'
import type { Aenderung, FachId, Kontext, LehrId, ProbeWert, Spiel, WertName } from './typen'
import { datum } from './kalender'
import { aus, ganz } from './zufall'

export const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))

export function wert(s: Spiel, w: WertName, d: number) {
  // Gute Laune und Gesundheit lassen sich nicht endlos stapeln
  if (d > 0 && (w === 'laune' || w === 'gesundheit')) d *= Math.min(1, (1 - s.werte[w] / 120) * 1.9)
  s.werte[w] = w === 'geld' ? klemme(s.werte.geld + d, -200, 9999) : klemme(s.werte[w] + d, 0, 100)
}
/** Alltagsgewinn: wird kleiner, je näher man der Grenze des eigenen Studienjahrs kommt. */
export function uebung(s: Spiel, w: WertName, d: number) {
  const grenze = 34 + 10 * datum(s.tag).jahr
  wert(s, w, d * Math.max(0.03, 1 - s.werte[w] / grenze))
}
/** Änderung durch ein Ereignis: Gewinne bei langfristigen Werten flachen ab, wenn man seinem Jahrgang weit voraus ist. */
export function ereignisWert(s: Spiel, w: WertName, d: number) {
  const langfristig = w === 'wissen' || w === 'magie' || w === 'ausstrahlung' || w === 'ruf'
  wert(s, w, d > 0 && langfristig ? d * klemme(1.35 - s.werte[w] / (40 + 9 * datum(s.tag).jahr), 0.15, 1) : d)
}
export function bezug(s: Spiel, id: string) {
  return (s.beziehungen[id] ??= { naehe: figur(id)?.start ?? 0, romantik: 0, zuletzt: s.tag })
}
export function naehe(s: Spiel, id: string, d: number) {
  if (!figur(id)) return
  const b = bezug(s, id)
  b.naehe = klemme(b.naehe + d, -100, 100)
  b.zuletzt = s.tag
}
export function passt(s: Spiel, f: Figur): boolean {
  if (s.orientierung === 'niemand' || !f.mag.includes(s.geschlecht)) return false
  return s.orientierung === 'alle' || (s.orientierung === 'frauen' ? f.geschlecht === 'w' : f.geschlecht === 'm') || (f.geschlecht === 'n')
}
export function romantik(s: Spiel, id: string, d: number) {
  const f = figur(id)
  if (!f || !passt(s, f)) return
  const b = bezug(s, id)
  b.romantik = klemme(b.romantik + d, 0, 100)
}
export function gunst(s: Spiel, id: LehrId, d: number) { s.gunst[id] = klemme(s.gunst[id] + d, 0, 100) }
export const faecher = (s: Spiel): FachId[] => SEMESTERPLAN[datum(s.tag).semester - 1]
export function lernen(s: Spiel, fach: FachId, d: number) {
  const alt = s.lernstand[fach] ?? 0
  if (d > 0 && s.wg === 'leuchtturm') d *= 1.2
  if (d > 0 && s.dinge.atlas) d *= 1.12
  s.lernstand[fach] = klemme(alt + (d > 0 ? d * (1 - alt / 108) : d), 0, 100)
}
export const lernenAlle = (s: Spiel, d: number) => faecher(s).forEach((f) => lernen(s, f, d))
export function trainieren(s: Spiel, d: number) {
  const alt = s.blitz.training
  if (d > 0 && s.wg === 'kesselraum') d *= 1.25
  s.blitz.training = klemme(alt + (d > 0 ? d * (1 - alt / 105) : d), 0, 100)
}
export const notiz = (s: Spiel, text: string) => { s.chronik.push({ tag: s.tag, text }); if (s.chronik.length > 160) s.chronik.splice(0, s.chronik.length - 160) }
export const einreihen = (s: Spiel, id: string, k: Kontext = {}, vorn = false) => { vorn ? s.warteschlange.unshift({ id, k }) : s.warteschlange.push({ id, k }) }
export const planen = (s: Spiel, id: string, tage: [number, number], k: Kontext = {}) => { s.geplant.push({ tag: s.tag + ganz(tage[0], tage[1]), id, k }) }
export function verwarnen(s: Spiel, n: number) {
  s.verwarnungen = Math.max(0, s.verwarnungen + n)
  if (n > 0 && s.verwarnungen >= 3 && !s.warteschlange.some((w) => w.id === 'anhoerung')) einreihen(s, 'anhoerung')
}
export const hat = (s: Spiel, m: string) => (s.merker[m] ?? 0) > 0

/** Leute, die man persönlich kennt: alle Studierenden und die Matches aus der App. */
export const bekannte = (s: Spiel) => FIGUREN.filter((f) => f.wg || s.aufwind.matches.includes(f.id))
export const studierende = FIGUREN.filter((f) => f.wg)
export const besteFreunde = (s: Spiel) => studierende.filter((f) => bezug(s, f.id).naehe >= 15).sort((a, b) => bezug(s, b.id).naehe - bezug(s, a.id).naehe)
export function rivale(s: Spiel): Figur { return [...studierende].sort((a, b) => bezug(s, a.id).naehe - bezug(s, b.id).naehe)[0] }
export function waehleFigur(s: Spiel, w: string): string | undefined {
  if (w === 'freund') { const f = besteFreunde(s).slice(0, 5); return f.length ? aus(f).id : aus(studierende.filter((x) => bezug(s, x.id).naehe > -10)).id }
  if (w === 'rivale') return rivale(s).id
  if (w === 'mitbewohner') return aus(studierende.filter((f) => f.wg === s.wg)).id
  if (w === 'partner') return s.partner ?? undefined
  if (w === 'bekannt') return aus(studierende.filter((x) => bezug(s, x.id).naehe > -30)).id
  return w
}
export const alterJetzt = (s: Spiel, f: Figur) => f.alter + datum(s.tag).jahr - 1

export function trennen(s: Spiel, grund: number) {
  if (!s.partner) return
  const id = s.partner
  naehe(s, id, grund)
  bezug(s, id).romantik = 5
  notiz(s, `Trennung von ${vorname(id)}.`)
  s.partner = null
  s.merker.getrennt = (s.merker.getrennt ?? 0) + 1
}

const FORM = { w: { er: 'sie', ihn: 'sie', ihm: 'ihr' }, m: { er: 'er', ihn: 'ihn', ihm: 'ihm' } }
const gross = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
/** Ersetzt {name}, {F}, {er} usw. Nichtbinäre Figuren werden mit Namen statt Pronomen genannt. */
export function fuelle(text: string, s: Spiel, k: Kontext): string {
  const f = k.figur ? figur(k.figur) : undefined
  const n = k.figur ? vorname(k.figur) : 'jemand'
  const p = f && f.geschlecht !== 'n' ? FORM[f.geschlecht] : { er: n, ihn: n, ihm: n }
  const lehr = k.fach ? LEHRENDE[FAECHER[k.fach].lehrend].name.replace(/^(Prof\.|Dr\.|Dozent) /, '') : ''
  const m: Record<string, string> = {
    name: s.name, F: n, ...p, Er: gross(p.er), Ihn: gross(p.ihn), Ihm: gross(p.ihm),
    wg: WGS[s.wg].name, fach: k.fach ? FAECHER[k.fach].name : 'Wolkenkunde', lehr,
    ort: ORTE.find((o) => o.id === k.ort)?.name ?? 'Unterwind', gegner: k.gegner ?? 'das andere Team', partner: s.partner ? vorname(s.partner) : 'niemand',
  }
  // Genitiv: "{F}s" wird bei Namen auf s, x, z zu "Linus’"
  if (/[sxz]$/.test(n)) text = text.replaceAll('{F}s', '{F}’')
  return text.replace(/\{(\w+)\}/g, (ganzes, w) => m[w] ?? ganzes)
}

export function probeStand(s: Spiel, w: ProbeWert, k: Kontext): number {
  if (w === 'training') return s.blitz.training
  if (w === 'naehe') return k.figur ? bezug(s, k.figur).naehe : 0
  if (w === 'lernstand') return k.fach ? s.lernstand[k.fach] ?? 0 : 0
  return s.werte[w]
}
export const erfolgschance = (s: Spiel, p: [ProbeWert, number], k: Kontext) => {
  const leine = p[0] === 'training' && s.dinge.lenkleine ? 0.07 : 0
  return klemme(0.55 + (probeStand(s, p[0], k) - p[1]) * 0.012 + leine, 0.08, 0.95)
}

type Bild = { w: Spiel['werte']; b: Record<string, number>; t: number; l: number; v: number }
export const schnappschuss = (s: Spiel): Bild => ({
  w: { ...s.werte }, b: Object.fromEntries(Object.entries(s.beziehungen).map(([i, b]) => [i, b.naehe])),
  t: s.blitz.training, l: faecher(s).reduce((x, f) => x + (s.lernstand[f] ?? 0), 0) / 3, v: s.verwarnungen,
})
export function unterschied(a: Bild, s: Spiel, mitBez = true): Aenderung[] {
  const b = schnappschuss(s)
  const r: Aenderung[] = []
  const neu = (name: string, alt: number, jetzt: number) => { const d = Math.round(jetzt) - Math.round(alt); if (d) r.push({ name, delta: d }) }
  for (const w of Object.keys(WERTE) as WertName[]) neu(WERTE[w].name, a.w[w], b.w[w])
  neu('Lernstand', a.l, b.l)
  neu('Training', a.t, b.t)
  neu('Verwarnung', a.v, b.v)
  if (mitBez) for (const id of Object.keys(b.b)) neu(vorname(id), a.b[id] ?? figur(id)?.start ?? 0, b.b[id])
  return r
}

const STUFEN = [1, 1.3, 1.7, 2, 2.3, 2.7, 3, 3.3, 3.7, 4, 5]
/** Rechnet Prüfungspunkte (0–100) in eine Note um. Ohne Punkte (nicht angetreten): 5,0. */
export function noteAus(punkte: number | undefined): number {
  if (punkte === undefined) return 5
  const roh = klemme(5.15 - punkte / 19, 1, 5)
  return roh > 4.15 ? 5 : STUFEN.reduce((a, b) => (Math.abs(b - roh) < Math.abs(a - roh) ? b : a))
}
/** Höhere Jahrgänge werden strenger geprüft, dafür bringt man mehr Wissen mit. */
export const pruefungsPunkte = (s: Spiel, fach: FachId) => (s.lernstand[fach] ?? 0) * 0.68 + s.werte.wissen * 0.24 + s.werte.magie * 0.08 - (datum(s.tag).jahr - 1) * 3
