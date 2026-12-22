import { memo } from 'react'
import type { WetterId } from '../logik/typen'

const HIMMEL = [
  { oben: '#2b466b', mitte: '#a9748a', unten: '#f0b58b', meer: ['#d9a899', '#8f8aa3', '#546b8b'], fels: '#1c2c44', haus: '#26395a', licht: '#ffd98a' },
  { oben: '#1f5674', mitte: '#4f93a5', unten: '#b9d9cf', meer: ['#d6e6de', '#8db9bd', '#4d8495'], fels: '#1a3a4b', haus: '#27505f', licht: '#cfe9ea' },
  { oben: '#07111f', mitte: '#132a44', unten: '#31526d', meer: ['#5d7f97', '#355670', '#1d3a53'], fels: '#081525', haus: '#0f2136', licht: '#ffc65c' },
]
// Feste Pseudozufallspunkte, damit die Sterne beim Neuzeichnen nicht springen
const streu = (i: number, n: number) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5; return x - Math.floor(x) }
const STERNE = Array.from({ length: 90 }, (_, i) => ({ x: streu(i, 1) * 400, y: streu(i, 2) ** 1.3 * 230, r: 0.45 + streu(i, 3) ** 3 * 1.3 }))
const TROPFEN = Array.from({ length: 34 }, (_, i) => ({ x: streu(i, 4) * 420, y: streu(i, 5) * 330, d: streu(i, 6) * 2 }))
const wolke = 'M0 40q6-16 24-14q6-20 28-16q14-16 32-2q22-6 26 14q18 0 18 18z'
/** Eine Kante aus Wolkenbuckeln, doppelt so breit wie das Bild, damit sie nahtlos wandern kann */
const kante = (y: number, b: number, h: number) => `M-20 400V${y}${Array.from({ length: Math.ceil(860 / b) }, (_, i) => `q${b / 2} ${-h * (0.7 + ((i * 5) % 4) / 6)} ${b} 0`).join('')}V400z`

function Turmfenster({ x, y, an, licht }: { x: number; y: number; an: boolean; licht: string }) {
  return <path d={`M${x} ${y + 7}v-4a2.5 2.5 0 0 1 5 0v4z`} fill={an ? licht : '#0b1726'} opacity={an ? 1 : 0.5} />
}

export const Himmel = memo(function Himmel({ phase, wetter, laune }: { phase: number; wetter: WetterId; laune: number }) {
  const p = Math.min(phase, 2)
  const f = HIMMEL[p]
  const nacht = p === 2
  const truebe = ['regen', 'gewitter', 'sturm', 'nebel', 'schnee'].includes(wetter)
  const sterne = nacht ? (truebe ? 0.25 : 1) : p === 0 ? 0.3 : 0.08
  // Stimmung: gedrückte Laune nimmt Farbe und Fensterlicht, gute Laune macht alles satter
  const filter = `saturate(${0.45 + laune / 125}) brightness(${0.86 + laune / 520})`
  const an = (n: number) => (nacht ? n * 11 < laune + 15 : p === 0 && n % 3 === 0)
  return (
    <div className={`himmel wetter-${wetter}`} aria-hidden="true" style={{ background: f.meer[2] }}>
      <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMin slice" style={{ filter }}>
        <defs>
          <linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={f.oben} /><stop offset=".45" stopColor={f.mitte} /><stop offset=".75" stopColor={f.unten} /></linearGradient>
          <linearGradient id="nl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8affc1" stopOpacity="0" /><stop offset=".6" stopColor="#6ff0b4" stopOpacity=".75" /><stop offset="1" stopColor="#4fb8d8" stopOpacity="0" /></linearGradient>
          <linearGradient id="strahl" x1="1" x2="0"><stop offset="0" stopColor={f.licht} stopOpacity=".55" /><stop offset="1" stopColor={f.licht} stopOpacity="0" /></linearGradient>
          <radialGradient id="dunst"><stop offset="0" stopColor="#e8eef0" stopOpacity=".6" /><stop offset="1" stopColor="#e8eef0" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="400" height="400" fill="url(#hg)" />
        <g opacity={sterne} fill="#fdf6dc">{STERNE.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} className={i % 5 === 0 ? 'funkeln' : undefined} style={{ animationDelay: `${i % 7}s` }} />)}</g>
        {nacht
          ? <g opacity={truebe ? 0.55 : 1}><circle cx="112" cy="162" r="30" fill="#f4e3b2" opacity=".13" /><circle cx="112" cy="162" r="20" fill="#f4e3b2" /><circle cx="106" cy="157" r="4" fill="#dcc88f" /><circle cx="118" cy="169" r="2.6" fill="#dcc88f" /></g>
          : <g opacity={truebe ? 0.4 : 1}><circle cx={p ? 104 : 66} cy={p ? 82 : 214} r="40" fill="#ffe2a3" opacity=".22" /><circle cx={p ? 104 : 66} cy={p ? 82 : 214} r="21" fill="#ffe9bb" /></g>}
        {wetter === 'nordlicht' && <g className="nordlicht"><path d="M-20 60q80 50 150 10t160 20t140-20v90q-70 40-140 10t-150 10t-160-20z" fill="url(#nl)" /><path d="M-20 100q90 30 170 0t260 10v70q-90 30-170 0t-260 10z" fill="url(#nl)" opacity=".6" /></g>}
        <g className="ziehen langsam" fill={nacht ? '#3b5873' : '#fff3e2'} opacity={nacht ? 0.6 : 0.3}>
          {[[20, 118, 1], [230, 62, 0.8], [420, 118, 1], [630, 62, 0.8]].map(([x, y, g], i) => <path key={i} d={wolke} transform={`translate(${x} ${y}) scale(${g})`} />)}
        </g>
        {truebe && wetter !== 'nebel' && <g className="ziehen" fill={nacht ? '#22374d' : '#5f7488'} opacity=".85">{[0, 130, 270, 400, 530, 670].map((x, i) => <path key={i} d={wolke} transform={`translate(${x} ${6 + (i % 3) * 16}) scale(1.25)`} />)}</g>}
        <path d={kante(282, 62, 26)} fill={f.meer[0]} className="ziehen langsam" opacity=".9" />
        <g transform="translate(0 -34)">
        {/* Leuchtfeuer */}
        {nacht && <path d="M322 139L30 100V176z" fill="url(#strahl)" className="leuchtfeuer" />}
        {/* Die Sturmwarte: Glashaus, Haupthaus mit Dachboden, Nordturm, Leuchtturm */}
        <g fill={f.haus}>
          <path d="M196 254v-26q0-24 25-24t25 24v26z" opacity=".95" />
          <path d="M242 254v-58l34-26 34 26v58z" /><path d="M236 199l40-32 40 32-4 5-36-29-36 29z" fill={f.fels} />
          <path d="M313 254l4-104h14l4 104z" /><path d="M313 150h22v-5h-22zM317 145v-13h14v13zM315 132l9-12 9 12z" />
          <path d="M344 254v-96l13-24 13 24v96z" /><path d="M340 160l17-34 17 34z" fill={f.fels} />
          <path d="M290 172v-14h7v20z" />
        </g>
        <rect x="318.5" y="133.5" width="11" height="10" fill={nacht ? f.licht : '#e9f3ee'} />
        <path d="M221 204v50M196 232h50M205 212q16 12 32 0" stroke={nacht ? '#7fd1b0' : '#d6efe2'} strokeWidth="1.3" fill="none" opacity=".8" />
        <g>{[[254, 206], [266, 206], [281, 206], [293, 206], [254, 226], [266, 226], [281, 226], [293, 226], [273, 184], [355, 172], [355, 196], [348, 220], [360, 220], [321, 176], [321, 206]].map(([x, y], i) => <Turmfenster key={i} x={x} y={y} an={an((i * 4) % 9)} licht={f.licht} />)}</g>
        <path d="M400 246q-60 2-120 4q-60 0-94 4q-12 10-4 26q-16 22 2 44q-14 30 6 84h210z" fill={f.fels} />
        <path d="M186 256q-10 18-2 30M200 290q-8 22 4 40M240 270q-10 24 2 46" stroke="#fff" opacity=".07" strokeWidth="3" fill="none" />
        <path d="M150 268q18-10 34-12" stroke={f.fels} strokeWidth="2.5" fill="none" /><path d="M152 268v-9M160 264v-9M168 260v-8M176 257v-8" stroke={f.fels} strokeWidth="1.5" />
        </g>
        <path d={kante(316, 74, 32)} fill={f.meer[1]} className="ziehen" /><path d={kante(352, 92, 38)} fill={f.meer[2]} className="ziehen gegen" />
        {wetter === 'nebel' && <g className="ziehen langsam" fill="url(#dunst)" opacity=".8">{[0, 200, 400, 600].map((x) => <ellipse key={x} cx={x} cy={210 + (x % 3) * 26} rx="190" ry="62" />)}</g>}
        {(wetter === 'regen' || wetter === 'gewitter' || wetter === 'sturm') && <g stroke="#d5e6ee" strokeWidth="1.3" opacity=".55" strokeLinecap="round">{TROPFEN.map((t, i) => <path key={i} d={`M${t.x} ${t.y}l${wetter === 'sturm' ? '-16 14' : '-5 17'}`} className="regen" style={{ animationDelay: `-${t.d}s` }} />)}</g>}
        {wetter === 'schnee' && <g fill="#fff" opacity=".85">{TROPFEN.map((t, i) => <circle key={i} cx={t.x} cy={t.y} r={1 + (i % 3) * 0.7} className="schnee" style={{ animationDelay: `-${t.d * 4}s` }} />)}</g>}
        {wetter === 'gewitter' && <path d="M150 40l-22 52 16-4-20 50 44-62-18 4 20-40z" fill="#fff6cf" className="blitz" />}
      </svg>
    </div>
  )
})
