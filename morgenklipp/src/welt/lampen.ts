import * as THREE from 'three';
import { klemme } from '../kern/zufall';
import type { Lampe } from './bauplatz';

const ANZAHL = 6;

/** Feste Zahl echter Lichter, die immer an den nächstgelegenen Lampen stehen. */
export class Lampen {
  readonly gruppe = new THREE.Group();
  private lichter: THREE.PointLight[] = [];
  private naechste: { lampe: Lampe; d: number }[];
  private zeit = 0;

  constructor(lampen: Lampe[]) {
    this.naechste = lampen.map((lampe) => ({ lampe, d: 0 }));
    for (let i = 0; i < ANZAHL; i++) {
      const l = new THREE.PointLight(0xffb765, 0, 11, 1.6);
      this.lichter.push(l);
      this.gruppe.add(l);
    }
  }

  aktualisiere(dt: number, ort: THREE.Vector3): void {
    this.zeit += dt;
    for (const n of this.naechste) n.d = Math.hypot(n.lampe.x - ort.x, (n.lampe.y - ort.y) * 0.5, n.lampe.z - ort.z);
    this.naechste.sort((a, b) => a.d - b.d);
    // Die erste Lampe ohne Licht gibt vor, wo die übrigen ausgeblendet sein müssen.
    const grenze = this.naechste[ANZAHL]?.d ?? Infinity;
    this.lichter.forEach((licht, i) => {
      const n = this.naechste[i];
      if (!n) {
        licht.intensity = 0;
        return;
      }
      const { lampe, d } = n;
      const blende = klemme((Math.min(grenze, 30) - d) / 3, 0, 1);
      const flackern = lampe.flackert ? 1 + Math.sin(this.zeit * 11) * 0.08 + Math.sin(this.zeit * 17.3) * 0.07 : 1;
      licht.position.set(lampe.x, lampe.y, lampe.z);
      licht.color.setHex(lampe.farbe);
      licht.distance = lampe.reichweite;
      licht.intensity = lampe.staerke * blende * flackern;
    });
  }
}
