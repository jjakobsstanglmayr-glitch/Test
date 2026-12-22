import { FARBE } from '../../daten/farben';
import type { Bauplatz } from '../bauplatz';
import type { Gelaende } from '../gelaende';
import { wand, type Oeffnung } from '../wand';
import { bank } from './gemeinsam';

const HOFSTEINE = [0xbfae8e, 0xb3a283, 0xc9b999, 0xa99a80];
const Y = 0.05;

/** Strahlt Pflasterringe um den Brunnen aus und legt Wege zu allen Türen. */
export function baueHof(p: Bauplatz, gelaende: Gelaende): void {
  const b = p.aussen;
  const ton = (i: number, k: number) => HOFSTEINE[(i * 3 + k * 5 + i * k) % 4];
  for (let ring = 0; ring < 8; ring++) {
    const r0 = 1.5 + ring * 0.9;
    const n = 12 + ring * 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const c = ((i + 0.94) / n) * Math.PI * 2;
      const r1 = r0 + 0.84;
      b.viereck([Math.cos(a) * r1, Y, Math.sin(a) * r1], [Math.cos(a) * r0, Y, Math.sin(a) * r0], [Math.cos(c) * r0, Y, Math.sin(c) * r0], [Math.cos(c) * r1, Y, Math.sin(c) * r1],
        ring % 3 === 2 ? FARBE.schieferHell : ton(i, ring));
    }
  }
  b.platten(-1.8, -17.6, 1.8, -8.2, Y - 0.01, 0.9, ton);
  b.platten(-1.8, 8.2, 1.8, 20, Y - 0.01, 0.9, ton);
  b.platten(8.2, 4.6, 24, 7.4, Y - 0.01, 0.9, ton);
  b.platten(5.5, 4.6, 8.2, 7.4, Y - 0.02, 0.9, ton);
  b.platten(-26, -1.4, -8.2, 1.4, Y - 0.01, 0.9, ton);
  for (const [x, z, sx, sz] of [[0, -17.3, 3.4, 0.7], [23.7, 6, 0.9, 3.4]]) p.block(b, x, 0.1, z, sx, 0.2, sz, FARBE.sandstein);

  // Stimmbrunnen
  b.zylinder(0, 0, 0, 2.5, 2.4, 0.55, FARBE.sandstein, 16);
  b.zylinder(0, 0.55, 0, 2.6, 2.6, 0.1, FARBE.kalkDunkel, 16);
  b.zylinder(0, 0.645, 0, 2.2, 2.2, 0.01, 0x3f97a3, 16);
  b.zylinder(0, 0.6, 0, 0.7, 0.5, 0.5, FARBE.stein, 8);
  p.stimmgabel(b, 0, 1.1, 0, 3.6, FARBE.gruenspan, 0.5);
  p.physik.zylinder(0, 0, 0, 2.6, 0.7, true);
  p.physik.zylinder(0, 0, 0, 0.6, 4, true);
  p.betrachte('brunnen', 0, 1.2, 0, 4);

  // Runenkreis und schwebende Kristalle um den Brunnen
  for (let i = 0; i < 8; i++) {
    const w = (i / 8) * Math.PI * 2 + 0.2;
    p.rune(Math.cos(w) * 5.4, Y + 0.02, Math.sin(w) * 5.4, 0.62, i);
    p.kristall(Math.cos(w) * 1.7, 3 + (i % 2) * 0.7, Math.sin(w) * 1.7, 0.2, i, 1);
  }
  p.lampen.push({ x: 0, y: 3.4, z: 0, farbe: 0x9fe8ff, staerke: 26, reichweite: 14 });

  // Beete, Bänke, Laternen
  for (const [vx, vz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = vx * 14;
    const z = vz * (vz > 0 ? 12.6 : 10.6);
    p.block(b, x, 0.2, z, 7, 0.5, 4.2, FARBE.sandstein);
    b.quader(x, 0.46, z, 6.6, 0.04, 3.8, FARBE.erde);
    for (let i = 0; i < 46; i++) {
      const px = x + (((i * 61) % 100) / 100 - 0.5) * 6.2;
      const pz = z + (((i * 37) % 100) / 100 - 0.5) * 3.4;
      const h = 0.3 + ((i * 13) % 7) * 0.05;
      b.zylinder(px, 0.46, pz, 0.12, 0.02, h, i % 2 ? FARBE.blatt : FARBE.stoffGruen, 4);
      if (i % 3) b.kugel(px, 0.5 + h, pz, 0.07, [0xe9a34b, 0xd9657a, 0xf3e6c0, 0x7f86c9][(i + vx + vz + 4) % 4], 1, 0);
    }
    bank(p, b, vx * 9.2, 0, vz * 7.2, Math.atan2(-vx, -vz));
    hoflaterne(p, vx * 7.2, vz * 10.4, 0);
  }

  // Südmauer mit Torhaus
  const mauer = { unten: -1, dicke: 0.8, farbeAussen: FARBE.kalk };
  wand(p, { ...mauer, achse: 'x', fest: 18, von: -24.4, bis: -3.6, oben: 3.2 });
  wand(p, { ...mauer, achse: 'x', fest: 18, von: 3.6, bis: 24.2, oben: 3.2 });
  for (const [a, c] of [[-24.4, -3.6], [3.6, 24.2]]) {
    b.quader((a + c) / 2, 3.3, 18, c - a, 0.25, 1.1, FARBE.schiefer);
    for (let x = a + 0.8; x < c - 0.4; x += 1.7) b.quader(x, 3.75, 18, 0.95, 0.7, 0.8, FARBE.kalk);
  }
  wand(p, { ...mauer, achse: 'x', fest: 18, von: -3.6, bis: 3.6, oben: 5.8, dicke: 1.8,
    oeffnungen: [{ mitte: 0, breite: 3.6, unten: -1, oben: 5.1, art: 'tuer', bogen: true }] });
  b.quader(0, 5.95, 18, 7.6, 0.35, 2.3, FARBE.sandstein);
  for (const v of [-1, 1]) {
    b.zylinder(v * 4.2, -1, 18, 1.35, 1.2, 8, FARBE.kalk, 10);
    b.zylinder(v * 4.2, 7, 18, 1.65, 0, 5, FARBE.schiefer, 10);
    b.zylinder(v * 4.2, 6.6, 18, 1.4, 1.4, 0.4, FARBE.sandstein, 10);
    p.physik.zylinder(v * 4.2, -1, 18, 1.3, 8, true);
    p.laterne(b, v * 2.6, 3.4, 16.9, 10);
    p.laterne(b, v * 2.6, 3.4, 19.1, 10);
  }
  p.stimmgabel(b, 0, 6.1, 18, 2.6, FARBE.gruenspan);

  // Westliche Arkade mit Blick aufs Meer
  const boegen: Oeffnung[] = [];
  for (let z = -13.5; z <= 13.6; z += 4.5) boegen.push({ mitte: z, breite: 3, unten: -1, oben: 4.15, art: 'tuer', bogen: true });
  wand(p, { ...mauer, achse: 'z', fest: -24, von: -17.65, bis: 18.4, oben: 4.5, dicke: 0.9, oeffnungen: boegen });
  b.quader(-24, 4.6, 0.3, 1.4, 0.3, 36.2, FARBE.sandstein);
  b.quader(-24, 4.85, 0.3, 1, 0.24, 36, FARBE.schiefer);

  // Westterrasse
  b.platten(-36, -12, -24.5, 12, Y - 0.02, 1.2, ton);
  const bruestung = (x: number, z: number, sx: number, sz: number) => {
    p.block(b, x, 0.2, z, sx, 1.4, sz, FARBE.kalk, 0, false);
    b.quader(x, 0.95, z, sx + 0.16, 0.12, sz + 0.16, FARBE.sandstein);
  };
  bruestung(-36.2, 0, 0.45, 24.4);
  bruestung(-34, -12.2, 4.4, 0.45);
  bruestung(-34, 12.2, 4.4, 0.45);
  for (const z of [-8, 8]) bank(p, b, -33.6, 0, z, -Math.PI / 2);
  for (const z of [-11.4, 11.4]) hoflaterne(p, -35.2, z, 0);
  // Fernrohr
  b.zylinder(-35, 0, 0, 0.3, 0.08, 1.15, FARBE.holzDunkel, 6);
  b.balken([-34.5, 1.15, 0], [-35.6, 1.45, 0], 0.17, 0.17, FARBE.messing);
  b.balken([-35.5, 1.42, 0], [-35.85, 1.52, 0], 0.24, 0.24, FARBE.gruenspan);
  p.physik.zylinder(-35, 0, 0, 0.3, 1.5);
  p.betrachte('fernrohr', -35, 1.2, 0, 2.2);

  // Klangstein am Klippenweg
  const [kx, kz] = [11.5, 47];
  const ky = gelaende.hoehe(kx, kz);
  b.quader(kx, ky + 1.1, kz, 1.5, 2.9, 0.5, FARBE.steinDunkel, { ry: -1.1, rz: 0.06 });
  for (let i = 0; i < 5; i++) b.quader(kx - 0.24, ky + 0.8 + i * 0.26, kz - 0.12, 0.9 - i * 0.12, 0.05, 0.06, FARBE.gruenspan, { ry: -1.1 });
  p.physik.quader(kx, ky + 1.1, kz, 1.5, 2.9, 0.5, -1.1);
  p.betrachte('klangstein', kx, ky + 1.3, kz, 2.4);
}

export function hoflaterne(p: Bauplatz, x: number, z: number, y: number): void {
  p.aussen.zylinder(x, y - 0.3, z, 0.2, 0.14, 0.55, FARBE.steinDunkel, 7);
  p.aussen.zylinder(x, y + 0.2, z, 0.07, 0.05, 2.5, FARBE.gruenspanDunkel, 6);
  p.aussen.ring(x, y + 2.75, z, 0.2, 0.035, FARBE.messing, { rx: Math.PI / 2 }, 8);
  p.kristall(x, y + 3.15, z, 0.24, 0);
  p.lampen.push({ x, y: y + 3.1, z, farbe: 0xffc070, staerke: 15, reichweite: 12 });
  p.physik.zylinder(x, y, z, 0.16, 3);
}
