import { useState } from 'react'
import { figur, type Figur } from '../inhalte/figuren'
import { WGS } from '../inhalte/welt'
import { alterJetzt, bekannte, passt } from '../logik/kern'
import type { Spiel } from '../logik/typen'
import { aktionPasst } from './Tag'
import { Balken, Bildnis, Blatt } from './Teile'

export const naeheWort = (n: number) => (n >= 65 ? 'unzertrennlich' : n >= 40 ? 'eng befreundet' : n >= 15 ? 'befreundet' : n > -8 ? 'bekannt' : n > -35 ? 'Rivalität' : 'verfeindet')

export function Leute({ s, tue, fragen, schluss }: { s: Spiel; tue: (id: string, w: string) => void; fragen: (id: string) => void; schluss: () => void }) {
  const [wer, setWer] = useState<string | null>(null)
  const alle = [...bekannte(s)].sort((a, b) => Number(b.id === s.partner) - Number(a.id === s.partner) || naeheVon(s, b) - naeheVon(s, a))
  const f = wer ? figur(wer)! : null
  return (
    <main className="seite">
      <h1>Leute</h1>
      <ul className="leute">{alle.map((p) => { const n = Math.round(naeheVon(s, p)); return (
        <li key={p.id}><button onClick={() => setWer(p.id)}><Bildnis b={p.bild} /><span><b>{p.name}</b><em>{p.id === s.partner ? 'Ihr seid zusammen' : `${p.wg ? WGS[p.wg].name : p.beruf}, ${naeheWort(n)}`}</em><Balken wert={Math.abs(n)} farbe={n < 0 ? '#d9694f' : '#6fbf8b'} /></span></button></li>
      ) })}</ul>
      {f && (
        <Blatt titel={f.name} zu={() => setWer(null)}>
          <div className="steckbrief"><Bildnis b={f.bild} groesse={96} /><p><b>{alterJetzt(s, f)} Jahre, {f.wg ? `WG ${WGS[f.wg].name}` : f.beruf}</b><br />{f.wesen}<br />Mag {f.vorlieben}</p></div>
          <p className="zitat">„{f.bio}“</p>
          <p>Verhältnis: {f.id === s.partner ? 'in einer Beziehung' : naeheWort(naeheVon(s, f))} ({Math.round(naeheVon(s, f))})</p>
          <div className="stapel">
            <Knopf s={s} id="treffen" text="Zeit miteinander verbringen" los={() => { setWer(null); tue('treffen', f.id) }} />
            {(f.id === s.partner || s.aufwind.matches.includes(f.id)) && <Knopf s={s} id="date" text="Verabredung in Unterwind" los={() => { setWer(null); tue('date', f.id) }} />}
            {f.wg && <Knopf s={s} id="streich" text="Einen Streich spielen" los={() => { setWer(null); tue('streich', f.id) }} />}
            {f.wg && naeheVon(s, f) <= -8 && <Knopf s={s} id="duell" text="Zum Wetterduell fordern" los={() => { setWer(null); tue('duell', f.id) }} />}
            {f.id !== s.partner && passt(s, f) && (s.beziehungen[f.id]?.romantik ?? 0) >= 45 && <button className="option" onClick={() => { setWer(null); fragen(f.id) }}><b>Die große Frage stellen</b><span>Zwischen euch liegt etwas in der Luft</span></button>}
            {f.id === s.partner && <button className="option" onClick={() => { setWer(null); schluss() }}><b>Über Trennung reden</b></button>}
          </div>
        </Blatt>
      )}
    </main>
  )
}
const naeheVon = (s: Spiel, f: Figur) => s.beziehungen[f.id]?.naehe ?? f.start ?? 0
function Knopf({ s, id, text, los }: { s: Spiel; id: string; text: string; los: () => void }) {
  const sp = aktionPasst(s, id)
  return <button className="option" disabled={!!sp} onClick={los}><b>{text}</b>{sp && <span>{sp}</span>}</button>
}
