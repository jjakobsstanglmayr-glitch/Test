export interface ProxyMeta { scale: ([number, number, number] | null)[]; hides: boolean; kind: string; proc?: boolean; inflate?: number; relax?: number; neck?: [number, number, number] | null }
interface Manifest {
  arrays: Record<string, [string, number, number]>;
  targets: Record<string, number>;
  bones: { name: string; parent: string | null; verts: number[] }[];
  proxies: Record<string, ProxyMeta>;
}
export interface Target { ids: Uint16Array; d: Int16Array; scale: number }
const CTOR = { float32: Float32Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array } as const;

/** Zugriff auf das gepackte Binärformat aus tools/build_assets.py */
export class HumanData {
  private cache = new Map<string, Target>();
  constructor(readonly manifest: Manifest, private buf: ArrayBuffer) {}
  static async load(base: string, onProgress?: (f: number) => void) {
    const [m, r] = await Promise.all([fetch(`${base}/human.json`).then((x) => x.json()), fetch(`${base}/human.bin`)]);
    if (!r.ok || !r.body) throw new Error(`Modelldaten fehlen (${r.status})`);
    // Fortschritt gegen die bekannte unkomprimierte Größe messen
    const last = Object.values((m as Manifest).arrays).reduce((a, x) => Math.max(a, x[1]), 1);
    const chunks: Uint8Array[] = []; let n = 0;
    for (const rd = r.body.getReader(); ;) {
      const { done, value } = await rd.read(); if (done) break;
      chunks.push(value); n += value.length; onProgress?.(Math.min(1, n / last));
    }
    const all = new Uint8Array(n); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
    return new HumanData(m, all.buffer);
  }
  has(name: string) { return name in this.manifest.arrays; }
  private arr(name: string, type: keyof typeof CTOR) {
    const e = this.manifest.arrays[name]; if (!e) throw new Error(`Array fehlt: ${name}`);
    if (e[0] !== type) throw new Error(`${name}: ${e[0]} ≠ ${type}`);
    return new CTOR[type](this.buf, e[1], e[2]);
  }
  f32(n: string) { return this.arr(n, 'float32') as Float32Array; }
  u16(n: string) { return this.arr(n, 'uint16') as Uint16Array; }
  u8(n: string) { return this.arr(n, 'uint8') as Uint8Array; }
  target(name: string): Target {
    let t = this.cache.get(name);
    if (!t) {
      const scale = this.manifest.targets[name]; if (scale === undefined) throw new Error(`Morph-Target fehlt: ${name}`);
      t = { ids: this.u16(`t.i.${name}`), d: this.arr(`t.d.${name}`, 'int16') as Int16Array, scale };
      this.cache.set(name, t);
    }
    return t;
  }
}
