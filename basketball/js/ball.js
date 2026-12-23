// Ball flight and collisions: floor, rim torus, glass, stanchion. Also plans shots so that made / missed attempts look right.
import * as M from './math.js'; import { BR } from './motion.js';
const { add, sub, mul, mad, len, nrm, dot, clamp } = M; const G = 9.81, RY = 3.048, RR = .2286 + .0095, TR = .0095;
export class Ball {
  constructor() { this.p = [0, 1, 5]; this.v = [0, 0, 0]; this.owner = null; this.spinV = [0, 0, 0]; this.last = null; this.ev = []; this.live = false; this.through = false; this.t = 0; }
  step(dt, sim) { // one sub-step
    const p = this.p, v = this.v, py = p[1]; v[1] -= G * dt; const dr = 1 - .03 * dt; v[0] *= dr; v[2] *= dr; p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt; let hit = 0;
    const res = (n, e, fr, kind) => { const vn = dot(v, n); if (vn >= 0) return; for (let k = 0; k < 3; k++) v[k] -= n[k] * vn * (1 + e); const vt = sub(v, mul(n, dot(v, n))); for (let k = 0; k < 3; k++) v[k] -= vt[k] * fr; if (!sim) { this.ev.push([kind, Math.abs(vn)]); const c = [n[1] * vt[2] - n[2] * vt[1], n[2] * vt[0] - n[0] * vt[2], n[0] * vt[1] - n[1] * vt[0]]; this.spinV = mul(c, 1 / BR); } hit = kind; };
    if (p[1] < BR) { p[1] = BR; if (v[1] < -.35) res([0, 1, 0], .77, .06, 'floor'); else { v[1] = 0; v[0] *= 1 - .6 * dt; v[2] *= 1 - .6 * dt; if (!sim) this.spinV = [v[2] / BR, 0, -v[0] / BR]; } }
    for (const z0 of [0, 25.5]) { const s = z0 ? -1 : 1, z = (p[2] - z0) * s; // local basket frame
      if (Math.abs(z) < 3.6 && Math.abs(p[0]) < 1.4) {
        // glass: a box 1.83 x 1.07 x .05
        const cx = clamp(p[0], -.915, .915), cy = clamp(p[1], 2.90, 3.97), cz = clamp(z, -.43, -.381), d = [p[0] - cx, p[1] - cy, z - cz], l = len(d); if (l < BR && l > 1e-5) { const n = mul(d, 1 / l); p[0] = cx + n[0] * BR; p[1] = cy + n[1] * BR; p[2] = z0 + s * (cz + n[2] * BR); n[2] *= s; res(n, .62, .05, 'glass'); }
        // bracket
        const bx = clamp(p[0], -.075, .075), bz = clamp((p[2] - z0) * s, -.38, -.23), e = [p[0] - bx, p[1] - RY, (p[2] - z0) * s - bz], q = len(e); if (q < BR && q > 1e-5) { const n = mul(e, 1 / q); p[0] = bx + n[0] * BR; p[1] = RY + n[1] * BR; p[2] = z0 + s * (bz + n[2] * BR); n[2] *= s; res(n, .5, .05, 'rim'); }
        // rim torus
        const zz = p[2] - z0, h = Math.hypot(p[0], zz); if (h > 1e-4) { const c = [p[0] / h * RR, RY, z0 + zz / h * RR], e2 = sub(p, c), m = len(e2); if (m < BR + TR) { const n = mul(e2, 1 / m); this.p[0] = c[0] + n[0] * (BR + TR); this.p[1] = c[1] + n[1] * (BR + TR); this.p[2] = c[2] + n[2] * (BR + TR); res(n, .56, .06, 'rim'); } }
        // cylinder: count it when the ball falls through; the net slows it down
        const r = Math.hypot(p[0], p[2] - z0); if (py >= RY - .06 && p[1] < RY - .06 && r < .2 && v[1] < 0) { this.through = true; if (!sim) this.ev.push(['score', z0]); hit = 'score'; }
        if (p[1] < RY && p[1] > RY - .46 && r < .22 && v[1] < 0) { const k = 1 - 7.5 * dt; v[0] *= k; v[2] *= k; if (v[1] < -2.2) v[1] *= 1 - 5.5 * dt; }
        if (z < -2.1 && Math.abs(p[0]) < .75 && p[1] < 1.1) { p[2] = z0 - 2.1 * s; res([0, 0, s], .4, .1, 'pad'); }
      } }
    return hit;
  }
  update(dt) { if (this.owner) return; this.t += dt; let n = Math.ceil(dt / (1 / 300)); const h = dt / n; while (n--) this.step(h); }
}
const T0 = new Ball();
const outcome = (p, v) => { T0.p = p.slice(); T0.v = v.slice(); T0.through = false; let hits = 0; for (let i = 0; i < 700; i++) { const h = T0.step(1 / 300, true); if (h === 'score') return { in: true, hits, x: Math.hypot(T0.p[0], T0.p[2]) }; if (h && h !== 'floor') hits++; if (T0.p[1] < 2.4 && T0.v[1] < 0) break; } return { in: false, hits }; };
const launch = (p, tg, ang) => { const dx = tg[0] - p[0], dz = tg[2] - p[2], d = Math.hypot(dx, dz) || .01, dy = tg[1] - p[1], th = Math.max(ang, Math.atan2(dy, d) + .28), den = d * Math.tan(th) - dy, t = Math.sqrt(2 * Math.max(den, .05) / G); const k = .03 * t / (1 - Math.exp(-.03 * t)); return [dx / t * k, d * Math.tan(th) / t, dz / t * k]; }; // k offsets the air drag in Ball.step
/** velocity for an attempt that is known to go in (make) or stay out. err: signed timing error (- early/short, + late/long) */
export function planShot(p, make, err = 0, clean = false) {
  const d = Math.hypot(p[0], p[2]), ang = clamp(.98 - d * .008, .84, .98) + M.rand(-.02, .02), dir = nrm([-p[0], 0, -p[2]]), side = [dir[2], 0, -dir[0]];
  if (make) { for (let i = 0; i < 40; i++) { const s = clean ? .02 : .085 * (1 - i / 50); const tg = add([0, 3.048, 0], add(mul(dir, M.gauss() * s + .02), mul(side, M.gauss() * s * .7))), v = launch(p, tg, ang), o = outcome(p, v); if (o.in && (!clean || !o.hits)) return v; } return launch(p, [0, 3.048, 0], ang); }
  let best = null; for (let i = 0; i < 40; i++) { const l = (Math.abs(err) > .02 ? Math.sign(err) : Math.random() < .5 ? -1 : 1) * M.rand(.16, .36), tg = add([0, 3.048, 0], add(mul(dir, l), mul(side, M.gauss() * .10))), v = launch(p, tg, ang), o = outcome(p, v); if (!o.in) { best = v; if (o.hits) return v; } } return best || launch(p, [.42, 3.05, 0], ang);
}
export function planLayup(p, make) { const gl = Math.abs(p[0]) > .30 && p[2] > -.1; for (let i = 0; i < 50; i++) { const e = make ? .03 : .22, tg = gl && Math.random() < .7 ? [Math.sign(p[0]) * .14 + M.gauss() * e, 3.42 + M.gauss() * e * .5, -.26] : [M.gauss() * e, 3.06, M.gauss() * e], v = launch(p, tg, M.rand(1.02, 1.22)), o = outcome(p, v); if (o.in === make && (make || o.hits)) return v; } return make ? launch(p, [0, 3.048, 0], 1.2) : launch(p, [.34, 3.05, 0], 1.1); }
