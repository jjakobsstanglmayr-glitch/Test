import * as THREE from 'three';
import { klemme, naehere } from './kern/zufall';
import type { Welt } from './welt/welt';

/** Schwebt hinter der Figur und weicht Wänden und Hängen aus. */
export class Verfolgerkamera {
  readonly objekt = new THREE.PerspectiveCamera(60, 1, 0.12, 2400);
  gier: number;
  nick = 0.16;
  private wunsch = 4;
  private abstand = 4;
  private hoehe = 1.5;
  private ziel = new THREE.Vector3();
  private richtung = new THREE.Vector3();

  constructor(private welt: Welt, blick: number) {
    this.gier = blick;
  }

  drehe(dx: number, dy: number, zoom: number): void {
    this.gier -= dx;
    this.nick = klemme(this.nick + dy, -1.1, 1.25);
    this.wunsch = klemme(this.wunsch + zoom * 0.5, 1.8, 8);
  }

  /** Vorwärtsrichtung auf dem Boden */
  get vorn(): { x: number; z: number } {
    return { x: Math.sin(this.gier), z: Math.cos(this.gier) };
  }

  /** Liefert den Abstand zur Figur, damit sie aus nächster Nähe ausgeblendet werden kann. */
  aktualisiere(dt: number, x: number, y: number, z: number, augen: number, innen: boolean, sofort = false): number {
    this.hoehe = sofort ? augen : naehere(this.hoehe, augen, 7, dt);
    const c = Math.cos(this.nick);
    const r = this.richtung.set(-Math.sin(this.gier) * c, Math.sin(this.nick), -Math.cos(this.gier) * c);
    // Leicht über die Schulter
    this.ziel.set(x, y + this.hoehe, z);
    const wunsch = innen ? Math.min(this.wunsch, 5) * 0.85 : this.wunsch;
    let frei = this.welt.physik.freieStrecke(this.ziel.x, this.ziel.y, this.ziel.z, r.x, r.y, r.z, wunsch, 0.2);
    for (let d = 0.4; d < frei; d += 0.25) {
      if (this.ziel.y + r.y * d < this.welt.gelaende.hoehe(this.ziel.x + r.x * d, this.ziel.z + r.z * d) + 0.22) {
        frei = d - 0.25;
        break;
      }
    }
    frei = Math.max(0.25, frei);
    this.abstand = sofort || frei < this.abstand ? frei : naehere(this.abstand, frei, 5, dt);
    this.objekt.position.copy(this.ziel).addScaledVector(r, this.abstand);
    this.objekt.lookAt(this.ziel);
    return this.abstand;
  }
}
