import * as THREE from 'three';
import { FARBE } from '../../daten/farben';
import type { Bauplatz } from '../bauplatz';
import { spitzbogen } from '../bogen';
import { wand, type Oeffnung } from '../wand';
import { bogentuer, tueroeffnung, topfpflanze } from './gemeinsam';
import { BODEN, SAAL as S } from './masse';

const WANDUNTEN = -0.6;
const fenster = (mitte: number): Oeffnung => ({ mitte, breite: 2, unten: 2.3, oben: 6.2, art: 'fenster', bogen: true });

/** Der Große Speisesaal: eine hohe gotische Halle, unter deren Gewölbe Klanglichter schweben. */
export function baueKlangsaal(p: Bauplatz): void {
  const { innen, aussen } = p;
  const laengs = { unten: WANDUNTEN, oben: S.traufe, dicke: S.dicke, sockel: 1.3 + BODEN - WANDUNTEN };
  wand(p, { ...laengs, achse: 'z', fest: S.west, von: S.nord - 0.4, bis: S.sued + 0.4, innenSeite: 1,
    oeffnungen: [tueroeffnung(S.tuerGang), fenster(-14), fenster(-8), fenster(-2), tueroeffnung(S.tuerHof)] });
  wand(p, { ...laengs, achse: 'z', fest: S.ost, von: S.nord - 0.4, bis: S.sued + 0.4, innenSeite: -1,
    oeffnungen: [fenster(-20), fenster(-14), fenster(-2), fenster(4)] });
  wand(p, { ...laengs, achse: 'x', fest: S.nord, von: S.west, bis: S.ost, innenSeite: 1 });
  wand(p, { ...laengs, achse: 'x', fest: S.sued, von: S.west, bis: S.ost, innenSeite: -1 });
  bogentuer(p, S.west, S.tuerGang, 'z');
  bogentuer(p, S.west, S.tuerHof, 'z');

  giebel(p, S.nord, 1);
  giebel(p, S.sued, -1);

  // Steinboden
  innen.platten(S.west, S.nord, S.ost, S.sued, BODEN, 0.9, (i, k) => ((i + k) % 2 ? FARBE.fliese : (i * 3 + k) % 5 ? 0xa89878 : FARBE.flieseDunkel));
  p.physik.quader(S.mitteX, BODEN - 0.5, (S.nord + S.sued) / 2, S.ost - S.west, 1, S.sued - S.nord);

  // Gewölbe innen, steiles Schieferdach außen
  const dach = { achse: 'z' as const, von: S.nord - 0.1, bis: S.sued + 0.1, quer: S.mitteX, y: S.traufe };
  innen.tonne({ ...dach, halb: S.halb + 0.1, hoehe: S.wolbung, bahnen: 18, laenge: 3, innen: true,
    farbe: (b, t) => ((b * 5 + t * 3) % 4 ? FARBE.holz : FARBE.holzHell) });
  aussen.tonne({ ...dach, von: S.nord - 0.9, bis: S.sued + 0.9, halb: S.halb + 1.2, hoehe: S.wolbung + 1.9, bahnen: 20, laenge: 1.6, innen: false,
    farbe: (b, t) => ((b + t * 2) % 5 ? FARBE.schiefer : FARBE.schieferHell) });
  for (const z of [S.nord - 0.9, S.sued + 0.9]) dachrand(p, z);
  aussen.quader(S.mitteX, S.traufe + S.wolbung + 1.95, -4, 0.5, 0.6, S.sued - S.nord + 2.4, FARBE.holzDunkel);
  for (const z of [S.nord - 1, S.sued + 1]) p.stimmgabel(aussen, S.mitteX, S.traufe + S.wolbung + 2, z * 0.98, 3, FARBE.gruenspan);
  for (const x of [S.west - 0.45, S.ost + 0.45]) aussen.quader(x, S.traufe - 0.12, -4, 0.35, 0.35, S.sued - S.nord + 1.4, FARBE.sandstein);

  // Spanten
  for (let z = S.nord + 2.7; z < S.sued; z += 6) {
    bogenbalken(p.innen, z, S.halb - 0.12, S.wolbung - 0.12, 14, 0.34);
    for (const v of [-1, 1]) {
      const x = S.mitteX + v * (S.halb - 0.2);
      innen.quader(x, (S.traufe + BODEN) / 2 + 0.7, z, 0.32, S.traufe - BODEN - 1.4, 0.36, FARBE.holzDunkel);
      innen.quader(x, 1.6, z, 0.46, 0.3, 0.5, FARBE.messing);
      if (z < S.emporeKante) p.laterne(innen, x - v * 0.36, 3.1, z);
    }
    aussenStrebe(p, z);
  }
  innen.quader(S.mitteX, S.traufe + S.wolbung - 0.25, -4, 0.3, 0.3, S.sued - S.nord, FARBE.holzDunkel);

  for (const z of [-16, -7, 2]) leuchter(p, S.mitteX, z);
  // Klanglichter in zwei verschlungenen Spiralen unter dem Gewölbe
  for (let i = 0; i < 64; i++) {
    const w = i * 0.42 + (i % 2) * Math.PI;
    p.kristall(S.mitteX + Math.cos(w) * 4.4, 9.6 + Math.sin(w) * 1.9, S.nord + 2.5 + i * 0.6, 0.13 + (i % 3) * 0.04, i % 5 ? 0 : 1 + (i % 3));
  }
  tische(p);
  kueche(p);
  kamin(p);
  empore(p);

  p.banner(innen, 'gezeiten', 27.6, 6, S.nord + 0.46, 0, 1.3);
  p.banner(innen, 'glut', 33.5, 6.6, S.nord + 0.46, 0, 1.3);
  p.banner(innen, 'wurzel', 39.4, 6, S.nord + 0.46, 0, 1.3);
  for (const [x, z] of [[25.5, -17.7], [25.5, 2.6], [25.5, 9], [41.5, -23.9]]) topfpflanze(p, innen, x, BODEN, z, 1.25);
}

function giebel(p: Bauplatz, z: number, nachInnen: 1 | -1): void {
  const loch = 2.6;
  const mitte = 3.6;
  const flaeche = (halb: number, hoehe: number) => {
    const s = new THREE.Shape(spitzbogen(halb, hoehe).umriss(20));
    const h = new THREE.Path();
    h.absarc(0, mitte, loch, 0, Math.PI * 2, true);
    s.holes.push(h);
    return s;
  };
  const d = S.dicke / 2;
  p.aussen.form(flaeche(S.halb + 0.9, S.wolbung + 1.2), d, S.mitteX, S.traufe, nachInnen > 0 ? z - d : z, FARBE.kalk, undefined, 14);
  p.innen.form(flaeche(S.halb + 0.3, S.wolbung + 0.1), d, S.mitteX, S.traufe, nachInnen > 0 ? z : z - d, FARBE.putzInnen, undefined, 14);
  p.physik.quader(S.mitteX, S.traufe + 5, z, S.halb * 2, 10, S.dicke);

  // Rosenfenster
  const y = S.traufe + mitte;
  const farben = [0xffb65c, 0xff8fb8, 0x9a7bff, 0x6fd6e0];
  const teile = 16;
  for (let i = 0; i < teile; i++) {
    const a0 = (i / teile) * Math.PI * 2;
    const a1 = ((i + 1) / teile) * Math.PI * 2;
    const oben = Math.sin((a0 + a1) / 2) > 0;
    for (const [r0, r1, k] of [[0.7, 1.4, 0], [1.4, loch, 1]] as const) {
      p.glas.viereck(
        [S.mitteX + Math.cos(a0) * r0, y + Math.sin(a0) * r0, z], [S.mitteX + Math.cos(a0) * r1, y + Math.sin(a0) * r1, z],
        [S.mitteX + Math.cos(a1) * r1, y + Math.sin(a1) * r1, z], [S.mitteX + Math.cos(a1) * r0, y + Math.sin(a1) * r0, z],
        farben[(oben ? 0 : 2) + ((i + k) % 2)]);
    }
    p.innen.balken([S.mitteX + Math.cos(a0) * 0.7, y + Math.sin(a0) * 0.7, z], [S.mitteX + Math.cos(a0) * loch, y + Math.sin(a0) * loch, z], 0.06, 0.1, FARBE.holzDunkel);
  }
  for (const r of [0.7, 1.4]) p.innen.ring(S.mitteX, y, z, r, 0.05, FARBE.holzDunkel, undefined, 24);
  p.innen.ring(S.mitteX, y, z + nachInnen * d, loch + 0.06, 0.14, FARBE.sandstein, undefined, 24);
  p.aussen.ring(S.mitteX, y, z - nachInnen * d, loch + 0.06, 0.16, FARBE.sandstein, undefined, 24);
  p.stimmgabel(p.innen, S.mitteX, y - 0.55, z, 1.15, FARBE.messing);
}

function bogenbalken(b: Bauplatz['innen'], z: number, halb: number, hoehe: number, teile: number, breite: number): void {
  const bogen = spitzbogen(halb, hoehe);
  for (let i = 0; i < teile; i++) {
    const [x0, y0] = bogen.punkt(i / teile);
    const [x1, y1] = bogen.punkt((i + 1) / teile);
    b.balken([S.mitteX + x0, S.traufe + y0, z], [S.mitteX + x1, S.traufe + y1, z], breite, 0.32, FARBE.holzDunkel);
  }
}

function dachrand(p: Bauplatz, z: number): void {
  bogenbalken(p.aussen, z, S.halb + 1.15, S.wolbung + 1.85, 20, 0.2);
}

function aussenStrebe(p: Bauplatz, z: number): void {
  for (const [x, v] of [[S.west - 0.4, -1], [S.ost + 0.4, 1]]) {
    if (v < 0 && z < -17) continue;
    p.block(p.aussen, x + v * 0.35, 2.2, z, 0.8, 5.6, 0.7, FARBE.kalkDunkel);
    p.aussen.quader(x + v * 0.28, 5.4, z, 0.75, 1, 0.68, FARBE.sandstein, { rz: -v * 0.5 });
  }
}

function leuchter(p: Bauplatz, x: number, z: number): void {
  const y = 6.4;
  p.innen.zylinder(x, y, z, 0.03, 0.03, S.traufe + S.wolbung - y, FARBE.nacht, 5);
  p.innen.ring(x, y, z, 1.35, 0.06, FARBE.messing, { rx: Math.PI / 2 }, 18);
  p.innen.kugel(x, y + 0.25, z, 0.16, FARBE.messing);
  for (let i = 0; i < 8; i++) {
    const w = (i / 8) * Math.PI * 2;
    const lx = x + Math.cos(w) * 1.35;
    const lz = z + Math.sin(w) * 1.35;
    if (i % 2 === 0) p.innen.balken([x, y + 0.9, z], [lx, y, lz], 0.03, 0.03, FARBE.messing);
    p.glueh.zylinder(lx, y + 0.05, lz, 0.09, 0.06, 0.26, FARBE.bernstein, 6);
    p.innen.zylinder(lx, y - 0.05, lz, 0.05, 0.11, 0.1, FARBE.messing, 6);
  }
  p.lampen.push({ x, y: y - 0.3, z, farbe: 0xffb765, staerke: 30, reichweite: 17 });
}

function tische(p: Bauplatz): void {
  const stoffe = [FARBE.stoffBlau, FARBE.stoffRot, FARBE.stoffGruen];
  let nr = 0;
  for (const [x, z] of [[29.4, -15.5], [36.8, -16.5], [29.4, -9.7], [36.4, -10.4], [29.4, -3.9], [36.8, -4.2], [29.4, 1.6], [36.4, 2]]) {
    rundtisch(p, x, BODEN, z, stoffe[nr % 3], nr);
    nr++;
  }
}

function rundtisch(p: Bauplatz, x: number, y: number, z: number, stoff: number, nr: number, plaetze = 6): void {
  const b = p.innen;
  b.zylinder(x, y, z, 0.55, 0.2, 0.2, FARBE.holzDunkel, 8);
  b.zylinder(x, y + 0.2, z, 0.16, 0.2, 0.5, FARBE.holzDunkel, 8);
  b.zylinder(x, y + 0.7, z, 1.3, 1.34, 0.08, FARBE.holz, 16);
  b.zylinder(x, y + 0.782, z, 0.72, 0.72, 0.008, stoff, 16);
  p.physik.zylinder(x, y, z, 1.32, 0.78, true);
  // Mitte: Laterne, Brot, Obst
  p.glueh.zylinder(x, y + 0.82, z, 0.07, 0.05, 0.2, FARBE.bernstein, 6);
  b.zylinder(x, y + 0.79, z, 0.12, 0.09, 0.04, FARBE.messing, 8);
  b.zylinder(x + 0.38, y + 0.79, z + 0.1, 0.12, 0.21, 0.09, FARBE.treibholz, 9);
  for (let i = 0; i < 5; i++) b.kugel(x + 0.38 + Math.cos(i * 1.26) * 0.09, y + 0.9, z + 0.1 + Math.sin(i * 1.26) * 0.09, 0.055, i % 2 ? FARBE.apfel : FARBE.kaese, 1, 0);
  b.quader(x - 0.34, y + 0.805, z - 0.12, 0.44, 0.025, 0.26, FARBE.holzHell, { ry: 0.5 + nr });
  b.kugel(x - 0.34, y + 0.86, z - 0.12, 0.13, FARBE.brot, 0.7);
  for (let i = 0; i < plaetze; i++) {
    const w = (i / plaetze) * Math.PI * 2 + 0.3 + nr * 0.4;
    const c = Math.cos(w);
    const s = Math.sin(w);
    const hx = x + c * 1.72;
    const hz = z + s * 1.72;
    b.zylinder(hx, y + 0.42, hz, 0.23, 0.25, 0.07, FARBE.holzHell, 9);
    for (let k = 0; k < 3; k++) {
      const v = w + (k / 3) * Math.PI * 2;
      b.balken([hx + Math.cos(v) * 0.2, y, hz + Math.sin(v) * 0.2], [hx + Math.cos(v) * 0.12, y + 0.43, hz + Math.sin(v) * 0.12], 0.045, 0.045, FARBE.holzDunkel);
    }
    p.physik.zylinder(hx, y, hz, 0.22, 0.47);
    p.sitz(hx, y + 0.49, hz, Math.atan2(-c, -s));
    b.zylinder(x + c * 1.0, y + 0.782, z + s * 1.0, 0.1, 0.16, 0.02, FARBE.creme, 10);
    b.zylinder(x + c * 0.98 - s * 0.24, y + 0.78, z + s * 0.98 + c * 0.24, 0.04, 0.045, 0.1, FARBE.gruenspan, 7);
  }
}

function kueche(p: Bauplatz): void {
  const b = p.innen;
  const z = -22.7;
  p.block(b, 35.4, BODEN + 0.5, z, 10.4, 1, 0.85, FARBE.taefer);
  p.block(b, 35.4, BODEN + 1.04, z, 10.8, 0.09, 1.15, FARBE.holzHell);
  for (let x = 30.8; x < 41; x += 1.3) b.quader(x, BODEN + 0.5, z + 0.45, 0.9, 0.62, 0.06, FARBE.gruenspan);
  for (const x of [30.4, 40.4]) {
    b.zylinder(x, BODEN + 1.08, z, 0.1, 0.1, 2.1, FARBE.holzDunkel, 7);
    p.laterne(b, x, 2.6, z + 0.3, 7);
  }
  // Sternenbaldachin
  for (let i = 0; i < 12; i++) {
    b.quader(30 + 0.45 + i * 0.9, 3.45, z + 0.1, 0.88, 0.05, 1.7, i % 2 ? FARBE.messing : FARBE.schiefer, { rx: 0.28 });
    b.quader(30 + 0.45 + i * 0.9, 3.1, z + 0.92, 0.88, 0.28, 0.04, i % 2 ? FARBE.messing : FARBE.schiefer);
  }
  const auf = BODEN + 1.09;
  const topf = (x: number, r: number, farbe: number, inhalt: number) => {
    b.zylinder(x, auf, z, r * 0.9, r, 0.34, farbe, 10);
    b.zylinder(x, auf + 0.3, z, r * 0.9, r * 0.9, 0.05, inhalt, 10);
    b.ring(x, auf + 0.34, z, r, 0.025, FARBE.messing, { rx: Math.PI / 2 }, 10);
  };
  topf(31.5, 0.32, FARBE.nacht, 0xc77a3a);
  topf(32.5, 0.32, FARBE.gruenspanDunkel, 0x9fae5b);
  topf(33.4, 0.26, FARBE.stoffRot, 0xe7d9a8);
  for (let i = 0; i < 5; i++) b.kugel(34.4 + i * 0.3, auf + 0.09, z + (i % 2) * 0.2 - 0.1, 0.15, FARBE.brot, 0.7);
  for (let i = 0; i < 2; i++) {
    b.zylinder(36.6 + i * 0.9, auf, z, 0.12, 0.12, 0.16 + i * 0.1, FARBE.creme, 8);
    b.zylinder(36.6 + i * 0.9, auf + 0.16 + i * 0.1, z, 0.34, 0.36, 0.07, FARBE.brot, 12);
    b.zylinder(36.6 + i * 0.9, auf + 0.23 + i * 0.1, z, 0.3, 0.3, 0.03, i ? 0x5a3a6b : FARBE.apfel, 12);
  }
  for (let i = 0; i < 6; i++) b.zylinder(38.6 + (i % 3) * 0.2, auf, z - 0.15 + Math.floor(i / 3) * 0.24, 0.06, 0.07, 0.14, FARBE.gruenspan, 7);
  for (let i = 0; i < 6; i++) b.zylinder(39.6, auf + i * 0.03, z, 0.13, 0.17, 0.025, FARBE.creme, 10);
  // Herd und Regale an der Nordwand
  p.block(b, 33, BODEN + 0.9, -24.6, 2.4, 1.8, 0.9, FARBE.stein);
  p.glueh.quader(33, BODEN + 0.7, -24.13, 1.1, 0.6, 0.04, FARBE.glut);
  b.quader(33, BODEN + 1.06, -24.1, 1.4, 0.12, 0.1, FARBE.steinDunkel);
  b.zylinder(33, 2, -24.65, 0.5, 0.3, 2.2, FARBE.stein, 8);
  p.lampen.push({ x: 33, y: 1.2, z: -23.7, farbe: 0xff8a3c, staerke: 7, reichweite: 6, flackert: true });
  for (const y of [1.5, 2.1, 2.7]) {
    b.quader(37.6, y, -24.8, 4.6, 0.06, 0.4, FARBE.holz);
    for (let i = 0; i < 10; i++) {
      b.zylinder(35.6 + i * 0.44, y + 0.03, -24.8, 0.1, 0.08, 0.2 + ((i * 7 + y * 10) % 3) * 0.07, [FARBE.creme, FARBE.gruenspan, FARBE.stoffRot, FARBE.messing][Math.floor(i * 1.7 + y * 3) % 4], 7);
    }
  }
  p.physik.quader(37.6, 1.5, -24.8, 4.6, 2.6, 0.5);
  p.interaktionen.push({ x: 35.4, y: 1.2, z: z + 0.7, reichweite: 3.4, beschriftung: () => 'Essen aussuchen', handlung: { art: 'station', id: 'essen' } });
}

function kamin(p: Bauplatz): void {
  const b = p.innen;
  const x = 41.5;
  const z = -8;
  for (const v of [-1, 1]) p.block(b, x, BODEN + 0.9, z + v * 1.25, 1.2, 1.8, 0.5, FARBE.stein);
  p.block(b, x - 0.05, BODEN + 2.05, z, 1.4, 0.5, 3.3, FARBE.steinDunkel);
  b.quader(x - 0.1, BODEN + 2.36, z, 1.6, 0.12, 3.6, FARBE.holzDunkel);
  b.quader(41.95, BODEN + 0.9, z, 0.2, 1.8, 2, FARBE.nacht);
  b.zylinder(x + 0.3, BODEN + 2.4, z, 1.15, 0.6, 4.4, FARBE.stein, 6);
  b.quader(x - 0.2, BODEN + 0.04, z, 1.8, 0.08, 3.1, FARBE.steinDunkel);
  p.physik.quader(x + 0.3, 1, z, 0.7, 1.8, 2);
  for (let i = 0; i < 4; i++) b.zylinder(x - 0.05 + i * 0.12, BODEN + 0.16 + (i % 2) * 0.12, z - 0.5, 0.09, 0.08, 1, FARBE.holzDunkel, 6, { rx: Math.PI / 2, ry: 0.2 - i * 0.15 });
  for (let i = 0; i < 7; i++) {
    p.glueh.zylinder(x + 0.1 + (i % 2) * 0.12, BODEN + 0.25, z - 0.45 + i * 0.15, 0.12, 0, 0.45 + (i % 3) * 0.2, [FARBE.glut, FARBE.bernstein, 0x8fd6a0][i % 3], 5);
  }
  p.stimmgabel(b, x - 0.55, BODEN + 2.42, z, 1.1, FARBE.messing, Math.PI / 2);
  for (const v of [-1, 1]) b.zylinder(x - 0.5, BODEN + 2.42, z + v * 1.1, 0.1, 0.14, 0.3, FARBE.gruenspan, 7);
  p.lampen.push({ x: x - 0.7, y: 1.1, z, farbe: 0xff8a3c, staerke: 22, reichweite: 10, flackert: true });
  p.betrachte('kamin', x - 0.6, 1.2, z, 2.6);
}

function empore(p: Bauplatz): void {
  const b = p.innen;
  const y = S.empore;
  const k = S.emporeKante;
  const w0 = S.west + 0.4;
  const w1 = S.ost - 0.4;
  const treppe = 1.7;
  const tiefe = S.sued - 0.4 - k;
  p.physik.quader((w0 + w1) / 2, y - 0.15, k + tiefe / 2, w1 - w0, 0.3, tiefe);
  b.platten(w0, k, w1, S.sued - 0.4, y, 0.7, (i, j) => ((i + j * 2) % 3 ? FARBE.holz : FARBE.holzHell));
  b.quader((w0 + w1) / 2, y - 0.17, k + tiefe / 2, w1 - w0, 0.3, tiefe, FARBE.holzDunkel);
  for (let x = w0 + 1; x < w1; x += 1.6) b.quader(x, y - 0.42, k + tiefe / 2, 0.16, 0.22, tiefe, FARBE.holzDunkel);
  for (const x of [w0 + 4, S.mitteX, w1 - 4]) {
    b.zylinder(x, BODEN, k + 0.3, 0.26, 0.2, y - 0.5, FARBE.holzDunkel, 8);
    b.zylinder(x, BODEN, k + 0.3, 0.34, 0.3, 0.3, FARBE.messing, 8);
    p.physik.zylinder(x, BODEN, k + 0.3, 0.27, y - 0.5, true);
  }
  // Treppe an der Ostwand
  const stufen = 12;
  const hoehe = (y - BODEN) / stufen;
  const lauf = 0.7;
  for (let i = 0; i < stufen; i++) {
    const h = hoehe * (i + 1);
    const z = k - (stufen - i - 0.5) * lauf;
    p.block(b, w1 - treppe / 2, BODEN + h / 2, z, treppe, h, lauf, i % 2 ? FARBE.holz : FARBE.holzHell);
    b.quader(w1 - treppe / 2, BODEN + h - 0.02, z - lauf / 2, treppe, 0.05, 0.08, FARBE.messing);
    b.quader(w1 - treppe, BODEN + h + 0.45, z, 0.05, 0.9, 0.05, FARBE.holzDunkel);
    p.physik.quader(w1 - treppe, BODEN + h + 0.5, z, 0.12, 1.1, lauf, 0, false);
  }
  b.balken([w1 - treppe, BODEN + hoehe + 0.92, k - (stufen - 0.5) * lauf], [w1 - treppe, y + 0.95, k], 0.1, 0.08, FARBE.holz);
  // Geländer
  const ende = w1 - treppe;
  b.quader((w0 + ende) / 2, y + 0.95, k + 0.08, ende - w0, 0.08, 0.12, FARBE.holz);
  for (let x = w0 + 0.2; x <= ende; x += 0.36) b.quader(x, y + 0.47, k + 0.08, 0.05, 0.94, 0.05, FARBE.holzDunkel);
  p.physik.quader((w0 + ende) / 2, y + 0.5, k + 0.08, ende - w0, 1.1, 0.14, 0, false);

  rundtisch(p, 28.6, y, 13.6, FARBE.stoffGruen, 9, 4);
  rundtisch(p, 34, y, 13.8, FARBE.stoffRot, 10, 4);
  // Bücherregal an der Südwand
  p.block(b, 39.3, y + 1.1, S.sued - 0.65, 3, 2.2, 0.4, FARBE.holzDunkel);
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < 17; i++) {
      const h = 0.28 + ((i * 5 + r * 3) % 4) * 0.035;
      b.quader(38 + i * 0.163, y + 0.15 + r * 0.53 + h / 2, S.sued - 0.88, 0.12, h, 0.1, [FARBE.stoffRot, FARBE.stoffBlau, FARBE.creme, FARBE.stoffGruen, FARBE.messing][(i * 3 + r) % 5]);
    }
  }
  p.laterne(b, 31.3, y + 2.4, S.sued - 0.6, 8);
  p.laterne(b, 36.9, y + 2.4, S.sued - 0.6, 8);
  p.laterne(b, 33.5, 2.8, S.sued - 0.6, 8);
  p.banner(b, 'gezeiten', 26.6, 3.2, S.sued - 0.46, Math.PI, 0.95);
}
