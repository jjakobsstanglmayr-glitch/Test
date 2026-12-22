import * as THREE from 'three';
import { FARBE } from '../../daten/farben';
import type { Bauplatz } from '../bauplatz';
import { spitzbogen } from '../bogen';
import { wand, type Oeffnung } from '../wand';
import { bank, bogentuer, topfpflanze, tueroeffnung } from './gemeinsam';
import { BODEN, GANG as G, SAAL } from './masse';

const fenster = (mitte: number): Oeffnung => ({ mitte, breite: 1.7, unten: 1.15, oben: 3.75, art: 'fenster', bogen: true });

/** Der Flur zwischen Klangsaal, Hof und Großem Turm. */
export function baueRunengang(p: Bauplatz): void {
  const b = p.innen;
  const lang = { achse: 'x' as const, von: G.west, bis: G.ost, unten: -0.6, oben: G.traufe + 0.4, dicke: G.dicke, sockel: BODEN + 0.6 + 0.85 };
  wand(p, { ...lang, fest: G.sued, innenSeite: -1, oeffnungen: [fenster(-19.5), fenster(-14.5), fenster(-9.5), fenster(-4.6), tueroeffnung(0), fenster(4.6), fenster(9.5), fenster(14.5), fenster(19.5)] });
  wand(p, { ...lang, fest: G.nord, innenSeite: 1, oeffnungen: [fenster(-19), fenster(-14.5), tueroeffnung(0), fenster(14.5), fenster(19)] });
  wand(p, { ...lang, achse: 'z', fest: G.west, von: G.nord - 0.35, bis: G.sued + 0.35, innenSeite: 1, oeffnungen: [tueroeffnung(G.mitteZ)] });
  bogentuer(p, 0, G.sued, 'x');
  bogentuer(p, 0, G.nord, 'x', 'tuer_turm');
  bogentuer(p, G.west, G.mitteZ, 'z', 'tuer_west');

  // Stirnseiten unter dem Gewölbe
  const stirn = (halb: number, hoehe: number) => new THREE.Shape(spitzbogen(halb, hoehe).umriss());
  b.form(stirn(G.halb + 0.3, G.wolbung + 0.05), 0.35, G.west, G.traufe, G.mitteZ, FARBE.putzInnen, { ry: Math.PI / 2 }, 10);
  p.aussen.form(stirn(G.halb + 0.8, G.wolbung + 0.9), 0.35, G.west - 0.35, G.traufe, G.mitteZ, FARBE.kalk, { ry: Math.PI / 2 }, 10);
  // Im Gang ist die Saalwand innen verputzt
  const x = SAAL.west - SAAL.dicke / 2 - 0.06;
  for (const v of [-1, 1]) b.quader(x, 2, G.mitteZ + v * (G.halb + 1.2) / 2, 0.1, 4, G.halb - 1.2, FARBE.putzInnen);
  b.quader(x, 5.45, G.mitteZ, 0.1, 3, G.halb * 2, FARBE.putzInnen);

  // Boden mit Läufer
  b.platten(G.west, G.nord, G.ost, G.sued, BODEN, 0.75, (i, k) => ((i + k) % 2 ? FARBE.fliese : FARBE.flieseDunkel));
  p.physik.quader(0, BODEN - 0.5, G.mitteZ, G.ost - G.west, 1, G.sued - G.nord);
  b.platten(G.west + 1.5, G.mitteZ - 0.85, G.ost - 1.5, G.mitteZ + 0.85, BODEN + 0.012, 0.85, (i) => (i % 6 === 0 ? FARBE.messing : FARBE.stoffBlau));

  b.tonne({ achse: 'x', von: G.west, bis: G.ost, quer: G.mitteZ, halb: G.halb + 0.02, y: G.traufe, hoehe: G.wolbung, bahnen: 10, laenge: 1.6, innen: true,
    farbe: (bahn) => (bahn % 2 ? 0xded0b2 : FARBE.putzInnen) });
  p.aussen.tonne({ achse: 'x', von: G.west - 0.5, bis: G.ost, quer: G.mitteZ, halb: G.halb + 1.1, y: G.traufe, hoehe: G.wolbung + 1.6, bahnen: 12, laenge: 1.4, innen: false,
    farbe: (bahn, t) => ((bahn * 2 + t) % 5 ? FARBE.schiefer : FARBE.schieferHell) });

  // Gewölberippen mit leuchtenden Schlusssteinen
  const rippe = spitzbogen(G.halb - 0.06, G.wolbung - 0.06);
  for (let rx = -22; rx <= 22; rx += 4.9) {
    const n = 10;
    for (let i = 0; i < n; i++) {
      const [z0, y0] = rippe.punkt(i / n);
      const [z1, y1] = rippe.punkt((i + 1) / n);
      b.balken([rx, G.traufe + y0, G.mitteZ + z0], [rx, G.traufe + y1, G.mitteZ + z1], 0.24, 0.24, FARBE.sandstein);
    }
    p.kristall(rx, G.traufe + G.wolbung - 0.85, G.mitteZ, 0.2, Math.abs(Math.round(rx)) % 4);
    for (const v of [-1, 1]) {
      const z = G.mitteZ + v * (G.halb - 0.08);
      b.quader(rx, (G.traufe + BODEN) / 2, z, 0.3, G.traufe - BODEN, 0.22, FARBE.sandstein);
      b.quader(rx, G.traufe, z, 0.44, 0.18, 0.34, FARBE.kalkDunkel);
    }
    if (Math.abs(rx) > 2) p.laterne(b, rx, 2.55, G.mitteZ + (G.halb - 0.38), 8);
    p.laterne(b, rx, 2.55, G.mitteZ - (G.halb - 0.38), 8);
  }

  const nordwand = G.nord + G.dicke / 2;
  p.banner(b, 'gezeiten', -11, 3.15, nordwand + 0.04, 0);
  p.banner(b, 'glut', -8.4, 3.15, nordwand + 0.04, 0);
  p.banner(b, 'wurzel', -5.8, 3.15, nordwand + 0.04, 0);
  p.betrachte('banner_gezeiten', -11, 1.5, nordwand, 1.9);
  p.betrachte('banner_glut', -8.4, 1.5, nordwand, 1.9);
  p.betrachte('banner_wurzel', -5.8, 1.5, nordwand, 1.9);

  // Leuchtende Runen im Boden
  for (let i = 0; i < 9; i++) p.rune(-20 + i * 5, BODEN + 0.02, G.mitteZ, 0.5, i);

  // Schwarzes Brett
  b.quader(6, 1.85, nordwand + 0.05, 2.4, 1.3, 0.08, FARBE.holzDunkel);
  b.quader(6, 1.85, nordwand + 0.08, 2.2, 1.1, 0.06, 0x9a7650);
  for (let i = 0; i < 9; i++) {
    b.quader(5.1 + (i % 5) * 0.45, 2.1 - Math.floor(i / 5) * 0.5, nordwand + 0.12, 0.3, 0.38, 0.01, [FARBE.creme, 0xf0d8a0, 0xcfe0dc][i % 3], { rz: ((i * 37) % 11) / 60 - 0.08 });
  }
  p.betrachte('aushang', 6, 1.6, nordwand, 2.2);

  for (const bx of [-17, 9.6, 17]) bank(p, b, bx, BODEN, nordwand + 0.4, 0);
  for (const [px, pz] of [[-22.9, -18.9], [-22.9, -23.1], [2.6, -23.2], [-2.6, -23.2], [22.6, -18.9], [12.2, -23.2]]) topfpflanze(p, b, px, BODEN, pz);
}
