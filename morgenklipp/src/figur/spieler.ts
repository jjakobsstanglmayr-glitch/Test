import * as THREE from 'three';
import { START } from '../daten/orte';
import { klemme, naehere, winkelDifferenz } from '../kern/zufall';
import { MEERESHOEHE } from '../welt/gelaende';
import type { Sitzplatz } from '../welt/bauplatz';
import type { Welt } from '../welt/welt';
import type { Haltung } from './animation';

export const TEMPO = { gehen: 2.9, rennen: 6, schleichen: 1.45 };
const RADIUS = 0.3;
const SCHWERKRAFT = 15;
const SPRUNG = 5.2;
/** Ab dieser Steigung (Meter je Meter) rutscht man ab. */
const ZU_STEIL = 1.15;

export interface Steuerbefehl { x: number; z: number; rennen: boolean; springen: boolean }

/** Bewegt eine Figur durch die Welt. Kennt weder Tastatur noch Modell. */
export class Spieler {
  readonly ort = new THREE.Vector3();
  /** Weich nachgeführte Fußhöhe fürs Bild, glättet Stufen. */
  sichtHoehe = 0;
  blick = 0;
  tempo = 0;
  schleicht = false;
  /** Unter 1 bei Müdigkeit */
  tempoFaktor = 1;
  haltung: Haltung = 'boden';
  steigt = 0;
  private vx = 0;
  private vz = 0;
  private luftzeit = 0;
  private hoehe = 1.75;
  private sicher = new THREE.Vector3(START.x, 0, START.z);
  private sicherZeit = 0;
  private sitz?: Sitzplatz;

  constructor(private welt: Welt, x: number, z: number, blick: number) {
    this.setze(x, z, blick);
  }

  setze(x: number, z: number, blick = this.blick, y = 1): void {
    this.sitz = undefined;
    this.haltung = 'boden';
    this.ort.set(x, y, z);
    this.ort.y = this.welt.physik.boden(x, z, y).y;
    this.sichtHoehe = this.ort.y;
    if (this.ort.y > MEERESHOEHE + 0.5) this.sicher.copy(this.ort);
    this.blick = blick;
    this.vx = this.vz = this.steigt = this.tempo = 0;
  }

  setzeHin(platz: Sitzplatz): void {
    this.sitz = platz;
    this.haltung = 'sitzen';
    this.schleicht = false;
    this.vx = this.vz = this.steigt = this.tempo = 0;
    this.ort.set(platz.x, platz.y, platz.z);
  }

  private steheAuf(): void {
    const s = this.sitz!;
    const y = s.y - 0.47;
    // Hinter, neben oder vor dem Platz die erste freie Stelle suchen
    for (const w of [Math.PI, Math.PI / 2, -Math.PI / 2, 0, 2.4, -2.4]) {
      for (const d of [0.65, 0.9]) {
        const p = { x: s.x + Math.sin(s.blick + w) * d, z: s.z + Math.cos(s.blick + w) * d };
        const x = p.x;
        const z = p.z;
        this.welt.physik.schiebeHeraus(p, y, RADIUS, 1.6);
        if (Math.hypot(p.x - x, p.z - z) < 0.12) {
          this.setze(p.x, p.z, this.blick, y + 0.02);
          return;
        }
      }
    }
    this.setze(this.sicher.x, this.sicher.z, this.blick, this.sicher.y + 0.1);
  }

  /** Liefert wahr, wenn das Meer die Figur zurückgetragen hat. */
  aktualisiere(dt: number, b: Steuerbefehl): boolean {
    if (this.sitz) {
      this.blick += winkelDifferenz(this.blick, this.sitz.blick) * (1 - Math.exp(-9 * dt));
      this.sichtHoehe = naehere(this.sichtHoehe, this.sitz.y, 9, dt);
      if (Math.hypot(b.x, b.z) > 0.4 || b.springen) this.steheAuf();
      return false;
    }
    const teile = Math.max(1, Math.ceil(dt * 60 - 0.01));
    for (let i = 0; i < teile; i++) this.schritt(dt / teile, b, i === 0 && b.springen);
    this.sichtHoehe = this.haltung === 'luft' ? naehere(this.sichtHoehe, this.ort.y, 30, dt) : naehere(this.sichtHoehe, this.ort.y, 16, dt);

    if (this.ort.y < MEERESHOEHE - 1.1) {
      this.setze(this.sicher.x, this.sicher.z, this.blick, this.sicher.y + 0.1);
      return true;
    }
    return false;
  }

  private schritt(dt: number, b: Steuerbefehl, springen: boolean): void {
    const { physik, gelaende } = this.welt;
    // Unter niedrigen Decken bleibt man geduckt.
    const decke = physik.decke(this.ort.x, this.ort.z, this.ort.y + 1.3);
    this.hoehe = this.schleicht || decke < this.ort.y + 1.75 ? 1.3 : 1.75;

    const amBoden = this.haltung === 'boden';
    const stick = Math.min(1, Math.hypot(b.x, b.z));
    const hoechst = this.schleicht ? TEMPO.schleichen : b.rennen ? TEMPO.rennen : TEMPO.gehen;
    const ziel = hoechst * this.tempoFaktor;
    const griff = amBoden ? (stick > 0.01 ? 11 : 14) : 2.5;
    this.vx = naehere(this.vx, b.x * ziel, griff, dt);
    this.vz = naehere(this.vz, b.z * ziel, griff, dt);

    const vorX = this.ort.x;
    const vorZ = this.ort.z;
    const unterMir = physik.boden(vorX, vorZ, this.ort.y);
    const hang = gelaende.gefaelle(vorX, vorZ);
    const rutscht = unterMir.gelaende && hang.staerke > ZU_STEIL && this.ort.y - unterMir.y < 0.3;
    if (rutscht) {
      this.vx = naehere(this.vx, (-hang.x / hang.staerke) * 6, 5, dt);
      this.vz = naehere(this.vz, (-hang.z / hang.staerke) * 6, 5, dt);
    }

    this.ort.x += this.vx * dt;
    this.ort.z += this.vz * dt;
    physik.schiebeHeraus(this.ort, this.ort.y, RADIUS, this.hoehe);
    // Steile Felsen kann man nicht hinauflaufen.
    const weg = Math.hypot(this.ort.x - vorX, this.ort.z - vorZ);
    const anstieg = gelaende.hoehe(this.ort.x, this.ort.z) - Math.max(this.ort.y, gelaende.hoehe(vorX, vorZ));
    if (weg > 1e-5 && anstieg / weg > ZU_STEIL) {
      this.ort.x = vorX;
      this.ort.z = vorZ;
    }

    if (amBoden) this.luftzeit = 0;
    else this.luftzeit += dt;
    if (springen && this.luftzeit < 0.12 && !rutscht && this.steigt <= 0 && this.hoehe > 1.5) {
      this.steigt = SPRUNG;
      this.haltung = 'luft';
      this.luftzeit = 1;
    }
    const boden = physik.boden(this.ort.x, this.ort.z, this.ort.y);
    const spalt = this.ort.y - boden.y;
    if (this.haltung === 'boden' && spalt < 0.45) {
      this.ort.y = boden.y;
      this.steigt = 0;
    } else {
      this.haltung = 'luft';
      this.steigt -= SCHWERKRAFT * dt;
      this.ort.y += this.steigt * dt;
      const oben = physik.decke(this.ort.x, this.ort.z, this.ort.y + this.hoehe);
      if (this.steigt > 0 && this.ort.y + this.hoehe > oben) {
        this.ort.y = oben - this.hoehe;
        this.steigt = 0;
      }
      if (this.ort.y <= boden.y && this.steigt <= 0) {
        this.ort.y = boden.y;
        this.steigt = 0;
        this.haltung = 'boden';
      }
    }

    // Tatsächliches Tempo, damit die Beine an einer Wand nicht weiterlaufen
    const echt = Math.hypot(this.ort.x - vorX, this.ort.z - vorZ) / dt;
    this.tempo = naehere(this.tempo, klemme(echt, 0, 8), 18, dt);
    if (stick > 0.05) {
      this.blick += winkelDifferenz(this.blick, Math.atan2(b.x, b.z)) * (1 - Math.exp(-12 * dt));
    }
    this.sicherZeit += dt;
    if (this.sicherZeit > 0.5 && this.haltung === 'boden' && hang.staerke < 0.45 && this.ort.y > MEERESHOEHE + 1) {
      this.sicher.copy(this.ort);
      this.sicherZeit = 0;
    }
  }
}
