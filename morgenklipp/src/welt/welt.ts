import * as THREE from 'three';
import { FARBE } from '../daten/farben';
import { KLIPPENWEG } from '../daten/orte';
import { zufallsquelle } from '../kern/zufall';
import { Physikwelt } from '../physik/kollision';
import { baueHof, hoflaterne } from './akademie/hof';
import { baueKlangsaal } from './akademie/klangsaal';
import { baueRunengang } from './akademie/runengang';
import { baueTuerme } from './akademie/tuerme';
import { Baukasten } from './baukasten';
import { Bauplatz, type Interaktion } from './bauplatz';
import { Gelaende, MEERESHOEHE } from './gelaende';
import { Lampen } from './lampen';
import { MATERIAL } from './material';
import { Magie } from './magie';
import { bauePflanzen, pflanzenSichtweite } from './pflanzen';
import type { Tuer } from './tuer';

/** Die ganze Insel. Kommt ohne Browser aus, damit Tests sie begehen können. */
export class Welt {
  readonly gruppe = new THREE.Group();
  readonly gelaende = new Gelaende();
  readonly physik = new Physikwelt(this.gelaende);
  readonly interaktionen: Interaktion[];
  readonly tueren: Tuer[];
  readonly magie: Magie;
  private lampen: Lampen;
  private pflanzen: THREE.Group;
  private strahl: THREE.Group;

  constructor() {
    const p = new Bauplatz(this.physik);
    baueRunengang(p);
    baueKlangsaal(p);
    baueHof(p, this.gelaende);
    this.strahl = baueTuerme(p);
    this.baueKlippenweg(p);
    this.baueKristallwald(p);
    this.interaktionen = p.interaktionen;
    this.tueren = p.tueren;
    this.magie = new Magie(p.kristalle);
    this.lampen = new Lampen(p.lampen);
    this.pflanzen = bauePflanzen(this.gelaende, this.physik);
    this.gruppe.add(this.gelaende.baue(), p.baue(), this.pflanzen, this.lampen.gruppe, this.strahl, this.baueSchaeren(), this.magie.gruppe);
  }

  private baueKlippenweg(p: Bauplatz): void {
    const kurve = new THREE.CatmullRomCurve3(KLIPPENWEG.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const z01 = zufallsquelle(9);
    const n = Math.floor(kurve.getLength() / 1.05);
    for (let i = 3; i < n - 6; i++) {
      const o = kurve.getPointAt(i / n);
      const t = kurve.getTangentAt(i / n);
      for (const v of [-1, 1]) {
        if (z01() < 0.12) continue;
        const x = o.x - t.z * v * 0.62 + (z01() - 0.5) * 0.3;
        const z = o.z + t.x * v * 0.62 + (z01() - 0.5) * 0.3;
        const g = this.gelaende.gefaelle(x, z);
        p.aussen.quader(x, this.gelaende.hoehe(x, z) - 0.03, z, 0.85 + z01() * 0.3, 0.16, 0.75 + z01() * 0.25, z01() < 0.5 ? 0xb3a283 : FARBE.sandstein, {
          rx: -Math.atan(g.z), rz: Math.atan(g.x),
        });
      }
      if (i % 13 === 6) {
        const v = i % 2 ? 1 : -1;
        const x = o.x - t.z * v * 2.5;
        const z = o.z + t.x * v * 2.5;
        hoflaterne(p, x, z, this.gelaende.hoehe(x, z));
      }
    }
  }

  /** Leuchtende Kristalle und Pilzringe im Wald und am Wegrand. */
  private baueKristallwald(p: Bauplatz): void {
    const z01 = zufallsquelle(17);
    for (let i = 0; i < 90; i++) {
      const amWeg = i < 26;
      const [wx, wz] = KLIPPENWEG[1 + Math.floor(z01() * (KLIPPENWEG.length - 2))];
      const w = z01() * Math.PI * 2;
      const x = amWeg ? wx + Math.cos(w) * (4 + z01() * 6) : -45 - z01() * 80;
      const z = amWeg ? wz + Math.sin(w) * (4 + z01() * 6) : -5 + z01() * 110;
      const y = this.gelaende.hoehe(x, z);
      if (y < MEERESHOEHE + 3 || this.gelaende.gefaelle(x, z).staerke > 0.6) continue;
      if (i % 3) {
        p.kristallgruppe(x, y, z, 0.7 + z01() * 1.1, i);
        continue;
      }
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const px = x + Math.cos(a) * 0.8;
        const pz = z + Math.sin(a) * 0.8;
        const py = this.gelaende.hoehe(px, pz);
        const h = 0.22 + (k % 3) * 0.09;
        p.aussen.zylinder(px, py - 0.05, pz, 0.04, 0.035, h, FARBE.creme, 5);
        p.glueh.zylinder(px, py + h - 0.06, pz, 0.16, 0.03, 0.13, k % 2 ? 0x8ff0dc : 0xc79bff, 7);
      }
    }
  }

  /** Felsinseln vor der Küste. */
  private baueSchaeren(): THREE.Mesh {
    const b = new Baukasten(61, 0.1);
    const z01 = zufallsquelle(61);
    for (let i = 0; i < 16; i++) {
      const w = (i / 16) * Math.PI * 2 + z01() * 0.3;
      const r = 215 + z01() * 260;
      const g = 9 + z01() * 15;
      const x = Math.cos(w) * r;
      const z = 50 + Math.sin(w) * r;
      b.zylinder(x, MEERESHOEHE - 6, z, g, g * 0.45, g * (0.9 + z01()), FARBE.felsDunkel, 7, { ry: z01() * 6, rx: (z01() - 0.5) * 0.3 });
      b.zylinder(x + g * 0.7, MEERESHOEHE - 6, z + g * 0.5, g * 0.6, g * 0.2, g * 0.9, FARBE.fels, 6);
    }
    return b.baue(MATERIAL.aussen, false, false);
  }

  aktualisiere(dt: number, figur: THREE.Vector3, kamera: THREE.Vector3): void {
    for (const t of this.tueren) t.aktualisiere(dt);
    this.lampen.aktualisiere(dt, figur);
    this.magie.aktualisiere(dt, figur);
    this.strahl.rotation.y += dt * 0.35;
    pflanzenSichtweite(this.pflanzen, kamera);
  }
}
