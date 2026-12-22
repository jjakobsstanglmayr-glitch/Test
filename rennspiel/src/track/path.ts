import { clamp, lerp, mod, smoothstep } from '../core/math';

/** Eckpunkt: Position, Kurvenradius und Höhe. */
export type Corner = [x: number, z: number, r: number, y: number];

export interface Projection { i: number; s: number; d: number }

const DS = 1;

/**
 * Streckenpfad im 1-m-Raster aus Geraden + Kreisbögen.
 * d > 0 liegt rechts der Fahrtrichtung, curv > 0 ist eine Rechtskurve.
 */
export class Path {
  n = 0;
  length = 0;
  ds = DS;
  px!: Float32Array; py!: Float32Array; pz!: Float32Array;
  tx!: Float32Array; tz!: Float32Array;
  curv!: Float32Array; bank!: Float32Array;

  constructor(corners: Corner[], readonly closed: boolean, readonly hw: number, readonly wall: number, bankAmount = 1) {
    const pts = fillet(corners, closed);
    this.resample(pts);
    this.smoothXZ(closed ? 9 : 5);
    this.smoothY(closed ? 26 : 8);
    this.derive(bankAmount);
  }

  private resample(pts: number[][]) {
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = cum[cum.length - 1];
    const n = Math.round(total / DS);
    this.ds = total / n;
    this.n = this.closed ? n : n + 1;
    this.length = total;
    this.px = new Float32Array(this.n); this.py = new Float32Array(this.n); this.pz = new Float32Array(this.n);
    let k = 0;
    for (let i = 0; i < this.n; i++) {
      const s = Math.min(i * this.ds, total);
      while (k < pts.length - 2 && cum[k + 1] < s) k++;
      const t = clamp((s - cum[k]) / Math.max(1e-6, cum[k + 1] - cum[k]), 0, 1);
      this.px[i] = lerp(pts[k][0], pts[k + 1][0], t);
      this.pz[i] = lerp(pts[k][1], pts[k + 1][1], t);
      this.py[i] = lerp(pts[k][2], pts[k + 1][2], t);
    }
  }

  private blur(src: Float32Array, r: number) {
    for (let pass = 0; pass < 2; pass++) {
      const c = src.slice();
      for (let i = 0; i < this.n; i++) {
        // An offenen Enden schrumpft das Fenster, damit die Endpunkte fest bleiben.
        const w = this.closed ? r : Math.min(r, i, this.n - 1 - i);
        let sum = 0;
        for (let k = -w; k <= w; k++) sum += c[this.closed ? mod(i + k, this.n) : i + k];
        src[i] = sum / (2 * w + 1);
      }
    }
  }
  private smoothXZ(r: number) { this.blur(this.px, r); this.blur(this.pz, r); }
  private smoothY(r: number) { this.blur(this.py, r); }

  private derive(bankAmount: number) {
    const n = this.n;
    this.tx = new Float32Array(n); this.tz = new Float32Array(n);
    this.curv = new Float32Array(n); this.bank = new Float32Array(n);
    let len = 0;
    for (let i = 0; i < n; i++) {
      const a = this.idx(i - 1), b = this.idx(i + 1);
      const dx = this.px[b] - this.px[a], dz = this.pz[b] - this.pz[a], l = Math.hypot(dx, dz) || 1;
      this.tx[i] = dx / l; this.tz[i] = dz / l;
      if (i < n - 1 || this.closed) { const j = this.idx(i + 1); len += Math.hypot(this.px[j] - this.px[i], this.pz[j] - this.pz[i]); }
    }
    this.length = len;
    this.ds = len / (this.closed ? n : n - 1);
    for (let i = 0; i < n; i++) {
      const a = this.idx(i - 2), b = this.idx(i + 2);
      const cross = this.tz[a] * this.tx[b] - this.tx[a] * this.tz[b]; // >0 = Linkskurve
      this.curv[i] = -Math.asin(clamp(cross, -1, 1)) / (4 * this.ds);
    }
    this.blur(this.curv, 3);
    for (let i = 0; i < n; i++) this.bank[i] = clamp(this.curv[i] * 4 * bankAmount, -0.13, 0.13);
    this.blur(this.bank, 10);
  }

  idx(i: number) { return this.closed ? mod(i, this.n) : clamp(i, 0, this.n - 1); }
  wrapS(s: number) { return this.closed ? mod(s, this.length) : clamp(s, 0, this.length); }

  /** Interpoliert ein Feld an Bogenlänge s. */
  at(arr: Float32Array, s: number): number {
    const f = this.wrapS(s) / this.ds, i = Math.floor(f);
    return lerp(arr[this.idx(i)], arr[this.idx(i + 1)], f - i);
  }
  tangent(s: number, out: { x: number; z: number } = { x: 0, z: 0 }) {
    const x = this.at(this.tx, s), z = this.at(this.tz, s), l = Math.hypot(x, z) || 1;
    out.x = x / l; out.z = z / l;
    return out;
  }
  point(s: number, d: number, out: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 }) {
    const t = this.tangent(s);
    out.x = this.at(this.px, s) - t.z * d;
    out.z = this.at(this.pz, s) + t.x * d;
    out.y = this.at(this.py, s) - this.at(this.bank, s) * d;
    return out;
  }
  baseHeight(s: number, d: number) { return this.at(this.py, s) - this.at(this.bank, s) * d; }

  /** Lokale Projektion rund um einen Start-Index. */
  project(x: number, z: number, hint: number, window: number, out: Projection): Projection {
    let best = Infinity, bi = 0;
    const scan = (from: number, to: number, step: number) => {
      for (let k = from; k <= to; k += step) {
        const i = this.idx(k), dx = x - this.px[i], dz = z - this.pz[i], q = dx * dx + dz * dz;
        if (q < best) { best = q; bi = i; }
      }
    };
    if (hint < 0) { scan(0, this.n - 1, 4); const c = bi; scan(c - 4, c + 4, 1); }
    else if (window > 12) { scan(hint - window, hint + window, 4); const c = bi; scan(c - 4, c + 4, 1); }
    else scan(hint - window, hint + window, 1);
    const dx = x - this.px[bi], dz = z - this.pz[bi];
    const along = clamp(dx * this.tx[bi] + dz * this.tz[bi], -this.ds, this.ds);
    out.i = bi;
    out.s = this.wrapS(bi * this.ds + along);
    const t = this.tangent(out.s);
    const cx = this.at(this.px, out.s), cz = this.at(this.pz, out.s);
    out.d = -(x - cx) * t.z + (z - cz) * t.x;
    return out;
  }
}

function fillet(c: Corner[], closed: boolean): number[][] {
  const out: number[][] = [];
  const n = c.length;
  const push = (x: number, z: number, y: number) => out.push([x, z, y]);
  for (let i = 0; i < n; i++) {
    const p = c[i];
    if (!closed && (i === 0 || i === n - 1)) { push(p[0], p[1], p[3]); continue; }
    const a = c[mod(i - 1, n)], b = c[mod(i + 1, n)];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ux = (a[0] - p[0]) / la, uz = (a[1] - p[1]) / la, vx = (b[0] - p[0]) / lb, vz = (b[1] - p[1]) / lb;
    const ang = Math.acos(clamp(ux * vx + uz * vz, -1, 1));
    if (Math.PI - ang < 0.01) { push(p[0], p[1], p[3]); continue; }
    const tl = Math.min(p[2] / Math.tan(ang / 2), la * 0.49, lb * 0.49);
    const r = tl * Math.tan(ang / 2);
    const ax = p[0] + ux * tl, az = p[1] + uz * tl, bx = p[0] + vx * tl, bz = p[1] + vz * tl;
    const bl = Math.hypot(ux + vx, uz + vz), h = r / Math.sin(ang / 2);
    const cx = p[0] + ((ux + vx) / bl) * h, cz = p[1] + ((uz + vz) / bl) * h;
    const a0 = Math.atan2(az - cz, ax - cx);
    let da = Math.atan2(bz - cz, bx - cx) - a0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    const steps = Math.max(4, Math.ceil(Math.abs(da) * r / 2));
    for (let k = 0; k <= steps; k++) {
      const q = a0 + (da * k) / steps;
      push(cx + Math.cos(q) * r, cz + Math.sin(q) * r, p[3]);
    }
  }
  if (closed) out.push(out[0].slice());
  // Höhe zwischen den Bögen weich überblenden
  const eased: number[][] = [];
  for (let i = 0; i < out.length; i++) {
    eased.push(out[i]);
    const q = out[i + 1];
    if (!q) break;
    const l = Math.hypot(q[0] - out[i][0], q[1] - out[i][1]);
    if (l > 12) {
      const m = Math.ceil(l / 6);
      for (let k = 1; k < m; k++) {
        const t = k / m;
        eased.push([lerp(out[i][0], q[0], t), lerp(out[i][1], q[1], t), lerp(out[i][2], q[2], smoothstep(0, 1, t))]);
      }
    }
  }
  return eased;
}
