import * as THREE from 'three';
import { KLANGLICHT } from '../daten/farben';
import { zufallsquelle } from '../kern/zufall';
import { Baukasten } from './baukasten';
import type { Gelaende } from './gelaende';
import { MATERIAL } from './material';
import { GEHEGE } from './umland';

interface Tier { netz: THREE.Mesh; art: number; x: number; z: number; zx: number; zz: number; pause: number; phase: number }

/** Summhörnchen: runde Fellkugel mit Stimmgabelhorn */
function summhoernchen(): Baukasten {
  const b = new Baukasten(91, 0.06);
  b.kugel(0, 0.42, 0, 0.4, 0xb9a0d8, 0.95);
  b.kugel(0, 0.62, 0.3, 0.24, 0xd4c0ea);
  for (const v of [-1, 1]) {
    b.kugel(v * 0.09, 0.68, 0.5, 0.035, 0x1a1426, 1, 0);
    b.zylinder(v * 0.13, 0.76, 0.26, 0.07, 0, 0.26, 0xb9a0d8, 4, { rz: -v * 0.3 });
    b.zylinder(v * 0.045, 0.86, 0.38, 0.015, 0.012, 0.2, 0xffcf7a, 4);
    b.zylinder(v * 0.18, 0, 0.12, 0.06, 0.06, 0.16, 0x7a6498, 5);
    b.zylinder(v * 0.18, 0, -0.15, 0.06, 0.06, 0.16, 0x7a6498, 5);
  }
  for (let i = 0; i < 4; i++) b.kugel(0, 0.5 + i * 0.16, -0.38 - Math.sin(i) * 0.12, 0.17 - i * 0.01, 0xd4c0ea, 1, 0);
  return b;
}
/** Nebelkalb: langbeinig, mit wolkigem Rücken */
function nebelkalb(): Baukasten {
  const b = new Baukasten(92, 0.05);
  for (const x of [-0.2, 0.2]) for (const z of [-0.42, 0.42]) b.zylinder(x, 0, z, 0.06, 0.08, 0.8, 0x6f86a8, 5);
  for (let i = 0; i < 7; i++) b.kugel(((i % 3) - 1) * 0.18, 0.98 + (i % 2) * 0.12, -0.45 + i * 0.15, 0.3, 0xdfe8f6, 0.9, 1);
  b.balken([0, 1.05, 0.5], [0, 1.55, 0.85], 0.2, 0.2, 0x8fa4c4);
  b.kugel(0, 1.62, 0.98, 0.2, 0x9fb4d0, 0.9);
  for (const v of [-1, 1]) {
    b.kugel(v * 0.11, 1.68, 1.12, 0.035, 0x1a1426, 1, 0);
    b.zylinder(v * 0.14, 1.72, 0.9, 0.06, 0, 0.3, 0xdfe8f6, 4, { rz: -v * 0.9 });
  }
  return b;
}
/** Glimmschnecke: langsam, mit leuchtendem Kristallhaus */
function glimmschnecke(): Baukasten {
  const b = new Baukasten(93, 0.05);
  b.kugel(0, 0.14, 0.05, 0.42, 0x5a8f7a, 0.4);
  b.kugel(0, 0.3, 0.42, 0.17, 0x6fa88e);
  for (const v of [-1, 1]) {
    b.zylinder(v * 0.08, 0.4, 0.46, 0.02, 0.015, 0.22, 0x6fa88e, 4, { rz: -v * 0.25 });
    b.kugel(v * 0.13, 0.62, 0.46, 0.04, 0xfff0c0, 1, 0);
  }
  for (let i = 0; i < 6; i++) b.zylinder(Math.sin(i * 1.05) * 0.17, 0.2, -0.12 + Math.cos(i * 1.05) * 0.17, 0.12, 0, 0.55 + (i % 2) * 0.25, KLANGLICHT[1 + (i % 2)], 5, { rx: Math.cos(i * 1.05) * 0.3, rz: -Math.sin(i * 1.05) * 0.3 });
  return b;
}

export interface Wesen { gruppe: THREE.Group; aktualisiere(dt: number): void; freue(): void }

export function baueWesen(g: Gelaende): Wesen {
  const gruppe = new THREE.Group();
  const formen = [summhoernchen(), nebelkalb(), glimmschnecke()].map((b) => b.baue(MATERIAL.aussen).geometry);
  const z01 = zufallsquelle(5);
  const tempo = [1.6, 0.8, 0.22];
  let freude = 0;
  let zeit = 0;
  const innen = GEHEGE.halb - 1.4;
  const tiere: Tier[] = [0, 0, 0, 1, 1, 2, 2].map((art) => {
    const netz = new THREE.Mesh(formen[art], MATERIAL.aussen);
    netz.castShadow = true;
    gruppe.add(netz);
    const x = GEHEGE.x + (z01() * 2 - 1) * innen;
    const z = GEHEGE.z + (z01() * 2 - 1) * innen;
    return { netz, art, x, z, zx: x, zz: z, pause: z01() * 4, phase: z01() * 6 };
  });
  return {
    gruppe,
    freue: () => { freude = 4; },
    aktualisiere(dt) {
      zeit += dt;
      freude = Math.max(0, freude - dt);
      for (const t of tiere) {
        const dx = t.zx - t.x;
        const dz = t.zz - t.z;
        const d = Math.hypot(dx, dz);
        let geht = false;
        if (d > 0.1) {
          geht = true;
          const s = Math.min(d, tempo[t.art] * dt) / d;
          t.x += dx * s;
          t.z += dz * s;
          t.netz.rotation.y = Math.atan2(dx, dz);
        } else if ((t.pause -= dt) < 0) {
          t.pause = 2 + z01() * 6;
          t.zx = freude ? GEHEGE.x + innen : GEHEGE.x + (z01() * 2 - 1) * innen;
          t.zz = GEHEGE.z + (z01() * 2 - 1) * innen;
        }
        const huepf = t.art === 0 && geht ? Math.abs(Math.sin(zeit * 9 + t.phase)) * 0.22 : freude ? Math.abs(Math.sin(zeit * 7 + t.phase)) * 0.3 : 0;
        t.netz.position.set(t.x, g.hoehe(t.x, t.z) + huepf + (t.art === 1 ? Math.sin(zeit + t.phase) * 0.04 : 0), t.z);
        t.netz.rotation.z = t.art === 1 && geht ? Math.sin(zeit * 4 + t.phase) * 0.04 : 0;
      }
    },
  };
}
