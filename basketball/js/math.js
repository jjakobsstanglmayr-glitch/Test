// Small vector / quaternion helpers on plain arrays. Quaternions are [x,y,z,w].
export const V = (x = 0, y = 0, z = 0) => [x, y, z];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const mad = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const vlerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
/** frame-rate independent exponential approach */
export const damp = (x, t, hl, dt) => t + (x - t) * Math.pow(.5, dt / Math.max(hl, 1e-5));

export const qid = () => [0, 0, 0, 1];
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qinv = a => [-a[0], -a[1], -a[2], a[3]];
export const qrot = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
export const qax = (ax, a) => { const s = Math.sin(a / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(a / 2)]; };
export const qx = a => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], qy = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], qz = a => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
export const qnorm = q => { const l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
export const slerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; } if (d > .9995) return qnorm([a[0] + (s * b[0] - a[0]) * t, a[1] + (s * b[1] - a[1]) * t, a[2] + (s * b[2] - a[2]) * t, a[3] + (s * b[3] - a[3]) * t]); const th = Math.acos(d), k = 1 / Math.sin(th), p = Math.sin((1 - t) * th) * k, r = Math.sin(t * th) * k * s; return [a[0] * p + b[0] * r, a[1] * p + b[1] * r, a[2] * p + b[2] * r, a[3] * p + b[3] * r]; };
export const qlog = q => { let [x, y, z, w] = q; if (w < 0) { x = -x; y = -y; z = -z; w = -w; } const l = Math.hypot(x, y, z); if (l < 1e-6) return [2 * x, 2 * y, 2 * z]; const a = 2 * Math.atan2(l, w) / l; return [x * a, y * a, z * a]; };
export const qexp = v => { const a = len(v); if (a < 1e-6) return [v[0] / 2, v[1] / 2, v[2] / 2, 1]; const s = Math.sin(a / 2) / a; return [v[0] * s, v[1] * s, v[2] * s, Math.cos(a / 2)]; };
export const qeul = (p, y, r) => qmul(qy(y), qmul(qx(p), qz(r))); // yaw * pitch * roll
export const qmat = (X, Y, Z) => { // from orthonormal columns
  const m00 = X[0], m11 = Y[1], m22 = Z[2], t = m00 + m11 + m22; let s;
  if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4]; }
  if (m00 > m11 && m00 > m22) { s = Math.sqrt(1 + m00 - m11 - m22) * 2; return [s / 4, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s]; }
  if (m11 > m22) { s = Math.sqrt(1 + m11 - m00 - m22) * 2; return [(Y[0] + X[1]) / s, s / 4, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s]; }
  s = Math.sqrt(1 + m22 - m00 - m11) * 2; return [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, s / 4, (X[1] - Y[0]) / s];
};
/** twist angle of q about unit axis index k */
export const twist = (q, k) => 2 * Math.atan2(q[k], q[3]);
/** critically damped spring: s = {x, v}; velocity-continuous, never overshoots from rest */
export const spring = (s, goal, hl, dt) => { const y = 1.38629 / Math.max(hl, 1e-4), j0 = s.x - goal, j1 = s.v + j0 * y, e = Math.exp(-y * dt); s.x = e * (j0 + j1 * dt) + goal; s.v = e * (s.v - j1 * y * dt); return s.x; };
/** cubic-hermite keyframe track with monotone tangents: keys [[t, value|array], ...] */
export function track(keys, t) {
  const n = keys.length; if (t <= keys[0][0]) return keys[0][1]; if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0; while (t > keys[i + 1][0]) i++; const [t0, a] = keys[i], [t1, b] = keys[i + 1], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
  const f = (p0, p1, pm, pn) => { const d = (p1 - p0) / h, dm = i > 0 ? (p0 - pm) / (t0 - keys[i - 1][0]) : 0, dn = i < n - 2 ? (pn - p1) / (keys[i + 2][0] - t1) : 0;
    const m0 = i === 0 ? 0 : dm * d <= 0 ? 0 : 2 * dm * d / (dm + d), m1 = i === n - 2 ? 0 : dn * d <= 0 ? 0 : 2 * dn * d / (dn + d);
    return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * h * m1; };
  const pm = i > 0 ? keys[i - 1][1] : a, pn = i < n - 2 ? keys[i + 2][1] : b;
  return Array.isArray(a) ? a.map((v, k) => f(v, b[k], pm[k], pn[k])) : f(a, b, pm, pn);
}
/** smooth 1-d noise */
export const noise1 = (t, s = 0) => { const h = n => { const x = Math.sin((n + s * 17.3) * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }, i = Math.floor(t), f = t - i; return lerp(h(i), h(i + 1), f * f * (3 - 2 * f)); };
