import * as THREE from 'three';
import { FARBE } from '../daten/farben';
import { KLIPPENWEG, ortBei, WEGE } from '../daten/orte';
import { zufallsquelle } from '../kern/zufall';
import { Physikwelt } from '../physik/kollision';
import { baueHof, hoflaterne } from './akademie/hof';
import { baueKlangsaal } from './akademie/klangsaal';
import { baueRunengang } from './akademie/runengang';
import { baueTuerme } from './akademie/tuerme';
import { Baukasten } from './baukasten';
import { Bauplatz, type Interaktion, type Sitzplatz } from './bauplatz';
import { Gelaende, MEERESHOEHE } from './gelaende';
import { Lampen } from './lampen';
import { MATERIAL } from './material';
import { Magie } from './magie';
import { bauePflanzen, pflanzenSichtweite } from './pflanzen';
import { raumplan, type Moebelart } from '../daten/raeume';
import { WANDLUNGEN } from '../daten/quests';
import { stelleAuf } from './moebel';
import { baueRaeume, raummitte } from './raeume';
import type { Tuer } from './tuer';
import { baueUmland } from './umland';
import { baueWesen, type Wesen } from './wesen';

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
  private raumgruppen: Map<string, THREE.Group>;
  /** Alles, was nur auf der Insel zu sehen ist */
  private insel = new THREE.Group();
  readonly wesen: Wesen;
  raum = 'insel';
  private wandlungen = new Map<string, THREE.Group>();
  readonly sitze: Sitzplatz[];
  /** Betten, `blick` zeigt vom Kopfende zum Fußende */
  readonly liegen: { x: number; z: number; blick: number }[];

  constructor() {
    const p = new Bauplatz(this.physik);
    baueRunengang(p);
    baueKlangsaal(p);
    baueHof(p, this.gelaende);
    this.strahl = baueTuerme(p);
    this.baueKlippenweg(p);
    this.baueKristallwald(p);
    baueUmland(p, this.gelaende);
    const raeume = baueRaeume(this.physik);
    this.raumgruppen = raeume.gruppen;
    this.baueWandlungen();
    this.interaktionen = [...p.interaktionen, ...raeume.interaktionen];
    this.tueren = p.tueren;
    this.sitze = this.interaktionen.flatMap((i) => (i.handlung.art === 'sitzen' ? [i.handlung.platz] : []));
    this.liegen = raeume.liegen;
    this.magie = new Magie([...p.kristalle, ...raeume.kristalle]);
    this.lampen = new Lampen([...p.lampen, ...raeume.lampen]);
    this.pflanzen = bauePflanzen(this.gelaende, this.physik);
    this.wesen = baueWesen(this.gelaende);
    this.insel.add(this.gelaende.baue(), p.baue(), this.pflanzen, this.strahl, this.baueSchaeren(), this.wesen.gruppe);
    this.gruppe.add(this.insel, this.lampen.gruppe, this.magie.gruppe, ...this.raumgruppen.values());
  }

  /** Stellt den Wandelraum auf die laufende Aufgabe um. */
  wandle(id: string): void {
    for (const [name, g] of this.wandlungen) g.visible = name === id;
  }

  private baueWandlungen(): void {
    const plan = raumplan('wandelraum')!;
    const m = raummitte('wandelraum');
    for (const [id, w] of Object.entries(WANDLUNGEN)) {
      // Eigene, leere Physik: Die Erscheinungen sind nicht ganz fest.
      const p = new Bauplatz(new Physikwelt(this.gelaende));
      const art = w.moebel as Moebelart;
      for (const [x, z, d] of [[-4.6, -2.4, 60], [4.6, -2.4, -60], [-4.6, 2.6, 110], [4.6, 2.6, -110], [-2.4, -5.4, 0], [2.4, -5.4, 0]]) stelleAuf(p, plan, [art, x, z, d], m.x, 0, m.z);
      p.glueh.ring(m.x, 0.03, m.z, 3.4, 0.04, w.farbe, { rx: Math.PI / 2 }, 40);
      p.glueh.ring(m.x, 0.03, m.z, 5.6, 0.03, w.farbe, { rx: Math.PI / 2 }, 48);
      const g = p.baue();
      g.visible = false;
      this.wandlungen.set(id, g);
      this.raumgruppen.get('wandelraum')!.add(g);
    }
  }

  istInnen(x: number, z: number): boolean {
    return ortBei(x, 0.2, z).innen;
  }

  /** Zeigt nur den Raum, in dem die Figur gerade ist. */
  zeigeRaum(id: string): void {
    this.raum = id;
    this.insel.visible = id === 'insel';
    for (const [name, g] of this.raumgruppen) g.visible = name === id;
  }

  private baueKlippenweg(p: Bauplatz): void {
    WEGE.forEach((linie, i) => this.baueWeg(p, linie, i));
  }

  private baueWeg(p: Bauplatz, linie: [number, number][], nr: number): void {
    const kurve = new THREE.CatmullRomCurve3(linie.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const z01 = zufallsquelle(9 + nr);
    const n = Math.floor(kurve.getLength() / 1.05);
    for (let i = nr ? 1 : 3; i < n - 1; i++) {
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
    if (this.raum !== 'insel') {
      this.magie.aktualisiere(dt, figur, false);
      return;
    }
    this.wesen.aktualisiere(dt);
    this.magie.aktualisiere(dt, figur, true);
    this.strahl.rotation.y += dt * 0.35;
    pflanzenSichtweite(this.pflanzen, kamera);
  }
}
