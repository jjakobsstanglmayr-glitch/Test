import { HERKUNFT, WGS } from '../inhalte/welt'
import { kurzDatum } from '../logik/kalender'
import type { KiStatus } from '../logik/ki'
import type { Einstellungen } from '../logik/speicher'
import type { Spiel } from '../logik/typen'

export function Mehr({ s, e, setE, status, heute, zumTitel, gespeichert }: { s: Spiel; e: Einstellungen; setE: (e: Einstellungen) => void; status: KiStatus | null; heute: number; zumTitel: () => void; gespeichert: boolean }) {
  return (
    <main className="seite">
      <h1>{s.name}</h1>
      <p className="unterzeile">WG {WGS[s.wg].name}, Herkunft: {HERKUNFT[s.herkunft].name}</p>
      <section className="tafel"><h2>KI-Ereignisse</h2>
        <button className="schalter" role="switch" aria-checked={e.ki} onClick={() => setE({ ...e, ki: !e.ki })}><span><b>KI erfindet Neues</b><em>Zusätzliche Ereignisse, Chats und freie Aktionen</em></span><i /></button>
        <p>Höchstens so viele KI-Anfragen pro Tag auf diesem Gerät:</p>
        <div className="reihe">{[10, 25, 50, 100].map((n) => <button key={n} className="wahl" aria-pressed={e.kiLimit === n} onClick={() => setE({ ...e, kiLimit: n })}>{n}</button>)}</div>
        <p className="hinweis">{status?.konto ? (status.bereit ? `Läuft über dein Claude-Konto und zählt zu dessen Nutzung. Beim ersten Mal wirst du um Erlaubnis gefragt. Heute: ${heute} von ${e.kiLimit}.` : 'Die KI ist hier nicht verfügbar. Es laufen nur feste Ereignisse.') : !status ? 'Der Spielserver antwortet nicht. Es laufen nur feste Ereignisse.' : !status.bereit ? 'Auf dem Server ist kein API-Schlüssel eingetragen. Es laufen nur feste Ereignisse.' : `Heute auf diesem Gerät: ${heute} von ${e.kiLimit}. Insgesamt auf dem Server: ${status.verbraucht} von ${status.limit}.`}</p>
      </section>
      <section className="tafel"><h2>Darstellung</h2>
        <button className="schalter" role="switch" aria-checked={e.bewegung} onClick={() => setE({ ...e, bewegung: !e.bewegung })}><span><b>Bewegter Himmel</b><em>Regen, Wolken und Blitze animieren</em></span><i /></button>
      </section>
      <section className="tafel"><h2>Tagebuch</h2><ul className="liste tagebuch">{[...s.chronik].reverse().slice(0, 40).map((c, i) => <li key={i}><small>{kurzDatum(c.tag)}</small>{c.text}</li>)}</ul></section>
      <p className="hinweis">{gespeichert ? 'Das Spiel speichert nach jedem Schritt automatisch.' : 'Achtung: Dein Browser erlaubt kein Speichern. Der Fortschritt geht beim Schließen verloren.'}</p>
      <button className="zweit voll" onClick={zumTitel}>Zum Titelbild und zu den Spielständen</button>
    </main>
  )
}
