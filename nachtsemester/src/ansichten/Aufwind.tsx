import { useEffect, useRef, useState } from 'react'
import { figur } from '../inhalte/figuren'
import { WGS } from '../inhalte/welt'
import { chatFrei, profile, WISCHE_PRO_TAG } from '../logik/aktionen'
import { alterJetzt } from '../logik/kern'
import type { Spiel } from '../logik/typen'
import { aktionPasst } from './Tag'
import { Bildnis, Blatt, Zeichen } from './Teile'

export interface AufwindTun {
  wische: (id: string, ja: boolean) => 'match' | 'nein' | 'weg'
  schreibe: (id: string) => Promise<void>
  antworte: (id: string, i: number) => void
  date: (id: string) => void
  vonVorn: () => void
}

export function Aufwind({ s, t }: { s: Spiel; t: AufwindTun }) {
  const [chat, setChat] = useState<string | null>(null)
  const [meldung, setMeldung] = useState('')
  const freund = s.orientierung === 'niemand'
  const rest = WISCHE_PRO_TAG - (s.aufwind.wischTag === s.tag ? s.aufwind.wische : 0)
  const liste = profile(s)
  const f = liste[0]
  const los = (ja: boolean) => {
    const name = f.name.split(' ')[0]
    const e = t.wische(f.id, ja)
    setMeldung(e === 'match' ? `Aufwind! ${name} mag dich auch. Schreibt euch.` : e === 'nein' ? `${name} schweigt. Vielleicht weht der Wind morgen anders.` : '')
  }
  return (
    <main className="seite">
      <h1>Aufwind</h1>
      <p className="unterzeile">{freund ? 'Neue Freundschaften zwischen Klippe und Hafen' : 'Leute zwischen Klippe und Hafen, alle ab 18'}</p>
      {s.aufwind.matches.length > 0 && (
        <section><h2>Deine Kontakte</h2><ul className="kontakte">{s.aufwind.matches.map((id) => { const m = figur(id)!; const neu = chatFrei(s, id) || !!s.aufwind.offen[id]; return <li key={id}><button onClick={() => setChat(id)}><Bildnis b={m.bild} groesse={60} /><span>{m.name.split(' ')[0]}</span>{neu && <i aria-label="Chat möglich" />}</button></li> })}</ul></section>
      )}
      <p className="meldung" role="status">{meldung}</p>
      {rest <= 0 ? <p className="tafel">Für heute ist Flaute. Morgen gibt es neue Profile.</p>
        : !f ? <div className="tafel"><p>Du hast alle Profile gesehen.</p>{s.aufwind.angesehen.length > 0 && <button className="zweit voll" onClick={t.vonVorn}>Noch einmal von vorn</button>}</div>
        : (
          <article className="profil" key={f.id}>
            <Bildnis b={f.bild} groesse={168} />
            <h2>{f.name}, {alterJetzt(s, f)}</h2>
            <p>{f.beruf ?? `Studiert an der Sturmwarte, WG ${WGS[f.wg!].name}`}</p>
            <p className="zitat">„{f.bio}“</p>
            <p>Mag {f.vorlieben}</p>
            <div className="reihe"><button className="zweit" onClick={() => los(false)}>Vorbeiziehen</button><button className="haupt" onClick={() => los(true)}>Aufwind geben</button></div>
            <p className="hinweis">Heute noch {rest} {rest === 1 ? 'Profil' : 'Profile'}</p>
          </article>
        )}
      {chat && <Chat s={s} id={chat} t={t} zu={() => setChat(null)} />}
    </main>
  )
}

function Chat({ s, id, t, zu }: { s: Spiel; id: string; t: AufwindTun; zu: () => void }) {
  const f = figur(id)!
  const [laedt, setLaedt] = useState(false)
  const ende = useRef<HTMLDivElement>(null)
  const verlauf = s.aufwind.chats[id] ?? []
  const offen = s.aufwind.offen[id]
  useEffect(() => { ende.current?.scrollIntoView({ block: 'end' }) }, [verlauf.length, laedt])
  const sperre = aktionPasst(s, 'date')
  return (
    <Blatt titel={f.name} zu={zu}>
      <div className="chat" aria-live="polite">
        {!verlauf.length && <p className="hinweis">Ihr habt euch gegenseitig Aufwind gegeben. Wer schreibt zuerst?</p>}
        {verlauf.map((n, i) => <p key={i} className={n.von}>{n.text}</p>)}
        {laedt && <p className="andere tippt"><span /><span /><span /></p>}
        <div ref={ende} />
      </div>
      <div className="stapel">
        {offen ? offen.optionen.map((o, i) => <button key={i} className="option" onClick={() => t.antworte(id, i)}>{o.text}</button>)
          : chatFrei(s, id) ? <button className="haupt" disabled={laedt} onClick={async () => { setLaedt(true); await t.schreibe(id); setLaedt(false) }}>{laedt ? `${f.name.split(' ')[0]} schreibt` : 'Chat öffnen'}</button>
          : <p className="hinweis">Heute habt ihr euch schon geschrieben.</p>}
        {!offen && verlauf.length > 0 && <button className="zweit voll" disabled={!!sperre} onClick={() => { zu(); t.date(id) }}><Zeichen n="herz" /> {sperre ? `Verabreden: ${sperre}` : 'Jetzt in Unterwind verabreden'}</button>}
      </div>
    </Blatt>
  )
}
