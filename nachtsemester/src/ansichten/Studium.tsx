import { FAECHER, JOBS, LADEN, ZAUBER } from '../inhalte/welt'
import { LEHRENDE } from '../inhalte/figuren'
import { EMPFEHLUNG_AB, lohn, naechsterZauber, PRIVAT_AB } from '../logik/aktionen'
import { datum } from '../logik/kalender'
import { faecher, noteAus, pruefungsPunkte } from '../logik/kern'
import type { LehrId, Spiel } from '../logik/typen'
import { Balken, Bildnis } from './Teile'

const note = (n: number) => n.toFixed(1).replace('.', ',')
export function Studium({ s }: { s: Spiel }) {
  const d = datum(s.tag)
  const naechster = naechsterZauber(s)
  return (
    <main className="seite">
      <h1>Studium</h1>
      <section className="tafel"><h2>{d.semester}. Semester</h2>
        {faecher(s).map((f) => <div key={f} className="fach"><p><b>{FAECHER[f].name}</b><span>{d.ferien ? 'Prüfung vorbei' : `Stand jetzt: Note ${note(noteAus(pruefungsPunkte(s, f)))}`}</span></p><Balken wert={s.lernstand[f] ?? 0} farbe="#5aa9d6" /><small>{FAECHER[f].text}</small></div>)}
      </section>
      <section className="tafel"><h2>Wetterzauber</h2>
        <ul className="liste">{ZAUBER.filter((z) => s.zauber.includes(z.id)).map((z) => <li key={z.id}><b>{z.name}</b> {z.text}</li>)}</ul>
        {naechster && <><p>Als Nächstes: <b>{naechster.name}</b>{s.werte.magie < naechster.magie ? `, braucht Magie ${naechster.magie}` : ''}</p><Balken wert={s.zauberFortschritt} farbe="#b59be8" /></>}
      </section>
      <section className="tafel"><h2>Lehrende</h2><p className="hinweis">Ab Gunst {EMPFEHLUNG_AB} gibt es in der Sprechstunde eine Empfehlung, ab {PRIVAT_AB} Privatunterricht.</p>
        <ul className="lehrende">{(Object.keys(LEHRENDE) as LehrId[]).map((l) => <li key={l}><Bildnis b={LEHRENDE[l].bild} /><span><b>{LEHRENDE[l].name}</b><em>{LEHRENDE[l].titel}. {LEHRENDE[l].text}</em><Balken wert={s.gunst[l]} farbe="#d98f4e" />{s.merker['empf_' + l] ? <small>Empfehlung erhalten</small> : null}</span></li>)}</ul>
      </section>
      <section className="tafel"><h2>Was unter dem Wolkenmeer liegt</h2>
        <p>{s.odile.kapitel >= 7 ? 'Du weißt alles.' : s.odile.offen ? `${s.odile.kapitel} von 7 Teilen, ${s.odile.stunden} Stunden im Nordturm.` : 'Nur Odile Ferrant weiß mehr. Sie unterrichtet privat fast niemanden: Du brauchst Ruf 30, Magie 25 und eine Empfehlung. Klopfe dann nachts bei ihr an.'}</p>
        <div className="sieben" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <i key={i} className={i < s.odile.kapitel ? 'voll' : ''} />)}</div>
      </section>
      <section className="tafel"><h2>Neben den Büchern</h2>
        <p><b>Blitzfang:</b> {s.blitz.kader ? `${s.blitz.kapitaen ? 'Du führst die Querschläger an' : s.blitz.stamm ? 'Stammplatz bei den Querschlägern' : 'Ersatzbank, Stammplatz ab Training 38 möglich'}. ${s.blitz.siege} Siege, ${s.blitz.niederlagen} Niederlagen, ${s.blitz.pokale} Pokale.` : s.blitz.angemeldet ? 'Zum nächsten Probespiel angemeldet (12. Nebelmond oder 10. Taumond).' : 'Einmal trainieren genügt, um dich zum Probespiel anzumelden.'}</p>
        {s.blitz.training > 0 && <Balken wert={s.blitz.training} farbe="#e9a23b" />}
        <p><b>Amt:</b> {s.amt === 'rat' ? 'Studierendenrat' : s.amt === 'wg' ? 'WG-Sprecheramt' : 'keines. Die WG wählt am 10. Nebelmond.'}{s.amt ? `, zuletzt ausgeübt vor ${s.tag - s.amtZuletzt} Tagen` : ''}</p>
        <p><b>Nebenjob:</b> {s.job ? `${JOBS[s.job].name}, ${s.schichten[s.job]} Schichten, rund ${lohn(s)} Tropfen pro Schicht` : 'keiner. Nachmittags kannst du dich in Unterwind bewerben.'}</p>
        <p><b>Besitz:</b> {LADEN.filter((l) => (s.dinge[l.id] ?? 0) > 0).map((l) => l.name).join(', ') || 'ein Koffer, ein leeres Glas'}</p>
      </section>
      {s.zeugnisse.length > 0 && <section className="tafel"><h2>Zeugnisse</h2><ul className="liste">{[...s.zeugnisse].reverse().map((z) => <li key={z.semester}><b>{z.semester}. Semester: {note(z.schnitt)}</b> {z.noten.map((n) => `${FAECHER[n.fach].name} ${note(n.note)}`).join(', ')}</li>)}</ul></section>}
    </main>
  )
}
