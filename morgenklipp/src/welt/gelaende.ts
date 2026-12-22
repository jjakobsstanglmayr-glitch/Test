import * as THREE from 'three';
import { FARBE } from '../daten/farben';
import { WEGE } from '../daten/orte';
import { klemme, mehrfachrauschen, mische, rauschen, weich } from '../kern/zufall';
import type { Gelaendehoehe } from '../physik/kollision';
import { MATERIAL } from './material';

export const MEERESHOEHE = -24;
export const INSELMITTE = { x: 0, z: 50 };

const RASTER = 3;
const FELDER = 140;
const HALB = (RASTER * FELDER) / 2;
/** Entfernung der Küste von der Inselmitte, im Kreis ab Osten über Süden. */
const KUESTE = [92, 122, 166, 170, 162, 152, 150, 142, 134, 124, 120, 104];

/** Abstand zur Küstenlinie, positiv auf dem Land. */
function kuestenabstand(x: number, z: number): number {
  const dx = x - INSELMITTE.x;
  const dz = z - INSELMITTE.z;
  const w = ((Math.atan2(dz, dx) / (Math.PI * 2) + 1) % 1) * KUESTE.length;
  const i = Math.floor(w);
  const t = w - i;
  const r = mische(KUESTE[i % KUESTE.length], KUESTE[(i + 1) % KUESTE.length], t * t * (3 - 2 * t));
  return r - Math.hypot(dx, dz) + mehrfachrauschen(x / 26, z / 26) * 16;
}

/** 1 auf dem ebenen Baugrund der Akademie, fällt nach außen auf 0. */
export function baugrund(x: number, z: number): number {
  const dx = Math.max(-42 - x, x - 48, 0);
  const dz = Math.max(-52 - z, z - 24, 0);
  return 1 - weich(0, 20, Math.hypot(dx, dz));
}

/** Ebene Flächen für Gebäude im Umland: x, z, Radius, Höhe */
export const EBENEN: [number, number, number, number][] = [
  [35, 34, 13, 0], [-52, 42, 8, 0.6], [-66, 54, 12, 0.6], [84, 143, 21, MEERESHOEHE + 2.6], [-26, 158, 10, MEERESHOEHE + 2.6],
];
const abstandZuEbene = (x: number, z: number) => Math.min(...EBENEN.map(([ex, ez, r]) => Math.hypot(x - ex, z - ez) - r));
/** Bauplätze und Wege, auf denen nichts wachsen soll. */
export const freizuhalten = (x: number, z: number) => abstandZuEbene(x, z) < 1 || (Math.abs(x - 88) < 3 && z > 150 && z < 184) || abstandZumWeg(x, z) < 2.6;

export function abstandZumWeg(x: number, z: number): number {
  let best = Infinity;
  for (const linie of WEGE) for (let i = 1; i < linie.length; i++) {
    const [ax, az] = linie[i - 1];
    const [bx, bz] = linie[i];
    const lx = bx - ax;
    const lz = bz - az;
    const t = klemme(((x - ax) * lx + (z - az) * lz) / (lx * lx + lz * lz), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - lx * t, z - az - lz * t));
  }
  return best;
}

function rechneHoehe(x: number, z: number): number {
  const d = kuestenabstand(x, z);
  const eben = baugrund(x, z);
  const weg = 1 - weich(2, 9, abstandZumWeg(x, z));
  const suedlich = weich(62, 162, z + rauschen(x / 40, z / 40) * 8);
  let land = mische(0, MEERESHOEHE + 2.2, suedlich);
  const huegel = mehrfachrauschen(x / 38, z / 38) * 7 + 7 * Math.exp(-((x + 92) ** 2 + (z - 30) ** 2) / 1500);
  land += huegel * (1 - eben) * (1 - weg * 0.75) * (1 - suedlich * 0.8);
  const breite = mische(11, 34, suedlich);
  const zacken = rauschen(x / 7, z / 7) * 3 * (1 - suedlich);
  const t = klemme((d + zacken) / breite, 0, 1);
  let hoehe = mische(MEERESHOEHE - 9, land, suedlich > 0.6 ? weich(0, 1, t) : 1 - (1 - t) ** 2.2);
  for (const [ex, ez, r, h] of EBENEN) hoehe = mische(hoehe, h, 1 - weich(r, r + 10, Math.hypot(x - ex, z - ez)));
  return hoehe;
}

export class Gelaende implements Gelaendehoehe {
  private hoehen = new Float32Array((FELDER + 1) ** 2);

  constructor() {
    for (let k = 0; k <= FELDER; k++) {
      for (let i = 0; i <= FELDER; i++) {
        this.hoehen[k * (FELDER + 1) + i] = rechneHoehe(i * RASTER - HALB + INSELMITTE.x, k * RASTER - HALB + INSELMITTE.z);
      }
    }
  }

  private wert(i: number, k: number): number {
    return this.hoehen[klemme(k, 0, FELDER) * (FELDER + 1) + klemme(i, 0, FELDER)];
  }

  /** Genau die Höhe des sichtbaren Dreiecks an dieser Stelle. */
  hoehe(x: number, z: number): number {
    const gx = (x - INSELMITTE.x + HALB) / RASTER;
    const gz = (z - INSELMITTE.z + HALB) / RASTER;
    const i = Math.floor(gx);
    const k = Math.floor(gz);
    const u = gx - i;
    const v = gz - k;
    const b = this.wert(i + 1, k);
    const c = this.wert(i, k + 1);
    if (u + v < 1) {
      const a = this.wert(i, k);
      return a + u * (b - a) + v * (c - a);
    }
    const d = this.wert(i + 1, k + 1);
    return d + (1 - u) * (c - d) + (1 - v) * (b - d);
  }

  /** Gefälle als Höhenänderung je Meter, zeigt bergauf. */
  gefaelle(x: number, z: number): { x: number; z: number; staerke: number } {
    const e = 0.6;
    const gx = (this.hoehe(x + e, z) - this.hoehe(x - e, z)) / (2 * e);
    const gz = (this.hoehe(x, z + e) - this.hoehe(x, z - e)) / (2 * e);
    return { x: gx, z: gz, staerke: Math.hypot(gx, gz) };
  }

  baue(): THREE.Group {
    const gruppe = new THREE.Group();
    const teil = 35;
    const f = new THREE.Color();
    const n = new THREE.Vector3();
    const u = new THREE.Vector3();
    const w = new THREE.Vector3();
    const ecke = (i: number, k: number) =>
      new THREE.Vector3(i * RASTER - HALB + INSELMITTE.x, this.wert(i, k), k * RASTER - HALB + INSELMITTE.z);
    for (let tk = 0; tk < FELDER; tk += teil) {
      for (let ti = 0; ti < FELDER; ti += teil) {
        const pos: number[] = [];
        const farben: number[] = [];
        for (let k = tk; k < tk + teil; k++) {
          for (let i = ti; i < ti + teil; i++) {
            const a = ecke(i, k);
            const b = ecke(i + 1, k);
            const c = ecke(i, k + 1);
            const d = ecke(i + 1, k + 1);
            for (const [p, q, r] of [[a, c, b], [b, c, d]]) {
              if (Math.max(p.y, q.y, r.y) < MEERESHOEHE - 5) continue;
              n.crossVectors(u.subVectors(q, p), w.subVectors(r, p)).normalize();
              const mx = (p.x + q.x + r.x) / 3;
              const my = (p.y + q.y + r.y) / 3;
              const mz = (p.z + q.z + r.z) / 3;
              this.farbe(f, mx, my, mz, n.y);
              for (const e of [p, q, r]) {
                pos.push(e.x, e.y, e.z);
                farben.push(f.r, f.g, f.b);
              }
            }
          }
        }
        if (!pos.length) continue;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(farben, 3));
        g.computeVertexNormals();
        const netz = new THREE.Mesh(g, MATERIAL.aussen);
        netz.receiveShadow = true;
        netz.castShadow = true;
        netz.matrixAutoUpdate = false;
        gruppe.add(netz);
      }
    }
    return gruppe;
  }

  private farbe(f: THREE.Color, x: number, y: number, z: number, steil: number): void {
    const r = rauschen(x / 11, z / 11);
    const fein = rauschen(x * 1.7, z * 1.7);
    if (steil < 0.72) f.set(FARBE.fels).lerp(HILF.set(FARBE.felsDunkel), 0.5 + fein * 0.5);
    else if (y < MEERESHOEHE + 3.4 + r) f.set(FARBE.sand);
    else {
      f.set(FARBE.gras).lerp(HILF.set(r > 0 ? FARBE.grasHell : FARBE.grasDunkel), Math.abs(r) * 0.9);
      if (steil < 0.84) f.lerp(HILF.set(FARBE.fels), 0.4);
    }
    if (abstandZumWeg(x, z) < 2.4 && steil > 0.72) f.lerp(HILF.set(FARBE.erde), 0.75);
    f.multiplyScalar(1 + fein * 0.07);
  }
}
const HILF = new THREE.Color();
