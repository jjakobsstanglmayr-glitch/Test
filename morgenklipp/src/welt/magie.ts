import * as THREE from 'three';
import { FARBE, KLANGLICHT } from '../daten/farben';
import { ZAUBER } from '../daten/zauber';
import { naehere, zufallsquelle } from '../kern/zufall';
import { Baukasten } from './baukasten';
import type { Kristall } from './bauplatz';
import { MATERIAL } from './material';

interface Buch { x: number; y: number; z: number; r: number; tempo: number; phase: number }
const FUNKEN = 420;
const BLUMEN = 96;
const WELLEN = 3;

/** Alles, was schwebt und leuchtet: Kristalle, Bücher, Felsen, Funken und gewirkte Zauber. */
export class Magie {
  readonly gruppe = new THREE.Group();
  private zeit = 0;
  private funkenzeit = { value: 0 };
  private funkenort = { value: new THREE.Vector3() };
  private kristallnetz: THREE.InstancedMesh;
  private buchnetz: THREE.InstancedMesh;
  private buecher: Buch[] = [];
  private inseln: { netz: THREE.Mesh; y: number }[] = [];
  private licht = new THREE.PointLight(ZAUBER.lichtklang.farbe, 0, 16, 1.5);
  private kugel: THREE.Mesh;
  private wellen: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  private wellenzeit = 9;
  private wellenort = new THREE.Vector3();
  leuchtet = false;
  private blumen: { x: number; y: number; z: number; ab: number }[] = [];
  private blumenzeiger = 0;
  private blumennetz: THREE.InstancedMesh;

  constructor(private kristalle: Kristall[]) {
    const m = new THREE.MeshBasicMaterial({ vertexColors: true });
    const form = new Baukasten(71, 0.22);
    form.geometrie(new THREE.OctahedronGeometry(1), new THREE.Matrix4().makeScale(0.55, 1.15, 0.55), 0xffffff);
    this.kristallnetz = new THREE.InstancedMesh(form.baue(m).geometry, m, kristalle.length);
    const f = new THREE.Color();
    kristalle.forEach((k, i) => this.kristallnetz.setColorAt(i, f.set(KLANGLICHT[k.farbe])));
    this.kristallnetz.frustumCulled = false;

    const z01 = zufallsquelle(808);
    for (let i = 0; i < 16; i++) {
      const imSaal = i < 9;
      this.buecher.push({
        x: imSaal ? 36 : -16, y: (imSaal ? 7 : 3.7) + z01() * (imSaal ? 2.5 : 0.8), z: imSaal ? 13 : -21,
        r: imSaal ? 2 + z01() * 3 : 0.7 + z01() * 0.9, tempo: 0.2 + z01() * 0.25, phase: z01() * 6.28,
      });
    }
    const b = new Baukasten(72, 0.05);
    for (const v of [-1, 1]) {
      b.quader(v * 0.13, 0.03, 0, 0.27, 0.025, 0.34, 0xffffff, { rz: v * 0.35 });
      b.quader(v * 0.12, 0.055, 0, 0.23, 0.03, 0.3, FARBE.creme, { rz: v * 0.35 });
    }
    this.buchnetz = new THREE.InstancedMesh(b.baue(MATERIAL.innen).geometry, MATERIAL.innen, this.buecher.length);
    this.buecher.forEach((_, i) => this.buchnetz.setColorAt(i, f.set([0xc0506a, 0x6a6fd0, 0x6fae78, 0xd9ad5a][i % 4])));
    this.buchnetz.frustumCulled = false;

    for (const [x, y, z, g] of [[-50, 19, -44, 5], [58, 24, -48, 7], [66, 13, 12, 4], [-58, 27, 14, 6], [-8, 36, -84, 8], [28, 25, 62, 4.5]]) this.baueInsel(x, y, z, g);
    this.gruppe.add(this.kristallnetz, this.buchnetz, this.baueFunken());

    this.kugel = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), new THREE.MeshBasicMaterial({ color: 0xfff3cf }));
    this.kugel.visible = false;
    for (let i = 0; i < WELLEN; i++) {
      const w = new THREE.Mesh(
        new THREE.TorusGeometry(1, 0.025, 5, 40).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: KLANGLICHT[i], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      w.visible = false;
      this.wellen.push(w);
    }
    const bl = new Baukasten(74, 0.12);
    bl.zylinder(0, 0, 0, 0.025, 0.02, 0.5, 0x5fae8a, 4);
    for (let i = 0; i < 5; i++) bl.kugel(Math.cos(i * 1.257) * 0.1, 0.53, Math.sin(i * 1.257) * 0.1, 0.075, KLANGLICHT[3], 0.6, 0);
    bl.kugel(0, 0.56, 0, 0.06, KLANGLICHT[0], 1, 0);
    this.blumennetz = new THREE.InstancedMesh(bl.baue(m).geometry, m, BLUMEN);
    this.blumennetz.count = 0;
    this.blumennetz.frustumCulled = false;
    this.gruppe.add(this.blumennetz, this.licht, this.kugel, ...this.wellen);
  }

  private baueInsel(x: number, y: number, z: number, g: number): void {
    const b = new Baukasten(Math.round(x + 500), 0.1);
    b.zylinder(0, -g * 1.1, 0, g * 0.08, g * 0.72, g * 0.9, FARBE.fels, 8);
    b.zylinder(0, -g * 0.2, 0, g * 0.72, g * 0.78, g * 0.2, FARBE.felsDunkel, 8);
    b.zylinder(0, 0, 0, g * 0.78, g * 0.7, g * 0.1, FARBE.gras, 8);
    b.zylinder(g * 0.2, 0, 0, g * 0.05, g * 0.03, g * 0.6, FARBE.treibholz, 5);
    b.kugel(g * 0.2, g * 0.75, 0, g * 0.32, 0x9a5fae, 0.8);
    b.zylinder(-g * 0.3, g * 0.05, g * 0.1, g * 0.12, 0, g * 0.55, KLANGLICHT[1], 5, { rz: 0.2 });
    b.zylinder(-g * 0.42, g * 0.05, -g * 0.1, g * 0.08, 0, g * 0.35, KLANGLICHT[2], 5, { rz: 0.5 });
    const netz = b.baue(MATERIAL.aussen, false, false);
    netz.matrixAutoUpdate = true;
    netz.position.set(x, y, z);
    this.inseln.push({ netz, y });
    this.gruppe.add(netz);
  }

  /** Glimmende Funken, die in einem Würfel um die Figur mitwandern. */
  private baueFunken(): THREE.Points {
    const z01 = zufallsquelle(33);
    const p = new Float32Array(FUNKEN * 3).map(() => z01() * 40);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uZeit: this.funkenzeit, uOrt: this.funkenort },
      vertexShader: `uniform float uZeit; uniform vec3 uOrt; varying float vA; varying vec3 vF;
        void main(){
          vec3 p = position;
          float s = p.x * 7.3 + p.z * 3.1;
          p += vec3(sin(uZeit * 0.4 + s), sin(uZeit * 0.6 + s * 1.7) * 0.5, cos(uZeit * 0.35 + s));
          p.xz = mod(p.xz - uOrt.xz, 40.0) - 20.0 + uOrt.xz;
          p.y = uOrt.y + 0.3 + mod(p.y, 40.0) / 40.0 * 6.0;
          vec4 v = viewMatrix * vec4(p, 1.0);
          vA = (0.35 + 0.65 * sin(uZeit * 1.6 + s)) * smoothstep(20.0, 12.0, distance(p.xz, uOrt.xz)) * smoothstep(0.8, 2.5, -v.z);
          vF = fract(s) < 0.5 ? vec3(1.0, 0.78, 0.4) : (fract(s) < 0.8 ? vec3(0.5, 0.95, 0.85) : vec3(0.8, 0.6, 1.0));
          gl_PointSize = clamp(projectionMatrix[1][1] * 42.0 / -v.z, 1.5, 16.0);
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `varying float vA; varying vec3 vF;
        void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vF, max(vA, 0.0) * pow(max(1.0 - d, 0.0), 1.8)); }`,
    });
    const punkte = new THREE.Points(g, m);
    punkte.frustumCulled = false;
    return punkte;
  }

  /** Lässt einen Ring leuchtender Blumen aus dem Boden wachsen. */
  lasseWachsen(ort: THREE.Vector3): void {
    for (let i = 0; i < 16; i++) {
      const w = i * 2.4;
      const r = 0.9 + (i % 4) * 0.45;
      this.blumen[this.blumenzeiger++ % BLUMEN] = { x: ort.x + Math.cos(w) * r, y: ort.y, z: ort.z + Math.sin(w) * r, ab: this.zeit + r * 0.3 };
    }
  }

  /** Schickt farbige Klangwellen los. */
  wirke(ort: THREE.Vector3, farbe: number): void {
    this.wellenzeit = 0;
    this.wellenort.copy(ort);
    this.wellen.forEach((w) => w.material.color.setHex(farbe));
  }

  schalteLicht(ort: THREE.Vector3): void {
    this.leuchtet = !this.leuchtet;
    if (this.leuchtet) this.kugel.position.copy(ort).y += 2;
  }

  aktualisiere(dt: number, figur: THREE.Vector3, insel: boolean): void {
    this.buchnetz.visible = insel;
    for (const n of this.inseln) n.netz.visible = insel;
    this.zeit += dt;
    const t = this.zeit;
    this.funkenzeit.value = t;
    this.funkenort.value.copy(figur);
    this.kristalle.forEach((k, i) => {
      const w = k.kreis * t * 0.5;
      const r = k.kreis ? Math.hypot(k.x - MITTE(k).x, k.z - MITTE(k).z) : 0;
      const a = k.kreis ? Math.atan2(k.z - MITTE(k).z, k.x - MITTE(k).x) + w : 0;
      const x = k.kreis ? MITTE(k).x + Math.cos(a) * r : k.x;
      const z = k.kreis ? MITTE(k).z + Math.sin(a) * r : k.z;
      V.set(x, k.y + Math.sin(t * 0.9 + i * 1.3) * Math.min(0.35, k.groesse), z);
      M.compose(V, Q.setFromEuler(E.set(0, t * 0.6 + i, 0)), S.setScalar(k.groesse));
      this.kristallnetz.setMatrixAt(i, M);
    });
    this.kristallnetz.instanceMatrix.needsUpdate = true;
    this.buecher.forEach((b, i) => {
      const w = b.phase + t * b.tempo;
      V.set(b.x + Math.cos(w) * b.r * 1.3, b.y + Math.sin(t * 1.1 + i) * 0.2, b.z + Math.sin(w) * b.r);
      M.compose(V, Q.setFromEuler(E.set(Math.sin(t * 2 + i) * 0.15, -w, Math.sin(t * 3 + i * 2) * 0.2)), S.setScalar(1.15));
      this.buchnetz.setMatrixAt(i, M);
    });
    this.buchnetz.instanceMatrix.needsUpdate = true;
    this.inseln.forEach((n, i) => {
      n.netz.position.y = n.y + Math.sin(t * 0.35 + i * 2) * 1.1;
      n.netz.rotation.y = t * 0.03 + i;
    });

    this.blumennetz.count = this.blumen.length;
    this.blumen.forEach((b, i) => {
      M.compose(V.set(b.x, b.y, b.z), Q.setFromEuler(E.set(0, i, 0)), S.setScalar(Math.max(0.001, Math.min(1, (t - b.ab) * 1.4)) * (0.8 + (i % 3) * 0.2)));
      this.blumennetz.setMatrixAt(i, M);
    });
    if (this.blumen.length) this.blumennetz.instanceMatrix.needsUpdate = true;

    this.licht.intensity = naehere(this.licht.intensity, this.leuchtet ? 13 : 0, 5, dt);
    this.kugel.visible = this.leuchtet;
    V.set(figur.x + Math.cos(t * 0.8) * 0.75, figur.y + 2 + Math.sin(t * 1.7) * 0.12, figur.z + Math.sin(t * 0.8) * 0.75);
    this.kugel.position.lerp(V, 1 - Math.exp(-5 * dt));
    this.licht.position.copy(this.kugel.position);

    this.wellenzeit += dt;
    this.wellen.forEach((w, i) => {
      const a = (this.wellenzeit - 0.25 - i * 0.16) / 0.95;
      w.visible = a > 0 && a < 1;
      if (!w.visible) return;
      w.position.copy(this.wellenort).y += 0.5 + i * 0.45;
      w.scale.setScalar(0.3 + a * 4.2);
      w.material.opacity = (1 - a) ** 1.5;
    });
  }
}

/** Kreisende Kristalle ziehen um den Brunnen oder um den Großen Turm. */
const MITTE = (k: Kristall) => (k.y > 30 ? TURMMITTE : HOFMITTE);
const HOFMITTE = { x: 0, z: 0 };
const TURMMITTE = { x: 0, z: -36 };
const V = new THREE.Vector3();
const S = new THREE.Vector3();
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
