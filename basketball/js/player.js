// A player: turns intent (stick, moves, shots) into full-body animation and ball handling.
import { BI } from './rig.js';
import { CLIPS, MAIN, BR, newPose, sample, rootVel, Body, Inertia, Matcher } from './motion.js';
import * as M from './math.js';
import { find, DUNKS } from './anims.js';
const { add, sub, mul, mad, nrm, len, dot, cross, clamp, smooth, lerp, vlerp, damp, track, qmul, qinv, qrot, qx, qy, qz, slerp } = M;
export const RIM = [0, 3.048, 0], RIMR = .2286, G = 9.81;
const mirV = (v, m) => m ? [-v[0], v[1], v[2]] : v;
const setQ = (P, i, q) => { const k = i * 4; P.q[k] = q[0]; P.q[k + 1] = q[1]; P.q[k + 2] = q[2]; P.q[k + 3] = q[3]; };
const getQ = (P, i) => { const k = i * 4; return [P.q[k], P.q[k + 1], P.q[k + 2], P.q[k + 3]]; };
const mixQ = (P, i, q, w) => setQ(P, i, w >= 1 ? q : slerp(getQ(P, i), q, w));
const _tp = newPose();

export class Player {
  constructor(av, attr, loadout) {
    this.av = av; this.body = new Body(av); this.attr = attr; this.load = loadout; this.P = newPose(); this.in = new Inertia(); this.mm = new Matcher(); this.pos = [0, 0, 6]; this.y = 0; this.vel = [0, 0, 0]; this.yaw = Math.PI; this.mode = ''; this.act = null; this.t = Math.random() * 50;
    this.hand = 'R'; this.hs = { L: null, R: null }; this.hw = { L: 0, R: 0 }; this.lock = { L: null, R: null }; this.ft = { L: {}, R: {} }; this.fx = [0, 0, 0, 0]; this.fxT = null; this.lean = [0, 0]; this.still = 0; this.ball = null; this.lookAt = null; this.stamina = 1; this.squeak = 0; this.ev = [];
  }
  get has() { return this.ball && this.ball.owner === this; }
  W(v) { const r = qrot(qy(this.yaw), v); return [this.pos[0] + r[0], r[1] + this.y, this.pos[2] + r[2]]; }
  B(v) { return qrot(qy(-this.yaw), [v[0] - this.pos[0], v[1] - this.y, v[2] - this.pos[2]]); }
  emit(e, d) { this.ev.push([e, d]); }
  switchTo(mode, hl = .09) { if (this.mode !== mode) { this.mode = mode; this.pending = hl; } }
  place(x, z, yaw) { this.pos = [x, 0, z]; this.vel = [0, 0, 0]; this.yaw = yaw; this.y = 0; this.act = null; this.in.prev = null; this.lock = { L: null, R: null }; this.ft = { L: {}, R: {} }; this.teleport = true; this.fxs = null; this.sv = this.ls = this.ys = null; this.in.pv = this.in.phv = null; for (const k of ['o', 'v']) this.in[k].forEach(a => a.fill(0)); this.fx = [0, 0, 0, 0]; this.mode = ''; this.mv = null; }

  // -------------------------------------------------------------- frame
  update(dt, cmd) {
    this.t += dt; if (this.pendNext) { this.pending = this.pendNext; this.pendNext = 0; } this.cmd = cmd; this.hs = { L: null, R: null }; this.reach = null; this.air = false; this.feetT = null; this.tight = false; this.bodyFx = null; this.oldP = this.pos.slice();
    if (this.act) { if (this.act.step(dt) === false) { this.act = null; } }
    if (!this.act) this.locomotion(dt, cmd);
    if (this.has && !this.act?.ownsBall) this.dribble(dt);
    if (!this.act && !this.has) { if (this.swipe) this.swipe.step(dt); else if (this.handsUpW > 0 || cmd.guard && this.handsUp1) this.handsUp(this.handsUpW || .8); }
    if (this.bodyShock > 0) { this.bodyShock -= dt; const w = Math.sin(Math.PI * clamp(this.bodyShock / .5)); this.bodyFx = [.24 * w, .30 * w, .25 * w, .34 * w]; } // stumble after a broken ankle
    this.finish(dt);
  }
  locomotion(dt, cmd) {
    const a = this.attr, guard = cmd.guard, sp = cmd.sprint && this.stamina > .05, top = (guard ? 3.5 + a.def * .008 : 3.0) + (sp ? (guard ? 1.0 : 2.0) + a.speed * .011 : 0) - (this.has ? .25 : 0);
    let want = [cmd.mx * top, 0, cmd.mz * top]; const mv = this.mv;
    if (mv) { mv.t += dt; const sg = mv.hand === 'R' ? -1 : 1, v = track(mv.def.vel.map(k => [k[0], [0, k[1], k[2]]]), mv.t), dir = qy(mv.yaw), w = qrot(dir, [v[1] * sg, 0, v[2]]); const steer = smooth(mv.def.dur * .55, mv.def.dur, mv.t) * (cmd.mx || cmd.mz ? 1 : 0); want = vlerp(w, vlerp(w, want, .75), steer); const f = track(mv.def.fx.map(k => [k[0], k.slice(1)]), mv.t); this.bodyFx = [f[0], f[1], f[2] * -sg, f[3] * -sg]; if (mv.t >= mv.def.dur) { this.mv = null; } }
    if (!mv) { const vs = Math.hypot(this.vel[0], this.vel[2]), wl = Math.hypot(want[0], want[2]); if (vs > 2.2 && wl > 1) { const va = Math.atan2(this.vel[0], this.vel[2]), d = M.wrap(Math.atan2(want[0], want[2]) - va), m = lerp(1.9, 1.05, clamp((vs - 2.2) / 3)); if (Math.abs(d) > m && Math.abs(d) < 2.5) { const h = va + Math.sign(d) * m; want = [Math.sin(h) * wl, 0, Math.cos(h) * wl]; } } }
    const acc = mv ? .055 : lerp(.185, .135, a.speed / 100) * (guard ? .8 : 1), v0 = this.vel.slice(); const sv = this.sv ||= [{ x: 0, v: 0 }, { x: 0, v: 0 }]; for (const [k, j] of [[0, 0], [1, 2]]) { if (Math.abs(sv[k].x - this.vel[j]) > .01) { sv[k].x = this.vel[j]; } this.vel[j] = M.spring(sv[k], want[j], acc * 1.05, dt); }
    const lim = mv ? 34 : 19, dv = Math.hypot(this.vel[0] - v0[0], this.vel[2] - v0[2]); if (dv > lim * dt) { const k = lim * dt / dv; this.vel[0] = sv[0].x = v0[0] + (this.vel[0] - v0[0]) * k; this.vel[2] = sv[1].x = v0[2] + (this.vel[2] - v0[2]) * k; sv[0].v *= k; sv[1].v *= k; }
    const s = Math.hypot(this.vel[0], this.vel[2]), ws = Math.hypot(want[0], want[2]); this.speed = s;
    this.stamina = clamp(this.stamina + dt * (sp && s > 3.5 ? -.055 : .07));
    // facing
    let fy = this.yaw; const face = cmd.face; if (mv) fy = mv.def.face && face ? Math.atan2(face[0] - this.pos[0], face[2] - this.pos[2]) : mv.yaw; else if (guard && face) fy = Math.atan2(face[0] - this.pos[0], face[2] - this.pos[2]);
    else if (s > .7 && ws > .3) { fy = Math.atan2(want[0], want[2]); if (face && s < 3.4) { const h = Math.atan2(face[0] - this.pos[0], face[2] - this.pos[2]), d = M.wrap(fy - h); fy = h + (Math.abs(d) < 1.2 || Math.abs(d) > 2.2 ? d * (Math.abs(d) > 2.2 ? 0 : 1) : d * .55); } } else if (face) fy = Math.atan2(face[0] - this.pos[0], face[2] - this.pos[2]);
    const y0 = this.yaw; const ys = this.ys ||= { x: 0, v: 0 }; ys.x = 0; if (this.t - (this.yt || 0) > .06) ys.v = 0; this.yt = this.t; ys.v = clamp(ys.v, -11, 11); M.spring(ys, M.wrap(fy - this.yaw), s > .7 ? .125 : .16, dt); this.yaw = M.wrap(this.yaw + ys.x); const yr = M.wrap(this.yaw - y0) / Math.max(dt, .001);
    this.pos[0] += this.vel[0] * dt; this.pos[2] += this.vel[2] * dt;
    // lean into acceleration
    const ac = qrot(qy(-this.yaw), [(this.vel[0] - v0[0]) / Math.max(dt, .001), 0, (this.vel[2] - v0[2]) / Math.max(dt, .001)]); const ls = this.ls ||= [{ x: 0, v: 0 }, { x: 0, v: 0 }]; this.lean[0] = M.spring(ls[0], clamp(ac[2] * .013, -.16, .16), .16, dt); this.lean[1] = M.spring(ls[1], clamp(ac[0] * .014, -.2, .2), .16, dt);
    this.still = s < .45 && ws < .35 ? this.still + dt : 0;
    if (Math.abs(ac[0]) + Math.abs(ac[2]) > 22 && s > 1.4 && this.t > this.squeak) { this.squeak = this.t + rand(.35, .8); this.emit('squeak'); }
    if (this.still > .10 && !(mv && !mv.def.feet)) return this.stance(dt, guard);
    // motion matching
    const bit = guard ? 4 : this.has ? 1 : 2, k = Math.LN2 / acc, iy = qy(-this.yaw), tr = [.2, .4, .6].map(t => { const e = (1 - Math.exp(-k * t)) / k, p = qrot(iy, [want[0] * t + (this.vel[0] - want[0]) * e, 0, want[2] * t + (this.vel[2] - want[2]) * e]); return [p[0], p[2], clamp(M.wrap(fy - this.yaw) * (1 - Math.exp(-t * 7)) + 0 * yr, -2, 2)]; });
    const was = this.mode; this.switchTo('mm', .17); const j = this.mm.step(dt, bit, tr, s, was !== 'mm'); sample(this.mm.C, this.mm.f, this.P); if (j) this.pending = this.pending || .17;
  }
  stance(dt, guard) {
    const P = this.P, t = this.t, held = this.has && this.hold2; this.switchTo('st' + (guard ? 'g' : this.has ? held ? 'h' : 'd' : 'i'), .20);
    const gf = 68 + 5 * M.noise1(t * .8, 3); if (guard) sample(CLIPS['102_25'], gf, P); else if (this.has) { sample(CLIPS[this.hand === 'R' ? '102_25' : '102_25m'], gf, P); sample(CLIPS['102_20'], 20, _tp); const w = held ? .75 : .42; for (let i = 0; i < MAIN; i++) mixQ(P, i, getQ(_tp, i), w); P.hip = vlerp(P.hip, _tp.hip, w); } else sample(CLIPS['124_11'], 12 + 6 * M.noise1(t * .5, 5), P);
    // breathing and weight shift
    if ((this.has || guard) && !this.mv && t > (this.shuf || 0)) { this.shuf = t + rand(1.0, 2.1); const s = this.shufS = this.shufS === 'L' ? 'R' : 'L'; (this.fo ||= { L: [0, 0, 0], R: [0, 0, 0] })[s] = [rand(-.05, .05), 0, rand(-.08, .08)]; if (this.lock[s]) this.lock[s].force = true; }
    const br = Math.sin(t * 2.1) * (1 + (1 - this.stamina) * 2.2); mixQ(P, BI.chest, qmul(getQ(P, BI.chest), qx(-.012 * br)), 1); const sw = M.noise1(t * .75, 1), g2 = this.has || guard ? 1 : .4; P.hip[0] += .045 * sw * g2; P.hip[1] += .006 * br + .014 * M.noise1(t * 1.1, 8) * g2; P.hip[2] += .02 * M.noise1(t * .6, 4) * g2; mixQ(P, 0, qmul(getQ(P, 0), M.qeul(.03 * M.noise1(t * .8, 9) * g2, .09 * M.noise1(t * .65, 6) * g2, -.05 * sw * g2)), 1); mixQ(P, BI.chest, qmul(getQ(P, BI.chest), M.qeul(0, .08 * M.noise1(t * .9, 12) * g2, .05 * sw * g2)), 1); P.c = 3; if (this.tired && !this.has) { mixQ(P, BI.spine1, qx(.25), .5); }
  }

  // -------------------------------------------------------------- final pose assembly
  finish(dt) {
    const b = this.body, P = this.P; if (this.pending) { this.in.request(this.pending); this.pending = 0; } this.in.apply(P, dt);
    b.set(P, this.pos[0], this.pos[2], this.yaw, this.y); const tgt = {}, fr = {};
    // feet: plant on contact, step when the plant drifts
    for (const s of 'LR') {
      const fi = BI[s + 'foot'], ti = BI[s + 'toe']; let T = b.P[fi].slice(); fr[s] = b.G[fi]; const on = !this.air && (P.c & (s === 'L' ? 1 : 2)); let l = this.lock[s]; if (this.still > .1 && this.fo && !this.act) T = add(T, qrot(qy(this.yaw), this.fo[s])); if (this.feetT) T = vlerp(T, this.feetT[s], this.feetW);
      { const toe = b.P[ti][1], c = this.yc ||= { L: { x: 0, v: 0 }, R: { x: 0, v: 0 } }; T[1] += M.spring(c[s], this.air ? 0 : on ? clamp(.058 - toe, -.06, .06) : Math.max(0, .05 - toe), .05, dt); }
      // plant / release / re-step all change the target; the foot itself glides there with matched velocity
      const F = this.ft[s], v = F.x ? mul(sub(T, F.T), 1 / Math.max(dt, .001)) : [0, 0, 0]; F.T = T.slice(); if (!F.x) { F.x = T.slice(); F.v = [0, 0, 0]; F.o = [0, 0, 0]; F.w = [0, 0, 0]; F.lift = 0; }
      const shift = (to, tv) => { F.o = sub(F.x, mad(to, tv, -dt)); F.w = sub(F.v, tv); }; if (!on) F.skip = false; let tg = T;
      if (on && !this.feetT && !F.skip) { if (!l) { l = this.lock[s] = { p: mad(T, F.v, .035) }; l.p[1] = T[1]; shift(l.p, [0, 0, 0]); } const d = Math.hypot(T[0] - l.p[0], T[2] - l.p[2]); if (this.still > .1 ? (d > .15 || l.force) && !(this.lock[s === 'L' ? 'R' : 'L']?.st > 0) : d > .24) { if (this.still > .1) { l.p = T.slice(); l.force = false; l.st = F.lift = .26; shift(l.p, [0, 0, 0]); this.emit('step'); } else { this.lock[s] = null; F.skip = true; shift(T, v); } } else l.p[1] = damp(l.p[1], T[1], .04, dt); if (l.st > 0) l.st -= dt; if (this.lock[s]) tg = l.p; }
      else if (l) { this.lock[s] = null; shift(T, v); }
      const y = 1.38629 / (this.lock[s]?.st > 0 ? .11 : .075), e = Math.exp(-y * dt), nx = [0, 0, 0]; for (let k = 0; k < 3; k++) { const j = F.w[k] + F.o[k] * y; F.o[k] = e * (F.o[k] + j * dt); F.w[k] = e * (F.w[k] - j * y * dt); nx[k] = tg[k] + F.o[k]; } if (F.lift > 0) { F.lift = Math.max(0, F.lift - dt); nx[1] += .055 * Math.pow(Math.sin(Math.PI * (1 - F.lift / .26)), 2); }
      if (!this.air) nx[1] = Math.max(nx[1], this.av.sole - .025); F.v = mul(sub(nx, F.x), 1 / Math.max(dt, .001)); if (len(F.v) > 14) F.v = mul(nrm(F.v), 14); F.x = nx; tgt[s] = nx.slice();
    }
    // body language layered on top of the base motion
    const fx = this.bodyFx || (this.has && !this.act && this.mode === 'mm' ? [.05, .07, 0, 0] : [0, 0, 0, 0]), h = this.bodyFx ? .075 : .14; this.fxs ||= [0, 1, 2, 3].map(() => ({ x: 0, v: 0 })); for (let i = 0; i < 4; i++) this.fx[i] = M.spring(this.fxs[i], fx[i], h, dt);
    let [drop, pt, tw, rl] = this.fx; if (!this.act) { pt += this.lean[0]; rl += -this.lean[1]; }
    // the whole body works with the dribble: shoulder and hips sink into each push
    { const bt = this.has && !this.act && !this.hold2 && this.beat, sg = this.hand === 'R' ? 1 : -1, pu = bt ? Math.pow(Math.sin(Math.PI * clamp(bt.t / bt.T)), 2) * (1 - .4 * clamp(this.speed / 6)) : 0, P0 = this.pu ||= { x: 0, v: 0 }; const k = M.spring(P0, pu, .05, dt); drop += .022 * k; pt += .055 * k; tw += .07 * k * sg; rl += .05 * k * sg; }
    if (Math.abs(drop) + Math.abs(rl) + Math.abs(pt) + Math.abs(tw) > .002) { b.P[0][1] -= drop; const sh = qrot(qy(this.yaw), [-rl * .22, 0, -drop * .25]); b.P[0][0] += sh[0]; b.P[0][2] += sh[2]; b.fk(0); b.bend(pt, tw, -rl); }
    for (const s of 'LR') { b.leg(s, tgt[s]); b.setG(BI[s + 'foot'], fr[s]); }
    // arms
    for (const s of 'LR') { const H = this.hs[s], hl = H?.hl || .045; const ws = this.ws ||= { L: { x: 0, v: 0 }, R: { x: 0, v: 0 } }; this.hw[s] = clamp(M.spring(ws[s], H ? H.w ?? 1 : 0, H ? hl * 1.7 : .16, dt)); let w = this.hw[s]; if (H) this['last' + s] = H; const K = H || this['last' + s]; if (!K || w < .01) continue; const Y = qy(this.yaw), c = K.world || !H ? null : 0;
      let C = K.world ? K.C : this.W(K.C); if (!H && K.world) { w *= .6; } if (K.sh) C = add(add(b.P[BI.chest], [0, .10, 0]), qrot(K.q, K.C)); const n = K.world ? K.n : qrot(K.q || Y, K.n), f = K.world ? K.f : qrot(K.q || Y, K.f), pole = K.pole ? qrot(K.q || Y, K.pole) : null;
      if (K.free) b.arm(s, C, pole, K.keepH ? null : handQ(s, n, f), w); else b.grasp(s, C, n, f, w, pole, K.gap || 0); }
    for (const s of 'LR') { const H = this.hs[s], key = H ? (H.free ? 'f' : 'g') + (H.world ? 'w' : '') + (H.sh ? 's' : '') + (H.k || '') : 'n', A = (this.ai ||= {})[s] ||= { b: ['clav', 'arm', 'fore', 'hand'].map(n => BI[s + n]), o: [], w: [], p: null, v: [] }; if (this.teleport) A.p = null;
      if (A.p && dt > 0) { if (A.key !== key) A.b.forEach((i, k) => { const v = A.v[k] || [0, 0, 0]; A.o[k] = M.qlog(qmul(A.p[k], qinv(b.L[i]))); A.w[k] = v.slice(); }); const y = 1.38629 / (key[0] === 'g' ? .09 : .20), e = Math.exp(-y * dt); A.b.forEach((i, k) => { const o = A.o[k], w = A.w[k]; if (!o || len(o) + len(w) < .002) return; for (let j = 0; j < 3; j++) { const q = w[j] + o[j] * y; o[j] = e * (o[j] + q * dt); w[j] = e * (w[j] - q * y * dt); } b.L[i] = qmul(M.qexp(o), b.L[i]); }); b.fk(A.b[0]); }
      const L = A.b.map(i => b.L[i].slice()); if (A.p && dt > 0) A.v = L.map((q, k) => { const v = mul(M.qlog(qmul(q, qinv(A.p[k]))), 1 / dt), l = len(v); return l > 14 ? mul(v, 14 / l) : v; }); A.p = L; A.key = key; } this.teleport = false;
    const g = b.grip; for (const s of 'LR') { const t = this.hs[s]?.grip || (this.hs[s] ? BALLGRIP : RELAX), k = Math.pow(.5, dt / .04); for (const q of ['curl', 'spread', 'thumb']) g[s][q] = t[q] + (g[s][q] - t[q]) * k; }
    this.lw = M.spring(this.lws ||= { x: .5, v: 0 }, this.lookAt ? this.lookW ?? .8 : 0, .16, dt); if (this.lookAt) { this._la = this._la ? vlerp(this.lookAt, this._la, Math.pow(.5, dt / .12)) : this.lookAt; b.look(this._la, clamp(this.lw)); }
    if (this.after) this.after(b);
    b.write(); this.cloth(dt);
  }
  cloth(dt) { // inertia of loose fabric
    if (dt <= 0) return; const b = this.body, u = this.av.uni; for (const [s, k] of [['L', 'uLagL'], ['R', 'uLagR']]) { const p = vlerp(b.P[BI[s + 'thigh']], b.P[BI[s + 'shin']], .7), st = this['cl' + s] ||= { p, v: [0, 0, 0], x: [0, 0, 0] }; const v = mul(sub(p, st.p), 1 / dt); st.p = p; const want = qrot(qinv(b.G[BI[s + 'thigh']]), mul(v, -.016)), w2 = clamp(len(want), 0, .055); const tg = mul(nrm(want), w2); for (let i = 0; i < 3; i++) { const a = (tg[i] - st.x[i]) * 260 - st.v[i] * 17; st.v[i] += a * Math.min(dt, .02); st.x[i] += st.v[i] * Math.min(dt, .02); } u[k].value.set(...st.x); }
    u.uLag.value.set(...mul(sub(b.P[0], this.cp || b.P[0]), 1)); this.cp = b.P[0].slice(); u.uFlap.value += dt * (4 + this.speed * 3);
  }

  // -------------------------------------------------------------- dribbling
  startDribble(hand = this.hand) { this.hand = hand; this.hold2 = false; this.beat = null; this.queue = []; }
  move(slot) { // trigger an equipped dribble move
    if (!this.has || this.act || (this.mv && this.mv.t < this.mv.def.dur * .62) || this.hold2) return false; const def = find(slot, this.load[slot]);
    if (slot === 'spin') return this.spinMove(def); this.mv = { def, t: 0, hand: this.hand, yaw: this.speed > 1 ? Math.atan2(this.vel[0], this.vel[2]) : this.yaw }; if (def.face && this.cmd?.face) this.mv.yaw = Math.atan2(this.cmd.face[0] - this.pos[0], this.cmd.face[2] - this.pos[2]);
    const a = this.hand, o = a === 'R' ? 'L' : 'R'; this.queue = def.beats.map(b => ({ ...b, to: b.to === 'a' ? a : o })); this.rush = true; this.emit('move', slot); return true;
  }
  beatShape(b) { // body-frame control points of one dribble
    const sg = b.from === 'R' ? -1 : 1, st = b.to === 'R' ? -1 : 1, sp = clamp(this.speed / 6), lo = clamp((b.low || 0) + this.fx[0] * .8, -.1, .5), h = lerp(.90, .98, sp) - lo, f = lerp(.30, .58, sp), wd = b.wide ? .16 : 0;
    let top = [sg * (.37 + wd), h, f - .02], rel = [sg * (.35 + wd), h * .70, f + .06], cat = [st * (.37), (lerp(.90, .98, sp) - lo) * .74, f + .03]; let bnc = [(rel[0] + cat[0]) / 2, BR, f + .16 + sp * .10], n0 = [sg * .28, .95, -.12], n1 = [st * .30, .93, -.12];
    if (b.kind === 'front') { bnc = [0 * sg, BR, f + .12]; rel[0] = sg * .26; rel[1] = h * .55; cat[1] = h * .62; n0 = [sg * .80, .62, .05]; n1 = [st * .85, .50, .05]; }
    if (b.kind === 'legs') { top[2] = .20; rel[0] = sg * .30; rel[1] = h * .52; rel[2] = .22; bnc = [sg * .02, BR, .02]; cat[2] = .06; cat[0] = st * .36; cat[1] = h * .60; n0 = [sg * .85, .55, .2]; n1 = [st * .9, .45, -.1]; }
    if (b.kind === 'back') { top[2] = .02; top[0] = sg * .44; rel[0] = sg * .30; rel[1] = h * .72; rel[2] = -.30; bnc = [st * .20, BR, -.20 + sp * .2]; cat[0] = st * .42; cat[2] = .16; n0 = [sg * .75, .35, -.6]; n1 = [st * .8, .55, -.2]; }
    if (b.kind === 'inout') { top[0] = sg * .12; top[2] = f + .06; n0 = [sg * -.35, .9, 0]; rel[0] = sg * .30; cat[0] = sg * .46; }
    if (b.kind === 'sham') { top[0] = sg * .40; top[2] = f + .30; rel[0] = sg * .46; rel[2] = f + .46; rel[1] = h * .5; bnc = [sg * .36, BR, f + .50]; cat = [st * .22, h * .58, f + .24]; n0 = [sg * .2, .95, -.2]; n1 = [sg * .85, .4, .3]; cat[0] = sg * -.10; }
    return { top, rel, bnc, cat, n0, n1 };
  }
  dribble(dt) {
    const ball = this.ball; if (this.hold2) return this.holdBall(dt);
    let b = this.beat; const nextBeat = () => { const q = this.queue?.shift(), sp = clamp(this.speed / 6); const n = { from: this.hand, to: this.hand, T: lerp(.60, .50, sp), ...q, t: 0 }; n.c = (n.hangT ? .30 + n.hangT * .5 : .30 + .06 * (n.kind ? 1 : 0)); this.rush = false; this.beat = n; n.start = this.B(ball.p); this.hand = n.to; n.bounced = false; return n; };
    if (!b) b = nextBeat(); b.t += dt * (this.rush && b.t > b.T * .3 ? 1.45 : 1); if (b.t >= b.T) { const o = b.t - b.T; b = nextBeat(); b.t = o; }
    const S = this.beatShape(b), u = b.t / b.T, sg = b.from === 'R' ? -1 : 1, st = b.to === 'R' ? -1 : 1; let p, contact = null;
    if (u < b.c) { const k = u / b.c, up = b.hangT ? .62 : .46; p = k < up ? add(vlerp(b.start, S.top, smooth(0, 1, k / up)), [0, 0, 0]) : vlerp(S.top, S.rel, Math.pow((k - up) / (1 - up), 1.7)); contact = b.from; b.rp = p; }
    else { const k = (u - b.c) / (1 - b.c), kb = .40, tf = b.T * (1 - b.c); if (k < kb) { const e = k / kb; p = vlerp(b.rp, S.bnc, e); const y0 = b.rp[1], tt = tf * kb, v0 = (y0 - BR - .5 * G * tt * tt) / tt; p[1] = y0 - v0 * e * tt - .5 * G * e * e * tt * tt; } else { if (!b.bounced) { b.bounced = true; this.emit('bounce', this.speed); } const e = (k - kb) / (1 - kb); p = vlerp(S.bnc, S.cat, e); const tt = tf * (1 - kb), v0 = (S.cat[1] - BR + .5 * G * tt * tt) / tt; p[1] = BR + v0 * e * tt - .5 * G * e * e * tt * tt; } }
    ball.p = this.W(p); ball.spinV = [6 * Math.cos(this.yaw), 0, -6 * Math.sin(this.yaw)]; b.p = p; b.contact = contact; this.exposed = b.kind ? 1 : .35;
    // hands: contact hand rides the ball, the catching hand meets it
    const fg = s => [s === 'R' ? .22 : -.22, -.10, 1];
    if (contact) { const n = vlerp([sg * .28, .95, -.12], S.n0, smooth(.35, .8, u / b.c)); this.hs[b.from] = { C: p, n, f: fg(b.from), hl: .03, k: 'c' }; }
    else { const k = (u - b.c) / (1 - b.c); if (b.from !== b.to && k < .45) { const q = mad(S.rel, [0, -1, .2], .10 * smooth(0, .3, k)); this.hs[b.from] = { C: q, n: S.n0, f: fg(b.from), w: 1 - k * 1.8, grip: RELAX }; } if (b.from === b.to || k > .18) { const pre = vlerp(b.from === b.to ? mad(S.rel, [0, -1, 0], .05) : mad(S.cat, [0, 1, 0], .08), S.cat, smooth(.1, .75, k)), mt = smooth(.6, 1, k), C = [lerp(pre[0], p[0], mt), Math.max(pre[1], p[1]), lerp(pre[2], p[2], mt)]; this.hs[b.to] = { C, n: b.from === b.to ? vlerp(S.n0, [st * .28, .95, -.12], k) : S.n1, f: fg(b.to), hl: .05 }; } }
    // split stance for between-the-legs
    if (this.mv?.def.feet && this.still > .02) { const r = this.mv, a = Math.sin(Math.PI * clamp(r.t / r.def.dur)), g0 = r.hand === 'R' ? 1 : -1; this.feetT = { L: this.W([.17, this.av.sole + (g0 > 0 ? .05 : .02) * Math.abs(Math.sin(a * 3.14)), g0 > 0 ? .34 : -.26]), R: this.W([-.17, this.av.sole + (g0 < 0 ? .05 : .02) * Math.abs(Math.sin(a * 3.14)), g0 > 0 ? -.26 : .34]) }; this.feetW = smooth(0, .45, a); }
    const off = b.contact || b.to, o = off === 'R' ? 'L' : 'R'; if (!this.hs[o] && this.still > .1 && !this.mv) this.hs[o] = { free: true, C: [o === 'L' ? .36 : -.36, 1.02, .30], n: [o === 'L' ? .8 : -.8, .5, -.2], f: [o === 'L' ? -.25 : .25, .15, 1], grip: RELAX, hl: .1, w: .85 }; // arm bar
  }
  holdBall(dt, C = [this.hand === 'R' ? -.14 : .14, 1.06, .30]) { const m = this.hand === 'L', q = [C[0] + .02 * M.noise1(this.t, 7), C[1], C[2]]; this.hs.R = { C: q, n: mirV(m ? [.95, .1, -.2] : [-.80, .1, -.55], m), f: [.1, .35, 1] }; this.hs.L = { C: q, n: mirV(m ? [-.8, .1, -.55] : [.95, .1, -.2], m), f: [-.1, .35, 1] }; if (m) { this.hs.R.n = [-.95, .1, -.2]; this.hs.L.n = [.8, .1, -.55]; } this.ball.p = this.W(q); }
  spinMove(def) { // real captured spin; root motion comes from the capture
    const dirL = this.hand === 'R', C = CLIPS[dirL ? '102_12' : '102_15'], me = this, r = def.rate || 1, dir = this.speed > 1 ? Math.atan2(this.vel[0], this.vel[2]) : this.yaw; let f = 2, y0 = C.ry[C.n - 8], base = dir - (y0) ; const turn = dirL ? -2 * Math.PI : 2 * Math.PI; base = dir - y0; this.switchTo('spin', .08); this.queue = []; const h0 = this.hand, h1 = h0 === 'R' ? 'L' : 'R'; this.emit('move', 'spin'); let off = M.wrap(this.yaw - (base + C.ry[2]));
    const b0 = this.B(this.ball.p); let t = 0, bounced = false; const T = (C.n - 10) / 30 / r;
    this.act = { name: 'spin', ownsBall: true, step(dt) { t += dt; f += dt * 30 * r; if (f > C.n - 9) { me.yaw = M.wrap(me.yaw); me.vel = qrot(qy(dir), [0, 0, 4.2]); me.beat = null; me.hand = h1; me.queue = []; me.switchTo('x', .1); return false; } sample(C, f, me.P); const v = rootVel(C, f), y = base + C.ry[Math.floor(f)] + (C.ry[Math.min(C.n - 1, Math.floor(f) + 1)] - C.ry[Math.floor(f)]) * (f % 1); off *= Math.pow(.5, dt / .07); me.yaw = y + off; const w = qrot(qy(y), [v[0] * r, 0, v[1] * r]); me.vel = w; me.speed = len(w); me.pos[0] += w[0] * dt; me.pos[2] += w[2] * dt; me.y = 0;
      const u = t / T, s0 = h0 === 'R' ? -1 : 1, s1 = -s0; if (u < .52) { const p = vlerp(b0, [s0 * .34, .82, .26], smooth(0, .2, u)); me.hs[h0] = { C: p, n: [s0 * .75, .35, .55], f: [-s0 * .5, .0, .85], hl: .03 }; me.ball.p = me.W(p); me._sp = me.ball.p.slice(); } else { const k = (u - .52) / .48, B = me.W([s1 * .20, BR, .42]), E = me.W([s1 * .37, .72, .40]); if (k < .4) { me.ball.p = vlerp(me._sp, B, k / .4); me.ball.p[1] = lerp(me._sp[1], BR, Math.pow(k / .4, 1.5)); } else { if (!bounced) { bounced = true; me.emit('bounce', 4); } const e = (k - .4) / .6; me.ball.p = vlerp(B, E, e); me.ball.p[1] = BR + (E[1] - BR) * (1 - (1 - e) * (1 - e)); } me.hs[h1] = { C: k > .7 ? me.B(me.ball.p) : [s1 * .37, .74, .40], n: [s1 * .5, .85, -.1], f: [0, -.1, 1], hl: .05 }; } } }; return true;
  }

  // -------------------------------------------------------------- jump shot
  jumpShot(style, { target = RIM, fade = 0, fake = false } = {}) {
    const me = this, J = style, C = CLIPS[J.clip], hand = 'R', left = this.hand === 'L'; let f = J.f0 - (this.hold2 ? 0 : 1.5), released = false; const f0 = f, b0 = this.B(this.ball.p), v0 = this.vel.slice(), r = J.rate, tRel = (J.rel - f0) / 30 / r; let t = 0, relT = 0;
    this.switchTo('js', .12); this.mv = null; const act = this.act = { name: 'shot', ownsBall: true, tRel, t: 0, rel: false, fake, style: J, u: 0 }; const back = (J.back || 0) + fade; const dp = track; this.lookAt = target;
    act.release = () => { if (!released) act.go = true; };
    act.step = dt => {
      t += dt; act.t = t; act.u = t / tRel; f += dt * 30 * r * (act.cancel ? -1.1 : 1); const want = Math.atan2(target[0] - me.pos[0], target[2] - me.pos[2]) + .12; me.yaw += M.wrap(want - me.yaw) * (1 - Math.pow(.5, dt / .055));
      if (fake && f > J.f0 + 6.5) act.cancel = true; if (act.cancel && f < J.f0 + 1) { me.hold2 = true; me.switchTo('x', .12); return false; } if (f >= J.end) { me.switchTo('x', .14); me.y = 0; me.vel = [0, 0, 0]; return false; }
      sample(C, f, me.P); const stand = 1.13, air = me.P.c === 0, k = J.jump; if (me.P.hip[1] > stand) me.P.hip[1] = stand + (me.P.hip[1] - stand) * k; me.P.hip[0] = me.P.hip[2] = 0; if (fake || act.cancel) me.P.c = 3; me.air = me.P.c === 0;
      // momentum bleeds off through the gather; fades drift away from the rim
      const g = Math.pow(.5, t / .11), tw = [Math.sin(want), 0, Math.cos(want)], dr = me.P.c === 0 ? -back * 1.45 : f > J.rel ? -back * .5 : f < J.f0 + 5 ? .35 : 0; me.vel = add(mul(v0, g), mul(tw, dr)); me.pos[0] += me.vel[0] * dt; me.pos[2] += me.vel[2] * dt; me.speed = len(me.vel);
      const e = smooth(J.f0 + 3, J.rel, f) * (1 - smooth(J.rel + 6, J.end - 4, f)), ln = (J.lean - back * .12) * e; if (e > 0) { mixQ(me.P, 0, qmul(qx(ln), getQ(me.P, 0)), 1); mixQ(me.P, BI.spine1, qmul(getQ(me.P, BI.spine1), qx(ln * .5)), 1); const kk = (J.kick + back * .35) * e; for (const s of 'LR') mixQ(me.P, BI[s + 'thigh'], qmul(qx(-kk * (s === 'R' ? 1.15 : .7)), getQ(me.P, BI[s + 'thigh'])), 1); if (J.sway) mixQ(me.P, 0, qmul(getQ(me.P, 0), qy(-J.sway * e)), 1); }
      // hands and ball: dip -> set point -> release, relative to the shoulder line
      const Y = qy(me.yaw), a = J.f0 + 3.2, s0 = lerp(a, J.rel, .55), sh = sub(add(me.body.P[BI.chest], [0, .10, 0]), me.W([0, 0, 0])), bs = sub(qrot(qy(-me.yaw), [me.pos[0] + 0, 0, 0]).map(() => 0), [0, 0, 0]);
      const dip = [-.12, -.40, .36], start = sub(b0, qrot(qy(-me.yaw), [sh[0], 0, sh[2]])); start[1] = b0[1] - sh[1] - me.y; const cs = track([[f0, start], [a, dip], [lerp(a, s0, .55), [-.15, .02, .36]], [s0, J.set], [J.rel, J.relP]], f), w = smooth(a, s0, f), z = smooth(s0, J.rel, f);
      const nR = nrm(vlerp(vlerp([-.80, .1, -.55], [-.12, -.62, -.78], w), [.02, -.38, -.92], z)), fR = vlerp(vlerp([.15, -.25, .95], [.05, .72, -.60], w), [.04, .95, .30], z), nL = nrm(vlerp([.90, .05, -.30], [.97, .02, .05], w)), fL = vlerp([-.1, .1, .95], [-.12, .96, .12], w);
      if (!released) { me.hs.R = { sh: 1, q: Y, C: cs, n: nR, f: fR, pole: w > .2 ? [-.26, -.85, .42] : null, hl: .03 }; me.hs.L = { sh: 1, q: Y, C: cs, n: nL, f: fL, pole: w > .3 ? [.75, -.55, .30] : null, hl: .04 }; me.after = b => { me.after = null; if (me.has) { const m = b.palmBall('R'); me.ball.p = f < a ? vlerp(add(add(b.P[BI.chest], [0, .10, 0]), qrot(Y, cs)), m, smooth(f0, a, f)) : m; } };
        if (!fake && !act.cancel && (f >= J.rel + (me.user ? 3.2 : 0) || act.go && f >= J.rel - 5.5 * r)) { released = act.rel = true; relT = t; me.emit('release', { t, tRel, u: t / tRel }); } }
      else { const q = t - relT, dn = smooth(.42, .75, q), flick = smooth(0, .09, q); if (dn < 1) { me.hs.R = { sh: 1, q: Y, free: true, C: vlerp([J.relP[0] - .0, J.relP[1] - .15, J.relP[2] + .02], [-.32, .10, .34], dn), n: vlerp(nR, [.0, .86, .50], flick), f: vlerp([.04, .95, .30], [.03, -.45, .89], flick), pole: [-.4, -.7, .3], grip: RELAX, hl: .03, w: 1 - dn * .6 }; me.hs.L = { sh: 1, q: Y, free: true, C: vlerp([.16, J.relP[1] - .28, J.relP[2] + .02], [.36, .05, .32], smooth(.05, .6, q)), n: [.95, .2, 0], f: vlerp([-.1, .95, .3], [0, .3, .95], dn), pole: [.8, -.5, .1], grip: RELAX, w: 1 - dn * .6 }; } }
      if (f > J.rel) me.lookAt = target;
    }; return act;
  }

  // -------------------------------------------------------------- drives to the rim: lay-ups and dunks share one flight engine
  drive(A, { dunk = true, make = true, hangHold = null } = {}) {
    const me = this, m = this.hand === 'L' && !A.two, X = v => mirV(v, m), hR = m ? 'L' : 'R', hL = m ? 'R' : 'L', C = CLIPS[A.two ? '124_11' : m ? '124_06m' : '124_06'], b = this.body; this.mv = null;
    const p0 = this.pos.slice(), to = [-p0[0], 0, -p0[2]], d0 = Math.hypot(to[0], to[2]) || 1; let out = nrm([-to[0], 0, Math.max(-to[2], .12 * d0)]); const jamZ = A.reverse ? .40 : dunk ? .62 : A.float ? 0 : .55;
    let leap = Math.min(A.leap, Math.max(.95, d0 - .75)); if (dunk && d0 > A.leap + 2.4) leap = Math.min(d0 - 2.4, 3.6); const land = add(mul(out, A.float ? Math.max(1.5, leap - 1.1) : jamZ), [m ? .12 : -.12, 0, 0].map(v => v * (dunk && !A.reverse && !A.two ? 1 : 0))), pT = add(mul(nrm([-to[0], 0, -to[2]]), leap), [0, 0, 0]);
    const v0 = Math.max(2.4, Math.hypot(this.vel[0], this.vel[2])), Dg = Math.hypot(pT[0] - p0[0], pT[2] - p0[2]), fA = A.two ? 178 : Dg < 1.3 ? 83 : 74, fT = A.two ? 188 : 91.6, Tg = clamp(Dg / Math.max(3.6, v0 * .92), A.two ? .34 : .26, .74), y1 = Math.atan2(land[0] * .3 - pT[0], land[2] * .3 - pT[2]);
    this.switchTo('drive', .13); this.hold2 = false; const yaw0 = this.yaw, b0 = this.B(this.ball.p), sgn = m ? -1 : 1, spinA = (A.spin || 0) * 2 * Math.PI * sgn, side = out;
    const cv = v => { const l = len(v), m = 2.4 * Dg / Tg; return l > m ? mul(v, m / l) : v; }, hv0 = cv([this.vel[0], 0, this.vel[2]]), hv1 = cv(mul(sub(land, pT), 1 / (dunk ? .49 + Math.sqrt((A.apex || .06) / 4.4) : .53))), path = u => { const u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = (u3 - 2 * u2 + u) * Tg, c = -2 * u3 + 3 * u2, d = (u3 - u2) * Tg; return [0, 1, 2].map(i => a * p0[i] + b * hv0[i] + c * pT[i] + d * hv1[i]); };
    let t = 0, ph = 0, tf = 0, tL = 0, hs, ha, yT, T1, vy, relDone = false, hangT = 0, grip, hv = 0, ha0 = 0, yawEnd = 0, fL, drop0; const key = (k, u) => track(A[k], u); const act = this.act = { name: dunk ? 'dunk' : 'layup', anim: A, ownsBall: true, ph: 0, u: 0, make };
    const rimT = add(RIM, [land[0] * .06, BR + .045, land[2] * .06]);
    const holdAt = u => { let h = A.hold[0][1]; for (const [k, v] of A.hold) if (u >= k) h = v; return h; };
    const handsFor = (cs, qB, u, slam) => { // ball in shoulder space (body orientation qB)
      const h = holdAt(u), lat = [1, 0, 0]; const one = (s, two) => { const sg = s === 'L' ? 1 : -1, shd = [sg * .21, 0, 0], d = nrm(sub(cs, shd)); let n = mul(cross(lat, d), -1); if (two) n = nrm([sg * .92, -.05, -.38]); else { n = nrm(add(n, [sg * .30, 0, 0])); if (A.palm === 'under') n = nrm(vlerp(n, [sg * .15, -1, -.1], smooth(.4, .75, u))); if (A.palm === 'push') n = nrm(vlerp(n, [0, -.5, -.85], smooth(.4, .7, u))); } let f = d; if (!two && A.palm === 'under') f = nrm(vlerp(d, [0, .15, 1], smooth(.4, .75, u))); return { sh: 1, q: qB, C: cs, n, f, hl: .035 }; };
      if (h === '2') { me.hs.L = one('L', true); me.hs.R = one('R', true); } else { const main = h === 'R' ? hR : hL, oth = main === 'L' ? 'R' : 'L'; me.hs[main] = one(main, false); if (A.free && h === 'R') { const c = X(track(A.free, u)), sg = oth === 'L' ? 1 : -1; me.hs[oth] = { sh: 1, q: qB, free: true, C: c, n: nrm([sg * .4, .85, -.2]), f: nrm([sg * .35, .15, .9]), grip: SPREAD, hl: .06 }; } else if (h === 'L') { me.hs[oth] = { sh: 1, q: qB, free: true, C: [oth === 'L' ? .42 : -.42, -.42, .26], n: [oth === 'L' ? .9 : -.9, .3, 0], f: [0, -.2, 1], grip: SPREAD, hl: .06 }; } }
      me.after = bd => { me.after = null; if (!me.has) return; if (h === '2') me.ball.p = add(add(bd.P[BI.chest], qrot(bd.G[BI.chest], [0, .10, 0])), [0, 0, 0]) && vlerp(bd.palmBall('L'), bd.palmBall('R'), .5); else me.ball.p = bd.palmBall(h === 'R' ? hR : hL); };
    };
    const slamHands = (w) => { };
    act.step = dt => {
      t += dt; act.t = t; act.Tg = Tg; me.y = 0;
      if (ph === 0) { // gather: the captured last two steps
        const u = clamp(t / Tg), f = lerp(fA, fT, u); sample(C, f, me.P); me.P.hip[0] = me.P.hip[2] = 0; if (f > fT - 1.2) me.P.c = me.P.c || (A.two ? 3 : m ? 2 : 1); { const q = path(u); me.pos[0] = q[0]; me.pos[2] = q[2]; }
        if (A.euro) { const lt = [Math.cos(y1), 0, -Math.sin(y1)], w = A.euro * sgn * -(Math.sin(u * Math.PI * 1.0) * (u < .55 ? 1 : 1)) * .62; me.pos[0] += lt[0] * w; me.pos[2] += lt[2] * w; me.bodyFx = [.05, .08, 0, Math.cos(u * Math.PI) * .30 * sgn]; } else if (dunk) me.bodyFx = [.04 * Math.sin(u * Math.PI), .08, 0, 0];
        me.vel = mul(sub(me.pos, me.oldP), 1 / Math.max(dt, .001)); me.speed = Math.min(6, len(me.vel)); const pre = (A.pre || 0) * sgn; me.yaw = yaw0 + M.wrap(y1 + pre - yaw0) * smooth(0, .8, u); me.lookAt = RIM; if (len(sub(me.pos, me.oldP)) > 1) me.pos = me.oldP;
        // ball: secure from the dribble into both hands, swing hip to hip
        const sh = me.B(add(b.P[BI.chest], [0, .1, 0])), g = smooth(0, .32, u), sw = X([-.22 + .30 * smooth(.35, .8, u), -.34 - .10 * Math.sin(u * Math.PI), .34]), st = sub(b0, sh), cs = u < .92 ? vlerp(st, vlerp(sw, X(A.ball[0][1]), smooth(.55, .95, u)), g) : X(A.ball[0][1]); const Y = qy(me.yaw); for (const s of 'LR') { const sg = s === 'L' ? 1 : -1; me.hs[s] = { sh: 1, q: Y, C: cs, n: [sg * .92, .05, -.35], f: [-sg * .15, .05, 1], hl: s === hR ? .02 : .05, w: s === hR ? 1 : g }; } me.after = bd => { me.after = null; if (me.has) { const c = add(add(bd.P[BI.chest], [0, .1, 0]), qrot(Y, cs)); me.ball.p = g < .9 ? c : vlerp(bd.palmBall('L'), bd.palmBall('R'), .5); } };
        if (u >= 1) { ph = 1; act.ph = 1; tf = Math.max(0, t - Tg); me.emit('takeoff'); me.pendNext = .11; yT = me.P.hip[1] * b.hipScale; // solve the jump so the hand really gets to the rim at u = 1
          const qE = qmul(M.qeul(...(A.hip ? key('hip', 1) : [0, 0, 0])), qx((A.spine ? key('spine', 1)[0] : 0) * .7)), sR = qrot(qE, [A.two || A.hold.at(-1)[1] === '2' ? 0 : -.21, .60, .02]), L = (b.len.Larm[0] + b.len.Larm[1] + b.palm * .8) * .985; if (dunk) { const hz = Math.hypot(rimT[0] - land[0], rimT[2] - land[2]) - Math.abs(sR[2]) * (A.reverse ? -1 : 1) * .6; hs = rimT[1] + .05 - Math.sqrt(Math.max(.05, L * L - hz * hz * .8)) - sR[1]; hs = clamp(hs, 1.55, 2.25); } else hs = 1.13 * b.hipScale + (A.float ? .42 : .60); ha = hs + (A.apex || .06); const g = G * (dunk ? .90 : .95); vy = Math.sqrt(2 * g * (ha - yT)); T1 = vy / g + Math.sqrt(2 * (ha - hs) / g); act.T1 = T1; act.g = g; act.hs = hs; me.vA = mul(sub(land, pT), 1 / T1); me.pos[0] += me.vA[0] * tf; me.pos[2] += me.vA[2] * tf; }
        return;
      }
      if (ph === 1) {
        tf += dt; const u = clamp(tf / T1); act.u = u; me.air = true; const w = A.mocap ? 0 : smooth(0, .28, u); sample(C, A.two ? lerp(188, 199, u) : lerp(91.6, A.mocap ? 103 : 104, u), me.P); const e = u; me.pos[0] = lerp(pT[0], land[0], e); me.pos[2] = lerp(pT[2], land[2], e); me.vel = me.vA; const hy = yT + vy * tf - .5 * act.g * tf * tf; me.P.hip = [0, hy / b.hipScale, 0]; me.P.c = 0;
        const su = u + .06 * Math.sin(u * 2 * Math.PI) * -1, sp = spinA ? spinA * smooth(-.18, 1.02, su) - spinA * smooth(-.18, 1.02, 0) * (1 - u) : 0; me.yaw = y1 + (A.pre || 0) * sgn * (1 - u) + sp;
        if (!A.mocap) { const hp = key('hip', u), sn = key('spine', u); mixQ(me.P, 0, M.qeul(hp[0], hp[1] * sgn, hp[2] * sgn), w); for (const bn of ['spine', 'spine1', 'chest']) mixQ(me.P, BI[bn], M.qeul(sn[0] / 3, sn[1] / 3 * sgn, sn[2] / 3 * sgn), w); mixQ(me.P, BI.neck, qx(-sn[0] * .3), w); mixQ(me.P, BI.head, qx(-sn[0] * .25), w); legs(me.P, key(m ? 'R' : 'L', u), key(m ? 'L' : 'R', u), w, .55 * smooth(0, .3, u)); }
        else { const sn = key('spine', u); for (const bn of ['spine1', 'chest']) mixQ(me.P, BI[bn], qmul(getQ(me.P, BI[bn]), M.qeul(sn[0] / 2, sn[1] / 2 * sgn, sn[2] / 2 * sgn)), 1); }
        me.lookAt = add(RIM, [0, -.1, 0]); me.lookW = spinA && u < .55 ? 0 : A.reverse ? .5 : .8; const qB = me.body.G[BI.chest]; let cs = X(key('ball', u)); const slam = dunk ? smooth(.80, .985, u) : 0;
        if (slam > 0) { const sc = add(b.P[BI.chest], qrot(qB, [0, .1, 0])), rl = qrot(qinv(qB), sub(rimT, sc)); cs = vlerp(cs, rl, slam); } handsFor(cs, qB, u, slam); for (const s of 'LR') if (me.hs[s]) me.hs[s].grip = me.hs[s].free ? SPREAD : BALLGRIP;
        if (u >= 1) { relDone = true; const mk = typeof make === 'function' ? make() : make; if (dunk) { me.emit('slam', { make: mk, A }); ph = mk ? 2 : 3; } else { me.emit('lay', { A, p: me.ball.p.slice() }); ph = 3; } act.ph = ph; me.pendNext = .09; tL = 0; hangT = 0; yawEnd = me.yaw; drop0 = { y: me.P.hip[1] * b.hipScale, v: vy - act.g * T1 }; ha0 = -.10; hv = 1.5 * clamp(len(me.vA) / 3); const gd = nrm([land[0], 0, land[2]]); grip = add(RIM, mul(gd, RIMR)); act.grip = grip; }
        return;
      }
      if (ph === 2) { // hang on the rim: pendulum below the grip
        hangT += dt; const Lp = drop0.L ||= clamp(grip[1] - drop0.y, .9, 1.42), hold = (A.hang || .5) + (hangHold && hangHold() ? 1.1 : 0); const k = smooth(0, .22, hangT); const Lh = lerp(Lp, 1.30, k); hv += (-G / 1.3 * Math.sin(ha0) - hv * 1.1) * dt; ha0 += hv * dt; const gd = nrm([land[0], 0, land[2]]), sg = A.reverse ? -1 : 1, off = -.10 + Math.sin(ha0) * Lh; act.bend = 1 + hangT;
        const tx = add(grip, mul(gd, .16 - Math.sin(ha0) * Lh * .8)); const px = lerp(me.pos[0], tx[0], 1 - Math.pow(.5, dt / .06)), pz = lerp(me.pos[2], tx[2], 1 - Math.pow(.5, dt / .06)); me.vel = [(px - me.pos[0]) / Math.max(dt, .001), 0, (pz - me.pos[2]) / Math.max(dt, .001)]; me.pos[0] = px; me.pos[2] = pz; me.air = true; me.P.c = 0; const hy = lerp(drop0.y, grip[1] - 1.30 * Math.cos(ha0), k); me.P.hip = [0, hy / b.hipScale, 0]; me.yaw = yawEnd;
        const pt = (-ha0 * .9) * sg; mixQ(me.P, 0, qx(pt + .05), 1); for (const bn of ['spine', 'spine1', 'chest']) mixQ(me.P, BI[bn], qx(lerp((A.spine?.at(-1)[1][0] || .3) / 3, -.04, k)), 1); const kn = lerp(1.0, .55 + .5 * Math.sin(hangT * 5 + 1), k), a0 = A.L?.at(-1)[1] || [.4, .1, .9], a1 = A.R?.at(-1)[1] || [.4, .1, .9]; legs(me.P, vlerp(a0, [.30 - ha0, .14, kn + .35], k), vlerp(a1, [.14 - ha0 * 1.2, .14, kn], k), 1, .6);
        const both = A.hold.at(-1)[1] === '2' || hangT > .16, inw = mul(gd, -1), lt = [gd[2], 0, -gd[0]], th = smooth(0, .07, hangT); for (const s of 'LR') { const isM = s === hR || A.hold.at(-1)[1] === '2'; if (!isM && !both) continue; const lsg = (s === 'L' ? 1 : -1) * (A.reverse ? -1 : 1), o = both ? lsg * -.105 : 0, dirv = mad(inw, lt, 0), rp = nrm(add(gd, mul(lt, o / RIMR))), on = add(RIM, mul(rp, RIMR + .012)); const fv = nrm(add(mul(rp, -1), [0, -.25, 0])), n = nrm(add([0, 1, 0], mul(rp, .15))); const C = add(on, [0, .030, 0]), wr = mad(C, fv, -b.palm * 1.02); me.hs[s] = { world: 1, free: true, C: wr, n, f: fv, grip: RIMGRIP, hl: isM ? .02 : .06 }; }
        me.lookAt = add(RIM, mul(gd, 3)); me.lookAt[1] = 1.2; me.lookW = .4; if (hangT > hold) { ph = 3; act.ph = 3; tL = 0; drop0 = { y: hy, v: 0 }; me.pendNext = .12; me.emit('letgo'); }
        return;
      }
      // fall and land with the captured landing
      tL += dt; const g2 = G * .95, hy = drop0.y + drop0.v * tL - .5 * g2 * tL * tL; const gl = 1.07; me.lookW = .7; me.lookAt = [0, 1.2, 9];
      if (!fL) { me.air = true; const u = smooth(0, .28, tL); sample(C, A.two ? 203 : 110.5, _tp); for (let i = 0; i < MAIN; i++) mixQ(me.P, i, getQ(_tp, i), Math.min(1, dt / .07)); me.P.hip = [0, hy / b.hipScale, 0]; me.P.c = 0; const vv = A.float || !dunk ? mul(me.vA, .55) : mul(out, .5); me.pos[0] += vv[0] * dt; me.pos[2] += vv[2] * dt; me.vel = vv; if (hy <= gl) { fL = A.two ? 205 : 113.8; me.pendNext = .10; me.emit('land', drop0.y); } return; }
      fL += dt * 30 * .95; me.yaw = M.wrap(me.yaw); sample(C, fL, me.P); me.P.hip[0] = me.P.hip[2] = 0; me.P.c = 3; const vv = mul(me.vel, Math.pow(.5, dt / .1)); me.vel = vv; me.pos[0] += vv[0] * dt; me.pos[2] += vv[2] * dt; if (fL > (A.two ? 215 : 124)) { me.lookW = undefined; me.vel = [0, 0, 0]; me.switchTo('x', .16); return false; }
    }; return act;
  }

  // -------------------------------------------------------------- defence and misc
  jumpUp({ reach = 1, target = null, h = .62, block = true } = {}) { // contest / rebound
    const me = this, C = CLIPS['124_05'], v0 = mul(this.vel, .55); let f = 91, t = 0; this.switchTo('jump', .09); this.mv = null; const act = this.act = { name: block ? 'block' : 'board', ownsBall: false, t: 0 };
    act.step = dt => { t += dt; act.t = t; f += dt * 30 * 1.1; if (f > 118) { me.switchTo('x', .12); return false; } sample(C, f, me.P); if (me.P.hip[1] > 1.13) me.P.hip[1] = 1.13 + (me.P.hip[1] - 1.13) * h / .43; me.P.hip[0] = me.P.hip[2] = 0; me.air = me.P.c === 0; const tw = me.cmd.face ? Math.atan2(me.cmd.face[0] - me.pos[0], me.cmd.face[2] - me.pos[2]) : me.yaw; me.yaw += M.wrap(tw - me.yaw) * (1 - Math.pow(.5, dt / .1)); const k = f < 112 ? 1 : Math.pow(.5, (f - 112) / 4); me.vel = mul(v0, k); me.pos[0] += me.vel[0] * dt; me.pos[2] += me.vel[2] * dt; const w = smooth(91, 96, f) * (1 - smooth(110, 117, f)); act.w = w;
      if (block) { me.hs.R = { sh: 1, q: qy(me.yaw), free: true, C: [-.20, .60, .24], n: [0, .15, -1], f: [.05, 1, .15], grip: SPREAD, w }; me.hs.L = { sh: 1, q: qy(me.yaw), free: true, C: [.42, .30, .25], n: [.3, .2, -.9], f: [.3, .9, .3], grip: SPREAD, w: w * .8 }; } else for (const s of 'LR') me.hs[s] = { sh: 1, q: qy(me.yaw), free: true, C: [s === 'L' ? .16 : -.16, .58, .22], n: [s === 'L' ? .8 : -.8, -.1, -.6], f: [0, 1, .1], grip: SPREAD, w }; }; return act;
  }
  handsUp(w = 1) { for (const s of 'LR') this.hs[s] = { sh: 1, q: qy(this.yaw), free: true, C: [s === 'L' ? .34 : -.26, s === 'R' ? .52 : -.05, .36], n: [s === 'L' ? .3 : -.1, .1, -1], f: [s === 'L' ? .3 : 0, .95, .2], grip: SPREAD, w: w * .9, hl: .08 }; }
  steal() { if (this.act) return null; const me = this, s = Math.random() < .5 ? 'L' : 'R'; let t = 0; const act = this.swipe = { t: 0, s }; act.step = dt => { act.t += dt; const u = act.t / .42, w = Math.sin(Math.PI * clamp(u)); const sg = s === 'L' ? 1 : -1; me.hs[s] = { free: true, C: [sg * lerp(.40, -.05, smooth(.2, .7, u)), .95 - .15 * w, .38 + .30 * w], n: [sg * .5, .6, -.3], f: [-sg * .5, -.1, 1], grip: SPREAD, w }; if (u >= 1) me.swipe = null; }; return act; }
}
const handQ = (s, n, f) => { const sg = s === 'L' ? 1 : -1; n = nrm(n); f = nrm(mad(f, n, -dot(f, n))); const X = mul(f, sg); return M.qmat(X, n, cross(X, n)); };
const rand = M.rand;
const legs = (P, l, r, w, foot) => { for (const [s, k, sg] of [['L', l, 1], ['R', r, -1]]) { mixQ(P, BI[s + 'thigh'], qmul(qz(k[1] * sg), qx(-k[0])), w); mixQ(P, BI[s + 'shin'], qx(k[2]), w); mixQ(P, BI[s + 'foot'], qx(foot), w); mixQ(P, BI[s + 'toe'], qx(.12), w); } };
export const BALLGRIP = { curl: .34, spread: .55, thumb: .10 }, RELAX = { curl: .42, spread: .12, thumb: .3 }, SPREAD = { curl: .14, spread: .6, thumb: -.1 }, RIMGRIP = { curl: 1.35, spread: .05, thumb: .3 };
