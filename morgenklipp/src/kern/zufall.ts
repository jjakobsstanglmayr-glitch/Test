/** Reproduzierbarer Zufall: Die Insel sieht bei jedem Start gleich aus. */
export function zufallsquelle(saat: number): () => number {
  let s = saat >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gitterwert(x: number, z: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Weiches Rauschen zwischen -1 und 1. */
export function rauschen(x: number, z: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const fx = x - xi;
  const fz = z - zi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = gitterwert(xi, zi) * (1 - u) + gitterwert(xi + 1, zi) * u;
  const b = gitterwert(xi, zi + 1) * (1 - u) + gitterwert(xi + 1, zi + 1) * u;
  return (a * (1 - v) + b * v) * 2 - 1;
}

export function mehrfachrauschen(x: number, z: number, lagen = 3): number {
  let summe = 0;
  let staerke = 0.5;
  for (let i = 0; i < lagen; i++) {
    summe += rauschen(x, z) * staerke;
    x = x * 2.03 + 17.1;
    z = z * 2.03 - 9.4;
    staerke *= 0.5;
  }
  return summe;
}

export const klemme = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const mische = (a: number, b: number, t: number) => a + (b - a) * t;
export function weich(von: number, bis: number, v: number): number {
  const t = klemme((v - von) / (bis - von), 0, 1);
  return t * t * (3 - 2 * t);
}
/** Bildratenunabhängige Annäherung. */
export const naehere = (a: number, b: number, tempo: number, dt: number) =>
  a + (b - a) * (1 - Math.exp(-tempo * dt));
export function winkelDifferenz(von: number, bis: number): number {
  let d = (bis - von) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
