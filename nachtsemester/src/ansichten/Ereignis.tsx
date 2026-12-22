import { ereignis } from '../inhalte/ereignisse/index'
import { figur, LEHRENDE } from '../inhalte/figuren'
import { WERTE, ZAUBER } from '../inhalte/welt'
import { erfolgschance, fuelle } from '../logik/kern'
import type { Kontext, ProbeWert, Spiel, WertName } from '../logik/typen'
import { Aenderungen, Bildnis } from './Teile'

const PROBE: Partial<Record<ProbeWert, string>> = { training: 'Training', naehe: 'Vertrauen', lernstand: 'Lernstand' }
const aussicht = (c: number) => (c >= 0.8 ? 'sehr gute Aussicht' : c >= 0.6 ? 'gute Aussicht' : c >= 0.42 ? 'offen' : c >= 0.25 ? 'riskant' : 'sehr riskant')
const Absaetze = ({ text }: { text: string }) => <>{text.split('\n\n').map((a, i) => <p key={i}>{a}</p>)}</>

function Rahmen({ titel, kopf, bild, children }: { titel: string; kopf?: string; bild?: string; children: React.ReactNode }) {
  const f = bild ? figur(bild) : undefined
  const b = f?.bild ?? (bild === 'odile' ? LEHRENDE.odile.bild : undefined)
  return (
    <main className="ereignis">
      <article className="tafel">
        {b && <div className="wer"><Bildnis b={b} groesse={64} /><span>{f?.name ?? LEHRENDE.odile.name}</span></div>}
        {kopf && <p className="zaehler">{kopf}</p>}
        <h1>{titel}</h1>
        {children}
      </article>
    </main>
  )
}

export function EreignisAnsicht({ s, waehle, weiter }: { s: Spiel; waehle: (i: number) => void; weiter: () => void }) {
  const a = s.aktuell!
  if (a.art === 'kiLaedt') return <Rahmen titel="Der Wind trägt etwas heran"><p aria-live="polite">{a.auftrag.art === 'frei' ? `Du nimmst dir vor: „${a.auftrag.eingabe}“` : 'Irgendetwas bahnt sich an.'}</p><div className="laden" aria-hidden="true"><i /></div></Rahmen>
  if (a.art === 'zeitraffer') return <Rahmen titel="Zeit vergeht">{a.text.map((t) => <p key={t}>{t}</p>)}<p>{a.grund}</p><Aenderungen liste={a.aenderungen} /><button className="haupt" onClick={weiter}>Weiter</button></Rahmen>
  if (a.art === 'ergebnis') return (
    <Rahmen titel={a.titel} bild={a.figur} kopf={a.gelungen === undefined ? undefined : a.gelungen ? 'Gelungen' : 'Danebengegangen'}>
      <div aria-live="polite"><Absaetze text={a.text} /></div><Aenderungen liste={a.aenderungen} /><button className="haupt" onClick={weiter}>Weiter</button>
    </Rahmen>
  )
  if (a.art === 'ki') return (
    <Rahmen titel={a.ereignis.titel} bild={a.ereignis.figur}>
      <Absaetze text={a.ereignis.text} />
      <div className="stapel">{a.ereignis.optionen.map((o, i) => <button key={i} className="option" onClick={() => waehle(i)}><b>{o.text}</b></button>)}</div>
    </Rahmen>
  )
  const e = ereignis(a.id)!
  const wert = (x: string | ((s: Spiel, k: Kontext) => string)) => fuelle(typeof x === 'function' ? x(s, a.k) : x, s, a.k)
  return (
    <Rahmen titel={wert(e.titel)} bild={a.k.figur ?? (e.id.startsWith('odile') ? 'odile' : undefined)}>
      <Absaetze text={wert(e.text)} />
      <div className="stapel">
        {e.optionen.map((o, i) => {
          if (o.braucht && !o.braucht(s, a.k)) return null
          const z = o.zauber ? ZAUBER.find((x) => x.id === o.zauber) : undefined
          // Zauber, die man noch nicht kann, bleiben als Ansporn sichtbar
          const fehlt = !!z && !s.zauber.includes(z.id)
          const hinweis = z ? (fehlt ? `Dafür brauchst du den Zauber „${z.name}“` : `Zauber: ${z.name}`) : o.probe ? `${PROBE[o.probe[0]] ?? WERTE[o.probe[0] as WertName].name}, ${aussicht(erfolgschance(s, o.probe, a.k))}` : ''
          return <button key={i} className="option" disabled={fehlt} onClick={() => waehle(i)}><b>{wert(o.text)}</b>{hinweis && <span>{hinweis}</span>}</button>
        })}
      </div>
    </Rahmen>
  )
}
