export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const clamp01 = (v: number) => clamp(v, 0, 1);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Bildraten-unabhängige exponentielle Annäherung. */
export const damp = (a: number, b: number, rate: number, dt: number) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const wrapAngle = (a: number) => {
  a = (a + Math.PI) % (Math.PI * 2);
  return a < 0 ? a + Math.PI : a - Math.PI;
};
export const mod = (a: number, n: number) => ((a % n) + n) % n;
/** Kürzeste vorzeichenbehaftete Distanz a→b auf einem Ring der Länge n. */
export const ringDelta = (a: number, b: number, n: number) => {
  const d = mod(b - a, n);
  return d > n / 2 ? d - n : d;
};

export type Rng = () => number;
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (x: number, y: number) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Value-Noise 0..1. Mit `period` nahtlos kachelbar. */
export function noise2(x: number, y: number, period = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  let xf = x - xi, yf = y - yi;
  xf = xf * xf * (3 - 2 * xf);
  yf = yf * yf * (3 - 2 * yf);
  const p = (v: number) => (period ? mod(v, period) : v);
  const x0 = p(xi), x1 = p(xi + 1), y0 = p(yi), y1 = p(yi + 1);
  return lerp(lerp(hash(x0, y0), hash(x1, y0), xf), lerp(hash(x0, y1), hash(x1, y1), xf), yf);
}
export function fbm(x: number, y: number, oct = 4, period = 0): number {
  let a = 0.5, s = 0, n = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise2(x, y, period);
    n += a;
    a *= 0.5; x *= 2; y *= 2; period *= 2;
  }
  return s / n;
}
