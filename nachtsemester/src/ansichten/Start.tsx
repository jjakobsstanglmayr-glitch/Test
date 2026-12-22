import { useState } from 'react'
import { HERKUNFT, WGS } from '../inhalte/welt'
import { kurzDatum } from '../logik/kalender'
import { loesche } from '../logik/speicher'
import type { Start } from '../logik/spiel'
import type { Geschlecht, HerkunftId, Orientierung, Spiel, WgId } from '../logik/typen'
import { Zeichen } from './Teile'

export function Titel({ staende, laden, neu, aktualisieren }: { staende: (Spiel | null)[]; laden: (n: number) => void; neu: (n: number) => void; aktualisieren: () => void }) {
  const [frage, setFrage] = useState<number | null>(null)
  return (
    <main className="titel">
      <h1>Nachtsemester</h1>
      <p className="unterzeile">Sieben Jahre an der Sturmwarte, der Universität für Wettermagie.</p>
      <div className="staende">
        {staende.map((s, i) => (
          <section key={i} className="stand">
            {s ? (
              <>
                <button className="stand-haupt" onClick={() => laden(i)}>
                  <b>{s.name}</b><span>{WGS[s.wg].name} · {s.ende ? (s.ende === 'abschluss' ? 'Studium abgeschlossen' : 'Studium vorzeitig beendet') : kurzDatum(s.tag)}</span><em>{s.ende ? 'Bilanz ansehen' : 'Weiterspielen'}</em>
                </button>
                {frage === i
                  ? <div className="bestaetigen"><span>Diesen Spielstand endgültig löschen?</span><button onClick={() => { loesche(i); setFrage(null); aktualisieren() }}>Löschen</button><button onClick={() => setFrage(null)}>Behalten</button></div>
                  : <button className="leise" onClick={() => setFrage(i)}>Löschen</button>}
              </>
            ) : <button className="stand-haupt leer" onClick={() => neu(i)}><b>Neues Leben</b><span>Spielstand {i + 1} ist frei</span></button>}
          </section>
        ))}
      </div>
    </main>
  )
}

const NAMEN: Record<Geschlecht, string[]> = {
  w: ['Alva Brennecke', 'Mina Tidemann', 'Jette Sorge', 'Leyla Amrum', 'Frida Osterloh', 'Nives Kaltenbach', 'Zora Lindqvist'],
  m: ['Emil Tidemann', 'Jasper Kolk', 'Timur Amrum', 'Anton Osterloh', 'Bela Kaltenbach', 'Nils Brennecke', 'Levi Sorge'],
  n: ['Robin Kolk', 'Sascha Tidemann', 'Mika Lindqvist', 'Jona Amrum', 'Luca Osterloh', 'Charlie Sorge', 'Nika Brennecke'],
}
const GESCHLECHT: [Geschlecht, string][] = [['w', 'Frau'], ['m', 'Mann'], ['n', 'Nichtbinär']]
const ORIENTIERUNG: [Orientierung, string, string][] = [['frauen', 'Frauen', ''], ['maenner', 'Männer', ''], ['alle', 'Alle', ''], ['niemand', 'Niemanden', 'Aufwind zeigt dann nur Freundschaften']]
const FRAGEN: { frage: string; antworten: [string, WgId][] }[] = [
  { frage: 'Nachts klopft es an dein Fenster. Du wohnst im vierten Stock. Was tust du?', antworten: [['Aufmachen. Wer so klopft, hat etwas vor.', 'dachboden'], ['Nachsehen, ob das Fenster richtig schließt.', 'kesselraum'], ['Zurückklopfen und auf den Rhythmus achten.', 'glashaus'], ['Uhrzeit notieren und besser zurückklopfen.', 'leuchtturm']] },
  { frage: 'Du findest ein Glas mit unbekanntem Inhalt. Es vibriert.', antworten: [['Gegen das Licht halten und Notizen machen.', 'glashaus'], ['Schütteln!', 'dachboden'], ['Als Erstes herausfinden, wie viel es wert ist.', 'leuchtturm'], ['Einen besseren Deckel dafür bauen.', 'kesselraum']] },
  { frage: 'Was soll man in sieben Jahren über dich sagen?', antworten: [['„An der Person kam niemand vorbei.“', 'leuchtturm'], ['„Hat alles repariert, sogar uns.“', 'kesselraum'], ['„Seitdem haben wir eine neue Treppe. Die alte ist weg.“', 'dachboden'], ['„Hat nie aufgehört zu fragen.“', 'glashaus']] },
]
const z = <T,>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]

export function Erstellen({ fertig, zurueck }: { fertig: (s: Start) => void; zurueck: () => void }) {
  const [name, setName] = useState('')
  const [geschlecht, setG] = useState<Geschlecht | null>(null)
  const [orientierung, setO] = useState<Orientierung | null>(null)
  const [herkunft, setH] = useState<HerkunftId | null>(null)
  const [schritt, setSchritt] = useState(0)
  const [antworten, setAntworten] = useState<WgId[]>([])
  const [wg, setWg] = useState<WgId | null>(null)
  const bereit = name.trim() && geschlecht && orientierung && herkunft
  const auswuerfeln = () => { const g = z(GESCHLECHT)[0]; setG(g); setName(z(NAMEN[g])); setO(z(ORIENTIERUNG)[0]); setH(z(Object.keys(HERKUNFT) as HerkunftId[])) }
  const antworte = (w: WgId) => {
    const neu = [...antworten, w]
    setAntworten(neu)
    if (neu.length === 3) {
      const zahl = (x: WgId) => neu.filter((y) => y === x).length
      const max = Math.max(...neu.map(zahl))
      setWg(z(neu.filter((x) => zahl(x) === max)))
    }
    setSchritt(schritt + 1)
  }
  const zurueckEins = () => { if (schritt === 0) zurueck(); else { setAntworten(antworten.slice(0, Math.max(0, schritt - 2))); setWg(null); setSchritt(schritt - 1) } }

  return (
    <main className="erstellen">
      <button className="leise hoch" onClick={zurueckEins}><Zeichen n="zurueck" /> Zurück</button>
      {schritt === 0 && (
        <div className="tafel">
          <h1>Wer kommt da die Treppe herauf?</h1>
          <button className="zweit voll" onClick={auswuerfeln}><Zeichen n="wuerfel" /> Alles auswürfeln</button>
          <label className="feld">Name<input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Vor- und Nachname" autoComplete="off" /></label>
          <fieldset><legend>Geschlecht</legend><div className="reihe">{GESCHLECHT.map(([g, t]) => <button key={g} aria-pressed={geschlecht === g} className="wahl" onClick={() => setG(g)}>{t}</button>)}</div></fieldset>
          <fieldset><legend>Du verliebst dich in</legend><div className="reihe zwei">{ORIENTIERUNG.map(([o, t]) => <button key={o} aria-pressed={orientierung === o} className="wahl" onClick={() => setO(o)}>{t}</button>)}</div>{orientierung === 'niemand' && <p className="hinweis">{ORIENTIERUNG[3][2]}.</p>}</fieldset>
          <fieldset><legend>Herkunft</legend><div className="stapel">{(Object.keys(HERKUNFT) as HerkunftId[]).map((h) => <button key={h} aria-pressed={herkunft === h} className="wahl lang" onClick={() => setH(h)}><b>{HERKUNFT[h].name}</b><span>{HERKUNFT[h].text}</span></button>)}</div></fieldset>
          <button className="haupt" disabled={!bereit} onClick={() => setSchritt(1)}>{bereit ? 'Zur WG-Aufnahme' : 'Bitte alles auswählen'}</button>
        </div>
      )}
      {schritt >= 1 && schritt <= 3 && (
        <div className="tafel" key={schritt}>
          <p className="zaehler">Frage {schritt} von 3</p>
          <h1>{FRAGEN[schritt - 1].frage}</h1>
          <div className="stapel">{FRAGEN[schritt - 1].antworten.map(([t, w]) => <button key={t} className="option" onClick={() => antworte(w)}>{t}</button>)}</div>
        </div>
      )}
      {schritt === 4 && wg && (
        <div className="tafel">
          <p className="zaehler">Deine WG</p>
          <h1>{WGS[wg].name}</h1>
          <p>{WGS[wg].text}</p>
          <p className="bonus">{WGS[wg].bonus}</p>
          <button className="haupt" onClick={() => fertig({ name: name.trim(), geschlecht: geschlecht!, orientierung: orientierung!, herkunft: herkunft!, wg })}>Einziehen</button>
          <details><summary>Lieber woanders wohnen?</summary><div className="stapel">{(Object.keys(WGS) as WgId[]).filter((w) => w !== wg).map((w) => <button key={w} className="wahl lang" onClick={() => setWg(w)}><b>{WGS[w].name}, {WGS[w].art}</b><span>{WGS[w].bonus}</span></button>)}</div></details>
        </div>
      )}
    </main>
  )
}
