import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, clamp01, damp, lerp, smoothstep, wrapAngle } from '../core/math';
import type { Race, RaceEvent } from '../sim/race';
import type { Vehicle } from '../sim/vehicle';
import { CarModel } from './carModel';
import { Particles, Rings, Skids, weather } from './effects';
import type { GameRenderer } from './renderer';
import * as T from './textures';
import { REFLECT_LAYER, type World } from './world';

const C = (h: number, k = 1) => new THREE.Color(h).multiplyScalar(k);
const FIRE = C(0xff7a20, 1.7), BLUE = C(0x3ab8ff, 3), SPARK = C(0xffb850, 3), SMOKE = C(0xe8e8ec), DARK = C(0x3a3634), CYAN = C(0x55e8ff, 2.5), PURPLE = C(0xb070ff, 3), GOLD = C(0xffd040, 2.5);

interface CarView { v: Vehicle; m: CarModel; blob: THREE.Mesh; flame: THREE.Mesh[]; shield: THREE.Mesh; lean: number; dive: number; heave: number; hv: number; spinMax: number; acc: number }

export class RaceView {
  readonly cam = new THREE.PerspectiveCamera(62, 1, 0.35, 2000);
  private cars: CarView[] = [];
  private smoke: Particles; private glow: Particles; private skids: Skids; private rings = new Rings();
  private weather: ReturnType<typeof weather> | null = null;
  private boxCore: THREE.InstancedMesh | null = null; private boxShell: THREE.InstancedMesh | null = null; private halo: THREE.InstancedMesh | null = null;
  private objs = new Map<object, THREE.Object3D>(); private protos: Record<string, () => THREE.Object3D>;
  private head: THREE.SpotLight | null = null; private flash: THREE.PointLight; private flashT = 0;
  private camYaw: number; private camY: number; private shake = 0; private fov = 62; private t = 0; private boostBlur = 0; private cx = 0; private cz = 0;
  private group = new THREE.Group(); private dustC: THREE.Color;
  private disposables: { dispose(): void }[] = [];

  constructor(readonly race: Race, readonly world: World, readonly r: GameRenderer) {
    const q = r.quality, th = world.theme, fog = world.scene.fog as THREE.Fog, s = world.scene;
    this.cam.far = q.far * 1.15; this.dustC = C(th.dust);
    this.smoke = new Particles(q.particles, false, fog.color, fog.near, fog.far); this.glow = new Particles(q.particles, true, fog.color, fog.near, fog.far);
    this.skids = new Skids(q.level === 0 ? 700 : 1800, th.weather === 'snow' ? 0x3a4654 : 0x08080a);
    this.group.add(this.smoke.mesh, this.glow.mesh, this.skids.mesh, this.rings.group);
    if (th.weather !== 'none') { const n = { snow: 1500, rain: 1400, dust: 260 }[th.weather]; this.weather = weather(th.weather, Math.round(n * q.density)); this.group.add(this.weather.mesh); }
    this.flash = new THREE.PointLight(0xffa050, 0, 45, 1.6); this.group.add(this.flash);
    s.traverse((o) => { if ((o as THREE.Light).isLight) o.layers.enable(REFLECT_LAYER); }); this.flash.layers.enable(REFLECT_LAYER);
    if (th.night && q.level > 0) { this.head = new THREE.SpotLight(0xdfeaff, 120, 75, 0.5, 0.8, 1.5); this.head.layers.enable(REFLECT_LAYER); this.group.add(this.head, this.head.target); }

    const coneG = new THREE.ConeGeometry(0.13, 1, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.5), shG = new THREE.SphereGeometry(1, 28, 18), blobG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const blobM = new THREE.MeshBasicMaterial({ map: T.blobShadow(), color: 0x000000, transparent: true, opacity: q.shadows ? (th.night ? 0.7 : 0.5) : 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10 });
    this.disposables.push(coneG, shG, blobG, blobM);
    for (const v of race.cars) {
      const m = new CarModel(v.spec.id, v.paint, { clearcoat: q.clearcoat, shadows: q.shadows > 0, lights: th.night ? 3.2 : 0.9, detail: v.isPlayer || q.level === 2 ? 1 : 0.5 });
      m.group.rotation.order = 'YXZ'; m.group.traverse((o) => o.layers.enable(REFLECT_LAYER));
      const blob = new THREE.Mesh(blobG, blobM); blob.renderOrder = 4; blob.scale.set(m.shape.wheelR * 0 + 2.55, 1, m.shape.L * 1.18);
      const flame = [-1, 1].map((g) => { const f = new THREE.Mesh(coneG, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 })); f.position.set(g * 0.42, 0.36, -m.shape.L / 2); f.visible = false; m.group.add(f); return f; });
      const shield = new THREE.Mesh(shG, new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 1 } },
        vertexShader: 'varying vec3 n,v,p; void main(){ p=position; vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
        fragmentShader: 'varying vec3 n,v,p; uniform float t,k; void main(){ float f=pow(1.-abs(dot(n,v)),2.4); float h=smoothstep(.9,1.,sin(p.y*22.-t*5.)); gl_FragColor=vec4(vec3(.25,.75,1.)*(f*1.1+h*.1+.015),k); }' }));
      shield.scale.set(1.75, 1.35, m.shape.L * 0.6); shield.position.y = 0.6; shield.visible = false; shield.layers.enable(REFLECT_LAYER); m.group.add(shield);
      this.group.add(m.group, blob); this.cars.push({ v, m, blob, flame, shield, lean: 0, dive: 0, heave: 0, hv: 0, spinMax: 1, acc: 0 });
    }
    this.buildBoxes(); this.protos = this.buildProtos();
    s.add(this.group);
    const p = race.player; this.camYaw = p.yaw; this.camY = p.y; this.cx = p.x; this.cz = p.z;
  }

  private buildBoxes() {
    const b = this.race.items.boxes; if (!b.length) return;
    const [c, g] = T.canvas(128, 128), gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, '#3ad0ff'); gr.addColorStop(0.5, '#7a4bff'); gr.addColorStop(1, '#ff4fb0'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeRect(4, 4, 120, 120); g.fillStyle = '#fff'; g.font = '800 104px "Barlow Condensed", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 70);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const core = new RoundedBoxGeometry(1.25, 1.25, 1.25, 2, 0.16);
    const mc = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: this.world.theme.night ? 1.5 : 0.85, roughness: 0.12, metalness: 0.2 });
    this.boxCore = new THREE.InstancedMesh(core, mc, b.length); this.boxCore.castShadow = this.r.quality.shadows > 0;
    this.halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map: T.softDot(), color: C(0x5a7dff, 0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), b.length);
    for (const m of [this.boxCore, this.halo]) { m.frustumCulled = false; m.layers.enable(REFLECT_LAYER); this.group.add(m); }
    this.disposables.push(tex); void this.boxShell;
  }

  private buildProtos(): Record<string, () => THREE.Object3D> {
    const std = (h: number, r = 0.4, m = 0.3, e = 0) => new THREE.MeshStandardMaterial({ color: h, roughness: r, metalness: m, emissive: e, emissiveIntensity: e ? 2.4 : 0 });
    const red = std(0xd8201c, 0.25, 0.3), wht = std(0xf2f2f2), blk = std(0x15161a, 0.3, 0.5), fuse = std(0xffa030, 0.5, 0, 0xff7a10);
    const body = new THREE.CapsuleGeometry(0.2, 0.9, 6, 14).rotateX(Math.PI / 2), nose = new THREE.ConeGeometry(0.21, 0.5, 14).rotateX(Math.PI / 2).translate(0, 0, 0.8), fin = mergeGeometries([0, 1, 2, 3].map((i) => new THREE.BoxGeometry(0.04, 0.34, 0.36).translate(0, 0.28, -0.5).rotateZ((i * Math.PI) / 2)))!;
    const ball = new THREE.SphereGeometry(0.5, 22, 16), cap = new THREE.CylinderGeometry(0.15, 0.17, 0.2, 12).translate(0, 0.52, 0), sp = new THREE.SphereGeometry(0.1, 8, 6).translate(0.06, 0.72, 0);
    const oilG = new THREE.CircleGeometry(2.4, 40).rotateX(-Math.PI / 2), P = oilG.attributes.position; for (let i = 1; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), k = 0.82 + 0.13 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 7); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
    const oilM = new THREE.MeshPhysicalMaterial({ color: 0x050308, roughness: 0.05, metalness: 0.6, iridescence: 1, iridescenceIOR: 1.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -9 });
    this.disposables.push(red, wht, blk, fuse, body, nose, fin, ball, cap, sp, oilG, oilM);
    const G = (...m: [THREE.BufferGeometry, THREE.Material][]) => { const g = new THREE.Group(); for (const [a, b] of m) { const e = new THREE.Mesh(a, b); e.castShadow = this.r.quality.shadows > 0 && b !== oilM; e.layers.enable(REFLECT_LAYER); g.add(e); } return g; };
    return { rocket: () => G([body, wht], [nose, red], [fin, red]), bomb: () => G([ball, blk], [cap, wht], [sp, fuse]), oil: () => G([oilG, oilM]) };
  }

  /** Ereignis der Simulation in Effekte übersetzen. */
  event(e: RaceEvent) {
    const G = this.glow, S = this.smoke, rnd = (k: number) => (Math.random() - 0.5) * k, low = this.r.quality.level === 0 ? 0.5 : 1;
    switch (e.type) {
      case 'explosion': {
        const n = Math.round((e.r > 5 ? 36 : 18) * low);
        for (let i = 0; i < n; i++) G.emit(e.x, e.y + 0.4, e.z, rnd(26), Math.random() * 13, rnd(26), 0.35 + Math.random() * 0.4, 1.4, 4.2, i % 3 ? FIRE : SPARK, 0.8, 4, 3);
        for (let i = 0; i < n / 2; i++) S.emit(e.x + rnd(3), e.y + 0.6, e.z + rnd(3), rnd(9), 2 + Math.random() * 6, rnd(9), 0.9 + Math.random() * 0.8, 1.6, 6, DARK, 0.55, -1, 1.8);
        this.rings.spawn(e.x, e.y, e.z, e.r * 1.15, 0.45, FIRE); this.flash.position.set(e.x, e.y + 2, e.z); this.flash.color.set(0xffa050); this.flashT = 1; this.near(e.x, e.z, 0.9); break;
      }
      case 'hit': for (let i = 0; i < 14 * low; i++) G.emit(e.car.x, e.car.y + 1, e.car.z, rnd(12), 3 + Math.random() * 6, rnd(12), 0.7, 0.5, 0.15, GOLD, 1, 14, 0.8); if (e.car.isPlayer) this.shake = Math.max(this.shake, 1); break;
      case 'block': for (let i = 0; i < 24 * low; i++) G.emit(e.car.x + rnd(2), e.car.y + 0.8 + rnd(1), e.car.z + rnd(3), rnd(16), rnd(12) + 3, rnd(16), 0.5, 0.7, 0.1, CYAN, 1, 5, 1); break;
      case 'pickup': for (let i = 0; i < 18 * low; i++) G.emit(e.x, e.y, e.z, rnd(15) + e.car.vx * 0.5, rnd(9) + 3, rnd(15) + e.car.vz * 0.5, 0.45, 0.65, 0.1, i % 2 ? CYAN : PURPLE, 1, 8, 1.5); break;
      case 'use': if (e.item === 'shock') { for (const k of [1, 0.8, 0.6]) this.rings.spawn(e.car.x, e.car.y, e.car.z, 25 * k, 0.55, PURPLE); this.flash.position.set(e.car.x, e.car.y + 2, e.car.z); this.flash.color.set(0xa060ff); this.flashT = 0.8; this.near(e.car.x, e.car.z, 0.5); } break;
      case 'car': {
        const c = e.car;
        if (e.what === 'wall' || e.what === 'obstacle') { const sd = Math.sign(c.loc.d) || 1, rx = -Math.cos(c.yaw) * sd, rz = Math.sin(c.yaw) * sd; for (let i = 0; i < clamp(e.v * 1.3, 3, 20) * low; i++) G.emit(c.x + rx + rnd(1), c.y + 0.4 + Math.random() * 0.4, c.z + rz + rnd(2), c.vx * 0.5 + rnd(7), 1 + Math.random() * 5, c.vz * 0.5 + rnd(7), 0.3 + Math.random() * 0.35, 0.2, 0.05, SPARK, 1, 15, 0.4); if (c.isPlayer) this.shake = Math.max(this.shake, clamp01(e.v / 22)); }
        if (e.what === 'land') { const k = clamp(e.v / 9, 0, 1.4); for (let i = 0; i < 12 * k * low; i++) S.emit(c.x + rnd(2.4), c.y + 0.2, c.z + rnd(4), c.vx * 0.4 + rnd(7), Math.random() * 1.8, c.vz * 0.4 + rnd(7), 0.7, 0.7, 2.8, this.dustC, 0.4, 0, 2); const q = this.cars[c.index]; q.hv -= clamp(e.v * 0.16, 0, 2.2); if (c.isPlayer) this.shake = Math.max(this.shake, k * 0.35); }
        break;
      }
      case 'bump': { const x = (e.car.x + e.other.x) / 2, z = (e.car.z + e.other.z) / 2; for (let i = 0; i < clamp(e.v, 2, 10) * low; i++) G.emit(x, e.car.y + 0.5, z, e.car.vx * 0.6 + rnd(8), 1 + Math.random() * 4, e.car.vz * 0.6 + rnd(8), 0.3, 0.17, 0.05, SPARK, 1, 14, 0.4); if (e.car.isPlayer || e.other.isPlayer) this.shake = Math.max(this.shake, clamp01(e.v / 30)); break; }
    }
  }
  private near(x: number, z: number, k: number) { const d = Math.hypot(x - this.race.player.x, z - this.race.player.z); this.shake = Math.max(this.shake, k * clamp01(1 - d / 45)); }

  update(dt: number, alpha: number) {
    this.t += dt; const th = this.world.theme, q = this.r.quality, pl = this.race.player;
    for (const c of this.cars) {
      const v = c.v, x = lerp(v.px, v.x, alpha), y = lerp(v.py, v.y, alpha), z = lerp(v.pz, v.z, alpha), yaw = v.pyaw + wrapAngle(v.yaw - v.pyaw) * alpha, vf = v.vf;
      const far = Math.hypot(x - this.cam.position.x, z - this.cam.position.z);
      // Aufbau: Wanken, Nicken, Federn
      c.lean = damp(c.lean, clamp(v.yawRate * vf * 0.0021 + v.slip * 0.07, -0.1, 0.1), 8, dt); c.dive = damp(c.dive, clamp(-v.accelFeel * 0.0019, -0.045, 0.06), 8, dt);
      const bump = v.grounded && v.speed > 5 ? (v.onOffroad > 0.3 ? 0.35 : 0.06) * Math.sin(this.t * 41 + v.index * 3) * Math.sin(this.t * 23) : 0;
      c.hv += (-c.heave * 190 - c.hv * 15 + bump * 40 + (v.grounded ? 0 : 7)) * Math.min(dt, 0.033); c.heave = clamp(c.heave + c.hv * Math.min(dt, 0.033), -0.13, 0.1);
      if (v.spinT > c.spinMax || v.spinT <= 0) c.spinMax = Math.max(0.01, v.spinT); const sp = v.spinT > 0 ? 1 - v.spinT / c.spinMax : 0, turn = c.spinMax > 0.9 ? 4 : 2;
      const spin = v.spinT > 0 ? v.spinDir * turn * Math.PI * (1 - (1 - sp) ** 2) : 0;
      const g = c.m.group; g.position.set(x, y, z); g.rotation.set(-v.pitch, yaw + spin, -v.roll); g.visible = !(v.ghostT > 0 && Math.sin(this.t * 34) > 0.35);
      c.m.animate(-v.steer * 0.44 + (v.drifting ? v.drifting * 0.35 : 0), vf * dt, c.lean, c.dive, c.heave);
      const braking = v.input.brake > 0.1 && vf > 1; c.m.tailMat.emissiveIntensity = braking ? 5 : th.night ? 1.7 : 0.7;
      c.blob.position.set(x, y + 0.035 - (v.grounded ? 0 : Math.max(0, y - this.race.track.height(v.loc.path, v.loc.s, v.loc.d, x, z))), z); c.blob.rotation.order = 'YXZ'; c.blob.rotation.set(-v.pitch, yaw + spin, -v.roll); c.blob.visible = far < 120;
      const boost = v.boosting; for (const f of c.flame) { f.visible = boost; if (boost) { const k = 0.8 + Math.random() * 0.8; f.scale.set(1 + Math.random() * 0.4, 1 + Math.random() * 0.4, k * 1.7); (f.material as THREE.MeshBasicMaterial).color.copy(v.boostT > 0 ? BLUE : FIRE); } }
      c.shield.visible = v.shieldT > 0; if (c.shield.visible) { const u = (c.shield.material as THREE.ShaderMaterial).uniforms; u.t.value = this.t; u.k.value = v.shieldT < 1.6 ? 0.5 + 0.5 * Math.sin(this.t * 18) : 1; }
      if (far < 110 && dt > 0) this.wheelFx(c, x, y, z, yaw, vf, dt, far);
      else for (let i = 0; i < 4; i++) this.skids.track(v.index + ':' + i, 0, 0, 0, 0, 0, 0);
    }
    this.items(); this.camera(dt, alpha);
    this.smoke.update(dt); this.glow.update(dt); this.rings.update(dt);
    this.flashT = Math.max(0, this.flashT - dt * 3); this.flash.intensity = this.flashT * 320;
    if (this.head) { const s = Math.sin(pl.yaw), c = Math.cos(pl.yaw), p = this.cars[pl.index].m.group.position; this.head.position.set(p.x + s * 1.5, p.y + 1.1, p.z + c * 1.5); this.head.target.position.set(p.x + s * 22, p.y - 0.6 + Math.sin(pl.pitch) * 20, p.z + c * 22); }
    this.weather?.update(this.t, this.cam.position, new THREE.Vector3(pl.vx, 0, pl.vz));
    const sun = this.world.sun; if (q.shadows) { // Schattenkamera vor das Auto legen und auf Texel einrasten
      const tx = pl.x + Math.sin(this.camYaw) * 26, tz = pl.z + Math.cos(this.camYaw) * 26, g = (2 * (sun.shadow.camera as THREE.OrthographicCamera).right) / q.shadows, d = new THREE.Vector3(...th.sunDir).normalize();
      const r = new THREE.Vector3(0, 1, 0).cross(d).normalize(), u = d.clone().cross(r), p = new THREE.Vector3(tx, pl.y, tz), a = Math.round(p.dot(r) / g) * g, b = Math.round(p.dot(u) / g) * g, e = p.dot(d);
      p.set(0, 0, 0).addScaledVector(r, a).addScaledVector(u, b).addScaledVector(d, e); sun.target.position.copy(p); sun.position.copy(p).addScaledVector(d, 150);
    }
    this.world.update(dt, this.t, this.cam);
  }

  private wheelFx(c: CarView, x: number, y: number, z: number, yaw: number, vf: number, dt: number, far: number) {
    const v = c.v, sh = c.m.shape, s = Math.sin(yaw), k = Math.cos(yaw), th = this.world.theme, off = v.onOffroad > 0.3, snow = th.weather === 'snow';
    const slide = v.grounded ? clamp01((Math.abs(v.slip) - 0.1) / 0.3) * clamp01(v.speed / 14) : 0, hard = v.grounded && v.input.brake > 0.5 && vf > 9 ? 0.55 : 0, wheel = v.spinT > 0 && v.grounded ? 0.8 : 0, mark = Math.max(slide, hard, wheel, off && v.speed > 4 ? 0.3 : 0);
    const n = c.m.wheels.map((w) => { const a = w.steer.position.x, b = w.steer.position.z; return [x + k * a + s * b, z - s * a + k * b] as const; }), yOff = (i: number) => { const b = c.m.wheels[i].steer.position.z, a = c.m.wheels[i].steer.position.x; return y + Math.sin(v.pitch) * b - Math.sin(v.roll) * a; };
    for (let i = 0; i < 4; i++) { const rear = i > 1; this.skids.track(v.index + ':' + i, n[i][0], yOff(i), n[i][1], -k, s, v.grounded && (rear || hard || wheel) ? mark : 0, sh.wheelW * 0.42); }
    c.acc += dt * (far < 50 ? 1 : 0.5) * (this.r.quality.level === 0 ? 0.5 : 1); const rate = 1 / 38; let guard = 0;
    while (c.acc > rate && guard++ < 3) {
      c.acc -= rate; const i = 2 + (Math.random() < 0.5 ? 0 : 1), wx = n[i][0], wz = n[i][1], wy = yOff(i), r = () => (Math.random() - 0.5) * 2;
      if (v.drifting || slide > 0.45 || wheel || hard) { const col = snow || off ? this.dustC : th.wet ? this.dustC : SMOKE, a = th.wet ? 0.2 : snow ? 0.5 : 0.34; this.smoke.emit(wx, wy + 0.25, wz, v.vx * 0.28 + r() * 1.5, 0.7 + Math.random() * 1.2, v.vz * 0.28 + r() * 1.5, 0.8 + Math.random() * 0.6, 0.7, 3.6, col, a, -0.3, 1.6); }
      else if ((off || snow || th.wet) && v.grounded && v.speed > 10) this.smoke.emit(wx, wy + 0.15, wz, v.vx * 0.35 + r() * 1.6, 0.8 + Math.random() * (th.wet ? 2.4 : 1.6), v.vz * 0.35 + r() * 1.6, 0.5 + Math.random() * 0.5, 0.4, th.wet ? 1.7 : 2.7, this.dustC, off ? 0.42 : th.wet ? 0.13 : 0.2, th.wet ? 4 : 0, 1.8);
      if (v.boosting) this.glow.emit(x - s * (sh.L / 2 + 0.4) + r() * 0.3, y + 0.4, z - k * (sh.L / 2 + 0.4) + r() * 0.3, v.vx * 0.55 + r(), 0.4 + r() * 0.6, v.vz * 0.55 + r(), 0.32, 0.9, 0.15, v.boostT > 0 ? BLUE : FIRE, 0.75, 0, 2);
      if (v.drifting && v.driftTime > 0.5) this.glow.emit(wx, wy + 0.1, wz, v.vx * 0.4 + r() * 3, 1.5 + Math.random() * 2.5, v.vz * 0.4 + r() * 3, 0.3, 0.16, 0.05, v.meter >= 99 ? BLUE : SPARK, 1, 12, 0.5);
    }
  }

  private items() {
    const it = this.race.items, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    if (this.boxCore) it.boxes.forEach((b, i) => {
      const k = b.timer > 0 ? smoothstep(0.35, 0, b.timer) : 1; p.set(b.x, b.y + 0.25 + Math.sin(this.t * 2.2 + i) * 0.14, b.z); e.set(this.t * 0.7 + i, this.t * 1.2 + i * 0.7, 0); s.setScalar(Math.max(0.0001, k));
      this.boxCore!.setMatrixAt(i, m.compose(p, q.setFromEuler(e), s)); this.halo!.setMatrixAt(i, m.compose(p, this.cam.quaternion, s.multiplyScalar(0.9 + Math.sin(this.t * 4 + i) * 0.1)));
    });
    if (this.boxCore) this.boxCore.instanceMatrix.needsUpdate = this.halo!.instanceMatrix.needsUpdate = true;
    const seen = new Set<object>(), get = (o: object, k: string) => { seen.add(o); let g = this.objs.get(o); if (!g) { g = this.protos[k](); this.objs.set(o, g); this.group.add(g); } return g; };
    for (const r of it.rockets) { const g = get(r, 'rocket'); g.position.set(r.x, r.y, r.z); g.rotation.y = r.yaw; g.rotation.z = this.t * 6; const c = Math.sin(r.yaw), d = Math.cos(r.yaw); this.glow.emit(r.x - c, r.y, r.z - d, -c * 8, 0, -d * 8, 0.22, 0.9, 0.2, FIRE, 0.9, 0, 1); this.smoke.emit(r.x - c * 1.6, r.y, r.z - d * 1.6, 0, 0.5, 0, 0.8, 0.4, 1.7, SMOKE, 0.4, 0, 1); }
    for (const b of it.bombs) { const g = get(b, 'bomb'); g.position.set(b.x, b.y, b.z); g.rotation.x += 0.12; g.scale.setScalar(1 + (b.life < 0.8 ? 0.16 * Math.sin(this.t * 32) : 0)); this.glow.emit(b.x, b.y + 0.7, b.z, 0, 2, 0, 0.2, 0.4, 0.05, SPARK, 1, 0, 1); }
    for (const o of it.oils) { const g = get(o, 'oil'); g.position.set(o.x, o.y + 0.03, o.z); const tr = this.race.track, sl = (tr.height(o.path, tr.paths[o.path].wrapS(o.s + 2), o.d, o.x, o.z) - tr.height(o.path, tr.paths[o.path].wrapS(o.s - 2), o.d, o.x, o.z)) / 4; if (!g.userData.set && o.path === 0) { const t = tr.main.tangent(o.s); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-t.x * sl - t.z * tr.main.at(tr.main.bank, o.s), 1, -t.z * sl + t.x * tr.main.at(tr.main.bank, o.s)).normalize()); g.userData.set = true; } g.scale.setScalar(Math.min(1, o.age * 4 + 0.05) * Math.min(1, o.life)); }
    this.objs.forEach((g, o) => { if (!seen.has(o)) { g.removeFromParent(); this.objs.delete(o); } });
  }

  private camera(dt: number, alpha: number) {
    const R = this.race, v = R.player, g = this.cars[v.index].m.group.position, sp = clamp01(v.speed / 70), cam = this.cam;
    const dirYaw = v.speed > 5 && v.spinT <= 0 ? Math.atan2(v.vx, v.vz) : v.yaw, back = Math.abs(wrapAngle(dirYaw - v.yaw)) > 1.6;
    const yaw = back || v.spinT > 0 ? (v.spinT > 0 ? this.camYaw : v.yaw) : v.yaw + wrapAngle(dirYaw - v.yaw) * 0.55; void alpha;
    this.camYaw = wrapAngle(this.camYaw + wrapAngle(yaw - this.camYaw) * (1 - Math.exp(-7.5 * dt)));
    this.camY = damp(this.camY, g.y, v.grounded ? 16 : 7, dt); if (Math.abs(this.camY - g.y) > 6 || Math.hypot(g.x - this.cx, g.z - this.cz) > 25) { this.camY = g.y; this.camYaw = v.yaw; } this.cx = g.x; this.cz = g.z;
    this.shake = Math.max(0, this.shake - dt * 2.4); const boost = v.boosting && v.spinT <= 0;
    this.boostBlur = damp(this.boostBlur, boost ? 1 : clamp01((sp - 0.86) * 2) * 0.35, 6, dt); this.r.blur = this.boostBlur;
    this.fov = damp(this.fov, 58 + 15 * sp * sp + (boost ? 9 : 0), 4.5, dt);
    let ang = this.camYaw, dist = 6.9 + sp * 1.2 - (boost ? 0.5 : 0), h = 2.55, lookUp = 1.05, ahead = 5;
    if (R.phase === 'countdown') { const k = smoothstep(3.4, 1.4, R.countdown); ang += (1 - k) * 2.5; dist = lerp(7.2, dist, k); h = lerp(1.3, h, k); ahead *= k; lookUp = lerp(0.6, lookUp, k); this.fov = lerp(44, 58, k); }
    if (v.finished) { ang += 2.6 + this.t * 0.16; dist = 7.5; h = 1.9; ahead = 0; lookUp = 0.7; this.fov = 50; }
    const s = Math.sin(ang), c = Math.cos(ang), pitchFix = R.phase === 'countdown' || v.finished ? 0 : Math.tan(v.pitch) * dist * 0.7;
    cam.position.set(g.x - s * dist, this.camY + h - pitchFix, g.z - c * dist);
    const k = this.shake * this.shake * 0.3, t = this.t * 47; cam.position.x += Math.sin(t) * k; cam.position.y += Math.sin(t * 1.3 + 1) * k;
    cam.lookAt(g.x + s * ahead, this.camY + lookUp + Math.tan(v.pitch) * ahead * 0.7, g.z + c * ahead);
    cam.rotateZ(clamp(v.yawRate * sp * 0.035, -0.045, 0.045)); cam.fov = this.fov; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }

  render() {
    const p = this.race.player, th = this.world.theme;
    if (th.wet) { const L = this.race.track.paths[p.loc.path], t = L.tangent(p.loc.s), sl = Math.tan(p.pitch) * (Math.sin(p.yaw) * t.x + Math.cos(p.yaw) * t.z >= 0 ? 1 : -1), b = L.at(L.bank, p.loc.s), n = new THREE.Vector3(-t.x * sl - t.z * b, 1, -t.z * sl + t.x * b).normalize(); const y = p.grounded ? p.y : this.race.track.height(p.loc.path, p.loc.s, p.loc.d, p.x, p.z); this.r.reflect(this.world, this.cam, new THREE.Vector3(p.x, y, p.z), n); }
    this.r.render(this.world.scene, this.cam, th); this.skids.flushed();
  }
  dispose() { this.cars.forEach((c) => c.m.dispose()); this.disposables.forEach((d) => d.dispose()); for (const p of [this.smoke, this.glow]) { p.mesh.geometry.dispose(); (p.mesh.material as THREE.Material).dispose(); } this.skids.mesh.geometry.dispose(); this.group.removeFromParent(); }
}
