import { useState } from 'react'
import { WERTE, WETTER, WGS } from '../inhalte/welt'
import { AKTIONEN, ROUTINEN, sperre, verfuegbar, type Aktion } from '../logik/aktionen'
import { datum, datumText, MONATE, PHASEN } from '../logik/kalender'
import type { Phase, Spiel, WertName } from '../logik/typen'
import { Aenderungen, Blatt, Wetterglas, Zeichen } from './Teile'

export interface Handeln {
  tue: (id: string, wahl?: string) => void
  frei: (text: string) => void
  naechster: () => void
  spring: (tage: number, routine: string) => void
}

function Karte({ p }: { p: number }) {
  return (
    <span className="kartenbild" aria-hidden="true"><svg viewBox="0 0 72 72" preserveAspectRatio="xMidYMax slice">
      {p === 0 && <><rect width="72" height="72" fill="#a9748a" /><circle cx="36" cy="46" r="15" fill="#ffe2a3" /><path d="M36 22v-9M18 31l-6-6M54 31l6-6" stroke="#ffe2a3" strokeWidth="3" strokeLinecap="round" /></>}
      {p === 1 && <><rect width="72" height="72" fill="#4f93a5" /><circle cx="46" cy="24" r="11" fill="#fff3cf" /><path d="M8 40q4-12 16-9q6-10 16-4q12-2 12 13z" fill="#e8f3ee" /></>}
      {p === 2 && <><rect width="72" height="72" fill="#132a44" /><path d="M48 34A17 17 0 1 1 32 12a14 14 0 0 0 16 22z" fill="#f4e3b2" /><circle cx="56" cy="16" r="1.8" fill="#fff" /><circle cx="14" cy="14" r="1.4" fill="#fff" /><circle cx="60" cy="40" r="1.2" fill="#fff" /></>}
      <path d="M0 58q9-9 18 0t18 0 18 0 18 0v14H0z" fill={['#546b8b', '#2f6476', '#1d3a53'][p]} />
    </svg></span>
  )
}

const FREIE_IDEEN = ['Auf den Nordturm klettern', 'Ein Lied für das Wolkenmeer schreiben', 'Eine geheime Nachtküche eröffnen']

export function Tag({ s, h, kiAktiv }: { s: Spiel; h: Handeln; kiAktiv: boolean }) {
  const [offen, setOffen] = useState(false)
  const [aktion, setAktion] = useState<Aktion | null>(null)
  const [frei, setFrei] = useState<string | null>(null)
  const [glas, setGlas] = useState<WertName | null>(null)
  const [sprung, setSprung] = useState<number | null>(null)
  const d = datum(s.tag)
  const zu = () => { setOffen(false); setAktion(null); setFrei(null) }
  const liste = s.phase === 3 ? [] : verfuegbar(s, s.phase)
  const gruppen = ['Studium', 'Leute', 'Draußen', 'Geld & Stadt', 'Ruhe'] as const
  const nimm = (a: Aktion) => { if (a.wahl) setAktion(a); else { zu(); h.tue(a.id) } }
  const lage = d.pruefungen ? 'Prüfungswoche' : d.ferien ? 'Ferien' : `Noch ${22 - d.tag + ((d.monat < 5 ? 3 : 8) - d.monat) * 28} Tage bis zu den Prüfungen`

  return (
    <main className="tagesansicht">
      <header className="kopf">
        <p>Jahr {d.jahr}, {d.semester}. Semester · {WGS[s.wg].name}</p>
        <h1>{datumText(s.tag)}</h1>
        <p>{WETTER[s.wetter].name}. {WETTER[s.wetter].text}</p>
      </header>
      <div className="glaeser">{(Object.keys(WERTE) as WertName[]).map((w) => <Wetterglas key={w} w={w} s={s} tippen={() => setGlas(w)} />)}</div>
      <p className="lage"><span>{lage}</span>{s.verwarnungen > 0 && <strong>{s.verwarnungen} von 3 Verwarnungen</strong>}{s.probezeit > 0 && <strong>Probezeit</strong>}</p>
      {d.tag === 1 && s.tag > 0 && <p className="lage"><span>{MONATE[d.monat]} beginnt: {s.merker.monatEin} Tropfen Einnahmen, {s.merker.monatAus} für Miete und Essen</span></p>}

      <ol className="karten">
        {PHASEN.map((name, p) => {
          const b = s.karten[p]
          if (s.phase === p) return (
            <li key={name} className={`karte jetzt p${p}`}>
              <button onClick={() => setOffen(true)}><Karte p={p} /><span><b>{name}</b><em>Was hast du vor?</em></span></button>
            </li>
          )
          return (
            <li key={name} className={`karte p${p} ${b ? 'getan' : 'spaeter'}`}>
              <Karte p={p} />
              <div><b>{name}{b ? `: ${b.titel}` : ''}</b>{b && <><p>{b.text}</p><Aenderungen liste={b.aenderungen} /></>}</div>
            </li>
          )
        })}
      </ol>
      {s.phase === 3 && <button className="haupt klebt" onClick={h.naechster}>Nächster Tag</button>}
      <div className="springen">
        <button className="zweit" onClick={() => setSprung(7)}>Woche überspringen</button>
        <button className="zweit" onClick={() => setSprung(28)}>Monat überspringen</button>
      </div>

      {glas && <Blatt titel={WERTE[glas].name} zu={() => setGlas(null)}><p className="gross">{Math.round(s.werte[glas])}{glas === 'geld' ? ' Tropfen' : ' von 100'}</p><p>{WERTE[glas].info}</p></Blatt>}

      {sprung && (
        <Blatt titel={sprung === 7 ? 'Eine Woche überspringen' : 'Einen Monat überspringen'} zu={() => setSprung(null)}>
          <p>Wie verbringst du die Zeit? Bei Prüfungen, Festen und anderen wichtigen Ereignissen hält das Spiel an.</p>
          <div className="stapel">{Object.entries(ROUTINEN).map(([id, r]) => <button key={id} className="option" onClick={() => { const n = sprung; setSprung(null); h.spring(n, id) }}><b>{r.name}</b><span>{r.info}</span></button>)}</div>
        </Blatt>
      )}

      {offen && s.phase !== 3 && (
        <Blatt titel={frei !== null ? 'Etwas anderes tun' : aktion ? aktion.frage ?? aktion.name : PHASEN[s.phase]} zu={zu} zurueck={aktion || frei !== null ? () => { setAktion(null); setFrei(null) } : undefined} key={aktion?.id ?? (frei !== null ? 'frei' : 'liste')}>
          {frei !== null ? (
            <form onSubmit={(e) => { e.preventDefault(); const t = frei.trim(); if (t) { zu(); h.frei(t) } }}>
              <label className="feld">Was hast du vor?<textarea autoFocus rows={3} maxLength={200} value={frei} onChange={(e) => setFrei(e.target.value)} /></label>
              <div className="stapel">{FREIE_IDEEN.map((i) => <button type="button" key={i} className="wahl" onClick={() => setFrei(i)}>{i}</button>)}</div>
              <p className="hinweis">{kiAktiv ? 'Die KI entscheidet, was daraus wird.' : 'Die KI ist gerade nicht aktiv. Stattdessen folgt ein passendes festes Ereignis.'}</p>
              <button className="haupt" disabled={!frei.trim()}>Loslegen</button>
            </form>
          ) : aktion ? (
            <div className="stapel">{aktion.wahl!(s).map((w) => (
              <button key={w.id} className="option" disabled={!!w.gesperrt} onClick={() => { zu(); h.tue(aktion.id, w.id) }}><b>{w.name}</b><span>{w.gesperrt ?? w.info}</span></button>
            ))}</div>
          ) : (
            <>
              {gruppen.map((g) => { const x = liste.filter((a) => a.gruppe === g); return x.length ? (
                <section key={g} className="gruppe"><h3>{g}</h3><div className="stapel">{x.map((a) => { const sp = sperre(s, a); return (
                  <button key={a.id} className="aktion" disabled={!!sp} onClick={() => nimm(a)}><Zeichen n={a.bild} /><span><b>{a.name}</b><em>{sp ?? a.info(s)}</em></span></button>
                ) })}</div></section>
              ) : null })}
              <button className="aktion eigen" onClick={() => setFrei('')}><Zeichen n="feder" /><span><b>Etwas anderes tun</b><em>Schreib selbst, was passieren soll</em></span></button>
            </>
          )}
        </Blatt>
      )}
    </main>
  )
}
export const aktionPasst = (s: Spiel, id: string) => {
  const a = AKTIONEN.find((x) => x.id === id)!
  if (s.phase === 3) return 'Der Tag ist vorbei'
  if (!a.phasen.includes(s.phase as Phase)) return `Geht ${a.phasen.map((p) => ['morgens', 'nachmittags', 'nachts'][p]).join(' oder ')}`
  return sperre(s, a)
}
