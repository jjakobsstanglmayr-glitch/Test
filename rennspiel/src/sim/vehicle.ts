import { clamp, clamp01, damp, lerp, wrapAngle } from '../core/math';
import { SEA_LEVEL, type Loc, type Track } from '../track/track';
import type { CarSpec } from './specs';

export interface CarInput { steer: number; throttle: number; brake: number; drift: boolean; boost: boolean; item: boolean }
export const emptyInput = (): CarInput => ({ steer: 0, throttle: 0, brake: 0, drift: false, boost: false, item: false });

export type ItemId = 'rocket' | 'oil' | 'bomb' | 'shield' | 'turbo' | 'shock';

export const GRAVITY = 25;
export const BOOST_COST = 100 / 3;
/** Lenkschärfe: Faktor auf die mögliche Querbeschleunigung. */
export const AGILITY = 1.24;
const MAX_CUT = 0.22; // größte erlaubte Abkürzung als Rundenanteil
const BRAKE = 36, REVERSE = -13;

export type CarEvent = 'land' | 'wall' | 'jump' | 'boost' | 'obstacle';

/** Arcade-Fahrzeug: Geschwindigkeit in Längs-/Queranteil, Grip baut Queranteil ab. */
export class Vehicle {
  x = 0; y = 0; z = 0; yaw = 0;
  vx = 0; vy = 0; vz = 0;
  yawRate = 0; steer = 0;
  px = 0; py = 0; pz = 0; pyaw = 0; // vorheriger Schritt für Interpolation
  pitch = 0; roll = 0;
  grounded = true; airTime = 0;
  drifting = 0; driftTime = 0; slip = 0;
  meter = 0; boostT = 0; padT = 0;
  spinT = 0; spinDir = 1; slowT = 0; safeT = 0; ghostT = 0; shieldT = 0;
  item: ItemId | null = null; rouletteT = 0;
  loc: Loc;
  progress = 0; lapsDone = 0; lapStart = 0; lapTimes: number[] = [];
  finished = false; finishTime = 0; rank = 1;
  private anchor = 0; private anchorPath = 0; private anchorS = 0; resetWhy: '' | 'cut' | 'water' | 'far' = ''; awayT = 0;
  offT = 0; stuckT = 0; wrongT = 0;
  topMul = 1;
  accelFeel = 0;
  onOffroad = 0; iceNow = false;
  input = emptyInput();
  notify: (e: CarEvent, strength: number) => void = () => {};

  constructor(readonly track: Track, readonly spec: CarSpec, readonly index: number, readonly name: string, readonly isPlayer: boolean, readonly paint: number) {
    this.loc = track.makeLoc(0, 0);
  }

  get vf() { return this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw); }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get boosting() { return this.boostT > 0 || this.padT > 0; }

  place(path: number, s: number, d: number, speed = 0) {
    const p = this.track.paths[path], q = p.point(s, d), t = p.tangent(s);
    this.x = this.px = q.x; this.z = this.pz = q.z;
    this.yaw = this.pyaw = Math.atan2(t.x, t.z);
    this.vx = t.x * speed; this.vz = t.z * speed; this.vy = 0;
    this.loc = { i: Math.round(p.wrapS(s) / p.ds) % p.n, s: p.wrapS(s), d, path, main: this.track.mainS(path, p.wrapS(s)) };
    this.y = this.py = this.track.height(path, this.loc.s, d, this.x, this.z);
    this.drifting = 0; this.steer = 0; this.yawRate = 0; this.spinT = 0; this.slowT = 0; this.boostT = 0; this.padT = 0;
    this.grounded = true; this.airTime = 0; this.offT = 0; this.stuckT = 0; this.wrongT = 0; this.awayT = 0;
    this.anchor = this.loc.main; this.anchorPath = path; this.anchorS = this.loc.s;
  }

  /** Rückkehr auf die Strecke, etwas vor einer Rampe und mit kurzer Schonzeit. */
  respawn() {
    const path = this.anchorPath, from = this.loc.main, d = this.awayT > 0 ? 0 : clamp(this.loc.d, -3, 3);
    let s = this.anchorS;
    for (const r of this.track.ramps) if (r.path === path && s > r.s0 - 4 && s < r.s0 + r.len + 6) s = r.s0 - 25;
    this.place(path, s, d, 14); this.progress += this.delta(from, this.loc.main);
    this.safeT = Math.max(this.safeT, 2.5); this.ghostT = 2;
  }

  addMeter(v: number) { this.meter = Math.min(100, this.meter + v); }

  tryBoost() {
    if (this.meter < BOOST_COST - 0.01 || this.spinT > 0 || this.boostT > 0.35) return false;
    this.meter = Math.max(0, this.meter - BOOST_COST);
    this.boostT = 1.7;
    this.notify('boost', 1);
    return true;
  }

  /** Treffer: true, wenn er wirkt (Schild/Schonzeit fangen ab). */
  hit(kind: 'spin' | 'shove', fromX = this.x, fromZ = this.z): 'hit' | 'shield' | 'immune' {
    if (this.safeT > 0) return 'immune';
    if (this.shieldT > 0) { this.shieldT = 0; this.safeT = 1; return 'shield'; }
    this.boostT = this.padT = 0; this.drifting = 0;
    if (kind === 'spin') {
      this.spinT = 1.15; this.spinDir = this.steer >= 0 ? 1 : -1; this.slowT = 1.6;
      this.vx *= 0.5; this.vz *= 0.5;
    } else {
      const dx = this.x - fromX, dz = this.z - fromZ, l = Math.hypot(dx, dz) || 1;
      this.vx = this.vx * 0.5 + (dx / l) * 8; this.vz = this.vz * 0.5 + (dz / l) * 8;
      this.spinT = 0.7; this.slowT = 1.2;
    }
    this.safeT = 3;
    return 'hit';
  }

  step(dt: number) {
    const inp = this.input, T = this.track;
    this.px = this.x; this.py = this.y; this.pz = this.z; this.pyaw = this.yaw;
    for (const k of ['boostT', 'padT', 'spinT', 'slowT', 'safeT', 'ghostT', 'shieldT'] as const) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);

    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    let vf = this.vx * sin + this.vz * cos;
    let vr = -this.vx * cos + this.vz * sin;
    const vf0 = vf;

    const surf = T.grip(this.loc);
    this.iceNow = surf < 0.7;
    const off = T.offroad(this.loc);
    this.onOffroad = off;
    const offGrip = 1 - off * 0.18 * (1 - this.spec.offroad);
    const gripA = this.spec.grip * AGILITY * surf * offGrip;
    const spinning = this.spinT > 0;
    const steerIn = spinning ? 0 : inp.steer;
    this.steer = damp(this.steer, steerIn, Math.abs(steerIn) < Math.abs(this.steer) ? 20 : 17, dt);

    // --- Drift ---
    if (this.drifting) {
      if (!inp.drift || vf < 12 || spinning) { this.drifting = 0; }
    } else if (inp.drift && this.grounded && !spinning && vf > 15 && Math.abs(steerIn) > 0.2) {
      this.drifting = Math.sign(steerIn); this.driftTime = 0;
    }
    if (this.drifting && this.grounded) {
      this.driftTime += dt;
      this.addMeter(dt * (9 + 20 * clamp01(Math.abs(this.slip) / 0.4)));
    }

    // --- Längsdynamik ---
    let top = this.spec.top * this.topMul * (1 - off * 0.14 * (1 - this.spec.offroad * 0.75));
    if (this.slowT > 0) top *= 0.62;
    if (inp.brake > 0.5) this.boostT = this.padT = 0; // Bremsen bricht den Boost ab
    const boost = this.boosting && !spinning;
    if (boost) top = Math.max(top, this.spec.top * 0.9) * 1.26;
    if (this.grounded) {
      let a = 0;
      if (spinning) a = -vf * 1.1;
      else if (inp.brake > 0 && !boost) {
        a = vf > 0.5 ? -BRAKE * inp.brake * (0.45 + 0.55 * surf) : vf > REVERSE ? -11 * inp.brake : 0;
      } else if (inp.throttle > 0 || boost) {
        const th = boost ? 1 : inp.throttle;
        const r = vf / top;
        a = r < 1 ? this.spec.accel * (boost ? 2.3 : 1) * th * (1 - Math.pow(clamp01(r), 2.4)) * (0.55 + 0.45 * surf) : 0;
        if (vf < 0) a = 28;
      } else a = -Math.sign(vf) * Math.min(Math.abs(vf) / dt, 3 + Math.abs(vf) * 0.16);
      if (vf > top) a = Math.min(a, 0) - (vf - top) * 1.5;
      a -= Math.sin(this.pitch) * 7;
      vf += a * dt;
    }

    // --- Lenkung ---
    const v = Math.abs(vf);
    const low = clamp01(v / 7);
    const maxYaw = Math.min(2.5, gripA / Math.max(v, 9)) * low;
    let want: number;
    if (this.drifting) want = -(this.drifting * 0.6 + this.steer * 0.62) * maxYaw * 1.22;
    else want = -this.steer * maxYaw * Math.sign(vf || 1);
    if (!this.grounded) want *= 0.35;
    if (spinning) want = 0;
    this.yawRate = damp(this.yawRate, want, this.grounded ? 16 : 3, dt);
    this.yaw = wrapAngle(this.yaw + this.yawRate * dt);

    // --- Quergrip: Restgeschwindigkeit fließt großteils in Vortrieb zurück ---
    if (this.grounded) {
      const s2 = Math.sin(this.yaw), c2 = Math.cos(this.yaw);
      const wx = sin * vf - cos * vr, wz = cos * vf + sin * vr;
      vf = wx * s2 + wz * c2; vr = -wx * c2 + wz * s2;
      const k = (this.drifting ? 2.6 : 11) * (this.iceNow ? 0.42 : 1) * offGrip * (spinning ? 0.35 : 1);
      const nr = vr * Math.exp(-k * dt);
      const keep = spinning ? 0 : this.drifting ? 0.93 : 0.8;
      vf = Math.sign(vf || 1) * Math.sqrt(vf * vf + (vr * vr - nr * nr) * keep);
      vr = nr;
      this.vx = s2 * vf - c2 * vr; this.vz = c2 * vf + s2 * vr;
    }
    this.slip = v > 4 ? Math.atan2(vr, Math.abs(vf)) : 0;
    this.accelFeel = damp(this.accelFeel, (vf - vf0) / dt, 9, dt);

    // --- Bewegung & Begrenzung ---
    const oldS = this.loc.main;
    this.x += this.vx * dt; this.z += this.vz * dt;
    const edge = T.locate(this.x, this.z, this.loc), excess = edge + 1.05;
    const walled = !T.isOpen(this.loc);
    if (walled && this.awayT <= 0 && excess < 3) { if (excess > 0) this.wall(excess); this.onRoad(); }
    else if (walled && this.awayT > 0 && Math.abs(edge) < 1.3) { this.wall(edge - 1.3); this.awayT += dt; } // Bande von außen
    else if (edge < 0) this.onRoad();
    else this.roam(dt);
    this.progress += this.delta(oldS, this.loc.main);

    this.vertical(dt);
    this.stuckT = !this.finished && (inp.throttle > 0.3 || inp.brake > 0.3) && this.speed < 3 && !spinning ? this.stuckT + dt : 0;
    const t = T.paths[this.loc.path].tangent(this.loc.s);
    const facing = Math.sin(this.yaw) * t.x + Math.cos(this.yaw) * t.z;
    this.wrongT = facing < -0.3 && vf > 3 && this.awayT <= 0 ? this.wrongT + dt : 0;
  }

  private onRoad() { this.anchor = this.loc.main; this.anchorPath = this.loc.path; this.anchorS = this.loc.s; this.awayT = 0; this.resetWhy = ''; }

  /** Freies Gelände: zur jeweils nächsten Fahrbahn wechseln, zu große Abkürzungen ablehnen. */
  private roam(dt: number) {
    const T = this.track, n = T.nearest(this.x, this.z); this.awayT += dt;
    if (Math.abs(this.delta(this.anchor, n.loc.main)) <= T.length * MAX_CUT) Object.assign(this.loc, n.loc);
    else if (n.ex < -1.5) { this.offT = 1; this.resetWhy = 'cut'; }
    if (n.ex > 125) { this.offT = 1; this.resetWhy = 'far'; }
    if (T.def.id === 'coast' && this.y < SEA_LEVEL + 0.4) { this.offT = 1; this.resetWhy = 'water'; }
    // Steile Hänge bremsen und werfen zurück
    const v = this.speed; if (v < 1 || !this.grounded || n.ex < 6) return;
    const ux = this.vx / v, uz = this.vz / v, g = T.terrain, up = (g.height(this.x + ux * 2.5, this.z + uz * 2.5) - g.height(this.x, this.z)) / 2.5;
    if (up > 1) { this.x = this.px; this.z = this.pz; this.vx *= -0.25; this.vz *= -0.25; if (v > 4) this.notify('wall', Math.min(v, 16)); }
    else if (up > 0.45) { const k = Math.exp(-(up - 0.4) * 5 * dt); this.vx *= k; this.vz *= k; }
  }

  private delta(a: number, b: number) {
    const L = this.track.length;
    let d = b - a;
    if (d > L / 2) d -= L; else if (d < -L / 2) d += L;
    return d;
  }

  private wall(excess: number) {
    const p = this.track.paths[this.loc.path], t = p.tangent(this.loc.s), side = Math.sign(this.loc.d) || 1;
    const f = excess < 0 ? -1 : 1, nx = -t.z * side * f, nz = t.x * side * f; // zur Bande hin
    this.x -= nx * Math.abs(excess); this.z -= nz * Math.abs(excess);
    const vn = this.vx * nx + this.vz * nz;
    if (vn <= 0) return;
    this.vx -= nx * vn * 1.3; this.vz -= nz * vn * 1.3;
    const loss = 1 - Math.min(0.4, vn * 0.013);
    this.vx *= loss; this.vz *= loss;
    if (vn > 2) this.notify('wall', vn);
    if (vn > 9) this.drifting = 0;
    // Nase sanft entlang der Wand drehen
    const dir = Math.sin(this.yaw) * t.x + Math.cos(this.yaw) * t.z >= 0 ? 0 : Math.PI;
    const along = Math.atan2(t.x, t.z) + dir;
    this.yaw = wrapAngle(this.yaw + wrapAngle(along - this.yaw) * Math.min(0.35, 0.05 + vn * 0.012));
  }

  private vertical(dt: number) {
    const T = this.track, L = this.loc, p = T.paths[L.path];
    const h = (ds: number, dd: number, wx: number, wz: number) => T.height(L.path, p.wrapS(L.s + ds), L.d + dd, wx, wz);
    let ground = h(0, 0, this.x, this.z);
    // Rampenrückseite von hinten: blocken statt hochspringen
    if (this.grounded && ground - this.y > 0.9) {
      this.x = this.px; this.z = this.pz; this.vx *= -0.3; this.vz *= -0.3;
      T.locate(this.x, this.z, L); ground = h(0, 0, this.x, this.z);
      this.notify('wall', 8);
    }
    const ny = this.y + this.vy * dt - 0.5 * GRAVITY * dt * dt;
    if (this.grounded) {
      if (ny - ground > 0.07 && this.speed > 8) {
        this.grounded = false; this.airTime = 0; this.y = ny; this.vy -= GRAVITY * dt;
        if (this.vy > 3) this.notify('jump', this.vy);
      } else {
        const v = (ground - this.y) / dt;
        this.vy = clamp(lerp(this.vy, v, 0.6), -14, 13);
        this.y = ground;
      }
    } else {
      this.vy -= GRAVITY * dt; this.y = ny; this.airTime += dt;
      if (this.airTime > 0.25) this.addMeter(dt * 26);
      if (this.y <= ground) {
        this.y = ground; this.grounded = true;
        this.notify('land', -this.vy);
        this.vy = 0;
      }
    }
    // Ausrichtung am Boden
    const t = p.tangent(L.s), fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    if (this.grounded) {
      const a = 1.4, cs = fx * t.x + fz * t.z, cd = -fx * t.z + fz * t.x;
      const f = h(cs * a, cd * a, this.x + fx * a, this.z + fz * a), b = h(-cs * a, -cd * a, this.x - fx * a, this.z - fz * a);
      const w = 0.9; // rechts = (-cos, sin)
      const r = h(-cd * w, cs * w, this.x - fz * w, this.z + fx * w), l = h(cd * w, -cs * w, this.x + fz * w, this.z - fx * w);
      this.pitch = damp(this.pitch, clamp(Math.atan2(f - b, 2 * a), -0.5, 0.5), 14, dt);
      this.roll = damp(this.roll, clamp(Math.atan2(r - l, 2 * w), -0.4, 0.4), 14, dt);
    } else {
      this.pitch = damp(this.pitch, clamp(this.vy / Math.max(20, this.speed) * 0.7, -0.35, 0.35), 2.5, dt);
      this.roll = damp(this.roll, 0, 2, dt);
    }
  }
}

const R = 1.02, OFF = 1.2;
/** Auto gegen Auto: je zwei Kreise, Impuls nach Gewicht. */
export function collideCars(a: Vehicle, b: Vehicle): number {
  if (a.ghostT > 0 || b.ghostT > 0 || Math.abs(a.y - b.y) > 1.5) return 0;
  const dx0 = b.x - a.x, dz0 = b.z - a.z;
  if (dx0 * dx0 + dz0 * dz0 > 24) return 0;
  let bump = 0;
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    const ax = a.x + Math.sin(a.yaw) * OFF * i, az = a.z + Math.cos(a.yaw) * OFF * i;
    const bx = b.x + Math.sin(b.yaw) * OFF * j, bz = b.z + Math.cos(b.yaw) * OFF * j;
    const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz);
    if (d >= 2 * R || d < 1e-4) continue;
    const nx = dx / d, nz = dz / d, ma = a.spec.weight, mb = b.spec.weight, sum = ma + mb, pen = (2 * R - d) * 0.6;
    a.x -= nx * pen * (mb / sum); a.z -= nz * pen * (mb / sum);
    b.x += nx * pen * (ma / sum); b.z += nz * pen * (ma / sum);
    const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (rel >= 0) continue;
    const imp = (-rel * 1.25 * ma * mb) / sum;
    a.vx -= (nx * imp) / ma; a.vz -= (nz * imp) / ma;
    b.vx += (nx * imp) / mb; b.vz += (nz * imp) / mb;
    bump = Math.max(bump, -rel);
  }
  return bump;
}
