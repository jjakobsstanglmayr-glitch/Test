import { computeWeights, targetVolume, type BodyInput, type Weights } from '../../shared/body.ts';
import type { HumanData } from './HumanData.ts';

export const NV = 19158, N_BODY = 13380;
/** MakeHuman rechnet in Dezimetern */
export const UNIT = 0.1;

/**
 * Body-Morphing auf der CPU, ohne Abhängigkeit von three.js.
 * `rest` enthält die Grundhaltung aller Basemesh-Vertices (inkl. Hilfsgeometrie) für die aktuellen Gewichte.
 */
export class BodyModel {
  readonly base: Float32Array;
  readonly rest: Float32Array;
  readonly bodyTri: Uint16Array;
  /** Skalierung auf Meter inkl. exakter Körpergröße */
  scale = UNIT;
  fatness = 0;
  private cur: Weights = new Map();
  private goal: Weights = new Map();
  private goalScale = UNIT;
  private scratch = new Float32Array(NV * 3);
  private solveKey = '';
  private animating = false;

  constructor(readonly data: HumanData) {
    this.base = data.f32('base');
    this.rest = new Float32Array(this.base);
    this.bodyTri = data.u16('body.rawTri');
  }

  private accumulate(out: Float32Array, w: Weights) {
    out.set(this.base);
    for (const [n, v] of w) this.addTarget(out, n, v);
  }
  addTarget(out: Float32Array, name: string, v: number) {
    const { ids, d, scale } = this.data.target(name), k = v * scale;
    for (let i = 0, j = 0; i < ids.length; i++, j += 3) {
      const o = ids[i] * 3; out[o] += d[j] * k; out[o + 1] += d[j + 1] * k; out[o + 2] += d[j + 2] * k;
    }
  }
  static height(p: Float32Array) {
    let lo = Infinity, hi = -Infinity;
    for (let i = 1; i < N_BODY * 3; i += 3) { const y = p[i]; if (y < lo) lo = y; if (y > hi) hi = y; }
    return hi - lo;
  }
  /** Volumen in Mesh-Einheiten³ (= Liter bei Maßstab 1 dm) */
  volume(p: Float32Array) {
    const t = this.bodyTri; let v = 0;
    for (let i = 0; i < t.length; i += 3) {
      const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
      v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
    }
    return Math.abs(v) / 6;
  }
  litres(b: BodyInput, fatness: number, withShape = false) {
    this.accumulate(this.scratch, computeWeights(b, fatness, withShape));
    const s = b.heightCm / 10 / BodyModel.height(this.scratch);
    return this.volume(this.scratch) * s ** 3;
  }

  /** Findet den Fettgrad, bei dem das Mesh-Volumen dem Körpergewicht entspricht. */
  solveFatness(b: BodyInput): number {
    const goal = targetVolume(b);
    let lo = -1.2, hi = 1;
    if (this.litres(b, lo) >= goal) return lo; // dünner als anatomisch darstellbar
    while (this.litres(b, hi) < goal && hi < 400) { lo = hi; hi *= 2; }
    for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (this.litres(b, m) < goal) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }

  setTarget(b: BodyInput, immediate = false) {
    const key = [b.ageYears.toFixed(1), b.heightCm.toFixed(1), b.leanKg.toFixed(2), b.fatKg.toFixed(2), b.heritage.european, b.heritage.asian, b.heritage.african].join();
    if (key !== this.solveKey) { this.fatness = this.solveFatness(b); this.solveKey = key; }
    this.goal = computeWeights(b, this.fatness);
    this.accumulate(this.scratch, this.goal);
    this.goalScale = b.heightCm / 100 / BodyModel.height(this.scratch);
    if (immediate) { this.rest.set(this.scratch); this.cur = new Map(this.goal); this.scale = this.goalScale; this.animating = false; return; }
    this.animating = true;
  }

  /** Blendet weich zum Zielkörper. @returns true, solange sich die Geometrie ändert */
  step(dt: number, speed = 1.5): boolean {
    if (!this.animating) return false;
    const k = 1 - Math.exp(-dt * speed); let max = 0;
    for (const n of new Set([...this.cur.keys(), ...this.goal.keys()])) {
      const a = this.cur.get(n) ?? 0, z = this.goal.get(n) ?? 0, d = z - a;
      if (d === 0) continue;
      max = Math.max(max, Math.abs(d));
      this.cur.set(n, a + d * k); this.addTarget(this.rest, n, d * k);
    }
    this.scale += (this.goalScale - this.scale) * k;
    if (max < 0.004 && Math.abs(this.goalScale - this.scale) < 1e-5) {
      // Rundungsdrift beseitigen: exakt auf den Zielzustand setzen
      this.cur = new Map(this.goal); this.accumulate(this.rest, this.goal); this.scale = this.goalScale; this.animating = false;
    }
    return true;
  }

  joint(verts: number[], src = this.rest): [number, number, number] {
    let x = 0, y = 0, z = 0;
    for (const v of verts) { x += src[v * 3]; y += src[v * 3 + 1]; z += src[v * 3 + 2]; }
    const n = verts.length; return [x / n, y / n, z / n];
  }
}

export function computeNormals(pos: Float32Array, tri: ArrayLike<number>, out: Float32Array) {
  out.fill(0); accumulateNormals(pos, tri, out); normalize(out);
}
export function accumulateNormals(pos: Float32Array, tri: ArrayLike<number>, out: Float32Array) {
  for (let i = 0; i < tri.length; i += 3) {
    const a = tri[i] * 3, b = tri[i + 1] * 3, c = tri[i + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    out[a] += nx; out[a + 1] += ny; out[a + 2] += nz; out[b] += nx; out[b + 1] += ny; out[b + 2] += nz; out[c] += nx; out[c + 1] += ny; out[c + 2] += nz;
  }
}
export function normalize(out: Float32Array) {
  for (let i = 0; i < out.length; i += 3) {
    const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1; out[i] /= l; out[i + 1] /= l; out[i + 2] /= l;
  }
}
