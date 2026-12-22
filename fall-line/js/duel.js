// Head to head: who presses what, the computer rival, riders bumping shoulders, places and gaps.
import { height } from './world.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const KEYS = [
  { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], jump: ['Space'], slash: ['ShiftLeft'], L: ['KeyQ'], R: ['KeyE'], X: ['KeyC'], ski: ['Digit1'], board: ['Digit2'], view: ['KeyV'], back: ['KeyR'] },
  { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], jump: ['Enter', 'Numpad0'], slash: ['ShiftRight', 'NumpadDecimal'], L: ['Comma', 'Numpad1'], R: ['Period', 'Numpad2'], X: ['Slash', 'Numpad3'], ski: ['Digit9', 'Numpad7'], board: ['Digit0', 'Numpad8'], view: ['KeyM'], back: ['Backspace'] },
];
/** which pad belongs to whom: two pads, one each; a single pad goes to player 2, or to player 1 against the computer */
export function padFor(i, human) { const p = [...(navigator.getGamepads?.() || [])].filter(Boolean); return !human ? (i ? null : p[0]) : p.length > 1 ? p[i] : i ? p[0] : null; }
export function readPad(gp, was) {
  if (!gp) return null; const d = v => Math.abs(v || 0) < .16 ? 0 : v, b = gp.buttons.map(q => q.pressed), hit = k => b[k] && !was[k];
  return { b, x: -d(gp.axes[0]), y: -d(gp.axes[1]), jump: b[0], b1: b[1], L: b[6], R: b[7], ck: (b[4] ? 1 : 0) - (b[5] ? 1 : 0), ski: hit(14), board: hit(15), view: hit(3), sw: hit(2), back: hit(8), menu: hit(9) };
}
/** speed in m/s on open slopes and in the woods; band = how much it waits for you or chases you; tidy = how cleanly it steers */
export const LEVELS = {
  easy: { n: 'Easy', v: 15.5, w: 12, band: 3, tidy: .55 },
  medium: { n: 'Medium', v: 20, w: 15, band: 2.5, tidy: .8 },
  hard: { n: 'Hard', v: 24.5, w: 18.5, band: 1.6, tidy: 1 },
  pro: { n: 'Pro', v: 31, w: 23, band: 0, tidy: 1.15 },
};
/** the computer rival: aims for the next gate, looks out for trees, and rides at the pace of its level */
export function rival(pl, gate, near, gap, t, woods, lv) {
  if (!gate) return { x: 0, y: -.6, cork: 0 }; const h = pl.h, dx = gate.x - pl.pos.x, dz = gate.z - pl.pos.z; let a = Math.atan2(h.z * dx - h.x * dz, h.x * dx + h.z * dz) * 2.2, dodge = 0;
  for (const o of near) { const ox = o[0] - pl.pos.x, oz = o[2] - pl.pos.z, f = ox * h.x + oz * h.z, s = ox * h.z - oz * h.x, w = o[3] + 1.9; if (f > 0 && f < 24 && Math.abs(s) < w) dodge += (s > 0 ? -1 : 1) * (1 - f / 24) * (1.3 - Math.abs(s) / w) * 2.6; }
  const wob = (1 - Math.min(1, lv.tidy)) * .5 * Math.sin(t * .7) * Math.sin(t * .31 + 1), lim = (woods ? lv.w : lv.v) + clamp(gap * .03, -1, 1) * lv.band, sp = pl.vel.length(), I = { x: clamp(a * lv.tidy + dodge + wob, -1, 1), y: sp > lim + 1.5 ? -.55 : sp < lim - 2 ? .6 : 0, cork: 0 };
  if (pl.air) { I.y = 0; I.x = 0; if (pl.airT > .2 && pl.t2g > .55) { I.grab = pl.pos.x % 2 > 1 ? 'L' : 'X'; I.gdir = 'n'; } } return I;
}
/** solid riders: push apart, trade some speed; true when they touched hard enough to feel */
export function bump(a, b) {
  const dx = b.pos.x - a.pos.x, dy = b.pos.y - a.pos.y, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz); if (d > .85 || d < 1e-4 || Math.abs(dy) > 1.5 || a.crashT || b.crashT) return 0;
  const nx = dx / d, nz = dz / d, o = (.85 - d) / 2; for (const [p, s] of [[a, -1], [b, 1]]) { p.pos.x += nx * o * s; p.pos.z += nz * o * s; if (!p.air) p.pos.y = height(p.pos.x, p.pos.z); }
  const rel = (a.vel.x - b.vel.x) * nx + (a.vel.z - b.vel.z) * nz; if (rel <= 0) return 0; const k = rel * .5 + 1.1; a.vel.x -= nx * k; a.vel.z -= nz * k; b.vel.x += nx * k; b.vel.z += nz * k; return rel;
}
/** metres raced so far: gates passed plus the way to the next one, penalties counted as lost ground */
export function progress(c, gates) { const r = c.race; if (r.done) return 1e6 - r.t; const g = gates[r.i], d = g ? Math.hypot(g.x - c.pl.pos.x, g.z - c.pl.pos.z) : 0; return r.i * 150 + 150 - Math.min(d, 400) - r.miss * 60; }
