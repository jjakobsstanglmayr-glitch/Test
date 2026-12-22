let quelle: () => number = Math.random

/** Für Tests: reproduzierbare Zufallsquelle setzen. */
export function setzeZufall(q: () => number) { quelle = q }
export function saat(n: number): () => number {
  let a = n >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const wuerfel = () => quelle()
export const chance = (p: number) => quelle() < p
export const zwischen = (a: number, b: number) => a + quelle() * (b - a)
export const ganz = (a: number, b: number) => Math.floor(zwischen(a, b + 1))
export const aus = <T,>(liste: readonly T[]): T => liste[Math.floor(quelle() * liste.length)]
export function gewichtet<T>(liste: readonly T[], gewicht: (t: T) => number): T {
  const summe = liste.reduce((x, t) => x + gewicht(t), 0)
  let r = quelle() * summe
  for (const t of liste) { r -= gewicht(t); if (r <= 0) return t }
  return liste[liste.length - 1]
}
