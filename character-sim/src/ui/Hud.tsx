import { useState } from 'react';
import type { Action } from '../../shared/actions.ts';
import { bmi, bodyFatPct, weightKg } from '../../shared/body.ts';
import { paramLabel } from '../../shared/prompt.ts';
import { drunkText } from '../../shared/simulation.ts';
import { bodyOf, clock } from '../../shared/state.ts';
import { ask, game, toast, useUI } from '../game.ts';
import { exportFile, importFile } from '../save.ts';

const de = (x: number, d = 1) => x.toFixed(d).replace('.', ',');
function Bar({ label, v, invert }: { label: string; v: number; invert?: boolean }) { const bad = invert ? v > 70 : v < 25; return <div className={`vital ${bad ? 'bad' : ''}`} role="meter" aria-label={label} aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}><span>{label}</span><div><i style={{ width: `${v}%` }} /></div></div>; }

const eat = (food: string, kcal: number, look: Extract<Action, { name: 'eat' }>['input']['look']): Action => ({ name: 'eat', input: { food, kcal, look } });
const drink = (d: string, ml: number, kcal: number, g: number, look: Extract<Action, { name: 'drink' }>['input']['look'], color: string): Action => ({ name: 'drink', input: { drink: d, ml, kcal, alcohol_grams: g, look, color } });
const op = (name: string, area: Extract<Action, { name: 'procedure' }>['input']['area'], ch: Record<string, number>, fat = 0): Action => ({ name: 'procedure', input: { name, area, changes: Object.entries(ch).map(([param, delta]) => ({ param, delta })), remove_fat_kg: fat } });
const time = (days: number, kcal: number, tr: number): Action => ({ name: 'pass_time', input: { days, kcal_per_day: kcal, training_minutes_per_day: tr } });
const ex = (kind: Extract<Action, { name: 'exercise' }>['input']['kind'], minutes: number, intensity: number): Action => ({ name: 'exercise', input: { kind, minutes, intensity } });
const MENU: Record<string, [string, Action][]> = {
  Essen: [['Pizza', eat('Pizza', 950, 'pizza')], ['Burger-Menü', eat('Burger-Menü', 1350, 'burger')], ['Donuts', eat('3 Donuts', 960, 'sweet')], ['Eis', eat('Eis', 330, 'icecream')], ['Pasta', eat('Pasta', 720, 'bowl')], ['Sandwich', eat('Sandwich', 380, 'bread')], ['Salat', eat('Salat', 220, 'bowl')], ['Apfel', eat('Apfel', 90, 'apple')]],
  Trinken: [['Wasser', drink('Wasser', 400, 0, 0, 'glass', '#cfe6f2')], ['Kaffee', drink('Kaffee', 200, 40, 0, 'mug', '#3b2314')], ['Cola', drink('Cola', 400, 170, 0, 'cup', '#c8322d')], ['Milchshake', drink('Milchshake', 450, 620, 0, 'cup', '#e8a7b8')], ['Bier', drink('Bier', 500, 215, 20, 'bottle', '#8a5a1e')], ['Wein', drink('Rotwein', 200, 160, 19, 'wine', '#6e1428')], ['Cocktail', drink('Cocktail', 300, 240, 25, 'glass', '#f08a4b')]],
  Bewegung: [['Krafttraining', ex('krafttraining', 60, 0.8)], ['Laufen', ex('laufen', 40, 0.7)], ['Kniebeugen', ex('kniebeugen', 15, 0.8)], ['Hampelmann', ex('hampelmann', 10, 0.9)], ['Yoga', ex('yoga', 45, 0.5)], ['Tanzen', ex('tanzen', 20, 0.7)]],
  Ausruhen: [['Schlafen (8 h)', { name: 'rest', input: { kind: 'schlafen', hours: 8 } }], ['Sofa (1 h)', { name: 'rest', input: { kind: 'entspannen', hours: 1 } }], ['Duschen', { name: 'rest', input: { kind: 'duschen', hours: 0.25 } }], ['Aufwecken', { name: 'rest', input: { kind: 'aufstehen', hours: 0 } }]],
  Klinik: [['Brust vergrößern', op('Brustvergrößerung', 'brust', { breastSize: 0.8, breastFirmness: 0.2 })], ['Brust verkleinern', op('Brustverkleinerung', 'brust', { breastSize: -0.8 })], ['Bruststraffung', op('Bruststraffung', 'brust', { breastFirmness: 0.8, breastHeight: 0.5 })], ['Po vergrößern', op('Po-Vergrößerung', 'po', { buttSize: 0.8 })], ['Fett absaugen (5 kg)', op('Fettabsaugung', 'bauch', { belly: -0.2 }, 5)], ['Bauchstraffung', op('Bauchstraffung', 'bauch', { belly: -0.6, bellyTone: -0.8 })], ['Lippen aufspritzen', op('Lippen aufspritzen', 'lippen', { lipFullUpper: 0.8, lipFullLower: 0.7 })], ['Nase verfeinern', op('Nasenoperation', 'nase', { noseWidth: -0.8, noseHump: -0.8, noseTip: 0.5 })], ['Facelift', op('Facelift', 'gesicht', { eyeBags: -0.8, doubleChin: -0.6 })]],
  Zeit: [['1 Tag normal', time(1, 1900, 10)], ['1 Woche schlemmen', time(7, 4600, 0)], ['1 Monat schlemmen', time(30, 4600, 0)], ['1 Woche Diät & Sport', time(7, 1300, 75)], ['1 Monat Diät & Sport', time(30, 1300, 75)], ['1 Monat Muskelaufbau', time(30, 2700, 100)]],
};

function Changes({ close }: { close: () => void }) {
  const c = game.c, w = weightKg(c), first = c.history[0];
  return <div className="sheet" role="dialog" aria-label="Veränderungen"><header><h2>Veränderungen</h2><button onClick={close} aria-label="Schließen">✕</button></header>
    <table><thead><tr><th /><th>Anfang</th><th>Jetzt</th></tr></thead><tbody>
      <tr><td>Gewicht</td><td>{de(c.start.weightKg)} kg</td><td>{de(w)} kg</td></tr>{first && <tr><td>Körperfett</td><td>{de(first.fatPct, 0)} %</td><td>{de(bodyFatPct(c), 0)} %</td></tr>}<tr><td>BMI</td><td>{de(c.start.weightKg / (c.heightCm / 100) ** 2)}</td><td>{de(bmi(bodyOf(c)))}</td></tr></tbody></table>
    {c.healing.length > 0 && <p className="heal">In Heilung: {c.healing.map((h) => `${h.label} (noch ${Math.ceil(h.hoursLeft)} h)`).join(', ')}</p>}
    <h3>Aktuelle Körperwerte</h3><p className="tags">{Object.entries(c.shape).filter(([, v]) => Math.abs(v) >= 0.05).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 24).map(([k, v]) => <span key={k}>{paramLabel(k)} {v > 0 ? '+' : ''}{de(v)}</span>)}</p>
    <h3>Verlauf</h3><ol className="log">{c.log.length ? [...c.log].reverse().slice(0, 150).map((l, i) => <li key={i}><time>Tag {clock(l.t).day}, {clock(l.t).text}</time><span>{l.text}</span></li>) : <li>Noch nichts passiert.</li>}</ol>
    <h3>Erinnerungen</h3><ul className="log">{c.memories.length ? [...c.memories].reverse().map((m, i) => <li key={i}><span>{m.text}</span></li>) : <li>Noch keine.</li>}</ul></div>;
}
function Settings({ close }: { close: () => void }) {
  const s = game.c.settings, { ai, model } = useUI(), up = (p: Partial<typeof s>) => { Object.assign(s, p); game.touch(); game.persist(); };
  return <div className="sheet" role="dialog" aria-label="Einstellungen"><header><h2>Einstellungen</h2><button onClick={close} aria-label="Schließen">✕</button></header>
    <label className="row">Körper verändert sich<select value={s.metabolism} onChange={(e) => up({ metabolism: +e.target.value })}><option value={1}>realistisch (1×)</option><option value={3}>schneller (3×)</option><option value={8}>schnell (8×)</option><option value={20}>sehr schnell (20×)</option></select></label>
    <label className="row">Spieluhr<select value={s.timeScale} onChange={(e) => up({ timeScale: +e.target.value })}><option value={0}>pausiert</option><option value={1 / 60}>Echtzeit</option><option value={1}>1 s = 1 min</option><option value={5}>1 s = 5 min</option><option value={20}>1 s = 20 min</option></select></label>
    <label className="row">Sprachausgabe<input type="checkbox" checked={s.voice} onChange={(e) => up({ voice: e.target.checked })} /></label>
    <label className="row">Meldet sich von selbst<input type="checkbox" checked={s.proactive} onChange={(e) => up({ proactive: e.target.checked })} /></label>
    <label className="row">Grafik<select defaultValue={localStorage.getItem('charsim.quality') ?? 'high'} onChange={(e) => { localStorage.setItem('charsim.quality', e.target.value); toast('Gilt nach dem Neuladen der Seite.'); }}><option value="high">hoch</option><option value="low">sparsam</option></select></label>
    <p className="hint">KI: {ai ? model : 'nicht verbunden (Offline-Modus). API-Schlüssel in .env eintragen und Server neu starten.'}</p>
    <div className="btns"><button onClick={() => exportFile(game.c)}>Spielstand exportieren</button><label className="btn">Importieren<input type="file" accept="application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const c = await importFile(f); if (c) { game.replace(c); toast('Spielstand geladen.'); close(); } else toast('Diese Datei ist kein gültiger Spielstand.', true); }} /></label><button className="danger" onClick={() => ask(`${game.c.name} und alle Gespräche löschen und neu beginnen?`, 'Löschen', () => game.reset())}>Neu beginnen</button></div></div>;
}

export function Hud() {
  const { tick, chatOpen } = useUI(), [menu, setMenu] = useState<string | null>(null), [sheet, setSheet] = useState<'changes' | 'settings' | null>(null); void tick;
  const c = game.c, v = c.vitals, t = clock(c.minutes), w = weightKg(c), d = w - c.start.weightKg;
  return <>
    <div className="status"><header><strong>{c.name}</strong><span>Tag {t.day}, {t.text}</span></header>
      <p className="weight"><b>{de(w)} kg</b>{Math.abs(d) >= 0.1 && <em>{d > 0 ? '+' : '−'}{de(Math.abs(d))}</em>}<span>{de(bodyFatPct(c), 0)} % Fett</span></p>
      <Bar label="Sättigung" v={v.satiety} /><Bar label="Durst gestillt" v={v.hydration} /><Bar label="Energie" v={v.energy} /><Bar label="Stimmung" v={v.mood} /><Bar label="Gesundheit" v={v.health} /><Bar label="Fitness" v={v.fitness} /><Bar label="Stress" v={v.stress} invert /><Bar label="Zuneigung" v={c.relationship.affection} />
      {(v.bac >= 0.05 || v.alcoholStomach > 2) && <p className="bac">{de(v.bac, 2)} ‰, {drunkText(v.bac)}</p>}{c.healing.length > 0 && <p className="bac">Erholt sich: {c.healing.map((h) => h.label).join(', ')}</p>}</div>
    <nav className="tools"><button onClick={() => setSheet(sheet === 'changes' ? null : 'changes')}>Veränderungen</button><button onClick={() => { setSheet(null); game.edit(); }}>Bearbeiten</button><button onClick={() => setSheet(sheet === 'settings' ? null : 'settings')}>Einstellungen</button><button onClick={() => useUI.setState({ chatOpen: !chatOpen })}>{chatOpen ? 'Nur ansehen' : 'Chat öffnen'}</button></nav>
    <div className="actions">{menu && <div className="pop">{MENU[menu].map(([l, a]) => <button key={l} onClick={() => { setMenu(null); game.doAndReact(a); }}>{l}</button>)}</div>}
      <div className="dock">{Object.keys(MENU).map((m) => <button key={m} aria-expanded={menu === m} className={menu === m ? 'on' : ''} onClick={() => setMenu(menu === m ? null : m)}>{m}</button>)}</div></div>
    {sheet === 'changes' && <Changes close={() => setSheet(null)} />}{sheet === 'settings' && <Settings close={() => setSheet(null)} />}
  </>;
}
