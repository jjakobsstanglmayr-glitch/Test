import { useState, type ReactNode } from 'react';
import { bmi, bodyFatPct, weightKg } from '../../shared/body.ts';
import { BROWS, HAIR_STYLES, LASHES, OUTFITS, SHOES, type Look } from '../../shared/look.ts';
import { BODY_GROUPS, FACE_GROUPS, PARAMS, type ParamGroup } from '../../shared/params.ts';
import { bodyOf, DEFAULT_SHAPE } from '../../shared/state.ts';
import { game, useUI } from '../game.ts';

type NumProps = { label: string; value: number; min: number; max: number; step?: number; unit?: string; floor?: number; hint?: string; reset?: number; onChange: (v: number) => void };
/** Regler für den üblichen Bereich, Zahlenfeld ohne Obergrenze */
function Num({ label, value, min, max, step = 0.01, unit, floor, hint, reset, onChange }: NumProps) {
  const [txt, setTxt] = useState<string | null>(null), dec = step >= 1 ? 0 : step >= 0.1 ? 1 : 2, put = (v: number) => onChange(floor !== undefined ? Math.max(floor, v) : v);
  return <div className="num" title={hint}><label><span onDoubleClick={() => reset !== undefined && onChange(reset)}>{label}</span><input type="range" min={Math.min(min, value)} max={Math.max(max, value)} step={step} value={value} aria-label={label} onChange={(e) => put(+e.target.value)} /></label>
    <input className="val" inputMode="decimal" aria-label={`${label} als Zahl`} value={txt ?? value.toFixed(dec)} onFocus={(e) => { setTxt(value.toFixed(dec)); e.target.select(); }} onChange={(e) => { setTxt(e.target.value); const n = parseFloat(e.target.value.replace(',', '.')); if (Number.isFinite(n) && (floor === undefined || n >= floor)) put(n); }} onBlur={() => setTxt(null)} />{unit && <i>{unit}</i>}</div>;
}
const Color = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => <label className="color">{label}<input type="color" value={value} onChange={(e) => onChange(e.target.value)} /></label>;
const Pick = ({ label, value, items, onChange }: { label: string; value: string; items: [string, string][]; onChange: (v: string) => void }) => <label className="row">{label}<select value={value} onChange={(e) => onChange(e.target.value)}>{items.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>;
const Group = ({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) => <details open={open}><summary>{title}</summary><div>{children}</div></details>;
const TABS = ['Basis', 'Gesicht', 'Körper', 'Haare & Make-up', 'Kleidung', 'Persönlichkeit'] as const;

export function Editor() {
  const { screen, tick } = useUI(), [tab, setTab] = useState<(typeof TABS)[number]>('Basis'), [wide, setWide] = useState(false), c = game.c; void tick;
  const up = (f: () => void) => { f(); game.touch(); }, look = (p: Partial<Look>) => up(() => Object.assign(c.look, p)), w = weightKg(c);
  const go = (t: (typeof TABS)[number]) => { setTab(t); game.stage?.setView(t === 'Gesicht' || t === 'Haare & Make-up' ? 'face' : 'full'); };
  const params = (g: ParamGroup, i: number) => <Group key={g} title={g} open={i === 0}>{PARAMS.filter((p) => p.group === g).map((p) => { const one = p.neg.length === 0 && p.pos.length > 0, m = p.soft * (wide ? 4 : 1); return <Num key={p.id} label={p.label} hint={p.hint} value={c.shape[p.id] ?? 0} min={one ? 0 : -m} max={m} reset={0} onChange={(v) => up(() => { c.shape[p.id] = v; })} />; })}</Group>;
  const shuffle = () => up(() => {
    const r = (s: number) => ((Math.random() + Math.random() + Math.random()) / 1.5 - 1) * s; for (const p of PARAMS) { if (p.group === 'Ohren') continue; const face = FACE_GROUPS.includes(p.group); c.shape[p.id] = (DEFAULT_SHAPE[p.id] ?? 0) + (p.neg.length || !p.pos.length ? r(face ? 0.7 : 0.8) : Math.max(0, r(0.5))); }
    c.heightCm = 168 + r(16); const kg = 22.5 + Math.abs(r(9)), tot = kg * (c.heightCm / 100) ** 2; c.fatKg = tot * (0.24 + (kg - 22) * 0.013); c.leanKg = tot - c.fatKg; const h = [Math.random(), Math.random(), Math.random()].map((x) => x ** 3); c.heritage = { european: h[0], asian: h[1], african: h[2] };
    c.look.skinTone = Math.min(1, Math.max(0, h[2] / (h[0] + h[1] + h[2]) + r(0.2))); const hair = Object.keys(HAIR_STYLES).filter((x) => x !== 'none'); c.look.hair = hair[Math.floor(Math.random() * hair.length)]; const hc = ['#17130f', '#2b1c12', '#5a3621', '#8c5a32', '#c9a063', '#7a2d18'][Math.floor(Math.random() * 6)]; c.look.hairColor = hc; c.look.browColor = hc; c.look.eyeColor = ['#5f8aa3', '#5a3a20', '#6f8a55', '#7d8f99', '#3c2413'][Math.floor(Math.random() * 5)];
  });
  const rand = (d: number) => (k: 'european' | 'asian' | 'african') => (v: number) => up(() => { c.heritage[k] = Math.max(d, v); if (c.heritage.european + c.heritage.asian + c.heritage.african <= 0) c.heritage.european = 1; }), her = rand(0);
  return <aside className="editor" aria-label="Charaktereditor">
    <header><h2>{screen === 'create' ? 'Charakter erstellen' : `${c.name} bearbeiten`}</h2><button onClick={shuffle}>Zufall</button></header>
    <div className="tabs" role="tablist">{TABS.map((t) => <button key={t} role="tab" aria-selected={t === tab} onClick={() => go(t)}>{t}</button>)}</div>
    <div className="scroll">
      {tab === 'Basis' && <>
        <label className="row">Name<input value={c.name} maxLength={40} onChange={(e) => up(() => { c.name = e.target.value; })} /></label>
        <Num label="Alter" value={c.ageYears} min={18} max={90} step={1} floor={18} unit="J." onChange={(v) => up(() => { c.ageYears = Math.max(18, v); })} />
        <Num label="Körpergröße" value={c.heightCm} min={140} max={205} step={0.5} floor={60} unit="cm" onChange={(v) => up(() => { c.heightCm = v; })} />
        <Num label="Gewicht" value={w} min={38} max={wide ? 400 : 160} step={0.1} floor={30} unit="kg" onChange={(v) => up(() => { const d = v - w, f = Math.max(2, c.fatKg + d * 0.8); c.leanKg = Math.max(26, v - f); c.fatKg = v - c.leanKg > 2 ? v - c.leanKg : 2; })} />
        <Num label="Körperfettanteil" value={bodyFatPct(c)} min={6} max={65} step={0.1} floor={3} unit="%" onChange={(v) => up(() => { const p = Math.min(85, v) / 100; c.fatKg = w * p; c.leanKg = w - c.fatKg; })} />
        <Num label="Muskelmasse (fettfrei)" value={c.leanKg} min={30} max={95} step={0.1} floor={26} unit="kg" onChange={(v) => up(() => { c.leanKg = v; })} />
        <p className="hint">BMI {bmi(bodyOf(c)).toFixed(1).replace('.', ',')}. Der Körper wird so geformt, dass sein Volumen zu diesem Gewicht passt.</p>
        <Group title="Hautton" open><Num label="Helligkeit" value={c.look.skinTone} min={0} max={1} onChange={(v) => look({ skinTone: Math.min(1, Math.max(0, v)) })} /><Num label="Unterton kühl ↔ warm" value={c.look.skinWarmth} min={-1} max={1} onChange={(v) => look({ skinWarmth: v })} /></Group>
        <Group title="Knochenbau und Züge mischen" open><Num label="Europäisch" value={c.heritage.european} min={0} max={1} floor={0} onChange={her('european')} /><Num label="Asiatisch" value={c.heritage.asian} min={0} max={1} floor={0} onChange={her('asian')} /><Num label="Afrikanisch" value={c.heritage.african} min={0} max={1} floor={0} onChange={her('african')} /></Group></>}
      {(tab === 'Gesicht' || tab === 'Körper') && <><label className="row wide">Extrembereich der Regler (4×)<input type="checkbox" checked={wide} onChange={(e) => setWide(e.target.checked)} /></label><p className="hint">Im Zahlenfeld geht jeder Wert, auch weit über den Regler hinaus. Doppelklick auf den Namen setzt zurück.</p>{(tab === 'Gesicht' ? FACE_GROUPS : BODY_GROUPS).map(params)}</>}
      {tab === 'Haare & Make-up' && <><Pick label="Frisur" value={c.look.hair} items={Object.entries(HAIR_STYLES)} onChange={(hair) => look({ hair })} /><Num label="Haarlänge" value={c.look.hairLength} min={0.1} max={2} floor={0.05} onChange={(v) => look({ hairLength: v })} />
        <div className="colors"><Color label="Haarfarbe" value={c.look.hairColor} onChange={(v) => look({ hairColor: v })} /><Color label="Spitzen" value={c.look.hairTipColor} onChange={(v) => look({ hairTipColor: v })} /><Color label="Brauen" value={c.look.browColor} onChange={(v) => look({ browColor: v })} /><Color label="Augen" value={c.look.eyeColor} onChange={(v) => look({ eyeColor: v })} /></div><Num label="Gefärbte Spitzen" value={c.look.hairTips} min={0} max={1} onChange={(v) => look({ hairTips: v })} />
        <Pick label="Augenbrauen" value={c.look.brow} items={BROWS.map((b, i) => [b, `Form ${i + 1}`])} onChange={(brow) => look({ brow })} /><Pick label="Wimpern" value={c.look.lashes} items={Object.entries(LASHES)} onChange={(lashes) => look({ lashes })} />
        <Num label="Lippenstift" value={c.look.lipstick} min={0} max={1} onChange={(v) => look({ lipstick: v })} /><Num label="Lidschatten" value={c.look.eyeshadow} min={0} max={1} onChange={(v) => look({ eyeshadow: v })} /><Num label="Nagellack" value={c.look.nails} min={0} max={1} onChange={(v) => look({ nails: v })} /><div className="colors"><Color label="Lippen" value={c.look.lipColor} onChange={(v) => look({ lipColor: v })} /><Color label="Lider" value={c.look.eyeshadowColor} onChange={(v) => look({ eyeshadowColor: v })} /><Color label="Nägel" value={c.look.nailColor} onChange={(v) => look({ nailColor: v })} /></div></>}
      {tab === 'Kleidung' && <><Pick label="Outfit" value={c.look.outfit} items={Object.entries(OUTFITS).map(([k, o]) => [k, o.label])} onChange={(outfit) => look({ outfit })} /><Pick label="Schuhe" value={c.look.shoes} items={Object.entries(SHOES)} onChange={(shoes) => look({ shoes })} />
        {OUTFITS[c.look.outfit]?.colors === 'recolor' && <label className="row">Eigene Farbe<input type="checkbox" checked={c.look.recolor} onChange={(e) => look({ recolor: e.target.checked })} /></label>}<div className="colors"><Color label={OUTFITS[c.look.outfit]?.colors === 'top+bottom' ? 'Oberteil' : 'Farbe'} value={c.look.topColor} onChange={(v) => look({ topColor: v })} />{OUTFITS[c.look.outfit]?.colors === 'top+bottom' && <Color label="Unterteil" value={c.look.bottomColor} onChange={(v) => look({ bottomColor: v })} />}</div></>}
      {tab === 'Persönlichkeit' && <>{([['warmth', 'Kühl ↔ herzlich'], ['humor', 'Ernst ↔ humorvoll'], ['temper', 'Gelassen ↔ temperamentvoll'], ['confidence', 'Unsicher ↔ selbstbewusst'], ['openness', 'Vorsichtig ↔ neugierig'], ['discipline', 'Genießerisch ↔ diszipliniert']] as const).map(([k, l]) => <Num key={k} label={l} value={c.personality[k]} min={0} max={100} step={1} onChange={(v) => up(() => { c.personality[k] = Math.min(100, Math.max(0, v)); })} />)}<label className="col">Über sie (Beruf, Hobbys, Eigenheiten)<textarea rows={5} maxLength={1500} value={c.personality.about} placeholder="z. B. arbeitet als Grafikerin, liebt Horrorfilme und kann nicht kochen" onChange={(e) => up(() => { c.personality.about = e.target.value; })} /></label></>}
    </div>
    <footer><button className="primary" disabled={!c.name.trim()} onClick={() => (screen === 'create' ? game.start() : game.doneEdit())}>{screen === 'create' ? 'Leben beginnen' : 'Fertig'}</button></footer>
  </aside>;
}
