// Animation runtime: mocap clips, motion matching, inertial blending, skeleton solver (FK / IK / grasping).
import { CH, BI, NB } from './rig.js';
import * as M from './math.js';
const { qmul, qinv, qrot, slerp, qlog, qexp, add, sub, mul, mad, nrm, dot, cross, len, clamp } = M;
export const MAIN = 22, BR = .1205; // main bones come first in the skeleton; ball radius
export const CLIPS = {};
const MIR = []; for (let i = 0; i < 6; i++) MIR.push(i); for (let i = 0; i < 8; i++) MIR.push(14 + i); for (let i = 0; i < 8; i++) MIR.push(6 + i);

// ---------------------------------------------------------------- clips
export async function loadMocap() {
  const J = await (await fetch('assets/mocap.json')).json(), dec = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); };
  for (const [k, c] of Object.entries(J.clips)) CLIPS[k] = makeClip(k, c.n, dec(c.q), dec(c.h), c.c);
  for (const k of Object.keys(CLIPS)) CLIPS[k + 'm'] = mirrorClip(CLIPS[k]);
  buildDB();
}
/** splits hips motion into a smoothed root path (x, z, yaw) and a root-relative pose */
function makeClip(name, n, q16, h16, cs) {
  const q = new Float32Array(n * MAIN * 4), rx = new Float32Array(n), rz = new Float32Array(n), ry = new Float32Array(n), hip = new Float32Array(n * 3), c = new Uint8Array(n);
  for (let i = 0; i < q.length; i++) q[i] = q16[i] / 32767;
  let yaw = [], px = [], pz = [], last = 0;
  for (let f = 0; f < n; f++) { const o = f * MAIN * 4, Q = [q[o], q[o + 1], q[o + 2], q[o + 3]], C = [q[o + 12], q[o + 13], q[o + 14], q[o + 15]]; let d = qrot(Q, [0, 0, 1]); const a0 = Math.atan2(d[0], d[2]); let a = a0; if (f) a = last + M.wrap(a0 - last); last = a; yaw.push(a); px.push(h16[f * 3] / 1000); pz.push(h16[f * 3 + 2] / 1000); c[f] = +cs[f]; }
  const at = (a, j) => j < 0 ? a[0] + (a[0] - a[Math.min(3, n - 1)]) / 3 * -j : j >= n ? a[n - 1] + (a[n - 1] - a[Math.max(0, n - 4)]) / 3 * (j - n + 1) : a[j]; // extrapolate past the ends so velocities stay true
  const sm = (a, r) => a.map((_, i) => { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const g = Math.exp(-k * k / (r * r * .5)); s += at(a, i + k) * g; w += g; } return s / w; });
  const Y = sm(yaw, 6), X = sm(px, 5), Z = sm(pz, 5);
  for (let f = 0; f < n; f++) { rx[f] = X[f]; rz[f] = Z[f]; ry[f] = Y[f]; const iy = M.qy(-Y[f]), o = f * MAIN * 4, h = qrot(iy, [px[f] - X[f], 0, pz[f] - Z[f]]); hip[f * 3] = h[0]; hip[f * 3 + 1] = h16[f * 3 + 1] / 1000; hip[f * 3 + 2] = h[2]; const nq = qmul(iy, [q[o], q[o + 1], q[o + 2], q[o + 3]]); q.set(nq, o); }
  return { name, n, q, hip, rx, rz, ry, c };
}
function mirrorClip(C) {
  const n = C.n, q = new Float32Array(C.q.length), hip = new Float32Array(C.hip), c = new Uint8Array(n);
  for (let f = 0; f < n; f++) { for (let b = 0; b < MAIN; b++) { const o = (f * MAIN + b) * 4, s = (f * MAIN + MIR[b]) * 4; q[o] = C.q[s]; q[o + 1] = -C.q[s + 1]; q[o + 2] = -C.q[s + 2]; q[o + 3] = C.q[s + 3]; } hip[f * 3] *= -1; c[f] = (C.c[f] & 1) << 1 | C.c[f] >> 1; }
  return { name: C.name + 'm', n, q, hip, rx: C.rx.map(v => -v), rz: C.rz, ry: C.ry.map(v => -v), c };
}
export const newPose = () => ({ q: new Float32Array(64 * 4).fill(0).map((_, i) => i % 4 === 3 ? 1 : 0), hip: [0, 1, 0], c: 0 });
export const copyPose = (a, b) => { a.q.set(b.q); a.hip = b.hip.slice(); a.c = b.c; };
/** sample a clip at a fractional frame into a pose (Catmull-Rom, so 30 Hz capture stays smooth at any frame rate) */
export function sample(C, f, P) {
  f = clamp(f, 0, C.n - 1.001); const i = Math.floor(f), t = f - i, N = MAIN * 4, a = i * N, z = Math.max(0, i - 1) * N, b = a + N, d = Math.min(C.n - 1, i + 2) * N, q = C.q, t2 = t * t, t3 = t2 * t, w0 = (-t3 + 2 * t2 - t) / 2, w1 = (3 * t3 - 5 * t2 + 2) / 2, w2 = (-3 * t3 + 4 * t2 + t) / 2, w3 = (t3 - t2) / 2, dp = (u, v) => q[u] * q[v] + q[u + 1] * q[v + 1] + q[u + 2] * q[v + 2] + q[u + 3] * q[v + 3] < 0 ? -1 : 1;
  for (let k = 0; k < N; k += 4) { const A = a + k, s0 = dp(A, z + k) * w0, s2 = dp(A, b + k) * w2, s3 = dp(A, d + k) * w3; let x = q[A] * w1 + q[z + k] * s0 + q[b + k] * s2 + q[d + k] * s3, y = q[A + 1] * w1 + q[z + k + 1] * s0 + q[b + k + 1] * s2 + q[d + k + 1] * s3, e = q[A + 2] * w1 + q[z + k + 2] * s0 + q[b + k + 2] * s2 + q[d + k + 2] * s3, w = q[A + 3] * w1 + q[z + k + 3] * s0 + q[b + k + 3] * s2 + q[d + k + 3] * s3; const l = 1 / Math.hypot(x, y, e, w); P.q[k] = x * l; P.q[k + 1] = y * l; P.q[k + 2] = e * l; P.q[k + 3] = w * l; }
  const h = C.hip, m = n => n / N * 3; for (let k = 0; k < 3; k++) P.hip[k] = h[m(z) + k] * w0 + h[m(a) + k] * w1 + h[m(b) + k] * w2 + h[m(d) + k] * w3; P.c = C.c[t < .5 ? i : i + 1]; return P;
}
/** root velocity in the root frame (m/s) and yaw rate */
export function rootVel(C, f) { f = clamp(Math.floor(f), 0, C.n - 2); const dx = (C.rx[f + 1] - C.rx[f]) * 30, dz = (C.rz[f + 1] - C.rz[f]) * 30, y = C.ry[f], s = Math.sin(y), c = Math.cos(y); return [c * dx - s * dz, s * dx + c * dz, (C.ry[f + 1] - C.ry[f]) * 30]; }

// ---------------------------------------------------------------- skeleton solver
const PAR = [], KIDS = [];
export function initSkeleton() { CH.bones.forEach(([n, p], i) => { PAR[i] = p; KIDS[i] = []; }); for (let i = 0; i < NB; i++) for (let p = PAR[i]; p >= 0; p = PAR[p]) KIDS[p].push(i); KIDS.forEach(k => k.sort((a, b) => a - b)); }
export class Body {
  constructor(av) { this.av = av; this.off = av.off; this.L = Array.from({ length: NB }, () => [0, 0, 0, 1]); this.G = Array.from({ length: NB }, () => [0, 0, 0, 1]); this.P = Array.from({ length: NB }, () => [0, 0, 0]);
    this.len = {}; for (const s of 'LR') { this.len[s + 'arm'] = [len(this.off[BI[s + 'fore']]), len(this.off[BI[s + 'hand']])]; this.len[s + 'leg'] = [len(this.off[BI[s + 'shin']]), len(this.off[BI[s + 'foot']])]; }
    this.hipScale = (av.hipH - .026) / (.504 + .537 + .085 - .02 + .0); this.tw0 = {}; for (const s of 'LR') { const r = av.B.bind[BI[s + 'fore']], h = av.B.bind[BI[s + 'hand']], m = (a, b, i, j) => a[i] * b[j] + a[3 + i] * b[3 + j] + a[6 + i] * b[6 + j]; const q = M.qmat([m(r, h, 0, 0), m(r, h, 1, 0), m(r, h, 2, 0)], [m(r, h, 0, 1), m(r, h, 1, 1), m(r, h, 2, 1)], [m(r, h, 0, 2), m(r, h, 1, 2), m(r, h, 2, 2)]); this.tw0[s] = M.wrap(M.twist(q, 0)); }
    this.grip = { L: { curl: .35, spread: .1, thumb: .2 }, R: { curl: .35, spread: .1, thumb: .2 } }; this.palm = len(this.off[BI.Lmiddle1]) * .82; }
  /** load a root-relative pose at a world root */
  set(P, x, z, yaw, y = 0) { const L = this.L; for (let i = 0; i < MAIN; i++) { const k = i * 4; L[i] = [P.q[k], P.q[k + 1], P.q[k + 2], P.q[k + 3]]; } const Y = M.qy(yaw), h = qrot(Y, [P.hip[0], 0, P.hip[2]]); L[0] = qmul(Y, L[0]); this.P[0] = [x + h[0], P.hip[1] * this.hipScale + y, z + h[2]]; this.yaw = yaw; this.fk(0); }
  fk(r) { const { L, G, P, off } = this; if (PAR[r] < 0) G[r] = L[r]; else { const p = PAR[r]; G[r] = qmul(G[p], L[r]); P[r] = add(P[p], qrot(G[p], off[r])); } for (const i of KIDS[r]) { if (i >= MAIN) continue; const p = PAR[i]; G[i] = qmul(G[p], L[i]); P[i] = add(P[p], qrot(G[p], off[i])); } }
  /** rotate a bone by a world-space delta */
  spin(b, dq) { this.L[b] = PAR[b] < 0 ? qmul(dq, this.L[b]) : qmul(qmul(qinv(this.G[PAR[b]]), dq), this.G[b]); this.fk(b); }
  setG(b, q) { this.L[b] = PAR[b] < 0 ? q : qmul(qinv(this.G[PAR[b]]), q); this.fk(b); }
  /** analytic two-bone IK. pole = direction the elbow / knee should point */
  limb(a, b, c, l1, l2, T, pole, arm, sgn, w = 1) {
    if (w <= 0) return; const pa = this.P[a], o = sub(T, pa), D = len(o) || 1e-4, d = clamp(D, Math.abs(l1 - l2) + .02, (l1 + l2) * .9985), u = mul(o, 1 / D); let p = mad(pole, u, -dot(pole, u)); p = nrm(p);
    const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca), e = add(mad(mul(u, l1 * ca), p, l1 * sa), pa), t = mad(pa, u, d), da = nrm(sub(e, pa)), db = nrm(sub(t, e));
    const fr = dir => { if (arm) { const X = mul(dir, sgn), Z = nrm(mad(mul(p, -1), dir, dot(p, dir))); return M.qmat(X, cross(Z, X), Z); } const Y = mul(dir, -1), Z = nrm(mad(p, dir, -dot(p, dir))); return M.qmat(cross(Y, Z), Y, Z); };
    const la = this.L[a], lb = this.L[b]; this.setG(a, fr(da)); this.setG(b, fr(db)); if (w < 1) { this.L[a] = slerp(la, this.L[a], w); this.L[b] = slerp(lb, this.L[b], w); this.fk(a); }
  }
  leg(s, T, w = 1, pole = null) { const a = BI[s + 'thigh'], [l1, l2] = this.len[s + 'leg'], F = this.G[BI[s + 'foot']]; this.limb(a, BI[s + 'shin'], BI[s + 'foot'], l1, l2, T, pole || qrot(this.G[a], [0, 0, 1]), false, 1, w); if (w >= 0) this.setG(BI[s + 'foot'], F); }
  arm(s, T, pole, H, w = 1) { // T = wrist, H = hand rotation (world)
    if (w <= 0) return; const sg = s === 'L' ? 1 : -1, cl = BI[s + 'clav'], a = BI[s + 'arm'], h = BI[s + 'hand'], [l1, l2] = this.len[s + 'arm'];
    // shoulder girdle follows the reach
    const ch = this.G[BI.chest], loc = qrot(qinv(ch), sub(T, this.P[a])), r = len(loc) / (l1 + l2), up = clamp(loc[1] / (l1 + l2), -1, 1), fw = clamp(loc[2] / (l1 + l2), -1, 1), k = M.smooth(.35, 1, r);
    const cq = qmul(M.qz(sg * (Math.max(0, up) * .48 - .04) * k), M.qy(-sg * fw * .28 * k)); this.L[cl] = slerp(this.L[cl], cq, w); this.fk(cl);
    if (!pole) pole = this.elbow(s, loc); const h0 = this.G[h]; this.limb(a, BI[s + 'fore'], h, l1, l2, T, pole, true, sg, w); if (H) this.setG(h, w < 1 ? slerp(h0, H, w) : H);
  }
  elbow(s, loc) { const sg = s === 'L' ? 1 : -1, hi = M.smooth(-.05, .45, loc[1]), bk = M.smooth(.05, -.25, loc[2]); const p = M.vlerp(M.vlerp([sg * .50, -.72, -.55], [sg * .62, -.15, .55], hi), [sg * .85, .1, -.45], bk * (1 - hi)); return qrot(this.G[BI.chest], nrm(p)); }
  /** put a palm on a ball: n = from ball centre towards the palm, f = finger direction */
  grasp(s, C, n, f, w = 1, pole = null, gap = 0) { const sg = s === 'L' ? 1 : -1; n = nrm(n); f = nrm(mad(f, n, -dot(f, n))); const X = mul(f, sg), Z = cross(X, n), H = M.qmat(X, n, Z), T = mad(mad(C, n, BR + .026 + gap), f, -this.palm); this.arm(s, T, pole, H, w); }
  /** ball centre that sits in a hand right now */
  palmBall(s, gap = 0) { const sg = s === 'L' ? 1 : -1, h = BI[s + 'hand']; return add(this.P[h], qrot(this.G[h], [sg * this.palm, -(BR + .026 + gap), 0])); }
  palmPos(s) { const sg = s === 'L' ? 1 : -1, h = BI[s + 'hand']; return add(this.P[h], qrot(this.G[h], [sg * this.palm, -.02, 0])); }
  /** distribute a torso rotation (body frame: pitch fwd, yaw left, roll right) over the spine */
  bend(p, y = 0, r = 0) { const Y = M.qy(this.yaw), iY = M.qy(-this.yaw); for (const b of ['spine', 'spine1', 'chest']) this.spin(BI[b], qmul(Y, qmul(M.qeul(p / 3, y / 3, r / 3), iY))); }
  look(T, w) { if (w <= 0) return; const h = BI.head, f = qrot(this.G[h], [0, 0, 1]), d = nrm(sub(T, add(this.P[h], [0, .08, 0]))), cf = qrot(this.G[BI.chest], [0, 0, 1]); const lim = clamp((dot(cf, d) + .35) / .6); let ax = cross(f, d), s = len(ax), a = Math.atan2(s, dot(f, d)); if (s < 1e-4) return; a = Math.min(a, 1.15) * w * lim; ax = mul(ax, 1 / s); this.spin(BI.neck, M.qax(ax, a * .4)); this.spin(h, M.qax(ax, a * .6)); }
  /** write everything to the three.js bones: twist joints, fingers */
  write() {
    const { L } = this, B = this.av.bones;
    for (const s of 'LR') {
      const sg = s === 'L' ? 1 : -1, a = L[BI[s + 'arm']], ta = M.twist(a, 0); L[BI[s + 'armT']] = qmul(a, M.qx(-M.wrap(ta) * .65)); const tt = M.wrap(M.twist(L[BI[s + 'thigh']], 1)); L[BI[s + 'thighT']] = qmul(L[BI[s + 'thigh']], M.qy(-tt * .6));
      L[BI[s + 'foreT']] = M.qx(M.wrap(M.twist(L[BI[s + 'hand']], 0) - this.tw0[s]) * .62);
      const g = this.grip[s]; ['index', 'middle', 'ring', 'pinky'].forEach((f, i) => { const sp = (1.5 - i) * g.spread * .55, c = g.curl * (1 + i * .06); L[BI[s + f + '1']] = qmul(M.qy(-sg * sp), M.qz(-sg * c * .75)); L[BI[s + f + '2']] = M.qz(-sg * c * 1.05); L[BI[s + f + '3']] = M.qz(-sg * c * .7); });
      const t = g.thumb; L[BI[s + 'thumb1']] = qmul(M.qy(sg * (.25 - t * .9)), M.qx(t * .9)); L[BI[s + 'thumb2']] = M.qy(sg * t * .35); L[BI[s + 'thumb3']] = M.qy(sg * t * .45);
    }
    for (let i = 0; i < NB; i++) B[i].quaternion.set(L[i][0], L[i][1], L[i][2], L[i][3]); B[0].position.set(...this.P[0]);
  }
}

// ---------------------------------------------------------------- inertial blending
/** keeps the output continuous when the pose source jumps; offsets decay like a critically damped spring */
export class Inertia {
  constructor() { this.o = Array.from({ length: MAIN }, () => [0, 0, 0]); this.v = Array.from({ length: MAIN }, () => [0, 0, 0]); this.ho = [0, 0, 0]; this.hv = [0, 0, 0]; this.prev = null; this.pv = null; this.hl = .09; }
  /** src = new pose now, src0 = new source one frame earlier (gives its velocity), so both position and speed match at the seam */
  jump(src, src0, hl, dt) { this.hl = hl; if (!this.prev || !this.pv) return; const a = this.prev, B = src0 || src, get = (P, k) => [P.q[k], P.q[k + 1], P.q[k + 2], P.q[k + 3]]; for (let i = 0; i < MAIN; i++) { const k = i * 4, qb = get(B, k); this.o[i] = qlog(qmul(get(a, k), qinv(qb))); const sv = src0 ? mul(qlog(qmul(get(src, k), qinv(qb))), 1 / dt) : [0, 0, 0]; this.v[i] = sub(this.pv[i], sv); const l = len(this.v[i]); if (l > 9) this.v[i] = mul(this.v[i], 9 / l); } this.ho = sub(a.hip, B.hip); this.hv = sub(this.phv || [0, 0, 0], src0 ? mul(sub(src.hip, B.hip), 1 / dt) : [0, 0, 0]); }
  /** ask for a transition. The new source is watched for one frame first, so its real velocity is known at the seam */
  request(hl) { this.req = hl; this.s1 = null; }
  carry(P, dt) { // one frame of pure momentum while the new source is being measured
    this.s1 = newPose(); copyPose(this.s1, P); const c = P.c; for (let i = 0; i < MAIN; i++) { const k = i * 4, r = qmul(qexp(mul(this.pv[i], dt)), [this.prev.q[k], this.prev.q[k + 1], this.prev.q[k + 2], this.prev.q[k + 3]]); for (let j = 0; j < 4; j++) P.q[k + j] = r[j]; } P.hip = add(this.prev.hip, mul(this.phv || [0, 0, 0], dt)); copyPose(this.prev, P); P.c = c; this.cdt = dt; return P;
  }
  apply(P, dt) {
    if (this.req && dt > 0) { if (!this.prev || !this.pv) this.req = null; else if (!this.s1) return this.carry(P, dt); else { this.jump(P, this.s1, this.req, dt); this.req = null; this.s1 = null; } }
    const y = Math.LN2 * 2 / Math.max(this.hl, .001), e = Math.exp(-y * dt), dec = (x, v) => { for (let k = 0; k < 3; k++) { const j = v[k] + x[k] * y; x[k] = e * (x[k] + j * dt); v[k] = e * (v[k] - j * y * dt); } };
    for (let i = 0; i < MAIN; i++) { dec(this.o[i], this.v[i]); const k = i * 4, r = qmul(qexp(this.o[i]), [P.q[k], P.q[k + 1], P.q[k + 2], P.q[k + 3]]); P.q[k] = r[0]; P.q[k + 1] = r[1]; P.q[k + 2] = r[2]; P.q[k + 3] = r[3]; } dec(this.ho, this.hv); P.hip = add(P.hip, this.ho);
    if (this.prev && dt > 0) { this.pv ||= []; for (let i = 0; i < MAIN; i++) { const k = i * 4; this.pv[i] = mul(qlog(qmul([P.q[k], P.q[k + 1], P.q[k + 2], P.q[k + 3]], qinv([this.prev.q[k], this.prev.q[k + 1], this.prev.q[k + 2], this.prev.q[k + 3]]))), 1 / dt); } this.phv = mul(sub(P.hip, this.prev.hip), 1 / dt); }
    this.prev ||= newPose(); copyPose(this.prev, P); return P; }
}

// ---------------------------------------------------------------- motion matching
const HZ = [6, 12, 18], ND = 24; let DB = null;
const RUNS = ['16_08', ...Array.from({ length: 24 }, (_, i) => '16_' + (i < 14 ? 33 + i : 34 + i)), '09_01', '09_05', '09_12', '143_01', '143_02', '143_03', '143_04']; // running, turning, starting and stopping
const SETS = { // which captures feed which movement mode
  ball: ['102_01', '102_02', '102_03', '102_04', '102_05', '102_06', '102_07', '102_08', '102_11', '102_12', '102_13', '102_14', '102_15', '102_16', '102_17', '102_30', '102_31', '102_32', '102_33', '102_18', '102_19', '102_10', '06_06', '06_07', '06_08', '06_09', '06_13', ...RUNS],
  run: ['102_10', '102_01', '102_02', '102_05', '102_06', '102_07', '102_08', '102_22', '102_30', '102_31', '102_33', ...RUNS],
  guard: ['102_22', '102_23', '102_24', '102_25', '102_26', '102_27', '102_28'],
};
function buildDB() {
  const E = [], F = [], tmp = { clip: null }; const legs = clip => { // cheap FK for the feet in root space
    const n = clip.n, out = { L: [], R: [] }, off = CH.bodies[1].off, g = (f, b) => { const o = (f * MAIN + b) * 4; return [clip.q[o], clip.q[o + 1], clip.q[o + 2], clip.q[o + 3]]; };
    for (let f = 0; f < n; f++) for (const s of 'LR') { let q = g(f, 0), p = [clip.hip[f * 3], clip.hip[f * 3 + 1], clip.hip[f * 3 + 2]]; for (const b of ['thigh', 'shin', 'foot']) { const i = BI[s + b]; p = add(p, qrot(q, off[i])); q = qmul(q, g(f, i)); } out[s].push(p); } return out; };
  const seen = {}; for (const [k, bit] of [['ball', 1], ['run', 2], ['guard', 4]]) for (const c of SETS[k]) seen[c] = (seen[c] || 0) | bit;
  for (const [c, tag] of Object.entries(seen)) for (const m of ['', 'm']) { const C = CLIPS[c + m], ft = legs(C); C.feet = ft;
    for (let f = 1; f < C.n - 7; f++) { const y = C.ry[f], s = Math.sin(y), co = Math.cos(y), v = []; const g = Math.min(f + 1, C.n - 1);
      for (const S of 'LR') v.push(ft[S][f][0] * 1.0, ft[S][f][2] * 1.0); const rv = rootVel(C, f);
      for (const S of 'LR') { const a = ft[S][f - 1], b = ft[S][g]; v.push(((b[0] - a[0]) * 15 + rv[0]) * .12, ((b[1] - a[1]) * 15) * .12, ((b[2] - a[2]) * 15 + rv[1]) * .12); }
      v.push(rv[0] * .22, rv[1] * .22);
      for (const h of HZ) { const e = Math.min(f + h, C.n - 1), ex = (f + h - e) / 30, vx = (C.rx[e] - C.rx[e - 1]) * 30, vz = (C.rz[e] - C.rz[e - 1]) * 30, dx = C.rx[e] + vx * ex - C.rx[f], dz = C.rz[e] + vz * ex - C.rz[f], w = 1.15; v.push((co * dx - s * dz) * w, (s * dx + co * dz) * w); const a = C.ry[e] - y; v.push(Math.sin(a) * .55, Math.cos(a) * .55); }
      E.push([C, f, tag, C.hip[f * 3 + 1], c[0] === '1' && c[1] === '0' ? 0 : 0]); F.push(v); } }
  DB = { E, F: new Float32Array(F.flat()), n: E.length };
}
export class Matcher {
  constructor() { this.C = CLIPS['102_10']; this.f = 5; this.i = 0; this.timer = 0; this.bit = 2; }
  /** tr = desired trajectory [[dx,dz,yaw]*3] in the root frame. returns true when the source jumped */
  step(dt, bit, tr, speed, force) {
    this.rt = M.damp(this.rt || 1, this.rate(speed), .06, dt); this.f += dt * 30 * this.rt; this.timer -= dt; this.dwell = (this.dwell || 0) + dt; const C = this.C, end = this.f > C.n - 4; if (bit !== this.bit) { force = true; this.bit = bit; } if (this.timer > 0 && !end && !force) return false; this.timer = .10;
    const q = new Float32Array(ND), f = clamp(Math.floor(this.f), 1, C.n - 2), ft = C.feet || CLIPS['102_10'].feet, ff = Math.min(f, ft.L.length - 2); let o = 0; for (const S of 'LR') { q[o++] = ft[S][ff][0]; q[o++] = ft[S][ff][2]; } const rv = rootVel(C, f);
    for (const S of 'LR') { const a = ft[S][Math.max(0, ff - 1)], b = ft[S][ff + 1]; q[o++] = ((b[0] - a[0]) * 15 + rv[0]) * .12; q[o++] = (b[1] - a[1]) * 15 * .12; q[o++] = ((b[2] - a[2]) * 15 + rv[1]) * .12; } q[o++] = rv[0] * .22; q[o++] = rv[1] * .22;
    for (const [x, z, y] of tr) { q[o++] = x * 1.15; q[o++] = z * 1.15; q[o++] = Math.sin(y) * .55; q[o++] = Math.cos(y) * .55; }
    const { E, F, n } = DB; let best = -1, bc = 1e9; for (let i = 0; i < n; i++) { const e = E[i]; if (!(e[2] & bit)) continue; let c = e[4]; const k = i * ND; for (let j = 0; j < ND; j++) { const d = F[k + j] - q[j]; c += d * d; if (c > bc) break; } if (e[0] === C && Math.abs(e[1] - this.f) < 4) c -= end ? 0 : this.dwell < .28 ? .22 : .085; if (c < bc) { bc = c; best = i; } }
    if (best < 0) return false; const e = E[best]; this.cost = bc; if (e[0] === C && Math.abs(e[1] - this.f) < 6) return false; this.C = e[0]; this.f = e[1]; this.dwell = 0; return true;
  }
  rate(speed) { const rv = rootVel(this.C, this.f), a = Math.hypot(rv[0], rv[1]); return a > .7 && speed > .5 ? clamp(speed / a, .8, 1.35) : 1; }
}
