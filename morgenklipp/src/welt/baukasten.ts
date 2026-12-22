import * as THREE from 'three';
import { zufallsquelle } from '../kern/zufall';
import { spitzbogen } from './bogen';

export interface Drehung { rx?: number; ry?: number; rz?: number }
export type Punkt = [number, number, number];

const EINHEITSWUERFEL = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();

/**
 * Sammelt viele kleine Formen in einem einzigen Netz. Jede Fläche bekommt eine
 * leicht andere Helligkeit, das gibt den großen Flächen Leben ohne Texturen.
 */
export class Baukasten {
  private pos: number[] = [];
  private farben: number[] = [];
  private zufall: () => number;
  private m = new THREE.Matrix4();
  private v = new THREE.Vector3();
  private f = new THREE.Color();

  constructor(saat = 1, private streuung = 0.05) {
    this.zufall = zufallsquelle(saat);
  }

  get dreiecke(): number {
    return this.pos.length / 9;
  }

  private ton(farbe: number): void {
    this.f.set(farbe).multiplyScalar(1 + (this.zufall() * 2 - 1) * this.streuung);
  }

  private punkt(x: number, y: number, z: number): void {
    this.pos.push(x, y, z);
    this.farben.push(this.f.r, this.f.g, this.f.b);
  }

  /** Viereck gegen den Uhrzeigersinn, von vorn gesehen. */
  viereck(a: Punkt, b: Punkt, c: Punkt, d: Punkt, farbe: number): void {
    this.ton(farbe);
    for (const p of [a, b, c, a, c, d]) this.punkt(p[0], p[1], p[2]);
  }

  dreieck(a: Punkt, b: Punkt, c: Punkt, farbe: number): void {
    this.ton(farbe);
    for (const p of [a, b, c]) this.punkt(p[0], p[1], p[2]);
  }

  geometrie(geo: THREE.BufferGeometry, matrix: THREE.Matrix4, farbe: number | ((mitte: THREE.Vector3) => number)): void {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.getAttribute('position');
    const mitte = new THREE.Vector3();
    const ecken = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < p.count; i += 3) {
      mitte.set(0, 0, 0);
      for (let k = 0; k < 3; k++) {
        ecken[k].fromBufferAttribute(p, i + k).applyMatrix4(matrix);
        mitte.addScaledVector(ecken[k], 1 / 3);
      }
      // Dreiecke einer Vierecksfläche teilen sich den Farbton.
      if (typeof farbe === 'function') this.ton(farbe(mitte));
      else if (i % 6 === 0) this.ton(farbe);
      for (const e of ecken) this.punkt(e.x, e.y, e.z);
    }
  }

  private lage(x: number, y: number, z: number, d?: Drehung, sx = 1, sy = 1, sz = 1): THREE.Matrix4 {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(d?.rx ?? 0, d?.ry ?? 0, d?.rz ?? 0, 'YXZ'));
    return this.m.compose(this.v.set(x, y, z), q, new THREE.Vector3(sx, sy, sz));
  }

  quader(x: number, y: number, z: number, sx: number, sy: number, sz: number, farbe: number, d?: Drehung): void {
    this.geometrie(EINHEITSWUERFEL, this.lage(x, y, z, d, sx, sy, sz), farbe);
  }

  /** Balken zwischen zwei Punkten. */
  balken(a: Punkt, b: Punkt, breite: number, hoehe: number, farbe: number): void {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const l = Math.hypot(dx, dy, dz);
    this.quader((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, breite, hoehe, l, farbe, {
      ry: Math.atan2(dx, dz), rx: -Math.asin(dy / l),
    });
  }

  /** Zylinder, Kegel oder Kegelstumpf, y ist die Unterkante. */
  zylinder(x: number, y: number, z: number, rUnten: number, rOben: number, hoehe: number, farbe: number, ecken = 10, d?: Drehung): void {
    const g = new THREE.CylinderGeometry(rOben, rUnten, hoehe, ecken).translate(0, hoehe / 2, 0);
    this.geometrie(g, this.lage(x, y, z, d), farbe);
  }

  kugel(x: number, y: number, z: number, r: number, farbe: number, sy = 1, stufe = 1): void {
    this.geometrie(new THREE.IcosahedronGeometry(r, stufe), this.lage(x, y, z, undefined, 1, sy, 1), farbe);
  }

  ring(x: number, y: number, z: number, r: number, dicke: number, farbe: number, d?: Drehung, ecken = 20, bogen = Math.PI * 2): void {
    this.geometrie(new THREE.TorusGeometry(r, dicke, 5, ecken, bogen), this.lage(x, y, z, d), farbe);
  }

  /** Drehkörper aus [Radius, Höhe]-Punkten von unten nach oben. */
  drehkoerper(x: number, y: number, z: number, profil: [number, number][], ecken: number, farbe: number | ((m: THREE.Vector3) => number)): void {
    const g = new THREE.LatheGeometry(profil.map(([r, h]) => new THREE.Vector2(r, h)), ecken);
    this.geometrie(g, this.lage(x, y, z), farbe);
  }

  /** Ausgestanzte Form, in der xy-Ebene gezeichnet und um `tiefe` verlängert. */
  form(shape: THREE.Shape, tiefe: number, x: number, y: number, z: number, farbe: number, d?: Drehung, rundung = 8): void {
    const g = new THREE.ExtrudeGeometry(shape, { depth: tiefe, bevelEnabled: false, curveSegments: rundung });
    this.geometrie(g, this.lage(x, y, z, d), farbe);
  }

  /** Boden aus einzelnen Platten. */
  platten(x0: number, z0: number, x1: number, z1: number, y: number, groesse: number, farbe: (i: number, k: number) => number): void {
    const nx = Math.max(1, Math.round((x1 - x0) / groesse));
    const nz = Math.max(1, Math.round((z1 - z0) / groesse));
    const sx = (x1 - x0) / nx;
    const sz = (z1 - z0) / nz;
    for (let i = 0; i < nx; i++) {
      for (let k = 0; k < nz; k++) {
        const a = x0 + i * sx;
        const b = z0 + k * sz;
        this.viereck([a, y, b], [a, y, b + sz], [a + sx, y, b + sz], [a + sx, y, b], farbe(i, k));
      }
    }
  }

  /** Spitztonne: Gewölbe oder steiles Dach. `innen` dreht die Sichtseite nach unten. */
  tonne(o: {
    achse: 'x' | 'z'; von: number; bis: number; quer: number; halb: number; y: number; hoehe: number;
    bahnen: number; laenge: number; innen: boolean; farbe: (bahn: number, teil: number) => number;
  }): void {
    const teile = Math.max(1, Math.round((o.bis - o.von) / o.laenge));
    const bogen = spitzbogen(o.halb, o.hoehe);
    const p = (bahn: number, s: number): Punkt => {
      const [x, h] = bogen.punkt(bahn / o.bahnen);
      const q = o.quer + x;
      const y = o.y + h;
      return o.achse === 'z' ? [q, y, s] : [s, y, q];
    };
    for (let t = 0; t < teile; t++) {
      const s0 = o.von + ((o.bis - o.von) * t) / teile;
      const s1 = o.von + ((o.bis - o.von) * (t + 1)) / teile;
      for (let b = 0; b < o.bahnen; b++) {
        const ecken: [Punkt, Punkt, Punkt, Punkt] = [p(b, s0), p(b + 1, s0), p(b + 1, s1), p(b, s1)];
        const vorwaerts = o.innen === (o.achse === 'x');
        if (vorwaerts) this.viereck(ecken[0], ecken[1], ecken[2], ecken[3], o.farbe(b, t));
        else this.viereck(ecken[3], ecken[2], ecken[1], ecken[0], o.farbe(b, t));
      }
    }
  }

  baue(material: THREE.Material, schattenWerfen = true, schattenZeigen = true): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.farben, 3));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const netz = new THREE.Mesh(g, material);
    netz.castShadow = schattenWerfen;
    netz.receiveShadow = schattenZeigen;
    netz.matrixAutoUpdate = false;
    return netz;
  }
}
