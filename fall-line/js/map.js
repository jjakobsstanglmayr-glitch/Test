// Course map: shaded relief with contour lines, forest, the route with its gates, and the riders. The start is always at the top.
import { base, forest } from './world.js';
const W = 270, H = 432;
export class CourseMap {
  constructor(canvas) { this.c = canvas; canvas.width = W; canvas.height = H; this.g = canvas.getContext('2d'); this.bg = document.createElement('canvas'); this.bg.width = W; this.bg.height = H; }
  /** path: [x, z] points from start to finish; gates: { x, z, a } */
  lay(path, gates) {
    this.path = path; this.gates = gates; const s = path[0], e = path[path.length - 1], l = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1; this.dx = (e[0] - s[0]) / l; this.dz = (e[1] - s[1]) / l;
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [x, z] of path) { const a = -x * this.dz + z * this.dx, b = x * this.dx + z * this.dz; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    this.k = Math.max((a1 - a0 + 150) / W, (b1 - b0 + 190) / H); this.a = (a0 + a1) / 2; this.b = (b0 + b1) / 2; this.relief();
  }
  // right of the direction of travel is drawn on the left when looking down the hill from the start, as on a course board
  to(x, z) { return [W / 2 - (-x * this.dz + z * this.dx - this.a) / this.k, H / 2 + (x * this.dx + z * this.dz - this.b) / this.k]; }
  from(u, v) { const a = this.a - (u - W / 2) * this.k, b = this.b + (v - H / 2) * this.k; return [b * this.dx - a * this.dz, b * this.dz + a * this.dx]; }
  relief() {
    const g = this.bg.getContext('2d'), im = g.createImageData(W, H), d = im.data, h = new Float32Array((W + 1) * (H + 1)), n = W + 1, st = 50; for (let v = 0; v <= H; v++) for (let u = 0; u < n; u++) { const [x, z] = this.from(u, v); h[v * n + u] = base(x, z)[0]; }
    for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
      const q = h[v * n + u], a = (h[v * n + u + 1] - q) / this.k, b = (h[(v + 1) * n + u] - q) / this.k, L = .66 + .42 * Math.max(0, Math.min(1, (.62 + a * .62 + b * .30) / Math.sqrt(1 + a * a + b * b) + .16)), [x, z] = this.from(u, v), f = Math.min(1, forest(x, z, q) * 5), line = Math.floor(q / st) !== Math.floor(h[v * n + u + 1] / st) || Math.floor(q / st) !== Math.floor(h[(v + 1) * n + u] / st) ? .84 : 1, i = (v * W + u) * 4;
      d[i] = Math.min(255, (238 - 92 * f) * L * line); d[i + 1] = (243 - 62 * f) * L * line; d[i + 2] = (247 - 96 * f) * L * line + 6; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[9, 'rgba(255,255,255,.9)'], [4, '#12181b']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); this.path.forEach(([x, z], i) => { const p = this.to(x, z); i ? g.lineTo(...p) : g.moveTo(...p); }); g.stroke(); }
  }
  /** riders: { x, z, hx, hz, color, name, next } with next = index of the gate they are heading for */
  draw(riders) {
    const g = this.g; g.drawImage(this.bg, 0, 0); const own = riders[0];
    this.gates.forEach((q, i) => { const [u, v] = this.to(q.x, q.z), [p, r] = this.to(q.x + Math.cos(q.a) * 9, q.z - Math.sin(q.a) * 9), L = Math.hypot(p - u, r - v) || 1, sx = (p - u) / L * 11, sy = (r - v) / L * 11, last = i === this.gates.length - 1; g.lineWidth = last ? 8 : 5; g.strokeStyle = i < own.next ? '#8b9aa3' : last ? '#12181b' : '#e23a1c'; g.beginPath(); g.moveTo(u - sx, v - sy); g.lineTo(u + sx, v + sy); g.stroke(); if (last) { g.setLineDash([4, 4]); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); g.setLineDash([]); } });
    for (const p of [...riders].reverse()) { let [u, v] = this.to(p.x, p.z); u = Math.max(12, Math.min(W - 12, u)); v = Math.max(12, Math.min(H - 12, v)); const [a, b] = this.to(p.x + p.hx * 10, p.z + p.hz * 10), [c, d] = this.to(p.x, p.z), t = Math.atan2(b - d, a - c); g.save(); g.translate(u, v); g.rotate(t); g.beginPath(); g.moveTo(17, 0); g.lineTo(-11, 11); g.lineTo(-6, 0); g.lineTo(-11, -11); g.closePath(); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = p.color; g.fill(); g.restore(); }
  }
}
