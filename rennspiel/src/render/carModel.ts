import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { carById, type CarId } from '../sim/specs';
import { Body, Mat, Mesh3, seg, setCarDetail, type CarShape } from './carShape';

const C = (h: number) => new THREE.Color(h);
const BLACK = C(0x0b0c0e), DARK = C(0x1a1c20), CHROME = C(0xe8eaee), GLASS = C(0x07090c), WHITE = C(0xffffff), GREY = C(0x70757c), RED = C(0xb01010);
const PI = Math.PI;

const SHAPES: Record<CarId, CarShape> = {
  stock: {
    L: 4.95, ride: 0.17, wheelR: 0.36, wheelW: 0.31, axF: 1.48, axR: -1.42, square: 5, nose: 0.34, tail: 0.26, noseH: 0.72, tailH: 0.8, sweepF: 0.3, sweepR: 0.12,
    top: [[-2.47, 0.98], [-1.7, 1.03], [-0.9, 1.03], [0.9, 0.97], [1.6, 0.9], [2.2, 0.8], [2.47, 0.7]], side: [[-2.47, 0.8], [-1.2, 0.87], [0.6, 0.85], [1.7, 0.8], [2.47, 0.6]],
    plan: [[-2.47, 0.92], [-1.5, 1], [0, 0.985], [1.4, 1], [2.1, 0.96], [2.47, 0.88]], bulgeF: 0.03, bulgeR: 0.02, flare: 0.035, tuck: 0.05,
    cabin: { z: [-1.72, -0.98, 0.28, 1.0], base: 0.95, roof: 1.42, wBase: 0.86, wRoof: 0.68 },
  },
  muscle: {
    L: 4.85, ride: 0.2, wheelR: 0.37, wheelW: 0.32, axF: 1.5, axR: -1.36, square: 6, nose: 0.16, tail: 0.16, noseH: 0.86, tailH: 0.86, sweepF: 0.1, sweepR: 0.06,
    top: [[-2.42, 0.98], [-1.7, 1.02], [-0.6, 1.0], [0.8, 1.0], [2.0, 0.93], [2.42, 0.88]], side: [[-2.42, 0.86], [-1.3, 0.96], [-0.3, 0.86], [1.4, 0.88], [2.42, 0.78]],
    plan: [[-2.42, 0.9], [-1.35, 1.02], [-0.2, 0.95], [1.4, 0.99], [2.42, 0.9]], bulgeF: 0.03, bulgeR: 0.06, flare: 0.04, tuck: 0.09,
    cabin: { z: [-1.95, -0.72, 0.0, 0.62], base: 0.95, roof: 1.36, wBase: 0.83, wRoof: 0.62, n: 4 },
  },
  rally: {
    L: 4.25, ride: 0.24, wheelR: 0.355, wheelW: 0.28, axF: 1.3, axR: -1.28, square: 4.5, nose: 0.34, tail: 0.2, noseH: 0.72, tailH: 0.85, sweepF: 0.26, sweepR: 0.1,
    top: [[-2.12, 1.0], [-1.4, 1.04], [0.8, 1.04], [1.5, 0.93], [2.12, 0.74]], side: [[-2.12, 0.86], [-1.2, 0.92], [0.5, 0.88], [1.4, 0.83], [2.12, 0.64]],
    plan: [[-2.12, 0.88], [-1.28, 1.0], [0, 0.92], [1.3, 1.0], [2.12, 0.86]], bulgeF: 0.05, bulgeR: 0.03, flare: 0.085, tuck: 0.05,
    cabin: { z: [-2.0, -1.62, 0.2, 1.02], base: 0.98, roof: 1.47, wBase: 0.82, wRoof: 0.65 },
  },
  super: {
    L: 4.55, ride: 0.12, wheelR: 0.355, wheelW: 0.33, axF: 1.36, axR: -1.33, square: 3.6, nose: 0.5, tail: 0.22, noseH: 0.42, tailH: 0.74, sweepF: 0.42, sweepR: 0.16,
    top: [[-2.27, 0.88], [-1.5, 0.95], [-0.6, 0.93], [0.7, 0.8], [1.5, 0.64], [2.27, 0.46]], side: [[-2.27, 0.8], [-1.33, 0.87], [0, 0.74], [1.36, 0.83], [2.27, 0.42]],
    plan: [[-2.27, 0.95], [-1.35, 1.03], [-0.1, 0.93], [1.35, 1.0], [2.27, 0.84]], bulgeF: 0.03, bulgeR: 0.05, flare: 0.03, tuck: 0.03,
    cabin: { z: [-1.75, -0.45, 0.12, 1.12], base: 0.8, roof: 1.13, wBase: 0.78, wRoof: 0.55, n: 3.2, crown: 0.045 },
  },
  pickup: {
    L: 5.05, ride: 0.36, wheelR: 0.45, wheelW: 0.36, axF: 1.6, axR: -1.5, square: 6.5, nose: 0.2, tail: 0.1, noseH: 0.88, tailH: 0.94, sweepF: 0.14, sweepR: 0.02,
    top: [[-2.52, 1.24], [-0.6, 1.25], [0.9, 1.24], [2.0, 1.18], [2.52, 1.08]], side: [[-2.52, 1.18], [-0.5, 1.17], [1.4, 1.1], [2.52, 0.96]],
    plan: [[-2.52, 0.96], [-1.5, 1.0], [0, 0.97], [1.6, 1.0], [2.52, 0.92]], bulgeF: 0.04, bulgeR: 0, flare: 0.1, tuck: 0.03,
    cabin: { z: [-0.62, -0.5, 0.5, 1.12], base: 1.18, roof: 1.76, wBase: 0.88, wRoof: 0.73, n: 5 },
  },
  retro: {
    L: 4.3, ride: 0.17, wheelR: 0.35, wheelW: 0.24, axF: 1.32, axR: -1.18, square: 2.7, nose: 0.62, tail: 0.6, noseH: 0.3, tailH: 0.4, sweepF: 0.3, sweepR: 0.28,
    top: [[-2.15, 0.62], [-1.3, 0.8], [-0.4, 0.86], [0.6, 0.82], [1.4, 0.72], [2.15, 0.5]], side: [[-2.15, 0.55], [-1.18, 0.82], [0, 0.66], [1.32, 0.81], [2.15, 0.45]],
    plan: [[-2.15, 0.72], [-1.2, 0.9], [0, 0.82], [1.3, 0.88], [2.15, 0.66]], bulgeF: 0.09, bulgeR: 0.09, flare: 0.02, tuck: 0.1,
  },
  compact: {
    L: 3.85, ride: 0.19, wheelR: 0.335, wheelW: 0.27, axF: 1.2, axR: -1.2, square: 3.8, nose: 0.36, tail: 0.3, noseH: 0.66, tailH: 0.78, sweepF: 0.3, sweepR: 0.14,
    top: [[-1.92, 0.96], [-1.2, 1.02], [0.7, 1.0], [1.4, 0.88], [1.92, 0.7]], side: [[-1.92, 0.82], [-1.1, 0.9], [0.4, 0.83], [1.2, 0.8], [1.92, 0.58]],
    plan: [[-1.92, 0.82], [-1.15, 0.96], [0, 0.89], [1.2, 0.95], [1.92, 0.8]], bulgeF: 0.07, bulgeR: 0.05, flare: 0.05, tuck: 0.05,
    cabin: { z: [-1.85, -1.3, 0.02, 0.98], base: 0.92, roof: 1.43, wBase: 0.8, wRoof: 0.6, n: 3.4, crown: 0.05 },
  },
  proto: {
    L: 4.8, ride: 0.1, wheelR: 0.36, wheelW: 0.34, axF: 1.5, axR: -1.42, square: 3, nose: 0.55, tail: 0.18, noseH: 0.36, tailH: 0.7, sweepF: 0.36, sweepR: 0.04,
    top: [[-2.4, 0.7], [-1.4, 0.76], [0, 0.7], [1.0, 0.56], [1.7, 0.46], [2.4, 0.34]], side: [[-2.4, 0.66], [-1.42, 0.86], [-0.1, 0.56], [1.5, 0.84], [2.4, 0.34]],
    plan: [[-2.4, 0.98], [-1.4, 1.02], [0, 0.96], [1.5, 1.02], [2.4, 0.92]], bulgeF: 0.05, bulgeR: 0.05, flare: 0.01, tuck: 0.02,
    cabin: { z: [-1.7, -0.5, 0.16, 1.15], base: 0.58, roof: 1.05, wBase: 0.52, wRoof: 0.36, n: 2.8, crown: 0.04 },
  },
};

interface Parts { paint: Mesh3; parts: Mesh3; decal: Mesh3; head: Mesh3; tail: Mesh3 }

function buildParts(id: CarId): Parts & { shape: CarShape } {
  const s = SHAPES[id], b = new Body(s), H = s.L / 2;
  const P: Parts = { paint: new Mesh3(), parts: new Mesh3(), decal: new Mesh3(), head: new Mesh3(), tail: new Mesh3() };
  const { paint, parts, decal, head, tail } = P;
  b.buildPaint(paint, WHITE);
  b.buildUnder(parts, BLACK);

  const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
    new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  const box = (m: Mesh3, w: number, h: number, l: number, at: THREE.Matrix4, c: THREE.Color, mat: number, r = 0.02) => m.add(new RoundedBoxGeometry(w, h, l, seg(2) > 1 && Math.min(w, h, l) > 0.05 ? 2 : 1, Math.min(r, w / 2.1, h / 2.1, l / 2.1)), c, mat, at);
  const cyl = (m: Mesh3, r0: number, r1: number, l: number, at: THREE.Matrix4, c: THREE.Color, mat: number, n = 14, open = false) => m.add(new THREE.CylinderGeometry(r0, r1, l, seg(n), 1, open), c, mat, at);
  const tube = (m: Mesh3, pts: number[][], r: number, c: THREE.Color, mat: number) =>
    m.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.2), pts.length * seg(5), r, seg(7) + 1), c, mat);
  const both = (f: (sg: number) => void) => { f(1); f(-1); };
  /** Fläche auf Bug/Heck mit abgerundeten Ecken. */
  const face = (m: Mesh3, front: boolean, a0: number, a1: number, b0: number, b1: number, c: THREE.Color, mat: number, out = 0.008, round = 6) =>
    m.grid(12, seg(5), (u, v) => {
      const p = u * 2 - 1, lim = Math.pow(Math.max(0, 1 - Math.abs(p) ** round), 1 / round);
      return b.F(front, a0 + (a1 - a0) * u, b0 + (b1 - b0) * (0.5 + (v - 0.5) * lim), out);
    }, c, mat);
  const slats = (front: boolean, a0: number, a1: number, b0: number, b1: number, n: number, c: THREE.Color, mat: number, vertical = false) => {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, w = 0.16 / n;
      if (vertical) face(parts, front, a0 + (a1 - a0) * (t - w), a0 + (a1 - a0) * (t + w), b0, b1, c, mat, 0.016);
      else face(parts, front, a0, a1, b0 + (b1 - b0) * (t - w), b0 + (b1 - b0) * (t + w), c, mat, 0.016, 20);
    }
  };
  const roundLight = (m: Mesh3, front: boolean, a: number, h: number, r: number, c: THREE.Color, mat: number, ring = true) => {
    const p = b.F(front, a, h), sg = front ? 1 : -1;
    if (ring) parts.add(new THREE.TorusGeometry(r * 1.08, r * 0.16, 8, 20), CHROME, Mat.chrome, M(p.x, p.y, p.z + 0.02 * sg));
    m.add(new THREE.SphereGeometry(r, 18, 8, 0, PI * 2, 0, PI / 2), c, mat, M(p.x, p.y, p.z - 0.005 * sg, (sg * PI) / 2, 0, 0, 1, 0.35, 1));
  };
  const mirror = (x: number, y: number, z: number, scale = 1) => both((g) => {
    m4(paint, g); function m4(m: Mesh3, q: number) { box(m, 0.16 * scale, 0.1 * scale, 0.09, M(q * (x + 0.1), y + 0.05, z), WHITE, 5, 0.04); }
    box(parts, 0.12, 0.025, 0.04, M(g * (x + 0.0), y - 0.005, z), BLACK, 0, 0.01);
    box(parts, 0.13 * scale, 0.075 * scale, 0.01, M(g * (x + 0.1), y + 0.05, z - 0.048), CHROME, Mat.chrome, 0.004);
  });
  const wing = (w: number, y: number, z: number, chord: number, paintIt: boolean, end = 0.2, tilt = 0.18) => {
    const g = new THREE.CylinderGeometry(0.5, 0.5, w, 20, 1); // Tragflächenprofil aus gestauchtem Zylinder
    (paintIt ? paint : parts).add(g, paintIt ? WHITE : BLACK, paintIt ? 5 : Mat.carbon, M(0, y, z, tilt, 0, PI / 2, 0.05, 1, chord));
    both((q) => box(parts, 0.018, end, chord * 1.15, M(q * (w / 2), y - end * 0.1, z), BLACK, Mat.carbon, 0.008));
  };
  const exhaust = (x: number, y: number, z: number, r = 0.045) => {
    cyl(parts, r, r, 0.16, M(x, y, z, PI / 2), CHROME, Mat.chrome, 14, true);
    cyl(parts, r * 0.85, r * 0.85, 0.02, M(x, y, z + 0.04, PI / 2), BLACK, 0);
  };
  /** Frontlippe folgt der Bugform. */
  const splitter = (w: number, y: number, _z: number, l = 0.34, c = BLACK) => {
    parts.grid(24, 4, (a, q) => {
      const x = a * 2 - 1, p = b.F(true, x, 0), k = Math.round(q * 4);
      const front = k === 1 || k === 2, yy = k === 0 || k === 1 || k === 4 ? y + 0.012 : y - 0.014;
      return new THREE.Vector3((x * w) / 2, yy, p.z + (front ? 0.075 : -l));
    }, c, Mat.carbon);
  };
  // Decal-Atlas: links 0..0.5 Startnummer, rechts oben Schriftzug, rechts unten Startnummer ohne Kreis
  const uvr = (u0: number, u1: number, v0: number, v1: number, flip = false) => (a: number, c: number): [number, number] => [u0 + (u1 - u0) * (flip ? 1 - a : a), v0 + (v1 - v0) * c];
  const doorNumber = (z: number, h: number, v0 = 0.66, v1 = 0.9) => both((g) => {
    decal.grid(8, 6, (a, c) => b.P(z + (a - 0.5) * h * -g, g * (v1 + (v0 - v1) * c), 0.007), WHITE, 0, false, uvr(0, 0.5, 0, 1));
  });
  const sideText = (z: number, l: number, v0: number, v1: number) => both((g) => {
    decal.grid(12, 3, (a, c) => b.P(z + (a - 0.5) * l * -g, g * (v1 + (v0 - v1) * c), 0.007), WHITE, 0, false, uvr(0.5, 1, 0.5, 1));
  });
  const hoodNumber = (z: number, w: number, l: number) => decal.grid(8, 8, (a, c) => {
    // Haubenfläche über x gleichmäßig abtasten
    const x = (a - 0.5) * w, zz = z + (0.5 - c) * l; let lo = -0.5, hi = 0.5;
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (b.P(zz, m, 1e-5).x < x) lo = m; else hi = m; }
    return b.P(zz, (lo + hi) / 2, 0.007);
  }, WHITE, 0, false, uvr(0.5, 1, 0, 0.5, true));
  const roofNumber = (w: number, l: number) => {
    const c = s.cabin!, zc = (c.z[1] + c.z[2]) / 2;
    decal.grid(6, 6, (a, q) => {
      const x = (a - 0.5) * w, z = zc + (0.5 - q) * l;
      const e = Math.max(Math.abs(x) / (c.wRoof - 0.13), Math.abs(z - zc) / ((c.z[2] - c.z[1]) / 2 - 0.1));
      const k = 1 - Math.min(1, e), y = c.roof + (c.crown ?? 0.035) * (k * k * (3 - 2 * k));
      return new THREE.Vector3(x, y + 0.009, z);
    }, WHITE, 0, false, uvr(0.5, 1, 0, 0.5, true));
  };
  const seams = (z0: number, z1: number, zh: number, low = 0.93) => both((g) => {
    b.line(parts, [[z0, g * 0.5], [z0 + 0.03, g * 0.75], [z0 + 0.06, g * low]], BLACK, 0.005);
    b.line(parts, [[z1, g * 0.5], [z1, g * 0.75], [z1 - 0.03, g * low]], BLACK, 0.005);
    b.line(parts, [[z0 + 0.06, g * low], [z1 - 0.03, g * low]], BLACK, 0.006);
    b.line(parts, [[zh, g * 0.42], [H - s.nose * 0.9, g * 0.4]], BLACK, 0.006);
    const h = b.P(z0 + 0.22, g * 0.64, 0.012); box(parts, 0.02, 0.025, 0.16, M(h.x, h.y, h.z), DARK, Mat.satin, 0.008);
  });
  const cabin = (pillar = 0.1, sideSplit: number[] = [], h0 = 0.1, h1 = 0.8) => {
    b.buildCabin(paint, WHITE);
    const a = 0.62; // Winkel der vorderen Dachsäule
    b.window(parts, a + pillar, PI - a - pillar, h0, h1, GLASS);
    b.window(parts, PI + a + pillar, 2 * PI - a - pillar, h0 + 0.05, h1, GLASS);
    both((g) => {
      const cuts = [-a + pillar * 0.6, ...sideSplit, a - pillar * 0.6];
      for (let i = 0; i < cuts.length - 1; i++) {
        const p0 = cuts[i] + (i ? 0.02 : 0), p1 = cuts[i + 1] - (i < cuts.length - 2 ? 0.02 : 0);
        if (g > 0) b.window(parts, p0, p1, h0, h1, GLASS); else b.window(parts, PI - p0, PI - p1, h0, h1, GLASS);
      }
    });
    // Wischer
    both((g) => tube(parts, [[g * 0.1, b.C(PI / 2, 0.06).y + 0.02, b.C(PI / 2, 0.06, 0.02).z], [g * 0.1 + 0.35, b.C(PI / 2, 0.1).y + 0.03, b.C(PI / 2, 0.12, 0.02).z]], 0.008, BLACK, 0));
  };
  const stripes = (c: THREE.Color, x0: number, x1: number, z0: number, z1: number, mat: number = Mat.gloss) => {
    // Längsstreifen: v aus x bestimmen
    const vAt = (z: number, x: number) => { let lo = 0, hi = 0.55; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (b.P(z, m, 1e-5).x < x) lo = m; else hi = m; } return (lo + hi) / 2; };
    for (const g of x0 === 0 ? [1, -1] : [1, -1]) parts.grid(seg(36), seg(5), (a, q) => { const z = z0 + (z1 - z0) * a; return b.P(z, g * vAt(z, x0 + (x1 - x0) * q), 0.005); }, c, mat);
  };
  const roofStripes = (c: THREE.Color, x0: number, x1: number) => {
    const q = s.cabin!, zc = (q.z[1] + q.z[2]) / 2, half = (q.z[2] - q.z[1]) / 2 - 0.1;
    for (const g of [1, -1]) parts.grid(10, 2, (a, k) => {
      const x = g * (x0 + (x1 - x0) * k), z = zc + (a * 2 - 1) * half, e = Math.max(Math.abs(x) / (q.wRoof - 0.13), Math.abs(a * 2 - 1)), t = 1 - Math.min(1, e);
      return new THREE.Vector3(x, q.roof + (q.crown ?? 0.035) * t * t * (3 - 2 * t) + 0.007, z);
    }, c, Mat.gloss);
  };
  const lampHead = C(0xfff4dc), lampTail = C(0xff1a10);

  switch (id) {
    case 'stock': {
      cabin(0.1, [-0.05]);
      const cream = C(0xf3ead6);
      both((g) => { parts.grid(seg(80), seg(5), (a, q) => b.P(-2.2 + 4.2 * a, g * (0.7 + 0.13 * q - 0.05 * Math.sin(a * PI)), 0.005), cream, Mat.gloss); });
      stripes(cream, 0, 0.16, 1.02, 2.15);
      face(parts, true, -0.62, 0.62, 0.08, 0.5, BLACK, 0); slats(true, -0.6, 0.6, 0.1, 0.48, 4, GREY, Mat.satin);
      both((g) => { face(head, true, g * 0.93, g * 0.6, 0.62, 0.95, lampHead, 0, 0.012); face(tail, false, g * 0.92, g * 0.45, 0.5, 0.78, lampTail, 0, 0.012); });
      face(parts, false, -0.97, 0.97, 0.44, 0.84, BLACK, Mat.gloss, 0.006, 20); face(parts, false, -0.4, 0.4, 0.12, 0.36, DARK, 0);
      splitter(1.7, 0.16, H - 0.16);
      box(parts, 1.66, 0.2, 0.03, M(0, 1.1, -H + 0.16, -0.35), BLACK, Mat.carbon, 0.01); // Heckspoilerblech
      both((g) => box(parts, 0.02, 0.17, 0.26, M(g * 0.82, 1.06, -H + 0.27), BLACK, Mat.carbon));
      seams(-0.72, 0.62, 1.0);
      doorNumber(-0.02, 0.92, 0.6, 0.93); roofNumber(0.86, 0.86); sideText(-1.95, 0.0001, 0.7, 0.8); hoodNumber(1.55, 0.7, 0.42);
      both((g) => { exhaust(g * 0.93, 0.2, -0.6, 0.05); });
      mirror(0.86, 1.02, 0.72);
      // Fensternetz
      for (let i = 0; i < 5; i++) { const p = -0.38 + i * 0.09; tube(parts, [0.15, 0.45, 0.75].map((h) => { const q = b.C(PI - p * 1.0, h, 0.014); return [q.x, q.y, q.z]; }), 0.006, C(0x333640), 0); }
      break;
    }
    case 'muscle': {
      cabin(0.13, [-0.28]);
      const cr = C(0xf4efe4);
      stripes(cr, 0.09, 0.3, 0.66, H - 0.17); stripes(cr, 0.09, 0.3, -H + 0.16, -1.98); roofStripes(cr, 0.09, 0.3);
      face(parts, true, -0.9, 0.9, 0.42, 0.88, BLACK, 0, 0.01, 14); slats(true, -0.5, 0.5, 0.45, 0.85, 7, GREY, Mat.satin);
      both((g) => { roundLight(head, true, g * 0.78, 0.65, 0.095, lampHead, 0); roundLight(head, true, g * 0.54, 0.65, 0.075, lampHead, 0); });
      box(parts, 1.74, 0.12, 0.12, M(0, 0.42, H + 0.02), CHROME, Mat.chrome, 0.05); box(parts, 1.74, 0.13, 0.12, M(0, 0.45, -H - 0.01), CHROME, Mat.chrome, 0.05);
      for (let i = 0; i < 3; i++) both((g) => face(tail, false, g * (0.5 + i * 0.14), g * (0.61 + i * 0.14), 0.52, 0.82, lampTail, 0, 0.012));
      face(parts, false, -0.42, 0.42, 0.52, 0.82, BLACK, 0, 0.01, 14);
      // Kompressor-Hutze
      box(paint, 0.62, 0.17, 0.95, M(0, 1.05, 1.18, 0.05), WHITE, 5, 0.07); box(parts, 0.52, 0.09, 0.04, M(0, 1.08, 1.66), BLACK, 0, 0.02);
      box(paint, 1.62, 0.06, 0.3, M(0, 1.07, -H + 0.2, -0.16), WHITE, 5, 0.025);
      seams(-0.72, 0.6, 0.66); splitter(1.6, 0.21, H - 0.12, 0.24);
      both((g) => { exhaust(g * 0.52, 0.27, -H + 0.02, 0.05); exhaust(g * 0.64, 0.27, -H + 0.02, 0.05); tube(parts, [[g * 0.95, 0.24, 0.95], [g * 0.99, 0.23, 0], [g * 0.95, 0.24, -0.85]], 0.045, CHROME, Mat.chrome); });
      mirror(0.84, 1.02, 0.42, 0.9); doorNumber(-0.05, 0.62, 0.62, 0.86);
      break;
    }
    case 'rally': {
      cabin(0.09, [-0.24, 0.08]);
      const wht = C(0xeef0f2), ylw = C(0xf0b400);
      both((g) => {
        parts.grid(seg(66), seg(9), (a, q) => { const z = -2.0 + 2.6 * a; return b.P(z, g * (0.62 + 0.3 * q * (1 - a) + 0.02), 0.005); }, wht, Mat.gloss);
        parts.grid(seg(66), 2, (a, q) => { const z = -2.0 + 3.0 * a; return b.P(z, g * (0.6 + 0.045 * q), 0.006); }, ylw, Mat.gloss);
        face(head, true, g * 0.94, g * 0.5, 0.6, 0.95, lampHead, 0, 0.012); face(tail, false, g * 0.95, g * 0.62, 0.45, 0.85, lampTail, 0, 0.012);
        box(parts, 0.32, 0.26, 0.012, M(g * 0.83, 0.26, s.axF - 0.5), RED, 0); box(parts, 0.32, 0.26, 0.012, M(g * 0.83, 0.26, s.axR - 0.5), RED, 0);
        for (const x of [0.2, 0.5]) { // Zusatzscheinwerfer
          cyl(parts, 0.105, 0.09, 0.1, M(g * x, 0.68, H + 0.07, PI / 2), BLACK, 0, 18);
          head.add(new THREE.CircleGeometry(0.09, 18), lampHead, 0, M(g * x, 0.68, H + 0.125));
        }
      });
      tube(parts, [[-0.62, 0.55, H - 0.03], [-0.6, 0.56, H + 0.06], [0.6, 0.56, H + 0.06], [0.62, 0.55, H - 0.03]], 0.022, DARK, Mat.satin);
      face(parts, true, -0.55, 0.55, 0.05, 0.5, BLACK, 0); slats(true, -0.52, 0.52, 0.08, 0.46, 3, GREY, Mat.satin);
      box(paint, 0.46, 0.1, 0.42, M(0, 1.52, -0.02, 0.06), WHITE, 5, 0.045); box(parts, 0.38, 0.06, 0.03, M(0, 1.52, 0.2), BLACK, 0, 0.02); // Dachhutze
      wing(1.55, 1.62, -H + 0.12, 0.36, true, 0.26); both((g) => box(parts, 0.03, 0.34, 0.16, M(g * 0.42, 1.44, -H + 0.2, 0.3), BLACK, Mat.carbon));
      box(parts, 0.5, 0.03, 0.3, M(0, 0.99, 1.35, 0.13), BLACK, 0, 0.012);
      seams(-0.55, 0.62, 1.05); doorNumber(0.03, 0.72, 0.62, 0.92); mirror(0.82, 1.06, 0.72, 0.95); exhaust(0.45, 0.28, -H - 0.02, 0.06); splitter(1.55, 0.22, H - 0.18, 0.2);
      break;
    }
    case 'super': {
      cabin(0.12, [], 0.12, 0.8);
      both((g) => {
        face(parts, true, g * 0.97, g * 0.42, 0.55, 0.98, BLACK, Mat.glass, 0.006, 3); face(head, true, g * 0.93, g * 0.52, 0.72, 0.9, lampHead, 0, 0.014, 4);
        face(parts, true, g * 0.95, g * 0.45, 0.06, 0.46, BLACK, 0); face(tail, false, g * 0.95, g * 0.2, 0.68, 0.82, lampTail, 0, 0.012, 20);
        // Seitlicher Lufteinlass
        b.patch(parts, -0.78, -0.18, g * 0.6, g * 0.86, BLACK, 0, 0.008, 12, 4, 2.2);
        box(paint, 0.03, 0.05, 0.7, M(g * 0.985, 0.36, -0.42, 0.0, g * 0.06), WHITE, 5, 0.012);
        exhaust(g * 0.12, 0.5, -H - 0.01, 0.055);
        box(parts, 0.05, 0.1, 1.5, M(g * 0.93, 0.15, 0), BLACK, Mat.carbon);
      });
      face(parts, false, -0.95, 0.95, 0.0, 0.42, BLACK, 0, 0.008, 16);
      for (let i = -3; i <= 3; i++) box(parts, 0.015, 0.16, 0.32, M(i * 0.2, 0.2, -H + 0.04), BLACK, Mat.carbon, 0.005); // Diffusor
      splitter(1.62, 0.12, H - 0.3, 0.4); wing(1.66, 1.18, -H + 0.22, 0.34, false, 0.18); both((g) => box(parts, 0.025, 0.28, 0.14, M(g * 0.5, 1.03, -H + 0.27, 0.25), BLACK, Mat.carbon));
      for (let i = 0; i < 4; i++) box(parts, 0.72 - i * 0.07, 0.018, 0.1, M(0, 0.985 - i * 0.006 + (3 - i) * 0.045, -1.02 - i * 0.18, 0.28), BLACK, Mat.carbon, 0.006); // Motorlamellen
      seams(-0.12, 0.78, 1.15); mirror(0.8, 0.88, 0.75, 0.85); doorNumber(0.36, 0.5, 0.62, 0.9);
      stripes(BLACK, 0, 0.1, 1.2, H - 0.05, Mat.carbon);
      break;
    }
    case 'pickup': {
      cabin(0.09, [-0.1], 0.1, 0.82);
      const bed0 = -H + 0.12, bed1 = -0.72;
      box(parts, 1.62, 0.05, bed1 - bed0, M(0, 1.235, (bed0 + bed1) / 2), BLACK, 0, 0.02);
      both((g) => {
        tube(parts, [[g * 0.8, 1.2, -1.75], [g * 0.74, 1.62, -1.0], [g * 0.7, 1.82, -0.86]], 0.04, DARK, Mat.satin);
        face(head, true, g * 0.95, g * 0.62, 0.56, 0.9, lampHead, 0, 0.012, 10); face(tail, false, g * 0.97, g * 0.8, 0.35, 0.92, lampTail, 0, 0.012, 10);
        tube(parts, [[g * 1.0, 0.42, 0.95], [g * 1.08, 0.38, 0.6], [g * 1.08, 0.38, -0.6], [g * 1.0, 0.42, -0.85]], 0.045, DARK, Mat.satin);
      });
      tube(parts, [[-0.7, 1.82, -0.86], [0.7, 1.82, -0.86]], 0.04, DARK, Mat.satin);
      for (let i = 0; i < 4; i++) { const x = -0.45 + i * 0.3; cyl(parts, 0.1, 0.08, 0.09, M(x, 1.93, -0.84, PI / 2), BLACK, 0, 16); head.add(new THREE.CircleGeometry(0.085, 16), lampHead, 0, M(x, 1.93, -0.79)); }
      parts.add(new THREE.TorusGeometry(0.3, 0.13, 10, 22), C(0x141416), Mat.tire, M(0, 1.36, -1.62, PI / 2)); cyl(parts, 0.2, 0.2, 0.12, M(0, 1.36, -1.62), GREY, Mat.satin, 16);
      face(parts, true, -0.58, 0.58, 0.42, 0.92, BLACK, 0, 0.01, 12); slats(true, -0.56, 0.56, 0.45, 0.89, 3, CHROME, Mat.chrome);
      box(parts, 1.86, 0.26, 0.2, M(0, 0.52, H + 0.02), DARK, 0, 0.06); box(parts, 0.9, 0.12, 0.05, M(0, 0.44, H + 0.12), GREY, Mat.satin); box(parts, 1.8, 0.2, 0.14, M(0, 0.52, -H - 0.02), DARK, 0, 0.05);
      face(parts, false, -0.62, 0.62, 0.45, 0.85, DARK, Mat.gloss, 0.006, 10);
      const o = C(0xf08a00); both((g) => parts.grid(seg(80), 2, (a, q) => b.P(-H + 0.1 + (s.L - 0.35) * a, g * (0.6 + 0.07 * q), 0.005), o, Mat.gloss)); stripes(o, 0, 0.22, 1.2, H - 0.22);
      seams(-0.55, 0.75, 1.15); mirror(0.93, 1.28, 0.86, 1.25); doorNumber(0.08, 0.66, 0.68, 0.9); exhaust(0.72, 0.42, -H - 0.04, 0.05);
      break;
    }
    case 'retro': {
      const cr = C(0xf3e7cb);
      stripes(cr, 0, 0.17, 0.55, H - 0.3); stripes(cr, 0, 0.17, -H + 0.2, -1.05);
      // Offenes Cockpit mit Lederrand, Fahrer, Windschutzscheibe
      const y = b.topY(-0.2);
      cyl(parts, 0.52, 0.46, 0.05, M(0, y + 0.006, -0.18, 0, 0, 0, 1, 1, 1.25), BLACK, Mat.fabric, 28);
      parts.add(new THREE.TorusGeometry(0.52, 0.035, 8, 34), C(0x6b3a1c), Mat.fabric, M(0, y + 0.03, -0.18, PI / 2, 0, 0, 1, 1.25, 1));
      parts.grid(20, 4, (a, q) => { const p = PI * (0.12 + 0.76 * a), r = 0.6 - 0.1 * q; return new THREE.Vector3(Math.cos(p) * r, y + 0.02 + 0.24 * q, -0.12 + Math.sin(p) * r * 1.12); }, C(0x9fb4bd), Mat.glass);
      tube(parts, Array.from({ length: 9 }, (_, i) => { const p = PI * (0.12 + 0.095 * i); return [Math.cos(p) * 0.5, y + 0.265, -0.12 + Math.sin(p) * 0.56]; }), 0.012, CHROME, Mat.chrome);
      parts.add(new THREE.SphereGeometry(0.155, 20, 14), cr, Mat.gloss, M(0, y + 0.32, -0.42)); box(parts, 0.25, 0.09, 0.1, M(0, y + 0.33, -0.3), GLASS, Mat.glass, 0.04);
      box(parts, 0.42, 0.3, 0.28, M(0, y + 0.08, -0.46), C(0x20344f), Mat.fabric, 0.1);
      parts.add(new THREE.TorusGeometry(0.15, 0.014, 6, 20), C(0x6b3a1c), Mat.fabric, M(0, y + 0.12, 0.02, -0.4));
      // Höcker hinter dem Fahrer
      paint.add(new THREE.SphereGeometry(0.3, 22, 14, 0, PI * 2, 0, PI / 2), WHITE, 5, M(0, y - 0.05, -0.92, 0, 0, 0, 0.8, 1.35, 1.9));
      const n = b.F(true, 0, 0.5);
      parts.add(new THREE.SphereGeometry(0.3, 22, 10), BLACK, 0, M(0, n.y, n.z - 0.02, 0, 0, 0, 1.15, 0.36, 0.2)); parts.add(new THREE.TorusGeometry(0.3, 0.022, 8, 34), CHROME, Mat.chrome, M(0, n.y, n.z + 0.025, 0, 0, 0, 1.17, 0.38, 1));
      for (let i = -3; i <= 3; i++) cyl(parts, 0.008, 0.008, 0.2 - Math.abs(i) * 0.02, M(i * 0.08, n.y, n.z + 0.045), CHROME, Mat.chrome, 6);
      both((g) => {
        const p = b.P(H - 0.5, g * 0.42); // ovale Lampen auf den Kotflügeln
        parts.add(new THREE.SphereGeometry(0.125, 18, 12), CHROME, Mat.chrome, M(p.x, p.y - 0.05, p.z)); head.add(new THREE.SphereGeometry(0.118, 18, 12), lampHead, 0, M(p.x, p.y - 0.045, p.z + 0.025));
        const q = b.P(-H + 0.34, g * 0.5); tail.add(new THREE.SphereGeometry(0.06, 14, 10), lampTail, 0, M(q.x, q.y, q.z - 0.03)); parts.add(new THREE.TorusGeometry(0.06, 0.012, 6, 18), CHROME, Mat.chrome, M(q.x, q.y, q.z - 0.045));
        tube(parts, [[g * 0.8, 0.27, 0.85], [g * 0.87, 0.25, 0.4], [g * 0.87, 0.24, -0.6]], 0.04, CHROME, Mat.chrome);
        for (let i = 0; i < 4; i++) b.patch(parts, 0.55 + i * 0.09, 0.6 + i * 0.09, g * 0.68, g * 0.8, BLACK, 0, 0.006, 3, 3);
      });
      box(parts, 0.62, 0.03, 0.05, M(0, 0.36, H + 0.0), CHROME, Mat.chrome, 0.014);
      const sp = b.P(0.5, -0.5); parts.add(new THREE.SphereGeometry(0.06, 12, 8), CHROME, Mat.chrome, M(sp.x, sp.y + 0.12, sp.z, 0, 0, 0, 1, 1, 1.4)); cyl(parts, 0.008, 0.008, 0.1, M(sp.x, sp.y + 0.05, sp.z), CHROME, Mat.chrome, 6);
      doorNumber(-0.42, 0.52, 0.6, 0.92); hoodNumber(1.12, 0.01, 0.01);
      break;
    }
    case 'compact': {
      cabin(0.1, [-0.22]);
      const k = C(0x15171b), red = C(0xd31f1f);
      stripes(k, 0.2, 0.5, 1.0, H - 0.3); both((g) => { b.patch(parts, -0.72, 0.68, g * 0.86, g * 0.93, red, Mat.gloss, 0.005, 14, 2); });
      parts.grid(20, 6, (a, q) => { const p = PI * 2 * a, r = q; return b.C(p, 2 - r * 0.99, 0.004); }, k, Mat.gloss); // schwarzes Dach
      both((g) => {
        roundLight(head, true, g * 0.72, 0.8, 0.12, lampHead, 0); face(tail, false, g * 0.95, g * 0.62, 0.45, 0.8, lampTail, 0, 0.012, 3);
      });
      face(parts, true, -0.8, 0.8, 0.04, 0.42, BLACK, 0, 0.008, 5); slats(true, -0.72, 0.72, 0.08, 0.38, 2, red, Mat.gloss);
      face(parts, false, -0.6, 0.6, 0.02, 0.26, BLACK, 0); exhaust(0, 0.3, -H - 0.03, 0.06); exhaust(0.14, 0.3, -H - 0.03, 0.06);
      box(paint, 1.12, 0.045, 0.34, M(0, 1.45, -1.46, -0.12), WHITE, 5, 0.02); splitter(1.42, 0.19, H - 0.18, 0.24, red);
      seams(-0.5, 0.62, 1.02); mirror(0.8, 1.0, 0.66, 0.95); doorNumber(0.05, 0.6, 0.62, 0.86);
      break;
    }
    case 'proto': {
      cabin(0.12, [], 0.1, 0.78);
      const lime = C(0xb8f000);
      both((g) => {
        face(parts, true, g * 0.98, g * 0.5, 0.35, 0.95, BLACK, Mat.glass, 0.006, 3);
        for (let i = 0; i < 3; i++) face(head, true, g * (0.93 - i * 0.13), g * (0.84 - i * 0.13), 0.5, 0.85, lampHead, 0, 0.014, 6);
        b.patch(parts, -1.0, 0.55, g * 0.66, g * 0.72, lime, Mat.gloss, 0.006, 16, 2); b.patch(parts, -0.95, -0.25, g * 0.42, g * 0.55, BLACK, 0, 0.006, 12, 3, 2.5);
        box(parts, 0.03, 0.5, 0.3, M(g * 0.94, 0.82, -H + 0.12), BLACK, Mat.carbon, 0.01); box(tail, 0.035, 0.3, 0.02, M(g * 0.94, 0.88, -H - 0.035), lampTail, 0, 0.008);
        for (let i = 0; i < 5; i++) b.patch(parts, s.axF - 0.2 + i * 0.09, s.axF - 0.15 + i * 0.09, g * 0.36, g * 0.47, BLACK, 0, 0.006, 2, 3); // Radhausschlitze
      });
      box(paint, 0.035, 0.42, 1.35, M(0, 0.98, -1.6, 0.12), WHITE, 5, 0.015); // Heckfinne
      wing(1.86, 1.08, -H + 0.12, 0.34, false, 0.24, 0.22); face(parts, false, -0.95, 0.95, 0.0, 0.5, BLACK, 0, 0.008, 16);
      for (let i = -4; i <= 4; i++) box(parts, 0.012, 0.18, 0.36, M(i * 0.19, 0.18, -H + 0.02), BLACK, Mat.carbon, 0.004);
      splitter(1.86, 0.1, H - 0.28, 0.5); box(parts, 0.26, 0.14, 0.4, M(0, 1.12, -0.42), BLACK, 0, 0.05); exhaust(0.2, 0.5, -H - 0.02, 0.05); exhaust(-0.2, 0.5, -H - 0.02, 0.05);
      stripes(lime, 0, 0.06, 1.3, H - 0.1); doorNumber(-0.1, 0.0001); sideText(-0.1, 1.0, 0.76, 0.94); hoodNumber(1.62, 0.55, 0.42); mirror(0.42, 0.8, 0.66, 0.8);
      break;
    }
  }
  return { ...P, shape: s };
}

// ---------- Räder ----------
interface WheelStyle { spokes: number; w: number; color: THREE.Color; mat: number; twin?: boolean; band?: THREE.Color; dish?: boolean }
const WHEELS: Record<CarId, WheelStyle> = {
  stock: { spokes: 5, w: 0.12, color: C(0xd8dade), mat: Mat.satin, band: C(0xf0c020) }, muscle: { spokes: 5, w: 0.09, color: CHROME, mat: Mat.chrome },
  rally: { spokes: 8, w: 0.045, color: C(0xf2f2ee), mat: Mat.gloss, twin: true }, super: { spokes: 10, w: 0.03, color: C(0x2a2c31), mat: Mat.satin, twin: true },
  pickup: { spokes: 6, w: 0.085, color: C(0x202226), mat: Mat.satin }, retro: { spokes: 28, w: 0.007, color: CHROME, mat: Mat.chrome, band: C(0xf2efe4) },
  compact: { spokes: 7, w: 0.04, color: C(0xc8201c), mat: Mat.gloss }, proto: { spokes: 9, w: 0.05, color: C(0x15161a), mat: Mat.carbon, dish: true, band: C(0xb8f000) },
};
function buildWheel(id: CarId): THREE.BufferGeometry {
  const s = SHAPES[id], st = WHEELS[id], R = s.wheelR, W = s.wheelW, m = new Mesh3(), Rr = R * (id === 'pickup' ? 0.6 : id === 'retro' ? 0.72 : 0.7);
  const lathe = (pts: [number, number][], c: THREE.Color, mat: number, n = 32) => {
    const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), Math.max(14, seg(n))); g.rotateZ(-PI / 2); m.add(g, c, mat); // Achse = +x außen
  };
  const h = W / 2, tire = C(0x17181a);
  lathe([[Rr, -h * 0.85], [R * 0.93, -h], [R * 0.985, -h * 0.86], [R, -h * 0.6], [R, h * 0.6], [R * 0.985, h * 0.86], [R * 0.93, h], [Rr + 0.01, h * 0.88], [Rr, h * 0.7]], tire, Mat.tire);
  if (id === 'pickup' || id === 'rally') for (let i = 0; i < seg(22); i++) { const a = (i / seg(22)) * PI * 2; const g = new THREE.BoxGeometry(W * 0.95, 0.022, 0.06); g.translate(0, R, 0); g.rotateX(a); m.add(g, tire, Mat.tire); }
  if (st.band) lathe([[R * 0.86, h + 0.0035], [R * 0.8, h + 0.002]], st.band, Mat.gloss);
  lathe([[Rr, h * 0.78], [Rr * 0.95, h * 0.82], [Rr * 0.92, h * 0.6], [Rr * 0.9, -h * 0.8]], st.color, st.mat);
  lathe([[0.001, -h * 0.1], [Rr * 0.9, -h * 0.1]], C(0x0a0a0b), Mat.plastic, 20);
  lathe([[Rr * 0.22, h * 0.12], [Rr * 0.72, h * 0.12], [Rr * 0.72, h * 0.02]], C(0x8a8d92), Mat.satin, 28); // Bremsscheibe
  const z = h * 0.5;
  for (let i = 0; i < st.spokes; i++) for (const t of st.twin ? [-0.09, 0.09] : [0]) {
    const g = new THREE.BoxGeometry(st.dish ? 0.02 : 0.045, Rr * 0.86, st.w * (id === 'retro' ? 1 : 1.0), 1, 2, 1), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const q = (p.getY(k) / (Rr * 0.86)) + 0.5; p.setZ(k, p.getZ(k) * (1.35 - 0.5 * q)); p.setX(k, p.getX(k) + z + 0.03 * Math.sin(q * PI) - (id === 'muscle' ? 0.05 * q : 0)); }
    g.translate(0, Rr * 0.52, 0); g.rotateX((i / st.spokes) * PI * 2 + t); g.computeVertexNormals(); m.add(g, st.color, st.mat);
  }
  if (st.dish) lathe([[0.001, h * 0.62], [Rr * 0.7, h * 0.55], [Rr * 0.93, h * 0.6]], st.color, st.mat);
  lathe([[0.001, h * 0.78], [Rr * 0.14, h * 0.74], [Rr * 0.18, h * 0.45]], st.mat === Mat.chrome ? CHROME : GREY, Mat.satin, 16);
  return m.build();
}

// ---------- Decals ----------
function decalTexture(id: CarId): THREE.CanvasTexture {
  const spec = carById(id), c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d')!;
  const plain = id === 'retro' || id === 'muscle';
  g.fillStyle = '#f6f3ea'; g.beginPath();
  if (id === 'stock') g.rect(-10, -10, 0, 0); else if (plain) g.arc(128, 128, 112, 0, PI * 2); else g.roundRect(16, 28, 224, 200, 26);
  g.fill();
  g.font = `italic 800 ${id === 'stock' ? 250 : 170}px "Barlow Condensed", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (id === 'stock') { g.lineWidth = 22; g.strokeStyle = '#14161a'; g.lineJoin = 'round'; g.strokeText(spec.number, 122, 138); g.fillStyle = '#f7f2e2'; } else g.fillStyle = '#14161a';
  g.fillText(spec.number, 122, 138);
  g.font = 'italic 800 74px "Barlow Condensed", Impact, sans-serif'; g.fillStyle = '#fff'; g.fillText(spec.name.split(' ')[0].toUpperCase(), 384, 66, 240);
  g.font = 'italic 800 128px "Barlow Condensed", Impact, sans-serif'; g.lineWidth = 12; g.strokeStyle = '#14161a'; g.lineJoin = 'round'; g.strokeText(spec.number, 380, 196); g.fillStyle = '#f7f2e2'; g.fillText(spec.number, 380, 196);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// ---------- Gemeinsame Ressourcen ----------
let palette: THREE.DataTexture | null = null;
function paletteTex() {
  if (palette) return palette;
  const rm = [[0.72, 0], [0.86, 0], [0.12, 1], [0.04, 0.9], [0.36, 0.85], [0.22, 0.15], [0.34, 0.35], [0.95, 0]];
  const d = new Uint8Array(8 * 4); rm.forEach(([r, m], i) => d.set([255, r * 255, m * 255, 255], i * 4));
  palette = new THREE.DataTexture(d, 8, 1); palette.needsUpdate = true;
  return palette;
}
let partsMat: THREE.MeshStandardMaterial | null = null;
const partsMaterial = () => (partsMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, roughnessMap: paletteTex(), metalnessMap: paletteTex(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));

interface Geo { paint: THREE.BufferGeometry; parts: THREE.BufferGeometry; decal: THREE.BufferGeometry; head: THREE.BufferGeometry; tail: THREE.BufferGeometry; wheel: THREE.BufferGeometry; wheelL: THREE.BufferGeometry; tex: THREE.Texture; shape: CarShape }
const cache = new Map<string, Geo>();
function geo(id: CarId, detail: number): Geo {
  const key = id + detail; let g = cache.get(key);
  if (g) return g;
  setCarDetail(detail);
  const p = buildParts(id), w = buildWheel(id), wl = w.clone().rotateY(PI);
  g = { paint: p.paint.build(), parts: p.parts.build(), decal: p.decal.build(), head: p.head.build(), tail: p.tail.build(), wheel: w, wheelL: wl, tex: cache.get(id + (detail < 1 ? 1 : 0.5))?.tex ?? decalTexture(id), shape: p.shape };
  cache.set(key, g);
  return g;
}

export class CarModel {
  readonly group = new THREE.Group();   // Position + Ausrichtung
  readonly body = new THREE.Group();    // Federung
  readonly wheels: { steer: THREE.Group; spin: THREE.Mesh; front: boolean; side: number }[] = [];
  readonly paintMat: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial;
  readonly tailMat: THREE.MeshStandardMaterial;
  readonly headMat: THREE.MeshStandardMaterial;
  readonly shape: CarShape;
  private spinA = 0;

  constructor(readonly id: CarId, paint: number, opts: { clearcoat: boolean; shadows: boolean; lights: number; detail?: number }) {
    const lod = opts.detail ?? 1, g = geo(id, lod); this.shape = g.shape;
    this.paintMat = opts.clearcoat
      ? new THREE.MeshPhysicalMaterial({ color: paint, metalness: 0.45, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.03 })
      : new THREE.MeshStandardMaterial({ color: paint, metalness: 0.35, roughness: 0.2 });
    this.headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d0, emissiveIntensity: opts.lights, roughness: 0.1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide });
    this.tailMat = new THREE.MeshStandardMaterial({ color: 0x8a0a08, emissive: 0xff1408, emissiveIntensity: 0.6, roughness: 0.15, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide });
    const decalMat = new THREE.MeshStandardMaterial({ map: g.tex, transparent: true, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, side: THREE.DoubleSide, depthWrite: false });
    const mesh = (ge: THREE.BufferGeometry, m: THREE.Material, cast = false) => {
      const q = new THREE.Mesh(ge, m); q.castShadow = cast && opts.shadows; q.receiveShadow = opts.shadows; this.body.add(q); return q;
    };
    mesh(g.paint, this.paintMat, true); mesh(g.parts, partsMaterial(), lod === 1); mesh(g.head, this.headMat); mesh(g.tail, this.tailMat); mesh(g.decal, decalMat);
    this.group.add(this.body);
    const s = g.shape;
    for (const front of [true, false]) for (const side of [1, -1]) {
      const st = new THREE.Group(), z = front ? s.axF : s.axR, hw = new Body(s).halfW(z);
      st.position.set(side * (hw - s.wheelW / 2 + (s.flare > 0.06 ? 0.04 : 0)), s.wheelR, z);
      const sp = new THREE.Mesh(side > 0 ? g.wheel : g.wheelL, partsMaterial()); sp.castShadow = opts.shadows;
      st.add(sp); this.group.add(st); this.wheels.push({ steer: st, spin: sp, front, side });
    }
  }

  /** steer in rad, travel in m Radumfang. */
  animate(steer: number, travel: number, roll: number, pitch: number, heave: number) {
    this.spinA = (this.spinA + travel / this.shape.wheelR) % (PI * 2);
    for (const w of this.wheels) { w.spin.rotation.x = this.spinA; if (w.front) w.steer.rotation.y = steer; }
    this.body.rotation.set(pitch, 0, roll); this.body.position.y = heave;
  }
  dispose() { this.group.removeFromParent(); this.paintMat.dispose(); this.headMat.dispose(); this.tailMat.dispose(); }
}
