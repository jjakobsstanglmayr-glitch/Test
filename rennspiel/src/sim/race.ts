import { makeRng, type Rng } from '../core/math';
import { Track, PAD_HALF_L, PAD_HALF_W } from '../track/track';
import { AiDriver, type Difficulty } from './ai';
import { Items } from './items';
import { CARS, DRIVERS, PAINTS, carById, type CarId } from './specs';
import { Vehicle, collideCars, type CarEvent, type ItemId } from './vehicle';

export interface RaceOptions {
  car: CarId; paint: number; opponents: number; difficulty: Difficulty;
  weapons: boolean; catchUp: boolean; laps: number; seed: number;
}
export type RaceEvent =
  | { type: 'count'; n: number } | { type: 'go' }
  | { type: 'car'; car: Vehicle; what: CarEvent; v: number }
  | { type: 'bump'; car: Vehicle; other: Vehicle; v: number }
  | { type: 'boost'; car: Vehicle } | { type: 'pad'; car: Vehicle }
  | { type: 'pickup'; car: Vehicle; x: number; y: number; z: number }
  | { type: 'use'; car: Vehicle; item: ItemId }
  | { type: 'hit' | 'block'; car: Vehicle; by: Vehicle }
  | { type: 'explosion'; x: number; y: number; z: number; r: number }
  | { type: 'lap'; car: Vehicle; lap: number; time: number; best: boolean }
  | { type: 'finish'; car: Vehicle } | { type: 'reset'; car: Vehicle; why: string };

export const DT = 1 / 60;

export class Race {
  readonly cars: Vehicle[] = [];
  readonly player: Vehicle;
  readonly items: Items;
  readonly ais: AiDriver[] = [];
  readonly rng: Rng;
  phase: 'countdown' | 'racing' | 'done' = 'countdown';
  time = 0;            // Rennzeit ab GO
  countdown = 3.6;
  order: Vehicle[] = [];
  private lastCount = 4;
  private playerAi: AiDriver | null = null;
  events: RaceEvent[] = [];

  constructor(readonly track: Track, readonly opts: RaceOptions, autopilot = false) {
    this.rng = makeRng(opts.seed);
    const total = opts.opponents + 1;
    const others = CARS.filter((c) => c.id !== opts.car);
    for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
    // Spieler startet hinten: mehr Überholmanöver, stärkere Items
    for (let i = 0; i < total; i++) {
      const isPlayer = i === total - 1;
      const spec = isPlayer ? carById(opts.car) : others[i % others.length];
      const paint = isPlayer ? opts.paint : spec.colors[0];
      const v = new Vehicle(track, spec, i, isPlayer ? 'Du' : DRIVERS[i], isPlayer, paint);
      v.place(0, track.length - 9 - i * 6.5, i % 2 ? 3.4 : -3.4);
      v.progress = -(9 + i * 6.5);
      v.notify = (what, s) => this.emit(what === 'boost' ? { type: 'boost', car: v } : { type: 'car', car: v, what, v: s });
      this.cars.push(v);
    }
    // gleiche Farbe wie der Spieler vermeiden
    const mine = this.cars[total - 1].paint;
    for (const c of this.cars) if (!c.isPlayer && c.paint === mine) {
      const used = new Set(this.cars.map((q) => q.paint));
      (c as { paint: number }).paint = PAINTS.find((p) => !used.has(p.hex))!.hex;
    }
    this.player = this.cars[total - 1];
    this.items = new Items(this);
    for (const c of this.cars) if (!c.isPlayer) this.ais.push(new AiDriver(this, c, opts.difficulty, makeRng(opts.seed + 101 * (c.index + 1))));
    if (autopilot) this.enableAutopilot();
    this.rankCars();
  }

  enableAutopilot() { this.playerAi ??= new AiDriver(this, this.player, this.opts.difficulty, makeRng(this.opts.seed + 7)); }

  emit(e: RaceEvent) { this.events.push(e); }

  incoming(c: Vehicle) {
    return this.items.rockets.some((r) => r.target === c && Math.hypot(r.x - c.x, r.z - c.z) < 75);
  }

  step() {
    const dt = DT;
    if (this.phase === 'countdown') {
      this.countdown -= dt;
      const n = Math.ceil(this.countdown);
      if (n !== this.lastCount && n > 0 && n <= 3) { this.lastCount = n; this.emit({ type: 'count', n }); }
      if (this.countdown <= 0) { this.phase = 'racing'; this.emit({ type: 'go' }); }
      for (const c of this.cars) { c.px = c.x; c.py = c.y; c.pz = c.z; c.pyaw = c.yaw; }
      return;
    }
    this.time += dt;
    for (const a of this.ais) a.think(dt);
    this.playerAi?.think(dt);
    for (const c of this.cars) {
      if (c.rouletteT > 0) c.rouletteT = Math.max(0, c.rouletteT - dt);
      if (c.input.boost) { c.tryBoost(); c.input.boost = false; }
      if (c.input.item) { this.items.use(c); c.input.item = false; }
      c.step(dt);
      this.pads(c);
      this.obstacles(c);
      this.solids(c);
      if (c.offT > 0.7 || c.stuckT > 3.2 || (!c.isPlayer && c.awayT > 7)) { const why = c.resetWhy; c.respawn(); c.resetWhy = ''; this.emit({ type: 'reset', car: c, why }); }
    }
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) {
      const v = collideCars(this.cars[i], this.cars[j]);
      if (v > 1.5) this.emit({ type: 'bump', car: this.cars[i], other: this.cars[j], v });
    }
    if (this.opts.weapons) this.items.step(dt);
    this.laps();
    this.rankCars();
  }

  private pads(c: Vehicle) {
    if (!c.grounded || c.padT > 0.9) return;
    for (const p of this.track.pads) {
      const dx = c.x - p.x, dz = c.z - p.z;
      if (Math.abs(dx) + Math.abs(dz) > 9) continue;
      const f = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw), r = -dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw);
      if (Math.abs(f) < PAD_HALF_L && Math.abs(r) < PAD_HALF_W + 0.8) { c.padT = 1.15; this.emit({ type: 'pad', car: c }); }
    }
  }

  private solids(c: Vehicle) {
    for (const o of [1.25, -1.25]) {
      const h = this.track.hitSolid(c.x + Math.sin(c.yaw) * o, c.y, c.z + Math.cos(c.yaw) * o, 0.95); if (!h) continue;
      c.x += h.nx * h.pen; c.z += h.nz * h.pen;
      const vn = c.vx * h.nx + c.vz * h.nz; if (vn >= 0) continue;
      c.vx -= h.nx * vn * 1.35; c.vz -= h.nz * vn * 1.35; const k = 1 - Math.min(0.4, -vn * 0.014); c.vx *= k; c.vz *= k;
      if (vn < -2) this.emit({ type: 'car', car: c, what: 'obstacle', v: -vn });
    }
  }

  private obstacles(c: Vehicle) {
    if (c.ghostT > 0) return;
    for (const o of this.track.obstacles) {
      const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz), min = o.r + 1;
      if (d >= min || c.y > o.y + 1.8) continue;
      const nx = dx / (d || 1), nz = dz / (d || 1), vn = c.vx * nx + c.vz * nz;
      c.x += nx * (min - d); c.z += nz * (min - d);
      if (vn < 0) {
        c.vx -= nx * vn * 1.5; c.vz -= nz * vn * 1.5; c.vx *= 0.85; c.vz *= 0.85;
        if (vn < -2) this.emit({ type: 'car', car: c, what: 'obstacle', v: -vn });
      }
    }
  }

  private laps() {
    const L = this.track.length;
    for (const c of this.cars) {
      if (c.finished || c.progress < (c.lapsDone + 1) * L) continue;
      const t = this.time - (c.progress - (c.lapsDone + 1) * L) / Math.max(5, c.speed);
      const lap = t - c.lapStart;
      c.lapStart = t; c.lapsDone++;
      const best = c.lapTimes.every((q) => lap < q);
      c.lapTimes.push(lap);
      this.emit({ type: 'lap', car: c, lap: c.lapsDone, time: lap, best });
      if (c.lapsDone >= this.opts.laps) {
        c.finished = true; c.finishTime = t;
        c.item = null; c.rouletteT = 0;
        this.emit({ type: 'finish', car: c });
        if (c.isPlayer) this.enableAutopilot();
        if (this.cars.every((q) => q.finished)) this.phase = 'done';
      }
    }
  }

  private rankCars() {
    this.order = [...this.cars].sort((a, b) =>
      a.finished && b.finished ? a.finishTime - b.finishTime : a.finished ? -1 : b.finished ? 1 : b.progress - a.progress);
    this.order.forEach((c, i) => (c.rank = i + 1));
  }
}
