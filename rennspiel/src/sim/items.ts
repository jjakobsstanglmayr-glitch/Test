import { clamp, damp, ringDelta, wrapAngle, type Rng } from '../core/math';
import type { Loc } from '../track/track';
import type { ItemId, Vehicle } from './vehicle';
import { GRAVITY } from './vehicle';
import type { Race } from './race';

export const ITEM_NAMES: Record<ItemId, string> = {
  rocket: 'Zielrakete', oil: 'Ölspur', bomb: 'Bombe', shield: 'Schutzschild', turbo: 'Turbo', shock: 'Schockwelle',
};
export const ITEM_IDS = Object.keys(ITEM_NAMES) as ItemId[];

export interface Box { x: number; y: number; z: number; s: number; d: number; timer: number }
export interface Rocket { x: number; y: number; z: number; yaw: number; loc: Loc; owner: Vehicle; target: Vehicle | null; life: number }
export interface Bomb { x: number; y: number; z: number; vx: number; vy: number; vz: number; owner: Vehicle; life: number; landed: boolean; loc: Loc }
export interface Oil { x: number; y: number; z: number; s: number; d: number; path: number; life: number; age: number; owner: Vehicle }
export interface Shock { x: number; y: number; z: number; r: number; owner: Vehicle; hit: Set<Vehicle> }

const SHOCK_R = 24, BOMB_R = 9, ROCKET_V = 98;

/** Gewichte: [Führender, Letzter] – hinten gibt es die stärkeren Items. */
const WEIGHTS: Record<ItemId, [number, number]> = {
  oil: [5, 0.4], shield: [4, 0.8], bomb: [2, 2.2], turbo: [1.4, 4], rocket: [0.3, 4.2], shock: [0.4, 3],
};
export function rollItem(rank: number, count: number, rng: Rng): ItemId {
  const f = count > 1 ? (rank - 1) / (count - 1) : 0.5;
  const w = ITEM_IDS.map((id) => (id === 'rocket' && rank === 1 ? 0 : WEIGHTS[id][0] + (WEIGHTS[id][1] - WEIGHTS[id][0]) * f));
  let q = rng() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) if ((q -= w[i]) <= 0) return ITEM_IDS[i];
  return 'turbo';
}

export class Items {
  boxes: Box[] = [];
  rockets: Rocket[] = [];
  bombs: Bomb[] = [];
  oils: Oil[] = [];
  shocks: Shock[] = [];

  constructor(readonly race: Race) {
    if (race.opts.weapons) for (const row of race.track.rows) for (const b of row) this.boxes.push({ ...b, y: b.y + 1.1, timer: 0 });
  }

  use(v: Vehicle) {
    const id = v.item;
    if (!id || v.spinT > 0 || v.rouletteT > 0) return false;
    v.item = null;
    const R = this.race, sin = Math.sin(v.yaw), cos = Math.cos(v.yaw);
    R.emit({ type: 'use', car: v, item: id });
    switch (id) {
      case 'rocket': {
        const x = v.x + sin * 3, z = v.z + cos * 3;
        this.rockets.push({ x, y: v.y + 0.8, z, yaw: v.yaw, loc: { ...v.loc }, owner: v, target: this.targetAhead(v, 400), life: 6 });
        break;
      }
      case 'oil': {
        const x = v.x - sin * 4.2, z = v.z - cos * 4.2, loc = { ...v.loc };
        R.track.locate(x, z, loc);
        this.oils.push({ x, z, y: R.track.height(loc.path, loc.s, loc.d, x, z), s: loc.main, d: loc.d, path: loc.path, life: 45, age: 0, owner: v });
        if (this.oils.length > 12) this.oils.shift();
        break;
      }
      case 'bomb': {
        const sp = Math.max(v.speed, 15) + 19;
        this.bombs.push({ x: v.x + sin * 2, y: v.y + 1.3, z: v.z + cos * 2, vx: sin * sp, vy: 9, vz: cos * sp, owner: v, life: 2.2, landed: false, loc: { ...v.loc } });
        break;
      }
      case 'shield': v.shieldT = 9; break;
      case 'turbo': v.boostT = 2.6; v.slowT = 0; R.emit({ type: 'boost', car: v }); break;
      case 'shock': this.shocks.push({ x: v.x, y: v.y, z: v.z, r: 1, owner: v, hit: new Set([v]) }); break;
    }
    return true;
  }

  targetAhead(v: Vehicle, range: number): Vehicle | null {
    let best: Vehicle | null = null, bd = range;
    for (const o of this.race.cars) {
      if (o === v || o.finished) continue;
      const d = ringDelta(v.loc.main, o.loc.main, this.race.track.length);
      if (d > 2 && d < bd) { bd = d; best = o; }
    }
    return best;
  }

  private strike(target: Vehicle, owner: Vehicle, kind: 'spin' | 'shove', x: number, z: number) {
    const res = target.hit(kind, x, z);
    if (res !== 'immune') this.race.emit({ type: res === 'hit' ? 'hit' : 'block', car: target, by: owner });
  }
  private explode(x: number, y: number, z: number, owner: Vehicle, r: number) {
    this.race.emit({ type: 'explosion', x, y, z, r });
    for (const c of this.race.cars) if (Math.hypot(c.x - x, c.z - z) < r && Math.abs(c.y - y) < 6) this.strike(c, owner, 'spin', x, z);
  }

  step(dt: number) {
    const R = this.race, T = R.track;
    for (const b of this.boxes) {
      if (b.timer > 0) { b.timer -= dt; continue; }
      for (const c of R.cars) {
        if (Math.abs(c.x - b.x) > 2.4 || Math.abs(c.z - b.z) > 2.4 || Math.abs(c.y + 0.8 - b.y) > 2.2) continue;
        b.timer = 4;
        R.emit({ type: 'pickup', car: c, x: b.x, y: b.y, z: b.z });
        if (!c.item && !c.finished) { c.item = rollItem(c.rank, R.cars.length, R.rng); c.rouletteT = 0.9; }
        break;
      }
    }

    this.rockets = this.rockets.filter((r) => {
      r.life -= dt;
      const t = r.target;
      let aim: number;
      const dist = t ? Math.hypot(t.x - r.x, t.z - r.z) : Infinity;
      if (t && dist < 26) aim = Math.atan2(t.x - r.x, t.z - r.z);
      else {
        // der Strecke folgen; am Abzweig den Weg des Ziels nehmen
        const p = T.paths[r.loc.path], q = p.point(p.wrapS(r.loc.s + 13), 0);
        aim = Math.atan2(q.x - r.x, q.z - r.z);
      }
      r.yaw = wrapAngle(r.yaw + clamp(wrapAngle(aim - r.yaw), -6.5 * dt, 6.5 * dt));
      r.x += Math.sin(r.yaw) * ROCKET_V * dt; r.z += Math.cos(r.yaw) * ROCKET_V * dt;
      const ex = T.locate(r.x, r.z, r.loc);
      r.y = damp(r.y, T.height(r.loc.path, r.loc.s, r.loc.d, r.x, r.z) + 0.9, 18, dt);
      for (const c of R.cars) {
        if (c === r.owner || Math.hypot(c.x - r.x, c.z - r.z) > 2.4 || Math.abs(c.y - r.y) > 4) continue;
        R.emit({ type: 'explosion', x: r.x, y: r.y, z: r.z, r: 4 });
        this.strike(c, r.owner, 'spin', r.x, r.z);
        return false;
      }
      if (r.life <= 0 || ex > (T.isOpen(r.loc) ? 30 : 2) || T.hitSolid(r.x, r.y, r.z, 0.2)) { R.emit({ type: 'explosion', x: r.x, y: r.y, z: r.z, r: 3 }); return false; }
      return true;
    });

    this.bombs = this.bombs.filter((b) => {
      b.life -= dt;
      b.vy -= GRAVITY * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const ex = T.locate(b.x, b.z, b.loc);
      if (ex > -0.4 && !T.isOpen(b.loc)) {
        const p = T.paths[b.loc.path], t = p.tangent(b.loc.s), sd = Math.sign(b.loc.d), nx = -t.z * sd, nz = t.x * sd;
        const vn = b.vx * nx + b.vz * nz;
        if (vn > 0) { b.vx -= nx * vn * 1.5; b.vz -= nz * vn * 1.5; }
      }
      const g = T.height(b.loc.path, b.loc.s, b.loc.d, b.x, b.z) + 0.45;
      if (b.y < g) { b.y = g; b.vy = Math.abs(b.vy) * 0.35; b.vx *= 0.75; b.vz *= 0.75; b.landed = true; }
      const touch = R.cars.some((c) => c !== b.owner && Math.hypot(c.x - b.x, c.z - b.z) < 2.3 && Math.abs(c.y - b.y) < 2.5);
      if (touch || b.life <= 0) { this.explode(b.x, b.y, b.z, b.owner, BOMB_R); return false; }
      return true;
    });

    this.oils = this.oils.filter((o) => {
      o.life -= dt; o.age += dt;
      for (const c of R.cars) {
        if ((c === o.owner && o.age < 1.5) || !c.grounded || Math.hypot(c.x - o.x, c.z - o.z) > 2.5 || Math.abs(c.y - o.y) > 2) continue;
        if (c.safeT > 0) continue;
        this.strike(c, o.owner, 'spin', o.x, o.z);
        return false;
      }
      return o.life > 0;
    });

    this.shocks = this.shocks.filter((s) => {
      s.r += dt * 48;
      s.x = s.owner.x; s.y = s.owner.y; s.z = s.owner.z;
      for (const c of R.cars) {
        if (s.hit.has(c) || Math.hypot(c.x - s.x, c.z - s.z) > s.r) continue;
        s.hit.add(c);
        this.strike(c, s.owner, 'shove', s.x, s.z);
      }
      return s.r < SHOCK_R;
    });
  }
}
