import { Audio } from './core/audio';
import { Input } from './core/input';
import { clamp, wrapAngle } from './core/math';
import { fmt, paintOf, record, settings } from './core/settings';
import { Race, DT, type RaceEvent } from './sim/race';
import { carById } from './sim/specs';
import { TRACKS } from './track/defs';
import { Track } from './track/track';
import { GameRenderer } from './render/renderer';
import { Showroom } from './render/showroom';
import { buildSky } from './render/sky';
import { THEMES } from './render/themes';
import { RaceView } from './render/view';
import { buildWorld, QUALITY, type World } from './render/world';
import { Hud } from './ui/hud';
import { Menus } from './ui/menus';

type Mode = 'menu' | 'loading' | 'race' | 'paused';
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const TONE: Record<string, number> = { stock: 0.95, muscle: 0.8, rally: 1.12, super: 1.28, pickup: 0.72, retro: 1.02, compact: 1.22, proto: 1.35 };

export class Game {
  readonly audio = new Audio(); readonly r: GameRenderer; readonly input: Input; readonly menus: Menus; readonly hud: Hud;
  mode: Mode = 'menu'; race: Race | null = null; view: RaceView | null = null; private world: World | null = null; private worldKey = ''; private track: Track | null = null; private sky: ReturnType<typeof buildSky> | null = null;
  private show: Showroom; private showing = true; private acc = 0; private last = 0; private resultsT = 0; private resultsUp = false; private hadItem = false; private warnT = 0; private wake: { release(): Promise<void> } | null = null;

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement) {
    const pad = document.createElement('div'); pad.className = 'pad';
    this.r = new GameRenderer(canvas); this.applyQuality(); this.input = new Input(pad); this.hud = new Hud(pad); this.show = new Showroom(this.r);
    this.menus = new Menus({
      start: () => void this.start(), resume: () => this.resume(), restart: () => void this.start(), quit: () => this.quit(), quality: () => this.applyQuality(),
      resetCar: () => { this.resetCar(); this.resume(); }, drag: (d) => (this.show.drag += d * 0.35), screen: (s) => { document.body.dataset.screen = s; },
      preview: (s) => { this.showing = s !== null; if (s !== null) this.show.show(settings.car, paintOf(settings.car), s); },
    }, this.input, this.audio);
    ui.append(this.hud.el, pad, this.menus.el);
    this.hud.el.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.pausebtn')) this.pause(); });
    this.input.onPause = () => (this.mode === 'race' ? this.pause() : this.mode === 'paused' && this.resume()); this.input.onReset = () => this.resetCar();
    addEventListener('resize', () => { this.r.resize(); if (this.track && this.mode !== 'menu') { this.hud.build(this.track); this.input.layout(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.mode === 'race' && !this.resultsUp) this.pause(); this.audio.suspend(true); } else { this.audio.suspend(false); if (this.mode === 'race') void this.keepAwake(); } });
    addEventListener('pointerdown', () => this.audio.unlock()); addEventListener('keydown', () => this.audio.unlock());
    const portrait = matchMedia('(orientation: portrait)'); portrait.addEventListener('change', () => { if (portrait.matches && this.mode === 'race' && !this.resultsUp) this.pause(); });
    this.menus.show('main'); this.audio.music('menu');
  }

  private applyQuality() { this.r.dynamic = settings.dynamicRes; if (this.r.quality !== QUALITY[settings.quality] || !this.ready) { this.ready = true; this.r.setQuality(QUALITY[settings.quality]); } if (!settings.dynamicRes && this.r.scale !== 1) { this.r.scale = 1; this.r.resize(); } }
  private ready = false;

  async start(seed = Math.floor(Math.random() * 1e6), autopilot = false) {
    if (this.mode === 'loading') return; this.mode = 'loading'; this.input.active = false; this.menus.show('loading'); this.audio.stopEngine(); document.body.classList.remove('racing');
    await frame(); await frame();
    const def = TRACKS.find((t) => t.id === settings.track)!, q = this.r.quality, key = `${def.id}|${q.level}`;
    this.view?.dispose(); this.view = null;
    if (key !== this.worldKey) {
      this.world?.dispose(); this.world = null; if (this.track?.def !== def) this.track = new Track(def); await frame();
      this.sky?.dispose(); this.sky = buildSky(this.r.gl, THEMES[def.id], q.sky); await frame();
      this.world = buildWorld(this.track, this.sky, q); this.worldKey = key; await frame();
    }
    this.race = new Race(this.track!, { car: settings.car, paint: paintOf(settings.car), opponents: settings.opponents, difficulty: settings.difficulty, weapons: settings.weapons, catchUp: settings.catchUp, laps: 3, seed }, autopilot);
    this.view = new RaceView(this.race, this.world!, this.r); this.view.update(0, 1);
    await this.r.gl.compileAsync(this.world!.scene, this.view.cam).catch(() => {}); this.view.render(); await frame();
    this.hud.build(this.track!); this.input.layout(); this.input.clear(); this.input.active = true; this.input.calibrate(); this.menus.show('none'); document.body.classList.add('racing');
    this.audio.music(String(def.music)); this.audio.startEngine(TONE[settings.car]); this.resultsUp = false; this.resultsT = 0; this.hadItem = false; this.acc = 0; this.mode = 'race'; this.last = 0; void this.keepAwake();
  }
  private async keepAwake() { try { this.wake = await (navigator as unknown as { wakeLock?: { request(t: string): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen') ?? null; } catch { this.wake = null; } }
  pause() { if (this.mode !== 'race' || this.resultsUp) return; this.mode = 'paused'; this.input.clear(); this.audio.stopEngine(); this.menus.show('pause'); }
  resume() { if (this.mode !== 'paused') return; this.applyQuality(); this.hud.build(this.track!); this.input.layout(); this.input.clear(); this.menus.show('none'); this.audio.startEngine(TONE[settings.car]); this.mode = 'race'; this.last = 0; }
  quit() { this.mode = 'menu'; this.input.active = false; this.audio.stopEngine(); this.audio.music('menu'); document.body.classList.remove('racing'); void this.wake?.release().catch(() => {}); this.view?.dispose(); this.view = null; this.race = null; this.menus.show('main'); }
  private resetCar() { const p = this.race?.player; if (!p || this.race!.phase !== 'racing' || p.finished) return; p.respawn(); this.audio.play('reset'); }

  /** Ein Simulationsschritt inklusive Ereignisverarbeitung. */
  tick() {
    const R = this.race!, p = R.player; if (!p.finished && !(R as unknown as { playerAi: unknown }).playerAi) this.input.read(DT, p.input);
    R.step(); for (const e of R.events) { this.view!.event(e); this.onEvent(e); } R.events.length = 0;
  }
  private onEvent(e: RaceEvent) {
    const R = this.race!, p = R.player, A = this.audio, H = this.hud;
    const at = (x: number, z: number, r = 90): [number, number] => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return [clamp(1 - d / r, 0, 1) ** 1.5, d > 1 ? clamp(-Math.sin(wrapAngle(Math.atan2(dx, dz) - p.yaw)), -1, 1) * 0.8 : 0]; };
    switch (e.type) {
      case 'count': H.count(String(e.n)); A.play('count'); break;
      case 'go': H.count('Los!'); A.play('go'); break;
      case 'boost': A.play('boost', ...at(e.car.x, e.car.z, 50)); break; case 'pad': A.play('pad', ...at(e.car.x, e.car.z, 45)); break;
      case 'pickup': if (e.car === p) A.play('pickup'); break;
      case 'use': A.play(e.item, ...at(e.car.x, e.car.z)); break;
      case 'explosion': A.play('explosion', ...at(e.x, e.z, 130)); break;
      case 'hit': A.play('hit', ...at(e.car.x, e.car.z, 70)); if (e.car === p) H.message('Getroffen!', 'bad'); else if (e.by === p) H.message(`${e.car.name} getroffen!`, 'good'); break;
      case 'block': A.play('block', ...at(e.car.x, e.car.z, 70)); if (e.car === p) H.message('Abgewehrt!', 'good'); break;
      case 'car': { const [g, n] = at(e.car.x, e.car.z, 45); if (e.what === 'wall' || e.what === 'obstacle') A.play(e.v > 7 ? 'crash' : 'bump', g * clamp(e.v / 14, 0.25, 1), n); if (e.what === 'land' && e.v > 3) A.play('land', g * clamp(e.v / 12, 0.2, 1), n); break; }
      case 'bump': A.play('bump', at(e.car.x, e.car.z, 45)[0] * clamp(e.v / 12, 0.3, 1)); break;
      case 'reset': if (e.car === p) { A.play('reset'); H.message({ cut: 'Zu weit abgekürzt!', water: 'Platsch!' }[e.why] ?? 'Zurück auf die Strecke'); } break;
      case 'lap': if (e.car !== p) break; {
        const rec = record(R.track.def.id, 'lap', e.time, p.spec.id), ex = R as Race & { records?: string[] }; if (rec) ex.records = [`Neue beste Runde: ${fmt(e.time)}`];
        if (e.lap < R.opts.laps) { A.play('lap'); H.message(e.lap === R.opts.laps - 1 ? 'Letzte Runde!' : `Runde ${e.lap + 1}`, rec ? 'good' : ''); } break; }
      case 'finish': if (e.car === p) { if (record(R.track.def.id, 'race', p.finishTime, p.spec.id)) ((R as Race & { records?: string[] }).records ??= []).push(`Neues bestes Rennen: ${fmt(p.finishTime)}`); A.play('finish'); H.message(p.rank === 1 ? 'Sieg!' : `Ziel! Platz ${p.rank}`, 'good'); this.resultsT = 2.6; this.input.clear(); } break;
    }
  }

  loop = (now: number) => {
    requestAnimationFrame(this.loop); const raw = this.last ? (now - this.last) / 1000 : 1 / 60; this.last = now; const dt = Math.min(raw, 0.1);
    if (this.mode === 'menu') { if (this.showing) this.show.render(dt); return; }
    if (this.mode === 'loading' || !this.race || !this.view) return;
    if (this.mode === 'race') { this.r.measure(raw); this.advance(dt); this.view.render(); }
  };
  /** Feste Simulationsschritte, Darstellung interpoliert. */
  advance(dt: number) {
    const R = this.race!, p = R.player; this.acc += dt; let n = 0; while (this.acc >= DT && n++ < 6) { this.tick(); this.acc -= DT; } if (n > 6) this.acc = 0;
    this.view!.update(dt, this.acc / DT); this.hud.update(R, dt, settings.showFps ? `${Math.round(this.r.fps)} fps · ${Math.round(this.r.scale * 100)} %` : '');
    const ready = !!p.item && p.rouletteT <= 0; if (ready && !this.hadItem) this.audio.play('ready'); this.hadItem = ready;
    if (R.incoming(p) && (this.warnT -= dt) <= 0) { this.audio.play('warn'); this.warnT = 0.22; }
    let near: { d: number; pan: number; v: number; rel: number } | null = null; for (const c of R.cars) { if (c === p) continue; const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz); if (d < 48 && (!near || d < near.d)) near = { d, pan: -Math.sin(Math.atan2(dx, dz) - p.yaw), v: c.speed, rel: -((c.vx - p.vx) * dx + (c.vz - p.vz) * dz) / Math.max(1, d) }; }
    this.audio.engine({ v: Math.abs(p.vf), top: carById(p.spec.id).top, gas: R.phase === 'countdown' ? this.revs() : p.input.throttle > 0, boost: p.boosting, air: !p.grounded, slip: p.slip, off: p.onOffroad, ice: p.iceNow, near });
    if (this.resultsT > 0 && (this.resultsT -= dt) <= 0) { this.resultsUp = true; document.body.classList.remove('racing'); this.menus.show('results', R); }
    if (this.resultsUp) this.menus.refreshResults(R);
  }
  private revs() { this.input.read(DT, this.race!.player.input); return this.race!.player.input.throttle > 0; }
}
