import * as THREE from 'three';
import { clamp01, fbm, lerp, ringDelta, type Rng } from '../core/math';
import { SEA_LEVEL, type Track } from '../track/track';
import type { Theme } from './themes';
import * as T from './textures';
import { Geo, REFLECT_LAYER, type Adder, type Quality, type Updater } from './world';

export interface Ctx { track: Track; theme: Theme; q: Quality; scene: THREE.Scene; updaters: Updater[]; add: Adder; rng: Rng }
const PI = Math.PI, C = (h: number) => new THREE.Color(h);
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (a: number, b: number, h: number, s = 10) => new THREE.CylinderGeometry(a, b, h, s);
const hdr = (h: number, k: number) => C(h).multiplyScalar(k);

/** Verteilt Instanzen in Raumzellen, damit das Frustum-Culling greift. */
class Scatter {
  private cells = new Map<string, { m: THREE.Matrix4; c?: THREE.Color }[]>();
  constructor(private x: Ctx, private geo: THREE.BufferGeometry, private mat: THREE.Material, private o: { cast?: boolean; refl?: boolean; solid?: number; top?: number } = {}) {}
  put(m: THREE.Matrix4, c?: THREE.Color) {
    if (this.o.solid && !this.o.refl && inCut(this.x, m.elements[12], m.elements[14])) return;
    if (this.o.solid && this.o.solid * Math.hypot(m.elements[0], m.elements[2]) > 0.16) solid(this.x, m, this.o.solid, this.o.top);
    const k = `${Math.floor(m.elements[12] / 210)},${Math.floor(m.elements[14] / 210)}`;
    let l = this.cells.get(k); if (!l) this.cells.set(k, (l = [])); l.push({ m, c });
  }
  done() {
    const sh = this.x.q.shadows > 0;
    this.cells.forEach((l) => {
      const im = new THREE.InstancedMesh(this.geo, this.mat, l.length);
      l.forEach((e, i) => { im.setMatrixAt(i, e.m); if (e.c) im.setColorAt(i, e.c); });
      im.castShadow = !!this.o.cast && sh; im.receiveShadow = sh; im.computeBoundingSphere(); if (this.o.refl) im.layers.enable(REFLECT_LAYER);
      this.x.scene.add(im);
    });
  }
}

/** Stein mit glaubhafter, verrauschter Form. */
function rock(seed: number, flat = 0.75, detail = 2) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = fbm(v.x * 1.4 + seed, v.y * 1.4 + v.z * 1.1 + seed * 2, 3), k = 0.68 + n * 0.62;
    v.multiplyScalar(k); v.x = Math.round(v.x * 5) / 5 * 0.35 + v.x * 0.65; v.y = Math.max(-0.35, v.y * flat); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const s = 0.72 + 0.4 * fbm(p.getX(i) * 0.6 + seed, p.getY(i) * 5, 2) + p.getY(i) * 0.14; c.set([s, s, s], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** Kurveninnenseiten bleiben weitgehend frei: dort darf man abkürzen. */
const near = { i: 0, s: 0, d: 0 };
function inCut(x: Ctx, px: number, pz: number) {
  const p = x.track.main; p.project(px, pz, -1, 0, near);
  const real = Math.hypot(px - p.px[near.i], pz - p.pz[near.i]);
  return real < p.wall + 46 && [-60, -35, -12, 12, 35, 60].some((o) => p.at(p.curv, near.s + o) * near.d > 0 && Math.abs(p.at(p.curv, near.s + o)) > 0.006);
}

/** Kollision eintragen: Radius r (vor Skalierung) oder Rechteck w×d. */
function solid(x: Ctx, m: THREE.Matrix4, r: number, h = 4, d = 0) {
  const e = m.elements, s = Math.hypot(e[0], e[2]) || 1;
  x.track.addSolid({ x: e[12], z: e[14], hx: d ? (r / 2) * s : r * s, hz: d ? (d / 2) * s : 0, box: !!d, sin: e[8] / (Math.hypot(e[8], e[10]) || 1), cos: e[10] / (Math.hypot(e[8], e[10]) || 1), top: e[13] + h * s });
}

export function buildScenery(x: Ctx) {
  gantry(x); stands(x); billboards(x);
  ({ canyon, coast, snow, neon })[x.track.def.id](x);
}

// ---------- Platzierungshelfer ----------
/** Entlang der Strecke auf beiden Seiten; off = Abstand hinter der Begrenzung. */
function along(x: Ctx, step: number, off: number, cb: (px: number, py: number, pz: number, yaw: number, side: number, s: number) => void, sides = [-1, 1], phase = 0) {
  const p = x.track.main;
  for (let s = phase; s < p.length; s += step) for (const g of sides) {
    const d = (p.wall + off) * g, q = p.point(s, d), t = p.tangent(s);
    if (x.track.terrain.distance(q.x, q.z) < off - 1.6) continue;
    cb(q.x, x.track.terrain.height(q.x, q.z), q.z, Math.atan2(t.z * g, -t.x * g), g, s); // yaw: +z zeigt zur Strecke
  }
}
function field(x: Ctx, n: number, d0: number, d1: number, cb: (px: number, py: number, pz: number, dist: number) => void) {
  const t = x.track.terrain, W = (t.nx - 1) * 7, D = (t.nz - 1) * 7;
  let left = Math.round(n * x.q.density);
  for (let i = 0; i < left * 14 && left > 0; i++) {
    const px = t.x0 + x.rng() * W, pz = t.z0 + x.rng() * D, d = t.distance(px, pz);
    if (d < d0 || d > d1) continue;
    left--; cb(px, t.height(px, pz), pz, d);
  }
}
const slope = (x: Ctx, px: number, pz: number) => { const t = x.track.terrain; return Math.hypot(t.height(px + 4, pz) - t.height(px - 4, pz), t.height(px, pz + 4) - t.height(px, pz - 4)) / 8; };

// ---------- Überall ----------
function gantry(x: Ctx) {
  const p = x.track.main, q = p.point(0, 0), t = p.tangent(0), yaw = Math.atan2(t.x, t.z), W = p.wall + 0.9, g = new Geo(), steel = C(x.theme.night ? 0x2a2f40 : 0xd4d8de);
  for (const s of [-1, 1]) {
    { const b = p.point(0, s * W); solid(x, M(b.x, b.y, b.z), 0.6, 9); }
    for (const [dx, dz] of [[0, 0.5], [0, -0.5], [s * 0.9, 0]]) g.add(cyl(0.12, 0.14, 8.4, 8), M(s * W + dx, 3.6, dz), steel);
    for (let i = 0; i < 6; i++) g.add(box(0.07, 0.07, 1.5), M(s * W, 0.8 + i * 1.3, 0, i % 2 ? 0.8 : -0.8), steel);
  }
  for (const [y, z] of [[6.2, 0.5], [6.2, -0.5], [7.7, 0.5], [7.7, -0.5]]) g.add(box(W * 2, 0.13, 0.13), M(0, y, z), steel);
  const m = x.add(g.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.7 }), { cast: true, refl: true });
  const [c, k] = T.canvas(1024, 128); k.fillStyle = '#0d1018'; k.fillRect(0, 0, 1024, 128); for (let i = 0; i < 128; i++) { k.fillStyle = (i % 2 + Math.floor(i / 64)) % 2 ? '#fff' : '#111'; k.fillRect((i % 64) * 16 < 160 || (i % 64) * 16 >= 864 ? (i % 64) * 16 : -20, Math.floor(i / 64) * 16, 16, 16); }
  k.font = 'italic 800 104px "Barlow Condensed", Impact, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = '#ffd21c'; k.fillText('START  ·  ZIEL', 512, 72);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.9, 1.7), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: x.theme.night ? 1.4 : 0.35 }));
  const back = ban.clone(); ban.position.set(0, 6.95, -0.62); ban.rotation.y = PI; back.position.set(0, 6.95, 0.62);
  const root = new THREE.Group(); root.add(m, ban, back); root.position.set(q.x, q.y, q.z); root.rotation.y = yaw; root.traverse((o) => o.layers.enable(REFLECT_LAYER));
  m.matrixAutoUpdate = true; x.scene.add(root);
}

function stands(x: Ctx) {
  const p = x.track.main, n = x.track.terrain, g = new Geo(), crowd = new Scatter(x, (() => { const q = new Geo(); q.add(new THREE.CapsuleGeometry(0.2, 0.42, 3, 6), M(0, 0.42, 0)); q.add(new THREE.SphereGeometry(0.14, 7, 5), M(0, 0.98, 0), C(0xe0a888)); return q.build(); })(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
  const cols = [0xd8342c, 0x2c62c8, 0xf0b62a, 0xf2f2f0, 0x2f9a54, 0x7a3aa8, 0xe8762c, 0x26304a].map(C);
  for (const s0 of [-46, -18, 24, 52]) for (const sd of [-1, 1]) {
    if (sd > 0 && (s0 === 24 || s0 === 52)) continue;
    const s = p.wrapS(s0), off = p.wall + 8.5, a = p.point(s, off * sd), t = p.tangent(s);
    if (n.distance(a.x, a.z) < 6) continue;
    const yaw = Math.atan2(t.z * sd, -t.x * sd), base = M(a.x, p.at(p.py, s) - 0.4, a.z, 0, yaw), W = 24, steel = C(0x9aa2ad); solid(x, base, W, 6, 7.5);
    for (let r = 0; r < 6; r++) g.add(box(W, 0.45, 1.05), base.clone().multiply(M(0, 0.5 + r * 0.62, 3.2 - r)), C(r % 2 ? 0xbfc6cf : 0xaab2bc));
    g.add(box(W, 4.2, 0.2), base.clone().multiply(M(0, 1.9, -2.6)), C(0x4a5566)); g.add(box(W + 1.5, 0.16, 7.4), base.clone().multiply(M(0, 6.9, 0.2, -0.1)), sd > 0 ? C(0xd8402c) : C(0x2458b8));
    for (const k of [-1, 0, 1]) g.add(cyl(0.1, 0.1, 7.2, 7), base.clone().multiply(M(k * (W / 2 - 0.6), 3.4, -2.4)), steel);
    for (let r = 0; r < 6; r++) for (let k = 0; k < 30; k++) { if (x.rng() > 0.74 * (0.5 + x.q.density / 2)) continue; crowd.put(base.clone().multiply(M(-W / 2 + 0.6 + k * 0.79 + x.rng() * 0.2, 0.7 + r * 0.62, 3.2 - r + x.rng() * 0.2, 0, 0, 0, 0.92 + x.rng() * 0.2)), cols[Math.floor(x.rng() * 8)]); }
  }
  x.add(g.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.15 }), { cast: true }); crowd.done();
}

function billboards(x: Ctx) {
  const p = x.track.main, pan = new Geo(), fr = new Geo(); let k = 0;
  // An Kurveneingängen auf der Außenseite
  for (let s = 60; s < p.length - 70; s += 12) {
    const c = p.at(p.curv, s + 26); if (Math.abs(c) < 0.016 || Math.abs(p.at(p.curv, s)) > 0.006) continue;
    const sd = -Math.sign(c), d = (p.wall + (x.track.def.id === 'coast' ? 2.6 : 4.5)) * sd, q = p.point(s + 30, d), t = p.tangent(s + 6);
    if (x.track.terrain.distance(q.x, q.z) < 1.9) { s += 30; continue; }
    const yaw = Math.atan2(-t.x, -t.z), y = p.at(p.py, s + 30), i = k++ % 16, u0 = (i % 2) * 0.5, v1 = 1 - Math.floor(i / 2) / 8, b = M(q.x, y, q.z, 0, yaw);
    const g = new THREE.PlaneGeometry(9, 2.25), uv = g.attributes.uv; for (let j = 0; j < 4; j++) uv.setXY(j, u0 + uv.getX(j) * 0.5, v1 - 0.125 + uv.getY(j) * 0.125);
    pan.add(g, b.clone().multiply(M(0, 4.2, 0.16))); fr.add(box(9.4, 2.6, 0.25), b.clone().multiply(M(0, 4.2, 0)), C(0x2a2e36)); for (const e of [-3.4, 3.4]) solid(x, b.clone().multiply(M(e, 0, 0)), 0.2, 5);
    for (const e of [-3.4, 3.4]) fr.add(cyl(0.13, 0.16, 5, 8), b.clone().multiply(M(e, 1.2, -0.1)), C(0x555c66));
    s += 60;
  }
  if (!pan.count) return;
  const m = new THREE.MeshStandardMaterial({ map: T.signAtlas(), roughness: 0.4 }); if (x.theme.night) { m.emissiveMap = m.map; m.emissive.set(0xffffff); m.emissiveIntensity = 1.1; }
  x.add(pan.build(), m, { refl: true }); x.add(fr.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), { cast: true, refl: true });
}

function obstacles(x: Ctx, geo: THREE.BufferGeometry, mat: THREE.Material, scale = 1) {
  const s = new Scatter(x, geo, mat, { cast: true, refl: true });
  for (const o of x.track.obstacles) s.put(M(o.x, o.y, o.z, 0, x.rng() * 6, 0, o.r * scale));
  s.done();
}

// ---------- Rotfels-Canyon ----------
function canyon(x: Ctx) {
  const { track, rng } = x, rm = new THREE.MeshStandardMaterial({ color: 0xc07648, vertexColors: true, roughness: 0.95 });
  const rocks = [1, 5, 9].map((s) => new Scatter(x, rock(s, 0.6 + s * 0.05), rm, { cast: true, solid: 0.8, top: 0.45 }));
  along(x, 13, 5, (a, y, b) => { if (rng() < 0.65) rocks[Math.floor(rng() * 3)].put(M(a + rng() * 5, y - 0.2, b + rng() * 5, 0, rng() * 6, 0, 0.6 + rng() * rng() * 3.2)); }, [-1, 1], 5);
  field(x, 260, 9, 150, (a, y, b) => { if (slope(x, a, b) < 0.8) rocks[Math.floor(rng() * 3)].put(M(a, y - 0.3, b, 0, rng() * 6, 0, 0.8 + rng() * rng() * 6)); });
  rocks.forEach((r) => r.done());
  // Felsnadeln
  const hoodoo = new Geo(); { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 16; i++) { const h = i / 16; pts.push(new THREE.Vector2((0.62 + 0.3 * Math.sin(i * 2.1) * (0.4 + h * 0.6) + (h > 0.8 ? 0.28 : 0)) * (i === 16 ? 0.02 : 1) * (1.25 - h * 0.4), h * 7)); } const g = new THREE.LatheGeometry(pts, 11); g.computeVertexNormals(); hoodoo.add(g, M()); }
  const hs = new Scatter(x, hoodoo.build(), new THREE.MeshStandardMaterial({ map: T.cliffTexture('canyon'), roughness: 0.95, color: 0xffe2cc }), { cast: true, solid: 1, top: 5 });
  field(x, 46, 10, 80, (a, y, b) => { if (slope(x, a, b) < 0.6) hs.put(M(a, y - 0.6, b, 0, rng() * 6, 0, 1.2 + rng() * 1.6, 0.7 + rng() * 1.8, 1.2 + rng() * 1.6)); }); hs.done();
  // Kakteen
  const cg = new Geo(), green = C(0x5f8a45), cap = (r: number, h: number, m: THREE.Matrix4) => { const g = new THREE.CapsuleGeometry(r, h, 5, 10); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.09 * Math.cos(a * 5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } void n; cg.add(g, m, green); };
  cap(0.32, 3.4, M(0, 1.9, 0)); cap(0.2, 0.7, M(0.66, 1.9, 0, 0, 0, PI / 2)); cap(0.2, 1.1, M(1.0, 2.5, 0)); cap(0.19, 0.5, M(-0.6, 2.4, 0, 0, 0, PI / 2)); cap(0.19, 0.8, M(-0.86, 2.85, 0));
  const cs = new Scatter(x, cg.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), { cast: true, solid: 0.35, top: 3 });
  along(x, 31, 4, (a, y, b) => { if (rng() < 0.7) cs.put(M(a, y, b, 0, rng() * 6, 0, 0.8 + rng() * 0.6)); }, [-1, 1], 9);
  field(x, 110, 8, 110, (a, y, b) => { if (slope(x, a, b) < 0.4) cs.put(M(a, y - 0.1, b, 0, rng() * 6, 0, 0.7 + rng() * 0.8)); }); cs.done();
  // Trockene Büsche
  const bg = new Geo(); for (let i = 0; i < 16; i++) { const a = i * 2.4, l = 0.7 + (i % 3) * 0.2; bg.add(new THREE.ConeGeometry(0.035, l, 3), M(Math.cos(a) * 0.32, 0.3, Math.sin(a) * 0.32, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9), C(i % 2 ? 0xa88a4c : 0x7f7a3e)); }
  const bs = new Scatter(x, bg.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); field(x, 420, 2, 70, (a, y, b) => { if (slope(x, a, b) < 0.5) bs.put(M(a, y, b, 0, rng() * 6, 0, 0.8 + rng() * 1.3)); }); bs.done();
  // Felsbögen über der Strecke
  const p = track.main;
  for (const s of [p.length * 0.205, p.length * 0.655]) {
    const t = p.tangent(s), R = p.wall + 5.5, g = new THREE.TorusGeometry(R, 3.6, 12, 34, PI), P = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = fbm(v.x * 0.22 + s, v.y * 0.22 + v.z * 0.3, 4) - 0.45, c = v.clone().setZ(0).normalize().multiplyScalar(R), d = v.clone().sub(c); v.copy(c).add(d.multiplyScalar(1 + n * 1.5 + 0.25 * Math.sin(v.y * 1.3))); v.y = v.y * 0.92 - 2; P.setXYZ(i, v.x, v.y, v.z); const u = g.attributes.uv; u.setXY(i, v.x / 14, v.y / 16 + v.z / 20); }
    g.computeVertexNormals(); for (const e of [-1, 1]) { const f = p.point(s, e * R); solid(x, M(f.x, f.y, f.z), 3.4, 12); }
    const q = p.point(s, 0), m = x.add(g, new THREE.MeshStandardMaterial({ map: T.cliffTexture('canyon'), roughness: 0.95 }), { cast: true }); m.matrix.copy(M(q.x, q.y, q.z, 0, Math.atan2(t.x, t.z))); m.matrixWorldNeedsUpdate = true;
  }
  // Pfosten der Leitplanke
  const ps = new Scatter(x, box(0.12, 1, 0.16), new THREE.MeshStandardMaterial({ color: 0x7c6f66, roughness: 0.6, metalness: 0.5 })), F = [track.wallL[0], track.wallR[0]];
  for (let s = 0; s < p.length; s += 4) [-1, 1].forEach((g, k) => { if (F[k][p.idx(Math.round(s / p.ds))]) { const q = p.point(s, (p.wall + 0.16) * g), t = p.tangent(s); ps.put(M(q.x, q.y + 0.38, q.z, 0, Math.atan2(t.x, t.z))); } }); ps.done();
  // Strommasten mit Leitungen
  const pole = new Geo(), wood = C(0x5a3d2a); pole.add(cyl(0.13, 0.18, 9, 7), M(0, 4.3, 0), wood); for (const y of [7.6, 8.3]) pole.add(box(2.4, 0.14, 0.14), M(0, y, 0), wood);
  const pg = new Geo(), wire: number[] = []; let last: THREE.Vector3 | null = null; const one = pole.build();
  along(x, 38, 9, (a, y, b, yaw) => { if (inCut(x, a, b)) { last = null; return; } pg.add(one, M(a, y, b, 0, yaw + PI / 2)); solid(x, M(a, y, b), 0.2, 8); const v = new THREE.Vector3(a, y + 8.35, b); if (last && last.distanceTo(v) < 60) for (let i = 0; i < 8; i++) for (const k of [i, i + 1]) { const u = k / 8, w = last.clone().lerp(v, u); wire.push(w.x, w.y - Math.sin(u * PI) * 1.5, w.z); } last = v; }, [1]);
  x.add(pg.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), { cast: true });
  const wl = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)), new THREE.LineBasicMaterial({ color: 0x2a1c18 })); x.scene.add(wl);
  // Heißluftballons
  const bal = new Geo(), stripe = [0xd8402c, 0xf6e7c8, 0xf0a020]; { const pts = [[0.02, 7.6], [2.2, 7.1], [3.6, 5.6], [3.9, 4.2], [3.3, 2.4], [1.9, 0.6], [0.9, -0.3]].map(([r, h]) => new THREE.Vector2(r, h)); for (let i = 0; i < 12; i++) bal.add(new THREE.LatheGeometry(pts.slice().reverse(), 3, (i / 12) * 2 * PI, (2 * PI) / 12), M(), C(stripe[i % 3])); bal.add(box(1.1, 0.8, 1.1), M(0, -2.2, 0), C(0x6b4426)); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bal.add(cyl(0.02, 0.02, 1.7, 4), M(a * 0.55, -1, b * 0.55), C(0x3a2a20)); }
  const bgBuilt = bal.build(), bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  [[60, 85, 260, 2.6], [-190, 110, -330, 3], [330, 95, -260, 2.2], [-400, 70, 120, 2]].forEach(([a, h, b, k], i) => { const m = new THREE.Mesh(bgBuilt, bm); m.scale.setScalar(k); m.position.set(a, h, b); x.scene.add(m); x.updaters.push((_, t) => { m.position.y = h + Math.sin(t * 0.25 + i * 2) * 4; m.rotation.y = t * 0.03 + i; }); });
  // Wasserturm
  const wt = new Geo(); wt.add(cyl(2.4, 2.4, 3.6, 18), M(0, 9.8, 0), C(0x8a4a34)); wt.add(new THREE.ConeGeometry(2.7, 1.5, 18), M(0, 12.3, 0), C(0x5c3a2c)); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.78; wt.add(cyl(0.14, 0.18, 8.4, 6), M(Math.cos(a) * 1.9, 4, Math.sin(a) * 1.9), wood); }
  const wq = p.point(p.length * 0.48, -(p.wall + 13)); if (track.terrain.distance(wq.x, wq.z) > 6) { const m = x.add(wt.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), { cast: true }); m.matrix.copy(M(wq.x, track.terrain.height(wq.x, wq.z), wq.z)); }
  obstacles(x, rock(3, 0.85), rm, 1.25);
}

// ---------- Gebäude ----------
interface Lot { x: number; z: number; r: number }
function lots(x: Ctx, step: number, w: [number, number], d: [number, number], gap: number, rows: number, ok: (x: number, z: number) => boolean, cb: (m: THREE.Matrix4, w: number, d: number, i: number, row: number) => void) {
  const { track, rng } = x, taken: Lot[] = []; let n = 0;
  for (let row = 0; row < rows; row++) for (const sd of [-1, 1]) for (let s = rng() * 5; s < track.length; s += step * (0.95 + rng() * 0.12)) {
    const p = track.main, ww = lerp(w[0], w[1], rng()), dd = lerp(d[0], d[1], rng()), o = p.wall + gap + dd / 2 + row * (d[1] + 7), q = p.point(s, o * sd), t = p.tangent(s), fx = t.z * sd, fz = -t.x * sd;
    if (!ok(q.x, q.z)) continue;
    if (row < 2 && inCut(x, q.x, q.z)) continue;
    let free = true;
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (track.terrain.distance(q.x + t.x * a * ww / 2 + fx * b * dd / 2, q.z + t.z * a * ww / 2 + fz * b * dd / 2) < gap * 0.62) free = false;
    if (ringDelta(0, s, track.length) > -64 && ringDelta(0, s, track.length) < 70 && row === 0) free = false; // Platz für Tribünen
    const r = Math.hypot(ww, dd) * 0.42; if (!free || taken.some((l) => Math.hypot(l.x - q.x, l.z - q.z) < l.r + r)) continue;
    taken.push({ x: q.x, z: q.z, r });
    const place = M(q.x, Math.min(track.terrain.height(q.x, q.z), p.at(p.py, s) + 2) - 0.6, q.z, 0, Math.atan2(fx, fz)); solid(x, place, ww + 0.8, 30, dd + 0.8); cb(place, ww, dd, n++, row);
  }
}
/** Wände mit metrischer UV-Kachelung. */
function walls(g: Geo, m: THREE.Matrix4, w: number, h: number, d: number, tu: number, tv: number, col: THREE.Color, y0 = 0) {
  const f = (sx: number, sz: number, len: number, nx: number, nz: number) => {
    const q = new THREE.BufferGeometry(), cx = nx * (w / 2), cz = nz * (d / 2), ux = nz, uz = -nx, cells = Math.max(1, Math.round((len / tu) * 4)) / 4, vh = Math.max(1, Math.round((h / tv) * 4)) / 4; void sx; void sz;
    const P = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([a, b]) => [cx + ux * a * len / 2, y0 + b * h, cz + uz * a * len / 2]).flat();
    q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [nx, 0, nz]), 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, cells, 0, cells, vh, 0, vh], 2)); q.setIndex([0, 1, 2, 0, 2, 3]); g.add(q, m, col);
  };
  f(0, 0, w, 0, 1); f(0, 0, w, 0, -1); f(0, 0, d, 1, 0); f(0, 0, d, -1, 0);
}
/** Gebäude je Raumzelle zusammenfassen. */
class Cells { map = new Map<string, Geo>(); get(m: THREE.Matrix4) { const k = `${Math.floor(m.elements[12] / 190)},${Math.floor(m.elements[14] / 190)}`; let g = this.map.get(k); if (!g) this.map.set(k, (g = new Geo())); return g; } done(f: (g: THREE.BufferGeometry) => void) { this.map.forEach((g) => f(g.build())); } }

// ---------- Porto Azzuro ----------
function coast(x: Ctx) {
  const { track, rng, q } = x, wallsG = new Cells(), trim = new Cells();
  const pastel = [0xf3c9a0, 0xf6e3b4, 0xe9a08a, 0xf7efe0, 0xf0b7a4, 0xd9e4d6, 0xf4d58c, 0xcfe0ea].map(C), awn = [0xc8372d, 0x2c7a86, 0x2f5fa8, 0xd98a1e].map(C), roofs = [0xb5532f, 0xc4633a, 0xa84a2c].map(C), white = C(0xf4efe4), iron = C(0x2c3036);
  lots(x, 15.5, [12, 15], [10, 13], 2.4, q.level ? 3 : 2, (_, z) => z > -168, (m, w, d, i, row) => {
    const fl = 3 + Math.floor(rng() * 3) + (row ? 1 : 0), h = fl * 3.4 + 0.4, col = pastel[i % 8].clone().multiplyScalar(0.92 + rng() * 0.12), g = trim.get(m), L = (n: THREE.Matrix4) => m.clone().multiply(n);
    walls(wallsG.get(m), m, w, h, d, 13.6, 13.6, col, 0.6); g.add(box(w + 0.1, 0.9, d + 0.1), L(M(0, 0.4, 0)), C(0x9c9284)); g.add(box(w + 0.7, 0.32, d + 0.7), L(M(0, h + 0.6, 0)), white);
    if (rng() < 0.72) { const r = new THREE.ConeGeometry(1, 1, 4, 1); r.rotateY(PI / 4); r.computeVertexNormals(); const flat = r.toNonIndexed(); flat.computeVertexNormals(); g.add(flat, L(M(0, h + 1.9, 0, 0, 0, 0, (w + 0.9) * 0.707, 2.4, (d + 0.9) * 0.707)), roofs[i % 3]); g.add(box(0.7, 1.7, 0.7), L(M(w * 0.26, h + 2, -d * 0.15)), white); }
    else { g.add(box(w, 0.9, 0.25), L(M(0, h + 1.1, d / 2 - 0.1)), col); g.add(box(0.25, 0.9, d), L(M(w / 2 - 0.1, h + 1.1, 0)), col); g.add(box(0.25, 0.9, d), L(M(-w / 2 + 0.1, h + 1.1, 0)), col); g.add(cyl(0.9, 0.9, 1.5, 12), L(M(-w * 0.2, h + 1.6, 0)), C(0xb8bec4)); }
    if (row) return;
    // Markisen, Türen, Balkone
    const a = awn[i % 4], nA = Math.floor(w / 4.2);
    for (let k = 0; k < nA; k++) { const u = (k - (nA - 1) / 2) * 4.1; g.add(box(3.1, 2.6, 0.12), L(M(u, 1.9, d / 2 + 0.06)), C(k === 1 ? 0x5b3a26 : 0x22333f)); for (let s = 0; s < 6; s++) g.add(box(0.56, 0.06, 1.5), L(M(u - 1.4 + s * 0.56, 3.35, d / 2 + 0.75, 0.42)), s % 2 ? white : a); }
    if (q.level) for (let f = 1; f < fl; f++) if (rng() < 0.6) { const u = (rng() - 0.5) * (w - 5), y = f * 3.4 + 0.75; g.add(box(3.4, 0.16, 1.15), L(M(u, y, d / 2 + 0.55)), white); g.add(box(3.4, 0.06, 0.06), L(M(u, y + 0.95, d / 2 + 1.08)), iron); for (let s = 0; s < 9; s++) g.add(box(0.035, 0.9, 0.035), L(M(u - 1.65 + s * 0.41, y + 0.5, d / 2 + 1.08)), iron); g.add(box(0.5, 0.45, 0.4), L(M(u + 1.2, y + 0.3, d / 2 + 0.8)), C(0x3f7a34)); }
  });
  const wm = new THREE.MeshStandardMaterial({ map: T.facadeDay(), roughnessMap: T.facadeDayRough(), metalnessMap: T.facadeDayRough(), roughness: 1, metalness: 1, vertexColors: true }), tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  wallsG.done((g) => x.add(g, wm, { cast: true })); trim.done((g) => x.add(g, tm, { cast: true }));
  palms(x); lamps(x, 34, false);
  // Meer
  const wn = T.waterNormal().clone(); wn.repeat.set(70, 40); const sea = new THREE.Mesh(new THREE.PlaneGeometry(4200, 1700), new THREE.MeshStandardMaterial({ color: 0x0c6f92, roughness: 0.09, metalness: 0.25, normalMap: wn, normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 1.1 }));
  sea.rotation.x = -PI / 2; sea.position.set(0, SEA_LEVEL, -1030); x.scene.add(sea); x.updaters.push((_, t) => wn.offset.set(t * 0.011, t * 0.007));
  // Boote
  const hull = new Geo(); { const g = new THREE.CylinderGeometry(1, 0.55, 1.3, 20, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setZ(i, z * 4.2 + (z > 0 ? z * z * 2.2 : 0)); p.setX(i, p.getX(i) * 1.45 * (z > 0 ? 1 - z * z * 0.5 : 1)); if (p.getY(i) > 0 && z > 0) p.setY(i, 0.65 + z * 0.5); } g.computeVertexNormals(); hull.add(g, M(0, 0.3, 0), C(0xf5f5f2)); hull.add(box(1.7, 0.8, 2.6), M(0, 1.35, -0.7), C(0xffffff)); hull.add(box(1.74, 0.36, 2.2), M(0, 1.45, -0.55), C(0x16242e)); hull.add(box(2.2, 0.08, 5), M(0, 0.98, -0.6), C(0xb07a48)); hull.add(cyl(0.05, 0.07, 9, 6), M(0, 5.4, 0.7), C(0xe6e8ea)); const sail = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 9.4, 0.6, 0, 2.2, 0.5, 0, 2.2, -3.1, 0, 9.4, 0.6, 0, 2.2, -3.1, 0, 2.2, 0.5], 3)); sail.computeVertexNormals(); hull.add(sail, M(), C(0xfdfaf0)); }
  const bg = hull.build(), bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, side: THREE.DoubleSide });
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(bg, bm), far = i > 7, a = far ? -500 + rng() * 1000 : -250 + i * 62 + rng() * 20, z = far ? -300 - rng() * 330 : -238 - rng() * 22, y = rng() * 6, k = far ? 1.4 + rng() * 1.5 : 1 + rng() * 0.6; m.scale.setScalar(k); x.scene.add(m); x.updaters.push((_, t) => { m.position.set(a + (far ? t * 0.9 : 0), SEA_LEVEL + 0.1 + Math.sin(t * 0.9 + y) * 0.16, z); m.rotation.set(Math.sin(t * 0.7 + y) * 0.03, y + (far ? 0 : 0), Math.sin(t + y) * 0.045); }); }
  // Leuchtturm auf einer Klippe
  const lt = new Geo(); for (let i = 0; i < 6; i++) lt.add(cyl(2.7 - i * 0.24, 2.94 - i * 0.24, 4, 20), M(0, 2 + i * 4, 0), i % 2 ? C(0xd23a2e) : C(0xfaf7f0)); lt.add(cyl(2.3, 2.3, 0.3, 20), M(0, 24.1, 0), C(0x30343a)); lt.add(cyl(1, 1, 2, 14), M(0, 25.3, 0), C(0xfff2b8)); lt.add(new THREE.ConeGeometry(1.6, 1.5, 16), M(0, 27, 0), C(0xd23a2e)); lt.add(rock(4, 0.8), M(0, -3.5, 0, 0, 0, 0, 13, 7, 12), C(0x9a8f7e));
  const lm = x.add(lt.build(), tm, { cast: true }); lm.matrix.copy(M(330, SEA_LEVEL + 3, -262)); 
  // Wimpelketten über engen Straßen
  const fl = new Geo(), rope: number[] = [], fc = [0xd8342c, 0xf6c22a, 0x2c6ac8, 0xffffff, 0x2f9a54].map(C), p = track.main;
  for (let s = 330; s < p.length - 120; s += 57) { const a = p.point(s, -p.wall - 2.4), b = p.point(s, p.wall + 2.4), y = Math.max(a.y, b.y) + 7.6, t = p.tangent(s), n = 17; for (let i = 0; i < n; i++) { const u = i / (n - 1), y1 = y - Math.sin(u * PI) * 1.3, px = lerp(a.x, b.x, u), pz = lerp(a.z, b.z, u); if (i) { const v = (i - 1) / (n - 1); rope.push(lerp(a.x, b.x, v), y - Math.sin(v * PI) * 1.3, lerp(a.z, b.z, v), px, y1, pz); } const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.42, 0, 0, 0.42, 0, 0, 0, -0.95, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); fl.add(g, M(px, y1, pz, 0, Math.atan2(t.x, t.z)), fc[i % 5]); } for (const q2 of [a, b]) fl.add(cyl(0.07, 0.09, 8.6, 7), M(q2.x, y - 4, q2.z), iron); }
  x.add(fl.build(), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }), { cast: true }); x.scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(rope, 3)), new THREE.LineBasicMaterial({ color: 0x3a3a3a })));
  // Laubbäume auf den Hügeln und Sonnenschirme
  const tg = new Geo(); tg.add(cyl(0.16, 0.24, 2.4, 7), M(0, 1.1, 0), C(0x6b4a30)); [[0, 3.6, 0, 1.7], [0.9, 3.1, 0.3, 1.2], [-0.8, 3.2, -0.4, 1.25], [0.1, 3, 0.9, 1.1]].forEach(([a, b, c, r], i) => tg.add(rock(i + 2, 0.95, 2), M(a, b, c, 0, i, 0, r), C([0x4f8a34, 0x5c9a3c, 0x44782e, 0x679f42][i])));
  const ts = new Scatter(x, tg.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { cast: true, solid: 0.32, top: 4 }); field(x, 480, 6, 330, (a, y, b, d) => { if (b > -160 && (d > 26 || rng() < 0.3)) ts.put(M(a, y - 0.1, b, 0, rng() * 6, 0, 0.9 + rng() * 1.1)); }); ts.done();
  const ug = new Geo(); for (let i = 0; i < 8; i++) ug.add(new THREE.ConeGeometry(1.6, 0.6, 1, 1, true, (i / 8) * 2 * PI, PI / 4), M(0, 2.4, 0), i % 2 ? C(0xffffff) : C(0xe8562c)); ug.add(cyl(0.04, 0.04, 2.6, 6), M(0, 1.2, 0), white); ug.add(box(0.7, 0.14, 1.9), M(1.2, 0.35, 0), C(0xffffff));
  const us = new Scatter(x, ug.build(), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }), { cast: true }); for (let i = 0; i < 60; i++) { const a = -300 + i * 9.5 + rng() * 3, b = -186 - rng() * 12; us.put(M(a, track.terrain.height(a, b), b, 0, rng() * 6), undefined); } us.done();
  // Blumenkübel als Hindernis
  const pot = new Geo(); pot.add(cyl(0.95, 0.72, 0.95, 18), M(0, 0.48, 0), C(0xc06a42)); pot.add(cyl(1.03, 1.03, 0.16, 18), M(0, 0.95, 0), C(0xd07c50)); pot.add(rock(6, 0.8), M(0, 1.3, 0, 0, 0, 0, 0.95), C(0x4b8a36)); for (let i = 0; i < 14; i++) pot.add(new THREE.SphereGeometry(0.13, 7, 5), M(Math.cos(i * 2.4) * 0.72, 1.45 + (i % 3) * 0.17, Math.sin(i * 2.4) * 0.72), C([0xf04a6a, 0xffd23a, 0xffffff][i % 3])); obstacles(x, pot.build(), tm);
}
function palms(x: Ctx) {
  const { track, rng } = x, tr = new Geo(), lf = new Geo(), H = 8;
  for (let i = 0; i < 9; i++) { const h = i / 9, b = h * h * 0.9; tr.add(cyl(0.17 + (1 - h) * 0.08, 0.2 + (1 - h) * 0.09, H / 9 + 0.04, 8), M(b, h * H + H / 18, 0, 0, 0, -h * 0.2), C(i % 2 ? 0x8a6b4a : 0x7a5c3e)); }
  for (let i = 0; i < 13; i++) { const g = new THREE.PlaneGeometry(4.2, 1.15, 6, 2); g.rotateX(-PI / 2); g.translate(2.1, 0, 0); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k) / 4.2; p.setY(k, u * 1.1 * (i % 2 ? 1.1 : 0.4) - u * u * 2.9 - Math.abs(p.getZ(k)) * 0.35); p.setX(k, p.getX(k) * (1 - u * 0.2)); } g.computeVertexNormals(); lf.add(g, M(0.9, H, 0, 0, i * 2.4, 0), C(i % 3 ? 0xd4e8a8 : 0xf0f2b8)); }
  const a = new Scatter(x, tr.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), { cast: true, solid: 0.3, top: 6 }), b = new Scatter(x, lf.build(), new THREE.MeshStandardMaterial({ map: T.leafTexture(), alphaTest: 0.35, side: THREE.DoubleSide, vertexColors: true, roughness: 0.7 }), { cast: true });
  const put = (px: number, y: number, pz: number) => { const m = M(px, y - 0.1, pz, 0, rng() * 6, 0, 0.85 + rng() * 0.4); if (inCut(x, px, pz)) return; a.put(m); b.put(m); };
  along(x, 13, 1.7, (px, y, pz) => { if (pz < -152 || rng() < 0.12) put(px, y, pz); }, [-1, 1], 4);
  for (let i = 0; i < 40 * x.q.density; i++) { const px = -330 + rng() * 680, pz = -174 - rng() * 18; if (track.terrain.distance(px, pz) > 6) put(px, track.terrain.height(px, pz), pz); }
  a.done(); b.done();
}
function lamps(x: Ctx, step: number, night: boolean) {
  const g = new Geo(), metal = C(night ? 0x3a4056 : 0x31363c); g.add(cyl(0.08, 0.13, 7, 8), M(0, 3.4, 0), metal); g.add(box(0.1, 0.1, 2.6), M(0, 6.9, 1.2), metal); g.add(box(0.34, 0.12, 0.9), M(0, 6.88, 2.4), metal);
  const s = new Scatter(x, g.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.6 }), { cast: true, refl: night, solid: 0.18, top: 6 }), l = new Scatter(x, box(0.28, 0.05, 0.8), new THREE.MeshBasicMaterial({ color: night ? hdr(0xbfe0ff, 5) : C(0xf4f4ee) }), { refl: true });
  const pool = new Scatter(x, new THREE.PlaneGeometry(15, 15).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: T.softDot(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(0.16, 0.2, 0.3), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: false }));
  along(x, step, 1.1, (a, _y, b, yaw, sd, at) => {
    if (Math.round(at / step) % 2 !== (sd > 0 ? 1 : 0)) return;
    const p = x.track.main, y = p.baseHeight(at, p.wall * sd) - 0.1, m = M(a, y, b, 0, yaw); s.put(m); l.put(m.clone().multiply(M(0, 6.8, 2.4)));
    if (night) { const q = p.point(at, (p.wall - 5) * sd), sl = (p.at(p.py, at + 3) - p.at(p.py, at - 3)) / 6, t = p.tangent(at), n = new THREE.Vector3(-t.x * sl - t.z * p.at(p.bank, at), 1, -t.z * sl + t.x * p.at(p.bank, at)).normalize(); pool.put(new THREE.Matrix4().compose(new THREE.Vector3(q.x, q.y + 0.05, q.z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), new THREE.Vector3(1, 1, 1))); }
  });
  s.done(); l.done(); if (night) pool.done();
}

// ---------- Frostkamm-Pass ----------
function snow(x: Ctx) {
  const { track, rng } = x, p = track.main, pines = [0, 1].map((v) => {
    const g = new Geo(); g.add(cyl(0.14, 0.24, 1.6, 7), M(0, 0.6, 0), C(0x4a3424));
    const n = 6; for (let i = 0; i < n; i++) { const r = (1.75 - i * 0.25) * (v ? 0.8 : 1), y = 1.35 + i * (v ? 1.0 : 0.86); for (const top of [0, 1]) { const c = new THREE.ConeGeometry(r * (top ? 0.86 : 1), 1.5, 11, 1, true), P = c.attributes.position; for (let k = 0; k < P.count; k++) { if (P.getY(k) > 0) continue; const a = Math.atan2(P.getZ(k), P.getX(k)), w = 1 + 0.17 * Math.sin(a * 5 + i * 2); P.setX(k, P.getX(k) * w); P.setZ(k, P.getZ(k) * w); P.setY(k, P.getY(k) - 0.16 * Math.sin(a * 5 + i)); } c.computeVertexNormals(); g.add(c, M(0, y + 0.5 + top * 0.13, 0, 0, i), top ? C(0xf2f7ff) : C(i % 2 ? 0x24493a : 0x1d3f33)); } }
    return new Scatter(x, g.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), { cast: true, solid: 0.4, top: 5 });
  });
  const tree = (a: number, y: number, b: number) => { if (slope(x, a, b) < 1.1) pines[rng() < 0.5 ? 0 : 1].put(M(a, y - 0.3, b, 0, rng() * 6, 0, 1 + rng() * 1.3)); };
  along(x, 8, 6, (a, y, b) => { if (rng() < 0.7) tree(a + rng() * 4 - 2, y, b + rng() * 4 - 2); }, [-1, 1], 2); field(x, 1150, 8, 210, tree); pines.forEach((s) => s.done());
  const rs = new Scatter(x, rock(7, 0.7), new THREE.MeshStandardMaterial({ color: 0x8792a0, vertexColors: true, roughness: 0.95 }), { cast: true, solid: 0.8, top: 0.4 }), cap = new Scatter(x, rock(7, 0.7), new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.85 }));
  field(x, 170, 7, 180, (a, y, b) => { const k = 1 + rng() * rng() * 5, r = rng() * 6; rs.put(M(a, y - 0.2, b, 0, r, 0, k)); if (!inCut(x, a, b)) cap.put(M(a, y + k * 0.14, b, 0, r, 0, k * 0.92, k * 0.86, k * 0.92)); }); rs.done(); cap.done();
  // Streckenstangen
  const st = new Geo(); for (let i = 0; i < 5; i++) st.add(cyl(0.05, 0.05, 0.5, 7), M(0, 0.25 + i * 0.5, 0), i % 2 ? C(0xffffff) : C(0xe03024));
  const ss = new Scatter(x, st.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), { cast: true }); along(x, 14, 0.8, (a, _y, b, _w, sd, s) => ss.put(M(a, p.baseHeight(s, p.wall * sd) + 0.6, b))); ss.done();
  // Chalets
  const w = new Geo(), sn = new Geo(), li = new Geo(), wood = [0x7a4a2c, 0x8a5634, 0x6b4028].map(C);
  lots(x, 60, [9, 12], [8, 10], 8, 1, () => rng() < 0.75, (m, W, D, i) => {
    const L = (n: THREE.Matrix4) => m.clone().multiply(n), h = 5.2; w.add(box(W, 2.4, D), L(M(0, 1.1, 0)), C(0x8e8a86)); w.add(box(W + 0.3, h - 2.2, D + 0.3), L(M(0, 2.3 + (h - 2.2) / 2, 0)), wood[i % 3]); for (let k = 0; k < 6; k++) w.add(box(W + 0.36, 0.05, D + 0.36), L(M(0, 2.6 + k * 0.5, 0)), C(0x4a2c1a));
    const roof = new THREE.CylinderGeometry(1, 1, 1, 3, 1); roof.rotateX(PI / 2); roof.rotateZ(PI); const rf = roof.toNonIndexed(); rf.computeVertexNormals(); void rf;
    for (const g of [-1, 1]) { w.add(box(W * 0.68, 0.22, D + 2), L(M(g * W * 0.27, h + 1.35, 0, 0, 0, -g * 0.56)), C(0x5a3620)); sn.add(box(W * 0.69, 0.42, D + 2.1), L(M(g * W * 0.272, h + 1.66, 0, 0, 0, -g * 0.56))); }
    const tri = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, W * 0.31)]), tg = new THREE.ExtrudeGeometry(tri, { depth: D, bevelEnabled: false }); w.add(tg, L(M(0, h, -D / 2)), wood[(i + 1) % 3]);
    for (const u of [-0.28, 0.28]) for (const y of [1.3, 3.8]) { li.add(box(1.4, 1.3, 0.1), L(M(u * W, y, D / 2 + 0.2))); w.add(box(1.7, 0.12, 0.3), L(M(u * W, y - 0.75, D / 2 + 0.24)), C(0xf4f0e6)); w.add(box(0.08, 1.3, 0.14), L(M(u * W, y, D / 2 + 0.22)), C(0xf4f0e6)); }
    w.add(box(W * 0.9, 0.14, 1.3), L(M(0, 2.6, D / 2 + 0.8)), C(0x5a3620)); w.add(box(W * 0.9, 0.7, 0.08), L(M(0, 3.0, D / 2 + 1.4)), C(0x6b4028)); w.add(box(0.8, 2.6, 0.8), L(M(W * 0.24, h + 2.2, -D * 0.2)), C(0x77726c)); sn.add(box(1, 0.3, 1), L(M(W * 0.24, h + 3.6, -D * 0.2)));
  });
  const wm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), snm = new THREE.MeshStandardMaterial({ color: 0xf6faff, roughness: 0.8 }); if (w.count) { x.add(w.build(), wm, { cast: true }); x.add(sn.build(), snm, { cast: true }); x.add(li.build(), new THREE.MeshBasicMaterial({ color: hdr(0xffb860, 1.7) }), { recv: false }); }
  // Seilbahn quer über den Pass
  const A = new THREE.Vector3(-300, 0, 250), B = new THREE.Vector3(390, 0, -40), tw = new Geo(), n = 7, tops: THREE.Vector3[] = []; for (let i = 0; i < n; i++) { const v = A.clone().lerp(B, i / (n - 1)); if (track.terrain.distance(v.x, v.z) < 5) { v.x += 14; v.z += 14; } const y = track.terrain.height(v.x, v.z); tops.push(new THREE.Vector3(v.x, y + 23, v.z)); solid(x, M(v.x, y, v.z), 0.7, 20); tw.add(cyl(0.35, 0.7, 24, 10), M(v.x, y + 11.5, v.z), C(0x5d6a78)); tw.add(box(0.5, 0.5, 5), M(v.x, y + 23, v.z, 0, Math.atan2(B.x - A.x, B.z - A.z) + PI / 2), C(0xc8372d)); } x.add(tw.build(), wm, { cast: true });
  const wire: number[] = []; for (let i = 0; i < n - 1; i++) wire.push(...tops[i].toArray(), ...tops[i + 1].toArray()); x.scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)), new THREE.LineBasicMaterial({ color: 0x1c232c })));
  const cab = new Geo(); cab.add(new THREE.CapsuleGeometry(1.1, 0.9, 5, 14), M(0, -3.2, 0), C(0xd8342c)); cab.add(cyl(1.13, 1.13, 0.85, 16), M(0, -3, 0), C(0x14202c)); cab.add(cyl(0.06, 0.06, 2, 6), M(0, -1, 0), C(0x333a44)); const cg = cab.build(), cm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 });
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(cg, cm); m.castShadow = x.q.shadows > 0; x.scene.add(m); x.updaters.push((_, t) => { const u = ((t * 0.012 + i / 9) % 1) * (n - 1), k = Math.min(n - 2, Math.floor(u)); m.position.lerpVectors(tops[k], tops[k + 1], u - k); m.rotation.z = Math.sin(t + i) * 0.05; }); }
  // Schneemänner als Hindernis
  const sm = new Geo(), W = C(0xf7fbff); sm.add(new THREE.SphereGeometry(0.95, 20, 14), M(0, 0.7, 0), W); sm.add(new THREE.SphereGeometry(0.66, 18, 12), M(0, 1.85, 0), W); sm.add(new THREE.SphereGeometry(0.45, 16, 12), M(0, 2.7, 0), W); sm.add(new THREE.ConeGeometry(0.08, 0.5, 8), M(0, 2.7, 0.62, PI / 2), C(0xf07a1c)); for (const g of [-1, 1]) { sm.add(new THREE.SphereGeometry(0.06, 7, 5), M(g * 0.16, 2.84, 0.4), C(0x15171a)); sm.add(cyl(0.035, 0.05, 1.1, 5), M(g * 0.95, 2.05, 0, 0, 0, -g * 1.05), C(0x4a3424)); } sm.add(cyl(0.3, 0.3, 0.45, 14), M(0, 3.25, 0), C(0x1a1c20)); sm.add(cyl(0.5, 0.5, 0.05, 16), M(0, 3.04, 0), C(0x1a1c20)); sm.add(new THREE.TorusGeometry(0.45, 0.1, 8, 18), M(0, 2.32, 0, PI / 2), C(0xd8342c)); obstacles(x, sm.build(), wm, 0.95);
}

// ---------- Volt City ----------
function neon(x: Ctx) {
  const { track, rng, q } = x, p = track.main, tower = new Cells(), trim = new Cells(), glow = new Cells(), signs = new Cells(), nc = T.NEON_COL.map((c) => new THREE.Color(c));
  lots(x, 23, [16, 21], [15, 20], 3, 3, () => true, (m, w, d, i, row) => {
    const h = (row === 0 ? 20 + rng() * 34 : row === 1 ? 38 + rng() * 55 : 60 + rng() * 85), L = (n: THREE.Matrix4) => m.clone().multiply(n), g = trim.get(m), gl = glow.get(m), col = nc[i % 8].clone().multiplyScalar(2.1), tint = new THREE.Color().setHSL(0.6 + rng() * 0.2, 0.25, 0.62 + rng() * 0.3);
    walls(tower.get(m), m, w, h, d, 24, 40, tint, 5); g.add(box(w + 0.6, 5.2, d + 0.6), L(M(0, 2.6, 0)), C(0x232838)); g.add(box(w + 0.9, 0.5, d + 0.9), L(M(0, 5.3, 0)), C(0x343b52)); g.add(box(w, 0.6, d), L(M(0, h + 5.2, 0)), C(0x2a3044)); g.add(box(w * 0.5, 4, d * 0.5), L(M(0, h + 7.2, 0)), C(0x232838)); g.add(cyl(0.12, 0.2, 9, 6), L(M(w * 0.15, h + 13, 0)), C(0x444b60)); gl.add(new THREE.SphereGeometry(0.4, 8, 6), L(M(w * 0.15, h + 17.6, 0)), hdr(0xff2020, 4));
    if (rng() < 0.6) for (const e of [-1, 1]) gl.add(box(0.22, h, 0.22), L(M((e * w) / 2, 5 + h / 2, d / 2)), col); if (rng() < 0.5) gl.add(box(w + 0.3, 0.3, 0.3), L(M(0, h + 5, d / 2)), col);
    if (row) return;
    // Schaufenster und Neonschilder
    for (let k = 0; k < 3; k++) gl.add(box(w * 0.26, 2.7, 0.1), L(M((k - 1) * w * 0.31, 2, d / 2 + 0.36)), [hdr(0xffd9a0, 0.95), hdr(0x9fd8ff, 0.8), hdr(0xff9ad8, 0.8)][(i + k) % 3]);
    const sign = (sw: number, sh: number, n: THREE.Matrix4, id: number, rot = false) => { const s = new THREE.PlaneGeometry(sw, sh), uv = s.attributes.uv, u0 = (id % 2) * 0.5, v1 = 1 - Math.floor(id / 2) * 0.25; for (let j = 0; j < 4; j++) { let u = uv.getX(j), v = uv.getY(j); if (rot) [u, v] = [1 - v, u]; uv.setXY(j, u0 + u * 0.5, v1 - 0.25 + v * 0.25); } signs.get(m).add(s, L(n)); };
    if (rng() < 0.75) sign(9, 4.5, M(0, 8.6, d / 2 + 0.5), i % 8); if (rng() < 0.55) { const e = rng() < 0.5 ? -1 : 1, hy = 14 + rng() * 6; for (const f of [0, PI]) sign(3, 6, M(e * w * 0.4, hy, d / 2 + 1.9, 0, PI / 2 + f), (i + 3) % 8, true); g.add(box(0.12, 6.3, 3.2), L(M(e * w * 0.4, hy, d / 2 + 1.9)), C(0x0c0e14)); }
  });
  const glowMap = T.facadeNightGlow(), tm = new THREE.MeshStandardMaterial({ map: T.facadeNight(), emissiveMap: glowMap, emissive: 0xffffff, emissiveIntensity: 1.25, roughness: 0.35, metalness: 0.4, vertexColors: true }), dm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4 }), gm = new THREE.MeshBasicMaterial({ vertexColors: true }), sm = new THREE.MeshBasicMaterial({ map: T.neonAtlas(), color: new THREE.Color(2.3, 2.3, 2.3) });
  tower.done((g) => x.add(g, tm, { refl: true, recv: false })); trim.done((g) => x.add(g, dm, { refl: q.level === 2, recv: false })); glow.done((g) => x.add(g, gm, { refl: true, recv: false })); signs.done((g) => x.add(g, sm, { refl: true, recv: false }));
  x.updaters.push((_, t) => { sm.color.setScalar(2.2 + (Math.sin(t * 37) > 0.97 ? -1.4 : 0)); });
  lamps(x, 26, true);
  // Lichtbögen über der Strecke
  const ar = new Geo(), fr = new Geo(); let k = 0; for (let s = 90; s < p.length - 60; s += 118) { const c = nc[k++ % 8].clone().multiplyScalar(2.6), o = p.point(s, 0), t = p.tangent(s), b = M(o.x, o.y, o.z, 0, Math.atan2(t.x, t.z)), W = p.wall + 1.2, pts = [[-W, -0.5], [-W, 5.2], [-W + 2.4, 7.6], [W - 2.4, 7.6], [W, 5.2], [W, -0.5]]; if ([-W, W].some((d) => { const e = p.point(s, d); return track.terrain.distance(e.x, e.z) < 0.4; })) continue; for (let i = 0; i < 5; i++) { const [a, y0] = pts[i], [e, y1] = pts[i + 1], l = Math.hypot(e - a, y1 - y0), mm = b.clone().multiply(M((a + e) / 2, (y0 + y1) / 2, 0, 0, 0, Math.atan2(y1 - y0, e - a))); fr.add(box(l + 0.3, 0.42, 0.7), mm, C(0x262b3b)); for (const z of [-0.38, 0.38]) ar.add(box(l, 0.14, 0.06), mm.clone().multiply(M(0, 0, z)), c); } }
  x.add(ar.build(), gm, { refl: true, recv: false }); x.add(fr.build(), dm, { refl: true });
  // Fliegende Fahrzeuge und Suchscheinwerfer
  const fly = new Geo(); fly.add(new THREE.CapsuleGeometry(0.9, 3, 4, 10), M(0, 0, 0, PI / 2), C(0x2a3048)); const fl2 = new Geo(); fl2.add(box(1.4, 0.1, 0.1), M(0, 0, 2.5), hdr(0xffffff, 5)); fl2.add(box(1.4, 0.12, 0.1), M(0, 0, -2.5), hdr(0xff2030, 5)); fl2.add(box(0.8, 0.06, 3), M(0, -0.95, 0), hdr(0x19e6ff, 2.4)); const fa = fly.build(), fb = fl2.build();
  for (let i = 0; i < 14 * q.density; i++) { const g = new THREE.Group(); g.add(new THREE.Mesh(fa, dm), new THREE.Mesh(fb, gm)); g.children[1].layers.enable(REFLECT_LAYER); const y = 34 + (i % 4) * 13, z0 = -220 + (i % 7) * 85, dir = i % 2 ? 1 : -1, v = 22 + (i % 5) * 5; g.scale.setScalar(1.5); g.rotation.y = dir > 0 ? PI / 2 : -PI / 2; x.scene.add(g); x.updaters.push((_, t) => g.position.set((((t * v + i * 97) % 1100) - 550) * dir, y + Math.sin(t + i), z0)); }
  const beam = new THREE.ConeGeometry(16, 230, 20, 1, true); beam.translate(0, -115, 0); beam.rotateX(PI); const bm = new THREE.MeshBasicMaterial({ color: 0x3a5cff, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const [a, b, i] of [[0, 330, 0], [-420, 0, 1], [390, -260, 2]]) { const m = new THREE.Mesh(beam, bm); m.position.set(a, 0, b); x.scene.add(m); x.updaters.push((_, t) => m.rotation.set(Math.sin(t * 0.3 + i) * 0.4, 0, Math.cos(t * 0.23 + i * 2) * 0.4)); }
  // Leuchttonnen als Hindernis
  const br = new Geo(); br.add(cyl(0.7, 0.7, 1.6, 20), M(0, 0.8, 0), C(0x1c2030)); br.add(cyl(0.74, 0.74, 0.1, 20), M(0, 1.6, 0), C(0x394056)); obstacles(x, br.build(), dm); const bl = new Geo(); for (const y of [0.45, 1.05]) bl.add(cyl(0.73, 0.73, 0.2, 20), M(0, y, 0), hdr(0xffb300, 2.6)); obstacles(x, bl.build(), gm);
  void clamp01;
}
