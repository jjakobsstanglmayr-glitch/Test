import * as THREE from 'three';
import { clamp, clamp01, lerp, makeRng, smoothstep } from '../core/math';
import { Terrain, type Track } from '../track/track';
import type { Path } from '../track/path';
import { THEMES, type Theme } from './themes';
import * as T from './textures';
import { buildScenery } from './scenery';

export interface Quality { level: 0 | 1 | 2; shadows: number; bloom: boolean; reflections: number; density: number; clearcoat: boolean; particles: number; far: number; maxPixelRatio: number; samples: number; sky: number }
export const QUALITY: Quality[] = [
  { level: 0, shadows: 0, bloom: false, reflections: 0, density: 0.45, clearcoat: false, particles: 220, far: 750, maxPixelRatio: 1, samples: 0, sky: 512 },
  { level: 1, shadows: 1024, bloom: true, reflections: 0.3, density: 0.75, clearcoat: true, particles: 420, far: 1100, maxPixelRatio: 1.5, samples: 2, sky: 768 },
  { level: 2, shadows: 2048, bloom: true, reflections: 0.5, density: 1, clearcoat: true, particles: 800, far: 1600, maxPixelRatio: 2, samples: 4, sky: 1024 },
];

/** Geometrie-Sammler mit Farbe und UV. */
export class Geo {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; i: number[] = [];
  get count() { return this.p.length / 3; }
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, col?: THREE.Color) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(col?.r ?? 1, col?.g ?? 1, col?.b ?? 1);
    return this.count - 1;
  }
  quad(a: number, b: number, c: number, d: number) { this.i.push(a, b, c, a, c, d); }
  add(g: THREE.BufferGeometry, m: THREE.Matrix4, col?: THREE.Color) {
    const nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), q = new THREE.Vector3(), o = this.count, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, K = g.attributes.color;
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k).applyMatrix4(m); q.fromBufferAttribute(N, k).applyMatrix3(nm).normalize();
      this.p.push(v.x, v.y, v.z); this.n.push(q.x, q.y, q.z); this.u.push(U ? U.getX(k) : 0, U ? U.getY(k) : 0);
      this.c.push((K ? K.getX(k) : 1) * (col?.r ?? 1), (K ? K.getY(k) : 1) * (col?.g ?? 1), (K ? K.getZ(k) : 1) * (col?.b ?? 1));
    }
    const ix = g.index; const cnt = ix ? ix.count : P.count;
    for (let k = 0; k < cnt; k++) this.i.push(o + (ix ? ix.getX(k) : k));
    return this;
  }
  build(normals = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    if (normals) g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

export interface World {
  scene: THREE.Scene; theme: Theme; sun: THREE.DirectionalLight;
  roadUniforms: { reflTex: { value: THREE.Texture | null }; reflMat: { value: THREE.Matrix4 }; reflOn: { value: number }; time: { value: number } };
  update(dt: number, t: number, cam: THREE.Camera): void;
  dispose(): void;
}
export type Updater = (dt: number, t: number, cam: THREE.Camera) => void;

/** Ebene 1 = in der Fahrbahnspiegelung sichtbar. */
export const REFLECT_LAYER = 1;
const CHUNK = 110;

export function buildWorld(track: Track, sky: { background: THREE.Texture; env: THREE.Texture }, q: Quality): World {
  const theme = THEMES[track.def.id], scene = new THREE.Scene(), updaters: Updater[] = [];
  scene.background = sky.background; scene.environment = sky.env; scene.environmentIntensity = theme.envI;
  const farK = q.far / 1600;
  scene.fog = new THREE.Fog(theme.fog, theme.fogNear * (0.5 + 0.5 * farK), Math.min(theme.fogFar, q.far * 0.92));
  scene.add(new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, theme.hemiI));
  const sun = new THREE.DirectionalLight(theme.sun, theme.sunI);
  sun.position.set(...theme.sunDir).normalize().multiplyScalar(150);
  if (q.shadows) {
    sun.castShadow = true; sun.shadow.mapSize.set(q.shadows, q.shadows);
    const c = sun.shadow.camera, e = q.level === 2 ? 62 : 46; c.left = c.bottom = -e; c.right = c.top = e; c.near = 10; c.far = 330;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06;
  }
  scene.add(sun, sun.target);

  track.clearSolids();
  const roadUniforms: World['roadUniforms'] = { reflTex: { value: null }, reflMat: { value: new THREE.Matrix4() }, reflOn: { value: 0 }, time: { value: 0 } };
  const shadow = q.shadows > 0;
  const add = (g: THREE.BufferGeometry, m: THREE.Material, o: { cast?: boolean; recv?: boolean; refl?: boolean; order?: number } = {}) => {
    const me = new THREE.Mesh(g, m); me.castShadow = !!o.cast && shadow; me.receiveShadow = o.recv !== false && shadow; me.matrixAutoUpdate = false;
    if (o.refl) me.layers.enable(REFLECT_LAYER);
    if (o.order) me.renderOrder = o.order;
    scene.add(me); return me;
  };

  // ---------- Fahrbahn ----------
  const roadMat = makeRoadMaterial(theme, q, roadUniforms, theme.road);
  const scMat = makeRoadMaterial(theme, q, roadUniforms, theme.shortcut);
  const shoulderMat = new THREE.MeshStandardMaterial({ map: T.groundTexture(theme.groundTex === 'grass' ? 'grass' : theme.groundTex), roughness: theme.wet ? 0.45 : 0.95, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 });
  const curbMat = new THREE.MeshStandardMaterial({ map: T.curbTexture(...theme.curb), roughness: 0.6 });
  if (theme.night) { curbMat.emissiveMap = curbMat.map; curbMat.emissive.set(0xffffff); curbMat.emissiveIntensity = 0.9; }
  const wallMat = makeWallMaterial(theme);
  const ledMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x19e6ff).multiplyScalar(2.2) });
  const ledMat2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2d8a).multiplyScalar(2.2) });

  track.paths.forEach((p, pi) => {
    const lift = pi ? -0.035 : 0, step = 2, main = pi === 0;
    const rows = Math.ceil((p.closed ? p.length : p.length) / step);
    const S = (r: number) => Math.min(r * (p.length / rows), p.length);
    for (let a = 0; a < rows; a += CHUNK / step) {
      const b = Math.min(rows, a + CHUNK / step);
      const road = new Geo(), sh = new Geo(), curb = new Geo(), wall = new Geo(), led = new Geo();
      strip(road, p, S, a, b, [[-p.hw, lift], [-p.hw / 2, lift], [0, lift], [p.hw / 2, lift], [p.hw, lift]], (d, s) => [d / (2 * p.hw) + 0.5, s / 24]);
      const W = p.wall;
      for (const g of [-1, 1]) {
        const pr: [number, number][] = [[p.hw - 0.05, lift - 0.005], [W + 1.4, lift - 0.02], [W + 3, lift - 0.55], [W + 4.6, lift - 2.4]];
        const prof = pr.map(([d, y]) => [d * g, y] as [number, number]); if (g < 0) prof.reverse();
        strip(sh, p, S, a, b, prof, (d, s) => [d / 7, s / 7], true);
        if (main) {
          let run = false;
          for (let r = a; r < b; r++) {
            const k = Math.abs(p.at(p.curv, S(r))); run = k > 0.011;
            if (!run && !theme.night) continue;
            const c: [number, number][] = theme.night ? [[p.hw - 0.02, 0.02], [p.hw + 0.05, 0.09], [p.hw + 0.24, 0.09], [p.hw + 0.3, 0]] : [[p.hw - 0.35, 0.008], [p.hw + 0.1, 0.07], [p.hw + 0.75, 0.06], [p.hw + 0.85, -0.01]];
            const cp = c.map(([d, y]) => [d * g, y] as [number, number]); if (g < 0) cp.reverse();
            strip(curb, p, S, r, r + 1, cp, (_, s) => [0.5, s / (theme.night ? 24 : 3.2)]);
          }
        }
        // Begrenzung
        const flags = g < 0 ? track.wallL[pi] : track.wallR[pi];
        const prW = wallProfile(theme.wall, main), base = W;
        for (let r = a; r < b; r++) {
          const i0 = p.idx(Math.round(S(r) / p.ds)), i1 = p.idx(Math.round(S(r + 1) / p.ds));
          if (!flags[i0] || !flags[i1]) continue;
          const pf = prW.map(([d, y]) => [(base + d) * g, y] as [number, number]); if (g > 0) pf.reverse();
          const lens = arc(prW); if (g > 0) lens.reverse();
          strip(wall, p, S, r, r + 1, pf, (_, s, j) => [s / (theme.wall === 'tires' ? 16 : 12) * (theme.wall === 'tires' ? -g : 1), 1 - lens[j]], true);
          if (theme.wall === 'led') { const l: [number, number][] = [[W - 0.02, 0.78], [W - 0.02, 0.92]]; const lp = l.map(([d, y]) => [d * g, y] as [number, number]); if (g > 0) lp.reverse(); strip(led, p, S, r, r + 1, lp, () => [0, 0]); }
          // Abschlusskappen fallen durch die geschlossene Rückseite nicht auf
        }
      }
      add(road.build(), main ? roadMat : scMat, { order: main ? 0 : -1 });
      add(sh.build(true), shoulderMat);
      if (curb.count) add(curb.build(true), curbMat, { refl: theme.night });
      if (wall.count) add(wall.build(true), wallMat, { cast: true, refl: theme.night });
      if (led.count) add(led.build(), (a / (CHUNK / step)) % 2 ? ledMat2 : ledMat, { refl: true, recv: false });
    }
  });

  iceOverlays(track, add);
  ramps(track, theme, add);
  pads(track, scene, updaters);
  terrain(track, theme, q, add);
  startLine(track, theme, add);
  buildScenery({ track, theme, q, scene, updaters, add, rng: makeRng(track.def.music * 97 + 13) });

  return {
    scene, theme, sun, roadUniforms,
    update(dt, t, cam) { roadUniforms.time.value = t; for (const u of updaters) u(dt, t, cam); },
    dispose() {
      const mats = new Set<THREE.Material>();
      scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry && !m.userData.shared) m.geometry.dispose(); if (m.material && !m.userData.shared) for (const x of Array.isArray(m.material) ? m.material : [m.material]) mats.add(x); });
      mats.forEach((m) => m.dispose()); sun.shadow.map?.dispose();
    },
  };
}
export type Adder = (g: THREE.BufferGeometry, m: THREE.Material, o?: { cast?: boolean; recv?: boolean; refl?: boolean; order?: number }) => THREE.Mesh;

const arc = (p: [number, number][]) => { const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const t = l[l.length - 1]; return l.map((x) => x / t); };

function wallProfile(k: Theme['wall'], main: boolean): [number, number][] {
  const h = main ? 1 : 0.85;
  switch (k) {
    case 'rail': return [[0.02, 0.42 * h], [-0.06, 0.52 * h], [0.04, 0.62 * h], [-0.06, 0.74 * h], [0.02, 0.86 * h], [0.1, 0.86 * h], [0.1, 0.42 * h]];
    case 'tires': return [[0, -0.05], [0, 0.95 * h], [0.3, 0.95 * h], [0.34, -0.4]];
    case 'snowbank': return [[-0.7, -0.05], [-0.35, 0.5 * h], [0.1, 0.95 * h], [0.7, 1.15 * h], [1.4, 0.95 * h], [2.1, -0.4]];
    case 'led': return [[-0.18, -0.02], [-0.1, 0.25], [0, 0.4], [0.02, 1.0 * h], [0.26, 1.0 * h], [0.34, -0.4]];
    case 'rock': return [[0, 0], [0.1, 0.8], [0.8, 0.9], [1.2, -0.4]];
  }
}

/** Querprofil entlang des Pfads ziehen. */
function strip(g: Geo, p: Path, S: (r: number) => number, a: number, b: number, prof: [number, number][], uv: (d: number, s: number, j: number) => [number, number], ground = false) {
  const o = g.count, m = prof.length;
  for (let r = a; r <= b; r++) {
    const s = S(r), t = p.tangent(s), x = p.at(p.px, s), z = p.at(p.pz, s), y = p.at(p.py, s), k = p.at(p.bank, s);
    prof.forEach(([d, h], j) => {
      const dd = ground ? clamp(d, -p.wall - 2, p.wall + 2) : d, [u, v] = uv(d, s, j);
      g.vert(x - t.z * d, y - k * dd + h, z + t.x * d, k * -t.z, 1, k * t.x, u, v);
    });
  }
  for (let r = 0; r < b - a; r++) for (let j = 0; j < m - 1; j++) { const q = o + r * m + j; g.i.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
}

function makeRoadMaterial(theme: Theme, q: Quality, U: World['roadUniforms'], look: T.RoadLook): THREE.MeshStandardMaterial {
  const dirt = look === 'dirt' || look === 'snowdirt';
  const m = new THREE.MeshStandardMaterial({ map: T.roadTexture(look), roughness: dirt ? 0.95 : 0.82, metalness: 0 });
  if (q.level > 0) { const n = T.asphaltNormal().clone(); n.repeat.set(10, 12); m.normalMap = n; m.normalScale.set(0.5, 0.5); }
  if (dirt || look === 'alley') { m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 2; }
  if (!theme.wet) return m;
  // Nasse Straße: Pfützen-Rauheit + planare Spiegelung
  const w = T.wetRoughness().clone(); w.repeat.set(2, 2.6); m.roughnessMap = w; m.roughness = 1; m.normalScale.set(0.22, 0.22); m.envMapIntensity = q.reflections ? 0.1 : 0.55;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 reflMat; varying vec4 vRefl;').replace('#include <project_vertex>', '#include <project_vertex>\nvRefl = reflMat * modelMatrix * vec4(transformed, 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D reflTex; uniform float reflOn; uniform float time; varying vec4 vRefl;')
      .replace('#include <opaque_fragment>', /* glsl */ `
      if (reflOn > .5) {
        float wet = 1. - smoothstep(.06, .36, roughnessFactor);
        vec2 nudge = (normal - normalize(vNormal)).xy * (.10 + .10 * (1. - wet)) + vec2(sin(vRoughnessMapUv.y * 90. + time * 7.), cos(vRoughnessMapUv.x * 80. - time * 6.)) * .0015;
        vec2 ruv = vRefl.xy / vRefl.w + nudge;
        float blur = mix(.022, .003, wet);
        vec3 rc = texture2D(reflTex, ruv).rgb * .4 + (texture2D(reflTex, ruv + vec2(0., blur)).rgb + texture2D(reflTex, ruv - vec2(0., blur * 1.6)).rgb) * .3;
        float fr = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 2.2);
        outgoingLight += rc * mix(.22, .95, wet) * mix(.22, 1., fr);
      }
      #include <opaque_fragment>`);
  };
  return m;
}

function makeWallMaterial(t: Theme) {
  const m = new THREE.MeshStandardMaterial({ map: T.wallTexture(t.wall), side: THREE.DoubleSide, roughness: t.wall === 'rail' ? 0.4 : t.wall === 'snowbank' ? 0.9 : 0.6, metalness: t.wall === 'rail' ? 0.6 : 0 });
  return m;
}

function iceOverlays(track: Track, add: Adder) {
  if (!track.ice.length) return;
  const m = new THREE.MeshStandardMaterial({ map: T.iceTexture(), transparent: true, opacity: 0.86, roughness: 0.07, metalness: 0.15, vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const p = track.main;
  for (const [a, b] of track.ice) {
    const g = new Geo(), len = (b - a + track.length) % track.length, n = Math.ceil(len / 2);
    strip(g, p, (r) => a + r * (len / n), 0, n, [-1, -0.82, -0.4, 0, 0.4, 0.82, 1].map((k) => [k * p.hw, 0.014]), (d, s) => [d / 11, s / 11]);
    const geo = g.build(), col = new Float32Array(geo.attributes.position.count * 4);
    for (let i = 0; i < col.length / 4; i++) { const r = Math.floor(i / 7), k = i % 7, e = Math.min(r, n - r) / 5; col.set([1, 1, 1, clamp01(e) * (k === 0 || k === 6 ? 0 : 1)], i * 4); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
    add(geo, m, { order: 1 });
  }
}

function ramps(track: Track, theme: Theme, add: Adder) {
  const top = new THREE.MeshStandardMaterial({ map: T.chevronTexture(), roughness: 0.5, side: THREE.DoubleSide });
  if (theme.night) { top.emissiveMap = top.map; top.emissive.set(0xffffff); top.emissiveIntensity = 0.55; }
  const side = new THREE.MeshStandardMaterial({ color: theme.night ? 0x222634 : 0x8d8f94, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide });
  for (const r of track.ramps) {
    const p = track.paths[r.path], W = p.wall - 0.25, n = 16, g = new Geo(), sd = new Geo();
    for (let i = 0; i <= n; i++) {
      const s = p.wrapS(r.s0 + (r.len * i) / n), h = r.h * Math.pow(i / n, 1.35) + 0.02;
      for (let j = 0; j <= 4; j++) { const d = lerp(-W, W, j / 4), q = p.point(s, d); g.vert(q.x, q.y + h, q.z, 0, 1, 0, (i / n) * (r.len / 5), (d + W) / 4); }
      for (const d of [-W, W]) { const q = p.point(s, d); sd.vert(q.x, q.y + h, q.z, 0, 0, 0, 0, 0); sd.vert(q.x, q.y - 0.3, q.z, 0, 0, 0, 0, 0); }
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 4; j++) { const a = i * 5 + j; g.i.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
      const a = i * 4; sd.i.push(a, a + 1, a + 4, a + 1, a + 5, a + 4, a + 2, a + 6, a + 3, a + 3, a + 6, a + 7);
    }
    const e = sd.count; for (const d of [-W, W]) { const q = p.point(p.wrapS(r.s0 + r.len), d); sd.vert(q.x, q.y + r.h, q.z, 0, 0, 0, 0, 0); sd.vert(q.x, q.y - 0.3, q.z, 0, 0, 0, 0, 0); }
    sd.i.push(e, e + 1, e + 2, e + 1, e + 3, e + 2);
    add(g.build(true), top, { cast: true, refl: theme.night }); add(sd.build(true), side, { cast: true });
  }
}

function pads(track: Track, scene: THREE.Scene, up: Updater[]) {
  const tex = T.padTexture().clone(); tex.repeat.set(1, 2);
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.9, 1.9, 1.9), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const g = new Geo();
  for (const a of track.pads) {
    const p = track.paths[a.path];
    for (let i = 0; i < 4; i++) {
      const o = g.count;
      for (const [ds, v] of [[i, i / 4], [i + 1, (i + 1) / 4]]) for (const d of [-1.9, 1.9]) { const q = p.point(p.wrapS(a.s - 3.2 + ds * 1.6), a.d + d); g.vert(q.x, q.y + 0.03, q.z, 0, 1, 0, d < 0 ? 0 : 1, v); }
      g.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
  }
  const m = new THREE.Mesh(g.build(), mat); m.renderOrder = 2; m.layers.enable(REFLECT_LAYER); scene.add(m);
  up.push((_, t) => { tex.offset.y = -((t * 1.6) % 1); mat.color.setScalar(1.6 + Math.sin(t * 6) * 0.5); });
}

function terrain(track: Track, theme: Theme, q: Quality, add: Adder) {
  const t = track.terrain, C = Terrain.CELL, id = track.def.id;
  const mat = new THREE.MeshStandardMaterial({ map: T.groundTexture(theme.groundTex), roughness: theme.wet ? 0.5 : 0.96, vertexColors: true });
  const cliff = T.cliffTexture(theme.cliff), beach = T.groundTexture('beach');
  mat.onBeforeCompile = (s) => {
    s.uniforms.cliffTex = { value: cliff }; s.uniforms.beachTex = { value: beach }; s.uniforms.beachOn = { value: id === 'coast' ? 1 : 0 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vWN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN; uniform sampler2D cliffTex; uniform sampler2D beachTex; uniform float beachOn;')
      .replace('#include <map_fragment>', /* glsl */ `
      vec3 gN = normalize(vWN);
      vec3 gA = texture2D(map, vW.xz / 9.).rgb, gB = texture2D(map, vW.zx / 41.).rgb;
      vec3 gr = gA * (.45 + gB * .75);
      if (beachOn > .5) gr = mix(gr, texture2D(beachTex, vW.xz / 8.).rgb, smoothstep(1.6, -.6, vW.y + gB.g * 1.4 - .7));
      vec3 bl = pow(abs(gN), vec3(3.)); bl.y = 0.; bl /= bl.x + bl.z + 1e-4;
      vec3 cl = texture2D(cliffTex, vW.zy / vec2(26., 30.)).rgb * bl.x + texture2D(cliffTex, vW.xy / vec2(26., 30.)).rgb * bl.z;
      diffuseColor.rgb *= mix(gr, cl, smoothstep(.86, .68, gN.y));`);
  };
  // In Blöcke teilen, damit abseits liegendes Gelände nicht gezeichnet wird
  const B = 24;
  const h = (i: number, j: number) => t.h[clamp(j, 0, t.nz - 1) * t.nx + clamp(i, 0, t.nx - 1)];
  for (let bj = 0; bj < t.nz - 1; bj += B) for (let bi = 0; bi < t.nx - 1; bi += B) {
    const w = Math.min(B, t.nx - 1 - bi), d = Math.min(B, t.nz - 1 - bj), g = new Geo(), col = new THREE.Color();
    for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++) {
      const gi = bi + i, gj = bj + j, y = h(gi, gj), nx = h(gi - 1, gj) - h(gi + 1, gj), nz = h(gi, gj - 1) - h(gi, gj + 1), l = Math.hypot(nx, 2 * C, nz);
      // Umgebungsverdeckung aus der lokalen Mulde
      const ao = clamp(1 - Math.max(0, (h(gi - 2, gj) + h(gi + 2, gj) + h(gi, gj - 2) + h(gi, gj + 2)) / 4 - y) * 0.035, 0.6, 1);
      col.setScalar(ao);
      g.vert(t.x0 + gi * C, y, t.z0 + gj * C, nx / l, (2 * C) / l, nz / l, 0, 0, col);
    }
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i; g.i.push(a, a + w + 1, a + 1, a + 1, a + w + 1, a + w + 2); }
    add(g.build(), mat, { cast: q.level === 2 && id === 'canyon' });
  }
  if (theme.weather === 'snow') mat.roughness = 0.8;
  void smoothstep;
}

function startLine(track: Track, theme: Theme, add: Adder) {
  const p = track.main, g = new Geo();
  strip(g, p, (r) => p.wrapS(-1 + r), 0, 2, [-1, -0.5, 0, 0.5, 1].map((k) => [k * p.hw * 0.955, 0.016]), (d, s) => [d / 6, ((s + 5) % track.length) / 2]);
  add(g.build(), new THREE.MeshStandardMaterial({ map: T.checkerTexture(), roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), { order: 1 });
  // Startplätze
  const s = new Geo();
  for (let i = 0; i < 8; i++) {
    const q0 = track.length - 9 - i * 6.5 + 2.7, d = i % 2 ? 3.4 : -3.4;
    for (const [a, b, c, e] of [[-1.3, 1.3, 0, 0.16], [-1.3, -1.14, -1.2, 0], [1.14, 1.3, -1.2, 0]]) {
      const o = s.count; for (const [dd, ss] of [[a, c], [b, c], [a, e], [b, e]]) { const w = p.point(p.wrapS(q0 + ss), d + dd); s.vert(w.x, w.y + 0.018, w.z, 0, 1, 0, 0, 0); } s.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
  }
  add(s.build(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), { order: 1 });
  void theme;
}
