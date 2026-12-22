import { EREIGNISSE, ereignis } from '../inhalte/ereignisse/index'
import { HERKUNFT, TEAMS, WETTER } from '../inhalte/welt'
import { figur } from '../inhalte/figuren'
import type { Ausgang, Ereignis, FachId, HerkunftId, Kontext, Geschlecht, Orientierung, Spiel, WertName, WetterId, WgId } from './typen'
import { datum, LETZTER_TAG } from './kalender'
import { bezug, noteAus, einreihen, ereignisWert, erfolgschance, faecher, fuelle, gunst, klemme, lernenAlle, naehe, notiz, planen, romantik, schnappschuss, trainieren, unterschied, verwarnen, waehleFigur, wert } from './kern'
import { chance, gewichtet, wuerfel } from './zufall'

export interface Start { name: string; geschlecht: Geschlecht; orientierung: Orientierung; herkunft: HerkunftId; wg: WgId }

export function neuesSpiel(a: Start): Spiel {
  const s: Spiel = {
    version: 1, ...a, tag: 0, phase: 0, karten: [null, null, null], wetter: 'nebel',
    werte: { laune: 62, gesundheit: 66, wissen: 10, ausstrahlung: 16, magie: 8, ruf: 14, geld: 50 },
    lernstand: {}, zeugnisse: [], probezeit: 0, beziehungen: {},
    gunst: { odile: 0, vossberg: 8, karadag: 12, zwirner: 10, nkemelu: 10, muckenfuss: 6, brandvik: 4 },
    merker: {}, geplant: [], gesehen: {}, warteschlange: [], aktuell: null, chronik: [], verwarnungen: 0,
    job: null, schichten: { glas: 0, kneipe: 0, drachen: 0, schmuggel: 0 },
    blitz: { training: 0, angemeldet: false, kader: false, stamm: false, kapitaen: false, siege: 0, niederlagen: 0, pokale: 0 },
    amt: null, amtZuletzt: 0, odile: { offen: false, kapitel: 0, stunden: 0 }, zauber: ['taukuss'], zauberFortschritt: 0,
    dinge: {}, partner: null,
    aufwind: { angesehen: [], matches: [], wischTag: -1, wische: 0, chats: {}, chatTag: {}, offen: {} },
    ende: null, kiNr: 0,
  }
  for (const [w, d] of Object.entries(HERKUNFT[a.herkunft].werte)) wert(s, w as WertName, d)
  notiz(s, `Ankunft an der Sturmwarte, Einzug in die WG.`)
  einreihen(s, 'ankunft')
  oeffnen(s)
  return s
}

/** Führt eine Änderung auf einer Kopie aus, damit React den neuen Stand erkennt. */
export function mit(s: Spiel, f: (n: Spiel) => void): Spiel { const n = structuredClone(s); f(n); return n }

export function oeffnen(s: Spiel) {
  while (!s.aktuell && s.warteschlange.length && !s.ende) {
    const w = s.warteschlange.shift()!
    const e = ereignis(w.id)
    if (!e) continue
    const k = { ...w.k }
    if (e.figur && !k.figur) k.figur = waehleFigur(s, e.figur)
    if (e.figur === 'partner' && !k.figur) continue
    s.gesehen[e.id] = s.tag
    s.aktuell = { art: 'ereignis', id: e.id, k }
  }
}

export function moeglich(s: Spiel, e: Ereignis) {
  const zuletzt = s.gesehen[e.id]
  if (zuletzt !== undefined && (e.einmalig || s.tag - zuletzt < (e.pause ?? 200))) return false
  if (e.figur === 'partner' && !s.partner) return false
  return !e.wenn || e.wenn(s)
}
export function zufallsEreignis(s: Spiel, tags: string[]): Ereignis | null {
  const liste = EREIGNISSE.filter((e) => e.bei?.some((t) => tags.includes(t)) && moeglich(s, e))
  // Noch nie gesehene Ereignisse zuerst bevorzugen
  return liste.length ? gewichtet(liste, (e) => (e.gewicht ?? 1) * (s.gesehen[e.id] === undefined ? 3 : 1)) : null
}

export function wende(s: Spiel, a: Ausgang, k: Kontext) {
  for (const [w, d] of Object.entries(a.werte ?? {})) ereignisWert(s, w as WertName, d)
  if (a.naehe && k.figur) naehe(s, k.figur, a.naehe)
  if (a.romantik && k.figur) romantik(s, k.figur, a.romantik)
  for (const [id, d] of Object.entries(a.bez ?? {})) naehe(s, id, d)
  for (const [id, d] of Object.entries(a.gunst ?? {})) gunst(s, id as never, d)
  if (a.lern) lernenAlle(s, a.lern)
  if (a.training) trainieren(s, a.training)
  for (const [m, d] of Object.entries(a.merke ?? {})) s.merker[m] = (s.merker[m] ?? 0) + d
  if (a.verwarnung) verwarnen(s, a.verwarnung)
  if (a.spaeter) planen(s, a.spaeter.id, a.spaeter.tage, k)
  a.wirkung?.(s, k)
}

export function waehle(s: Spiel, i: number) {
  const akt = s.aktuell
  if (akt?.art === 'ereignis') {
    const e = ereignis(akt.id)!
    const o = e.optionen[i]
    if (!o || (o.braucht && !o.braucht(s, akt.k)) || (o.zauber && !s.zauber.includes(o.zauber))) return
    const vorher = schnappschuss(s)
    const gelungen = o.probe ? chance(erfolgschance(s, o.probe, akt.k)) : undefined
    const a = gelungen === false && o.daneben ? o.daneben : o.ergebnis
    const opt = typeof o.text === 'function' ? o.text(s, akt.k) : o.text
    wende(s, a, akt.k)
    const text = fuelle(typeof a.text === 'function' ? a.text(s, akt.k) : a.text, s, akt.k)
    if (e.id !== 'zeugnis') notiz(s, `${fuelle(e.titel, s, akt.k)}: ${fuelle(opt, s, akt.k)}`)
    s.aktuell = { art: 'ergebnis', titel: fuelle(e.titel, s, akt.k), text, aenderungen: unterschied(vorher, s), gelungen, figur: akt.k.figur }
  } else if (akt?.art === 'ki') {
    const o = akt.ereignis.optionen[i]
    if (!o) return
    const vorher = schnappschuss(s)
    for (const [w, d] of Object.entries(o.werte)) ereignisWert(s, w as WertName, klemme(d, -15, 15))
    const f = figur(akt.ereignis.figur) ? akt.ereignis.figur : undefined
    if (f) naehe(s, f, klemme(o.naehe, -15, 15))
    notiz(s, `${akt.ereignis.titel}: ${o.text}`)
    s.aktuell = { art: 'ergebnis', titel: akt.ereignis.titel, text: o.ergebnis, aenderungen: unterschied(vorher, s), figur: f, ki: true }
  }
}

export function weiter(s: Spiel) {
  if (s.aktuell && (s.aktuell.art === 'ergebnis' || s.aktuell.art === 'zeitraffer')) s.aktuell = null
  if (s.merker.ende_abschluss) { s.ende = 'abschluss'; return }
  if (s.merker.ende_rauswurf) { s.ende = 'rauswurf'; return }
  oeffnen(s)
}

function neuesWetter(s: Spiel): WetterId {
  const m = datum(s.tag).monat
  const winter = m >= 2 && m <= 4
  const g: Record<WetterId, number> = { klar: 24, nebel: 20, regen: 18, gewitter: m >= 6 ? 20 : 12, schnee: winter ? 22 : 0, sturm: 10, nordlicht: winter ? 7 : 3 }
  return gewichtet(Object.keys(WETTER) as WetterId[], (w) => g[w])
}

export function schnittLetztes(s: Spiel) { return s.zeugnisse.at(-1)?.schnitt ?? 3 }

export function zeugnisErstellen(s: Spiel) {
  const noten = faecher(s).map((fach) => ({ fach, note: noteAus(s.merker['p_' + fach]) }))
  for (const f of faecher(s)) delete s.merker['p_' + f]
  const schnitt = Math.round((noten.reduce((x, n) => x + n.note, 0) / 3) * 10) / 10
  s.zeugnisse.push({ semester: datum(s.tag).semester, noten, schnitt })
  const durch = noten.filter((n) => n.note > 4).length
  s.probezeit = durch >= 2 ? s.probezeit + 1 : 0
  wert(s, 'ruf', schnitt <= 1.7 ? 6 : schnitt <= 2.5 ? 3 : schnitt > 4 ? -6 : 0)
  notiz(s, `Zeugnis Semester ${datum(s.tag).semester}: Schnitt ${schnitt.toFixed(1).replace('.', ',')}`)
  einreihen(s, 'zeugnis')
  if (s.probezeit >= 2) einreihen(s, 'leistung-raus')
}

const FESTE: Record<string, string[]> = {
  '0-3': ['fest-glaeser-a', 'fest-glaeser-b'], '2-21': ['fest-laternen-a', 'fest-laternen-b'],
  '5-14': ['fest-tauball-a', 'fest-tauball-b'], '7-21': ['fest-blitze-a', 'fest-blitze-b'],
}
const SPIELTAGE = ['1-14', '2-14', '6-14', '7-14', '8-7']

export function naechsterTag(s: Spiel) {
  if (s.ende) return
  s.tag++
  s.phase = 0
  s.karten = [null, null, null]
  s.wetter = neuesWetter(s)
  const d = datum(s.tag)
  // Alltag
  s.werte.laune += (50 - s.werte.laune) * 0.045
  s.werte.gesundheit += (60 - s.werte.gesundheit) * 0.04
  if (s.werte.ruf > 35) s.werte.ruf -= (s.werte.ruf - 35) * 0.004
  if (s.werte.ausstrahlung > 45) s.werte.ausstrahlung -= 0.08
  for (const b of Object.values(s.beziehungen)) {
    if (s.tag - b.zuletzt > 14) { b.naehe *= 0.997; b.romantik = Math.max(0, b.romantik - 0.35) }
  }
  for (const f of Object.keys(s.lernstand) as FachId[]) s.lernstand[f] = Math.max(0, s.lernstand[f]! - 0.48)
  if (s.blitz.training > 0) s.blitz.training = Math.max(0, s.blitz.training - 0.25)

  if (d.tag === 1) {
    const stipendium = d.ferien ? 42 : schnittLetztes(s) <= 2 ? 62 : schnittLetztes(s) <= 3.2 ? 50 : 40
    const einnahmen = stipendium + (s.amt === 'rat' ? 14 : s.amt === 'wg' ? 6 : 0) + (s.merker.stipendium_plus ? 6 : 0)
    const ausgaben = 58 + d.jahr * 5
    wert(s, 'geld', einnahmen - ausgaben)
    s.merker.monatEin = einnahmen
    s.merker.monatAus = ausgaben
    if (d.monat === 0 || d.monat === 5) { s.lernstand = {} }
    if (d.monat === 0 && d.jahr > 1) { verwarnen(s, -1); einreihen(s, 'neues-jahr') }
  }
  if (s.tag >= LETZTER_TAG) { einreihen(s, 'abschlussfeier'); oeffnen(s); return }

  const heute = `${d.monat}-${d.tag}`
  if (FESTE[heute]) einreihen(s, FESTE[heute][(d.jahr - 1) % 2])
  if (d.monat === 0 && d.tag === 10) einreihen(s, 'wahl-wg')
  if (d.monat === 0 && d.tag === 17 && d.jahr >= 3 && s.amt === 'wg') einreihen(s, 'wahl-rat')
  if (((d.monat === 0 && d.tag === 12) || (d.monat === 5 && d.tag === 10)) && s.blitz.angemeldet && !s.blitz.kader) einreihen(s, 'probespiel')
  if (s.blitz.kader && !s.blitz.stamm && s.blitz.training >= 38 && d.tag === 6 && !d.ferien) einreihen(s, 'stammplatz')
  if (s.blitz.stamm && !s.blitz.kapitaen && s.blitz.training >= 62 && d.jahr >= 3 && d.tag === 8 && (d.monat === 0 || d.monat === 5)) einreihen(s, 'kapitaen')
  const spieltag = SPIELTAGE.indexOf(heute)
  if (spieltag >= 0 && s.blitz.kader) einreihen(s, s.blitz.stamm ? 'turnier' : 'ersatzbank', { runde: 1, punkte: 0, gegnerPunkte: 0, gegner: TEAMS[spieltag], variante: spieltag === 4 ? 9 : Math.floor(wuerfel() * 3) })
  if (d.pruefungen && [22, 24, 26].includes(d.tag)) einreihen(s, 'pruefung', { fach: faecher(s)[(d.tag - 22) / 2] })
  if ((d.monat === 3 || d.monat === 8) && d.tag === 28) zeugnisErstellen(s)
  if (d.monat === 4 && d.tag === 2) einreihen(s, 'ferien-winter')
  if (d.monat === 9 && d.tag === 2) einreihen(s, 'ferien-sommer')

  // Spätere Folgen früherer Entscheidungen
  s.geplant = s.geplant.filter((g) => { if (g.tag <= s.tag) { einreihen(s, g.id, g.k); return false } return true })

  // Notlagen
  const alarm = (id: string, wenn: boolean, pause = 25) => { if (wenn && s.tag - (s.gesehen[id] ?? -999) >= pause) einreihen(s, id) }
  alarm('krank', s.werte.gesundheit <= 12)
  alarm('krise', s.werte.laune <= 10)
  alarm('mahnung', s.werte.geld <= -50, 40)
  if (s.amt && !d.ferien) alarm('amt-mahnung', s.tag - s.amtZuletzt > 24, 14)
  if (s.partner) alarm('beziehung-kuehl', bezug(s, s.partner).romantik < 25, 20)
  oeffnen(s)
}


