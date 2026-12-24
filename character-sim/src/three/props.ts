import * as THREE from 'three';

/** Kleine Requisiten für Hand/Essen; Einheiten Meter */
const M = (color: string, roughness = 0.6, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, ...extra });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, y = 0, x = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
const glassM = () => M('#ffffff', 0.05, { transparent: true, opacity: 0.28, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
type Build = (tint: string) => THREE.Object3D[];
const cyl = (a: number, b: number, h: number, open = false) => new THREE.CylinderGeometry(a, b, h, 32, 1, open);
const PROPS: Record<string, Build> = {
  glass: (t) => [mesh(cyl(0.034, 0.028, 0.12, true), glassM()), mesh(cyl(0.031, 0.027, 0.085), M(t, 0.1, { transparent: true, opacity: 0.85 }), -0.014)],
  wine: (t) => [mesh(new THREE.SphereGeometry(0.038, 32, 20, 0, 7, 0.75, 2.4), glassM(), 0.06), mesh(new THREE.SphereGeometry(0.034, 32, 16, 0, 7, 1.5, 1.6), M(t, 0.1), 0.06), mesh(cyl(0.004, 0.004, 0.08), glassM(), -0.015), mesh(cyl(0.03, 0.032, 0.004), glassM(), -0.055)],
  bottle: (t) => [mesh(cyl(0.031, 0.031, 0.14), M(t, 0.15, { transparent: true, opacity: 0.9, clearcoat: 1 }), -0.02), mesh(cyl(0.013, 0.03, 0.05), M(t, 0.15, { transparent: true, opacity: 0.9 }), 0.075), mesh(cyl(0.012, 0.012, 0.05), M(t, 0.15), 0.12), mesh(cyl(0.0315, 0.0315, 0.06), M('#efe6d2', 0.8), -0.02)],
  mug: (t) => [mesh(cyl(0.04, 0.036, 0.09), M('#e9e4db', 0.35)), mesh(cyl(0.036, 0.036, 0.004), M(t, 0.2), 0.044), Object.assign(mesh(new THREE.TorusGeometry(0.024, 0.006, 12, 24), M('#e9e4db', 0.35), 0, 0.045))],
  cup: (t) => [mesh(cyl(0.043, 0.031, 0.13), M(t, 0.7)), mesh(cyl(0.045, 0.045, 0.008), M('#f4f1ec', 0.5), 0.067), mesh(cyl(0.004, 0.004, 0.08), M('#d64541', 0.5), 0.1)],
  pizza: () => {
    const s = new THREE.Shape(); s.moveTo(0, 0.09); s.lineTo(-0.05, -0.06); s.quadraticCurveTo(0, -0.085, 0.05, -0.06); s.lineTo(0, 0.09);
    const b = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }), M('#e6b04e', 0.55)), crust = mesh(new THREE.CapsuleGeometry(0.012, 0.085, 8, 16), M('#b97a3c', 0.8), -0.07, 0, 0.004); crust.rotation.z = Math.PI / 2;
    return [b, crust, ...[[0, 0.02], [-0.018, -0.03], [0.02, -0.038]].map(([x, y]) => { const p = mesh(cyl(0.013, 0.013, 0.004), M('#a8332a', 0.5), y, x, 0.013); p.rotation.x = Math.PI / 2; return p; })];
  },
  burger: () => { const bun = M('#c98a45', 0.6), top = mesh(new THREE.SphereGeometry(0.05, 32, 16, 0, 7, 0, 1.57), bun, 0.014); top.scale.y = 0.75; return [top, mesh(cyl(0.05, 0.046, 0.018), bun, -0.024), mesh(cyl(0.052, 0.052, 0.013), M('#5b3320', 0.8), -0.008), mesh(cyl(0.055, 0.053, 0.005), M('#6fa53f', 0.6), 0.002), mesh(cyl(0.051, 0.051, 0.005), M('#c23a2e', 0.4), 0.008), mesh(new THREE.BoxGeometry(0.082, 0.003, 0.082), M('#f0b32f', 0.5), 0.0125)]; },
  sweet: (t) => [mesh(new THREE.TorusGeometry(0.03, 0.017, 16, 40), M('#cf9650', 0.7)), Object.assign(mesh(new THREE.TorusGeometry(0.03, 0.0165, 16, 40), M(t, 0.25, { clearcoat: 0.8 }), 0, 0, 0.004))],
  icecream: (t) => [mesh(new THREE.ConeGeometry(0.026, 0.1, 24), M('#c98f4e', 0.8), -0.04), mesh(new THREE.SphereGeometry(0.032, 24, 18), M(t, 0.55), 0.025)].map((o, i) => { if (!i) o.rotation.x = Math.PI; return o; }),
  apple: (t) => [mesh(new THREE.SphereGeometry(0.036, 28, 20), M(t, 0.3, { clearcoat: 0.5 })), mesh(cyl(0.0015, 0.002, 0.02), M('#5a3d22'), 0.042)],
  bowl: (t) => [mesh(new THREE.SphereGeometry(0.06, 32, 16, 0, 7, 1.57, 1.57), M('#e9e4db', 0.35, { side: THREE.DoubleSide }), 0.02), ...Array.from({ length: 14 }, (_, i) => mesh(new THREE.IcosahedronGeometry(0.013 + (i % 3) * 0.003), M(i % 3 ? t : i % 2 ? '#c23a2e' : '#efe3b8', 0.6), 0.022, Math.cos(i * 2.4) * 0.012 * (i ** 0.5), Math.sin(i * 2.4) * 0.012 * i ** 0.5))],
  bread: () => [mesh(new THREE.CapsuleGeometry(0.026, 0.1, 10, 20), M('#c98d4b', 0.8)), Object.assign(mesh(new THREE.CapsuleGeometry(0.02, 0.1, 10, 20), M('#7fa84b', 0.7), 0, 0, 0.012))],
  dumbbell: () => { const h = mesh(cyl(0.012, 0.012, 0.13), M('#9a9da1', 0.3, { metalness: 1 })), a = mesh(cyl(0.042, 0.042, 0.04), M('#26282b', 0.6), 0.075), b = a.clone(); b.position.y = -0.075; return [h, a, b]; },
};
export type PropName = keyof typeof PROPS;
export function makeProp(name: string, tint = '#d9b45a') { const g = new THREE.Group(); for (const o of (PROPS[name] ?? PROPS.glass)(tint)) g.add(o); g.name = name; return g; }
export const isDrinkProp = (n: string) => ['glass', 'wine', 'bottle', 'mug', 'cup'].includes(n);
