import * as THREE from 'three';
import type { Physikwelt } from '../physik/kollision';
import { BETRACHTEN } from '../daten/texte';
import { FARBE, KLANGLICHT, WOHNGEMEINSCHAFTEN, type Wohngemeinschaft } from '../daten/farben';
import { Baukasten, type Drehung } from './baukasten';
import type { Ankunft } from './raeume';
import { MATERIAL } from './material';
import { Tuer } from './tuer';

export interface Sitzplatz { x: number; y: number; z: number; blick: number }
export type Handlung =
  | { art: 'text'; name: string; text: string }
  | { art: 'sitzen'; platz: Sitzplatz }
  | { art: 'tuer'; tuer: Tuer }
  | { art: 'portal'; ziel: Ankunft; verbindung: string }
  | { art: 'station'; id: string };

export interface Interaktion {
  x: number; y: number; z: number;
  reichweite: number;
  beschriftung(): string;
  handlung: Handlung;
  /** Nur nutzbar, wenn dieser Merker gesetzt ist */
  braucht?: string;
}

export interface Lampe { x: number; y: number; z: number; farbe: number; staerke: number; reichweite: number; flackert?: boolean }

/** Schwebender Klangkristall, `farbe` zählt in KLANGLICHT. */
export interface Kristall { x: number; y: number; z: number; groesse: number; farbe: number; kreis: number }

/** Alles, was beim Bauen gebraucht wird: Netze, Kollision, Lampen, Interaktionen. */
export class Bauplatz {
  readonly aussen = new Baukasten(11);
  readonly innen = new Baukasten(23);
  readonly glueh = new Baukasten(31, 0.02);
  readonly glas = new Baukasten(41, 0.12);
  readonly interaktionen: Interaktion[] = [];
  readonly tueren: Tuer[] = [];
  readonly lampen: Lampe[] = [];
  readonly kristalle: Kristall[] = [];

  constructor(readonly physik: Physikwelt) {}

  /** Sichtbarer Quader mit Kollision. */
  block(b: Baukasten, x: number, y: number, z: number, sx: number, sy: number, sz: number, farbe: number, ry = 0, haeltKamera = true): void {
    b.quader(x, y, z, sx, sy, sz, farbe, { ry });
    this.physik.quader(x, y, z, sx, sy, sz, ry, haeltKamera);
  }

  betrachte(id: keyof typeof BETRACHTEN, x: number, y: number, z: number, reichweite = 2.2): void {
    const { name, text } = BETRACHTEN[id];
    this.interaktionen.push({ x, y, z, reichweite, beschriftung: () => `${name} ansehen`, handlung: { art: 'text', name, text } });
  }

  sitz(x: number, y: number, z: number, blick: number): void {
    this.interaktionen.push({
      x, y, z, reichweite: 1.35, beschriftung: () => 'Hinsetzen', handlung: { art: 'sitzen', platz: { x, y, z, blick } },
    });
  }

  tuer(t: Tuer): Tuer {
    this.tueren.push(t);
    if (t.verschlossen) return t;
    this.interaktionen.push({
      x: t.x, y: t.y + 1.2, z: t.z, reichweite: 2.4,
      beschriftung: () => (t.offen ? 'Tür schließen' : 'Tür öffnen'),
      handlung: { art: 'tuer', tuer: t },
    });
    return t;
  }

  kristall(x: number, y: number, z: number, groesse: number, farbe: number, kreis = 0): void {
    this.kristalle.push({ x, y, z, groesse, farbe: farbe % KLANGLICHT.length, kreis });
  }

  /** Leuchtendes Klangzeichen auf dem Boden: ein Ring mit wechselnden Strichen. */
  rune(x: number, y: number, z: number, r: number, art: number): void {
    const farbe = KLANGLICHT[art % KLANGLICHT.length];
    const strich = (a: number, ra: number, b: number, rb: number) =>
      this.glueh.balken([x + Math.cos(a) * ra, y, z + Math.sin(a) * ra], [x + Math.cos(b) * rb, y, z + Math.sin(b) * rb], r * 0.07, 0.012, farbe);
    for (let i = 0; i < 12; i++) if ((i + art) % 6) strich((i / 12) * Math.PI * 2, r, ((i + 1) / 12) * Math.PI * 2, r);
    for (let i = 0; i < 3 + (art % 3); i++) {
      const w = (i / (3 + (art % 3))) * Math.PI * 2 + art;
      strich(w, r * 0.2, w, r * 0.8);
      strich(w, r * 0.8, w + 0.7, r * 0.5);
    }
  }

  /** Gruppe leuchtender Kristalle, die aus dem Boden wächst. */
  kristallgruppe(x: number, y: number, z: number, groesse: number, farbe: number): void {
    for (let i = 0; i < 4; i++) {
      const w = i * 1.9 + x;
      const g = groesse * (i ? 0.45 + (i % 2) * 0.2 : 1);
      this.glueh.zylinder(x + Math.cos(w) * groesse * 0.3 * Math.min(i, 1), y - 0.1, z + Math.sin(w) * groesse * 0.3 * Math.min(i, 1), 0.16 * g, 0, g, KLANGLICHT[(farbe + (i % 2) * 2) % 4], 5,
        { rx: Math.sin(w) * 0.4 * Math.min(i, 1), rz: -Math.cos(w) * 0.4 * Math.min(i, 1) });
    }
  }

  /** Wandlaterne aus Messing und Bernsteinglas. */
  laterne(b: Baukasten, x: number, y: number, z: number, staerke = 9): void {
    b.zylinder(x, y + 0.17, z, 0.15, 0.03, 0.14, FARBE.messing, 6);
    b.zylinder(x, y - 0.21, z, 0.07, 0.12, 0.05, FARBE.messing, 6);
    this.glueh.zylinder(x, y - 0.16, z, 0.08, 0.11, 0.33, FARBE.bernstein, 6);
    this.lampen.push({ x, y, z, farbe: 0xffb765, staerke, reichweite: 11 });
  }

  /** Hängendes Tuch mit dem Zeichen einer Wohngemeinschaft, Vorderseite nach +z vor der Drehung. */
  banner(b: Baukasten, wg: Wohngemeinschaft, x: number, y: number, z: number, ry: number, groesse = 1): void {
    const { farbe, akzent } = WOHNGEMEINSCHAFTEN[wg];
    const g = groesse;
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const d: Drehung = { ry };
    const form = (sh: THREE.Shape, tiefe: number, vor: number, fb: number) => b.form(sh, tiefe, x + s * vor, y, z + c * vor, fb, d, 6);
    const tuch = new THREE.Shape();
    tuch.moveTo(-0.5 * g, 0); tuch.lineTo(-0.5 * g, -1.9 * g); tuch.lineTo(-0.25 * g, -2.15 * g);
    tuch.lineTo(0, -1.9 * g); tuch.lineTo(0.25 * g, -2.15 * g); tuch.lineTo(0.5 * g, -1.9 * g); tuch.lineTo(0.5 * g, 0);
    form(tuch, 0.03, 0, farbe);
    b.quader(x + s * 0.02, y, z + c * 0.02, 1.15 * g, 0.06, 0.06, FARBE.messing, d);
    const v = 0.035;
    if (wg === 'gezeiten') {
      for (let i = 0; i < 3; i++) {
        const w = new THREE.Shape();
        const yy = (-0.75 - i * 0.24) * g;
        const pkt = (o: number) => Array.from({ length: 9 }, (_, k) => new THREE.Vector2((-0.34 + k * 0.085) * g, yy + o + Math.sin(k * 1.57 + i * 1.6) * 0.06 * g));
        w.setFromPoints([...pkt(-0.035 * g), ...pkt(0.035 * g).reverse()]);
        form(w, 0.012, v, akzent);
      }
    } else if (wg === 'glut') {
      for (const [r, dy] of [[0.34, -1], [0.17, -1.08]] as const) {
        const w = new THREE.Shape();
        w.moveTo(0, (dy + r * 1.35) * g); w.lineTo(r * 0.75 * g, dy * g); w.lineTo(0, (dy - r) * g); w.lineTo(-r * 0.75 * g, dy * g);
        form(w, 0.012, r > 0.2 ? v : v + 0.013, r > 0.2 ? akzent : farbe);
      }
    } else {
      const strich = (x0: number, y0: number, x1: number, y1: number) => {
        const l = Math.hypot(x1 - x0, y1 - y0);
        const nx = (-(y1 - y0) / l) * 0.03;
        const ny = ((x1 - x0) / l) * 0.03;
        const w = new THREE.Shape([[x0 + nx, y0 + ny], [x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny]].map(([a, e]) => new THREE.Vector2(a * g, e * g)));
        form(w, 0.012, v, akzent);
      };
      strich(0, -0.55, 0, -1.4); strich(0, -0.85, 0.26, -1.15); strich(0, -0.85, -0.26, -1.15);
      strich(0.13, -1, 0.13, -1.35); strich(-0.13, -1, -0.13, -1.35); strich(-0.3, -0.62, 0.3, -0.62);
    }
  }

  /** Große Stimmgabel, das Zeichen der Akademie. */
  stimmgabel(b: Baukasten, x: number, y: number, z: number, hoehe: number, farbe: number, ry = 0): void {
    const d = hoehe * 0.035;
    const r = hoehe * 0.11;
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    b.zylinder(x, y, z, d * 1.1, d, hoehe * 0.38, farbe, 7);
    b.kugel(x, y + hoehe * 0.02, z, d * 1.8, farbe);
    b.ring(x, y + hoehe * 0.38 + r, z, r, d, farbe, { ry, rz: Math.PI }, 8, Math.PI);
    for (const v of [-1, 1]) b.zylinder(x + c * r * v, y + hoehe * 0.38 + r, z - s * r * v, d, d * 0.85, hoehe * 0.51, farbe, 7);
  }

  baue(): THREE.Group {
    const g = new THREE.Group();
    g.add(
      this.aussen.baue(MATERIAL.aussen), this.innen.baue(MATERIAL.innen),
      this.glueh.baue(MATERIAL.leuchtend, false, false), this.glas.baue(MATERIAL.glas, false, false),
    );
    for (const t of this.tueren) g.add(t.gruppe);
    return g;
  }
}
