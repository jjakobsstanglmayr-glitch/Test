// The camera operator: follows, swings wide on jumps, drops low at speed, lingers on a good landing.
import { height } from './world.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// critically damped spring: no overshoot, no visible start or stop
class Ease { constructor(x, w) { this.x = x; this.v = 0; this.w = w; } to(g, dt, w = this.w) { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (w * w * (g - this.x) - 2 * w * this.v) * h; this.x += this.v * h; } return this.x; } set(x) { this.x = x; this.v = 0; } }
export class Director {
  constructor() { this.yaw = new Ease(0, 2.6); this.dist = new Ease(3.6, 3); this.high = new Ease(1.2, 2.8); this.side = new Ease(0, 2.4); this.fov = new Ease(58, 2.6); this.roll = new Ease(0, 3); this.lift = new Ease(0, 3); this.arm = 1; this.T = 0; this.was = false; this.ph = Math.random() * 40; this.slow = 1; }
  cut() { for (const k of ['yaw', 'side', 'roll', 'lift']) this[k].set(0); this.was = false; }
  /** which side shows the rider against open air rather than against the slope */
  pick(pl, cd) { let best = 1, v = 1e9; for (const s of [-1, 1]) { const a = s * 1.1, x = cd.x * Math.cos(a) + cd.z * Math.sin(a), z = cd.z * Math.cos(a) - cd.x * Math.sin(a), h = height(pl.pos.x - x * 6, pl.pos.z - z * 6); if (h < v) { v = h; best = s; } } return best; }
  update(dt, pl, cd, t, amp, slowOk) {
    const sp = pl.vel.length(), q = t + this.ph, wing = pl.mode === 'wing' && pl.air, e = pl.edge || 0, run = clamp(sp / 26, 0, 1.4); let yaw, dist, high, side, fov, roll = 0, lift = 0, w = 2.6, slow = 1;
    if (pl.crashT) { yaw = this.yaw.x; dist = 5.2; high = 1.5; side = 0; fov = 50; }
    else if (wing) { const low = 1 - sm(4, 26, pl.agl || 30); yaw = (.42 * Math.sin(q * .21) + .16 * Math.sin(q * .53)) * amp * (1 - .5 * low); dist = 3.5 + .7 * Math.sin(q * .17) + sp * .012 - .5 * low; high = 1.15 + .45 * Math.sin(q * .13 + 1) - .10 * low; side = -.35 * Math.sin(q * .21); fov = 56 + run * 14 + 5 * low; roll = pl.roll * .30; }
    else if (pl.rail) { if (!this.onRail) { this.arm = this.pick(pl, cd); this.onRail = true; } yaw = this.arm * .85 * amp; dist = 3.5; high = .55; side = this.arm * .35; fov = 52; w = 3.4; }
    else if (pl.air) {
      if (!this.was) { this.T = 0; this.arm = this.pick(pl, cd); } this.T = Math.max(this.T, pl.airT + Math.min(pl.t2g, 3)); const big = clamp((this.T - .75) * 1.05, 0, 1.3), on = sm(.08, .55, pl.airT) * sm(.42, 1.05, pl.t2g); // back behind the rider in time to see the landing
      yaw = this.arm * big * on * amp; dist = 3.1 + (.75 + .35 * big) * on + sp * .018; high = 1.15 - .75 * on; side = this.arm * .30 * on; fov = 58 + run * 5 - 9 * on * Math.min(1, big); lift = .35 * on; w = pl.t2g < .9 ? 4.4 : 3.2; if (slowOk && this.T > 1.75) slow = 1 - .34 * sm(.35, .7, pl.airT) * sm(.75, 1.15, pl.t2g);
    } else {
      const after = pl.outro || 0, hero = after * sm(0, .35, 1 - after); yaw = (.15 * Math.sin(q * .13) + .08 * Math.sin(q * .31 + 2) - e * .26 * Math.min(1, sp / 14)) * amp + this.arm * .42 * hero * amp; dist = 2.85 + sp * .032 - .45 * pl.charge - .4 * hero; high = 1.28 - .42 * sm(12, 28, sp) - .38 * pl.charge - .30 * hero + .10 * Math.sin(q * .19); side = -e * .55 * Math.min(1, sp / 12); fov = 52 + run * 17 - 3 * hero; roll = -(pl.lean || 0) * .13 * amp;
    }
    if (!pl.rail) this.onRail = false; this.was = pl.air && !wing && !pl.rail; this.slow += (slow - this.slow) * (1 - Math.exp(-7 * dt));
    this.yaw.to(yaw, dt, w); this.dist.to(dist, dt); this.high.to(high, dt); this.side.to(side, dt); this.fov.to(fov, dt); this.roll.to(roll, dt); this.lift.to(lift, dt); return this;
  }
}
/** a hand on the camera: slow, irregular, never shaky */
export const hand = (t, k) => [.0042 * k * (Math.sin(t * 1.13) + .6 * Math.sin(t * 2.71 + 1)), .0046 * k * (Math.sin(t * .91 + 2) + .5 * Math.sin(t * 2.17 + 4)), .0040 * k * (Math.sin(t * .67 + 5) + .4 * Math.sin(t * 1.83))];
