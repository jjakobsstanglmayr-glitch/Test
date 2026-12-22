import * as THREE from 'three';
import { FARBE, KLANGLICHT } from '../../daten/farben';
import type { Baukasten } from '../baukasten';
import type { Bauplatz } from '../bauplatz';
import { spitzbogen } from '../bogen';
import { KUPPELTURM as K, TURM as T } from './masse';

const HOEHE = 56;
const KRISTALLHOEHE = HOEHE + 20;

function fensterkranz(p: Bauplatz, x: number, z: number, radius: number, y: number, anzahl: number, versatz: number, h = 1.9): void {
  for (let i = 0; i < anzahl; i++) {
    const w = (i / anzahl) * Math.PI * 2 + versatz;
    const px = x + Math.sin(w) * radius;
    const pz = z + Math.cos(w) * radius;
    p.aussen.quader(px, y, pz, 1.2, h + 0.4, 0.34, FARBE.sandstein, { ry: w });
    p.glueh.quader(px + Math.sin(w) * 0.12, y, pz + Math.cos(w) * 0.12, 0.72, h, 0.16, 0xc99a55, { ry: w });
    p.aussen.quader(px + Math.sin(w) * 0.16, y, pz + Math.cos(w) * 0.16, 0.06, h, 0.16, FARBE.holzDunkel, { ry: w });
  }
}

/** Band, das sich in gleichmäßiger Steigung um den Schaft windet. */
function spiralband(b: Baukasten, x: number, z: number, rUnten: number): void {
  const unten = 9.6;
  const oben = HOEHE - 2.2;
  const ganghoehe = 18;
  const breite = 1.1;
  const n = 36;
  const punkt = (w: number, y: number): [number, number, number] => {
    const t = (y - 9) / (HOEHE - 9);
    const r = 6.13 + (rUnten - 6) * (1 - t) ** 1.7;
    return [x + Math.cos(w) * r, y, z + Math.sin(w) * r];
  };
  const klemme = (y: number) => Math.min(oben, Math.max(unten, y));
  for (let i = -n; i < ((oben - unten) / ganghoehe) * n; i++) {
    const w0 = (i / n) * Math.PI * 2;
    const w1 = ((i + 1) / n) * Math.PI * 2;
    const y0 = unten + (i / n) * ganghoehe;
    const y1 = y0 + ganghoehe / n;
    // Unterbrochen wie eine Zeile fremder Schrift
    for (let k = 0; k < 3; k++) {
      if ((i * 7 + k * 5 + 700) % 4 === 0) continue;
      const h0 = (k / 3) * breite;
      const h1 = ((k + 1) / 3) * breite - 0.08;
      if (klemme(y1 + h1) - klemme(y0 + h0) < 0.01) continue;
      b.viereck(punkt(w0, klemme(y0 + h0)), punkt(w0, klemme(y0 + h1)), punkt(w1, klemme(y1 + h1)), punkt(w1, klemme(y1 + h0)), KLANGLICHT[1]);
    }
  }
}

function gelaender(b: Baukasten, x: number, y: number, z: number, r: number, n: number): void {
  b.ring(x, y + 1.1, z, r, 0.07, FARBE.gruenspanDunkel, { rx: Math.PI / 2 }, n);
  b.ring(x, y + 0.6, z, r, 0.04, FARBE.gruenspanDunkel, { rx: Math.PI / 2 }, n);
  for (let i = 0; i < n; i++) {
    const w = (i / n) * Math.PI * 2;
    b.zylinder(x + Math.cos(w) * r, y, z + Math.sin(w) * r, 0.05, 0.05, 1.1, FARBE.gruenspanDunkel, 4);
  }
}

/** Großer Turm (Leuchtturm) und Kuppelturm. Von innen kommen sie in späteren Etappen dazu. */
export function baueTuerme(p: Bauplatz): THREE.Group {
  const b = p.aussen;
  const { x, z, radius: r } = T;
  b.drehkoerper(x, -3, z, [[r + 1.2, 0], [r, 5], [r, 12]], 28, FARBE.kalkDunkel);
  b.zylinder(x, 8.8, z, r + 0.5, r + 0.5, 0.7, FARBE.sandstein, 28);
  const profil: [number, number][] = Array.from({ length: 19 }, (_, i) => {
    const t = i / 18;
    return [6 + (r - 0.6 - 6) * (1 - t) ** 1.7, t * (HOEHE - 9)];
  });
  b.drehkoerper(x, 9, z, profil, 36, FARBE.kalk);
  spiralband(p.glueh, x, z, r - 0.6);
  p.physik.zylinder(x, -3, z, r, 80, true);
  fensterkranz(p, x, z, r - 0.02, 6, 14, 0.22);
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.6) / 10;
    const rad = 6 + (r - 6.6) * (1 - t) ** 1.7;
    fensterkranz(p, x, z, rad, 9 + t * (HOEHE - 9), 4, i * 0.55, 1.5);
  }
  // Kragen, Umgang, Laterne
  b.drehkoerper(x, HOEHE - 2, z, [[6, 0], [7.8, 2], [7.8, 2.6]], 28, FARBE.sandstein);
  b.zylinder(x, HOEHE + 0.55, z, 7.8, 7.8, 0.12, FARBE.stein, 28);
  gelaender(b, x, HOEHE + 0.6, z, 7.4, 28);
  // Zwischen den Zinken der großen Stimmgabel schwebt der Morgenkristall
  b.drehkoerper(x, HOEHE + 0.6, z, [[4.4, 0], [3.4, 1.6], [1.4, 2.6], [0, 2.7]], 14, FARBE.schiefer);
  p.stimmgabel(b, x, HOEHE + 2.6, z, 24, FARBE.messing, 0.4);
  p.kristall(x, KRISTALLHOEHE, z, 1.75, 1);
  for (let i = 0; i < 7; i++) p.kristall(x + Math.cos(i * 0.9) * 6, KRISTALLHOEHE - 5 + i * 1.5, z + Math.sin(i * 0.9) * 6, 0.45, i, 0.5);

  // Erkertürmchen am Schaft
  for (const [w, h] of [[0.9, 20], [-1.2, 31]]) {
    const ex = x + Math.sin(w) * 9;
    const ez = z + Math.cos(w) * 9;
    b.drehkoerper(ex, h - 3, ez, [[0.1, 0], [1.7, 3], [1.7, 8]], 10, FARBE.kalk);
    b.zylinder(ex, h + 5, ez, 2.2, 0, 6, FARBE.schiefer, 10);
    fensterkranz(p, ex, ez, 1.62, h + 2.6, 5, w, 1.3);
  }

  // Kuppelturm am Westende des Gangs
  b.drehkoerper(K.x, -3, K.z, [[K.radius + 0.7, 0], [K.radius, 3.5], [K.radius - 0.3, 14]], 20, FARBE.kalk);
  b.zylinder(K.x, 5.4, K.z, K.radius + 0.25, K.radius + 0.25, 0.5, FARBE.sandstein, 20);
  b.zylinder(K.x, 10.8, K.z, K.radius + 0.4, K.radius + 0.4, 0.7, FARBE.sandstein, 20);
  b.drehkoerper(K.x, 11.5, K.z, Array.from({ length: 8 }, (_, i) => {
    const a = (i / 7) * (Math.PI / 2);
    return [Math.cos(a) * (K.radius - 0.1), Math.sin(a) * (K.radius - 0.1)] as [number, number];
  }), 20, (m) => (Math.floor(((Math.atan2(m.z - K.z, m.x - K.x) / Math.PI) * 10 + 20)) % 2 ? FARBE.gruenspan : FARBE.gruenspanDunkel));
  b.balken([K.x, 14, K.z], [K.x - 4.6, 19.5, K.z + 4.6], 1, 1, FARBE.messing);
  fensterkranz(p, K.x, K.z, K.radius - 0.1, 3, 9, 0.9);
  fensterkranz(p, K.x, K.z, K.radius - 0.2, 8.2, 9, 0.6);
  p.physik.zylinder(K.x, -3, K.z, K.radius, 20, true);

  // Burgtürme rund um den Großen Turm
  spitzturm(p, -21, -39, 4.4, 33);
  spitzturm(p, 20, -41, 4.8, 41);
  spitzturm(p, -11, -50, 4.2, 27);
  spitzturm(p, 12, -51, 3.6, 31);
  spitzturm(p, 44.5, -27.5, 3.3, 22);
  spitzturm(p, 44.5, 19.5, 2.9, 18);
  spitzturm(p, 22.4, 20.4, 2.4, 13);
  spitzturm(p, -25, 19.2, 2.9, 15);
  palas(p, -22, -9);
  palas(p, 9, 20);
  bruecke(p, [-9, 23, -38], [-18, 23, -39]);
  bruecke(p, [9, 28, -38], [16.5, 28, -40.5]);

  return baueLichtstrahl(x, KRISTALLHOEHE, z);
}

/** Runder Turm mit auskragendem Kranz und hohem Kegeldach. */
function spitzturm(p: Bauplatz, x: number, z: number, r: number, h: number): void {
  const b = p.aussen;
  b.drehkoerper(x, -3, z, [[r * 1.12, 0], [r, 5], [r * 0.94, h - 1.5], [r * 1.16, h], [r * 1.16, h + 2.6]], 14, FARBE.kalk);
  for (const y of [h * 0.4, h * 0.72]) b.zylinder(x, y, z, r * 1.03, r * 1.03, 0.4, FARBE.sandstein, 14);
  b.zylinder(x, h - 0.5, z, r * 1.42, 0, r * 3.4, FARBE.schiefer, 14);
  b.zylinder(x, h - 0.75, z, r * 1.3, r * 1.44, 0.3, FARBE.messing, 14);
  b.zylinder(x, h - 0.6 + r * 3.3, z, 0.09, 0.05, 2, FARBE.messing, 5);
  p.kristall(x, h + r * 3.4 + 2.2, z, 0.4, Math.abs(Math.round(x)));
  for (const [t, versatz] of [[0.3, 0.4], [0.56, 1.1], [0.86, 0]]) fensterkranz(p, x, z, r * 0.98, h * t, t > 0.8 ? 7 : 4, versatz, 1.5);
  p.physik.zylinder(x, -3, z, r * 1.05, h + 3, true);
}

/** Hoher Burgflügel mit Steildach und Reihen leuchtender Fenster. */
function palas(p: Bauplatz, x0: number, x1: number): void {
  const b = p.aussen;
  const z = -39;
  const halb = 6.5;
  const h = 15;
  const mx = (x0 + x1) / 2;
  p.block(b, mx, h / 2 - 1.5, z, x1 - x0, h + 3, halb * 2, FARBE.kalk);
  b.quader(mx, 7.4, z, x1 - x0 + 0.3, 0.4, halb * 2 + 0.3, FARBE.sandstein);
  b.quader(mx, h - 0.1, z, x1 - x0 + 0.5, 0.5, halb * 2 + 0.6, FARBE.sandstein);
  b.tonne({ achse: 'x', von: x0 - 0.3, bis: x1 + 0.3, quer: z, halb: halb + 0.5, y: h, hoehe: 10.5, bahnen: 12, laenge: 1.5, innen: false,
    farbe: (bahn, t) => ((bahn * 2 + t) % 5 ? FARBE.schiefer : FARBE.schieferHell) });
  const giebel = new THREE.Shape(spitzbogen(halb + 0.4, 10.4).umriss());
  b.form(giebel, x1 - x0, x0, h, z, FARBE.kalk, { ry: Math.PI / 2 });
  const w = 0.75;
  const fenster = new THREE.Shape([...spitzbogen(w, w * 1.4).umriss(8), new THREE.Vector2(-w, -2.4), new THREE.Vector2(w, -2.4)]);
  const rahmen = new THREE.Shape([...spitzbogen(w + 0.2, w * 1.4 + 0.3).umriss(8), new THREE.Vector2(-w - 0.2, -2.6), new THREE.Vector2(w + 0.2, -2.6)]);
  for (let x = x0 + 1.8; x < x1 - 1; x += 2.7) {
    for (const y of [10.9, 4.6]) {
      b.form(rahmen, 0.14, x, y, z + halb, FARBE.sandstein);
      p.glueh.form(fenster, 0.08, x, y, z + halb + 0.1, 0xe0a75c);
      b.quader(x, y - 0.8, z + halb + 0.2, 0.07, 3.3, 0.06, FARBE.holzDunkel);
      b.quader(x, y - 0.4, z + halb + 0.2, w * 2, 0.07, 0.06, FARBE.holzDunkel);
    }
  }
}

function bruecke(p: Bauplatz, a: [number, number, number], c: [number, number, number]): void {
  p.aussen.balken(a, c, 2.4, 0.6, FARBE.kalkDunkel);
  const l = Math.hypot(c[0] - a[0], c[2] - a[2]);
  const nx = -(c[2] - a[2]) / l;
  const nz = (c[0] - a[0]) / l;
  for (const v of [-1.1, 1.1]) {
    p.aussen.balken([a[0] + nx * v, a[1] + 0.7, a[2] + nz * v], [c[0] + nx * v, c[1] + 0.7, c[2] + nz * v], 0.25, 0.9, FARBE.kalk);
  }
}

function baueLichtstrahl(x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'varying float vT; void main(){ vT = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying float vT; void main(){ gl_FragColor = vec4(0.72, 0.9, 1.0, pow(vT, 2.2) * 0.11); }',
  });
  for (const v of [-1, 1]) {
    const kegel = new THREE.Mesh(new THREE.CylinderGeometry(1, 11, 150, 14, 1, true).translate(0, -75, 0), m);
    kegel.rotation.z = (v * Math.PI) / 2;
    g.add(kegel);
  }
  return g;
}
