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

const HORIZONT = 0xd9e4e2;
const ZENIT = 0x4f93bd;
const SCHATTENRADIUS = 42;

/** Himmel, Sonne, Dunst, Wolken und Meer. Etappe 2 macht daraus den Tageslauf. */
export class Himmel {
  readonly gruppe = new THREE.Group();
  readonly sonne = new THREE.DirectionalLight(0xffe2b4, 3.1);
  private richtung = new THREE.Vector3(0.62, 0.62, 0.55).normalize();
  private zeit = { value: 0 };
  private wolken: THREE.Mesh[] = [];
  private kuppel: THREE.Mesh;

  constructor(szene: THREE.Scene) {
    szene.fog = new THREE.Fog(HORIZONT, 130, 900);
    this.gruppe.add(new THREE.HemisphereLight(0xcfe6f2, 0xa39a80, 1.85));

    const s = this.sonne.shadow;
    this.sonne.castShadow = true;
    s.mapSize.set(2048, 2048);
    Object.assign(s.camera, { left: -SCHATTENRADIUS, right: SCHATTENRADIUS, top: SCHATTENRADIUS, bottom: -SCHATTENRADIUS, near: 1, far: 260 });
    s.normalBias = 0.05;
    s.bias = -0.0006;
    this.gruppe.add(this.sonne, this.sonne.target);

    this.kuppel = new THREE.Mesh(
      new THREE.SphereGeometry(1100, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: {
          uHorizont: { value: new THREE.Color(HORIZONT) }, uZenit: { value: new THREE.Color(ZENIT) },
          uSonne: { value: this.richtung },
        },
        vertexShader: 'varying vec3 vR; void main(){ vR = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `
          uniform vec3 uHorizont, uZenit, uSonne; varying vec3 vR;
          void main(){
            vec3 r = normalize(vR);
            vec3 c = mix(uHorizont, uZenit, pow(clamp(r.y, 0.0, 1.0), 0.55));
            float s = max(dot(r, uSonne), 0.0);
            c += vec3(1.0, 0.72, 0.4) * (pow(s, 10.0) * 0.22 + smoothstep(0.9985, 0.9992, s) * 1.6);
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
    const m = new THREE.MeshLambertMaterial({ color: 0x2c7d8c, flatShading: true, transparent: true, opacity: 0.93 });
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
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false, emissive: 0x8fa3ab, transparent: true, opacity: 0.92 });
    for (let i = 0; i < 11; i++) {
      const b = new Baukasten(i + 300, 0.02);
      const ballen = 4 + Math.floor(z() * 4);
      for (let k = 0; k < ballen; k++) {
        b.kugel((k - ballen / 2) * 15 + z() * 6, z() * 5, z() * 16, 11 + z() * 9, 0xffffff, 0.55);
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
