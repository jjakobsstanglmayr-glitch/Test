import { bestOf, fmt, paintOf, save, settings, type Settings } from '../core/settings';
import type { Input } from '../core/input';
import type { Audio } from '../core/audio';
import { DIFFICULTIES } from '../sim/ai';
import type { Race } from '../sim/race';
import { CARS, PAINTS, carById, statBars } from '../sim/specs';
import { TRACKS } from '../track/defs';
import { Path } from '../track/path';
import { ICON } from './icons';

export type Screen = 'main' | 'car' | 'track' | 'race' | 'options' | 'pause' | 'results' | 'loading' | 'none';
export interface Hooks { start(): void; resume(): void; restart(): void; quit(): void; resetCar(): void; quality(): void; preview(shift: number | null): void; screen(s: Screen): void; drag(dx: number): void }
const CTRL = { buttons: 'Tasten', joystick: 'Joystick', tilt: 'Neigen' } as const;
const outline = new Map<string, string>();
function trackPath(id: string) {
  let s = outline.get(id); if (s) return s; const d = TRACKS.find((t) => t.id === id)!, p = new Path(d.corners, true, d.hw, d.wall); let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (let i = 0; i < p.n; i++) { a = Math.min(a, p.px[i]); c = Math.max(c, p.px[i]); b = Math.min(b, p.pz[i]); e = Math.max(e, p.pz[i]); }
  const pts: string[] = []; for (let i = 0; i < p.n; i += 8) pts.push(`${p.px[i].toFixed(0)},${p.pz[i].toFixed(0)}`); const m = 30;
  s = `<svg viewBox="${a - m} ${b - m} ${c - a + 2 * m} ${e - b + 2 * m}"><polygon points="${pts.join(' ')}" class="o"/><polygon points="${pts.join(' ')}" class="i"/><circle cx="${p.px[0]}" cy="${p.pz[0]}" r="13"/></svg>`; outline.set(id, s); return s;
}

export class Menus {
  readonly el = document.createElement('div'); screen: Screen = 'main'; private back: Screen = 'main'; private tiltNote = '';
  constructor(private h: Hooks, private input: Input, private audio: Audio) {
    this.el.className = 'menus';
    this.el.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]'); if (!b) return; this.audio.unlock(); this.audio.play('click'); void this.act(b.dataset.a!, b.dataset.v); });
    this.el.addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.type !== 'range') return; (settings as unknown as Record<string, number>)[t.dataset.s!] = +t.value; t.style.setProperty('--p', `${((+t.value - +t.min) / (+t.max - +t.min)) * 100}%`); const o = t.parentElement!.querySelector('output'); if (o) o.textContent = Math.round(+t.value * 100) + ' %'; save(); this.audio.volumes(); });
    let px: number | null = null; this.el.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('.stage')) px = e.clientX; }); this.el.addEventListener('pointermove', (e) => { if (px !== null) { this.h.drag((e.clientX - px) * 0.0022); px = e.clientX; } }); addEventListener('pointerup', () => (px = null)); addEventListener('pointercancel', () => (px = null));
  }

  show(s: Screen, data?: unknown) {
    this.screen = s; this.el.className = 'menus s-' + s; this.h.screen(s);
    this.h.preview(s === 'main' ? -0.23 : s === 'car' ? 0.17 : null);
    this.el.innerHTML = { main: () => this.main(), car: () => this.car(), track: () => this.track(), race: () => this.race(), options: () => this.options(), pause: () => this.pause(), results: () => this.results(data as Race), loading: () => this.loading(), none: () => '' }[s]();
    this.el.querySelectorAll<HTMLInputElement>('input[type=range]').forEach((t) => t.style.setProperty('--p', `${((+t.value - +t.min) / (+t.max - +t.min)) * 100}%`));
  }
  private rerender() { const sc = this.el.querySelector('.scroll')?.scrollTop ?? 0; this.show(this.screen); const n = this.el.querySelector('.scroll'); if (n) n.scrollTop = sc; }

  private async act(a: string, v?: string) {
    const S = settings;
    switch (a) {
      case 'go': if (v === 'options') this.back = this.screen; this.show(v as Screen); break;
      case 'back': this.show(this.back); break;
      case 'full': if (document.fullscreenElement) await document.exitFullscreen?.(); else await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); break;
      case 'car': S.car = v as Settings['car']; save(); this.rerender(); break;
      case 'step': { const i = CARS.findIndex((c) => c.id === S.car); S.car = CARS[(i + +v! + CARS.length) % CARS.length].id; save(); this.rerender(); break; }
      case 'paint': S.paints[S.car] = +v!; save(); this.rerender(); break;
      case 'track': S.track = v as Settings['track']; save(); this.rerender(); break;
      case 'opp': S.opponents = Math.min(7, Math.max(1, S.opponents + +v!)); save(); this.rerender(); break;
      case 'set': {
        const [k, x] = v!.split('='); if (k === 'control' && x === 'tilt') { const r = await this.input.enableTilt(); this.tiltNote = { ok: '', denied: 'Der Bewegungssensor wurde nicht freigegeben. Schließe den Tab, öffne das Spiel neu und tippe auf „Erlauben".', unsupported: 'Hier kommen keine Daten vom Bewegungssensor an. Nimm Tasten oder Joystick.', insecure: 'Neigen braucht HTTPS. Öffne das Spiel über die https-Adresse.' }[r]; if (r !== 'ok') { this.rerender(); break; } setTimeout(() => this.input.calibrate(), 400); }
        if (k === 'control') { if (x !== 'tilt') this.tiltNote = ''; }
        (S as unknown as Record<string, unknown>)[k] = x === 'true' ? true : x === 'false' ? false : /^\d+$/.test(x) ? +x : x; save(); if (k === 'quality' || k === 'dynamicRes') this.h.quality(); this.rerender(); break;
      }
      case 'calib': this.input.calibrate(); this.tiltNote = 'Mittelstellung übernommen.'; this.rerender(); break;
      case 'start': if (S.control === 'tilt') { if ((await this.input.enableTilt()) !== 'ok') { this.tiltNote = 'Ohne Freigabe des Bewegungssensors geht Neigen nicht. Wähle hier eine andere Steuerung oder erlaube den Zugriff.'; this.back = 'race'; this.show('options'); break; } } this.h.start(); break;
      case 'resume': this.h.resume(); break; case 'restart': this.h.restart(); break; case 'quit': this.h.quit(); break; case 'reset': this.h.resetCar(); break;
    }
  }

  private head(t: string, back: Screen | 'back') { return `<header><button class="round" data-a="${back === 'back' ? 'back' : 'go'}" data-v="${back}" aria-label="Zurück">${ICON.back}</button><h2>${t}</h2></header>`; }
  private seg(k: keyof Settings, opts: [string | number | boolean, string][]) { return `<div class="seg">${opts.map(([v, l]) => `<button data-a="set" data-v="${k}=${v}" class="${settings[k] === v ? 'on' : ''}">${l}</button>`).join('')}</div>`; }
  private toggle(k: keyof Settings) { return `<button class="toggle ${settings[k] ? 'on' : ''}" role="switch" aria-checked="${settings[k]}" data-a="set" data-v="${k}=${!settings[k]}"><i></i><span>${settings[k] ? 'An' : 'Aus'}</span></button>`; }
  private range(k: 'sensitivity' | 'master' | 'music' | 'sfx', a: number, b: number) { return `<div class="range"><input type="range" min="${a}" max="${b}" step="0.05" value="${settings[k]}" data-s="${k}" aria-label="${k}"/><output>${Math.round(settings[k] * 100)} %</output></div>`; }

  private main() {
    return `<div class="stage"></div><section class="hero"><h1><span>Asphalt</span><span>Legenden</span></h1><nav><button class="cta" data-a="go" data-v="car">Rennen fahren</button><button data-a="start">Schnellstart<small>${carById(settings.car).name} · ${TRACKS.find((t) => t.id === settings.track)!.name}</small></button><button data-a="go" data-v="options">Optionen</button></nav></section>
      <button class="round full" data-a="full" aria-label="Vollbild">${ICON.full}</button>`;
  }
  private car() {
    const c = carById(settings.car), p = paintOf(c.id);
    return `${this.head('Auto wählen', 'main')}<div class="stage"></div><button class="arrow a-l" data-a="step" data-v="-1" aria-label="Voriges Auto">${ICON.left}</button><button class="arrow a-r" data-a="step" data-v="1" aria-label="Nächstes Auto">${ICON.right}</button>
      <aside class="panel"><h3>${c.name}</h3><p>${c.kind}</p><div class="bars">${statBars(c).map((b) => `<label>${b.label}<i style="--v:${(b.v * 100).toFixed(0)}%"></i></label>`).join('')}</div>
      <div class="paints">${PAINTS.map((q) => `<button data-a="paint" data-v="${q.hex}" class="${q.hex === p ? 'on' : ''}" style="--c:#${q.hex.toString(16).padStart(6, '0')}" aria-label="${q.name}"></button>`).join('')}</div>
      <button class="cta" data-a="go" data-v="track">Weiter zur Strecke</button></aside>
      <div class="tabs scroll">${CARS.map((q) => `<button data-a="car" data-v="${q.id}" class="${q.id === c.id ? 'on' : ''}">${q.kind}</button>`).join('')}</div>`;
  }
  private track() {
    return `${this.head('Strecke wählen', 'car')}<div class="tracks">${TRACKS.map((t) => { const b = bestOf(t.id); return `<button data-a="track" data-v="${t.id}" class="card ${t.id === settings.track ? 'on' : ''}" style="background-image:url(./previews/${t.id}.jpg)"><div class="tmap">${trackPath(t.id)}</div><div class="cap"><h3>${t.name}</h3><p>${t.subtitle}. ${t.blurb}</p><dl><dt>Beste Runde</dt><dd>${fmt(b.lap)}</dd><dt>Bestes Rennen</dt><dd>${fmt(b.race)}</dd></dl></div></button>`; }).join('')}</div>
      <footer><button class="cta" data-a="go" data-v="race">Weiter</button></footer>`;
  }
  private race() {
    const S = settings, d = DIFFICULTIES.find((q) => q.id === S.difficulty)!;
    return `${this.head('Rennen einstellen', 'track')}<div class="form scroll">
      <div class="row"><b>Gegner</b><div class="stepper"><button data-a="opp" data-v="-1" ${S.opponents < 2 ? 'disabled' : ''}>−</button><output>${S.opponents}</output><button data-a="opp" data-v="1" ${S.opponents > 6 ? 'disabled' : ''}>+</button></div></div>
      <div class="row"><b>Schwierigkeit<small>${d.info}</small></b>${this.seg('difficulty', DIFFICULTIES.map((q) => [q.id, q.name]))}</div>
      <div class="row"><b>Items und Waffen<small>Aus: reines Rennen ohne Itemboxen.</small></b>${this.toggle('weapons')}</div>
      <div class="row"><b>Aufholhilfe<small>Gegner passen ihr Tempo um höchstens 4 % an.</small></b>${this.toggle('catchUp')}</div>
      <div class="row"><b>Steuerung</b>${this.seg('control', Object.entries(CTRL) as [string, string][])}</div>${this.note()}</div>
      <footer><span>${carById(S.car).name} · ${TRACKS.find((t) => t.id === S.track)!.name} · 3 Runden</span><button class="cta" data-a="start">Start</button></footer>`;
  }
  private note() { return this.tiltNote ? `<p class="note">${this.tiltNote}</p>` : ''; }
  private options() {
    return `${this.head('Optionen', 'back')}<div class="form scroll"><h4>Steuerung</h4>
      <div class="row"><b>Lenkung</b>${this.seg('control', Object.entries(CTRL) as [string, string][])}</div>${this.note()}
      ${settings.control === 'tilt' ? '<div class="row"><b>Mittelstellung<small>Tablet bequem halten, dann antippen.</small></b><button class="small" data-a="calib">Neu ausrichten</button></div>' + `<div class="row"><b>Neigung umkehren<small>Falls dein Tablet verkehrt herum lenkt.</small></b>${this.toggle('tiltInvert')}</div>` : ''}
      <div class="row"><b>Lenkempfindlichkeit</b>${this.range('sensitivity', 0.5, 1.6)}</div>
      <div class="row"><b>Automatisch Gas geben</b>${this.toggle('autoGas')}</div><div class="row"><b>Linkshänder<small>Lenkung rechts, Pedale links.</small></b>${this.toggle('leftHanded')}</div>
      <h4>Ton</h4><div class="row"><b>Gesamt</b>${this.range('master', 0, 1)}</div><div class="row"><b>Musik</b>${this.range('music', 0, 1)}</div><div class="row"><b>Effekte und Motor</b>${this.range('sfx', 0, 1)}</div>
      <h4>Grafik</h4><div class="row"><b>Qualität<small>${this.back === 'pause' ? 'Im laufenden Rennen ab dem nächsten Start vollständig aktiv.' : 'Niedrig für ältere Tablets, Hoch für aktuelle.'}</small></b>${this.seg('quality', [[0, 'Niedrig'], [1, 'Mittel'], [2, 'Hoch']])}</div>
      <div class="row"><b>Auflösung automatisch anpassen<small>Hält die Bildrate stabil.</small></b>${this.toggle('dynamicRes')}</div><div class="row"><b>Bildrate anzeigen</b>${this.toggle('showFps')}</div>
      <h4>Tastatur</h4><p class="keys"><kbd>Pfeile</kbd> oder <kbd>WASD</kbd> fahren, <kbd>Leertaste</kbd> Drift, <kbd>Umschalt</kbd> Boost, <kbd>E</kbd> Item, <kbd>R</kbd> zurücksetzen, <kbd>Esc</kbd> Pause</p></div>`;
  }
  private pause() { return `<div class="dialog"><h2>Pause</h2><button class="cta" data-a="resume">Weiterfahren</button><button data-a="reset">Auf die Strecke zurücksetzen</button><button data-a="restart">Neu starten</button><button data-a="go" data-v="options">Optionen</button><button data-a="quit">Zum Hauptmenü</button></div>`; }
  private loading() { return `<div class="load"><h2>${TRACKS.find((t) => t.id === settings.track)!.name}</h2><p>Strecke wird aufgebaut …</p><i></i></div>`; }
  rows(r: Race) {
    const w = r.order[0]; return r.order.map((c) => `<tr class="${c.isPlayer ? 'me' : ''}"><td>${c.rank}</td><td><i style="--c:#${c.paint.toString(16).padStart(6, '0')}"></i>${c.name}</td><td>${c.spec.name}</td><td>${c.lapTimes.length ? fmt(Math.min(...c.lapTimes)) : '–'}</td><td>${c.finished ? (c === w ? fmt(c.finishTime) : '+' + (c.finishTime - w.finishTime).toFixed(2).replace('.', ',')) : 'fährt noch'}</td></tr>`).join('');
  }
  private results(r: Race) {
    const p = r.player, t = ['Sieg!', 'Platz 2', 'Platz 3'][p.rank - 1] ?? `Platz ${p.rank}`, rec = (r as Race & { records?: string[] }).records ?? [];
    return `<div class="result"><div class="rhead"><h2 class="${p.rank < 4 ? 'top' : ''}">${t}</h2><p>${TRACKS.find((q) => q.id === r.track.def.id)!.name} · ${DIFFICULTIES.find((d) => d.id === r.opts.difficulty)!.name}</p>${rec.map((q) => `<span class="rec">${q}</span>`).join('')}</div>
      <div class="scroll tbl"><table><thead><tr><th></th><th>Fahrer</th><th>Auto</th><th>Beste Runde</th><th>Zeit</th></tr></thead><tbody>${this.rows(r)}</tbody></table></div>
      <div class="acts"><button class="cta" data-a="restart">Nochmal</button><button data-a="quit" >Hauptmenü</button></div></div>`;
  }
  refreshResults(r: Race) { const b = this.el.querySelector('.tbl tbody'); if (b) { const h = this.rows(r); if (b.innerHTML !== h) b.innerHTML = h; } }
}
