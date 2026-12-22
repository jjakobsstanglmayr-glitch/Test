import * as THREE from 'three';
import { clamp, clamp01, lerp, smoothstep } from '../core/math';

/** Oberflächenklassen der Sammeltextur (Rauheit/Metall). */
export const Mat = { plastic: 0, tire: 1, chrome: 2, glass: 3, satin: 4, gloss: 5, carbon: 6, fabric: 7 } as const;
export type MatId = (typeof Mat)[keyof typeof Mat];

type Curve = [number, number][];
/** Weiche, überschwingfreie Interpolation (Catmull mit begrenzten Tangenten). */
export function curve(c: Curve, x: number): number {
  if (x <= c[0][0]) return c[0][1];
  const n = c.length;
  if (x >= c[n - 1][0]) return c[n - 1][1];
  let i = 0;
  while (x > c[i + 1][0]) i++;
  const sl = (a: number) => (c[a + 1][1] - c[a][1]) / (c[a + 1][0] - c[a][0]);
  const tan = (a: number) => {
    if (a === 0 || a === n - 1) return 0;
    const l = sl(a - 1), r = sl(a);
    return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
  };
  const h = c[i + 1][0] - c[i][0], t = (x - c[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * c[i][1] + (t3 - 2 * t2 + t) * h * tan(i) + (-2 * t3 + 3 * t2) * c[i + 1][1] + (t3 - t2) * h * tan(i + 1);
}

export interface CabinShape {
  /** z: Heckscheibe unten/oben, Frontscheibe oben/unten */
  z: [number, number, number, number];
  base: number; roof: number; // Höhen
  wBase: number; wRoof: number;
  n?: number;                 // Kantigkeit des Grundrisses
  crown?: number;
}
export interface CarShape {
  L: number; ride: number;
  wheelR: number; wheelW: number; axF: number; axR: number;
  top: Curve; side: Curve; plan: Curve;
  square: number;             // Superellipsen-Exponent der Haubenkante
  nose: number; tail: number; // Rundungstiefe
  noseH: number; tailH: number; // Resthöhe der Stirnfläche
  sweepF: number; sweepR: number;
  bulgeF: number; bulgeR: number; flare: number;
  tuck: number;
  cabin?: CabinShape;
}

export class Mesh3 {
  pos: number[] = []; idx: number[] = []; col: number[] = []; uv: number[] = [];
  get n() { return this.pos.length / 3; }
  grid(nu: number, nv: number, f: (a: number, b: number) => THREE.Vector3, color: THREE.Color, m: number, flip = false, uv?: (a: number, b: number) => [number, number]) {
    const o = this.n;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const p = f(i / nu, j / nv);
      this.pos.push(p.x, p.y, p.z); this.col.push(color.r, color.g, color.b);
      if (uv) this.uv.push(...uv(i / nu, j / nv)); else this.uv.push((m + 0.5) / 8, 0.5);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = o + i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1;
      if (flip) this.idx.push(a, b, c, b, d, c); else this.idx.push(a, c, b, b, c, d);
    }
    return this;
  }
  add(g: THREE.BufferGeometry, color: THREE.Color, m: number, mat4?: THREE.Matrix4) {
    if (mat4) g.applyMatrix4(mat4);
    const o = this.n, p = g.attributes.position, idx = g.index;
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i)); this.col.push(color.r, color.g, color.b); this.uv.push((m + 0.5) / 8, 0.5);
    }
    const nrm = g.attributes.normal;
    if (nrm) for (let i = 0; i < p.count; i++) this.fixed.set(o + i, [nrm.getX(i), nrm.getY(i), nrm.getZ(i)]);
    const flip = mat4 ? mat4.determinant() < 0 : false;
    const cnt = idx ? idx.count : p.count;
    for (let i = 0; i < cnt; i += 3) {
      const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
      this.idx.push(o + a, o + (flip ? c : b), o + (flip ? b : c));
    }
    g.dispose();
    return this;
  }
  private fixed = new Map<number, [number, number, number]>();
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    const n = g.attributes.normal;
    this.fixed.forEach((v, i) => n.setXYZ(i, v[0], v[1], v[2]));
    return g;
  }
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SPLIT = 0.56;
let NV = 44, DETAIL = 1;
/** Vor dem Bau setzen: 1 = Spielerauto, 0.5 = Gegner auf Niedrig/Mittel. */
export function setCarDetail(d: number) { DETAIL = d; NV = d < 1 ? 24 : 44; }
export const seg = (n: number) => (DETAIL < 1 ? Math.max(n < 3 ? n : 2, Math.round(n * DETAIL)) : n);

/** Parametrische Karosserie: Querschnitte entlang z mit echten Radausschnitten. */
export class Body {
  readonly Ra: number;
  constructor(readonly s: CarShape) { this.Ra = s.wheelR * 1.14; }

  halfW(z: number) { return curve(this.s.plan, z); }
  topY(z: number) { return curve(this.s.top, z); }
  arch(z: number) {
    const s = this.s; let y = s.ride;
    for (const ax of [s.axF, s.axR]) { const q = this.Ra ** 2 - (z - ax) ** 2; if (q > 0) y = Math.max(y, s.wheelR + Math.sqrt(q)); }
    return y;
  }

  /** v: -1 = Schweller links, 0 = Mitte oben, 1 = Schweller rechts. */
  P(z: number, v: number, out = 0): THREE.Vector3 {
    if (out) return this.onMesh(z, v, out);
    const s = this.s, H = s.L / 2, sg = Math.sign(v) || 1, t = Math.abs(v);
    const yb = this.arch(z), W = this.halfW(z);
    const sh = Math.max(curve(s.side, z), yb + 0.05), yt = this.topY(z);
    let x: number, y: number;
    if (t <= SPLIT) {
      const th = (t / SPLIT) * Math.PI / 2, q = 2 / s.square;
      x = W * Math.pow(Math.sin(th), q);
      y = sh + (yt - sh) * Math.pow(Math.max(0, Math.cos(th)), q);
      const f = (ax: number, amp: number, len: number) => amp * Math.exp(-(((z - ax) / len) ** 2)) * Math.exp(-(((x / W - 0.77) / 0.19) ** 2));
      y += f(s.axF, s.bulgeF, 0.52) + f(s.axR, s.bulgeR, 0.58);
      // Kotflügel deckt das Rad auch nach innen ab
      y = Math.max(y, lerp(y, yb + 0.055, smoothstep(W - s.wheelW - 0.36, W - s.wheelW - 0.1, x)));
    } else {
      const q = (t - SPLIT) / (1 - SPLIT);
      y = lerp(sh, yb, q);
      const g = clamp01((sh - y) / Math.max(0.1, sh - s.ride)); // absolute Höhe → glatte Seitenflächen über den Radläufen
      x = W + 0.028 * Math.sin(Math.PI * Math.min(1, g * 1.25)) - s.tuck * g * g - 0.02 * smoothstep(0.32, 0.42, g) + 0.02 * smoothstep(0.62, 0.9, g);
    }
    if (t > SPLIT * 0.7) for (const ax of [s.axF, s.axR]) {
      const rr = Math.hypot(z - ax, y - s.wheelR);
      x += s.flare * smoothstep(0.2, 0, rr - this.Ra) * smoothstep(SPLIT * 0.7, SPLIT, t);
    }
    // Bug und Heck abrunden
    const cap = (dist: number, r: number, keep: number) => {
      if (dist >= r) return;
      const q = clamp01(1 - dist / r), k = Math.sqrt(1 - q * q), yc = lerp(s.ride, yt, 0.42);
      y = yc + (y - yc) * lerp(keep, 1, k);
      x *= lerp(0.9, 1, k);
    };
    cap(H - z, s.nose, s.noseH); cap(z + H, s.tail, s.tailH);
    return this.warp(V(x * sg, y, z));
  }
  private st: number[] | null = null;
  private rows = new Map<number, THREE.Vector3[]>();
  /** Punkt auf der tatsächlich gerenderten (facettierten) Hülle, damit Auflagen nie eintauchen. */
  private onMesh(z: number, v: number, out: number) {
    const st = (this.st ??= this.stations());
    let lo = 0, hi = st.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (st[m] <= z) lo = m; else hi = m; }
    const row = (i: number) => { let r = this.rows.get(i); if (!r) this.rows.set(i, (r = Array.from({ length: NV + 1 }, (_, k) => this.P(st[i], (k / NV) * 2 - 1)))); return r; };
    const f = clamp(((v + 1) / 2) * NV, 0, NV - 1e-4), k = Math.floor(f), u = f - k, t = clamp01((z - st[lo]) / Math.max(1e-6, st[hi] - st[lo]));
    const a = row(lo)[k], b = row(lo)[k + 1], c = row(hi)[k], d = row(hi)[k + 1];
    const p = a.clone().lerp(b, u).lerp(c.clone().lerp(d, u), t);
    const n = d.clone().sub(a).cross(b.clone().sub(c)).normalize();
    if (n.x * (p.x || 0.001) + n.y * (p.y - 0.4) < 0) n.negate();
    return Number.isFinite(n.x) ? p.addScaledVector(n, out) : p;
  }
  private warp(p: THREE.Vector3) {
    const s = this.s, H = s.L / 2, q = (p.x / 0.95) ** 2;
    p.z -= s.sweepF * q * smoothstep(H - 1.1, H, p.z);
    p.z += s.sweepR * q * smoothstep(-H + 0.9, -H, p.z);
    return p;
  }
  /** Stirnfläche: a -1..1 quer, b 0..1 hoch. */
  F(front: boolean, a: number, b: number, out = 0): THREE.Vector3 {
    const z = (front ? 1 : -1) * this.s.L / 2, xm = this.P(z, SPLIT).x, low = this.P(z, 1).y, fa = Math.abs(a);
    const find = (v0: number, v1: number, f: (p: THREE.Vector3) => boolean) => {
      for (let i = 0; i < 14; i++) { const m = (v0 + v1) / 2; if (f(this.P(z, m))) v0 = m; else v1 = m; }
      return this.P(z, (v0 + v1) / 2);
    };
    const yTop = find(0, SPLIT, (p) => p.x < fa * xm).y, y = lerp(low, yTop, b);
    const w = y < this.P(z, SPLIT).y ? find(SPLIT, 1, (p) => p.y > y).x : xm;
    const p = this.warp(V(w * a, y, z));
    p.z += (front ? 1 : -1) * (out + 0.03 * (1 - a * a) * Math.sin(Math.PI * clamp01(b)));
    return p;
  }

  stations(): number[] {
    const s = this.s, H = s.L / 2, z = new Set<number>();
    const N = seg(52);
    for (let i = 0; i <= N; i++) z.add(-H + (s.L * i) / N);
    for (const q of [0.02, 0.07, 0.16, 0.3, 0.5, 0.75]) { z.add(H - s.nose * q); z.add(-H + s.tail * q); }
    for (const ax of [s.axF, s.axR]) {
      { const k = DETAIL < 1 ? 10 : 14; for (let i = 0; i <= k; i++) z.add(ax - Math.cos((i / k) * Math.PI) * this.Ra); }
      z.add(ax - this.Ra - 0.002); z.add(ax + this.Ra + 0.002);
    }
    return [...z].sort((a, b) => a - b).filter((q, i, a) => i === 0 || q - a[i - 1] > 0.0015);
  }

  buildPaint(m: Mesh3, white: THREE.Color) {
    const st = this.stations(), nu = st.length - 1, nv = NV;
    m.grid(nu, nv, (a, b) => this.P(st[Math.round(a * nu)], b * 2 - 1), white, 5);
    for (const front of [true, false]) m.grid(seg(20), seg(8), (a, b) => this.F(front, Math.sin((a - 0.5) * Math.PI), b), white, 5, !front);
  }
  buildUnder(m: Mesh3, black: THREE.Color) {
    const s = this.s, H = s.L / 2, st = this.stations(), nu = st.length - 1;
    for (const sg of [-1, 1]) m.grid(nu, 1, (a, b) => {
      const p = this.P(st[Math.round(a * nu)], sg);
      return b === 0 ? p : V(p.x - sg * Math.min(Math.abs(p.x), s.wheelW + 0.2), p.y + 0.01, p.z);
    }, black, 0, sg < 0);
    const w = Math.min(...[s.axF, s.axR].map((z) => this.halfW(z))) - s.wheelW - 0.14;
    const bh = Math.min(0.42, this.topY(H - 0.7) - s.ride - 0.1, this.topY(-H + 0.6) - s.ride - 0.1);
    const g = new THREE.BoxGeometry(w * 2, bh, s.L - 0.9); g.translate(0, s.ride + bh / 2, 0);
    m.add(g, black, 0);
    const f = new THREE.BoxGeometry(this.halfW(0) * 1.8, 0.04, s.axF - s.axR - 2 * this.Ra); f.translate(0, s.ride + 0.03, (s.axF + s.axR) / 2);
    m.add(f, black, 0);
  }

  // --- Kabine ---
  /** phi: 0 = rechts(+x), π/2 = vorn; h 0..1 Höhe, >1 = Dachfläche bis Mitte (2). */
  C(phi: number, h: number, out = 0): THREE.Vector3 {
    const c = this.s.cabin!, n = c.n ?? 4.2, q = 2 / n, cs = Math.cos(phi), sn = Math.sin(phi);
    let hh = Math.min(h, 1), inset = 0, y: number;
    const round = 0.84;
    if (h <= round) y = lerp(c.base, c.roof, h);
    else if (h <= 1) {
      const a = ((h - round) / (1 - round)) * (Math.PI / 2);
      hh = lerp(round, 1, Math.sin(a)); inset = 0.13 * (1 - Math.cos(a));
      y = lerp(c.base, c.roof, hh);
    } else { inset = 0.13; y = c.roof + (c.crown ?? 0.035) * smoothstep(0, 1, h - 1); }
    const k = h > 1 ? 2 - h : 1;
    const zf = lerp(c.z[3], c.z[2], hh) - inset * 0.8, zr = lerp(c.z[0], c.z[1], hh) + inset * 0.8, w = lerp(c.wBase, c.wRoof, hh) - inset + out;
    const x = Math.sign(cs) * Math.pow(Math.abs(cs), q) * w * k;
    const zc = (zf + zr) / 2, zl = (zf - zr) / 2 + out;
    return V(x, y + (h > 1 ? out : 0), zc + Math.sign(sn) * Math.pow(Math.abs(sn), q) * zl * k);
  }
  buildCabin(m: Mesh3, white: THREE.Color) {
    const hs = [0, 0.2, 0.45, 0.7, 0.84, 0.88, 0.92, 0.96, 1, 1.3, 1.7, 2];
    m.grid(DETAIL < 1 ? 32 : 56, hs.length - 1, (a, b) => this.C(a * Math.PI * 2, hs[Math.round(b * (hs.length - 1))]), white, 5, true);
  }
  /** Fensterfläche zwischen zwei Winkeln. */
  window(m: Mesh3, p0: number, p1: number, h0: number, h1: number, col: THREE.Color, skew0 = 0, skew1 = 0) {
    m.grid(DETAIL < 1 ? 9 : 14, seg(5), (a, b) => {
      const e = 0.035, r = Math.min(1, Math.min(a, 1 - a) / 0.07); // runde Ecken
      const hh = lerp(h0 + e * (1 - r), h1 - e * (1 - r), b);
      return this.C(lerp(p0 + skew0 * b, p1 + skew1 * b, a), hh, 0.006);
    }, col, Mat.glass);
  }
  /** Aufgesetzte Fläche auf der Karosserie. */
  patch(m: Mesh3, z0: number, z1: number, v0: number, v1: number, col: THREE.Color, mat: number, out = 0.006, nu = 6, nv = 4, round = 0) {
    nu = Math.max(nu, Math.ceil(Math.abs(z1 - z0) / 0.04)); nv = Math.max(nv, Math.ceil(Math.abs(v1 - v0) / 0.03));
    if (!round) { nu = seg(nu); nv = seg(nv); }
    m.grid(nu, nv, (a, b) => {
      let v = b, z = a;
      if (round) { // Superellipsen-Ecken
        const p = a * 2 - 1, lim = Math.pow(Math.max(0, 1 - Math.abs(p) ** round), 1 / round);
        v = 0.5 + (b - 0.5) * lim; z = a;
      }
      return this.P(lerp(z0, z1, z), lerp(v0, v1, v), out);
    }, col, mat);
  }
  line(m: Mesh3, pts: [number, number][], col: THREE.Color, w = 0.006) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [z0, v0] = pts[i], [z1, v1] = pts[i + 1], along = Math.abs(z1 - z0) > Math.abs(v1 - v0) * 1.4;
      m.grid(seg(8), 1, (a, b) => {
        const z = lerp(z0, z1, a), v = lerp(v0, v1, a), o = (b - 0.5) * 2;
        return along ? this.P(z, clamp(v + o * w * 0.6, -1, 1), 0.004) : this.P(z + o * w, v, 0.004);
      }, col, Mat.plastic, along ? z1 > z0 ? false : true : v1 > v0);
    }
  }
}
