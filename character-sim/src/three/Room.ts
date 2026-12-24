import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const SPOTS = {
  center: { x: 0, z: 0, ry: 0 },
  bed: { x: -1.95, z: 0.32, ry: 0 },
  sofa: { x: 2.0, z: -1.12, ry: -0.35 },
  mat: { x: 0.95, z: 0.55, ry: -0.2 },
} as const;
export type Spot = keyof typeof SPOTS;
export const BED_TOP = 0.52, SEAT_TOP = 0.46;

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t;
}
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

/** Wohnraum mit Tageslicht, das der Spieluhr folgt */
export class Room {
  readonly group = new THREE.Group();
  readonly sun = new THREE.DirectionalLight('#fff1dd', 3); readonly key = new THREE.SpotLight('#ffe9d2', 26, 9, 0.75, 0.9, 1.6); readonly rim = new THREE.DirectionalLight('#cfe0ff', 1.1); readonly lamp = new THREE.PointLight('#ffb36b', 0, 6, 1.8);
  readonly hemi = new THREE.HemisphereLight('#dfe8f5', '#8a7460', 0.5);
  private sky: THREE.MeshBasicMaterial; private bulb: THREE.MeshStandardMaterial; readonly gym = new THREE.Group();
  constructor() {
    const g = this.group, std = (color: string, roughness = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, par: THREE.Object3D = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
    const box = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2));
    const wood = canvasTex(1024, 1024, (c) => {
      for (let r = 0; r < 8; r++) for (let k = -1; k < 2; k++) {
        const x = k * 640 + ((r * 270) % 640), y = r * 128, b = 0.85 + rnd() * 0.25; c.fillStyle = `rgb(${168 * b},${126 * b},${88 * b})`; c.fillRect(x, y, 640, 128);
        for (let i = 0; i < 46; i++) { c.strokeStyle = `rgba(70,42,20,${0.03 + rnd() * 0.09})`; c.lineWidth = 0.6 + rnd() * 2; c.beginPath(); const yy = y + rnd() * 128; c.moveTo(x, yy); c.bezierCurveTo(x + 200, yy + rnd() * 14 - 7, x + 420, yy + rnd() * 14 - 7, x + 640, yy); c.stroke(); }
        c.fillStyle = 'rgba(30,16,8,.55)'; c.fillRect(x, y, 640, 2); c.fillRect(x, y, 2, 128);
      }
    }, [2.4, 2.4]);
    const floor = add(new THREE.PlaneGeometry(9, 9), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.48 }), 0, 0, 0); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
    const wall = std('#cfc6ba', 0.95), wall2 = std('#a9b0ab', 0.95);
    add(new THREE.PlaneGeometry(9, 3), wall2, 0, 1.5, -2.6).castShadow = false; const lw = add(new THREE.PlaneGeometry(9, 3), wall, -3.6, 1.5, 0); lw.rotation.y = Math.PI / 2; const rw = add(new THREE.PlaneGeometry(9, 3), wall, 3.6, 1.5, 0); rw.rotation.y = -Math.PI / 2; lw.castShadow = rw.castShadow = false;
    const fw = add(new THREE.PlaneGeometry(9, 3), wall, 0, 1.5, 4.4); fw.rotation.y = Math.PI; fw.castShadow = false; const ce = add(new THREE.PlaneGeometry(9, 9), std('#e4dfd6', 1), 0, 2.9, 0); ce.rotation.x = Math.PI / 2; ce.castShadow = false;
    add(box(9, 0.1, 0.03), std('#f2eee8'), 0, 0.05, -2.58);
    // Fenster
    this.sky = new THREE.MeshBasicMaterial({ color: '#bcd6f2', toneMapped: true }); const win = add(new THREE.PlaneGeometry(1.7, 1.5), this.sky, 0.15, 1.62, -2.59); win.castShadow = false;
    const fr = std('#f5f2ec', 0.5); for (const [w, h, x, y] of [[1.86, 0.07, 0.15, 2.4], [1.95, 0.08, 0.15, 0.84], [0.07, 1.6, -0.73, 1.62], [0.07, 1.6, 1.03, 1.62], [0.04, 1.5, 0.15, 1.62], [1.7, 0.03, 0.15, 1.9]]) add(box(w, h, 0.09), fr, x, y, -2.56);
    const curtain = new THREE.PlaneGeometry(0.75, 2.35, 60, 1); { const p = curtain.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 42) * 0.045 + Math.sin(p.getX(i) * 17) * 0.02); curtain.computeVertexNormals(); }
    const cm = std('#d9d2c6', 0.95, { side: THREE.DoubleSide }); add(curtain, cm, -1.0, 1.35, -2.45); add(curtain, cm, 1.3, 1.35, -2.45); const rod = add(new THREE.CylinderGeometry(0.014, 0.014, 3.1), std('#3b3733', 0.4, { metalness: 0.8 }), 0.15, 2.54, -2.45); rod.rotation.z = Math.PI / 2;
    // Bett
    const bed = new THREE.Group(); bed.position.set(-1.95, 0, -0.72); g.add(bed); const lin = std('#e9e4da', 0.95), oak = std('#8a6a4c', 0.6);
    add(box(1.5, 0.24, 2.1, 0.03), oak, 0, 0.16, 0, bed); add(box(1.44, 0.24, 2.04, 0.1), lin, 0, BED_TOP - 0.12, 0, bed); add(box(1.56, 1.0, 0.09, 0.05), std('#7d8580', 0.95), 0, 0.6, -1.08, bed);
    const pil = new THREE.SphereGeometry(1, 32, 20); for (const x of [-0.36, 0.36]) add(pil, lin, x, BED_TOP + 0.05, -0.83, bed).scale.set(0.33, 0.085, 0.19); add(box(1.52, 0.07, 0.6, 0.035), std('#6d7f86', 0.98), 0, BED_TOP + 0.0, 0.72, bed);
    // Sofa
    const sofa = new THREE.Group(); sofa.position.set(2.18, 0, -1.6); sofa.rotation.y = -0.35; g.add(sofa); const sf = std('#5d6b62', 0.97);
    add(box(1.7, 0.3, 0.86, 0.07), sf, 0, 0.2, 0, sofa); for (const x of [-0.38, 0.38]) { add(box(0.75, 0.16, 0.74, 0.07), sf, x, SEAT_TOP - 0.08, 0.05, sofa); add(box(0.74, 0.46, 0.2, 0.09), sf, x, 0.68, -0.33, sofa); } for (const x of [-0.86, 0.86]) add(box(0.19, 0.5, 0.86, 0.08), sf, x, 0.38, 0, sofa); add(box(0.4, 0.38, 0.13, 0.06), std('#c08a5e', 0.98), -0.55, 0.66, -0.12, sofa).rotation.set(-0.25, 0.3, 0);
    // Teppich, Pflanze, Bild, Lampe
    const rug = add(new THREE.CircleGeometry(1.25, 64), new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTex(512, 512, (c) => { c.fillStyle = '#b9ada0'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 26000; i++) { c.fillStyle = `rgba(${rnd() > 0.5 ? '255,250,240' : '70,60,50'},.07)`; c.fillRect(rnd() * 512, rnd() * 512, 2, 3); } c.strokeStyle = 'rgba(110,90,75,.6)'; c.lineWidth = 5; for (const r of [235, 222]) { c.beginPath(); c.arc(256, 256, r, 0, 7); c.stroke(); } }) }), 0, 0.006, 0); rug.rotation.x = -Math.PI / 2; rug.castShadow = false;
    const pot = add(new THREE.CylinderGeometry(0.17, 0.13, 0.32, 32), std('#d8d3c9', 0.5), 1.62, 0.16, -2.2); const leaf = new THREE.SphereGeometry(1, 14, 8), lm = std('#3f6b45', 0.6, { side: THREE.DoubleSide });
    for (let i = 0; i < 34; i++) { const a = i * 2.4, h = 0.25 + rnd() * 0.95, r = 0.08 + rnd() * 0.24, l = add(leaf, lm, Math.cos(a) * r, h, Math.sin(a) * r, pot); l.scale.set(0.055, 0.012, 0.15); l.rotation.set(0.5 - rnd() * 1.2, -a + Math.PI / 2, 0); }
    const art = canvasTex(256, 340, (c) => { const gr = c.createLinearGradient(0, 0, 0, 340); gr.addColorStop(0, '#e8d5bf'); gr.addColorStop(1, '#c78d6b'); c.fillStyle = gr; c.fillRect(0, 0, 256, 340); c.fillStyle = '#e07b4f'; c.beginPath(); c.arc(160, 110, 46, 0, 7); c.fill(); c.fillStyle = '#5c6f73'; c.beginPath(); c.moveTo(0, 240); c.quadraticCurveTo(90, 150, 180, 230); c.quadraticCurveTo(220, 265, 256, 225); c.lineTo(256, 340); c.lineTo(0, 340); c.fill(); });
    add(box(0.66, 0.86, 0.03), std('#2e2a27', 0.5), -2.0, 1.72, -2.57); add(new THREE.PlaneGeometry(0.58, 0.78), new THREE.MeshStandardMaterial({ map: art, roughness: 0.9 }), -2.0, 1.72, -2.55);
    add(new THREE.CylinderGeometry(0.012, 0.012, 1.55), std('#2e2a27', 0.4, { metalness: 0.7 }), 3.05, 0.78, -2.1); add(new THREE.CylinderGeometry(0.15, 0.17, 0.02, 32), std('#2e2a27', 0.4), 3.05, 0.01, -2.1); this.bulb = std('#f3dcb8', 0.9, { emissive: new THREE.Color('#ffb36b'), emissiveIntensity: 0, side: THREE.DoubleSide }); add(new THREE.CylinderGeometry(0.13, 0.21, 0.28, 40, 1, true), this.bulb, 3.05, 1.6, -2.1).castShadow = false; this.lamp.position.set(3.05, 1.55, -2.0); g.add(this.lamp);
    // Trainingsmatte
    add(box(0.68, 0.012, 1.75, 0.006), std('#4a5d78', 0.9), 0, 0.012, 0, this.gym); this.gym.position.set(SPOTS.mat.x, 0, SPOTS.mat.z); this.gym.rotation.y = SPOTS.mat.ry; this.gym.visible = false; g.add(this.gym);

    this.sun.position.set(1.6, 3.4, -1.5); this.key.position.set(1.7, 2.7, 2.8); this.key.target.position.set(0, 1, 0); this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.012; this.key.shadow.radius = 5; this.key.shadow.camera.near = 0.8; this.key.shadow.camera.far = 7;
    this.rim.position.set(-2.2, 2.6, -2); g.add(this.sun, this.key, this.key.target, this.rim, this.hemi);
  }
  /** hour 0–24 */
  setTime(hour: number, follow: THREE.Vector3) {
    const day = THREE.MathUtils.clamp(Math.sin(((hour - 6) / 14) * Math.PI) * 1.7, 0, 1), dusk = Math.max(0, 1 - Math.abs(hour - 19.5) / 2) + Math.max(0, 1 - Math.abs(hour - 6.7) / 1.4), night = 1 - day;
    this.sky.color.set('#0c1220').lerp(new THREE.Color('#cfe2f7'), day).lerp(new THREE.Color('#f0a878'), Math.min(1, dusk) * 0.6); this.sky.color.multiplyScalar(0.7 + 0.5 * day);
    this.sun.intensity = 1.6 * day; this.sun.color.set('#fff3e2').lerp(new THREE.Color('#ff9a5c'), Math.min(1, dusk)); this.rim.intensity = 0.35 + 0.85 * day; this.hemi.intensity = 0.12 + 0.3 * day;
    this.key.intensity = 9 + 4 * day; this.key.color.set('#ffe9d2').lerp(new THREE.Color('#ffc58a'), night * 0.8); this.lamp.intensity = 7 * night; this.bulb.emissiveIntensity = 1.6 * night;
    this.key.position.set(follow.x + 1.5, 2.7, follow.z + 2.7); this.key.target.position.set(follow.x, 0.95, follow.z);
    return 0.14 + 0.2 * day;
  }
}
