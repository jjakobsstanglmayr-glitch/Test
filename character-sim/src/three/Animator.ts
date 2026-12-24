import * as THREE from 'three';
import type { CharacterView } from './CharacterView.ts';
import { CLIPS, KEYS, talkGesture, type ClipCtx, type Ctl } from './clips.ts';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const X = V(1), Y = V(0, 1), Z = V(0, 0, 1), DOWN = V(0, -1);
const rot = (ax: THREE.Vector3, a: number) => Q().setFromAxisAngle(ax, a);
const euler = (x: number, y: number, z: number) => Q().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
function basis(dir: THREE.Vector3, pole: THREE.Vector3) {
  const y = dir.clone().normalize(), z = pole.clone().addScaledVector(y, -pole.dot(y)).normalize(), x = V().crossVectors(y, z);
  return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

export interface BodyFeel { drunk: number; tired: number; sad: number; tense: number; energy: number; full: number }

/** Übersetzt Clips + Zustand (betrunken, müde …) in Knochenrotationen. */
export class Animator {
  feel: BodyFeel = { drunk: 0, tired: 0, sad: 0, tense: 0, energy: 1, full: 0 };
  talking = 0;
  lookAt = V(0, 16, 30);
  /** Blickanteil, den die Augen übernehmen (rad) */
  eyeYaw = 0; eyePitch = 0;
  /** wie weit die rechte Hand am Mund ist (0–1), für Requisiten */
  mouthW = 0;
  walkPhase = 0; walkSpeed = 1;
  bedY = 5.2; seatY = 0;
  private cur = { name: 'idle', t: 0 }; private old = { name: 'idle', t: 0 }; private fade = 1; private fadeDur = 0.5;
  private T = 0; private talkAmp = 0; private c: Required<Ctl>; private hdLook = { x: 0, y: 0 };
  private springs = ['breast_l', 'breast_r', 'belly', 'glute_l', 'glute_r'].map((bone) => ({ bone, off: V(), vel: V(), last: V(), init: false }));
  private hairV = V(); private hairO = V(); private lastHead = V();

  constructor(private view: CharacterView) { this.c = Object.fromEntries(KEYS.map((k) => [k, 0])) as Required<Ctl>; }
  get clip() { return this.cur.name; }
  get clipTime() { return this.cur.t; }
  play(name: string, fade = 0.5) {
    if (!CLIPS[name]) name = 'idle';
    if (name === this.cur.name && CLIPS[name].loop) return;
    this.old = { ...this.cur }; this.cur = { name, t: 0 }; this.fade = 0; this.fadeDur = fade;
  }

  update(dt: number, root: THREE.Object3D) {
    const { rest: R, bones: B, metrics: m } = this.view, F = this.feel, c = this.c;
    this.T += dt; this.cur.t += dt; this.old.t += dt; this.fade = Math.min(1, this.fade + dt / this.fadeDur);
    const legLen = R.thigh_l.distanceTo(R.calf_l) + R.calf_l.distanceTo(R.foot_l), back = -Math.min(...[1524, 4370].map((v) => this.view.model.joint([v])[2]));
    const ctx = (t: number): ClipCtx => ({ t, phase: this.walkPhase, m, energy: F.energy, intensity: this.walkSpeed, legLen, bedY: this.bedY, seatY: this.seatY, backZ: Math.max(0.9, back + 0.55) });
    const a = CLIPS[this.cur.name].clip(ctx(this.cur.t)), b = this.fade < 1 ? CLIPS[this.old.name].clip(ctx(this.old.t)) : a, w = this.fade * this.fade * (3 - 2 * this.fade);
    this.talkAmp += (this.talking - this.talkAmp) * Math.min(1, dt * 4);
    const free = 1 - Math.max(a.mouthR ?? 0, a.lie ?? 0, a.hipHandR ?? 0), g = talkGesture(this.T, this.talkAmp * free * (1 - F.tired * 0.5));
    for (const k of KEYS) c[k] = (a[k] ?? 0) * w + (b[k] ?? 0) * (1 - w) + (g[k] ?? 0);

    const up = 1 - c.lie, T = this.T;
    // --- Zustand formt die Haltung
    c.spX += (F.tired * 0.12 + F.sad * 0.14 - F.tense * 0.03) * up; c.hdX += (F.tired * 0.08 + F.sad * 0.16) * up * (1 - c.look * 0.4);
    c.shL += F.tense * 0.1 - F.sad * 0.06; c.shR += F.tense * 0.1 - F.sad * 0.06;
    // schwerer Bauch: Rücken lehnt zum Ausgleich zurück
    const heavy = Math.min(1, Math.max(0, m.bellyFront - 2) / 3); c.spX -= heavy * 0.1 * up; c.pelX -= heavy * 0.05 * up;
    const D = F.drunk;
    if (D > 0.02) {
      const n = (f: number, p: number) => Math.sin(T * f + p) * 0.6 + Math.sin(T * f * 1.73 + p * 2.1) * 0.4, s = D * up;
      c.hipX += n(0.9, 0) * 1.0 * s; c.hipZ += n(0.7, 2) * 0.75 * s; c.spZ += n(0.9, 0.7) * 0.2 * s; c.spX += (0.06 + n(0.75, 1) * 0.13) * s;
      c.hdZ += n(1.1, 3) * 0.22 * s; c.hdX += (0.1 + n(0.8, 5) * 0.16) * s; c.hdY += n(0.6, 4) * 0.18 * s; c.hipY -= 0.35 * s;
      // Ausfallschritte, wenn der Schwerpunkt zu weit wandert
      const step = Math.sin(T * 0.9); c.fxL += Math.max(0, step) * 0.9 * s; c.fxR += Math.min(0, step) * 0.9 * s; c.fyL += Math.max(0, Math.cos(T * 0.9) * Math.sin(T * 0.9)) * 0.7 * s;
      c.abL += (0.12 + n(1, 1) * 0.12) * s; c.abR += (0.12 + n(1.1, 6) * 0.12) * s;
    }
    // --- Atmung
    const rate = c.lie > 0.5 ? 1.35 : 1.7 + (1 - F.energy) * 1.2 + F.tense * 0.6 + (/run|squat|jacks/.test(this.cur.name) ? 3 : 0), br = Math.sin(T * rate), deep = c.lie > 0.5 ? 1.5 : 1;
    const breath = br * 0.013 * deep; c.shL += br * 0.012 * deep; c.shR += br * 0.012 * deep;

    // --- Welt-Rotationen (Bones haben keine Grundrotation)
    const W: Record<string, THREE.Quaternion> = {};
    const lieQ = rot(X, -c.lie * Math.PI / 2);
    W.Root = lieQ;
    const hipRest = R.pelvis;
    const pelLocal = V(hipRest.x + c.hipX, hipRest.y + c.hipY, hipRest.z + c.hipZ);
    const yaw = c.pelY; W.pelvis = euler(c.pelX, yaw, c.pelZ);
    // Kopf zur Kamera drehen, Augen übernehmen den Rest
    const inv = root.matrixWorld.clone().invert(), tl = this.lookAt.clone().applyMatrix4(inv), hd = V(pelLocal.x, R.head.y + c.hipY + 1 - m.groundY, R.head.z + c.hipZ);
    const dl = tl.sub(hd), ty = Math.atan2(dl.x, dl.z), tp = -Math.atan2(dl.y, Math.hypot(dl.x, dl.z)), vis = Math.abs(ty) < 1.75 ? 1 : 0;
    const lw = c.look * up * vis, k = 1 - Math.exp(-dt * (4 - D * 2.4));
    const hy = THREE.MathUtils.clamp(ty, -0.95, 0.95) * lw, hp = THREE.MathUtils.clamp(tp, -0.45, 0.45) * lw;
    this.hdLook.x += (hp * 0.8 - this.hdLook.x) * k; this.hdLook.y += (hy * 0.82 - this.hdLook.y) * k;
    this.eyeYaw = lw > 0.05 ? THREE.MathUtils.clamp(ty - this.hdLook.y - c.hdY * 0.6, -0.5, 0.5) * lw : 0; this.eyePitch = lw > 0.05 ? THREE.MathUtils.clamp(tp - this.hdLook.x - c.hdX * 0.6, -0.35, 0.35) * lw : 0;

    const sp = (f: number) => euler((c.spX) * f, (yaw * -0.3 + c.spY + this.hdLook.y * 0.25) * f, (c.spZ - c.pelZ * 0.6) * f);
    W.spine_01 = W.pelvis.clone().multiply(sp(0.3)); W.spine_02 = W.spine_01.clone().multiply(sp(0.33)); W.spine_03 = W.spine_02.clone().multiply(sp(0.37)).multiply(rot(X, -breath));
    const hx = c.hdX + this.hdLook.x - c.spX * 0.55 * c.look + breath, hy2 = c.hdY + this.hdLook.y * 0.8, hz = c.hdZ - c.spZ * 0.5;
    W.neck_01 = W.spine_03.clone().multiply(euler(hx * 0.4, hy2 * 0.45, hz * 0.4)); W.head = W.neck_01.clone().multiply(euler(hx * 0.6, hy2 * 0.55, hz * 0.6));

    // Vorwärtskinematik in Körperkoordinaten für IK-Ziele
    const P: Record<string, THREE.Vector3> = { pelvis: pelLocal };
    const child = (n: string, p: string) => (P[n] = P[p].clone().add(R[n].clone().sub(R[p]).applyQuaternion(W[p])));
    child('spine_01', 'pelvis'); child('spine_02', 'spine_01'); child('spine_03', 'spine_02'); child('neck_01', 'spine_03'); child('head', 'neck_01');

    for (const [s, S] of [['l', 1], ['r', -1]] as const) {
      const U = s.toUpperCase() as 'L' | 'R', cl = `clavicle_${s}`, ua = `upperarm_${s}`, la = `lowerarm_${s}`, ha = `hand_${s}`;
      const fl = c[`fl${U}`], abB = c[`ab${U}`], armUp = Math.min(1, Math.max(0, (Math.max(fl, abB) - 0.9) / 1.6));
      W[cl] = W.spine_03.clone().multiply(rot(Z, S * (c[`sh${U}`] + armUp * 0.35 - (1 - armUp) * 0.13))); child(cl, 'spine_03'); child(ua, cl);
      // Arme hängen gerade so weit ab, wie der Körper Platz braucht
      const free = Math.max(0, 1 - Math.max(0, fl) / 1.5), ab = Math.max(m.armClear * free * up + (1 - up) * 0.25 + abB, Math.min(abB + 0.1, 2.6));
      const O = W.spine_03.clone().slerp(W.pelvis, 0.35).multiply(rot(Z, S * ab)).multiply(rot(X, -fl)).multiply(rot(Y, -S * c[`tw${U}`]));
      const d1 = R[la].clone().sub(R[ua]), d2 = R[ha].clone().sub(R[la]), a1 = Q().setFromUnitVectors(d1.clone().normalize(), DOWN), a2 = Q().setFromUnitVectors(d2.clone().normalize(), DOWN);
      const bend = O.clone().multiply(rot(X, -c[`el${U}`]));
      W[ua] = O.clone().multiply(a1); W[la] = bend.clone().multiply(rot(Y, -S * c[`fo${U}`] * 0.5)).multiply(a2); W[ha] = bend.clone().multiply(rot(Y, -S * c[`fo${U}`])).multiply(rot(X, -c[`wr${U}`])).multiply(a2);
      // Hand-IK zu Mund, Hüfte oder Bauch
      const ik = (weight: number, target: THREE.Vector3, pole: THREE.Vector3, palm: number, reach = 0) => {
        if (weight < 0.01) return;
        // Ziel gilt für die Fingerspitzen: Handgelenk entlang des Unterarms zurücksetzen
        if (reach) { const goal = target.clone(), el = P[ua].clone().lerp(goal, 0.35).addScaledVector(pole.clone().normalize(), d1.length() * 0.8); target = goal.addScaledVector(goal.clone().sub(el).normalize(), -reach); }
        const l1 = d1.length(), l2 = d2.length(), v = target.clone().sub(P[ua]), d = THREE.MathUtils.clamp(v.length(), Math.abs(l1 - l2) + 0.15, (l1 + l2) * 0.995); v.normalize();
        const po = pole.clone().addScaledVector(v, -pole.dot(v)).normalize(), ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), e = P[ua].clone().addScaledVector(v, l1 * ca).addScaledVector(po, l1 * Math.sqrt(Math.max(0, 1 - ca * ca)));
        const n1 = e.clone().sub(P[ua]).normalize(), n2 = P[ua].clone().addScaledVector(v, d).sub(e).normalize();
        // verdrehungsfrei: jeweils kürzeste Drehung aus der aktuellen Lage
        const q1 = Q().setFromUnitVectors(d1.clone().normalize().applyQuaternion(W[ua]), n1).multiply(W[ua]), q2 = Q().setFromUnitVectors(d2.clone().normalize().applyQuaternion(q1), n2).multiply(q1);
        W[ua].slerp(q1, weight);
        const tw = palm ? Q().setFromAxisAngle(d2.clone().normalize(), palm) : Q(); // Handdrehung um die Unterarmachse, halb auf den Unterarm verteilt
        W[la].slerp(q2.clone().multiply(Q().slerp(tw, 0.5)), weight); W[ha].slerp(q2.clone().multiply(tw), weight);
      };
      const headQ = W.head, mouth = P.head.clone().add(V(0, 0.55 + c.jy * 0.6, 1.75).applyQuaternion(headQ));
      ik(c[`mouth${U}`], mouth.clone().add(V(S * (0.12 + c.jx * 0.3), -0.12 - c.jx * 0.35, 0.3 + c.jx * 0.55).applyQuaternion(headQ)), V(S * 0.7, -1, 0.05), S * -0.7, 1.25);
      if (s === 'r') this.mouthW = c.mouthR;
      ik(c[`hipHand${U}`], P.pelvis.clone().add(V(S * (Math.max(1.35, m.widthMax * 0.86) + 0.1), 1.35, 0.25).applyQuaternion(W.pelvis)), V(S, 0, -0.75), S * 0.5);
      ik(c[`belly${U}`], P.pelvis.clone().add(V(S * 0.62, 1.5, m.bellyFront + 0.42).applyQuaternion(W.pelvis)), V(S, -0.45, 0), S * -0.2);
      const cu = c[`cu${U}`];
      for (const f of ['index', 'middle', 'ring', 'pinky']) for (let i = 1; i <= 3; i++) {
        const n = `${f}_0${i}_${s}`, par = i === 1 ? ha : `${f}_0${i - 1}_${s}`;
        W[n] = W[par].clone().multiply(this.fingerCurl(n, cu * (0.75 + 0.2 * i)));
      }
      for (let i = 1; i <= 3; i++) W[`thumb_0${i}_${s}`] = W[i === 1 ? ha : `thumb_0${i - 1}_${s}`].clone().multiply(rot(Y, -S * cu * 0.22));
      this.solveLeg(s, S, W, P, c, up);
    }
    // --- anwenden
    // Drehpunkt ist der Boden unter den Füßen; beim Liegen zeigt der Kopf nach −z
    B.Root.quaternion.copy(lieQ); B.Root.position.copy(R.Root).sub(V(0, m.groundY, 0)).applyQuaternion(lieQ).add(V(0, c.rootY, c.rootZ));
    const rootInv = Q();
    for (const b of this.view.data.manifest.bones) {
      if (b.name === 'Root') continue;
      const w = W[b.name]; if (!w) { B[b.name].quaternion.identity(); continue; }
      const p = b.parent === 'Root' ? rootInv : W[b.parent!]; B[b.name].quaternion.copy(p).invert().multiply(w);
    }
    B.pelvis.position.copy(pelLocal).sub(R.Root);
    this.view.group.updateMatrixWorld(true);
    this.jiggle(dt, br);
  }

  private fingerCache = new Map<string, THREE.Vector3>();
  private fingerCurl(n: string, ang: number) {
    let ax = this.fingerCache.get(n);
    if (!ax) {
      // Beugeachse = quer zur Fingerrichtung in der Handfläche
      const s = n.at(-1)!, R = this.view.rest, dir = R[`middle_02_${s}`].clone().sub(R[`hand_${s}`]).normalize(), across = R[`index_01_${s}`].clone().sub(R[`pinky_01_${s}`]).normalize();
      ax = across.addScaledVector(dir, -across.dot(dir)).normalize().multiplyScalar(s === 'l' ? -1 : 1); this.fingerCache.set(n, ax);
    }
    return rot(ax, ang);
  }

  private solveLeg(s: 'l' | 'r', S: number, W: Record<string, THREE.Quaternion>, P: Record<string, THREE.Vector3>, c: Required<Ctl>, up: number) {
    const R = this.view.rest, m = this.view.metrics, U = s.toUpperCase() as 'L' | 'R', th = R[`thigh_${s}`], kn = R[`calf_${s}`], an = R[`foot_${s}`];
    const hip = P.pelvis.clone().add(th.clone().sub(R.pelvis).applyQuaternion(W.pelvis)), yaw = c[`fw${U}`] + S * 0.12, pitch = c[`fp${U}`];
    const stanceX = S * (Math.max(0.62, Math.abs(th.x) * 0.92) + m.stance * (0.4 + 0.6 * up)) - an.x;
    const foot = V(an.x + stanceX + c[`fx${U}`], an.y + c[`fy${U}`], an.z + c[`fz${U}`]); if (pitch > 0) foot.y += Math.sin(pitch) * 0.95;
    const d1 = kn.clone().sub(th), d2 = an.clone().sub(kn), l1 = d1.length(), l2 = d2.length(), v = foot.sub(hip), d = THREE.MathUtils.clamp(v.length(), 1.2, (l1 + l2) * 0.999); v.normalize();
    const pole = V(Math.sin(yaw) * 0.8 + S * 0.08, 0, 1).applyQuaternion(rot(Y, c.pelY * 0.4)); pole.addScaledVector(v, -pole.dot(v)).normalize();
    const ca = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), knee = hip.clone().addScaledVector(v, l1 * ca).addScaledVector(pole, l1 * Math.sqrt(1 - ca * ca));
    const n1 = knee.clone().sub(hip), n2 = hip.clone().addScaledVector(v, d).sub(knee);
    const z = V().crossVectors(V().crossVectors(n1, pole), n1), z2 = V().crossVectors(V().crossVectors(n2, pole), n2);
    W[`thigh_${s}`] = basis(n1, z.lengthSq() > 1e-6 ? z : pole).multiply(basis(d1, Z).invert()); W[`calf_${s}`] = basis(n2, z2.lengthSq() > 1e-6 ? z2 : pole).multiply(basis(d2, Z).invert());
    W[`foot_${s}`] = rot(Y, yaw).multiply(rot(X, pitch)); W[`ball_${s}`] = rot(Y, yaw).multiply(rot(X, Math.max(0, pitch) * 0.35));
  }

  /** Feder-Dämpfer für weiches Gewebe und Haare */
  private jiggle(dt: number, breath: number) {
    const sc = this.view.model.scale, h = Math.min(dt, 1 / 30), wq = Q();
    for (const s of this.springs) {
      const b = this.view.bones[s.bone], rest = this.view.rest[s.bone].clone().sub(this.view.rest[b.parent!.name]), w = b.parent!.localToWorld(rest.clone());
      if (!s.init || w.distanceTo(s.last) > 1.5) { s.last.copy(w); s.init = true; s.off.set(0, 0, 0); s.vel.set(0, 0, 0); }
      const move = w.clone().sub(s.last).divideScalar(sc); s.last.copy(w);
      const soft = this.view.metrics.softness * (s.bone === 'belly' ? 0.9 : s.bone.startsWith('glute') ? 0.6 : 0.8), stiff = 170 / (0.6 + soft), damp = 11 / (0.7 + soft * 0.5);
      s.off.sub(move.multiplyScalar(Math.min(1, soft)));
      s.vel.addScaledVector(s.off, -stiff * h).multiplyScalar(Math.exp(-damp * h)); s.off.addScaledVector(s.vel, h).clampLength(0, 0.28 + soft * 0.22);
      b.parent!.getWorldQuaternion(wq).invert(); const l = s.off.clone().applyQuaternion(wq);
      if (s.bone === 'belly') l.z += breath * 0.035;
      b.position.copy(rest).add(l);
    }
    const hw = this.view.bones.head.getWorldPosition(V()); if (this.lastHead.lengthSq() === 0 || hw.distanceTo(this.lastHead) > 1.5) this.lastHead.copy(hw);
    const mv = hw.clone().sub(this.lastHead).divideScalar(sc); this.lastHead.copy(hw);
    this.hairO.addScaledVector(mv, -0.4); this.hairV.addScaledVector(this.hairO, -60 * h).multiplyScalar(Math.exp(-5 * h)); this.hairO.addScaledVector(this.hairV, h).clampLength(0, 0.45);
    this.view.bones.head.getWorldQuaternion(wq).invert(); this.view.hairU.uSway.value.copy(this.hairO).applyQuaternion(wq);
  }
}
