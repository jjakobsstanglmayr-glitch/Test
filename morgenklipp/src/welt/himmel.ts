import * as THREE from 'three';
import { zufallsquelle } from '../kern/zufall';
import { Baukasten } from './baukasten';
import { MEERESHOEHE } from './gelaende';

// Three.js mischt den Dunst erst nach der Farbanpassung ein, dadurch passen Meer und
// Himmel am Horizont nicht zusammen. Hier kommt er davor.
if (THREE.ShaderChunk.fog_fragment) {
  THREE.ShaderChunk.tonemapping_fragment = `${THREE.ShaderChunk.fog_fragment}\n${THREE.ShaderChunk.tonemapping_fragment}`;
  THREE.ShaderChunk.fog_fragment = '';
}

interface Stimmung { ab: number; horizont: number; mitte: number; zenit: number; sonne: number; kraft: number; himmel: number; boden: number; hell: number; sterne: number }
/** Farben des Himmels im Tageslauf (Stunde). Dazwischen wird gemischt. */
const STIMMUNGEN: Stimmung[] = [
  { ab: 0, horizont: 0x4a4488, mitte: 0x29265f, zenit: 0x0d0e30, sonne: 0x9fb4ff, kraft: 1.3, himmel: 0x7d86e0, boden: 0x4a4668, hell: 1.35, sterne: 1 },
  { ab: 5, horizont: 0x5a4c92, mitte: 0x2f2b68, zenit: 0x10113a, sonne: 0x9fb4ff, kraft: 1.2, himmel: 0x7d86e0, boden: 0x4a4668, hell: 1.35, sterne: 1 },
  { ab: 6.6, horizont: 0xf0a08c, mitte: 0x9a72b4, zenit: 0x34387e, sonne: 0xffb890, kraft: 2, himmel: 0xb8a8ee, boden: 0x8a7590, hell: 1.7, sterne: 0.5 },
  { ab: 9, horizont: 0xf2d0c4, mitte: 0x94a0e0, zenit: 0x4058b0, sonne: 0xffe2bc, kraft: 3, himmel: 0xc8ccff, boden: 0x9a8c96, hell: 1.85, sterne: 0.12 },
  { ab: 15.5, horizont: 0xf4ccb4, mitte: 0x9a98dc, zenit: 0x4152a6, sonne: 0xffd8a4, kraft: 3.1, himmel: 0xc6c4fa, boden: 0x9a8a92, hell: 1.85, sterne: 0.15 },
  { ab: 18.5, horizont: 0xe39a94, mitte: 0x7c5fae, zenit: 0x1c1c52, sonne: 0xffb680, kraft: 3, himmel: 0xb3aaf5, boden: 0x8a7590, hell: 1.9, sterne: 0.8 },
  { ab: 20.5, horizont: 0x7a5a9e, mitte: 0x3a3078, zenit: 0x121240, sonne: 0xb0b0ff, kraft: 1.4, himmel: 0x8a88e0, boden: 0x5a5078, hell: 1.5, sterne: 1 },
  { ab: 24, horizont: 0x4a4488, mitte: 0x29265f, zenit: 0x0d0e30, sonne: 0x9fb4ff, kraft: 1.3, himmel: 0x7d86e0, boden: 0x4a4668, hell: 1.35, sterne: 1 },
];
const SCHATTENRADIUS = 42;

/** Himmel, Sonne, Dunst, Wolken und Meer im Lauf des Tages. */
export class Himmel {
  readonly gruppe = new THREE.Group();
  readonly sonne = new THREE.DirectionalLight(0xffb680, 3);
  private richtung = new THREE.Vector3(-0.72, 0.44, 0.54).normalize();
  private zeit = { value: 0 };
  private sterne = { value: 1 };
  private horizont = new THREE.Color();
  private mitte = new THREE.Color();
  private zenit = new THREE.Color();
  private dunst = new THREE.Fog(0xe39a94, 130, 1050);
  private himmelslicht = new THREE.HemisphereLight(0xb3aaf5, 0x8a7590, 1.9);
  private wolken: THREE.Mesh[] = [];
  private kuppel: THREE.Mesh;

  constructor(szene: THREE.Scene) {
    szene.fog = this.dunst;
    this.gruppe.add(this.himmelslicht);

    const s = this.sonne.shadow;
    this.sonne.castShadow = true;
    s.mapSize.set(2048, 2048);
    Object.assign(s.camera, { left: -SCHATTENRADIUS, right: SCHATTENRADIUS, top: SCHATTENRADIUS, bottom: -SCHATTENRADIUS, near: 1, far: 260 });
    s.normalBias = 0.05;
    s.bias = -0.0006;
    this.gruppe.add(this.sonne, this.sonne.target);

    this.kuppel = new THREE.Mesh(
      new THREE.SphereGeometry(1100, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: {
          uHorizont: { value: this.horizont }, uZenit: { value: this.zenit },
          uMitte: { value: this.mitte }, uZeit: this.zeit, uSterne: this.sterne,
          uSonne: { value: this.richtung },
        },
        vertexShader: 'varying vec3 vR; void main(){ vR = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `
          uniform vec3 uHorizont, uMitte, uZenit, uSonne; uniform float uZeit, uSterne; varying vec3 vR;
          float zufall(vec3 p){ p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
          vec3 mond(vec3 r, vec3 m, float g, vec3 farbe, vec3 c){
            float d = distance(r, m) / g;
            float schatten = smoothstep(0.75, 1.15, distance(r, m + vec3(0.35, 0.3, 0.0) * g) / g);
            c += farbe * exp(-d * 1.6) * 0.16;
            return mix(c, farbe * (0.35 + 0.65 * schatten), smoothstep(1.0, 0.97, d));
          }
          void main(){
            vec3 r = normalize(vR);
            float h = clamp(r.y, 0.0, 1.0);
            vec3 c = mix(uHorizont, uMitte, smoothstep(0.0, 0.3, h));
            c = mix(c, uZenit, smoothstep(0.18, 0.85, h));
            // Sterne
            vec3 g = r * 130.0; vec3 zelle = floor(g);
            float z = zufall(zelle);
            float punkt = smoothstep(0.32, 0.0, length(fract(g) - 0.5));
            c += step(0.972, z) * punkt * (0.7 + 0.3 * sin(uZeit * 2.0 + z * 900.0)) * smoothstep(0.12, 0.5, h) * 1.5 * uSterne;
            // Klangschleier: wandernde Lichtbänder im Norden
            float a = atan(r.x, -r.z);
            float welle = h - 0.42 - 0.09 * sin(a * 3.0 + uZeit * 0.08) - 0.04 * sin(a * 7.0 - uZeit * 0.13);
            float band = smoothstep(-0.015, 0.02, welle) * exp(-max(welle, 0.0) * 9.0);
            band *= (0.6 + 0.4 * sin(a * 42.0 + sin(a * 9.0) * 3.0)) * smoothstep(1.7, 0.6, abs(a));
            c += mix(vec3(0.15, 0.85, 0.62), vec3(0.62, 0.25, 0.95), clamp(welle * 5.0, 0.0, 1.0)) * band * 0.42 * uSterne;
            float s = max(dot(r, uSonne), 0.0);
            c += vec3(1.0, 0.6, 0.4) * pow(s, 7.0) * 0.4;
            c = mond(r, normalize(vec3(0.52, 0.42, -0.74)), 0.085, vec3(1.0, 0.93, 0.86), c);
            c = mond(r, normalize(vec3(0.72, 0.56, -0.5)), 0.034, vec3(0.62, 0.9, 1.0), c);
            gl_FragColor = vec4(c, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.kuppel.renderOrder = -1;
    this.gruppe.add(this.kuppel, this.baueMeer());
    this.baueWolken();
  }

  /** Stellt Farben und Sonnenstand auf eine Uhrzeit (Minuten seit Mitternacht). In Räumen gilt gleichbleibendes Licht. */
  setzeZeit(minute: number, imRaum: boolean): void {
    const h = minute / 60;
    let i = STIMMUNGEN.length - 2;
    while (i > 0 && STIMMUNGEN[i].ab > h) i--;
    const a = STIMMUNGEN[i];
    const b = STIMMUNGEN[i + 1];
    const t = (h - a.ab) / (b.ab - a.ab);
    const f = (ziel: THREE.Color, k: 'horizont' | 'mitte' | 'zenit' | 'sonne' | 'himmel' | 'boden') => ziel.set(a[k]).lerp(HILFE.set(b[k]), t);
    const z = (k: 'kraft' | 'hell' | 'sterne') => a[k] + (b[k] - a[k]) * t;
    f(this.horizont, 'horizont');
    f(this.mitte, 'mitte');
    f(this.zenit, 'zenit');
    this.dunst.color.copy(this.horizont);
    f(this.sonne.color, 'sonne');
    this.sterne.value = z('sterne');
    this.sonne.intensity = imRaum ? 0 : z('kraft');
    if (imRaum) {
      this.himmelslicht.color.set(0xcfc4ff);
      this.himmelslicht.groundColor.set(0x9a8478);
      this.himmelslicht.intensity = 2.5;
    } else {
      f(this.himmelslicht.color, 'himmel');
      f(this.himmelslicht.groundColor, 'boden');
      this.himmelslicht.intensity = z('hell');
    }
    // Tags zieht die Sonne von Ost nach West, nachts scheint der Mond von Süden.
    const tag = h > 5.8 && h < 20.2;
    const w = tag ? ((h - 5.8) / 14.4) * Math.PI : 1.9;
    this.richtung.set(Math.cos(w) * 0.85, 0.34 + Math.sin(w) * 0.42, 0.55).normalize();
  }

  setzeSchattenfeinheit(punkte: number): void {
    const s = this.sonne.shadow;
    if (s.mapSize.x === punkte) return;
    s.mapSize.set(punkte, punkte);
    s.map?.dispose();
    s.map = null;
  }

  private baueMeer(): THREE.Mesh {
    const g = new THREE.PlaneGeometry(2, 2, 110, 110).rotateX(-Math.PI / 2);
    const p = g.getAttribute('position');
    // Zur Insel hin feiner, zum Horizont hin gröber
    const dehne = (v: number) => Math.sign(v) * Math.abs(v) ** 1.7 * 1050;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, dehne(p.getX(i)), 0, dehne(p.getZ(i)) + 50);
    const m = new THREE.MeshLambertMaterial({ color: 0x2f4f8c, flatShading: true, transparent: true, opacity: 0.93 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uZeit = this.zeit;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uZeit;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed.y += sin(position.x*0.11 + uZeit*0.9)*0.32 + sin(position.z*0.17 - uZeit*1.1 + position.x*0.05)*0.28
            + sin((position.x+position.z)*0.31 + uZeit*1.7)*0.12;`);
    };
    const meer = new THREE.Mesh(g, m);
    meer.position.y = MEERESHOEHE;
    return meer;
  }

  private baueWolken(): void {
    const z = zufallsquelle(77);
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false, emissive: 0x6b4a78, transparent: true, opacity: 0.92 });
    for (let i = 0; i < 11; i++) {
      const b = new Baukasten(i + 300, 0.02);
      const ballen = 4 + Math.floor(z() * 4);
      for (let k = 0; k < ballen; k++) {
        b.kugel((k - ballen / 2) * 15 + z() * 6, z() * 5, z() * 16, 11 + z() * 9, 0xf2cfe0, 0.55);
      }
      const netz = b.baue(material, false, false);
      netz.matrixAutoUpdate = true;
      const w = (i / 11) * Math.PI * 2 + z() * 0.4;
      const r = 330 + z() * 380;
      netz.position.set(Math.cos(w) * r, 120 + z() * 90, Math.sin(w) * r);
      this.wolken.push(netz);
      this.gruppe.add(netz);
    }
  }

  aktualisiere(dt: number, zentrum: THREE.Vector3, kamera: THREE.Vector3): void {
    this.zeit.value += dt;
    this.kuppel.position.copy(kamera);
    for (const w of this.wolken) {
      w.position.x += dt * 1.6;
      if (w.position.x > 760) w.position.x = -760;
    }
    // Der Schatten folgt in ganzen Schritten, sonst flimmern die Kanten.
    const schritt = 3;
    const z = this.sonne.target.position;
    z.set(Math.round(zentrum.x / schritt) * schritt, Math.round(zentrum.y / schritt) * schritt, Math.round(zentrum.z / schritt) * schritt);
    this.sonne.position.copy(z).addScaledVector(this.richtung, 130);
    this.sonne.target.updateMatrixWorld();
  }
}

const HILFE = new THREE.Color();
