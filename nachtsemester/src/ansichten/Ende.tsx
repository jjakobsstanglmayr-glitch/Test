import { studierende } from '../logik/kern'
import { ausblick, AUSZEICHNUNGEN, gesamtschnitt } from '../logik/ende'
import { datum } from '../logik/kalender'
import type { Spiel } from '../logik/typen'

export function Ende({ s, zumTitel, neu }: { s: Spiel; zumTitel: () => void; neu: () => void }) {
  const preise = AUSZEICHNUNGEN.filter((a) => a.wenn(s))
  const freunde = studierende.filter((f) => (s.beziehungen[f.id]?.naehe ?? 0) >= 40).length
  const bilanz: [string, string][] = [
    ['Gesamtschnitt', s.zeugnisse.length ? gesamtschnitt(s).toFixed(1).replace('.', ',') : 'kein Zeugnis'], ['Studienjahre', String(datum(s.tag).jahr)], ['Wetterzauber', `${s.zauber.length} von 14`],
    ['Enge Freundschaften', String(freunde)], ['Blitzfang', s.blitz.kader ? `${s.blitz.siege} Siege, ${s.blitz.pokale} Pokale` : 'vom Dachrand aus'], ['Ersparnisse', `${Math.round(s.werte.geld)} Tropfen`], ['Odiles Geheimnis', `${s.odile.kapitel} von 7`], ['Nebenjobs', `${Object.values(s.schichten).reduce((a, b) => a + b, 0)} Schichten`],
  ]
  return (
    <main className="seite ende">
      <h1>{s.ende === 'abschluss' ? 'Abschluss mit Wetterleuchten' : 'Vierhundert Stufen abwärts'}</h1>
      <p className="unterzeile">{s.name}, {s.ende === 'abschluss' ? 'geprüfte Wettermagie, Sturmwarte' : `${datum(s.tag).jahr}. Jahr, ohne Abschluss`}</p>
      <section className="tafel"><h2>Bilanz</h2><dl>{bilanz.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></section>
      <section className="tafel"><h2>Auszeichnungen</h2>{preise.length ? <ul className="liste">{preise.map((a) => <li key={a.name}><b>{a.name}</b> {a.text}</li>)}</ul> : <p>Keine. Aber alle erinnern sich an dich, aus verschiedenen Gründen.</p>}</section>
      <section className="tafel"><h2>Und danach</h2>{ausblick(s).map((t) => <p key={t}>{t}</p>)}</section>
      <button className="haupt" onClick={neu}>Neues Leben auf diesem Platz</button>
      <button className="zweit voll" onClick={zumTitel}>Zum Titelbild</button>
    </main>
  )
}
