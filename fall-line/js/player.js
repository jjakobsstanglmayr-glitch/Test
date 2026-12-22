// Movement: powder skiing / riding, air rotation, wingsuit aerodynamics, landings, trick scoring.
import * as T from '../vendor/three.module.min.js';
import { height, normal, snowAt, base } from './world.js';
import { GRABS, basis, clamp, lerp } from './rider.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), g = 9.81, GA = 7.7 /* a little extra hang time for tricks */, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Player {
  constructor(on) {
    this.on = on; this.pos = V(); this.vel = V(); this.q = new T.Quaternion(); this.w = V(); this.h = V(0, 0, 1); this.n = V(0, 1, 0); this.mode = 'ski'; this.lastGear = 'ski'; this.air = false; this.root = new T.Matrix4(); this.vis = V();
    this.s = { mode: 'ski', c: .2, e: 0, air: false, spin: 0, flip: 0, grab: null, tweak: 0, speed: 0, brake: 0, tuck: 0, crash: 0, look: 0, flare: 0, roll: 0, tuckW: 0 };
    this.score = 0; this.best = 0; this.reset(0, 0, V(0, 0, 1));
  }
  reset(x, z, dir) {
    this.pos.set(x, height(x, z), z); this.vel.copy(dir).multiplyScalar(2); this.h.copy(dir).normalize(); this.air = false; this.edge = 0; this.sw = false; this.swA = 0; this.skid = 0; this.charge = 0; this.brake = 0; this.lean = 0; this.bs = 1; this.comp = 0; this.compV = 0; this.sink = .0; this.slip = 0; this.crashT = 0; this.w.set(0, 0, 0); this.roll = 0; this.wRoll = 0; this.wFlip = 0; this.aoa = .2; this.airT = 0; this.t2g = 9; this.grabs = []; this.rx = this.ry = this.rz = 0; this.prox = 0; this.combo = 0; this.comboT = 0; this.safe = null;
    normal(x, z, .8, this.n); basis(M1, this.n, this.h); this.q.setFromRotationMatrix(M1); this.s.crash = 0; this.s.c = .2; this.pose(0);
  }
  equip(m) {
    if (m === this.mode || this.crashT > 0) return; const from = this.mode;
    if (m === 'wing') { if (!this.air) { this.vel.addScaledVector(this.n, 5.5).addScaledVector(this.h, 7).addScaledVector(UP, 3.5); this.takeoff(); } this.roll = 0; this.aoa = .1; this.prox = 0; this.wT = 0; this.wRoll = this.wFlip = 0; }
    else { this.lastGear = m; if (!this.air) { this.vel.addScaledVector(this.n, 1.9); this.takeoff(); } if (from === 'wing') { this.w.set(0, 0, 0); this.rx = this.ry = this.rz = 0; this.airT = 0; this.sw = false; this.fromWing = true; } }
    this.mode = m; this.on('gear', m, from);
  }
  takeoff() { this.air = true; this.airT = 0; this.held = false; this.rx = this.ry = this.rz = 0; this.grabs = []; this.takeY = this.pos.y; this.grab = null; this.pos.y += .02; this.t2g = 2; this.w.set(0, 0, 0); }
  step(dt, I) {
    const s = this.s; if (this.crashT > 0) return this.tumble(dt); this.comboT -= dt; if (this.comboT < 0) this.combo = 0;
    if (this.air) this.mode === 'wing' ? this.fly(dt, I) : this.airStep(dt, I); else this.ground(dt, I);
    this.comp += this.compV * dt; this.compV += (-this.comp * 130 - this.compV * 15) * dt;
  }
  ground(dt, I) {
    const p = this.pos, v = this.vel, n = this.n; normal(p.x, p.z, .75, n); const snow = snowAt(p.x, p.z), deep = clamp((snow - .8) / 2, 0, 1);
    const sp = v.length(); let h = this.h; h.addScaledVector(n, -h.dot(n)).normalize(); const side = V().crossVectors(n, h);  // left
    v.y -= g * dt; const vn = v.dot(n), dir = this.sw ? -1 : 1;
    // steering tips the edges; carve radius tightens with speed until lateral grip runs out
    this.edge = damp(this.edge, I.x, 7, dt); const e = this.edge, fast = Math.max(6, sp); let om = e * Math.min(2.3, .9 + 14 / fast * (I.slash ? 2.1 : 1)); if (om * side.y > 0) om *= clamp(.5 - h.y * 2, 0, 1); // no carving yourself uphill
    const vf0 = v.dot(h), vs0 = v.dot(side); om += clamp(Math.atan2(vs0, Math.max(1, vf0)), -.8, .8) * (I.slash ? .3 : 1.6) * (1 - Math.abs(e) * .75) * (sp > 1.5 ? 1 : 0);
    const seek = clamp(n.dot(side) * 1.0, -1, 1) * (sp < 5 ? 2.6 : .5) * (1 - .6 * Math.abs(e)) * (I.y < -.2 ? .2 : 1); om += this.sw ? seek * .6 : seek; // bases seek the fall line
    h.applyAxisAngle(n, om * dt); side.crossVectors(n, h);
    let vf = v.dot(h), vs = v.dot(side); const brake = I.y < -.2 ? -I.y : 0, tuck = I.y > .2 ? I.y : 0;
    const grip = (I.slash ? 7 : 12.5 + 9 * Math.abs(e)) * (1 - brake * .3), dv = Math.min(Math.abs(vs), grip * dt); vs -= Math.sign(vs) * dv; const cut = grip * dt;
    this.slip = damp(this.slip, clamp(Math.abs(vs) / 7 + Math.abs(e) * Math.min(1, sp / 13) * .75 + brake * Math.min(1, sp / 7), 0, 1.6), 12, dt);
    const kd = lerp(.0068, .0044, tuck) + deep * .0008 + Math.abs(e) * .0016, fr = (.045 + deep * .02) * g * n.y + brake * 9.5 + (I.slash ? 2.2 : 0) + (snow < .7 ? 3 : 0);
    vf -= Math.sign(vf) * Math.min(Math.abs(vf), (fr + kd * vf * vf) * dt); if (tuck && vf < 5.5) vf += 3.6 * dt; if (brake && sp < 1.2) { vf *= .9; vs *= .9; }
    const keep = Math.min(vn, 0); v.copy(h).multiplyScalar(vf).addScaledVector(side, vs).addScaledVector(n, vn > 0 ? vn : 0);
    this.brake = damp(this.brake || 0, brake * Math.min(1, sp / 3), 8, dt); if (brake < .1) this.bs = e > 0 ? 1 : -1; this.skid = damp(this.skid, (this.bs || 1) * this.brake * 1.25 + (I.slash ? e * .75 : 0) + clamp(-vs * .03, -.4, .4), 9, dt);
    this.swA = damp(this.swA, this.sw ? Math.PI * Math.sign(this.swA || 1) : 0, 6, dt); if (I.sw) { this.sw = !this.sw; if (!this.swA) this.swA = .01; }
    // charge / pop
    if (I.jump) this.charge = Math.min(1, this.charge + dt * 1.9); else if (this.charge > 0) { const c = this.charge; this.charge = 0; v.addScaledVector(n, 2.0 + 3.6 * c).addScaledVector(UP, 1.1 + 1.7 * c); p.addScaledVector(v, dt); this.takeoff(); this.w.set(I.y * 1.0, I.x * 1.5, 0); this.on('pop', c); this.comp = -.12; return; }
    p.addScaledVector(v, dt); const gh = height(p.x, p.z), gap = p.y - gh;
    if (gap <= 0) { p.y = gh; const n2 = normal(p.x, p.z, .75, V()), into = v.dot(n2); if (into < 0) { v.addScaledVector(n2, -into); this.compV += -into * .35 * Math.min(1, 1); if (into < -9) this.on('thump', -into); } }
    else if (gap < .10 + sp * .0085 && !(this.air)) { p.y = gh; const n2 = normal(p.x, p.z, .75, V()), o = v.dot(n2); if (o > 0) v.addScaledVector(n2, -o); this.comp = Math.max(-.12, this.comp - gap * .5); }
    else this.takeoff();
    this.sink = damp(this.sink, deep * (.10 + .20 * Math.exp(-sp / 9) + .09 * Math.abs(e)), 6, dt); if (sp > 4 && snow > 2 && n.y > .7) this.safe = [p.x, p.z, h.clone()];
    // lean into the turn: balance of gravity and centripetal force
    const lat = om * vf, lean = clamp(Math.atan2(lat, g) * .72, -.95, .95) * (sp > 2 ? 1 : .2); this.lean = damp(this.lean || 0, lean, 8, dt); // positive = left turn = lean left
    const up = V().copy(n).lerp(UP, .45).normalize().addScaledVector(side, Math.tan(this.lean) * .8).normalize(); const f = V().copy(h).applyAxisAngle(n, this.swA + this.skid); basis(M1, up, f.addScaledVector(n, -f.dot(n)), null); // board stays on snow, body inclines
    // rebuild so skis follow the slope plane along travel but roll with the edge
    const fw = f.normalize(), u2 = up.addScaledVector(fw, -up.dot(fw)).normalize(); M1.makeBasis(V().crossVectors(u2, fw), u2, fw); Q1.setFromRotationMatrix(M1); this.q.slerp(Q1, 1 - Math.exp(-16 * dt));
    if (this.on('hazard', p)) this.crash(sp);
  }
  airStep(dt, I) {
    const v = this.vel, p = this.pos; this.airT += dt; v.y -= GA * dt; const sp = v.length(); v.addScaledVector(v, -.0016 * sp * dt); const w = this.w, s = this.s;
    const ax = V(0, 1, 0).applyQuaternion(this.q), tn = this.landN || UP, k = (this.trickSpeed || 1) * (I.slash ? 1.45 : 1) * (this.grab ? 1.08 : 1), RF = 3.7 * k, RS = 4.3 * k, RC = 3.0 * k; let wantC = I.cork || 0; if (this.t2g < .7 && this.airT > .5) wantC = 0; let wantF = I.y, wantS = I.x, tx = wantF * RF, ty = wantS * RS, tz = wantC * RC;
    const inv = Q1.copy(this.q).invert(), ub = V().copy(this.t2g < .9 ? tn : V().copy(UP).lerp(tn, .5).normalize()).applyQuaternion(inv), sgn = Math.sign, al = ax.dot(tn);
    // rotation still needed about the flip axis; past a quarter turn the rider commits and finishes it
    let ex = Math.atan2(ub.z, ub.y); if (Math.abs(w.x) > .9 && sgn(ex) !== sgn(w.x) && Math.abs(ex) > .9) ex += 2 * Math.PI * sgn(w.x); const ez = Math.atan2(-ub.x, Math.max(.2, ub.y));
    const t = Math.max(.18, this.t2g - .12); if (wantF && Math.abs(ex) < 1.25 && this.t2g < .5 + Math.abs(ex) / RF && this.airT > .5) wantF = 0;   // spotting the landing beats a held key
    if (wantS && this.t2g < .38 && this.airT > .5) wantS = 0;
    if (!wantF && !wantC) { tx = sgn(ex) * Math.min(Math.abs(ex) * 4, Math.max(RF, Math.min(6.4, Math.abs(ex) / t))); tz = ub.y > .3 ? ez * (this.t2g < .9 ? 6 : 3) : 0; } // rolling level while inverted would turn a flip into a 180
    if (!wantS) {
      if (al > .35 && !wantC) { // ease out on the next clean 180, never past it
        const f = V(0, 0, 1).applyQuaternion(this.q), l = V().copy(v).addScaledVector(tn, -v.dot(tn)); ty = 0;
        if (l.length() > 2) { l.normalize(); f.addScaledVector(tn, -f.dot(tn)).normalize(); let a = Math.atan2(V().crossVectors(f, l).dot(tn), f.dot(l)); if (Math.abs(a) > Math.PI / 2) a = wrapA(a + Math.PI); if (Math.abs(w.y) > 1 && sgn(a) !== sgn(w.y) && Math.abs(a) > .5 && Math.PI - Math.abs(a) < RS * this.t2g) a += Math.PI * sgn(w.y); ty = sgn(a) * Math.min(Math.abs(a) * 4.5, Math.max(RS, Math.min(6.5, Math.abs(a) / t))); }
      } else ty = w.y * .8;
    }
    w.x = damp(w.x, tx, wantF ? 3.8 : 7, dt); w.y = damp(w.y, ty, wantS ? 4 : 7, dt); w.z = damp(w.z, tz, 5, dt); this.rx += w.x * dt; this.ry += w.y * dt; this.rz += w.z * dt;
    const L = w.length(); p.addScaledVector(ax, .9); if (L > 1e-4) this.q.multiply(Q1.setFromAxisAngle(V().copy(w).divideScalar(L), L * dt)).normalize(); p.addScaledVector(V(0, 1, 0).applyQuaternion(this.q), -.9); p.addScaledVector(v, dt);
    // grabs
    const G = I.grab && this.airT > .12 ? GRABS[this.mode][I.grab][I.gdir] : null; if (G && !this.grab) { this.grab = G; this.gT = 0; } if (this.grab) { if (!I.grab) { if (this.gT > .22) this.grabs.push([this.grab[0], this.gT]); this.grab = null; } else { this.gT += dt; } }
    const c = V(p.x, p.y, p.z).addScaledVector(V(0, 1, 0).applyQuaternion(this.q), .9), gh = height(p.x, p.z), low = Math.min(p.y, c.y - .55); if ((this.pt = (this.pt || 0) + 1) % 5 === 0) this.predict();
    if (low <= gh && this.airT > .06) this.land(gh); else if (this.on('hazard', c)) this.crash(sp);
  }
  predict() { const p = V().copy(this.pos), v = V().copy(this.vel); let t = 0; for (; t < 3; t += .06) { v.y -= GA * .06; p.addScaledVector(v, .06); if (p.y < height(p.x, p.z)) break; } this.t2g = t; this.landN = normal(p.x, p.z, 2.5, this.landN || V()); }
  land(gh) {
    const p = this.pos, v = this.vel, n = normal(p.x, p.z, 1.2, V()); const imp = -v.dot(n), up = V(0, 1, 0).applyQuaternion(this.q), f = V(0, 0, 1).applyQuaternion(this.q), al = up.dot(n);
    const t = V().copy(v).addScaledVector(n, Math.max(0, imp)), sp = t.length(); f.addScaledVector(n, -f.dot(n)).normalize(); const td = sp > 1 ? V().copy(t).normalize() : f.clone(); const a = Math.atan2(V().crossVectors(td, f).dot(n), f.dot(td)), off = Math.min(Math.abs(a), Math.PI - Math.abs(a)); const soft = clamp((snowAt(p.x, p.z) - .5) / 2, 0, 1);
    p.y = gh; if (this.grab) { if (this.gT > .22) this.grabs.push([this.grab[0], this.gT]); this.grab = null; }
    if (al < .26 || imp > lerp(13, 25, soft) || (off > 1.3 && imp > 5 && sp > 6)) { this.crash(sp, imp); return; }
    const clean = al > .72 && off < .5; v.copy(t).multiplyScalar(clean ? .985 : .72); this.air = false; this.sw = Math.abs(a) > Math.PI / 2; this.swA = a; this.h.copy(td); this.edge = 0; this.n.copy(n); this.compV += Math.min(7, imp * .55); this.sink = .3; this.on('land', imp, sp, clean, p); this.scoreAir(clean, imp); this.lean = 0; this.skid = 0;
  }
  scoreAir(clean, imp) {
    const T0 = this.airT; if (T0 < .55 && !this.fromWing) return; const board = this.mode === 'board', sp = Math.round(Math.abs(this.ry) / Math.PI) * 180, fl = Math.round(Math.abs(this.rx) / (2 * Math.PI)), cork = Math.abs(this.rz) > 2.2 || (fl && sp >= 360); const nm = []; let pts = Math.round(T0 * T0 * 90);
    if (cork && sp >= 360) nm.push((fl > 1 ? ['', '', 'Double ', 'Triple '][Math.min(3, fl)] : '') + 'Cork ' + sp); else { if (fl) nm.push((['', '', 'Double ', 'Triple '][Math.min(3, fl)] || '') + (this.rx > 0 ? 'Frontflip' : 'Backflip')); if (sp) nm.push((board ? (this.ry > 0 ? 'Backside ' : 'Frontside ') : '') + sp); }
    pts += sp * 1.6 + fl * 700 + (cork ? 350 : 0); for (const [k, t] of this.grabs) { nm.push(k); pts += (STYLE.has(k) ? 420 : 220) + t * 420; } const drop = this.takeY - this.pos.y; if (this.fromWing) { nm.unshift('Wing-to-' + (board ? 'board' : 'ski')); pts += 900; this.fromWing = false; } else if (!nm.length) { if (T0 < .9) return; nm.push(drop > 14 ? 'Cliff drop ' + Math.round(drop) + ' m' : 'Air'); }
    if (this.sw) { nm.push('to switch'); pts *= 1.1; } if (!clean) pts *= .4; this.combo++; this.comboT = 7; pts = Math.round(pts * (1 + (this.combo - 1) * .25) / 10) * 10; this.score += pts; this.on('trick', nm.join(' + '), pts, clean, this.combo, T0);
  }
  fly(dt, I) {
    const v = this.vel, p = this.pos, sp = Math.max(1, v.length()), d = V().copy(v).divideScalar(sp), s = this.s; this.airT += dt; this.wT += dt;
    // pilot input sets angle of attack and bank, air does the rest
    this.aoa = damp(this.aoa, I.y > 0 ? lerp(.17, -.06, I.y) : lerp(.17, .46, -I.y), 3.2, dt); this.roll = damp(this.roll, -I.x * 1.12, 2.6, dt); const open = clamp(this.wT * 1.8, 0, 1) * (1 - .55 * (I.jump ? 1 : 0));
    const trick = I.cork || (I.jump ? I.x : 0) || 0; if (trick || Math.abs(wrapA(this.wRoll)) > .05) { const t0 = this.wRoll; this.wRoll += (trick ? trick * 6.2 : -clamp(wrapA(this.wRoll) * 5, -4, 4)) * dt; this.wAcc = (this.wAcc || 0) + (this.wRoll - t0); if (Math.abs(this.wAcc) > 6.1) { this.wAcc = 0; this.combo++; this.comboT = 7; const q = 300 * this.combo; this.score += q; this.on('trick', 'Barrel roll', q, true, this.combo, 0); } } else { this.wRoll = 0; this.wAcc = 0; }
    const flip = I.jump && Math.abs(I.y) > .3 && !I.x ? I.y : 0; if (flip || Math.abs(wrapA(this.wFlip)) > .05) { const f0 = this.wFlip; this.wFlip += (flip ? flip * 4.6 : clamp(-wrapA(this.wFlip) * 5, -4.6, 4.6)) * dt; this.fAcc = (this.fAcc || 0) + this.wFlip - f0; if (Math.abs(this.fAcc) > 6.1) { const nm = this.fAcc > 0 ? 'Wingsuit frontflip' : 'Wingsuit backflip'; this.fAcc = 0; this.combo++; this.comboT = 7; const q = 400 * this.combo; this.score += q; this.on('trick', nm, q, true, this.combo, 0); } } else { this.wFlip = 0; this.fAcc = 0; }
    const st = this.aoa > .38 ? 1 - (this.aoa - .38) * 2.5 : 1, CL = clamp(this.aoa * 3.25, -.3, 1.3) * open * st, CD = .105 + .62 * this.aoa * this.aoa * 2 + .05 * Math.abs(this.roll) * .5, k = .0086 * sp * sp;
    const right = V().crossVectors(d, UP).normalize(), lu = V().crossVectors(right, d).normalize(); const lift = lu.clone().multiplyScalar(Math.cos(this.roll)).addScaledVector(right, Math.sin(this.roll)); 
    v.addScaledVector(lift, Math.min(k * CL, 34) * dt).addScaledVector(d, -k * CD * (.35 + .65 * open) * dt); v.y -= g * dt; p.addScaledVector(v, dt);
    d.copy(v).normalize(); right.crossVectors(d, UP).normalize(); const f = d.clone().applyAxisAngle(right, this.aoa * .8), u = V().crossVectors(right, f).applyAxisAngle(f, this.roll + this.wRoll); if (this.wFlip) { const s0 = V().crossVectors(u, f); f.applyAxisAngle(s0, this.wFlip); u.applyAxisAngle(s0, this.wFlip); } M1.makeBasis(V().crossVectors(u, f), u, f); Q1.setFromRotationMatrix(M1); this.q.slerp(Q1, 1 - Math.exp(-(this.wT < .8 ? 5 : 13) * dt)); this.h.set(v.x, 0, v.z).normalize();
    s.flare = clamp((this.aoa - .2) * 3.5, 0, 1); s.roll = this.roll; s.tuckW = damp(s.tuckW, I.y > .3 || I.jump ? .55 * Math.max(I.y, I.jump ? 1 : 0) : 0, 6, dt);
    const c = V(0, .9, 0).applyQuaternion(this.q).add(p), gh = height(c.x, c.z); this.agl = c.y - gh; if (this.agl < 16 && this.wT > 1.2) { const q = (16 - this.agl) * sp * dt * .55; this.prox += q; this.score += q; }
    if (this.agl < .75) { const n = normal(c.x, c.z, 1.5, V()), vn = -v.dot(n); if (this.prox > 50) this.on('trick', 'Proximity', Math.round(this.prox / 10) * 10, true, 1, 0); if (vn < 9 && n.y > .5) { this.mode = this.lastGear; this.on('gear', this.mode, 'wing'); p.set(c.x, gh, c.z); v.addScaledVector(n, vn).multiplyScalar(.8); basis(M1, n, V().copy(v)); this.q.setFromRotationMatrix(M1); this.air = false; this.n.copy(n); this.h.copy(v).normalize(); this.swA = 0; this.sw = false; this.lean = 0; this.compV += 5; this.on('land', 8, sp, false, p); } else this.crash(sp, vn); return; }
    if (this.on('hazard', c)) this.crash(sp);
  }
  crash(sp, imp = 5) { if (sp < 4 && imp < 9) { this.vel.multiplyScalar(-.3); return; } this.crashT = .01; if (this.mode === 'wing') { this.mode = this.lastGear; } this.w.set(4 + sp * .22, 2 * Math.random() - 1, 3 * Math.random() - 1.5); this.combo = 0; this.grab = null; this.air = true; this.on('crash', sp, imp); if (this.vel.dot(normal(this.pos.x, this.pos.z, 1, V())) < 0) this.vel.multiplyScalar(.8); }
  tumble(dt) {
    const p = this.pos, v = this.vel; this.crashT += dt; v.y -= g * dt; const c = V(0, .9, 0).applyQuaternion(this.q).add(p); c.addScaledVector(v, dt); const gh = height(c.x, c.z) + .28; let sp = v.length();
    if (c.y < gh) { c.y = gh; const n = normal(c.x, c.z, 1, this.n), vn = v.dot(n); if (vn < 0) v.addScaledVector(n, -vn * 1.22); const f = Math.min(sp, (7.5 + sp * .22) * dt); v.multiplyScalar(1 - f / Math.max(sp, .01)); const roll = V().crossVectors(n, v).applyQuaternion(Q1.copy(this.q).invert()); this.w.lerp(roll.multiplyScalar(.55), 1 - Math.exp(-5 * dt)); this.on('tumble', c, sp); }
    const w = this.w, L = w.length(); if (L > .01) this.q.multiply(Q1.setFromAxisAngle(V().copy(w).divideScalar(L), Math.min(L, 11) * dt)).normalize(); p.copy(c).addScaledVector(V(0, 1, 0).applyQuaternion(this.q), -.9); this.s.crash = Math.min(1, sp / 7);
    if ((this.crashT > 1.3 && sp < 2.5) || this.crashT > 5) this.recover();
  }
  recover() { const c = V(0, .9, 0).applyQuaternion(this.q).add(this.pos); this.pos.set(c.x, height(c.x, c.z), c.z); normal(c.x, c.z, 2, this.n); this.crashT = 0; this.s.crash = 0; this.air = false; const n = this.n; this.h.set(n.x, 0, n.z); if (this.h.length() < .02) this.h.set(0, 0, 1); this.h.normalize(); this.vel.copy(this.h).multiplyScalar(1.5); this.swA = 0; this.sw = false; this.skid = 0; this.lean = 0; this.w.set(0, 0, 0); this.edge = 0; this.charge = 0; this.sink = .3; }
  pose(dt, I = { x: 0, y: 0 }) {
    const s = this.s, air = this.air; s.mode = this.mode; s.air = air && !this.crashT; s.speed = this.vel.length(); s.e = damp(s.e, air ? 0 : this.edge * Math.min(1, s.speed / 8) * -1 * -1, 10, dt); const want = this.crashT ? .7 : air ? (this.grab ? .95 : Math.abs(this.w.x) > 1.8 ? .85 : this.t2g < .45 ? .12 : .42) : .20 + this.charge * .75 + Math.abs(this.edge) * .22 + this.brake * .2; s.c = clamp(damp(s.c, want, air ? 9 : 12, dt), 0, 1); const cc = s.c; s.c = clamp(cc + this.comp * 1.6, 0, 1); this._c = cc; s.spin = air ? clamp(this.w.y / 3.8, -1, 1) : 0; s.flip = this.w.x; s.grab = this.grab; s.tweak = this.grab ? clamp((this.gT - .15) * 1.8, 0, 1) : 0; s.brake = this.brake || 0; s.bs = this.bs; s.tuck = damp(s.tuck, !air && I.y > .2 && this.mode === 'ski' ? I.y : 0, 6, dt);
    this.vis.copy(this.pos); if (!air) this.vis.addScaledVector(this.n, -this.sink * .8 + .02); s.steep = damp(s.steep || 0, air ? 0 : clamp(-V(0, 0, 1).applyQuaternion(this.q).y, -.8, .8), dt ? 8 : 1e3, dt || 1); this.root.makeRotationFromQuaternion(this.q).setPosition(this.vis);
  }
  after() { this.s.c = this._c; }
}
const STYLE = new Set(['ski', 'board'].flatMap(k => Object.values(GRABS[k].X).map(q => q[0])));
const M1 = new T.Matrix4(), Q1 = new T.Quaternion();
