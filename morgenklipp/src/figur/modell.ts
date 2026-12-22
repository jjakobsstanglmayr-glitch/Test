import * as THREE from 'three';
import { FARBE } from '../daten/farben';
import { zufallsquelle } from '../kern/zufall';
import { Baukasten } from '../welt/baukasten';
import { flachMaterial, type FlachMaterial } from '../welt/material';
import type { Aussehen } from './aussehen';

/** Gelenke: Name, Elternteil, Lage in der Ruhehaltung (Füße bei y = 0, Blick nach +z). */
const GELENKE = [
  ['huefte', '', 0, 0.95, 0],
  ['brust', 'huefte', 0, 1.13, 0],
  ['kopf', 'brust', 0, 1.5, 0],
  ['schal', 'brust', 0.07, 1.48, -0.11],
  ['umhang', 'brust', 0, 1.42, -0.1],
  ['armL', 'brust', 0.2, 1.41, 0],
  ['ellbogenL', 'armL', 0.235, 1.15, 0],
  ['armR', 'brust', -0.2, 1.41, 0],
  ['ellbogenR', 'armR', -0.235, 1.15, 0],
  ['beinL', 'huefte', 0.095, 0.9, 0],
  ['knieL', 'beinL', 0.1, 0.49, 0],
  ['fussL', 'knieL', 0.1, 0.09, 0],
  ['beinR', 'huefte', -0.095, 0.9, 0],
  ['knieR', 'beinR', -0.1, 0.49, 0],
  ['fussR', 'knieR', -0.1, 0.09, 0],
] as const;
export type Gelenk = (typeof GELENKE)[number][0];
export const GELENKNAMEN = GELENKE.map((g) => g[0]) as Gelenk[];
const NR = Object.fromEntries(GELENKNAMEN.map((n, i) => [n, i])) as Record<Gelenk, number>;

type Gewicht = [Gelenk, number][];
interface Ring { y: number; x?: number; z?: number; rx: number; rz: number; farbe: number; an: Gewicht | ((x: number, z: number) => Gewicht) }

class Koerperbauer {
  pos: number[] = [];
  farben: number[] = [];
  index: number[] = [];
  gewicht: number[] = [];
  private f = new THREE.Color();
  private z = zufallsquelle(5);
  /** Wie stark ein Körperteil auf die Fülle reagiert, je nach Höhe. */
  fett: (y: number) => number = () => 0;
  /** Seitliche Verschiebung je Einheit Fülle, hält Arme und Beine vom Rumpf frei. */
  versatz = 0;
  haarAb = 0;
  haarBis = 0;

  constructor(private fuelle = 0) {}


  private ecke(p: THREE.Vector3, farbe: THREE.Color, an: Gewicht): void {
    this.pos.push(p.x, p.y, p.z);
    this.farben.push(farbe.r, farbe.g, farbe.b);
    const a = an[0];
    const b = an[1] ?? [a[0], 0];
    this.index.push(NR[a[0]], NR[b[0]], 0, 0);
    this.gewicht.push(a[1], b[1], 0, 0);
  }

  /** Verbindet Ringe von unten nach oben zu einem geschlossenen Schlauch. */
  schlauch(ringe: Ring[], ecken = 9): void {
    const punkte = ringe.map((r) =>
      Array.from({ length: ecken }, (_, i) => {
        const w = ((i + 0.5) / ecken) * Math.PI * 2;
        const dick = 1 + this.fuelle * this.fett(r.y);
        const x = Math.sin(w) * r.rx * dick;
        const z = Math.cos(w) * r.rz * dick;
        return { p: new THREE.Vector3((r.x ?? 0) + this.versatz * this.fuelle + x, r.y, (r.z ?? 0) + z), an: typeof r.an === 'function' ? r.an(x, z) : r.an };
      }));
    const farbe = (c: number) => this.f.set(c).multiplyScalar(1 + (this.z() - 0.5) * 0.07);
    for (let k = 0; k + 1 < ringe.length; k++) {
      for (let i = 0; i < ecken; i++) {
        const j = (i + 1) % ecken;
        const f = farbe(ringe[k].farbe);
        const [a, b, c, d] = [punkte[k][i], punkte[k][j], punkte[k + 1][j], punkte[k + 1][i]];
        for (const e of [a, b, c, a, c, d]) this.ecke(e.p, f, e.an);
      }
    }
    for (const [k, um] of [[0, true], [ringe.length - 1, false]] as const) {
      const r = ringe[k];
      const m = { p: new THREE.Vector3((r.x ?? 0) + this.versatz * this.fuelle, r.y, r.z ?? 0), an: typeof r.an === 'function' ? r.an(0, 0) : r.an };
      const f = farbe(ringe[Math.min(k, ringe.length - 2)].farbe);
      for (let i = 0; i < ecken; i++) {
        const a = punkte[k][i];
        const b = punkte[k][(i + 1) % ecken];
        for (const e of um ? [m, b, a] : [m, a, b]) this.ecke(e.p, f, e.an);
      }
    }
  }

  flaeche(ecken: { p: THREE.Vector3; an: Gewicht }[], farbe: number): void {
    this.f.set(farbe).multiplyScalar(1 + (this.z() - 0.5) * 0.08);
    const [a, b, c, d] = ecken;
    for (const e of [a, b, c, a, c, d]) this.ecke(e.p, this.f, e.an);
  }

  form(geo: THREE.BufferGeometry, x: number, y: number, z: number, farbe: number, an: Gelenk, dreh: [number, number, number] = [0, 0, 0], sx = 1, sy = 1, sz = 1): void {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const dick = 1 + this.fuelle * this.fett(y);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x * dick + this.versatz * this.fuelle, y, z * dick), new THREE.Quaternion().setFromEuler(new THREE.Euler(...dreh)), new THREE.Vector3(sx, sy, sz));
    const p = g.getAttribute('position');
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      if (i % 3 === 0) this.f.set(farbe).multiplyScalar(1 + (this.z() - 0.5) * 0.06);
      this.ecke(v.fromBufferAttribute(p, i).applyMatrix4(m), this.f, [[an, 1]]);
    }
  }
}

const wuerfel = () => new THREE.BoxGeometry(1, 1, 1);
const kugel = (stufe = 1) => new THREE.IcosahedronGeometry(1, stufe);

export interface Figur {
  wurzel: THREE.Group;
  netz: THREE.SkinnedMesh;
  gelenke: Record<Gelenk, THREE.Bone>;
  material: FlachMaterial;
  /** Die Stimmgabel in der Hand, nur beim Zaubern sichtbar */
  gabel: THREE.Mesh;
  /** Bereich der Haarpunkte im Netz */
  haar: [number, number];
}

const RUMPF = (y: number) => 0.14 + 0.44 * Math.exp(-(((y - 1.03) / 0.2) ** 2));

function baueKoerper(a: Aussehen, fuelle: number): Koerperbauer {
  const k = new Koerperbauer(fuelle);
  const s = a.schulter;
  const t = a.taille;
  const h = a.becken;
  const dunkel = new THREE.Color(a.mantel).multiplyScalar(0.72).getHex();

  for (const [v, bein, knie, fuss] of [[1, 'beinL', 'knieL', 'fussL'], [-1, 'beinR', 'knieR', 'fussR']] as const) {
    const x = v * 0.1 * h;
    k.fett = (y) => (y > 0.55 ? 0.3 : 0.13);
    k.versatz = v * 0.03;
    k.schlauch([
      { y: 0.34, x, rx: 0.062, rz: 0.066, farbe: a.hose, an: [[knie, 1]] },
      { y: 0.45, x, rx: 0.066, rz: 0.07, farbe: a.hose, an: [[knie, 0.75], [bein, 0.25]] },
      { y: 0.53, x, rx: 0.07, rz: 0.075, farbe: a.hose, an: [[bein, 0.75], [knie, 0.25]] },
      { y: 0.7, x, rx: 0.08 * h, rz: 0.086, farbe: a.hose, an: [[bein, 1]] },
      { y: 0.93, x: x * 0.92, rx: 0.09 * h, rz: 0.1, farbe: a.hose, an: [[bein, 0.5], ['huefte', 0.5]] },
    ], 8);
    k.schlauch([
      { y: 0.06, x, z: -0.005, rx: 0.056, rz: 0.066, farbe: a.stiefel, an: [[fuss, 1]] },
      { y: 0.15, x, rx: 0.055, rz: 0.062, farbe: a.stiefel, an: [[knie, 1]] },
      { y: 0.32, x, rx: 0.074, rz: 0.079, farbe: a.stiefel, an: [[knie, 1]] },
      { y: 0.37, x, rx: 0.084, rz: 0.088, farbe: a.schal, an: [[knie, 1]] },
      { y: 0.4, x, rx: 0.08, rz: 0.084, farbe: a.schal, an: [[knie, 1]] },
    ], 8);
    k.schlauch([
      { y: 0, x, z: 0.045, rx: 0.058, rz: 0.135, farbe: FARBE.nacht, an: [[fuss, 1]] },
      { y: 0.025, x, z: 0.045, rx: 0.06, rz: 0.138, farbe: a.stiefel, an: [[fuss, 1]] },
      { y: 0.075, x, z: 0.035, rx: 0.056, rz: 0.12, farbe: a.stiefel, an: [[fuss, 1]] },
      { y: 0.12, x, z: 0.01, rx: 0.045, rz: 0.07, farbe: a.stiefel, an: [[fuss, 1]] },
    ], 8);
  }

  k.fett = RUMPF;
  k.versatz = 0;
  // Akademiemantel: kurz, nach unten ausgestellt, der Saum folgt den Beinen
  const saum = (anteil: number) => (x: number): Gewicht => [['huefte', 1 - anteil], [x > 0 ? 'beinL' : 'beinR', anteil]];
  k.schlauch([
    { y: 0.66, rx: 0.235 * h, rz: 0.19, farbe: dunkel, an: saum(0.55) },
    { y: 0.69, rx: 0.232 * h, rz: 0.188, farbe: a.mantel, an: saum(0.5) },
    { y: 0.83, rx: 0.205 * h, rz: 0.165, farbe: a.mantel, an: saum(0.25) },
    { y: 0.97, rx: 0.168 * (h + t) * 0.5, rz: 0.13 * t, farbe: a.stiefel, an: [['huefte', 1]] },
    { y: 1.01, rx: 0.164 * t, rz: 0.127 * t, farbe: a.mantel, an: [['huefte', 0.8], ['brust', 0.2]] },
    { y: 1.13, rx: 0.17 * t, rz: 0.125 * t, farbe: a.mantel, an: [['brust', 0.7], ['huefte', 0.3]] },
    { y: 1.29, rx: 0.198 * s, rz: 0.137, farbe: a.mantel, an: [['brust', 1]] },
    { y: 1.41, rx: 0.2 * s, rz: 0.118, farbe: a.mantel, an: [['brust', 1]] },
    { y: 1.475, rx: 0.125 * s, rz: 0.088, farbe: a.mantel, an: [['brust', 1]] },
    { y: 1.5, rx: 0.07, rz: 0.066, farbe: a.haut, an: [['brust', 1]] },
  ], 12);
  // Knopfleiste, Gürtelschnalle und Stimmgabel am Gurt
  for (const y of [1.08, 1.18, 1.28]) for (const v of [-1, 1]) k.form(kugel(0), v * 0.052, y, 0.131 + (y - 1.08) * 0.03, FARBE.messing, 'brust', [0, 0, 0], 0.013, 0.013, 0.01);
  k.form(wuerfel(), 0, 0.99, 0.13 * t, FARBE.messing, 'huefte', [0, 0, 0], 0.06, 0.045, 0.02);
  const gx = 0.2 * h;
  k.form(wuerfel(), gx, 0.9, 0.06, a.stiefel, 'huefte', [0, 0.4, 0.1], 0.03, 0.12, 0.05);
  k.form(wuerfel(), gx + 0.012, 0.98, 0.06, FARBE.messing, 'huefte', [0, 0.4, 0.1], 0.012, 0.07, 0.012);
  for (const v of [-1, 1]) k.form(wuerfel(), gx + 0.02, 1.055, 0.06 + v * 0.018, FARBE.messing, 'huefte', [0, 0, 0.1], 0.01, 0.1, 0.01);

  for (const [v, arm, ell] of [[1, 'armL', 'ellbogenL'], [-1, 'armR', 'ellbogenR']] as const) {
    const x = (b: number) => v * b * (0.5 + s * 0.5);
    k.fett = () => 0.2;
    k.versatz = v * 0.075;
    k.schlauch([
      { y: 0.9, x: x(0.255), z: 0.005, rx: 0.053, rz: 0.057, farbe: dunkel, an: [[ell, 1]] },
      { y: 0.96, x: x(0.253), rx: 0.052, rz: 0.056, farbe: a.mantel, an: [[ell, 1]] },
      { y: 1.11, x: x(0.24), rx: 0.054, rz: 0.058, farbe: a.mantel, an: [[ell, 0.75], [arm, 0.25]] },
      { y: 1.19, x: x(0.232), rx: 0.057, rz: 0.062, farbe: a.mantel, an: [[arm, 0.75], [ell, 0.25]] },
      { y: 1.34, x: x(0.212), rx: 0.066, rz: 0.074, farbe: a.mantel, an: [[arm, 1]] },
      { y: 1.43, x: x(0.18), rx: 0.056, rz: 0.066, farbe: a.mantel, an: [[arm, 0.6], ['brust', 0.4]] },
    ], 8);
    k.schlauch([
      { y: 0.775, x: x(0.258), z: 0.025, rx: 0.018, rz: 0.028, farbe: a.haut, an: [[ell, 1]] },
      { y: 0.82, x: x(0.26), z: 0.015, rx: 0.025, rz: 0.042, farbe: a.haut, an: [[ell, 1]] },
      { y: 0.87, x: x(0.258), z: 0.005, rx: 0.027, rz: 0.042, farbe: a.haut, an: [[ell, 1]] },
      { y: 0.92, x: x(0.255), rx: 0.025, rz: 0.03, farbe: a.haut, an: [[ell, 1]] },
    ], 7);
    k.form(kugel(0), x(0.243), 0.855, 0.052, a.haut, ell, [0.4, 0, 0], 0.014, 0.034, 0.016);
  }

  k.fett = () => 0.16;
  k.versatz = 0;
  // Umhang: außen dunkel, innen farbig gefüttert, mit Messingsaum
  const reihen = [[1.47, 0.115, 0.1], [1.4, 0.225, 0.14], [1.2, 0.25, 0.175], [0.95, 0.275, 0.215], [0.68, 0.31, 0.26], [0.42, 0.345, 0.3], [0.38, 0.35, 0.305]];
  const spalten = 10;
  const stoff = (i: number, j: number, tief: number) => {
    const [y, rx, rz] = reihen[i];
    const w = (j / spalten - 0.5) * (i < 2 ? 3.9 : 3.3);
    const falte = i > 1 ? (j % 2 ? 0.014 : -0.014) * (i - 1) * 0.6 : 0;
    const dick = 1 + fuelle * (y > 1.35 ? 0.2 : 0.42);
    const frei = Math.min(1, Math.max(0, (1.42 - y) / 0.3));
    return {
      p: new THREE.Vector3(Math.sin(w) * (rx * (0.6 + s * 0.4) * dick + falte - tief), y, -Math.cos(w) * (rz * dick + falte - tief)),
      an: [['umhang', frei], ['brust', 1 - frei]] as Gewicht,
    };
  };
  for (let i = 0; i + 1 < reihen.length; i++) {
    for (let j = 0; j < spalten; j++) {
      const farbe = i === reihen.length - 2 ? FARBE.messing : a.umhang;
      k.flaeche([stoff(i, j, 0), stoff(i, j + 1, 0), stoff(i + 1, j + 1, 0), stoff(i + 1, j, 0)], farbe);
      k.flaeche([stoff(i + 1, j, 0.012), stoff(i + 1, j + 1, 0.012), stoff(i, j + 1, 0.012), stoff(i, j, 0.012)], a.futter);
    }
  }
  for (const v of [-1, 1]) k.form(kugel(0), v * 0.12, 1.415, 0.105, FARBE.messing, 'brust', [0, 0, 0], 0.024, 0.024, 0.014);

  // Schal
  k.schlauch([
    { y: 1.44, z: 0.008, rx: 0.115, rz: 0.108, farbe: a.schal, an: [['brust', 1]] },
    { y: 1.465, z: 0.012, rx: 0.132, rz: 0.126, farbe: a.schal, an: [['brust', 1]] },
    { y: 1.5, z: 0.01, rx: 0.126, rz: 0.12, farbe: a.schal, an: [['brust', 1]] },
    { y: 1.535, z: 0, rx: 0.095, rz: 0.092, farbe: a.schal, an: [['brust', 1]] },
  ], 10);
  k.form(wuerfel(), 0.07, 1.33, -0.137, a.schal, 'schal', [0.04, 0, 0.06], 0.095, 0.34, 0.025);
  k.form(wuerfel(), 0.079, 1.18, -0.143, FARBE.creme, 'schal', [0.04, 0, 0.06], 0.097, 0.03, 0.027);

  baueKopf(k, a);
  return k;
}

/** Baut eine Figur als ein einziges Netz mit Skelett und einem Morph für die Körperfülle. */
export function baueFigur(a: Aussehen): Figur {
  const k = baueKoerper(a, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(k.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(k.farben, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(k.index, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(k.gewicht, 4));
  g.computeVertexNormals();
  const rund = baueKoerper(a, 1).pos;
  g.morphAttributes.position = [new THREE.Float32BufferAttribute(rund.map((v, i) => v - k.pos[i]), 3)];
  g.morphTargetsRelative = true;

  const gelenke = {} as Record<Gelenk, THREE.Bone>;
  const lage = {} as Record<string, THREE.Vector3>;
  for (const [name, eltern, x, y, z] of GELENKE) {
    const b = new THREE.Bone();
    b.name = name;
    lage[name] = new THREE.Vector3(x, y, z);
    b.position.copy(lage[name]);
    if (eltern) {
      b.position.sub(lage[eltern]);
      gelenke[eltern as Gelenk].add(b);
    }
    gelenke[name] = b;
  }
  const material = flachMaterial(1);
  const netz = new THREE.SkinnedMesh(g, material);
  netz.add(gelenke.huefte);
  netz.updateMatrixWorld(true);
  netz.bind(new THREE.Skeleton(GELENKNAMEN.map((n) => gelenke[n])));
  netz.castShadow = netz.receiveShadow = true;
  netz.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.5);
  const g2 = new Baukasten(5, 0.05);
  g2.zylinder(0, 0, 0, 0.009, 0.009, 0.13, FARBE.messing, 5);
  g2.quader(0, 0.135, 0, 0.055, 0.014, 0.014, FARBE.messing);
  for (const v of [-1, 1]) g2.quader(v * 0.022, 0.22, 0, 0.012, 0.17, 0.012, 0xffe6a0);
  const gabel = g2.baue(material, false, false);
  gabel.matrixAutoUpdate = true;
  gabel.position.set(-0.025, -0.33, 0.03);
  gabel.rotation.x = Math.PI - 0.5;
  gabel.visible = false;
  gelenke.ellbogenR.add(gabel);
  const wurzel = new THREE.Group();
  wurzel.add(netz);
  netz.scale.setScalar(a.groesse);
  return { wurzel, netz, gelenke, material, gabel, haar: [k.haarAb, k.haarBis] };
}

function baueKopf(k: Koerperbauer, a: Aussehen): void {
  k.fett = (h) => (h < 1.68 ? 0.13 : 0.05);
  const an: Gewicht = [['kopf', 1]];
  const g = 1.13;
  const y = (v: number) => 1.5 + (v - 1.5) * g;
  k.schlauch([
    { y: 1.48, rx: 0.046, rz: 0.05, farbe: a.haut, an: [['brust', 0.5], ['kopf', 0.5]] },
    { y: y(1.54), rx: 0.048, rz: 0.052, farbe: a.haut, an },
    { y: y(1.545), z: 0.022, rx: 0.044, rz: 0.066, farbe: a.haut, an },
    { y: y(1.575), z: 0.014, rx: 0.074, rz: 0.09, farbe: a.haut, an },
    { y: y(1.625), z: 0.006, rx: 0.09, rz: 0.106, farbe: a.haut, an },
    { y: y(1.685), z: 0, rx: 0.096, rz: 0.112, farbe: a.haut, an },
    { y: y(1.74), z: -0.005, rx: 0.09, rz: 0.105, farbe: a.haut, an },
    { y: y(1.785), z: -0.01, rx: 0.06, rz: 0.075, farbe: a.haut, an },
  ], 12);
  // Gesicht
  const augen = y(1.655);
  for (const v of [-1, 1]) {
    k.form(kugel(), v * 0.04, augen, 0.097, 0xf7f2e6, 'kopf', [0, v * 0.3, 0], 0.02, 0.018, 0.012);
    k.form(kugel(), v * 0.039, augen, 0.107, a.augen, 'kopf', [0, v * 0.2, 0], 0.0115, 0.0135, 0.006);
    k.form(kugel(0), v * 0.038, augen, 0.112, 0x16181c, 'kopf', [0, 0, 0], 0.006, 0.007, 0.004);
    k.form(wuerfel(), v * 0.042, augen + 0.034, 0.107, a.haar, 'kopf', [0, v * 0.3, v * -0.12], 0.042, 0.009, 0.012);
    k.form(kugel(0), v * 0.098, y(1.645), -0.002, a.haut, 'kopf', [0, 0, 0], 0.014, 0.03, 0.021);
  }
  k.form(new THREE.ConeGeometry(0.016, 0.045, 4), 0, y(1.628), 0.114, a.haut, 'kopf', [-0.25, Math.PI / 4, 0]);
  const lippe = new THREE.Color(a.haut).multiplyScalar(0.62).getHex();
  k.form(wuerfel(), 0, y(1.588), 0.1015, lippe, 'kopf', [0, 0, 0], 0.036, 0.007, 0.008);
  for (const v of [-1, 1]) k.form(wuerfel(), v * 0.022, y(1.591), 0.099, lippe, 'kopf', [0, v * 0.3, v * 0.4], 0.014, 0.006, 0.008);

  if (a.brille) {
    for (const v of [-1, 1]) k.form(new THREE.TorusGeometry(0.03, 0.004, 4, 10), v * 0.04, augen, 0.122, FARBE.messing, 'kopf', [0, v * 0.2, 0]);
    k.form(wuerfel(), 0, augen, 0.126, FARBE.messing, 'kopf', [0, 0, 0], 0.022, 0.005, 0.005);
  }
  k.haarAb = k.pos.length / 3;
  if (a.bart) {
    for (let i = 0; i < 7; i++) {
      const w = (i - 3) * 0.33;
      k.form(new THREE.ConeGeometry(0.026, 0.085, 4), Math.sin(w) * 0.075, y(1.553), Math.cos(w) * 0.078 + 0.012, a.haar, 'kopf', [Math.PI - 0.15, w, 0]);
    }
    for (const v of [-1, 1]) k.form(wuerfel(), v * 0.022, y(1.602), 0.106, a.haar, 'kopf', [0, v * 0.3, v * 0.25], 0.042, 0.012, 0.012);
  }
  if (a.frisur !== 'glatze') baueHaar(k, a, y, an);
  k.haarBis = k.pos.length / 3;
}

function baueHaar(k: Koerperbauer, a: Aussehen, y: (v: number) => number, an: Gewicht): void {
  const f = a.frisur;
  const z = zufallsquelle(12);
  const kurz = f === 'kurz' || f === 'dutt' || f === 'zopf';
  k.schlauch([
    { y: y(kurz ? 1.635 : 1.6), z: -0.045, rx: kurz ? 0.094 : 0.099, rz: 0.075, farbe: a.haar, an },
    { y: y(1.66), z: -0.036, rx: kurz ? 0.106 : 0.112, rz: 0.092, farbe: a.haar, an },
    { y: y(1.715), z: -0.012, rx: kurz ? 0.109 : 0.114, rz: 0.12, farbe: a.haar, an },
    { y: y(1.765), z: -0.008, rx: 0.1, rz: 0.114, farbe: a.haar, an },
    { y: y(1.805), z: -0.012, rx: 0.062, rz: 0.074, farbe: a.haar, an },
  ], 11);
  const kegel = (r: number, h: number) => new THREE.ConeGeometry(r, h, 4);
  // Pony
  for (let i = 0; i < 6; i++) {
    const x = -0.075 + i * 0.03;
    k.form(kegel(0.026, f === 'kurz' ? 0.065 : 0.09), x, y(f === 'kurz' ? 1.728 : 1.712) - Math.abs(x) * 0.12, 0.104 - x * x * 5, a.haar, 'kopf', [Math.PI - 0.22, 0, 0.55 - i * 0.07]);
  }
  if (f === 'kinnlang' || f === 'lang') {
    const l = f === 'lang' ? 0.36 : 0.14;
    for (let i = 0; i < 15; i++) {
      const w = Math.PI * 0.42 + (i / 14) * Math.PI * 1.16;
      k.form(kegel(f === 'lang' ? 0.042 : 0.034, l + z() * 0.05), Math.sin(w) * 0.1, y(1.665) - l / 2 + z() * 0.012, Math.cos(w) * 0.095 - 0.022, a.haar, 'kopf', [Math.PI + Math.cos(w) * 0.2, -w, 0]);
    }
  }
  if (f === 'kurz' || f === 'kinnlang') {
    for (let i = 0; i < 8; i++) k.form(kegel(0.03, 0.09), (z() - 0.5) * 0.13, y(1.795), (z() - 0.5) * 0.13 - 0.01, a.haar, 'kopf', [z() * 1.6 - 1.1, 0, z() * 1.4 - 0.7]);
  }
  if (f === 'zopf') {
    for (let i = 0; i < 6; i++) k.form(kugel(), 0.02 * Math.sin(i * 2), y(1.66) - i * 0.058, -0.125 - Math.sin(i * 0.5) * 0.035, a.haar, 'kopf', [0, i, 0], 0.036 - i * 0.002, 0.04, 0.034 - i * 0.002);
    k.form(kugel(0), 0, y(1.66) - 0.33, -0.14, a.schal, 'kopf', [0, 0, 0], 0.024, 0.02, 0.024);
    k.form(kegel(0.026, 0.09), 0, y(1.66) - 0.385, -0.137, a.haar, 'kopf', [Math.PI, 0, 0]);
  }
  if (f === 'dutt') {
    k.form(kugel(), 0, y(1.8), -0.085, a.haar, 'kopf', [0, 0, 0], 0.058, 0.054, 0.055);
    k.form(wuerfel(), 0, y(1.805), -0.085, FARBE.messing, 'kopf', [0, 0, 0.7], 0.17, 0.009, 0.009);
  }
  if (f === 'locken') {
    for (let i = 0; i < 34; i++) {
      const w = Math.PI * 0.36 + z() * Math.PI * 1.28;
      const h = z();
      const r = 0.112 * Math.sqrt(1 - Math.max(0, h - 0.45) ** 2 * 2.6);
      k.form(kugel(0), Math.sin(w) * r, y(1.62 + h * 0.185), Math.cos(w) * r - 0.012, a.haar, 'kopf', [z() * 3, z() * 3, 0], 0.036, 0.034, 0.036);
    }
    for (let i = 0; i < 9; i++) k.form(kugel(0), (z() - 0.5) * 0.15, y(1.79) + z() * 0.02, (z() - 0.5) * 0.16, a.haar, 'kopf', [z() * 3, 0, 0], 0.036, 0.033, 0.036);
  }
}

const FARBHILFE = new THREE.Color();
/** Färbt nur das Haar um. */
export function faerbeHaar(f: Figur, farbe: number): void {
  const attr = f.netz.geometry.getAttribute('color') as THREE.BufferAttribute;
  FARBHILFE.set(farbe);
  for (let i = f.haar[0]; i < f.haar[1]; i++) {
    const h = 1 + (((Math.floor(i / 3) * 37) % 11) / 11 - 0.5) * 0.12;
    attr.setXYZ(i, FARBHILFE.r * h, FARBHILFE.g * h, FARBHILFE.b * h);
  }
  attr.needsUpdate = true;
}

/** Körperfülle: 0 ist die Ausgangsform, negativ schlanker, positiv runder. */
export function setzeFuelle(f: Figur, wert: number): void {
  f.netz.morphTargetInfluences![0] = wert;
}

export function entsorge(f: Figur): void {
  f.wurzel.removeFromParent();
  f.netz.geometry.dispose();
  f.netz.skeleton.dispose();
  f.gabel.geometry.dispose();
  f.material.dispose();
}
