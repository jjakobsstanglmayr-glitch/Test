import { clamp, fbm, lerp, noise2, ringDelta, smoothstep } from '../core/math';
import { Path, type Projection } from './path';
import type { ThemeId, TrackDef } from './defs';

export interface Loc extends Projection { path: number; main: number }
export interface Ramp { path: number; s0: number; len: number; h: number }
export interface Pad { path: number; s: number; d: number; x: number; y: number; z: number; yaw: number }
export interface Obstacle { s: number; d: number; r: number; x: number; y: number; z: number }
export interface Spot { s: number; d: number; x: number; y: number; z: number }
/** Kreis (hx = Radius) oder gedrehtes Rechteck mit Halbmaßen hx/hz. */
export interface Solid { x: number; z: number; hx: number; hz: number; box: boolean; sin: number; cos: number; top: number }
export interface Shortcut { path: Path; index: number; sA: number; span: number; dirt: boolean }

export const PAD_HALF_W = 1.9, PAD_HALF_L = 3.2;

const tmp: Projection = { i: 0, s: 0, d: 0 };

/** Gesamte Streckenlogik ohne Rendering – läuft auch in Node. */
export class Track {
  readonly main: Path;
  readonly paths: Path[];
  readonly shortcuts: Shortcut[] = [];
  readonly ramps: Ramp[] = [];
  readonly pads: Pad[] = [];
  readonly rows: Spot[][] = [];
  readonly obstacles: Obstacle[] = [];
  readonly ice: [number, number][] = [];
  /** Pro Pfad: sichtbare/feste Wand links bzw. rechts je Stützpunkt. */
  readonly wallL: Uint8Array[] = [];
  readonly wallR: Uint8Array[] = [];
  /** Offene Abschnitte ohne Leitplanke. */
  readonly openFlag: Uint8Array;
  readonly length: number;
  readonly terrain: Terrain;
  readonly lineStep: number;
  readonly lineD: Float32Array;
  readonly lineK: Float32Array;

  constructor(readonly def: TrackDef) {
    const bank = def.id === 'coast' ? 0.5 : 1;
    this.main = new Path(def.corners, true, def.hw, def.wall, bank);
    this.length = this.main.length;
    this.paths = [this.main];
    for (const sc of def.shortcuts) {
      const c = sc.corners.map((p) => [...p] as [number, number, number, number]);
      const a = this.near(c[0][0], c[0][1]), b = this.near(c[c.length - 1][0], c[c.length - 1][1]);
      for (const [p, s] of [[c[0], a], [c[c.length - 1], b]] as const) {
        const q = this.main.point(s, 0);
        p[0] = q.x; p[1] = q.z; p[3] = q.y;
      }
      const path = new Path(c, false, sc.hw, sc.wall, 0);
      // An den Einmündungen exakt auf Hauptstreckenniveau, dann weich auf eigene Höhe
      for (let i = 0; i < path.n; i++) {
        const j = this.main.project(path.px[i], path.pz[i], -1, 0, { i: 0, s: 0, d: 0 });
        const w = smoothstep(def.wall + 1, def.wall + 16, Math.abs(j.d));
        path.py[i] = lerp(this.main.baseHeight(j.s, j.d), path.py[i], w);
      }
      const index = this.paths.push(path) - 1;
      this.shortcuts.push({ path, index, sA: a, span: ringDelta(a, b, this.length), dirt: sc.dirt });
      if (sc.ramp) this.ramps.push({ path: index, s0: sc.ramp.at * path.length, len: sc.ramp.len, h: sc.ramp.h });
    }
    for (const r of def.ramps) this.ramps.push({ path: 0, s0: this.near(...r.at), len: r.len, h: r.h });
    for (const p of def.pads) {
      const s = this.near(...p.at), q = this.main.point(s, p.d), t = this.main.tangent(s);
      this.pads.push({ path: 0, s, d: p.d, ...q, yaw: Math.atan2(t.x, t.z) });
    }
    for (const sc of this.shortcuts) {
      const s = sc.path.length * 0.3, q = sc.path.point(s, 0), t = sc.path.tangent(s);
      this.pads.push({ path: sc.index, s, d: 0, ...q, yaw: Math.atan2(t.x, t.z) });
    }
    for (const r of def.itemRows) {
      const s = this.near(...r), n = 5, row: Spot[] = [];
      for (let k = 0; k < n; k++) {
        const d = lerp(-def.hw + 2, def.hw - 2, k / (n - 1));
        row.push({ s, d, ...this.main.point(s, d) });
      }
      this.rows.push(row);
    }
    for (const o of def.obstacles) {
      const s = this.near(...o.at);
      this.obstacles.push({ s, d: o.d, r: o.r, ...this.main.point(s, o.d) });
    }
    for (const [a, b] of def.ice) this.ice.push([this.near(...a), this.near(...b)]);

    this.openFlag = new Uint8Array(this.main.n).fill(1);
    for (const [a, b] of def.walled) {
      const sa = this.near(...a), len = ringDelta(sa, this.near(...b), this.length);
      for (let s = 0; s < len; s++) this.openFlag[this.main.idx(Math.round((sa + s) / this.main.ds))] = 0;
    }
    this.computeWalls();
    this.terrain = new Terrain(this);
    const line = racingLine(this.main, def.hw - 1.9);
    this.lineStep = line.step; this.lineD = line.d; this.lineK = line.k;
  }

  near(x: number, z: number) { return this.main.project(x, z, -1, 0, tmp).s; }

  private computeWalls() {
    this.paths.forEach((p, pi) => {
      const L = new Uint8Array(p.n), R = new Uint8Array(p.n);
      const others = this.paths.filter((_, k) => k !== pi);
      const pr: Projection = { i: 0, s: 0, d: 0 };
      for (let i = 0; i < p.n; i++) {
        for (const side of [-1, 1]) {
          const x = p.px[i] - p.tz[i] * p.wall * side, z = p.pz[i] + p.tx[i] * p.wall * side;
          let inside = false;
          for (const o of others) {
            o.project(x, z, -1, 0, pr);
            const real = Math.hypot(x - o.px[pr.i], z - o.pz[pr.i]);
            if (real < o.wall + 0.2) inside = true;
          }
          (side < 0 ? L : R)[i] = inside || pi > 0 || this.openFlag[i] ? 0 : 1;
        }
      }
      this.wallL.push(L); this.wallR.push(R);
    });
  }

  makeLoc(x: number, z: number): Loc {
    const l: Loc = { i: 0, s: 0, d: 0, path: 0, main: 0 };
    this.main.project(x, z, -1, 0, l);
    l.main = l.s;
    return l;
  }

  /**
   * Aktualisiert die Streckenposition und liefert den Abstand zur Wandlinie
   * (negativ = innerhalb der befahrbaren Fläche).
   */
  locate(x: number, z: number, loc: Loc): number {
    let p = this.paths[loc.path];
    p.project(x, z, loc.i, 6, loc);
    let excess = Math.abs(loc.d) - p.wall;
    if (loc.path === 0) {
      for (const sc of this.shortcuts) {
        const da = ringDelta(sc.sA, loc.s, this.length), db = da - sc.span;
        const nearA = da > -20 && da < 90, nearB = db > -90 && db < 20;
        if (!nearA && !nearB) continue;
        sc.path.project(x, z, nearA ? 45 : sc.path.n - 46, 45, tmp);
        const ds = Math.abs(tmp.d);
        const real = Math.hypot(x - sc.path.px[tmp.i], z - sc.path.pz[tmp.i]);
        if (real > sc.path.wall + 1) continue;
        excess = Math.min(excess, ds - sc.path.wall);
        if (Math.abs(loc.d) > p.hw * 0.85 && ds / sc.path.hw < Math.abs(loc.d) / p.hw) {
          loc.path = sc.index; loc.i = tmp.i; loc.s = tmp.s; loc.d = tmp.d;
          p = sc.path;
          break;
        }
      }
    }
    if (loc.path > 0) {
      const sc = this.shortcuts[loc.path - 1];
      const end = loc.s > p.length / 2;
      const hint = Math.round((sc.sA + (end ? sc.span : 0)) / this.main.ds);
      this.main.project(x, z, hint, 100, tmp);
      const dm = Math.abs(tmp.d);
      if (Math.hypot(x - this.main.px[tmp.i], z - this.main.pz[tmp.i]) < this.main.wall + 1) {
        excess = Math.min(excess, dm - this.main.wall);
        if (dm < this.main.hw * 0.72) {
          loc.path = 0; loc.i = tmp.i; loc.s = tmp.s; loc.d = tmp.d;
        }
      }
    }
    loc.main = this.mainS(loc.path, loc.s);
    return excess;
  }

  mainS(path: number, s: number) {
    if (path === 0) return s;
    const sc = this.shortcuts[path - 1];
    return this.main.wrapS(sc.sA + (s / sc.path.length) * sc.span);
  }

  isOpen(loc: Loc) { return loc.path > 0 || this.openFlag[this.main.idx(loc.i)] === 1; }

  /** Nächste Fahrbahn über alle Pfade; ex = Abstand zu deren Rand. */
  nearest(x: number, z: number): { loc: Loc; ex: number } {
    let ex = Infinity; const best: Loc = { i: 0, s: 0, d: 0, path: 0, main: 0 };
    this.paths.forEach((p, k) => {
      p.project(x, z, -1, 0, tmp);
      const e = Math.hypot(x - p.px[tmp.i], z - p.pz[tmp.i]) - p.wall;
      if (e < ex) { ex = e; best.i = tmp.i; best.s = tmp.s; best.d = tmp.d; best.path = k; }
    });
    best.main = this.mainS(best.path, best.s);
    return { loc: best, ex };
  }

  // Feste Kulissen (Häuser, Felsen, Bäume), vom Szenenaufbau eingetragen
  private solids = new Map<number, Solid[]>();
  clearSolids() { this.solids.clear(); }
  addSolid(o: Solid) {
    const R = Math.hypot(o.hx, o.hz), C = 24;
    for (let i = Math.floor((o.x - R - 2) / C); i <= Math.floor((o.x + R + 2) / C); i++) for (let j = Math.floor((o.z - R - 2) / C); j <= Math.floor((o.z + R + 2) / C); j++) {
      const k = i * 4096 + j; let l = this.solids.get(k); if (!l) this.solids.set(k, (l = [])); l.push(o);
    }
  }
  /** Eindringtiefe und Richtung für einen Kreis mit Radius r. */
  hitSolid(x: number, y: number, z: number, r: number): { nx: number; nz: number; pen: number } | null {
    for (const o of this.solids.get(Math.floor(x / 24) * 4096 + Math.floor(z / 24)) ?? []) {
      if (y > o.top) continue;
      const dx = x - o.x, dz = z - o.z;
      if (!o.box) { const d = Math.hypot(dx, dz), m = o.hx + r; if (d < m) return { nx: dx / (d || 1), nz: dz / (d || 1), pen: m - d }; continue; }
      const u = dx * o.cos - dz * o.sin, v = dx * o.sin + dz * o.cos, pu = o.hx + r - Math.abs(u), pv = o.hz + r - Math.abs(v);
      if (pu <= 0 || pv <= 0) continue;
      const su = Math.sign(u) || 1, sv = Math.sign(v) || 1;
      return pu < pv ? { nx: su * o.cos, nz: -su * o.sin, pen: pu } : { nx: sv * o.sin, nz: sv * o.cos, pen: pv };
    }
    return null;
  }

  rampHeight(path: number, s: number) {
    for (const r of this.ramps) {
      if (r.path !== path) continue;
      const q = path === 0 ? ringDelta(r.s0, s, this.length) : s - r.s0;
      if (q > 0 && q <= r.len) return r.h * Math.pow(q / r.len, 1.35);
    }
    return 0;
  }

  /** Bodenhöhe; nutzt auf einem Abzweig nahe der Hauptstrecke dieselbe Fläche. */
  height(path: number, s: number, d: number, x: number, z: number) {
    const p = this.paths[path], a = Math.abs(d);
    const y = p.baseHeight(s, clamp(d, -p.wall - 2, p.wall + 2)) + (a < p.wall ? this.rampHeight(path, s) : 0);
    if (a <= p.wall + 0.5 || (path === 0 && !this.openFlag[p.idx(Math.round(s / p.ds))])) return y;
    return lerp(y, this.terrain.height(x, z), smoothstep(p.wall, p.wall + 5, a));
  }

  grip(loc: Loc) {
    if (loc.path === 0) {
      for (const [a, b] of this.ice) {
        const len = ringDelta(a, b, this.length), q = ringDelta(a, loc.s, this.length);
        if (q > 0 && q < len) return 0.5 * this.def.grip;
      }
    }
    return this.def.grip;
  }
  offroad(loc: Loc) {
    const p = this.paths[loc.path];
    if (loc.path > 0 && this.shortcuts[loc.path - 1].dirt) return Math.abs(loc.d) > p.hw + 0.5 ? 1 : 0.35;
    return Math.abs(loc.d) > p.hw + 0.9 ? 1 : 0;
  }
  lineAt(arr: Float32Array, s: number) {
    const f = this.main.wrapS(s) / this.lineStep, i = Math.floor(f), n = arr.length;
    return lerp(arr[i % n], arr[(i + 1) % n], f - i);
  }
}

/** Ideallinie: Krümmung minimieren innerhalb ±max, von grob nach fein. */
function racingLine(p: Path, max: number) {
  const n = Math.round(p.length / 4), step = p.length / n;
  const d = new Float32Array(n), x = new Float32Array(n), z = new Float32Array(n);
  const base = Array.from({ length: n }, (_, i) => ({ ...p.point(i * step, 0), t: p.tangent(i * step) }));
  const place = (i: number) => { const b = base[i]; x[i] = b.x - b.t.z * d[i]; z[i] = b.z + b.t.x * d[i]; };
  for (let i = 0; i < n; i++) place(i);
  for (const [k, iters] of [[8, 300], [5, 300], [3, 300], [2, 200], [1, 60]]) {
    for (let it = 0; it < iters; it++) {
      for (let i = 0; i < n; i++) {
        const a = (i - k + n) % n, b = (i + k) % n, a2 = (i - 2 * k + n) % n, b2 = (i + 2 * k) % n, c = base[i];
        // Biegeenergie (4. Differenz) statt kürzester Weg → außen-innen-außen
        const mx = (4 * (x[a] + x[b]) - x[a2] - x[b2]) / 6 - x[i], mz = (4 * (z[a] + z[b]) - z[a2] - z[b2]) / 6 - z[i];
        d[i] = clamp(d[i] + (mx * -c.t.z + mz * c.t.x) * 0.6, -max, max);
        place(i);
      }
    }
  }
  const k = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i - 2 + n) % n, b = (i + 2) % n;
    const ax = x[i] - x[a], az = z[i] - z[a], bx = x[b] - x[i], bz = z[b] - z[i];
    const cr = az * bx - ax * bz, la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
    k[i] = -Math.asin(clamp(cr / (la * lb), -1, 1)) / ((la + lb) / 2);
  }
  const ks = k.map((_, i) => (k[(i - 1 + n) % n] + 2 * k[i] + k[(i + 1) % n]) / 4);
  return { step, d, k: ks };
}

/** Höhenfeld rund um die Strecke. */
export class Terrain {
  static readonly CELL = 7;
  readonly nx: number; readonly nz: number;
  readonly x0: number; readonly z0: number;
  readonly h: Float32Array;
  readonly dist: Float32Array;

  constructor(t: Track) {
    const M = 330, C = Terrain.CELL, p = t.main;
    let ax = Infinity, az = Infinity, bx = -Infinity, bz = -Infinity;
    for (let i = 0; i < p.n; i++) {
      ax = Math.min(ax, p.px[i]); bx = Math.max(bx, p.px[i]);
      az = Math.min(az, p.pz[i]); bz = Math.max(bz, p.pz[i]);
    }
    this.x0 = ax - M; this.z0 = az - M;
    this.nx = Math.ceil((bx - ax + 2 * M) / C) + 1;
    this.nz = Math.ceil((bz - az + 2 * M) / C) + 1;
    this.h = new Float32Array(this.nx * this.nz);
    this.dist = new Float32Array(this.nx * this.nz);
    const S: { x: number; z: number; p: Path; i: number }[] = [];
    for (const q of t.paths) for (let i = 0; i < q.n; i += 3) S.push({ x: q.px[i], z: q.pz[i], p: q, i });
    const coarse = S.filter((_, i) => i % 8 === 0);
    for (let j = 0; j < this.nz; j++) {
      for (let i = 0; i < this.nx; i++) {
        const x = this.x0 + i * C, z = this.z0 + j * C;
        let best = Infinity, b = S[0], low = Infinity;
        for (const q of S) {
          const dx = x - q.x, dz = z - q.z, dd = Math.sqrt(dx * dx + dz * dz) - q.p.wall;
          if (dd < best) { best = dd; b = q; }
          if (dd < 9) low = Math.min(low, q.p.py[q.i] - q.p.bank[q.i] * clamp((x - q.x) * -q.p.tz[q.i] + (z - q.z) * q.p.tx[q.i], -q.p.wall, q.p.wall));
        }
        let ws = 0, hs = 0;
        for (const q of coarse) {
          const w = 1 / (((x - q.x) ** 2 + (z - q.z) ** 2) ** 1.6 + 200);
          ws += w; hs += w * q.p.py[q.i];
        }
        const road = low < Infinity ? low : b.p.py[b.i];
        // dist = Abstand zur Wandlinie
        const base = lerp(road, hs / ws, smoothstep(10, 55, best));
        const k = j * this.nx + i;
        this.dist[k] = best;
        this.h[k] = base - 0.75 + shape(t.def.id, best, x, z, base, inLoop(p, x, z)) * smoothstep(8, 16, best);
      }
    }
  }
  private sample(a: Float32Array, x: number, z: number) {
    const fx = clamp((x - this.x0) / Terrain.CELL, 0, this.nx - 1.001), fz = clamp((z - this.z0) / Terrain.CELL, 0, this.nz - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * this.nx + i;
    return lerp(lerp(a[k], a[k + 1], u), lerp(a[k + this.nx], a[k + this.nx + 1], u), v);
  }
  height(x: number, z: number) { return this.sample(this.h, x, z); }
  distance(x: number, z: number) { return this.sample(this.dist, x, z); }
}

export const SEA_LEVEL = -3.2;

/** Liegt der Punkt im Inneren der Rundstrecke? */
function inLoop(p: Path, x: number, z: number) {
  let c = false;
  for (let i = 0, j = p.n - 6; i < p.n; j = i, i += 6) if (p.pz[i] > z !== p.pz[j] > z && x < ((p.px[j] - p.px[i]) * (z - p.pz[i])) / (p.pz[j] - p.pz[i]) + p.px[i]) c = !c;
  return c;
}

function shape(id: ThemeId, dist: number, x: number, z: number, base: number, inside: boolean): number {
  switch (id) {
    case 'canyon': {
      const n = fbm(x / 95 + 7, z / 95 + 3, 4);
      // Innenfeld: fahrbare Dünen, nur in der Mitte ein Tafelberg
      if (inside) return (fbm(x / 34, z / 34, 3) - 0.35) * 4.5 * smoothstep(8, 30, dist) + smoothstep(52, 68, dist + n * 14) * (17 + n * 14);
      const edge = 26 + 60 * fbm(x / 130 + 40, z / 130, 2);
      const cliff = smoothstep(edge, edge + 26, dist);
      const raw = cliff * (16 + n * 58) + smoothstep(edge + 40, edge + 85, dist) * n * 42;
      const st = 9; // Terrassenstufen
      const f = raw / st, fl = Math.floor(f);
      return (fl + smoothstep(0.25, 0.75, f - fl)) * st + (noise2(x / 14, z / 14) - 0.4) * 2.2 * smoothstep(10, 30, dist);
    }
    case 'coast': {
      const beach = smoothstep(-172, -225, z);
      const hill = smoothstep(150, 330, dist) * (30 + 65 * fbm(x / 150, z / 150 + 9, 4)) * smoothstep(-170, -20, z);
      return lerp(hill + (noise2(x / 30, z / 30) - 0.5) * 0.8, -base - 9, beach);
    }
    case 'snow': {
      const n = fbm(x / 120 + 11, z / 120 + 5, 5), r = 1 - Math.abs(2 * fbm(x / 170 + 3, z / 170 + 8, 4) - 1);
      if (inside) return (n - 0.42) * 12 * smoothstep(8, 45, dist) + smoothstep(52, 72, dist) * (14 + n * 22);
      return smoothstep(12, 60, dist) * (n - 0.42) * 22 + smoothstep(70, 300, dist) * r * r * 135 + smoothstep(10, 26, dist) * 1.5;
    }
    case 'neon':
      return -base * 0.2 * smoothstep(80, 250, dist);
  }
}
