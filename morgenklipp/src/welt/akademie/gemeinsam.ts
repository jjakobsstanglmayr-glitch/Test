import { FARBE } from '../../daten/farben';
import type { BETRACHTEN } from '../../daten/texte';
import type { Bauplatz } from '../bauplatz';
import { Tuer } from '../tuer';
import type { Oeffnung } from '../wand';
import { SPITZE, spitzbogen } from '../bogen';
import { BODEN, TUER } from './masse';

export const tueroeffnung = (mitte: number): Oeffnung => ({
  mitte, breite: TUER.breite, unten: BODEN, oben: TUER.oben, art: 'tuer', bogen: true,
});

/** Doppeltür mit Glasbogen darüber, passend zu `tueroeffnung`. */
export function bogentuer(p: Bauplatz, x: number, z: number, achse: 'x' | 'z', schloss?: keyof typeof BETRACHTEN): Tuer {
  const steigt = (TUER.breite / 2) * SPITZE;
  const hoehe = TUER.oben - steigt - BODEN;
  const laengs = achse === 'x';
  const y = BODEN + hoehe;
  p.innen.quader(x, y + 0.06, z, laengs ? TUER.breite : 0.16, 0.12, laengs ? 0.16 : TUER.breite, FARBE.holzDunkel);
  // Hält die Kamera im Türrahmen unter dem Sturz
  p.physik.quader(x, y + steigt / 2, z, laengs ? TUER.breite : 0.2, steigt, laengs ? 0.2 : TUER.breite);
  p.glas.quader(x, y + steigt / 2 + 0.06, z, laengs ? TUER.breite : 0.03, steigt, laengs ? 0.03 : TUER.breite, 0xffd58a);
  const bogen = spitzbogen(TUER.breite / 2, steigt);
  for (const t of [0.25, 0.5, 0.75]) {
    const [q, h] = bogen.punkt(t);
    p.innen.balken([x, y + 0.1, z], [laengs ? x + q : x, y + h, laengs ? z : z + q], 0.05, 0.05, FARBE.holzDunkel);
  }
  return p.tuer(new Tuer(p.physik, x, BODEN, z, achse, TUER.breite, hoehe, schloss));
}

/** Holzbank mit zwei Sitzplätzen. `blick` ist die Richtung, in die man sitzend schaut. */
export function bank(p: Bauplatz, b: Bauplatz['aussen'], x: number, y: number, z: number, blick: number, laenge = 1.8): void {
  const c = Math.cos(blick);
  const s = Math.sin(blick);
  b.quader(x, y + 0.45, z, laenge, 0.07, 0.46, FARBE.holz, { ry: blick });
  b.quader(x - s * 0.24, y + 0.75, z - c * 0.24, laenge, 0.34, 0.06, FARBE.holz, { ry: blick });
  for (const v of [-1, 1]) {
    const e = v * (laenge / 2 - 0.15);
    b.quader(x + c * e, y + 0.21, z - s * e, 0.09, 0.42, 0.42, FARBE.holzDunkel, { ry: blick });
    p.sitz(x + c * v * laenge * 0.24, y + 0.485, z - s * v * laenge * 0.24, blick);
  }
  p.physik.quader(x, y + 0.45, z, laenge, 0.9, 0.5, blick, false);
}

export function topfpflanze(p: Bauplatz, b: Bauplatz['aussen'], x: number, y: number, z: number, groesse = 1): void {
  b.zylinder(x, y, z, 0.2 * groesse, 0.29 * groesse, 0.42 * groesse, FARBE.stoffRot, 8);
  for (let i = 0; i < 9; i++) {
    const w = i * 2.4;
    const l = (0.5 + (i % 3) * 0.17) * groesse;
    b.zylinder(x, y + 0.36 * groesse, z, 0.075 * groesse, 0, l, i % 2 ? FARBE.blatt : FARBE.stoffGruen, 4, { ry: w, rx: 0.35 + (i % 4) * 0.13 });
  }
  p.physik.zylinder(x, y, z, 0.3 * groesse, 1);
}
