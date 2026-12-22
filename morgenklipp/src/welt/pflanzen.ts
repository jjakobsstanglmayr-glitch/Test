import * as THREE from 'three';
import { FARBE } from '../daten/farben';
import { rauschen, zufallsquelle } from '../kern/zufall';
import type { Physikwelt } from '../physik/kollision';
import { Baukasten } from './baukasten';
import { abstandZumWeg, freizuhalten, INSELMITTE, MEERESHOEHE, type Gelaende } from './gelaende';
import { MATERIAL } from './material';

interface Art { geometrie: THREE.BufferGeometry; schatten: boolean }
interface Pflanze { art: number; x: number; y: number; z: number; groesse: number; dreh: number; neigung: number }

const KACHEL = 75;

function arten(): Art[] {
  const nimm = (b: Baukasten) => b.baue(MATERIAL.aussen).geometry;
  // Windkiefer: Etagen sind leewärts versetzt
  const kiefer = new Baukasten(51, 0.09);
  kiefer.zylinder(0, -0.5, 0, 0.24, 0.12, 4.6, FARBE.holzDunkel, 5);
  for (let i = 0; i < 4; i++) kiefer.zylinder(0.12 * i, 1.5 + i * 1.15, 0.05 * i, 1.75 - i * 0.36, 0.12, 1.75, i % 2 ? 0x2f5f5a : 0x3b7068, 7, { rz: -0.07, ry: i });
  // Harfenbaum: gegabelter Stamm wie eine Stimmgabel
  const harfe = new Baukasten(52, 0.09);
  harfe.zylinder(0, -0.5, 0, 0.32, 0.2, 2.4, FARBE.treibholz, 6);
  for (const v of [-1, 1]) {
    harfe.balken([0, 1.8, 0], [v * 0.75, 2.7, 0], 0.2, 0.2, FARBE.treibholz);
    harfe.balken([v * 0.75, 2.6, 0], [v * 0.85, 4.6, 0], 0.17, 0.17, FARBE.treibholz);
    harfe.kugel(v * 1.0, 4.9, 0.1, 1.25, v > 0 ? 0x9a5fae : 0x7f55a8, 0.85);
    harfe.kugel(v * 0.9, 5.8, -0.25, 0.8, 0xc07fc4, 0.85);
  }
  harfe.kugel(0, 5.3, 0.5, 0.9, 0x6f6ab8, 0.8);
  const busch = new Baukasten(53, 0.1);
  busch.kugel(0, 0.3, 0, 0.7, FARBE.stoffGruen, 0.75);
  busch.kugel(0.55, 0.22, 0.25, 0.5, FARBE.blatt, 0.75);
  busch.kugel(-0.35, 0.2, 0.45, 0.42, 0x8a9b4a, 0.8);
  const fels = new Baukasten(54, 0.1);
  fels.kugel(0, 0.2, 0, 1, FARBE.fels, 0.7, 0);
  fels.kugel(0.75, 0.05, 0.35, 0.6, FARBE.felsDunkel, 0.7, 0);
  const gras = new Baukasten(55, 0.14);
  for (let i = 0; i < 5; i++) {
    const w = i * 1.26;
    const x = Math.cos(w) * 0.16;
    const z = Math.sin(w) * 0.16;
    const h = 0.32 + (i % 3) * 0.12;
    const s: [number, number, number] = [x * 1.9, h, z * 1.9];
    const qx = Math.sin(w) * 0.045;
    const qz = -Math.cos(w) * 0.045;
    for (const v of [1, -1]) gras.dreieck([x + qx * v, -0.05, z + qz * v], [x - qx * v, -0.05, z - qz * v], s, i % 2 ? FARBE.grasHell : FARBE.gras);
  }
  const blume = new Baukasten(56, 0.12);
  for (let i = 0; i < 4; i++) {
    const x = Math.cos(i * 1.9) * 0.25;
    const z = Math.sin(i * 1.9) * 0.25;
    blume.zylinder(x, -0.05, z, 0.02, 0.015, 0.32, FARBE.blatt, 3);
    blume.kugel(x, 0.3, z, 0.06, i % 2 ? 0xe58fa0 : 0xf4e3b0, 1, 0);
  }
  return [
    { geometrie: nimm(kiefer), schatten: true }, { geometrie: nimm(harfe), schatten: true },
    { geometrie: nimm(busch), schatten: true }, { geometrie: nimm(fels), schatten: true },
    { geometrie: nimm(gras), schatten: false }, { geometrie: nimm(blume), schatten: false },
  ];
}

const STAMM = [0.34, 0.4, 0.55, 0.95];
const STAMMHOEHE = [5, 5, 0.75, 0.85];

/** Verteilt Bäume, Büsche, Felsen und Gras über die Insel. */
export function bauePflanzen(gelaende: Gelaende, physik: Physikwelt): THREE.Group {
  const z01 = zufallsquelle(4242);
  const pflanzen: Pflanze[] = [];
  const amHof = (x: number, z: number, rand: number) => x > -38 - rand && x < 46 + rand && z > -50 - rand && z < 20 + rand;

  const setze = (art: number, x: number, z: number, groesse: number) => {
    if (freizuhalten(x, z)) return;
    const y = gelaende.hoehe(x, z);
    const steil = gelaende.gefaelle(x, z).staerke;
    if (y < MEERESHOEHE + (art === 3 ? -1 : 3.6) || steil > (art === 3 ? 1.6 : 0.75)) return;
    pflanzen.push({ art, x, y, z, groesse, dreh: z01() * Math.PI * 2, neigung: (z01() - 0.5) * 0.12 });
    if (art <= 3) physik.zylinder(x, y - 1, z, STAMM[art] * groesse, 1 + STAMMHOEHE[art] * groesse);
  };
  const ort = () => [INSELMITTE.x + (z01() * 2 - 1) * 155, INSELMITTE.z + (z01() * 2 - 1) * 150] as const;

  for (let i = 0; i < 5200; i++) {
    const [x, z] = ort();
    if (amHof(x, z, 5) || abstandZumWeg(x, z) < 5) continue;
    const wald = rauschen(x / 34 + 5, z / 34) * 0.5 + (x < -28 ? 0.42 : -0.18);
    if (z01() > wald * 0.42) continue;
    setze(z01() < 0.62 ? 0 : 1, x, z, 0.8 + z01() * 0.75);
  }
  for (let i = 0; i < 520; i++) {
    const [x, z] = ort();
    if (amHof(x, z, 2) || abstandZumWeg(x, z) < 3.6) continue;
    setze(z01() < 0.6 ? 2 : 3, x, z, 0.6 + z01() * 1.1);
  }
  // Einzelne Bäume an der Akademie und am Weg
  for (const [x, z, a] of [[-7, 26, 1], [8.5, 27, 1], [-14, 24, 0], [17, 21.5, 0], [15, 38, 1], [-6, 40, 0], [12, 58, 1], [-7, 60, 1], [46, -30, 0], [47, 8, 0], [-41, 18, 0], [-42, -8, 0]]) setze(a, x, z, 1.15);
  for (let i = 0; i < 9000; i++) {
    const [x, z] = ort();
    if (amHof(x, z, -0.5) || abstandZumWeg(x, z) < 2.3) continue;
    setze(z01() < 0.13 ? 5 : 4, x, z, 0.8 + z01() * 0.9);
  }
  // Rasen im Innenhof
  for (let i = 0; i < 900; i++) {
    const x = (z01() * 2 - 1) * 22.5;
    const z = (z01() * 2 - 1) * 16.5;
    if (Math.hypot(x, z) < 9.2 || Math.abs(x) < 2.4 || Math.abs(z) < 2 || (x > 0 && Math.abs(z - 6) < 2)) continue;
    if (Math.abs(Math.abs(x) - 14) < 3.8 && Math.abs(z - (z > 0 ? 12.6 : -10.6)) < 2.4) continue;
    setze(z01() < 0.1 ? 5 : 4, x, z, 0.5 + z01() * 0.4);
  }

  const gruppe = new THREE.Group();
  const kacheln = new Map<string, Pflanze[]>();
  for (const p of pflanzen) {
    // Kleines nur in Sichtweite zeichnen, daher in feineren Kacheln
    const k = p.art >= 4 ? 25 : KACHEL;
    const s = `${p.art}|${Math.floor(p.x / k)}|${Math.floor(p.z / k)}`;
    const l = kacheln.get(s);
    if (l) l.push(p);
    else kacheln.set(s, [p]);
  }
  const vorlagen = arten();
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  for (const liste of kacheln.values()) {
    const art = vorlagen[liste[0].art];
    const netz = new THREE.InstancedMesh(art.geometrie, MATERIAL.aussen, liste.length);
    liste.forEach((p, i) => {
      m.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(p.neigung, p.dreh, p.neigung)), s.setScalar(p.groesse));
      netz.setMatrixAt(i, m);
    });
    netz.computeBoundingSphere();
    netz.castShadow = art.schatten;
    netz.receiveShadow = true;
    netz.matrixAutoUpdate = false;
    netz.userData.sichtweite = liste[0].art >= 4 ? 62 : 420;
    gruppe.add(netz);
  }
  return gruppe;
}

export function pflanzenSichtweite(gruppe: THREE.Group, kamera: THREE.Vector3): void {
  for (const n of gruppe.children as THREE.InstancedMesh[]) {
    const k = n.boundingSphere!;
    n.visible = k.center.distanceTo(kamera) - k.radius < n.userData.sichtweite;
  }
}
