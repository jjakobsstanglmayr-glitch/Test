import * as THREE from 'three';
import { FARBE, KLANGLICHT, type Wohngemeinschaft } from '../daten/farben';
import type { Moebel, Raumplan } from '../daten/raeume';
import type { Bauplatz } from './bauplatz';
import { topfpflanze } from './akademie/gemeinsam';

const BUCHFARBEN = [FARBE.stoffRot, FARBE.stoffBlau, FARBE.creme, FARBE.stoffGruen, FARBE.messing, 0x6a4a86];

/** Stellt ein Möbelstück auf. (ox, y, oz) ist die Raummitte auf Bodenhöhe. */
export function stelleAuf(p: Bauplatz, raum: Raumplan, m: Moebel, ox: number, y: number, oz: number): void {
  const [art, mx, mz, grad = 0, zusatz] = m;
  const b = p.innen;
  const w = (grad * Math.PI) / 180;
  const c = Math.cos(w);
  const s = Math.sin(w);
  const x0 = ox + mx;
  const z0 = oz + mz;
  /** Möbelmeter (x seitlich, z nach vorn) in Weltmeter */
  const X = (x: number, z: number) => x0 + x * c + z * s;
  const Z = (x: number, z: number) => z0 - x * s + z * c;
  const q = (x: number, h: number, z: number, sx: number, sy: number, sz: number, f: number, dreh = 0) => b.quader(X(x, z), y + h, Z(x, z), sx, sy, sz, f, { ry: w + dreh });
  const fest = (x: number, z: number, sx: number, h: number, sz: number, kamera = false) => p.physik.quader(X(x, z), y + h / 2, Z(x, z), sx, h, sz, w, kamera);
  const holz = raum.holz ?? FARBE.holz;
  const g = typeof zusatz === 'number' ? zusatz : 1;

  switch (art) {
    case 'tisch':
      if (zusatz === 'lang') {
        q(0, 0.74, 0, 2.9, 0.07, 0.9, holz);
        for (const a of [-1.25, 1.25]) for (const e of [-0.32, 0.32]) q(a, 0.36, e, 0.09, 0.72, 0.09, FARBE.holzDunkel);
        q(-0.8, 0.79, 0, 0.42, 0.03, 0.3, FARBE.creme, 0.2);
        q(0.7, 0.8, 0.05, 0.3, 0.06, 0.22, BUCHFARBEN[Math.abs(Math.round(mx)) % 6], -0.3);
        fest(0, 0, 2.9, 0.78, 0.9);
      } else {
        const r = g * 1.1;
        b.zylinder(x0, y, z0, r * 0.4, 0.1, 0.55, FARBE.holzDunkel, 8);
        b.zylinder(x0, y + 0.55, z0, r, r, 0.07, holz, 12);
        p.glueh.zylinder(x0, y + 0.64, z0, 0.07, 0.05, 0.18, FARBE.bernstein, 6);
        p.physik.zylinder(x0, y, z0, r, 0.65);
      }
      break;
    case 'stuhl':
      q(0, 0.45, 0, 0.46, 0.06, 0.44, holz);
      q(0, 0.82, -0.2, 0.44, 0.5, 0.05, holz);
      for (const a of [-0.18, 0.18]) for (const e of [-0.17, 0.17]) q(a, 0.22, e, 0.05, 0.44, 0.05, FARBE.holzDunkel);
      fest(0, 0, 0.42, 0.48, 0.42);
      p.sitz(x0, y + 0.48, z0, w);
      break;
    case 'sessel':
    case 'sofa': {
      const l = art === 'sofa' ? 2.6 : 1;
      const f = art === 'sofa' ? FARBE.stoffRot : FARBE.stoffBlau;
      q(0, 0.26, 0, l, 0.34, 0.8, f);
      q(0, 0.72, -0.36, l, 0.72, 0.2, f);
      for (const a of [-1, 1]) q(a * (l / 2 + 0.06), 0.42, 0, 0.18, 0.62, 0.84, FARBE.holzDunkel);
      fest(0, -0.1, l + 0.25, 0.46, 0.9);
      for (const a of art === 'sofa' ? [-0.7, 0.7] : [0]) p.sitz(X(a, 0.08), y + 0.45, Z(a, 0.08), w);
      break;
    }
    case 'bett':
    case 'krankenbett': {
      const krank = art === 'krankenbett';
      q(0, 0.26, 0, 1.15, 0.3, 2.2, krank ? FARBE.creme : holz);
      q(0, 0.46, 0.12, 1.05, 0.16, 1.9, krank ? 0xdfeaf0 : raum.wand);
      q(0, 0.56, -0.78, 0.8, 0.14, 0.4, FARBE.creme);
      q(0, 0.7, -1.12, 1.25, 1.1, 0.1, krank ? FARBE.messing : FARBE.holzDunkel);
      if (!krank) {
        for (const a of [-0.6, 0.6]) for (const e of [-1.1, 1.1]) q(a, 1.05, e, 0.08, 2.1, 0.08, FARBE.holzDunkel);
        q(0, 2.12, 0, 1.4, 0.08, 2.4, raum.wand);
        q(0, 1.98, 1.14, 1.3, 0.24, 0.04, FARBE.messing);
        p.interaktionen.push({ x: X(-1, 0.3), y: y + 1, z: Z(-1, 0.3), reichweite: 1.5, beschriftung: () => 'Schlafen', handlung: { art: 'station', id: 'schlafen' } });
      }
      fest(0, 0, 1.2, 0.6, 2.3);
      break;
    }
    case 'regal': {
      const h = raum.hoehe > 6 ? 3.1 : 2.4;
      const frei = zusatz === 'frei';
      q(0, h / 2, 0, 2.2, h, 0.42, FARBE.holzDunkel);
      for (const v of frei ? [1, -1] : [1]) {
        for (let r = 0; r < Math.floor(h / 0.52); r++) {
          q(0, 0.12 + r * 0.52, v * 0.2, 2.1, 0.04, 0.08, holz);
          for (let i = 0; i < 12; i++) {
            const bh = 0.28 + ((i * 5 + r * 3) % 4) * 0.035;
            q(-0.94 + i * 0.17, 0.15 + r * 0.52 + bh / 2, v * 0.215, 0.13, bh, 0.06, BUCHFARBEN[(i * 3 + r + Math.abs(Math.round(mx))) % 6]);
          }
        }
      }
      if (zusatz === 'geheim') p.glueh.quader(X(0.6, 0.27), y + 1.5, Z(0.6, 0.27), 0.12, 0.3, 0.06, KLANGLICHT[2], { ry: w });
      fest(0, 0, 2.2, h, 0.44, true);
      break;
    }
    case 'pult':
      q(0, 0.55, 0, 0.9, 1.1, 0.5, holz);
      b.quader(x0, y + 1.16, z0, 1, 0.06, 0.65, FARBE.holzHell, { ry: w, rx: 0.25 });
      b.quader(x0, y + 1.22, z0, 0.5, 0.05, 0.36, FARBE.creme, { ry: w, rx: 0.25 });
      fest(0, 0, 1, 1.2, 0.6);
      break;
    case 'tafel':
      q(0, 2, 0, 4.6, 2, 0.12, FARBE.holzDunkel);
      q(0, 2, 0.05, 4.3, 1.7, 0.08, 0x2a4038);
      for (let i = 0; i < 9; i++) p.glueh.quader(X(-1.8 + i * 0.45, 0.1), y + 2 + Math.sin(i * 1.3) * 0.45, Z(-1.8 + i * 0.45, 0.1), 0.26, 0.05, 0.02, KLANGLICHT[i % 4], { ry: w, rz: i });
      break;
    case 'kessel':
      b.kugel(x0, y + 0.55 * g, z0, 0.62 * g, FARBE.nacht, 0.85);
      b.zylinder(x0, y + 0.86 * g, z0, 0.6 * g, 0.66 * g, 0.12 * g, FARBE.steinDunkel, 12);
      p.glueh.zylinder(x0, y + 0.97 * g, z0, 0.54 * g, 0.54 * g, 0.02, 0x86f0a0, 12);
      for (let i = 0; i < 5; i++) p.glueh.zylinder(x0 + Math.cos(i * 1.3) * 0.3 * g, y, z0 + Math.sin(i * 1.3) * 0.3 * g, 0.1 * g, 0, 0.3 * g, i % 2 ? FARBE.glut : FARBE.bernstein, 5);
      p.kristall(x0, y + 1.9 * g, z0, 0.12, 1);
      p.lampen.push({ x: x0, y: y + 1.5 * g, z: z0, farbe: 0x86f0a0, staerke: 9 * g, reichweite: 7, flackert: true });
      p.physik.zylinder(x0, y, z0, 0.66 * g, 1 * g);
      break;
    case 'kamin':
      for (const a of [-1, 1]) q(a * 1.05, 0.8, 0, 0.45, 1.6, 0.9, FARBE.stein);
      q(0, 1.8, 0, 2.8, 0.45, 1.05, FARBE.steinDunkel);
      q(0, 2.08, 0.05, 3, 0.1, 1.2, FARBE.holzDunkel);
      q(0, 0.8, -0.3, 1.7, 1.6, 0.2, FARBE.nacht);
      q(0, (raum.hoehe + 2) / 2, -0.15, 1.7, raum.hoehe - 2, 0.7, FARBE.stein);
      for (let i = 0; i < 5; i++) p.glueh.zylinder(X(-0.4 + i * 0.2, 0.05), y + 0.1, Z(-0.4 + i * 0.2, 0.05), 0.12, 0, 0.45 + (i % 3) * 0.2, i % 2 ? FARBE.glut : FARBE.bernstein, 5);
      p.lampen.push({ x: X(0, 0.9), y: y + 1, z: Z(0, 0.9), farbe: 0xff8a3c, staerke: 20, reichweite: 9, flackert: true });
      fest(0, 0, 2.8, 2.1, 1, true);
      break;
    case 'teppich':
      b.zylinder(x0, y + 0.004, z0, g, g, 0.012, FARBE.stoffRot, 20);
      b.zylinder(x0, y + 0.01, z0, g * 0.82, g * 0.82, 0.012, FARBE.messing, 20);
      b.zylinder(x0, y + 0.016, z0, g * 0.78, g * 0.78, 0.012, FARBE.stoffBlau, 20);
      break;
    case 'pflanze':
      topfpflanze(p, b, x0, y, z0, 1.1 * g);
      break;
    case 'schrank':
      q(0, 1.1, 0, 1.6, 2.2, 0.5, holz);
      for (const a of [-0.4, 0.4]) q(a, 1.1, 0.26, 0.72, 2, 0.04, FARBE.holzHell);
      for (let i = 0; i < 4; i++) b.zylinder(X(-0.55 + i * 0.36, 0), y + 2.2, Z(-0.55 + i * 0.36, 0), 0.1, 0.06, 0.24 + (i % 2) * 0.1, KLANGLICHT[i], 7);
      fest(0, 0, 1.6, 2.2, 0.55, true);
      break;
    case 'globus':
      b.zylinder(x0, y, z0, 0.35, 0.08, 0.7, FARBE.holzDunkel, 8);
      b.kugel(x0, y + 1.15, z0, 0.42, 0x4a6fa5, 1, 2);
      b.ring(x0, y + 1.15, z0, 0.5, 0.025, FARBE.messing, { rz: 0.4 });
      b.ring(x0, y + 1.15, z0, 0.56, 0.02, FARBE.messing, { rx: 1.2 });
      p.physik.zylinder(x0, y, z0, 0.5, 1.5);
      break;
    case 'teleskop':
      b.zylinder(x0, y, z0, 1.4, 1.2, 0.3, FARBE.stein, 14);
      b.zylinder(x0, y + 0.3, z0, 0.35, 0.2, 1.5, FARBE.messing, 8);
      b.balken([X(0, 1), y + 1.6, Z(0, 1)], [X(0, -2.2), y + 4.4, Z(0, -2.2)], 0.55, 0.55, FARBE.messing);
      b.balken([X(0, -1.9), y + 4.1, Z(0, -1.9)], [X(0, -2.7), y + 4.85, Z(0, -2.7)], 0.8, 0.8, FARBE.gruenspan);
      b.ring(x0, y + 2.3, z0, 1.1, 0.06, FARBE.messing, { rx: 0.7, ry: w });
      p.physik.zylinder(x0, y, z0, 1.2, 2.4);
      break;
    case 'harfe':
      b.balken([X(-0.5, 0), y + 0.1, Z(-0.5, 0)], [X(-0.6, 0), y + 1.9, Z(-0.6, 0)], 0.12, 0.12, FARBE.messing);
      b.balken([X(-0.6, 0), y + 1.9, Z(-0.6, 0)], [X(0.55, 0), y + 1.5, Z(0.55, 0)], 0.12, 0.12, FARBE.messing);
      b.balken([X(-0.5, 0), y + 0.1, Z(-0.5, 0)], [X(0.55, 0), y + 1.5, Z(0.55, 0)], 0.16, 0.16, holz);
      for (let i = 0; i < 7; i++) {
        const t = (i + 1) / 8;
        p.glueh.quader(X(-0.55 + t * 1.05, 0), y + 0.2 + t * 1.4 + (1 - t) * 0.72, Z(-0.55 + t * 1.05, 0), 0.012, (1 - t) * 1.5, 0.012, KLANGLICHT[i % 4]);
      }
      p.physik.zylinder(x0, y, z0, 0.55, 1.8);
      break;
    case 'beet':
      q(0, 0.4, 0, 2.2, 0.8, 3.6, holz);
      q(0, 0.81, 0, 2, 0.04, 3.4, FARBE.erde);
      for (let i = 0; i < 16; i++) {
        const px = X(-0.8 + (i % 4) * 0.53, -1.4 + Math.floor(i / 4) * 0.93);
        const pz = Z(-0.8 + (i % 4) * 0.53, -1.4 + Math.floor(i / 4) * 0.93);
        const h = 0.35 + ((i * 7 + Math.round(mz)) % 5) * 0.12;
        b.zylinder(px, y + 0.8, pz, 0.16, 0.02, h, i % 2 ? FARBE.blatt : 0x4f8a6a, 5);
        if ((i + Math.round(mz)) % 3 === 0) p.glueh.kugel(px, y + 0.85 + h, pz, 0.09, KLANGLICHT[i % 4], 1, 0);
      }
      fest(0, 0, 2.2, 0.85, 3.6);
      break;
    case 'theke':
      q(0, 0.5, 0, 4, 1, 0.7, holz);
      q(0, 1.04, 0, 4.2, 0.08, 0.9, FARBE.holzHell);
      for (let i = 0; i < 4; i++) q(-1.5 + i, 0.5, 0.37, 0.8, 0.7, 0.04, FARBE.taefer);
      q(1.2, 1.2, 0, 0.5, 0.24, 0.36, FARBE.stoffRot, 0.3);
      p.glueh.zylinder(X(-1.4, 0), y + 1.08, Z(-1.4, 0), 0.09, 0.06, 0.26, FARBE.bernstein, 6);
      fest(0, 0, 4.2, 1.1, 0.9);
      break;
    case 'runenstein':
      b.zylinder(x0, y, z0, 1.1 * g, 0.95 * g, 0.28, FARBE.steinDunkel, 9);
      p.rune(x0, y + 0.29, z0, 0.75 * g, Math.abs(Math.round(mx * 3 + mz)));
      p.kristall(x0, y + 1.3 + g * 0.4, z0, 0.22 * g, 2);
      p.lampen.push({ x: x0, y: y + 1.5, z: z0, farbe: 0xc79bff, staerke: 8 * g, reichweite: 8 });
      p.physik.zylinder(x0, y, z0, 1.05 * g, 0.28);
      break;
    case 'truhe':
      q(0, 0.28, 0, 1.1, 0.56, 0.65, holz);
      q(0, 0.6, 0, 1.14, 0.12, 0.7, FARBE.holzDunkel);
      for (const a of [-0.4, 0.4]) q(a, 0.34, 0, 0.08, 0.68, 0.72, FARBE.messing);
      fest(0, 0, 1.1, 0.66, 0.7);
      break;
    case 'saeule':
      b.zylinder(x0, y, z0, 0.6, 0.45, 0.5, FARBE.sandstein, 10);
      b.zylinder(x0, y + 0.5, z0, 0.38, 0.34, raum.hoehe - 1, raum.wand, 10);
      b.zylinder(x0, y + raum.hoehe - 0.6, z0, 0.36, 0.7, 0.7, FARBE.sandstein, 10);
      p.laterne(b, x0, y + 2.6, z0 + 0.52, 9);
      p.physik.zylinder(x0, y, z0, 0.42, raum.hoehe, true);
      break;
    case 'banner':
      p.banner(b, zusatz as Wohngemeinschaft, x0, y + 3.6, z0, w, 1.1);
      break;
    case 'kristall':
      p.kristall(x0, y + 3.1, z0, 0.22, g);
      break;
    case 'buecherstapel':
      for (let i = 0; i < 7; i++) q((i % 2) * 0.05, 0.05 + i * 0.1, 0, 0.46, 0.09, 0.34, BUCHFARBEN[i % 6], i * 0.5);
      p.physik.zylinder(x0, y, z0, 0.3, 0.7);
      break;
    case 'wandbild':
      q(0, 2, 0, g + 0.3, 3.2, 0.1, FARBE.messing);
      q(0, 2, 0.05, g, 2.9, 0.08, 0x2f3358);
      p.glueh.form(new THREE.Shape(Array.from({ length: 12 }, (_, i) => new THREE.Vector2(Math.cos(i * 0.5236) * 0.5, Math.sin(i * 0.5236) * 0.5))), 0.02, X(0, 0.1), y + 2.7, Z(0, 0.1), 0xf4e3c8, { ry: w });
      for (let i = 0; i < 9; i++) p.glueh.quader(X(-1 + i * 0.25, 0.1), y + 1.2 + Math.sin(i) * 0.15, Z(-1 + i * 0.25, 0.1), 0.2, 0.04, 0.02, KLANGLICHT[1], { ry: w, rz: Math.cos(i) * 0.4 });
      break;
    case 'orgel':
      q(0, 0.5, 0, 2.4, 1, 0.7, holz);
      for (let i = 0; i < 11; i++) b.zylinder(X(-1.05 + i * 0.21, -0.1), y + 1, Z(-1.05 + i * 0.21, -0.1), 0.08, 0.09, 1.4 + Math.abs(5 - i) * 0.22, FARBE.messing, 7);
      q(0, 1, 0.35, 1.8, 0.06, 0.25, FARBE.creme);
      fest(0, 0, 2.4, 2.4, 0.8, true);
      break;
    case 'sternkarte':
      q(0, 2.3, 0, 3, 2.2, 0.08, FARBE.messing);
      q(0, 2.3, 0.04, 2.8, 2, 0.06, 0x1c1c52);
      for (let i = 0; i < 16; i++) p.glueh.quader(X(-1.2 + ((i * 37) % 24) / 10, 0.08), y + 1.5 + ((i * 53) % 16) / 10, Z(-1.2 + ((i * 37) % 24) / 10, 0.08), 0.07, 0.07, 0.02, KLANGLICHT[i % 4], { ry: w, rz: 0.78 });
      break;
    case 'fels':
      b.kugel(x0, y + 0.3, z0, g, FARBE.felsDunkel, 0.9, 1);
      b.zylinder(x0 + g * 0.5, y, z0 + g * 0.4, g * 0.5, 0.1, g * 1.8, FARBE.fels, 6);
      p.physik.zylinder(x0, y, z0, g * 0.95, 3, true);
      break;
    case 'kristallgruppe':
      p.kristallgruppe(x0, y, z0, 1.2 * g, Math.abs(Math.round(mx)));
      p.lampen.push({ x: x0, y: y + g, z: z0, farbe: KLANGLICHT[Math.abs(Math.round(mx)) % 4], staerke: 7 * g, reichweite: 8 });
      p.physik.zylinder(x0, y, z0, 0.35 * g, 1);
      break;
    case 'schreibtisch': {
      const l = zusatz === 'gross' ? 2.2 : 1.5;
      q(0, 0.74, 0, l, 0.07, 0.8, holz);
      for (const a of [-1, 1]) q(a * (l / 2 - 0.25), 0.36, 0, 0.42, 0.72, 0.7, FARBE.holzDunkel);
      q(-0.3, 0.79, 0, 0.4, 0.03, 0.3, FARBE.creme, 0.15);
      p.glueh.zylinder(X(l / 2 - 0.25, 0), y + 0.78, Z(l / 2 - 0.25, 0), 0.08, 0.05, 0.22, FARBE.bernstein, 6);
      p.lampen.push({ x: X(0, 0), y: y + 1.5, z: Z(0, 0), farbe: 0xffb765, staerke: 6, reichweite: 6 });
      fest(0, 0, l, 0.8, 0.8);
      break;
    }
    case 'spiegel':
      q(0, 1.3, 0, 1, 2.4, 0.08, FARBE.messing);
      q(0, 1.3, 0.04, 0.8, 2.2, 0.06, 0x9fb8d0);
      break;
  }
}
