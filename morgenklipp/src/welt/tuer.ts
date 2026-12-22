import * as THREE from 'three';
import { FARBE } from '../daten/farben';
import { BETRACHTEN } from '../daten/texte';
import { naehere } from '../kern/zufall';
import type { Koerper, Physikwelt } from '../physik/kollision';
import { Baukasten } from './baukasten';
import { MATERIAL } from './material';

interface Fluegel { gelenk: THREE.Group; seite: number }

/** Zweiflügelige Tür. Sie schwingt immer von der Figur weg. */
export class Tuer {
  readonly gruppe = new THREE.Group();
  readonly verschlossen?: { name: string; text: string };
  offen = false;
  private fluegel: Fluegel[] = [];
  private winkel = 0;
  private ziel = 0;
  private koerper: Koerper;

  /** `achse` ist die Richtung, in der die Wand verläuft. */
  constructor(
    physik: Physikwelt, readonly x: number, readonly y: number, readonly z: number,
    private achse: 'x' | 'z', breite: number, hoehe: number, schlossText?: keyof typeof BETRACHTEN,
  ) {
    if (schlossText) this.verschlossen = BETRACHTEN[schlossText];
    this.gruppe.position.set(x, y, z);
    this.gruppe.rotation.y = achse === 'x' ? 0 : Math.PI / 2;
    const halb = breite / 2;
    for (const seite of [-1, 1]) {
      const b = new Baukasten(7 + seite, 0.07);
      const m = (-seite * halb) / 2;
      for (let i = 0; i < 4; i++) {
        b.quader(-seite * halb * ((i + 0.5) / 4), hoehe / 2, 0, halb / 4 - 0.012, hoehe - 0.04, 0.09, this.verschlossen ? FARBE.gruenspanDunkel : FARBE.holz);
      }
      for (const h of [0.16, 0.5, 0.84]) b.quader(m, hoehe * h, 0, halb * 0.94, 0.1, 0.13, FARBE.messing);
      for (const v of [-0.1, 0.1]) b.kugel(-seite * (halb - 0.14), 1.05, v, 0.05, FARBE.messing);
      const gelenk = new THREE.Group();
      gelenk.position.x = seite * halb;
      const netz = b.baue(MATERIAL.innen);
      gelenk.add(netz);
      this.gruppe.add(gelenk);
      this.fluegel.push({ gelenk, seite });
    }
    const quer = achse === 'x';
    this.koerper = physik.quader(x, y + hoehe / 2, z, quer ? breite : 0.2, hoehe, quer ? 0.2 : breite);
  }

  /** Liefert einen Text, wenn die Tür verschlossen ist. */
  benutze(vonX: number, vonZ: number): { name: string; text: string } | undefined {
    if (this.verschlossen) return this.verschlossen;
    // Nicht zuschlagen, solange jemand im Rahmen steht
    if (this.offen && Math.abs(this.achse === 'x' ? vonZ - this.z : vonX - this.x) < 0.5) return undefined;
    this.offen = !this.offen;
    const davor = this.achse === 'x' ? vonZ - this.z : vonX - this.x;
    this.ziel = this.offen ? (davor > 0 ? 1 : -1) * 1.75 : 0;
    this.koerper.aktiv = !this.offen;
    return undefined;
  }

  aktualisiere(dt: number): void {
    if (Math.abs(this.winkel - this.ziel) < 1e-4) return;
    this.winkel = naehere(this.winkel, this.ziel, 6, dt);
    for (const f of this.fluegel) f.gelenk.rotation.y = -f.seite * this.winkel;
  }
}
