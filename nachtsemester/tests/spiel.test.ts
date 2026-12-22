import { writeFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { pruefeAntwort } from '../shared/ki'
import { FIGUREN } from '../src/inhalte/figuren'
import { EREIGNISSE, ereignis } from '../src/inhalte/ereignisse/index'
import { ZAUBER } from '../src/inhalte/welt'
import { AKTIONEN, beziehungsfrage, dateListe, freieAktion, fuehreAus, ROUTINEN, sperre, ueberspringe, verfuegbar, wische } from '../src/logik/aktionen'
import { ausblick, AUSZEICHNUNGEN, gesamtschnitt } from '../src/logik/ende'
import { datum } from '../src/logik/kalender'
import { fuelle } from '../src/logik/kern'
import { naechsterTag, neuesSpiel, waehle, weiter, type Start } from '../src/logik/spiel'
import type { Spiel } from '../src/logik/typen'
import { aus, chance, saat, setzeZufall } from '../src/logik/zufall'

const start: Start = { name: 'Test', geschlecht: 'n', orientierung: 'alle', herkunft: 'salzruh', wg: 'glashaus' }
beforeEach(() => setzeZufall(saat(7)))

/** Klickt sich durch alles, was gerade offen ist, und prüft dabei jeden sichtbaren Text. */
function klaere(s: Spiel, stil: 'erste' | 'zufall', gesehen: Set<string>) {
  for (let i = 0; i < 60 && s.aktuell && !s.ende; i++) {
    const a = s.aktuell
    if (a.art === 'ereignis') {
      const e = ereignis(a.id)!
      gesehen.add(a.id)
      const text = fuelle(typeof e.text === 'function' ? e.text(s, a.k) : e.text, s, a.k)
      expect(text + fuelle(e.titel, s, a.k), a.id).not.toMatch(/\{|\}|undefined|NaN/)
      const offen = e.optionen.map((o, j) => ({ o, j })).filter(({ o }) => (!o.braucht || o.braucht(s, a.k)) && (!o.zauber || s.zauber.includes(o.zauber)))
      expect(offen.length, `${a.id} hat keine wählbare Option`).toBeGreaterThan(0)
      waehle(s, stil === 'erste' ? offen[0].j : aus(offen).j)
      expect((s.aktuell as unknown as { text: string }).text, a.id).not.toMatch(/\{|\}|undefined|NaN/)
    } else weiter(s)
    for (const w of Object.values(s.werte)) expect(Number.isFinite(w)).toBe(true)
  }
  if (!s.ende) expect(s.aktuell).toBeNull()
}

describe('Inhalte', () => {
  it('hat über 100 feste Ereignisse mit eindeutigen Namen und gültigen Verweisen', () => {
    expect(EREIGNISSE.length).toBeGreaterThanOrEqual(100)
    expect(new Set(EREIGNISSE.map((e) => e.id)).size).toBe(EREIGNISSE.length)
    for (const e of EREIGNISSE) {
      expect(e.optionen.length, e.id).toBeGreaterThanOrEqual(2)
      for (const o of e.optionen) {
        for (const a of [o.ergebnis, o.daneben]) {
          if (!a) continue
          if (a.spaeter) expect(ereignis(a.spaeter.id), `${e.id} → ${a.spaeter.id}`).toBeDefined()
          for (const id of Object.keys(a.bez ?? {})) expect(FIGUREN.some((f) => f.id === id), id).toBe(true)
        }
        if (o.zauber) expect(ZAUBER.some((z) => z.id === o.zauber)).toBe(true)
        if (o.probe && e.id !== 'x') expect(o.daneben, `${e.id}: Probe ohne Fehlschlag`).toBeDefined()
      }
    }
  })
  it('jede Option jedes Ereignisses funktioniert, bei Erfolg und Fehlschlag', () => {
    for (const e of EREIGNISSE) for (let i = 0; i < e.optionen.length; i++) for (const z of [0, 0.9999]) {
      setzeZufall(saat(3))
      const s = neuesSpiel(start)
      s.warteschlange = []; s.zauber = ZAUBER.map((x) => x.id); s.partner = 'juno'; s.werte.geld = 200; s.verwarnungen = 1; s.amt = 'rat'
      s.dinge.spickglas = 1; s.merker.empfehlungen = 1; s.beziehungen.kim = { naehe: 40, romantik: 40, zuletzt: 0 }
      s.zeugnisse = [{ semester: 1, schnitt: 2, noten: [{ fach: 'glaslehre', note: 2 }] }]
      s.aktuell = { art: 'ereignis', id: e.id, k: { figur: e.figur === 'partner' ? 'juno' : e.figur ? 'kim' : undefined, fach: 'glaslehre', runde: 1, punkte: 1, gegnerPunkte: 0, gegner: 'Kap Ohm', variante: 1, ort: 'mole' } }
      const o = e.optionen[i]
      if (o.braucht && !o.braucht(s, (s.aktuell as unknown as { k: object }).k)) continue
      setzeZufall(() => z)
      waehle(s, i)
      expect(s.aktuell?.art, `${e.id} Option ${i}`).toBe('ergebnis')
      expect((s.aktuell as unknown as { text: string }).text, e.id).not.toMatch(/\{|\}|undefined|NaN/)
      weiter(s)
    }
  })
  it('kennt nur erwachsene Figuren', () => { for (const f of FIGUREN) expect(f.alter).toBeGreaterThanOrEqual(18) })
  it('bietet für jede Kombination passende Aufwind-Profile', () => {
    for (const g of ['w', 'm', 'n'] as const) for (const o of ['frauen', 'maenner', 'alle'] as const) {
      const s = neuesSpiel({ ...start, geschlecht: g, orientierung: o })
      let n = 0
      for (const f of FIGUREN) { s.aufwind.wischTag = -1; if (wische(s, f.id, true) === 'match') n++ }
      expect(n, `${g}/${o}`).toBeGreaterThan(3)
    }
  })
})

describe('Sieben Jahre', () => {
  const alleGesehen = new Set<string>()
  it('Tag für Tag mit zufälligen Aktionen ohne Fehler bis zum Ende', () => {
    const benutzt = new Set<string>()
    for (let n = 0; n < 14; n++) {
      setzeZufall(saat(100 + n))
      const s = neuesSpiel({ ...start, orientierung: n % 5 === 0 ? 'niemand' : 'alle', geschlecht: (['w', 'm', 'n'] as const)[n % 3], wg: (['dachboden', 'kesselraum', 'glashaus', 'leuchtturm'] as const)[n % 4] })
      klaere(s, 'zufall', alleGesehen)
      while (!s.ende) {
        while (s.phase !== 3 && !s.ende) {
          if (chance(0.02)) freieAktion(s, 'Ich will in der Bibliothek lernen', false)
          else {
            const l = verfuegbar(s, s.phase).filter((a) => !sperre(s, a) && (!a.wahl || a.wahl(s).some((w) => !w.gesperrt)))
            const a = s.werte.gesundheit < 35 && s.phase === 2 ? AKTIONEN.find((x) => x.id === 'schlafen')! : aus(l)
            const w = a.wahl ? aus(a.wahl(s).filter((x) => !x.gesperrt)).id : undefined
            expect(fuehreAus(s, a.id, w), a.id).toBe(true)
            benutzt.add(a.id)
          }
          klaere(s, 'zufall', alleGesehen)
        }
        if (!s.partner && chance(0.1)) wische(s, aus(FIGUREN).id, true)
        const lieb = s.aufwind.matches.find((id) => (s.beziehungen[id]?.romantik ?? 0) >= 50)
        if (lieb && !s.partner) { beziehungsfrage(s, lieb); klaere(s, 'zufall', alleGesehen) }
        naechsterTag(s)
        klaere(s, 'zufall', alleGesehen)
      }
      expect(ausblick(s).join()).not.toMatch(/undefined|\{/)
      AUSZEICHNUNGEN.forEach((a) => a.wenn(s)); dateListe(s)
    }
    expect(AKTIONEN.map((a) => a.id).filter((a) => !benutzt.has(a) && !['odile', 'privat'].includes(a))).toEqual([])
  }, 120_000)

  it('mit Zeitraffer und Routinen, inklusive Odiles Geschichte', () => {
    const bericht: string[] = []
    for (const r of Object.keys(ROUTINEN)) for (let n = 0; n < 5; n++) {
      setzeZufall(saat(n * 31 + 5))
      const s = neuesSpiel(start)
      klaere(s, 'erste', alleGesehen)
      let stopps = 0
      while (!s.ende && stopps < 3000) {
        ueberspringe(s, n % 2 ? 7 : 28, r)
        klaere(s, n % 3 ? 'zufall' : 'erste', alleGesehen)
        if (s.phase === 3 && !s.ende) { naechsterTag(s); klaere(s, 'erste', alleGesehen) }
        for (let i = 0; i < 2 && s.phase !== 3 && !s.ende; i++) { fuehreAus(s, 'zaubern'); klaere(s, 'erste', alleGesehen) }
        if (s.phase === 2 && !s.ende) { fuehreAus(s, 'odile'); klaere(s, 'erste', alleGesehen) }
        else if (s.phase === 1 && !s.ende) { fuehreAus(s, 'sprechstunde', 'vossberg'); klaere(s, 'erste', alleGesehen) }
        stopps++
      }
      expect(s.ende).not.toBeNull()
      const w = s.werte
      bericht.push(`${r.padEnd(11)} ${s.ende!.padEnd(9)} J${datum(s.tag).jahr} Ø${gesamtschnitt(s).toFixed(2)} Stopps ${stopps} L${w.laune | 0} G${w.gesundheit | 0} W${w.wissen | 0} A${w.ausstrahlung | 0} M${w.magie | 0} R${w.ruf | 0} €${w.geld | 0} Zauber ${s.zauber.length} Odile ${s.odile.kapitel} Amt ${s.amt} Blitz ${s.blitz.kapitaen ? 'K' : s.blitz.stamm ? 'S' : s.blitz.kader ? 'E' : '-'} ${s.blitz.siege}:${s.blitz.niederlagen}`)
    }
    if (process.env.BERICHT) writeFileSync(process.env.BERICHT, bericht.join('\n') + '\nNie gesehen: ' + EREIGNISSE.map((e) => e.id).filter((e) => !alleGesehen.has(e)).join(', '))
  }, 120_000)

  it('erreicht im Verlauf den Großteil aller Ereignisse', () => { expect(alleGesehen.size).toBeGreaterThan(EREIGNISSE.length * 0.9) })
})

describe('KI-Antworten', () => {
  const gut = { titel: 'T', text: 'Text', figur: 'juno', optionen: [{ text: 'a', ergebnis: 'b', werte: { laune: 99, geld: -40, unsinn: 5 }, naehe: 50 }, { text: 'c', ergebnis: 'd', werte: {}, naehe: 0 }] }
  it('begrenzt Änderungen auf ±15 und verwirft Unbekanntes', () => {
    const a = pruefeAntwort(gut, ['juno'])!
    expect(a.optionen[0].werte).toEqual({ laune: 15, geld: -15 })
    expect(a.optionen[0].naehe).toBe(15)
    expect(pruefeAntwort(gut, ['kim'])!.figur).toBe('')
  })
  it('lehnt kaputte Antworten ab', () => {
    for (const x of [null, 'x', {}, { ...gut, optionen: [gut.optionen[0]] }, { ...gut, optionen: Array(5).fill(gut.optionen[0]) }, { ...gut, titel: '' }, { ...gut, optionen: [{ text: 'a' }, { text: 'b' }] }]) expect(pruefeAntwort(x, [])).toBeNull()
  })
})
