import { useEffect, useRef, type ReactNode } from 'react'
import type { Portraet } from '../inhalte/figuren'
import { WERTE } from '../inhalte/welt'
import type { Aenderung, Spiel, WertName } from '../logik/typen'

export function Bildnis({ b, groesse = 56 }: { b: Portraet; groesse?: number }) {
  const h = b.haar
  return (
    <svg className="bildnis" width={groesse} height={groesse} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="50" fill="#1d3a50" /><circle cx="70" cy="26" r="26" fill="#fff" opacity=".06" />
      <clipPath id="kreis"><circle cx="50" cy="50" r="50" /></clipPath>
      <g clipPath="url(#kreis)">
        {b.frisur === 'lang' && <path d="M24 44q0-28 26-28t26 28v38H24z" fill={h} />}
        {b.frisur === 'bob' && <path d="M24 44q0-28 26-28t26 28v20q-8 6-12 0H36q-4 6-12 0z" fill={h} />}
        {b.frisur === 'zopf' && <path d="M66 34q18 8 14 40q-2 10-10 12q6-20-6-34z" fill={h} />}
        {b.frisur === 'locken' && <g fill={h}>{[[28, 42], [25, 54], [33, 29], [46, 21], [60, 23], [70, 34], [75, 47], [73, 58]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="10.5" />)}</g>}
        {b.frisur === 'dutt' && <circle cx="50" cy="15" r="11" fill={h} />}
        <path d="M14 104q2-30 36-30t36 30z" fill={b.mantel} /><path d="M40 74l10 14 10-14" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="3" />
        <path d="M42 62h16v13q-8 8-16 0z" fill={b.haut} /><path d="M42 68q8 7 16 0v4q-8 8-16 0z" fill="#000" opacity=".12" />
        <path d="M31 42q0-20 19-20t19 20q0 27-19 27T31 42z" fill={b.haut} />
        {b.frisur === 'glatze' ? <path d="M32 38q2-17 18-17t18 17q-6-10-18-10t-18 10z" fill={h} opacity=".55" />
          : b.frisur === 'wirbel' ? <path d="M29 44q-4-26 20-28l-4-8 14 8q18 4 13 28q-4-14-14-16q-12 8-24 4q-4 4-5 12z" fill={h} />
          : <path d="M30 45q-3-29 20-29t20 29q-3-13-12-17q-10 7-22 5q-5 3-6 12z" fill={h} />}
        <circle cx="42.5" cy="47" r="2.3" fill="#1c1a22" /><circle cx="57.5" cy="47" r="2.3" fill="#1c1a22" />
        <path d="M38 41.5q4-2.5 8 0M54 41.5q4-2.5 8 0" stroke={h} strokeWidth="1.8" fill="none" />
        {b.bart ? <path d="M33 52q3 21 17 21t17-21q-4 7-10 5q-7-3-14 0q-6 2-10-5z" fill={h} /> : null}
        <path d="M45 59q5 4 10 0" stroke={b.bart ? '#f3d6c4' : '#7a3b34'} strokeWidth="2" fill="none" strokeLinecap="round" />
        {b.brille && <g fill="none" stroke="#e9d7a4" strokeWidth="1.8"><circle cx="42.5" cy="47" r="6.5" /><circle cx="57.5" cy="47" r="6.5" /><path d="M49 46q1-1 2 0" /></g>}
        {b.sprossen && <g fill="#9a5a34" opacity=".6">{[[36, 53], [39, 55], [61, 55], [64, 53], [38, 51], [62, 51]].map(([x, y]) => <circle key={x + y * 100} cx={x} cy={y} r=".9" />)}</g>}
        {b.ohrring && <circle cx="69" cy="55" r="2.5" fill="#f0c45c" />}
      </g>
    </svg>
  )
}

const FUELLUNG: Record<WertName, (y: number) => ReactNode> = {
  laune: (y) => <circle cx="20" cy={Math.min(44, y + 9)} r="4" fill="#fff3c8" />,
  gesundheit: () => <g fill="#d9f5df" opacity=".8"><circle cx="13" cy="43" r="1.5" /><circle cx="24" cy="46" r="2" /><circle cx="19" cy="40" r="1" /></g>,
  wissen: (y) => <path d={`M8 ${Math.min(45, y + 7)}q6-4 12 0t12 0`} stroke="#d5efff" strokeWidth="1.5" fill="none" opacity=".8" />,
  ausstrahlung: () => <path d="M8 47q12-12 24 0" stroke="#ffd9c2" strokeWidth="2" fill="none" opacity=".85" />,
  magie: () => <path d="M22 34l-6 8h4l-3 7 8-10h-4z" fill="#fff6cf" />,
  ruf: () => <path d="M10 42h13q4 0 4-3t-4-2M13 46h10" stroke="#ffe5c4" strokeWidth="1.6" fill="none" strokeLinecap="round" />,
  geld: () => <g fill="#f5fbfb"><path d="M14 40q-3 5 0 7t3-1-3-6zM24 38q-3 6 0 8t3-1-3-7z" /></g>,
}
export function Wetterglas({ w, s, tippen }: { w: WertName; s: Spiel; tippen: () => void }) {
  const x = Math.round(s.werte[w])
  const anteil = Math.max(0, Math.min(1, w === 'geld' ? x / 200 : x / 100))
  const y = 50 - anteil * 33
  return (
    <button className={`glas${anteil < 0.18 ? ' leer' : ''}`} onClick={tippen} aria-label={`${WERTE[w].name}: ${x}. Erklärung anzeigen`}>
      <svg viewBox="0 0 40 56" aria-hidden="true">
        <clipPath id={`g-${w}`}><path d="M11 12h18v3l4 6v25a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V21l4-6z" /></clipPath>
        <path d="M11 12h18v3l4 6v25a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V21l4-6z" fill="#0c1f31" opacity=".72" />
        <g clipPath={`url(#g-${w})`}>
          <g className="inhalt" style={{ transform: `translateY(${y}px)` }}><path className="welle" d="M-40 3q5-4 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0V60H-40z" fill={WERTE[w].farbe} /></g>
          {anteil > 0.22 && FUELLUNG[w](y)}
        </g>
        <path d="M11 12h18v3l4 6v25a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V21l4-6z" fill="none" stroke="#dbe9e8" strokeWidth="1.6" /><path d="M11 24v17" stroke="#fff" strokeWidth="1.6" opacity=".4" strokeLinecap="round" />
        <rect x="9" y="5" width="22" height="7" rx="2" fill="#c08a52" />
      </svg>
      <b>{x}</b><span>{WERTE[w].name}</span>
    </button>
  )
}

export function Aenderungen({ liste }: { liste: Aenderung[] }) {
  if (!liste.length) return null
  return <ul className="aenderungen" aria-label="Veränderungen">{liste.map((a) => <li key={a.name} className={(a.name === 'Verwarnung' ? a.delta < 0 : a.delta > 0) ? 'plus' : 'minus'}>{a.name} {a.delta > 0 ? '+' : '−'}{Math.abs(a.delta)}</li>)}</ul>
}

const BILDER: Record<string, ReactNode> = {
  buch: <path d="M4 5q5-2 8 1q3-3 8-1v14q-5-2-8 1q-3-3-8-1zM12 6v14" />, bett: <path d="M3 18v-9M3 14h18v4M21 14q0-4-5-4H9v4M6 11.5h0" />, leute: <path d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20q0-6 6-6t6 6M16 11a2.5 2.5 0 1 0 0-5M17 14q4 .5 4 6" />,
  blitz: <path d="M13 3L6 13h5l-1 8 8-11h-5z" />, feder: <path d="M20 4q-10 0-13 9l-3 7M7 13q6 1 9-3M10 9l3 1" />, mond: <path d="M19 14A8 8 0 1 1 10 4a7 7 0 0 0 9 10z" />, fest: <path d="M5 20l4-11 6 6zM14 8q0-3 3-4M17 11q3-1 4 1M12 5V3M19 7l1-1" />,
  herz: <path d="M12 20Q3 14 4 8.5T12 7q7-4 8 1.5T12 20z" />, maske: <path d="M3 8q9-4 18 0q0 9-5 9-3 0-4-3-1 3-4 3-5 0-5-9zM7.5 11h2M14.5 11h2" />, drachen: <path d="M14 3l6 7-8 6-4-8zM12 16q-4 0-4 3t-4 2" />,
  glas: <path d="M8 4h8M9 4v3L6 10v8q0 2 2 2h8q2 0 2-2v-8l-3-3V4M6 14q3-2 6 0t6 0" />, berg: <path d="M3 19l6-11 4 6 2-3 6 8z" />, note: <path d="M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-2.5-2.5M19 16a2.5 2.5 0 1 1-2.5-2.5" />,
  muenze: <path d="M12 3q-6 8-6 12a6 6 0 0 0 12 0q0-4-6-12zM9.5 15q0 3 2.5 3" />, haus: <path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6" />, tasse: <path d="M5 9h11v6q0 4-4 4H9q-4 0-4-4zM16 11q4-1 4 2t-4 3M9 3q-1 1.5 0 3M13 3q-1 1.5 0 3" />,
  tag: <path d="M4 7h16v13H4zM4 11h16M8 4v4M16 4v4" />, wind: <path d="M3 9h11q3 0 3-2.5T14.5 4M3 13h15q3 0 3 2.5T18.5 18M3 17h8" />, mehr: <path d="M5 7h14M5 12h14M5 17h14" />, zurueck: <path d="M14 5l-7 7 7 7" />, zu: <path d="M6 6l12 12M18 6L6 18" />, wuerfel: <path d="M5 5h14v14H5zM9 9h0M15 15h0M15 9h0M9 15h0" />,
}
export const Zeichen = ({ n }: { n: string }) => <svg className="zeichen" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{BILDER[n]}</svg>

/** Von unten einfahrendes Blatt. Schließt mit Escape, Knopf oder Tippen daneben. */
export function Blatt({ titel, zu, zurueck, children }: { titel: string; zu: () => void; zurueck?: () => void; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={r} className="blatt" aria-label={titel} onCancel={(e) => { e.preventDefault(); zu() }} onClick={(e) => { if (e.target === r.current) zu() }}>
      <div className="blatt-innen">
        <header>
          {zurueck ? <button className="rund" onClick={zurueck} aria-label="Zurück"><Zeichen n="zurueck" /></button> : null}
          <h2>{titel}</h2>
          <button className="rund" onClick={zu} aria-label="Schließen"><Zeichen n="zu" /></button>
        </header>
        <div className="blatt-inhalt">{children}</div>
      </div>
    </dialog>
  )
}
export const Balken = ({ wert, farbe }: { wert: number; farbe?: string }) => <i className="balken" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(100, wert))}%`, background: farbe }} /></i>
