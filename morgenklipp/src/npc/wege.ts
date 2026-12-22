import { WEGE } from '../daten/orte';
import { RAEUME, VERBINDUNGEN } from '../daten/raeume';
import { ankunft, raumBei, raummitte } from '../welt/raeume';

export interface Knoten { id: string; x: number; z: number; raum: string; kanten: { zu: Knoten; laenge: number; portal?: string }[] }

/** Wegpunkte in Burg und Dorf. Verbindungen stehen darunter. */
const PUNKTE: Record<string, [number, number]> = {
  hofN: [0, -9.5], hofW: [-6, 0], hofO: [6, 3.2], hofS: [0, 9.5], hofTuer: [0, -16], gangM: [0, -21], gangW: [-20.5, -21], gangO: [21.5, -21],
  saalGang: [27, -21], saalNN: [33, -19.4], saalN: [33, -6.5], saalM: [33, 6], saalW: [26.8, 6], hofSaal: [22, 6],
  kuecheW: [28.4, -21.4], kuecheH: [29.3, -23.7], kuecheM: [35.4, -23.7],
  torI: [0, 15.4], torA: [0, 21], terrW: [-21, 0], terrA: [-27, 0], terrM: [-33, 0], hofNO: [6, -5.5],
  dorfW: [76, 140.7], dorfN: [84, 138.6], dorfO: [93.4, 141], dorfSO: [92.4, 148.4], stegA: [88, 153], stegE: [88, 172],
};
const LINIEN: string[][] = [
  ['hofTuer', 'hofN', 'hofW', 'hofS', 'hofO', 'hofNO', 'hofN'], ['hofTuer', 'gangM'], ['gangW', 'gangM', 'gangO', 'saalGang', 'saalNN', 'saalN', 'saalM', 'saalW', 'hofSaal', 'hofO'],
  ['saalGang', 'kuecheW', 'kuecheH', 'kuecheM'], ['hofS', 'torI', 'torA'], ['hofW', 'terrW', 'terrA', 'terrM'], ['dorfW', 'dorfN', 'dorfO', 'dorfSO', 'stegA', 'stegE'],
];

export class Wegenetz {
  readonly knoten = new Map<string, Knoten>();

  constructor() {
    for (const [id, [x, z]] of Object.entries(PUNKTE)) this.neu(id, x, z, 'insel');
    for (const l of LINIEN) for (let i = 1; i < l.length; i++) this.verbinde(l[i - 1], l[i]);
    WEGE.forEach((linie, w) => {
      linie.forEach(([x, z], i) => {
        if (w === 0 && i === 0) return;
        this.neu(`weg${w}_${i}`, x, z, 'insel');
        if (this.knoten.has(`weg${w}_${i - 1}`)) this.verbinde(`weg${w}_${i - 1}`, `weg${w}_${i}`);
      });
    });
    this.verbinde('torA', 'weg0_1');
    this.verbinde('weg1_0', 'torA');
    this.verbinde('weg2_0', 'weg0_1');
    this.verbinde('weg3_0', 'weg0_6');
    this.verbinde(`weg0_${WEGE[0].length - 1}`, 'dorfW');
    for (const r of RAEUME) {
      const m = raummitte(r.id);
      this.neu(`${r.id}`, m.x + r.plaetze.mitte[0], m.z + r.plaetze.mitte[1], r.id);
    }
    for (const v of VERBINDUNGEN) {
      const [a, b] = [v.a, v.b].map((e, i) => {
        const p = ankunft(e);
        const k = this.neu(`${v.id}:${i ? 'b' : 'a'}`, p.x, p.z, p.raum);
        if (p.raum !== 'insel') this.verbinde(p.raum, k.id);
        else if (!v.geheim) this.verbinde(this.naechster(p.x, p.z, 'insel', k)!.id, k.id);
        return k;
      });
      a.kanten.push({ zu: b, laenge: 1, portal: v.id });
      b.kanten.push({ zu: a, laenge: 1, portal: v.id });
    }
  }

  private neu(id: string, x: number, z: number, raum: string): Knoten {
    const k: Knoten = { id, x, z, raum, kanten: [] };
    this.knoten.set(id, k);
    return k;
  }

  private verbinde(a: string, b: string): void {
    const ka = this.knoten.get(a)!;
    const kb = this.knoten.get(b)!;
    const laenge = Math.hypot(ka.x - kb.x, ka.z - kb.z);
    ka.kanten.push({ zu: kb, laenge });
    kb.kanten.push({ zu: ka, laenge });
  }

  naechster(x: number, z: number, raum: string, ausser?: Knoten): Knoten | undefined {
    let best: Knoten | undefined;
    let d = Infinity;
    for (const k of this.knoten.values()) {
      // Enden von Geheimgängen hängen nicht am Wegenetz der Insel.
      if (k.raum !== raum || k === ausser || !k.kanten.some((e) => !e.portal)) continue;
      const e = Math.hypot(k.x - x, k.z - z);
      if (e < d) {
        d = e;
        best = k;
      }
    }
    return best;
  }

  /** Kürzester Weg. Geheimgänge zählen nur, wenn sie in `offen` stehen. */
  weg(von: { x: number; z: number }, nach: { x: number; z: number }, offen: ReadonlySet<string> = OHNE): Knoten[] {
    const ra = raumBei(von.x, von.z)?.id ?? 'insel';
    const rb = raumBei(nach.x, nach.z)?.id ?? 'insel';
    const start = this.naechster(von.x, von.z, ra);
    const ziel = this.naechster(nach.x, nach.z, rb);
    if (!start || !ziel) return [];
    const dist = new Map<Knoten, number>([[start, 0]]);
    const vor = new Map<Knoten, Knoten>();
    const rand = new Set([start]);
    while (rand.size) {
      let k!: Knoten;
      let d = Infinity;
      for (const r of rand) if (dist.get(r)! < d) d = dist.get((k = r))!;
      rand.delete(k);
      if (k === ziel) break;
      for (const e of k.kanten) {
        if (e.portal && GEHEIM.has(e.portal) && !offen.has(e.portal)) continue;
        const n = d + e.laenge;
        if (n < (dist.get(e.zu) ?? Infinity)) {
          dist.set(e.zu, n);
          vor.set(e.zu, k);
          rand.add(e.zu);
        }
      }
    }
    if (!dist.has(ziel)) return [];
    const weg = [ziel];
    while (weg[0] !== start) weg.unshift(vor.get(weg[0])!);
    // Nicht erst zum nächsten Knoten zurücklaufen, wenn der Weg ohnehin weiterführt
    if (weg.length > 1 && weg[0].raum === weg[1].raum && Math.hypot(von.x - weg[1].x, von.z - weg[1].z) < Math.hypot(weg[0].x - weg[1].x, weg[0].z - weg[1].z)) weg.shift();
    return weg;
  }
}
const OHNE: ReadonlySet<string> = new Set();
const GEHEIM = new Set(VERBINDUNGEN.filter((v) => v.geheim).map((v) => v.id));

export interface Platz { x: number; z: number; blick: number; raum: string }
/** Benannte Plätze im Freien und in der Burg. */
const FREIE_PLAETZE: Record<string, [number, number, number]> = {
  hof_brunnen: [3.4, 2, -120], hof_bank1: [8.87, -7.6, -52], hof_bank2: [-8.87, 7.6, 128], hof_uebung: [-13, 0.5, 90], hof_nord: [3.4, -14, 160],
  terrasse1: [-34.8, -4, -90], terrasse2: [-34.6, 1.8, -90], waldrand: [-34, 38.6, 200], gehege_zaun: [-56.4, 50.5, -90], gehege_zaun2: [-56.4, 57, -90],
  steg: [88, 169, 90], steg2: [88, 174, 90], saal_theke: [37.6, -21, 180], kueche: [36.4, -23.7, 0], hof_abends: [-3.6, 2.6, 130],
};
export function platz(id: string, saalplaetze: Platz[]): Platz {
  if (id.startsWith('saal.')) return saalplaetze[Number(id.slice(5)) % saalplaetze.length];
  const f = FREIE_PLAETZE[id];
  if (f) return { x: f[0], z: f[1], blick: (f[2] * Math.PI) / 180, raum: 'insel' };
  const [raum, name] = id.split('.');
  const p = RAEUME.find((r) => r.id === raum)?.plaetze[name];
  if (!p) throw new Error(`Unbekannter Platz: ${id}`);
  const m = raummitte(raum);
  return { x: m.x + p[0], z: m.z + p[1], blick: (p[2] * Math.PI) / 180, raum };
}
