import { useCallback, useEffect, useRef, useState } from 'react'
import { Aufwind } from './ansichten/Aufwind'
import { Ende } from './ansichten/Ende'
import { EreignisAnsicht } from './ansichten/Ereignis'
import { Himmel } from './ansichten/Himmel'
import { Leute } from './ansichten/Leute'
import { Mehr } from './ansichten/Mehr'
import { Erstellen, Titel } from './ansichten/Start'
import { Studium } from './ansichten/Studium'
import { Tag } from './ansichten/Tag'
import { Zeichen } from './ansichten/Teile'
import { beziehungsfrage, chatAntworten, chatEmpfangen, festerChat, freieAktion, fuehreAus, schlussMachen, ueberspringe, wische } from './logik/aktionen'
import { einreihen } from './logik/kern'
import { baueAnfrage, frageServer, holeStatus, type KiStatus } from './logik/ki'
import { abgleichen, kiHeute, kiZaehlen, lade, ladeEinstellungen, sichere, sichereEinstellungen } from './logik/speicher'
import { mit, naechsterTag, neuesSpiel, oeffnen, waehle, weiter } from './logik/spiel'
import { imArtefakt } from './logik/wolke'
import type { Spiel } from './logik/typen'

type Reiter = 'tag' | 'leute' | 'aufwind' | 'studium' | 'mehr'
const REITER: [Reiter, string, string][] = [['tag', 'Tag', 'tag'], ['leute', 'Leute', 'leute'], ['aufwind', 'Aufwind', 'wind'], ['studium', 'Studium', 'buch'], ['mehr', 'Mehr', 'mehr']]

export function App() {
  const [seite, setSeite] = useState<'titel' | 'erstellen' | 'spiel'>('titel')
  const [platz, setPlatz] = useState(0)
  const [s, setS] = useState<Spiel | null>(null)
  const [reiter, setReiter] = useState<Reiter>('tag')
  const [e, setE0] = useState(ladeEinstellungen)
  const [status, setStatus] = useState<KiStatus | null>(null)
  const [gespeichert, setGespeichert] = useState(true)
  const [bereit, setBereit] = useState(!imArtefakt)
  useEffect(() => { abgleichen().finally(() => setBereit(true)) }, [])
  const [, neuZeichnen] = useState(0)
  const stand = useRef<Spiel | null>(null)
  const platzRef = useRef(0)
  const laufend = useRef('')

  /** Einziger Weg, das Spiel zu verändern: Kopie, Änderung, Anzeige, sofort speichern. */
  const setze = useCallback((n: Spiel) => { stand.current = n; setS(n); setGespeichert(sichere(platzRef.current, n)) }, [])
  const aendere = useCallback((f: (n: Spiel) => void) => { if (stand.current) setze(mit(stand.current, f)) }, [setze])
  const statusHolen = useCallback(() => { holeStatus().then(setStatus) }, [])
  useEffect(statusHolen, [statusHolen])
  useEffect(() => { document.documentElement.classList.toggle('ruhig', !e.bewegung) }, [e.bewegung])
  const setE = (n: typeof e) => { setE0(n); sichereEinstellungen(n) }
  const kiAktiv = e.ki && !!status?.bereit && status.verbraucht < status.limit && kiHeute() < e.kiLimit
  const gezaehlt = () => { kiZaehlen(); setStatus((x) => (x ? { ...x, verbraucht: x.verbraucht + 1 } : x)) }

  // KI-Ereignis laden. Klappt es nicht rechtzeitig, kommt das vorgemerkte feste Ereignis.
  const akt = s?.aktuell
  useEffect(() => {
    if (seite !== 'spiel' || !s || akt?.art !== 'kiLaedt') return
    const marke = `${platz}-${akt.nr}`
    if (laufend.current === marke) return
    laufend.current = marke
    const { auftrag, nr, ersatz } = akt
    const hole = kiAktiv ? (gezaehlt(), frageServer(baueAnfrage(s, auftrag.art, auftrag.art === 'frei' ? auftrag.eingabe : auftrag.taetigkeit))) : Promise.resolve(null)
    hole.then((ki) => {
      laufend.current = ''
      const jetzt = stand.current
      if (platzRef.current !== platz || jetzt?.aktuell?.art !== 'kiLaedt' || jetzt.aktuell.nr !== nr) return
      aendere((n) => { if (ki) n.aktuell = { art: 'ki', ereignis: ki }; else { n.aktuell = null; einreihen(n, ersatz.id, ersatz.k, true); oeffnen(n) } })
      if (!ki) statusHolen()
    })
  })

  const beginne = (n: number, spiel: Spiel | null) => { platzRef.current = n; setPlatz(n); laufend.current = ''; if (spiel) { setze(spiel); setReiter('tag'); setSeite('spiel') } else setSeite('erstellen') }
  const zumTitel = () => { stand.current = null; setS(null); setSeite('titel') }
  useEffect(() => { window.scrollTo(0, 0) }, [seite, reiter, akt?.art, akt?.art === 'ereignis' ? akt.id : '', s?.tag])

  const stunde = new Date().getHours()
  const himmel = s?.ende ? <Himmel phase={2} wetter={s.ende === 'abschluss' ? 'nordlicht' : 'regen'} laune={s.ende === 'abschluss' ? 90 : 35} /> : s ? <Himmel phase={s.phase} wetter={s.wetter} laune={Math.round(s.werte.laune)} /> : <Himmel phase={2} wetter={stunde % 5 === 0 ? 'nordlicht' : 'klar'} laune={75} />

  let inhalt
  if (seite === 'titel') inhalt = !bereit ? <main className="titel"><h1>Nachtsemester</h1><p className="unterzeile" role="status">Deine Spielstände werden geholt.</p></main> : <Titel staende={[0, 1, 2].map(lade)} laden={(n) => beginne(n, lade(n))} neu={(n) => beginne(n, null)} aktualisieren={() => neuZeichnen((x) => x + 1)} />
  else if (seite === 'erstellen' || !s) inhalt = <Erstellen zurueck={zumTitel} fertig={(a) => beginne(platz, neuesSpiel(a))} />
  else if (s.ende) inhalt = <Ende s={s} zumTitel={zumTitel} neu={() => setSeite('erstellen')} />
  else if (s.aktuell) inhalt = <EreignisAnsicht s={s} waehle={(i) => aendere((n) => waehle(n, i))} weiter={() => { setReiter('tag'); aendere(weiter) }} />
  else {
    const tue = (id: string, w?: string) => { setReiter('tag'); aendere((n) => { fuehreAus(n, id, w, { an: kiAktiv }) }) }
    inhalt = (
      <>
        {reiter === 'tag' && <Tag s={s} kiAktiv={kiAktiv} h={{ tue, frei: (t) => aendere((n) => freieAktion(n, t, kiAktiv)), naechster: () => aendere(naechsterTag), spring: (t, r) => aendere((n) => ueberspringe(n, t, r)) }} />}
        {reiter === 'leute' && <Leute s={s} tue={tue} fragen={(id) => aendere((n) => beziehungsfrage(n, id))} schluss={() => aendere(schlussMachen)} />}
        {reiter === 'aufwind' && <Aufwind s={s} t={{
          wische: (id, ja) => { let r: 'match' | 'nein' | 'weg' = 'weg'; aendere((n) => { r = wische(n, id, ja) }); return r },
          schreibe: async (id) => {
            const p = platzRef.current
            const vorher = stand.current!
            const ki = kiAktiv ? (gezaehlt(), await frageServer(baueAnfrage(vorher, 'chat', '', id))) : null
            if (platzRef.current === p && stand.current) aendere((n) => chatEmpfangen(n, id, ki ?? festerChat(n, id)))
          },
          antworte: (id, i) => aendere((n) => chatAntworten(n, id, i)),
          date: (id) => tue('date', id),
          vonVorn: () => aendere((n) => { n.aufwind.angesehen = [] }),
        }} />}
        {reiter === 'studium' && <Studium s={s} />}
        {reiter === 'mehr' && <Mehr s={s} e={e} setE={setE} status={status} heute={kiHeute()} zumTitel={zumTitel} gespeichert={gespeichert} />}
        <nav className="reiter" aria-label="Bereiche">{REITER.map(([id, name, bild]) => <button key={id} aria-current={reiter === id ? 'page' : undefined} onClick={() => { setReiter(id); if (id === 'mehr') statusHolen() }}><Zeichen n={bild} />{name}</button>)}</nav>
      </>
    )
  }
  return <>{himmel}<div className={`handy ${seite === 'spiel' && s && !s.aktuell && !s.ende ? 'mit-reiter' : ''}`}>{inhalt}</div></>
}
