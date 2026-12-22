import { FARBE } from '../daten/farben';
import { zufallsquelle } from '../kern/zufall';
import type { Bauplatz } from './bauplatz';
import { bank } from './akademie/gemeinsam';
import { hoflaterne } from './akademie/hof';
import { MEERESHOEHE, type Gelaende } from './gelaende';

const DORF = MEERESHOEHE + 2.6;

/** Gewächshäuser, Wärterinnenhütte mit Gehege, Hafendorf und Höhleneingang. */
export function baueUmland(p: Bauplatz, g: Gelaende): void {
  glashaus(p, 30, 35, 0);
  glashaus(p, 41, 36, 0);
  haus(p, { x: -52, z: 42, y: g.hoehe(-52, 42), breite: 8, tiefe: 7, hoehe: 3, wand: FARBE.holz, dach: 0x4f6a4a, tuer: 'o' });
  gehege(p, g);

  const d = DORF;
  haus(p, { x: 84, z: 130.5, y: d, breite: 8, tiefe: 7, hoehe: 4, wand: 0xa07888, dach: FARBE.schiefer, tuer: 's' });
  haus(p, { x: 73, z: 134, y: d, breite: 6, tiefe: 6, hoehe: 3.6, wand: 0x8f8aa8, dach: 0x6a3f56, tuer: 's', zu: true });
  haus(p, { x: 95, z: 135, y: d, breite: 6, tiefe: 6, hoehe: 4.4, wand: 0xa89878, dach: 0x3f5a66, tuer: 's', zu: true });
  haus(p, { x: 70, z: 147, y: d, breite: 6, tiefe: 6.5, hoehe: 3.4, wand: 0x90a08a, dach: FARBE.schiefer, tuer: 'o', zu: true });
  haus(p, { x: 99, z: 146, y: d, breite: 6, tiefe: 6, hoehe: 3.8, wand: 0xa08070, dach: 0x5a4a86, tuer: 'w', zu: true });
  // Dorfplatz mit Brunnen
  p.aussen.zylinder(84, d, 145, 1.5, 1.4, 0.7, FARBE.stein, 10);
  p.aussen.zylinder(84, d + 0.68, 145, 1.1, 1.1, 0.03, 0x4a7fc0, 10);
  p.kristall(84, d + 2.2, 145, 0.4, 2);
  p.lampen.push({ x: 84, y: d + 2.2, z: 145, farbe: 0xc79bff, staerke: 16, reichweite: 12 });
  p.physik.zylinder(84, d, 145, 1.5, 0.8);
  for (let i = 0; i < 6; i++) p.rune(84 + Math.cos(i * 1.047) * 3.6, d + 0.05, 145 + Math.sin(i * 1.047) * 3.6, 0.5, i);
  for (const [x, z, r] of [[79, 142, 0.9], [89, 142, -0.9], [84, 150.4, Math.PI]]) bank(p, p.aussen, x, d, z, r);
  for (const [x, z] of [[77, 139], [91, 139], [77, 151], [91, 151]]) hoflaterne(p, x, z, d);

  // Steg mit Boot
  for (let i = 0; i < 16; i++) {
    const z = 154 + i * 1.6;
    p.aussen.quader(88, d - 0.1, z, 2.6, 0.14, 1.5, i % 2 ? FARBE.treibholz : FARBE.holz);
    if (i % 3 === 0) for (const v of [-1.2, 1.2]) p.aussen.zylinder(88 + v, d - 8, z, 0.14, 0.12, 8.8, FARBE.holzDunkel, 6);
  }
  p.physik.quader(88, d - 0.15, 166, 2.6, 0.3, 25.6);
  hoflaterne(p, 89, 178, d);
  const bx = 92;
  const bz = 172;
  p.aussen.quader(bx, MEERESHOEHE + 0.4, bz, 2.4, 1, 6, FARBE.holz);
  p.aussen.balken([bx, MEERESHOEHE + 0.3, bz + 2.9], [bx, MEERESHOEHE + 1.6, bz + 4.8], 1.4, 0.9, FARBE.holz);
  p.aussen.quader(bx, MEERESHOEHE + 0.95, bz, 2.7, 0.14, 6.2, FARBE.messing);
  p.aussen.zylinder(bx, MEERESHOEHE + 0.9, bz + 0.4, 0.12, 0.08, 6.5, FARBE.holzDunkel, 6);
  p.aussen.dreieck([bx, MEERESHOEHE + 7, bz + 0.3], [bx, MEERESHOEHE + 2, bz + 0.3], [bx, MEERESHOEHE + 2, bz - 2.8], 0xcfc6e8);
  p.aussen.dreieck([bx, MEERESHOEHE + 7, bz + 0.3], [bx, MEERESHOEHE + 2, bz - 2.8], [bx, MEERESHOEHE + 2, bz + 0.3], 0xcfc6e8);
  p.kristall(bx, MEERESHOEHE + 7.6, bz + 0.4, 0.22, 1);

  hoehleneingang(p, g);
}

function glashaus(p: Bauplatz, x: number, z: number, y: number): void {
  const b = p.aussen;
  const hb = 4;
  const ht = 6;
  const h = 3;
  p.physik.quader(x, y + 2, z, hb * 2, 5, ht * 2);
  b.quader(x, y + 0.35, z, hb * 2 + 0.3, 0.9, ht * 2 + 0.3, FARBE.kalk);
  b.quader(x, y + 0.82, z, hb * 2 + 0.4, 0.08, ht * 2 + 0.4, FARBE.sandstein);
  for (const v of [-1, 1]) {
    p.glas.quader(x + v * hb, y + 1.9, z, 0.05, 2.2, ht * 2, 0xbfe8d8);
    p.glas.quader(x, y + 1.9, z + v * ht, hb * 2, 2.2, 0.05, 0xbfe8d8);
  }
  p.glas.tonne({ achse: 'z', von: z - ht, bis: z + ht, quer: x, halb: hb, y: y + h, hoehe: 4.4, bahnen: 8, laenge: 1.5, innen: false, farbe: () => 0xc8e8ff });
  for (let i = 0; i <= 6; i++) {
    const zz = z - ht + i * 2;
    for (const v of [-1, 1]) {
      b.quader(x + v * hb, y + 1.9, zz, 0.12, 2.3, 0.12, FARBE.gruenspanDunkel);
      b.balken([x + v * hb, y + h, zz], [x + v * hb * 0.62, y + h + 2.75, zz], 0.1, 0.1, FARBE.gruenspanDunkel);
      b.balken([x + v * hb * 0.62, y + h + 2.75, zz], [x, y + h + 4.4, zz], 0.1, 0.1, FARBE.gruenspanDunkel);
    }
  }
  for (let i = 0; i < 26; i++) {
    const px = x + (((i * 37) % 60) / 10 - 3);
    const pz = z + (((i * 53) % 100) / 10 - 5);
    b.zylinder(px, y + 0.8, pz, 0.4, 0.05, 0.9 + (i % 5) * 0.4, i % 2 ? FARBE.blatt : 0x7f55a8, 5);
    if (i % 4 === 0) p.glueh.kugel(px, y + 1.9 + (i % 5) * 0.4, pz, 0.13, 0xffcf7a, 1, 0);
  }
  b.quader(x, y + 1.4, z - ht - 0.06, 1.9, 2.8, 0.16, FARBE.gruenspanDunkel);
  b.quader(x, y + 1.35, z - ht - 0.14, 1.5, 2.5, 0.08, FARBE.holz);
  b.quader(x, y + 0.03, z - ht - 0.8, 2.4, 0.1, 1.4, FARBE.sandstein);
  p.lampen.push({ x, y: y + 2.6, z: z - ht - 1, farbe: 0xd8ffc0, staerke: 10, reichweite: 9 });
}

interface Hausplan { x: number; z: number; y: number; breite: number; tiefe: number; hoehe: number; wand: number; dach: number; tuer: 's' | 'o' | 'w'; zu?: boolean }

function haus(p: Bauplatz, h: Hausplan): void {
  const b = p.aussen;
  const { x, z, y } = h;
  b.quader(x, y + 0.1, z, h.breite + 0.4, 0.9, h.tiefe + 0.4, FARBE.stein);
  p.block(b, x, y + h.hoehe / 2, z, h.breite, h.hoehe, h.tiefe, h.wand);
  const halb = h.tiefe / 2 + 0.6;
  b.tonne({ achse: 'x', von: x - h.breite / 2 - 0.5, bis: x + h.breite / 2 + 0.5, quer: z, halb, y: y + h.hoehe - 0.1, hoehe: halb * 1.35, bahnen: 8, laenge: 1.1, innen: false, farbe: () => h.dach });
  b.tonne({ achse: 'x', von: x - h.breite / 2, bis: x + h.breite / 2, quer: z, halb: h.tiefe / 2, y: y + h.hoehe - 0.1, hoehe: h.tiefe / 2 * 1.3, bahnen: 8, laenge: 9, innen: true, farbe: () => FARBE.holzDunkel });
  for (const v of [-1, 1]) {
    // Giebel als Stufen aus Brettern
    for (let i = 0; i < 5; i++) b.quader(x + v * (h.breite / 2 - 0.1), y + h.hoehe + i * 0.8 + 0.3, z, 0.18, 0.8, h.tiefe * (1 - (i * 0.2) ** 1.6) * 0.96, h.wand);
    for (const e of [-1, 1]) b.quader(x + v * h.breite / 2, y + h.hoehe / 2, z + e * h.tiefe / 2, 0.3, h.hoehe, 0.3, FARBE.holzDunkel);
  }
  b.quader(x + h.breite * 0.25, y + h.hoehe + 2.4, z - 1, 0.8, 3.4, 0.8, FARBE.stein);
  const [tx, tz] = h.tuer === 's' ? [0, h.tiefe / 2] : [h.tuer === 'o' ? h.breite / 2 : -h.breite / 2, 0];
  const quer = h.tuer !== 's';
  b.quader(x + tx, y + 1.15, z + tz, quer ? 0.2 : 1.5, 2.4, quer ? 1.5 : 0.2, FARBE.sandstein);
  b.quader(x + tx * 1.02, y + 1.1, z + tz * 1.02, quer ? 0.2 : 1.15, 2.2, quer ? 1.15 : 0.2, h.zu ? FARBE.gruenspanDunkel : FARBE.holz);
  for (const v of [-1, 1]) {
    const e = v * (quer ? h.tiefe : h.breite) * 0.32;
    p.glueh.quader(x + (quer ? tx * 1.01 : e), y + 1.8, z + (quer ? e : tz * 1.01), quer ? 0.12 : 0.9, 1, quer ? 0.9 : 0.12, 0xe0a75c);
    b.quader(x + (quer ? tx * 1.02 : e), y + 1.8, z + (quer ? e : tz * 1.02), quer ? 0.14 : 0.06, 1, quer ? 0.06 : 0.14, FARBE.holzDunkel);
  }
  p.laterne(b, x + (quer ? tx * 1.1 : 1.05), y + 2.3, z + (quer ? 1.05 : tz * 1.1), 9);
}

export const GEHEGE = { x: -66, z: 54, halb: 8 };

function gehege(p: Bauplatz, g: Gelaende): void {
  const { x, z, halb } = GEHEGE;
  const n = 7;
  for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
    for (let i = 0; i < n; i++) {
      const t0 = i / n;
      const t1 = (i + 1) / n;
      const [x0, z0] = [x + (ax + (bx - ax) * t0) * halb, z + (az + (bz - az) * t0) * halb];
      const [x1, z1] = [x + (ax + (bx - ax) * t1) * halb, z + (az + (bz - az) * t1) * halb];
      const y0 = g.hoehe(x0, z0);
      const y1 = g.hoehe(x1, z1);
      p.aussen.zylinder(x0, y0 - 0.3, z0, 0.13, 0.1, 1.6, FARBE.holzDunkel, 6);
      for (const h of [0.5, 1.05]) p.aussen.balken([x0, y0 + h, z0], [x1, y1 + h, z1], 0.08, 0.12, FARBE.holz);
      p.physik.quader((x0 + x1) / 2, (y0 + y1) / 2 + 0.5, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.15, 2.4, Math.abs(z1 - z0) + 0.15, 0, false);
    }
  }
  p.kristallgruppe(x - 5, g.hoehe(x - 5, z - 5), z - 5, 1.6, 1);
  p.aussen.zylinder(x + 4, g.hoehe(x + 4, z - 4), z - 4, 0.9, 1, 0.5, FARBE.stein, 9);
  p.aussen.zylinder(x + 4, g.hoehe(x + 4, z - 4) + 0.45, z - 4, 0.8, 0.8, 0.03, 0x4a7fc0, 9);
  p.interaktionen.push({ x: x + halb + 0.4, y: g.hoehe(x + halb, z) + 1, z, reichweite: 2.6, beschriftung: () => 'Zauberwesen füttern', handlung: { art: 'station', id: 'fuettern' } });
}

function hoehleneingang(p: Bauplatz, g: Gelaende): void {
  const x = -26;
  const z = 155;
  const y = g.hoehe(x, z + 5);
  const zufall = zufallsquelle(3);
  for (let i = 0; i < 26; i++) {
    const w = (i / 26) * Math.PI * 2;
    const r = 4 + zufall() * 2.4;
    const px = x + Math.cos(w) * r;
    const pz = z - 1 + Math.sin(w) * r * 0.75;
    if (Math.abs(px - x) < 2.4 && pz > z + 1.5) continue;
    const s = 2 + zufall() * 1.8;
    p.aussen.kugel(px, y + zufall() * 3.4, pz, s, zufall() < 0.5 ? FARBE.fels : FARBE.felsDunkel, 1.2, 0);
  }
  p.aussen.kugel(x, y + 6.5, z - 0.5, 5, FARBE.fels, 0.7, 1);
  p.physik.zylinder(x, y - 2, z - 0.4, 4.4, 9, true);
  p.aussen.quader(x, y + 1.6, z + 3.6, 3.4, 3.6, 0.8, FARBE.nacht);
  for (let i = 0; i < 3; i++) p.glueh.ring(x, y + 1.6, z + 4.05, 0.5 + i * 0.4, 0.03, [0x8ff0dc, 0xc79bff, 0xffcf7a][i], undefined, 18);
  for (const v of [-1, 1]) {
    p.aussen.zylinder(x + v * 2, y - 0.5, z + 4, 0.6, 0.4, 4.4, FARBE.felsDunkel, 6);
    p.kristallgruppe(x + v * 3.4, y, z + 4.8, 1.3, v + 1);
  }
  p.lampen.push({ x, y: y + 2, z: z + 5.4, farbe: 0x8ff0dc, staerke: 14, reichweite: 11 });
}
