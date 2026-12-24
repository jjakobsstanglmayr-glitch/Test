import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { BodyInput } from '../../shared/body.ts';
import type { Look } from '../../shared/look.ts';
import { Animator } from './Animator.ts';
import { CharacterView } from './CharacterView.ts';
import { CLIPS } from './clips.ts';
import { Face, type Emotion } from './Face.ts';
import type { HumanData } from './HumanData.ts';
import { isDrinkProp, makeProp } from './props.ts';
import { BED_TOP, Room, SEAT_TOP, SPOTS, type Spot } from './Room.ts';

export type View = 'full' | 'upper' | 'face' | 'side' | 'back';
/** Ein Schritt im Ablauf: hingehen, Bewegung abspielen, Requisit halten */
export interface Step { clip: string; spot?: Spot; seconds?: number; prop?: string; tint?: string; spin?: boolean; done?: () => void }

export class Stage {
  readonly renderer: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
  readonly controls: OrbitControls; readonly room = new Room(); readonly char: CharacterView; readonly anim: Animator; readonly face = new Face();
  /** Dauerhaltung, zu der nach Aktionen zurückgekehrt wird */
  base: { clip: string; spot?: Spot } = { clip: 'idle' };
  hour = 14; onFrame?: (dt: number) => void;
  private queue: Step[] = []; private step: Step | null = null; private stepT = 0; private place = new THREE.Vector3(); private ry = 0; private holder = new THREE.Group();
  private held: THREE.Object3D | null = null; private clock = new THREE.Timer(); private camGoal: { pos: THREE.Vector3; tgt: THREE.Vector3 } | null = null; private raf = 0; private alive = true; private ro: ResizeObserver; private turntable = 0; private follow = new THREE.Vector3(); private look!: Look; private age = 26;

  constructor(private host: HTMLElement, data: HumanData, quality: 'low' | 'high' = 'high') {
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true }));
    r.setPixelRatio(quality === 'high' ? Math.min(devicePixelRatio, 2) : 1); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; host.appendChild(r.domElement);
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.background = new THREE.Color('#1c1b1a');
    if (quality === 'low') this.room.key.shadow.mapSize.set(1024, 1024);
    this.char = new CharacterView(data); this.anim = new Animator(this.char); this.scene.add(this.room.group, this.holder); this.holder.add(this.char.group);
    this.controls = new OrbitControls(this.camera, r.domElement); this.controls.enableDamping = true; this.controls.dampingFactor = 0.08; this.controls.minDistance = 0.35; this.controls.maxDistance = 4.6; this.controls.maxPolarAngle = Math.PI * 0.56; this.controls.enablePan = true;
    this.controls.addEventListener('start', () => (this.camGoal = null));
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize();
  }
  resize() { const { clientWidth: w, clientHeight: h } = this.host; if (!w || !h) return; this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.fov = w / h < 0.8 ? 38 : 30; this.camera.updateProjectionMatrix(); }
  setLook(l: Look, age: number) { this.look = l; this.age = age; this.char.setLook(l, age); }
  setBody(b: BodyInput, immediate = false) { if (b.ageYears !== this.age && this.look) this.setLook(this.look, b.ageYears); this.char.setBody(b, immediate); }

  setView(v: View, immediate = false) {
    this.char.update(0); const s = this.char.model.scale, m = this.char.metrics, H = m.height * s, eye = (m.eyeY - m.groundY) * s, wide = Math.max(1, (m.widthMax * s) / 0.24), p = this.follow, lying = this.anim.clip === 'sleep' || this.anim.clip === 'passout';
    const asp = Math.min(1, this.camera.aspect * 1.25), f = (x: number) => x / asp;
    let tgt = new THREE.Vector3(p.x, H * 0.49, p.z), off = new THREE.Vector3(0.35, 0.22, f(H * 2.5) * Math.max(1, wide * 0.62));
    if (v === 'upper') { tgt.y = H * 0.76; off = new THREE.Vector3(0.22, 0.05, f(1.35) * Math.max(1, wide * 0.7)); }
    if (v === 'face') { tgt.y = eye - 0.03; off = new THREE.Vector3(0.1, 0.02, f(0.72)); }
    if (v === 'side') off = new THREE.Vector3(f(H * 1.8) * Math.max(1, wide * 0.62), 0.15, 0.3);
    if (v === 'back') off = new THREE.Vector3(-0.3, 0.2, -f(H * 1.25));
    if (lying) { const y = (this.anim.clip === 'sleep' ? BED_TOP : 0) + 0.15; tgt = new THREE.Vector3(p.x, y, p.z - H * (v === 'face' ? 0.9 : 0.55)); off = v === 'face' ? new THREE.Vector3(0.45, 0.65, 0.35) : new THREE.Vector3(1.9, 1.35, 1.3); }
    else off.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.ry);
    if (immediate) { this.controls.target.copy(tgt); this.camera.position.copy(tgt).add(off); this.controls.update(); } else this.camGoal = { tgt, pos: tgt.clone().add(off) };
  }
  rotateCharacter(rad: number) { this.turntable += rad; }

  /** Ablauf ersetzen; Unterbrochene Schritte melden sich trotzdem als erledigt */
  perform(steps: Step[]) { const old = [this.step, ...this.queue]; this.step = null; this.queue = [...steps]; for (const s of old) s?.done?.(); this.next(); }
  enqueue(...s: Step[]) { for (const x of s) if (this.queue.filter((q) => q.clip === x.clip).length < 2) this.queue.push(x); else x.done?.(); // viele gleiche Aktionen nicht endlos abspielen
    if (!this.step) this.next(); }
  get busy() { return !!this.step; }
  setBase(clip: string, spot?: Spot, immediate = false) {
    if (this.base.clip === clip && this.base.spot === spot) return; if (/sleep|passout/.test(this.base.clip + clip)) this.reframe = 2.2; this.base = { clip, spot };
    if (immediate) { this.goTo(spot ?? 'center'); this.anim.play(clip, 0.01); } else if (!this.step) this.next();
  }
  emote(e: Emotion, intensity = 1) { this.face.emotion = e; this.face.intensity = intensity; }
  private goTo(s: Spot) { const p = SPOTS[s]; this.place.set(p.x, 0, p.z); this.ry = p.ry; this.follow.copy(this.place); }
  private get spotGoal() { const s = this.step?.spot ?? (this.step ? undefined : this.base.spot ?? (this.base.clip === 'passout' ? undefined : 'center')); return s ? SPOTS[s] : null; }
  private next() { this.step = this.queue.shift() ?? null; this.stepT = 0; this.arrived = false; this.started = false; }
  /** nach Hinlegen/Aufstehen den Bildausschnitt neu wählen */
  private reframe = 0; private arrived = false; private started = false;

  private hold(name?: string, tint?: string) {
    if (this.held?.userData.key === (name ?? '') + tint) return; this.held?.removeFromParent(); this.held = null; this.prop = null; if (!name) return;
    const g = new THREE.Group(), make = (side: 'l' | 'r') => { const p = makeProp(name, tint), R = this.char.rest, hand = this.char.bones[`hand_${side}`], S = side === 'l' ? 1 : -1; p.scale.setScalar(1 / this.char.model.scale);
      const dir = R[`middle_01_${side}`].clone().sub(R[`hand_${side}`]), across = R[`index_01_${side}`].clone().sub(R[`pinky_01_${side}`]).normalize(), palm = new THREE.Vector3().crossVectors(dir.clone().normalize(), across).multiplyScalar(S);
      p.position.copy(dir).multiplyScalar(0.98).addScaledVector(palm, 0.38); const up = across, z = new THREE.Vector3().crossVectors(palm, up).cross(up).negate(); p.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, z), up, z)); hand.add(p); return p; };
    const parts = name === 'dumbbell' ? [make('l'), make('r')] : [make('r')]; this.held = Object.assign(g, { removeFromParent: () => { for (const p of parts) p.removeFromParent(); return g; } }); g.userData.key = name + tint; if (parts.length === 1) this.prop = { o: parts[0], drink: isDrinkProp(name) }; if (name && isDrinkProp(name)) this.face.chewing = false;
  }

  private prop: { o: THREE.Object3D; drink: boolean } | null = null;
  /** Gläser bleiben aufrecht und kippen erst am Mund, Essen zeigt zum Mund */
  private orientProp() {
    const p = this.prop; if (!p?.o.parent) return; const w = this.anim.mouthW, tilt = p.drink ? -0.12 - 0.95 * w ** 3 : -0.35 - 0.95 * w;
    const q = this.holder.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, p.drink ? 0 : 0.25, 0))); p.o.quaternion.copy(p.o.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));
  }

  private direct(dt: number) {
    const st = this.step, goal = this.spotGoal, want = st?.clip ?? this.base.clip; let walking = false; const lyingNow = ['sleep', 'passout', 'sit'].includes(this.anim.clip) && this.anim.clip !== want;
    if (goal && !this.arrived) {
      const d = new THREE.Vector3(goal.x - this.place.x, 0, goal.z - this.place.z), dist = d.length();
      if (dist > 0.06) {
        if (lyingNow) { this.anim.play('idle', 1.1); } else if (this.anim.clip !== 'idle' || this.anim.clipTime > (this.anim.clipTime < 1 ? 0.9 : 0)) {
          walking = true; const dr = this.anim.feel.drunk, sp = 0.95 * (1 - 0.45 * dr) * (0.65 + 0.35 * this.anim.feel.energy), yaw = Math.atan2(d.x, d.z) + Math.sin(this.anim.walkPhase * 0.6) * 0.55 * dr; let e = Math.atan2(Math.sin(yaw - this.ry), Math.cos(yaw - this.ry)); this.ry += THREE.MathUtils.clamp(e, -3.2 * dt, 3.2 * dt); e = Math.abs(e);
          const v = Math.min(sp, dist * 3) * Math.max(0, 1 - e * 1.2); this.place.x += Math.sin(this.ry) * v * dt; this.place.z += Math.cos(this.ry) * v * dt; if (e > 1 || dist < 0.35) { this.place.addScaledVector(d, Math.min(1, dt * 1.6)); }
          this.anim.walkSpeed = 0.35 + 0.65 * Math.min(1, v / 0.9); this.anim.walkPhase += dt * (2.2 + 4.2 * v / 0.95); this.anim.play('walk', 0.35);
        }
      } else { let e = goal.ry - this.ry; e = Math.atan2(Math.sin(e), Math.cos(e)); this.ry += THREE.MathUtils.clamp(e, -3 * dt, 3 * dt); if (Math.abs(e) < 0.03) this.arrived = true; else { walking = true; this.anim.walkSpeed = 0.15; this.anim.walkPhase += dt * 5; } }
    }
    if (st) {
      if (!goal || this.arrived) {
        if (!this.started) { this.anim.play(st.clip); this.started = true; } this.stepT += dt; this.hold(st.prop, st.tint); if (st.spin) this.ry += dt * (Math.PI * 2 / (st.seconds ?? 6)); this.face.chewing = st.clip === 'eat' && this.stepT % 3.6 > 1.5;
        if (this.stepT > (st.seconds ?? Math.min(CLIPS[st.clip]?.dur ?? 3, 20))) { this.face.chewing = false; this.hold(); const d = st.done; this.next(); d?.(); }
      } else this.hold();
    } else if (!walking && (!goal || this.arrived)) this.anim.play(this.base.clip, /sleep|passout|sit/.test(this.base.clip) || lyingNow ? 1.3 : 0.6);
    this.room.gym.visible = goal === SPOTS.mat;
    if (this.turntable) { const k = this.turntable * Math.min(1, dt * 8); this.ry += k; this.turntable -= k; if (Math.abs(this.turntable) < 1e-3) this.turntable = 0; }
  }

  tick(dt: number) {
    this.onFrame?.(dt); this.direct(dt); if (this.reframe > 0 && (this.reframe -= dt) <= 0) this.setView('full'); const s = this.char.model.scale;
    this.anim.bedY = BED_TOP / s; this.anim.seatY = (SEAT_TOP) / s - (this.char.rest.pelvis.y - this.char.metrics.groundY) + 1.0;
    this.char.update(dt); this.holder.position.copy(this.place); this.holder.rotation.y = this.ry; this.holder.updateMatrixWorld(true);
    this.anim.lookAt.copy(this.camera.position); this.anim.talking = this.face.speaking ? 1 : 0; this.anim.update(dt, this.char.group); this.orientProp();
    this.face.drunk = this.anim.feel.drunk; this.face.tired = this.anim.feel.tired; this.face.asleep = this.anim.clip === 'sleep' || this.anim.clip === 'passout'; this.face.gazeYaw = this.anim.eyeYaw; this.face.gazePitch = this.anim.eyePitch; this.face.update(dt, this.char.face);
    const env = this.room.setTime(this.hour, this.follow); this.scene.environmentIntensity = env;
    // Kamera folgt weich dem Standort
    const f = this.place.clone().sub(this.follow).multiplyScalar(Math.min(1, dt * 4)); this.follow.add(f); this.controls.target.add(f); this.camera.position.add(f);
    if (this.camGoal) { const k = 1 - Math.exp(-dt * 4.5); this.camGoal.pos.add(f); this.camGoal.tgt.add(f); this.controls.target.lerp(this.camGoal.tgt, k); this.camera.position.lerp(this.camGoal.pos, k); if (this.camera.position.distanceTo(this.camGoal.pos) < 0.004) this.camGoal = null; }
    this.controls.update(); this.camera.position.y = Math.max(0.12, this.camera.position.y);
  }
  render() { this.renderer.render(this.scene, this.camera); }
  start() { const loop = (t: number) => { if (!this.alive) return; this.raf = requestAnimationFrame(loop); this.clock.update(t); this.tick(Math.min(0.06, this.clock.getDelta())); this.render(); }; this.raf = requestAnimationFrame(loop); }
  dispose() { this.alive = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.controls.dispose(); this.renderer.dispose(); this.renderer.domElement.remove(); }
}
