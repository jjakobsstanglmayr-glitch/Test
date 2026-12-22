import * as THREE from 'three';
import { REAKTIONEN, type NpcDaten } from '../daten/npcs';
import { KLANGLICHT } from '../daten/farben';
import type { Zauberart } from '../daten/zauber';
import { Animation, type Haltung } from '../figur/animation';
import { baueFigur, faerbeHaar, type Figur } from '../figur/modell';
import { naehere, winkelDifferenz } from '../kern/zufall';
import { INNENLICHT } from '../welt/material';
import type { Welt } from '../welt/welt';
import type { Knoten, Platz, Wegenetz } from './wege';

const TEMPO = 2.1;

/** Eine Figur, die selbstständig zu ihrem nächsten Platz läuft. */
export class Npc {
  x = 0;
  y = 0;
  z = 0;
  blick = 0;
  raum = 'insel';
  tempo = 0;
  haltung: Haltung = 'boden';
  ziel?: Platz;
  /** Steht still und schaut hierhin, etwa im Gespräch */
  schautZu?: { x: number; z: number };
  wirkung: Partial<Record<Zauberart, number>> = {};
  blase?: { text: string; bis: number };
  sichtHoehe = 0;
  angekommen = false;
  private weg: Knoten[] = [];
  private figur?: Figur;
  private animation?: Animation;
  private festgefahren = 0;
  private groesse = 1;
  private schwebe = 0;
  private bunt = false;

  constructor(readonly daten: NpcDaten, private welt: Welt, private netz: Wegenetz, private gruppe: THREE.Group) {}

  get vorname(): string {
    return this.daten.name.split(' ')[0];
  }

  /** Setzt ein neues Ziel. Mit `sofort` steht die Figur gleich dort. */
  geheZu(p: Platz, sofort: boolean): void {
    if (this.ziel && this.ziel.x === p.x && this.ziel.z === p.z && !sofort) return;
    this.ziel = p;
    this.angekommen = false;
    if (sofort) {
      Object.assign(this, { x: p.x, z: p.z, raum: p.raum, blick: p.blick });
      this.weg = [];
      this.kommeAn();
      this.sichtHoehe = this.y;
      return;
    }
    if (this.haltung !== 'boden') {
      this.haltung = 'boden';
      this.y = this.bodenhoehe();
    }
    this.weg = this.netz.weg(this, p);
  }

  private bodenhoehe(): number {
    return this.welt.physik.boden(this.x, this.z, this.haltung === 'boden' && !this.angekommen ? this.y + 0.3 : this.y).y;
  }

  private kommeAn(): void {
    const p = this.ziel!;
    this.angekommen = true;
    this.tempo = 0;
    this.x = p.x;
    this.z = p.z;
    const liege = this.welt.liegen.find((l) => Math.hypot(l.x - p.x, l.z - p.z) < 0.3);
    const sitz = this.welt.sitze.find((s) => Math.hypot(s.x - p.x, s.z - p.z) < 0.45 && s.y < 3);
    if (liege) {
      this.haltung = 'liegen';
      this.y = 0.56;
      this.blick = liege.blick;
    } else if (sitz) {
      this.haltung = 'sitzen';
      this.x = sitz.x;
      this.z = sitz.z;
      this.y = sitz.y;
      this.blick = sitz.blick;
    } else {
      this.haltung = 'boden';
      this.y = this.welt.physik.boden(this.x, this.z, 1).y;
      if (this.raum === 'insel' && this.y < -5) this.y = this.welt.physik.boden(this.x, this.z, this.y + 4).y;
      this.blick = p.blick;
    }
  }

  sagt(text: string, zeit: number, dauer = 4.5): void {
    this.blase = { text, bis: zeit + dauer };
  }

  verzaubere(art: Zauberart, dauer: number, zeit: number): string {
    this.wirkung[art] = zeit + dauer;
    const text = REAKTIONEN[this.daten.charakter][art as 'schwebeklang'];
    this.sagt(text, zeit);
    return text;
  }

  aktualisiere(dt: number, zeit: number, spielerRaum: string, spieler: THREE.Vector3): void {
    const nah = this.raum === spielerRaum;
    const gebannt = (this.wirkung.schwebeklang ?? 0) > zeit || (this.wirkung.tanzklang ?? 0) > zeit;
    if (!this.schautZu && !gebannt && !this.angekommen) this.laufe(nah ? dt : dt * 3, nah);
    else this.tempo = 0;
    if (!nah || Math.hypot(this.x - spieler.x, this.z - spieler.z) > 85) {
      if (this.figur) this.figur.wurzel.visible = false;
      return;
    }
    this.zeige(dt, zeit);
  }

  private laufe(dt: number, genau: boolean): void {
    const ziel = this.weg[0] ?? this.ziel;
    if (!ziel) return;
    const dx = ziel.x - this.x;
    const dz = ziel.z - this.z;
    const d = Math.hypot(dx, dz);
    const schritt = TEMPO * dt;
    this.tempo = TEMPO;
    if (d <= schritt + 0.05) {
      if (this.weg.length) {
        const k = this.weg.shift()!;
        this.x = k.x;
        this.z = k.z;
        const n = this.weg[0];
        if (n && n.raum !== k.raum) {
          this.weg.shift();
          Object.assign(this, { x: n.x, z: n.z, raum: n.raum });
          this.y = this.welt.physik.boden(this.x, this.z, 1).y;
          this.sichtHoehe = this.y;
        }
      } else this.kommeAn();
      return;
    }
    const vx = this.x;
    const vz = this.z;
    this.x += (dx / d) * schritt;
    this.z += (dz / d) * schritt;
    // Um Möbel herumschieben. Kurz vor dem Ziel oder wenn es klemmt, geht es geradeaus weiter.
    if (genau && this.festgefahren < 0.8 && (this.weg.length || d > 1.6)) {
      this.welt.physik.schiebeHeraus(this, this.y, 0.24, 1.6);
      const vorwaerts = Math.hypot(ziel.x - vx, ziel.z - vz) - Math.hypot(ziel.x - this.x, ziel.z - this.z);
      this.festgefahren = vorwaerts < schritt * 0.3 ? this.festgefahren + dt : 0;
    } else this.festgefahren = Math.max(0, this.festgefahren + (this.festgefahren > 2.4 ? -9 : dt * (this.festgefahren > 0 ? 1 : 0)));
    this.y = this.welt.physik.boden(this.x, this.z, this.y + 0.35).y;
    this.blick += winkelDifferenz(this.blick, Math.atan2(dx, dz)) * (1 - Math.exp(-8 * dt));
  }

  private zeige(dt: number, zeit: number): void {
    if (!this.figur) {
      this.figur = baueFigur(this.daten.aussehen);
      this.animation = new Animation(this.figur);
      this.gruppe.add(this.figur.wurzel);
    }
    const f = this.figur;
    f.wurzel.visible = true;
    const w = this.wirkung;
    const bunt = (w.farbklang ?? 0) > zeit;
    if (bunt !== this.bunt) {
      this.bunt = bunt;
      faerbeHaar(f, bunt ? KLANGLICHT[1 + (Math.floor(zeit) % 3)] : this.daten.aussehen.haar);
    }
    this.groesse = naehere(this.groesse, (w.schrumpfklang ?? 0) > zeit ? 0.34 : 1, 6, dt);
    const schwebt = (w.schwebeklang ?? 0) > zeit;
    this.schwebe = naehere(this.schwebe, schwebt ? 1.3 + Math.sin(zeit * 2) * 0.15 : 0, 3, dt);
    if (this.schautZu && this.haltung === 'boden') {
      this.blick += winkelDifferenz(this.blick, Math.atan2(this.schautZu.x - this.x, this.schautZu.z - this.z)) * (1 - Math.exp(-8 * dt));
    }
    this.sichtHoehe = naehere(this.sichtHoehe, this.y, 14, dt);
    f.wurzel.position.set(this.x, this.sichtHoehe + this.schwebe, this.z);
    f.wurzel.rotation.set(0, this.blick, schwebt ? Math.sin(zeit * 1.3) * 0.18 : 0);
    f.wurzel.scale.setScalar(this.groesse);
    const licht = f.material.umgebung;
    licht.value = naehere(licht.value, this.welt.istInnen(this.x, this.z) ? INNENLICHT * 1.2 : 1, 5, dt);
    this.animation!.aktualisiere(dt, {
      tempo: this.tempo, schleichen: false, haltung: this.schwebe > 0.3 ? 'luft' : this.haltung, steigt: 0,
      tanzt: (w.tanzklang ?? 0) > zeit, zaubert: false, kopf: this.schautZu && this.haltung === 'sitzen' ? winkelDifferenz(this.blick, Math.atan2(this.schautZu.x - this.x, this.schautZu.z - this.z)) : 0,
    });
  }
}
