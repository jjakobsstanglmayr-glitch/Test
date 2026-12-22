import * as THREE from 'three';
import { FARBE, KLANGLICHT } from '../daten/farben';
import { RAEUME, VERBINDUNGEN, type Ende, type Raumplan, type Seite } from '../daten/raeume';
import type { Physikwelt } from '../physik/kollision';
import { Bauplatz, type Interaktion, type Kristall, type Lampe } from './bauplatz';
import { SPITZE, spitzbogen } from './bogen';
import { stelleAuf } from './moebel';

/** Die Räume liegen weit östlich der Insel in einem Raster und werden nur gezeichnet, wenn man darin ist. */
const BEGINN = 700;
const ABSTAND = 60;
export const RAUMBODEN = 0;

export interface Ankunft { x: number; y: number; z: number; blick: number; raum: string }

export function raummitte(id: string): { x: number; z: number } {
  const i = RAEUME.findIndex((r) => r.id === id);
  return { x: BEGINN + (i % 5) * ABSTAND, z: Math.floor(i / 5) * ABSTAND };
}

const HALB: Record<Seite, [number, number, number]> = { n: [0, -1, 0], s: [0, 1, Math.PI], w: [-1, 0, Math.PI / 2], o: [1, 0, -Math.PI / 2] };

/** Wo man steht, wenn man durch dieses Ende hereinkommt. */
export function ankunft(e: Ende): Ankunft {
  if (!('raum' in e)) return { x: e.x, y: e.y ?? 0.2, z: e.z, blick: e.blick, raum: 'insel' };
  const r = RAEUME.find((p) => p.id === e.raum)!;
  const m = raummitte(e.raum);
  const [sx, sz, blick] = HALB[e.seite];
  const innen = 1.15;
  return {
    x: m.x + (sx ? sx * (r.breite / 2 - innen) : e.pos),
    z: m.z + (sz ? sz * (r.tiefe / 2 - innen) : e.pos),
    y: RAUMBODEN, blick, raum: e.raum,
  };
}

export function endname(e: Ende): string {
  if ('raum' in e) return RAEUME.find((r) => r.id === e.raum)!.name;
  return e.x < -40 || e.z > 20 ? 'Hinaus ins Freie' : 'Burg';
}

/** Welcher Raum liegt an dieser Stelle? */
export function raumBei(x: number, z: number): Raumplan | undefined {
  if (x < BEGINN - 40) return undefined;
  const i = Math.round((x - BEGINN) / ABSTAND) + Math.round(z / ABSTAND) * 5;
  return RAEUME[i];
}

export interface Raumbau { gruppen: Map<string, THREE.Group>; interaktionen: Interaktion[]; lampen: Lampe[]; kristalle: Kristall[]; liegen: { x: number; z: number; blick: number }[] }

export function baueRaeume(physik: Physikwelt): Raumbau {
  const bau: Raumbau = { gruppen: new Map(), interaktionen: [], lampen: [], kristalle: [], liegen: [] };
  for (const r of RAEUME) {
    const p = new Bauplatz(physik);
    baueRaum(p, r);
    const g = p.baue();
    g.visible = false;
    bau.gruppen.set(r.id, g);
    bau.interaktionen.push(...p.interaktionen);
    bau.lampen.push(...p.lampen);
    bau.kristalle.push(...p.kristalle);
    const m = raummitte(r.id);
    for (const [art, x, z, d = 0] of r.moebel) if (art === 'bett') bau.liegen.push({ x: m.x + x, z: m.z + z, blick: (d * Math.PI) / 180 });
  }
  for (const v of VERBINDUNGEN) {
    for (const [hier, dort, i] of [[v.a, v.b, 0], [v.b, v.a, 1]] as const) {
      const a = ankunft(hier);
      const vor = 'raum' in hier ? 0.6 : 0.9;
      bau.interaktionen.push({
        x: a.x - Math.sin(a.blick) * vor, y: a.y + 1.1, z: a.z - Math.cos(a.blick) * vor, reichweite: 1.9,
        beschriftung: () => v.geheim?.[i] ?? (endname(dort) === 'Burg' ? 'Zurück in die Burg' : endname(dort) === 'Hinaus ins Freie' ? 'Hinausgehen' : `Zu: ${endname(dort)}`),
        handlung: { art: 'portal', ziel: ankunft(dort), verbindung: v.id },
        braucht: v.braucht,
      });
    }
  }
  return bau;
}

function baueRaum(p: Bauplatz, r: Raumplan): void {
  const { x: ox, z: oz } = raummitte(r.id);
  const b = p.innen;
  const y = RAUMBODEN;
  const hb = r.breite / 2;
  const ht = r.tiefe / 2;
  const hell = new THREE.Color(r.boden).multiplyScalar(1.22).getHex();
  const dunkel = new THREE.Color(r.wand).multiplyScalar(0.6).getHex();

  b.platten(ox - hb, oz - ht, ox + hb, oz + ht, y, r.art === 'hoehle' ? 1.6 : 0.95, (i, k) => (r.art === 'hoehle' ? ((i * 7 + k * 3) % 3 ? r.boden : dunkel) : (i + k) % 2 ? r.boden : hell));
  p.physik.quader(ox, y - 0.5, oz, r.breite + 2, 1, r.tiefe + 2);

  // Wände, von innen gesehen
  const dicke = 0.5;
  const wand = (x: number, z: number, sx: number, sz: number) => {
    b.quader(x, y + r.hoehe / 2, z, sx, r.hoehe, sz, r.wand);
    p.physik.quader(x, y + r.hoehe / 2 + 2, z, sx, r.hoehe + 4, sz);
  };
  wand(ox, oz - ht - dicke / 2, r.breite + 1, dicke);
  wand(ox, oz + ht + dicke / 2, r.breite + 1, dicke);
  wand(ox - hb - dicke / 2, oz, dicke, r.tiefe + 1);
  wand(ox + hb + dicke / 2, oz, dicke, r.tiefe + 1);
  p.physik.quader(ox, y + r.hoehe + 3.5, oz, r.breite + 1, 1, r.tiefe + 1);

  if (r.art === 'hoehle') {
    for (let i = 0; i < 54; i++) {
      const w = (i / 54) * Math.PI * 2;
      const rx = Math.cos(w) * (hb + 0.4);
      const rz = Math.sin(w) * (ht + 0.4);
      if (Math.abs(rx) < 2 && Math.abs(rz) > ht - 1) continue;
      b.kugel(ox + rx, y + 1 + (i % 4) * 1.6, oz + rz, 1.5 + (i % 3) * 0.5, i % 2 ? r.wand : dunkel, 1.1, 0);
    }
    b.tonne({ achse: 'z', von: oz - ht, bis: oz + ht, quer: ox, halb: hb, y: y + 4, hoehe: hb * 1.02, bahnen: 9, laenge: 2.4, innen: true, farbe: (i, k) => ((i * 3 + k) % 2 ? r.wand : dunkel) });
    for (let i = 0; i < 26; i++) {
      const h = 0.8 + (i % 5) * 0.5;
      b.zylinder(ox + (((i * 37) % 100) / 100 - 0.5) * r.breite * 0.8, y + 9.4 - h - Math.abs(((i * 37) % 100) / 100 - 0.5) * 8, oz + (((i * 61) % 100) / 100 - 0.5) * r.tiefe * 0.9, 0.05, 0.4, h, r.wand, 5);
    }
  } else {
    // Sockel, Gesims und Fenster mit farbigem Licht
    for (const [x, z, sx, sz] of [[ox, oz - ht + 0.04, r.breite, 0.08], [ox, oz + ht - 0.04, r.breite, 0.08], [ox - hb + 0.04, oz, 0.08, r.tiefe], [ox + hb - 0.04, oz, 0.08, r.tiefe]]) {
      b.quader(x, y + 0.5, z, sx, 1, sz, r.art === 'glas' ? FARBE.stein : dunkel);
      b.quader(x, y + 1.03, z, sx + 0.06, 0.07, sz + 0.06, FARBE.messing);
      b.quader(x, y + r.hoehe - 0.15, z, sx + 0.12, 0.3, sz + 0.12, FARBE.sandstein);
    }
    raumfenster(p, r, ox, y, oz);
    if (r.art === 'kuppel') {
      const profil = Array.from({ length: 7 }, (_, i): [number, number] => [Math.cos((i / 6) * 1.5708) * Math.max(hb, ht) * 1.42, Math.sin((i / 6) * 1.5708) * 5]);
      const g = new THREE.LatheGeometry(profil.map(([a, h]) => new THREE.Vector2(a, h)), 16).scale(-1, 1, 1);
      b.geometrie(g, new THREE.Matrix4().makeTranslation(ox, y + r.hoehe - 0.5, oz), r.id === 'sterne' ? 0x1c1c52 : 0x2f2a5c);
      for (let i = 0; i < 70; i++) {
        const w = i * 2.4;
        const h = 0.15 + ((i * 29) % 80) / 100;
        const rr = Math.cos(h * 1.5) * Math.max(hb, ht) * 1.3;
        p.glueh.kugel(ox + Math.cos(w) * rr, y + r.hoehe - 0.7 + Math.sin(h * 1.5) * 4.7, oz + Math.sin(w) * rr, 0.04 + (i % 4) * 0.018, KLANGLICHT[i % 4], 1, 0);
      }
    } else {
      const quer = r.breite <= r.tiefe;
      const halb = (quer ? hb : ht) + 0.05;
      b.tonne({ achse: quer ? 'z' : 'x', von: (quer ? oz - ht : ox - hb) - 0.1, bis: (quer ? oz + ht : ox + hb) + 0.1, quer: quer ? ox : oz, halb, y: y + r.hoehe - 0.05, hoehe: halb, bahnen: 10, laenge: 2, innen: true,
        farbe: (i, k) => (r.art === 'glas' ? ((i + k) % 2 ? 0xa9d8e0 : 0x8fc4cc) : r.art === 'gewoelbe' ? (i % 2 ? r.wand : dunkel) : (i + k) % 3 ? FARBE.holzDunkel : FARBE.holz) });
      const form = new THREE.Shape(spitzbogen(halb, halb).umriss());
      for (const v of [-1, 1]) {
        if (quer) b.form(form, 0.2, ox, y + r.hoehe - 0.05, oz + v * (ht + 0.1) - 0.1, r.wand);
        else b.form(form, 0.2, ox + v * (hb + 0.1) - 0.1, y + r.hoehe - 0.05, oz, r.wand, { ry: Math.PI / 2 });
      }
    }
  }

  for (const v of VERBINDUNGEN) for (const e of [v.a, v.b]) if ('raum' in e && e.raum === r.id && !v.geheim) raumtuer(p, r, e.seite, e.pos, ox, y, oz);
  if (r.id === 'wandelraum' || r.id === 'hoehle') raumtuer(p, r, 'n', 0, ox, y, oz, true);
  if (r.id === 'wandelraum') raumtuer(p, r, 's', 0, ox, y, oz, true);
  if (r.id === 'wohnflur') p.banner(b, 'gezeiten', ox + hb - 0.1, y + 3, oz + 0.5, -Math.PI / 2, 1.3);

  for (const m of r.moebel) stelleAuf(p, r, m, ox, y, oz);
  for (const [id, text, x, z] of r.stationen ?? []) {
    p.interaktionen.push({ x: ox + x, y: y + 1, z: oz + z, reichweite: 2, beschriftung: () => text, handlung: { art: 'station', id } });
  }
  // Grundlicht
  for (const [x, z] of r.breite > 13 ? [[-hb * 0.5, 0], [hb * 0.5, 0]] : [[0, 0]]) {
    p.lampen.push({ x: ox + x, y: y + Math.min(r.hoehe - 0.8, 4.4), z: oz + z, farbe: r.licht, staerke: 22, reichweite: 17 });
  }
}

function raumfenster(p: Bauplatz, r: Raumplan, ox: number, y: number, oz: number): void {
  const belegt = VERBINDUNGEN.flatMap((v) => [v.a, v.b]).filter((e) => 'raum' in e && e.raum === r.id) as { seite: Seite; pos: number }[];
  const h = r.hoehe - 2.3;
  const w = r.art === 'glas' ? 0.95 : 0.6;
  const glas = r.art === 'glas' ? 0xbfe8d8 : 0x7f74c8;
  const form = new THREE.Shape([...spitzbogen(w, w * SPITZE).umriss(8), new THREE.Vector2(-w, -h + w), new THREE.Vector2(w, -h + w)]);
  const rahmen = new THREE.Shape([...spitzbogen(w + 0.15, w * SPITZE + 0.2).umriss(8), new THREE.Vector2(-w - 0.15, -h + w - 0.15), new THREE.Vector2(w + 0.15, -h + w - 0.15)]);
  for (const seite of ['n', 's', 'w', 'o'] as Seite[]) {
    const [sx, sz, blick] = HALB[seite];
    const lang = sx ? r.tiefe : r.breite;
    for (let s = -lang / 2 + 1.7; s < lang / 2 - 1; s += r.art === 'glas' ? 2.3 : 3.1) {
      if (belegt.some((e) => e.seite === seite && Math.abs(e.pos - s) < 2.1)) continue;
      const am = (vor: number): [number, number, number] => [ox + (sx ? sx * (r.breite / 2 - vor) : s), y + r.hoehe - 1 - w, oz + (sz ? sz * (r.tiefe / 2 - vor) : s)];
      p.innen.form(rahmen, 0.05, ...am(0), FARBE.sandstein, { ry: blick });
      p.glueh.form(form, 0.03, ...am(0.05), glas, { ry: blick });
      const [mx, my, mz] = am(0.1);
      p.innen.quader(mx, my - h / 2 + w, mz, sx ? 0.04 : 0.05, h + 0.2, sx ? 0.05 : 0.04, FARBE.holzDunkel);
      p.innen.quader(mx, my - 0.3, mz, sx ? 0.04 : w * 2, 0.05, sx ? w * 2 : 0.04, FARBE.holzDunkel);
    }
  }
}

function raumtuer(p: Bauplatz, r: Raumplan, seite: Seite, pos: number, ox: number, y: number, oz: number, magisch = false): void {
  const [sx, sz, blick] = HALB[seite];
  const am = (vor: number): [number, number, number] => [ox + (sx ? sx * (r.breite / 2 - vor) : pos), y + 2.1, oz + (sz ? sz * (r.tiefe / 2 - vor) : pos)];
  const w = 1.1;
  const form = (e: number) => new THREE.Shape([...spitzbogen(w + e, w * SPITZE + e).umriss(10), new THREE.Vector2(-w - e, -2.1), new THREE.Vector2(w + e, -2.1)]);
  p.innen.form(form(0.25), 0.1, ...am(0), FARBE.sandstein, { ry: blick });
  if (magisch) {
    p.glueh.form(form(0), 0.04, ...am(0.1), 0x6f5ac0, { ry: blick });
    const [x, h, z] = am(0.2);
    for (let i = 0; i < 3; i++) p.glueh.ring(x, h - 0.4, z, 0.3 + i * 0.25, 0.02, KLANGLICHT[i], { ry: blick }, 16);
    return;
  }
  p.innen.form(form(0), 0.05, ...am(0.1), FARBE.holz, { ry: blick });
  const [x, , z] = am(0.17);
  for (const h of [0.5, 1.6, 2.4]) p.innen.quader(x, y + h, z, sx ? 0.05 : w * 1.9, 0.1, sx ? w * 1.9 : 0.05, FARBE.messing);
  p.innen.quader(x, y + 1.6, z, sx ? 0.05 : 0.05, 3.2, sx ? 0.05 : 0.05, FARBE.holzDunkel);
  p.innen.kugel(...am(0.24).map((v, i) => (i === 1 ? y + 1.1 : v)) as [number, number, number], 0.07, FARBE.messing);
}
