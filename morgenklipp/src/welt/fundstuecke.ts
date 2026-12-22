import * as THREE from 'three';
import type { Fund } from '../ablauf/quests';
import { GEGENSTAENDE } from '../daten/gegenstaende';
import type { Welt } from './welt';

const FORM = new THREE.OctahedronGeometry(0.2);
const RING = new THREE.TorusGeometry(0.42, 0.02, 4, 24).rotateX(Math.PI / 2);

/** Leuchtende Fundsachen in der Landschaft. */
export class Fundstuecke {
  readonly gruppe = new THREE.Group();
  liste: (Fund & { y: number; netz: THREE.Group })[] = [];
  private zeit = 0;

  constructor(private welt: Welt) {}

  setze(funde: Fund[]): void {
    for (const f of this.liste) {
      if (!funde.some((n) => n.schluessel === f.schluessel)) {
        f.netz.removeFromParent();
        for (const k of f.netz.children as THREE.Mesh[]) (k.material as THREE.Material).dispose();
      }
    }
    this.liste = funde.map((f) => this.liste.find((a) => a.schluessel === f.schluessel) ?? this.baue(f));
  }

  private baue(f: Fund): Fund & { y: number; netz: THREE.Group } {
    const netz = new THREE.Group();
    const farbe = GEGENSTAENDE[f.ding].farbe;
    const kern = new THREE.Mesh(FORM, new THREE.MeshBasicMaterial({ color: farbe }));
    kern.scale.setScalar(f.quest ? 1.5 : 0.9);
    netz.add(kern, new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.6 })));
    const y = this.welt.physik.boden(f.x, f.z, this.welt.gelaende.hoehe(f.x, f.z) + 0.6).y;
    netz.position.set(f.x, y, f.z);
    this.gruppe.add(netz);
    return { ...f, y, netz };
  }

  aktualisiere(dt: number, sichtbar: boolean): void {
    this.gruppe.visible = sichtbar;
    if (!sichtbar) return;
    this.zeit += dt;
    this.liste.forEach((f, i) => {
      const [kern, ring] = f.netz.children;
      kern.position.y = 0.65 + Math.sin(this.zeit * 2 + i) * 0.1;
      kern.rotation.y = this.zeit * 1.5;
      ring.position.y = 0.08;
      ring.scale.setScalar(0.8 + ((this.zeit * 0.6 + i * 0.3) % 1) * 0.6);
    });
  }
}
