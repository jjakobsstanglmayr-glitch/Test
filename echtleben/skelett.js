// ---------- Skelett für die realistischen Figuren ----------
// Die Körper aus MakeHuman sind starre Netze. Hier bekommen sie zur Laufzeit 28 Knochen. Die Gewichte werden einmal je Körpertyp
// auf dem Grundkörper berechnet und über dieselbe Bindung wie die Kleidung auf Stoff, Haare und Schuhe übertragen. Darum passt es bei jeder Figur.
const KN = { becken: 0, bauch: 1, brust: 2, hals: 3, kopf: 4, auge: 5, arm: 7, bein: 19, haar: 27, n: 28 };
const SEI = [1, -1]; // 0 = linke Hand (x > 0), 1 = rechte Hand (x < 0)
// ---------- Rechnen mit Drehungen [x,y,z,w] und Vektoren ----------
const v3 = { plus: (a, b, f = 1) => [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f], minus: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mal: (a, f) => [a[0] * f, a[1] * f, a[2] * f], pkt: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], kr: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2]), no: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, misch: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] };
const q4 = {
  mal: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  um: q => [-q[0], -q[1], -q[2], q[3]],
  dreh: (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx] },
  achse: (a, w) => { const s = Math.sin(w / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(w / 2)] },
  /** x nicken, y drehen, z neigen */
  winkel: (x, y, z) => q4.mal(q4.mal(q4.achse([0, 1, 0], y), q4.achse([1, 0, 0], x)), q4.achse([0, 0, 1], z)),
  misch: (a, b, t) => { const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1, c = Math.abs(d); let u = 1 - t, v = t; if (c < .9995) { const o = Math.acos(c), si = Math.sin(o); u = Math.sin((1 - t) * o) / si; v = Math.sin(t * o) / si } const r = [a[0] * u + b[0] * v * s, a[1] * u + b[1] * v * s, a[2] * u + b[2] * v * s, a[3] * u + b[3] * v * s], l = Math.hypot(...r) || 1; return r.map(x => x / l) },
  /** Drehung, die das Paar (Richtung, Seite) auf ein neues Paar legt */
  paar: (f0, n0, f1, n1) => { const B = (f, n) => { const a = v3.no(f), c = v3.no(v3.kr(a, n)), b = v3.kr(c, a); return [a, b, c] }, A = B(f0, n0), C = B(f1, n1), m = [0, 1, 2].map(i => [0, 1, 2].map(j => C[0][i] * A[0][j] + C[1][i] * A[1][j] + C[2][i] * A[2][j])), t = m[0][0] + m[1][1] + m[2][2]; let q;
    if (t > 0) { const s = .5 / Math.sqrt(t + 1); q = [(m[2][1] - m[1][2]) * s, (m[0][2] - m[2][0]) * s, (m[1][0] - m[0][1]) * s, .25 / s] } else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { const s = 2 * Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]); q = [.25 * s, (m[0][1] + m[1][0]) / s, (m[0][2] + m[2][0]) / s, (m[2][1] - m[1][2]) / s] } else if (m[1][1] > m[2][2]) { const s = 2 * Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]); q = [(m[0][1] + m[1][0]) / s, .25 * s, (m[1][2] + m[2][1]) / s, (m[0][2] - m[2][0]) / s] } else { const s = 2 * Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]); q = [(m[0][2] + m[2][0]) / s, (m[1][2] + m[2][1]) / s, .25 * s, (m[1][0] - m[0][1]) / s] } return q } };

// ---------- Gewichte auf dem Grundkörper ----------
/** Je Körperpunkt 27 Gewichte. Nur von Körpertyp und Grundform abhängig, darum einmal rechnen und merken */
function knochenGewicht(g) {
  return AVA.Z['kng' + g + (AVA.EL?.length || 0)] ??= (() => {
    const F = AVA.F[g], M = marken(F, g), U = M.U, L = F.lm, n = U.length / 3, S = KN.n, W = new Float32Array(n * S), st = glatt_, hand = handMass(g);
    for (let i = 0; i < n; i++) {
      const x = U[i * 3], y = U[i * 3 + 1], z = U[i * 3 + 2], ar = M.arm[i] / 255, ta = M.ta[i], o = i * S, se = x >= 0 ? 0 : 1, r = Math.abs(x), A = KN.arm + se * 6, B = KN.bein + se * 4;
      // Rumpf
      const b1 = st(L.ta + .25, L.ta + 1.5, y), b2 = st(L.ta + 1.35, L.ta + 2.75, y), h1 = st(L.nk - .75, L.nk + .3, y) * st(1.5, .75, r), h2 = st(L.nk + .35, L.nk + 1.25, y);
      const T = [1 - b1, b1 * (1 - b2), b1 * b2 * (1 - h1), h1 * (1 - h2), h1 * h2];
      // Bein: vorn liegt die Leiste etwas tiefer als hinten und an der Seite
      const vorn = st(L.zn, L.zn + .9, z), bein = ar > .4 ? 0 : st(L.sc + 1.25 - .35 * vorn, L.sc - .45, y - .12 * r) , innen = st(-.16, .16, x);
      const kn = st(L.kn + .75, L.kn - .75, y), fu = st(L.fu + 1.15, L.fu + .4, y), ze = fu * st(.85, 1.35, z), beinW = [1 - kn, kn * (1 - fu), fu - ze, ze];
      // Arm: ta läuft von der Schulter (0) bis zu den Fingern (1300)
      const sch = ar > .25 ? st(20, 330, ta) * st(.25, .8, ar) : 0, ell = st(465, 700, ta), hg = st(985, 1110, ta), f1 = ar > .5 && ta > 1000 ? hand.f1[i] || 0 : 0, f2 = ar > .5 && ta > 1000 ? hand.f2[i] || 0 : 0;
      const cl = (1 - sch) * st(.45, 1.35, r) * st(L.sh[1] - .9, L.sh[1] + .1, y) * st(L.nk + .4, L.nk - .3, y) * .75;
      const ru = 1 - sch;
      for (let q = 0; q < 5; q++) W[o + q] = T[q] * ru * (1 - cl) * (1 - bein);
      W[o + A] = ru * cl; W[o + A + 1] = sch * (1 - ell); W[o + A + 2] = sch * ell * (1 - hg); W[o + A + 3] = sch * hg * (1 - f1); W[o + A + 4] = sch * hg * f1 * (1 - f2); W[o + A + 5] = sch * hg * f1 * f2;
      if (bein > 0) for (let q = 0; q < 4; q++) { W[o + KN.bein + q] += beinW[q] * bein * innen * ru; W[o + KN.bein + 4 + q] += beinW[q] * bein * (1 - innen) * ru }
    } return W })() }
/** Hand vermessen: Fingerrichtung, Handfläche und wo die Finger knicken */
function handMass(g) {
  return AVA.Z['hand' + g + (AVA.EL?.length || 0)] ??= (() => {
    const F = AVA.F[g], P = F.P, n = F.U.length / 3, f1 = new Float32Array(n), f2 = new Float32Array(n), se = [];
    for (const s of SEI) {
      const w = [0, 0, 0], V = []; let c = 0; for (let i = 0; i < 13380; i++) if (F.arm[i] > 200 && P[i * 3] * s > 0) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; if (F.ta[i] >= 1010 && F.ta[i] <= 1060) { for (let a = 0; a < 3; a++) w[a] += p[a]; c++ } if (F.ta[i] > 1060) V.push([i, p]) }
      const W = w.map(v => v / c); let f = v3.no(V.reduce((a, [, p]) => v3.plus(a, v3.no(v3.minus(p, W))), [0, 0, 0])), weit = 0;
      for (let k = 0; k < 4; k++) { const l = V.map(([, p]) => v3.pkt(v3.minus(p, W), f)); weit = Math.max(...l); const sp = V.filter((_, i) => l[i] > weit * .72).map(([, p]) => p); f = v3.no(v3.minus(v3.mal(sp.reduce((a, p) => v3.plus(a, p), [0, 0, 0]), 1 / sp.length), W)) }
      // breite Achse der Hand quer zu den Fingern (Daumenseite nach vorn), Handfläche steht senkrecht darauf und zeigt zum Körper
      let t = v3.no(v3.plus([0, 0, 1], f, -f[2])); for (let k = 0; k < 12; k++) { let a = [0, 0, 0]; for (const [, p] of V) { let d = v3.minus(p, W); const l = v3.pkt(d, f); if (l < weit * .2 || l > weit * .62) continue; d = v3.plus(d, f, -l); d = v3.minus(d, [0, 0, 0]); a = v3.plus(a, d, v3.pkt(d, t)) } t = v3.no(v3.plus(a, f, -v3.pkt(a, f))) } if (t[2] < 0) t = v3.mal(t, -1);
      let nn = v3.no(v3.kr(f, t)); if (nn[0] * s > 0) nn = v3.mal(nn, -1);
      for (const [i, p] of V) { const d = v3.minus(p, W), l = v3.pkt(d, f) / weit, q = v3.pkt(d, t) / weit; const daumen = l < .72 ? glatt_(.2, .3, q - (l - .5) * .25) : 0; f1[i] = glatt_(.47, .6, l) * (1 - daumen); f2[i] = glatt_(.66, .8, l) }
      se.push({ f, n: nn, t, weit }) }
    return { se, f1, f2 } })() }

// ---------- Übertragung auf Kleidung, Haare und Haut ----------
/** Ein Feld (st Werte je Körperpunkt) auf die Punkte eines Netzes legen. null, wenn die Bindung unbekannt ist */
function feldAuf(b, W, st) {
  if (b.t === 'idx') { const Q = feldAuf(b.von, W, st); if (!Q) return null; const o = new Float32Array(b.idx.length * st); for (let i = 0; i < b.idx.length; i++) for (let q = 0; q < st; q++) o[i * st + q] = Q[b.idx[i] * st + q]; return o }
  const D = b.D; if (b.t === 'teil') { const n = D.r.length / 3, V = new Float32Array(n * st), o = new Float32Array(D.v.length * st); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const w = D.w[i * 3 + j], r = D.r[i * 3 + j] * st; if (w) for (let q = 0; q < st; q++) V[i * st + q] += W[r + q] * w } for (let i = 0; i < D.v.length; i++) for (let q = 0; q < st; q++) o[i * st + q] = V[D.v[i] * st + q]; return o }
  if (b.t === 'stoff') { const H = avaHuelle(W, D.quelle, st), o = new Float32Array(D.n * st); for (let i = 0; i < D.n; i++) { const h = D.h[i]; if (h >= 0) for (let q = 0; q < st; q++) o[i * st + q] = H[h * st + q]; else { const a = D.a[i] * st, c = D.b[i] * st, w = Math.max(0, D.w[i]); for (let q = 0; q < st; q++) o[i * st + q] = o[a + q] + (o[c + q] - o[a + q]) * w } } return o }
  return null }
/** Nächster Körperpunkt für alles ohne feste Bindung (Schmuck, Brille, Zusatzpunkte der Haut) */
function nahSuche(P, erlaubt) {
  const z = .4, M = new Map(), k = (a, b, c) => (a + 60) * 40000 + (b + 20) * 200 + c + 60; for (let i = 0; i < 13380; i++) { if (!erlaubt(i)) continue; const e = k(Math.floor(P[i * 3] / z), Math.floor(P[i * 3 + 1] / z), Math.floor(P[i * 3 + 2] / z)); let l = M.get(e); if (!l) M.set(e, l = []); l.push(i) }
  return (x, y, w) => { const a = Math.floor(x / z), b = Math.floor(y / z), c = Math.floor(w / z); let d = 1e9, r = -1; for (let R = 1; R < 9; R++) { for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (let l = -R; l <= R; l++) { if (R > 1 && Math.max(Math.abs(i), Math.abs(j), Math.abs(l)) < R) continue; const L = M.get(k(a + i, b + j, c + l)); if (L) for (const v of L) { const p = (P[v * 3] - x) ** 2 + (P[v * 3 + 1] - y) ** 2 + (P[v * 3 + 2] - w) ** 2; if (p < d) { d = p; r = v } } } if (r >= 0 && d < (R * z) ** 2) break } return Math.max(0, r) } }
/** Aus 27 Gewichten die vier stärksten behalten */
function besteVier(Q) { const S = KN.n, n = Q.length / S, I = new Uint16Array(n * 4), G = new Float32Array(n * 4); for (let i = 0; i < n; i++) { let su = 0; for (let k = 0; k < 4; k++) { let m = 0, j = 0; for (let q = 0; q < S; q++) { const w = Q[i * S + q]; if (w > m) { m = w; j = q } } if (m <= .002) break; I[i * 4 + k] = j; G[i * 4 + k] = m; su += m; Q[i * S + j] = 0 } if (su) for (let k = 0; k < 4; k++) G[i * 4 + k] /= su; else { I[i * 4] = 2; G[i * 4] = 1 } } return { I, G } }

// Gesichts- und Bauchformen, die sich im Betrieb regeln lassen
const REGLER = ['zu', 'laecheln', 'offen', 'brauehoch', 'bauch+'];
/** Zusätzliche Gesichtsformen, nur für Figuren, die sie brauchen. „name:L“ und „name:R“ wirken nur auf eine Gesichtshälfte */
let MEHR = [];
/** Selbst gerechnete Gesichtsformen, die das Grundmodell nicht mitbringt: Name -> f(o, g) schreibt Verschiebungen je Körperpunkt in o. Beispiel: massage.js */
const EIGENFORM = {};
function formFeld(g, n) { return AVA.Z['ff' + g + n + (AVA.EL?.length || 0)] ??= (() => { if (n.includes(':')) { const [q, s] = n.split(':'), o = formFeld(g, q).slice(), U = marken(AVA.F[g], g).U, v = s === 'L' ? 1 : -1; for (let i = 0; i < o.length / 3; i++) { const w = glatt_(-.1, .14, U[i * 3] * v); for (let a = 0; a < 3; a++) o[i * 3 + a] *= w } return o } const F = AVA.F[g], m = F.m[n], N = F.U.length / 3, E = AVA.EL || [], o = new Float32Array((N + E.length / 2) * 3); if (m) { const I = AVA.a(m[0]), d = AVA.a(m[1]); for (let q = 0; q < I.length; q++) for (let a = 0; a < 3; a++) o[I[q] * 3 + a] = d[q * 3 + a] * m[2] } EIGENFORM[n]?.(o, g); for (let i = 0; i < E.length / 2; i++) for (let a = 0; a < 3; a++) o[(N + i) * 3 + a] = (o[E[i * 2] * 3 + a] + o[E[i * 2 + 1] * 3 + a]) / 2; return o })() }

/** Skelett in eine fertige Figur einsetzen. G kommt aus avaBau */
function skelettEin(G, k) {
  const u = G.userData; if (!u.echt || !u.KP) return null; const T = DREI, g = istFem(k) ? 'f' : 'm', F = AVA.F[g], P = u.KP, L = F.lm, W = knochenGewicht(g), M = marken(F, g), U = M.U, S = KN.n;
  const r = { G, g, P, k, fue: fuelleWert(k), L, mm: [], B: Array.from({ length: S }, () => ({ p: [0, 0, 0], q: [0, 0, 0, 1] })), infl: { zu: 0, laecheln: 0, offen: 0, brauehoch: 0, 'bauch+': 0, gleit: 0 } };
  // Höhe auf dem Grundkörper -> Höhe auf der geformten Figur
  const HN_ = 64, hy = new Float32Array(HN_), hc = new Float32Array(HN_), y0 = L.fu - .7, hs = (L.nk + 3.5 - y0) / HN_; for (let i = 0; i < 13380; i++) if (M.arm[i] < 60) { const b = Math.floor((U[i * 3 + 1] - y0) / hs); if (b >= 0 && b < HN_) { hy[b] += P[i * 3 + 1]; hc[b]++ } } let vor = 0; for (let b = 0; b < HN_; b++) { hy[b] = hc[b] ? hy[b] / hc[b] : vor + hs; hy[b] = Math.max(vor, hy[b]); vor = hy[b] }
  const Y = y => { const a = Math.min(HN_ - 1.001, Math.max(0, (y - y0) / hs - .5)), i = Math.floor(a); return hy[i] + (hy[i + 1] - hy[i]) * (a - i) }; r.Y = Y;
  const mitte = (f) => { const m = [0, 0, 0]; let c = 0; for (let i = 0; i < 13380; i++) if (f(U[i * 3], U[i * 3 + 1], U[i * 3 + 2], M.arm[i], M.ta[i])) { m[0] += P[i * 3]; m[1] += P[i * 3 + 1]; m[2] += P[i * 3 + 2]; c++ } return m.map(v => v / (c || 1)) }, J = r.J = [];
  const rm = (y, z) => [0, Y(y), z]; J[0] = rm(L.sc + 1.05, L.zn - .05); J[1] = rm(L.ta + .75, L.zn - .1); J[2] = rm(L.ta + 1.95, L.zn - .15); J[3] = rm(L.nk - .1, L.zn - .1); J[4] = rm(L.nk + .85, L.zn + .15); J[KN.haar] = rm(L.nk + .9, L.zn - .35);
  const au = u.KG.userData.auge || [.29, Y(L.nk + 2), 1.15]; r.au = au; SEI.forEach((s, i) => { J[5 + i] = [s * au[0], au[1], au[2] - .24] });
  SEI.forEach((s, i) => { const A = KN.arm + i * 6, B = KN.bein + i * 4, q = (a, b) => mitte((x, y, z, ar, ta) => ar > 200 && x * s > 0 && ta >= a && ta <= b), h = handMass(g).se[i];
    J[A + 1] = q(90, 190); J[A] = [s * .4, J[A + 1][1] + .15, J[A + 1][2] + .1]; J[A + 2] = q(530, 630); J[A + 3] = q(1010, 1060); J[A + 4] = v3.plus(J[A + 3], h.f, h.weit * .53); J[A + 5] = v3.plus(J[A + 3], h.f, h.weit * .74);
    const x0 = mitte((x, y, z, ar) => ar < 60 && x * s > .05 && Math.abs(y - L.sc + .7) < .2), kn = mitte((x, y, z, ar) => ar < 60 && x * s > 0 && Math.abs(y - L.kn) < .2), fu = mitte((x, y, z, ar) => ar < 60 && x * s > 0 && Math.abs(y - L.fu - .85) < .16);
    J[B] = [x0[0] * .92, Y(L.sc + .72), Math.min(x0[2], L.zn + .3)]; J[B + 1] = kn; J[B + 2] = fu; J[B + 3] = [fu[0] * 1.02, .22, fu[2] + 1.15] });
  r.hand = handMass(g).se;
  // Dicke von Gesäß und Oberschenkel für das Sitzen
  let ge = 0, sv = 0; for (let i = 0; i < 13380; i++) { if (M.arm[i] > 60) continue; const y = U[i * 3 + 1]; if (y < L.sc - .3 && y > L.sc - 1.3) ge = Math.max(ge, J[KN.bein][2] - P[i * 3 + 2]); if (Math.abs(y - (L.sc + L.kn) / 2) < .4) sv = Math.max(sv, P[i * 3 + 2] - J[KN.bein][2]) } r.dickU = ge + .08; r.dickO = sv + .1;
  // Knochen-Textur, wie sie der Renderer für Skinning erwartet
  const daten = new Float32Array(16 * 16 * 4), tex = new T.CanvasTexture(document.createElement('canvas')); tex.isDataTexture = true; tex.isCanvasTexture = false; tex.image = { data: daten, width: 16, height: 16 }; tex.format = 1023; tex.type = 1015; tex.minFilter = tex.magFilter = 1003; tex.wrapS = tex.wrapT = 1001; tex.generateMipmaps = false; tex.flipY = false; tex.unpackAlignment = 1; tex.needsUpdate = true;
  const M4 = G.matrix.constructor, eins_ = new M4(); r.daten = daten; r.tex = tex; r.sk = { boneTexture: tex, update() { }, computeBoneTexture() { }, frame: -1 };
  // Netze binden
  const nah = {}, nahA = a => nah[a] ??= nahSuche(P, a === 'rumpf' ? i => M.arm[i] < 100 : () => true), kopfAb = Y(L.nk + 1), geos = new Map(), nullW = new Float32Array(S), kin = Y(L.nk + .45);
  for (const m of u.BG.children) { if (!m.isMesh) continue; const geo = m.geometry, A = geo.attributes.position.array, n = A.length / 3; let e = geos.get(geo);
    if (!e) { const art = m.userData.n || (m.userData.haut ? 'haut' : ''), b = m.userData.haut ? null : BIND.get(A); let sk, morph = {};
      const merk = b && (b.D || b.von?.D), ck = 'sk' + g + b?.t + (MEHR.length ? '+' + MEHR.join() : '');
      if (merk?.[ck] && merk[ck].n === n) ({ sk, morph } = merk[ck]); else {
        let Q, uebertrag; if (m.userData.haut) { const K = AVA.K.v, n0 = K.length, su = n > n0 ? nahA('rumpf') : null, z = new Int32Array(n); for (let i = 0; i < n; i++) z[i] = i < n0 ? K[i] : su(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]); uebertrag = (X, st) => { const o = new Float32Array(n * st); for (let i = 0; i < n; i++) for (let q = 0; q < st; q++) o[i * st + q] = X[z[i] * st + q]; return o } } else if (b) uebertrag = (X, st) => feldAuf(b, X, st);
        else { // starres Zubehör: über dem Kinn an den Kopf, sonst zum nächsten Körperpunkt
          let my = 0; for (let i = 1; i < A.length; i += 3) my += A[i]; my /= n; if (my > kopfAb || art === 'haar') { Q = new Float32Array(n * S); for (let i = 0; i < n; i++) Q[i * S + 4] = 1 } else { let hand = 0; const su = nahA('alle'); let a = -1; for (let i = 0; i < n; i += Math.max(1, n >> 5)) { const v = su(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]); if (M.ta[v] > 1000 && M.arm[v] > 200) { hand++; a = v } } if (hand > 8) { const kn_ = KN.arm + (P[a * 3] > 0 ? 0 : 6) + 3; Q = new Float32Array(n * S); for (let i = 0; i < n; i++) Q[i * S + kn_] = 1; m.userData.stab = 1 } else { const s2 = nahA('rumpf'), z = new Int32Array(n); for (let i = 0; i < n; i++) z[i] = s2(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]); uebertrag = (X, st) => { const o = new Float32Array(n * st); for (let i = 0; i < n; i++) for (let q = 0; q < st; q++) o[i * st + q] = X[z[i] * st + q]; return o } } } }
        Q ??= uebertrag(W, S); if (art === 'auge') { Q.fill(0); for (let i = 0; i < n; i++) Q[i * S + (A[i * 3] > 0 ? 5 : 6)] = 1 }
        // Lange Haare liegen auf den Schultern: unter dem Kinn folgen sie der Brust, nicht dem Kopf
        if (art === 'haar') for (let i = 0; i < n; i++) { const w = glatt_(kin + .5, kin - 1.6, A[i * 3 + 1]) * .8; Q.fill(0, i * S, i * S + S); Q[i * S + 4] = 1 - w; Q[i * S + KN.haar] = w }
        const bv = besteVier(Q); sk = { I: new T.BufferAttribute(bv.I, 4), G: new T.BufferAttribute(bv.G, 4) };
        if (uebertrag && art !== 'haar') for (const f of [...REGLER, ...MEHR]) { const X = uebertrag(formFeld(g, f), 3); let mx = 0; for (let i = 0; i < X.length; i++) mx = Math.max(mx, Math.abs(X[i])); if (mx > .004) morph[f] = X }
        if (merk && art !== 'haar') merk[ck] = { sk, morph, n } }
      // Attribute je Netz neu anlegen, die Zahlen teilen sich alle: so darf ein Netz freigegeben werden, ohne ein anderes zu stören
      geo.setAttribute('skinIndex', new T.BufferAttribute(sk.I.array, 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(sk.G.array, 4)); const namen = Object.keys(morph); if (namen.length) { geo.morphAttributes.position = namen.map(f => new T.BufferAttribute(morph[f], 3)); geo.morphTargetsRelative = true } e = { namen, infl: namen.map(() => 0), b, haut: m.userData.haut }; geos.set(geo, e); r.mm.push(e); e.geo = geo; e.art = art }
    m.isSkinnedMesh = true; m.skeleton = r.sk; m.bindMode = 'detached'; m.bindMatrix = eins_; m.bindMatrixInverse = eins_; m.frustumCulled = false; if (e.namen.length) { m.morphTargetInfluences = e.infl; m.morphTargetDictionary = {} } (e.netze ??= []).push(m) }
  // Körperumfang als Tabelle: Abstand von der Körperachse je Höhe und Richtung, mit Kleidung. Damit liegen Hände auf statt in dem Körper
  const YB = 40, TB = 36, uy = Y(L.sc - 2.2), oy = Y(L.nk), dy = (oy - uy) / YB, ax = J[1][2], R = new Float32Array(YB * TB), RD = new Float32Array(YB * TB), BD = formFeld(g, 'bauch+');
  const ein = (x, y, z, X, v) => { const b = Math.floor((y - uy) / dy); if (b < 0 || b >= YB) return; const t = Math.floor(((Math.atan2(x, z - ax) / 6.28318 + 1) % 1) * TB) % TB; if (v > X[b * TB + t]) X[b * TB + t] = v };
  for (const e of r.mm) { if (e.art === 'haar' || e.netze[0].userData.stab) continue; const A = e.geo.attributes.position.array, I = e.geo.attributes.skinIndex.array, Gw = e.geo.attributes.skinWeight.array; for (let i = 0, n = A.length / 3; i < n; i++) { let a = 0; for (let q = 0; q < 4; q++) { const j = I[i * 4 + q]; if (j > KN.arm && j < KN.bein && j !== KN.arm + 6) a += Gw[i * 4 + q] } if (a > .3) continue; const x = A[i * 3], z = A[i * 3 + 2]; ein(x, A[i * 3 + 1], z, R, Math.hypot(x, z - ax)) } }
  for (let i = 0; i < 13380; i++) if (M.arm[i] < 60 && (BD[i * 3] || BD[i * 3 + 2])) { const x = P[i * 3], z = P[i * 3 + 2] - ax, l = Math.hypot(x, z) || 1; ein(x, P[i * 3 + 1], P[i * 3 + 2], RD, (BD[i * 3] * x + BD[i * 3 + 2] * z) / l) }
  for (const X of [R, RD]) for (let s = 0; s < 3; s++) { const C = X.slice(); for (let b = 0; b < YB; b++) for (let t = 0; t < TB; t++) { const v = (B, t2) => C[Math.min(YB - 1, Math.max(0, B)) * TB + (t2 + TB) % TB], c = C[b * TB + t], m = (v(b - 1, t) + v(b + 1, t) + v(b, t - 1) + v(b, t + 1)) / 4; X[b * TB + t] = c ? Math.max(c * .55 + m * .45, c - .02) : Math.max(v(b - 1, t), v(b + 1, t), v(b, t - 1), v(b, t + 1)) } }
  r.tab = { R, RD, uy, dy, ax, YB, TB }; r.griffe = {};
  // Kopf mit Haaren: Punkt, an dem eine Hand ins Haar fasst
  const km = [0, au[1] + .1, .25]; r.haarPkt = [0, 1].map(i => { const d = v3.no([SEI[i] * .82, .3, .12]); let m = .8; for (const e of r.mm) { if (e.art && e.art !== 'haar' && e.art !== 'haut') continue; const A = e.geo.attributes.position.array; for (let j = 0; j < A.length; j += 3) { const y = A[j + 1] - km[1]; if (y < -1.2) continue; const x = A[j], z = A[j + 2] - km[2], l = Math.hypot(x, y, z), c = x * d[0] + y * d[1] + z * d[2]; if (c > l * .93 && c > m) m = c } } return v3.plus(km, d, Math.min(m, 1.7)) }); r.km = km;
  const nas = AVA.m.anker.nase; r.mund = [0, P[nas * 3 + 1] - .52, P[nas * 3 + 2] - .16]; r.top = P[AVA.m.anker.kopf * 3 + 1];
  // Rote Wangen als stufenlose Farbe in der Haut
  const hautM = u.BG.children.find(m => m.userData.haut)?.material; if (hautM && !hautM.toonArt) { let wz = -9; const wx = au[0] + .2, wy = au[1] - .62; for (let i = 0; i < 13380; i++) if (Math.abs(P[i * 3] - wx) < .1 && Math.abs(P[i * 3 + 1] - wy) < .1) wz = Math.max(wz, P[i * 3 + 2]); r.rot = { value: 0 }; const ort = { value: new T.Vector3(wx, wy, wz) }; hautM.onBeforeCompile = q => { q.uniforms.uRot = r.rot; q.uniforms.uWange = ort; q.vertexShader = 'varying vec3 vRuhe;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRuhe=position;'); q.fragmentShader = 'varying vec3 vRuhe;uniform float uRot;uniform vec3 uWange;\n' + q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{vec3 w=vec3(abs(vRuhe.x),vRuhe.yz)-uWange;float a=smoothstep(.62,.08,length(w*vec3(.8,1.15,.6)))+.55*smoothstep(.4,.05,length(vec3(vRuhe.x,vRuhe.y-uWange.y-.02,vRuhe.z-uWange.z-.35)));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.1,.56,.52)+diffuseColor.r*vec3(.07,.0,.0),clamp(a,0.,1.)*uRot*.72);}') }; hautM.customProgramCacheKey = () => 'wangen' }
  // Ruhehaltung der Arme: natürlich herabhängend, aber nie im Körper
  r.haeng = [0, 1].map(i => { const A = KN.arm + i * 6, S_ = J[A + 1], H = J[A + 3], s = SEI[i], l = v3.len(v3.minus(H, S_)); let p = [S_[0] + s * .28, S_[1] - l * .985, S_[2] + .42]; for (let q = 0; q < 14; q++) { let gut = true; for (const f of [.45, .7, 1, 1.2]) { const x = S_[0] + (p[0] - S_[0]) * f, y = S_[1] + (p[1] - S_[1]) * f, z = S_[2] + (p[2] - S_[2]) * f, th = Math.atan2(x, z - ax); if (Math.hypot(x, z - ax) < umfang(r, y, th, .6) + (f < .6 ? .02 : .2)) gut = false } if (gut) break; p[0] += s * .16; p[1] = S_[1] - Math.sqrt(Math.max(1, (l * .985) ** 2 - (p[0] - S_[0]) ** 2)) } return p });
  u.rig = r; return r }
/** Abstand Körperachse zu Oberfläche. b: wie rund der Bauch gerade ist */
function umfang(r, y, th, b = r.infl['bauch+']) { const t = r.tab, a = Math.min(t.YB - 1.001, Math.max(0, (y - t.uy) / t.dy - .5)), w = ((th / 6.28318 + 2) % 1) * t.TB - .5 + t.TB, i = Math.floor(a), j = Math.floor(w), f = a - i, g = w - j, v = (B, T) => { const o = B * t.TB + T % t.TB; return t.R[o] + t.RD[o] * b }; if (y < t.uy - .4 || y > t.uy + t.YB * t.dy + .3) return 0; return (v(i, j) * (1 - g) + v(i, j + 1) * g) * (1 - f) + (v(i + 1, j) * (1 - g) + v(i + 1, j + 1) * g) * f }
/** Punkt und Richtung nach außen auf der Körperoberfläche */
function flaeche(r, y, th, ab = 0) { const R = umfang(r, y, th), e = .12, rt = (umfang(r, y, th + e) - umfang(r, y, th - e)) / (2 * e), ry = (umfang(r, y + .25, th) - umfang(r, y - .25, th)) / .5, s = Math.sin(th), c = Math.cos(th), ut = [c, 0, -s], ur = [s, 0, c], n = v3.no([ur[0] * R - ut[0] * rt, -ry * R, ur[2] * R - ut[2] * rt]); return { p: [s * R + n[0] * ab, y + n[1] * ab, r.tab.ax + c * R + n[2] * ab], n, t: v3.no(v3.plus(v3.mal(ut, R), ur, rt)) } }

// ---------- Haltung lösen: Rumpf vorwärts, Arme und Beine rückwärts (Inverse Kinematik) ----------
/** Zwei Knochen auf ein Ziel legen. Gibt Drehungen und Gelenkpunkte zurück */
function zweiGelenk(S, Z, a, b, pol, d1, d2, p0) { let d = v3.minus(Z, S), l = v3.len(d); const mx = (a + b) * .9995, mi = Math.abs(a - b) + .15; const L_ = Math.min(mx, Math.max(mi, l)); const D = l > 1e-5 ? v3.mal(d, 1 / l) : [0, -1, 0], Z2 = v3.plus(S, D, L_), h = (a * a - b * b + L_ * L_) / (2 * L_), q = Math.sqrt(Math.max(0, a * a - h * h)); let p = v3.plus(pol, D, -v3.pkt(pol, D)); if (v3.len(p) < 1e-3) p = [0, 0, 1]; p = v3.no(p); const E = v3.plus(v3.plus(S, D, h), p, q); return { E, Z: Z2, q1: q4.paar(d1, p0, v3.minus(E, S), p), q2: q4.paar(d2, p0, v3.minus(Z2, E), p), fehl: Math.max(0, l - mx) } }
const anKn = (b, o, p) => v3.plus(b.p, q4.dreh(b.q, v3.minus(p, o)));
/** p: geglättete Haltung, fuss: Fußziele im Raum der Figur */
function loesen(r, p, fuss) {
  const J = r.J, B = r.B, kn = (i, v, q) => { const V = B[v]; B[i].q = q4.mal(V.q, q); B[i].p = v3.plus(V.p, q4.dreh(V.q, v3.minus(J[i], J[v]))) };
  B[0].q = q4.winkel(...p.br); B[0].p = v3.plus(J[0], p.b);
  // Becken so weit senken, dass beide Füße auf ihrem Platz bleiben können
  let senk = 0; for (let i = 0; i < 2; i++) { const b = KN.bein + i * 4, H = v3.plus(B[0].p, q4.dreh(B[0].q, v3.minus(J[b], J[0]))), f = fuss[i], l = (v3.len(v3.minus(J[b + 1], J[b])) + v3.len(v3.minus(J[b + 2], J[b + 1]))) * .998, w = (H[0] - f.a[0]) ** 2 + (H[2] - f.a[2]) ** 2, mx = f.a[1] + Math.sqrt(Math.max(.5, l * l - w)); senk = Math.max(senk, H[1] - mx) } B[0].p[1] -= senk;
  kn(1, 0, q4.winkel(...p.w1)); kn(2, 1, q4.winkel(...p.w2)); kn(3, 2, q4.winkel(...p.ha)); kn(4, 3, q4.winkel(...p.ko)); for (let i = 0; i < 2; i++) kn(5 + i, 4, q4.winkel(p.au[1], p.au[0], 0));
  // Lange Haare: aufrecht liegen sie am Rücken, beim Vorbeugen fallen sie nach unten
  { const o = q4.dreh(B[2].q, [0, 1, 0])[1]; B[KN.haar].p = anKn(B[4], J[4], J[KN.haar]); B[KN.haar].q = q4.misch(B[2].q, [0, 0, 0, 1], glatt_(.86, .45, o)) }
  r.ell = r.ell || [];
  for (let i = 0; i < 2; i++) { const s = SEI[i], A = KN.arm + i * 6, a = p.arm[i], h = r.hand[i]; kn(A, 2, q4.winkel(0, -s * a.cl[1], s * a.cl[0]));
    const S = v3.plus(B[A].p, q4.dreh(B[A].q, v3.minus(J[A + 1], J[A]))), qh = q4.misch([0, 0, 0, 1], B[2].q, .5), an = [q => v3.plus(S, q4.dreh(qh, v3.minus(q, J[A + 1]))), q => anKn(B[2], J[2], q), q => anKn(B[1], J[1], q), q => anKn(B[4], J[4], q), q => q], qs = [qh, B[2].q, B[1].q, B[4].q, [0, 0, 0, 1]];
    let Z = [0, 0, 0], su = 0, qz = null, qw = 0; const hq = q4.paar(h.f, h.n, a.f, a.n); for (let j = 0; j < 5; j++) { const w = Math.max(0, a.w[j]); if (w < .002) continue; Z = v3.plus(Z, an[j](a.p), w); su += w; if (j) { const q = q4.mal(qs[j], hq); qw += w; qz = qz ? q4.misch(qz, q, w / qw) : q } } Z = v3.mal(Z, 1 / (su || 1)); const frei = 1 - qw / (su || 1);
    // Hand aus dem Körper schieben
    if (!a.durch) for (const [bn, lo, hi] of [[1, -9, J[2][1] + .5], [2, J[2][1] + .5, 99]]) { const q = v3.plus(J[bn], q4.dreh(q4.um(B[bn].q), v3.minus(Z, B[bn].p))); if (q[1] < lo || q[1] >= hi) continue; const x = q[0], z = q[2] - r.tab.ax, R = Math.hypot(x, z), th = Math.atan2(x, z), so = umfang(r, q[1], th); if (so && R < so + .3) { const f = (so + .3) / (R || 1); Z = anKn(B[bn], J[bn], [x * f, q[1], r.tab.ax + z * f]) } break }
    const d1 = v3.minus(J[A + 2], J[A + 1]), d2 = v3.minus(J[A + 3], J[A + 2]), pol = v3.no(a.pol), g = zweiGelenk(S, Z, v3.len(d1), v3.len(d2), pol, d1, d2, [s * .25, 0, -1]);
    B[A + 1].p = S; B[A + 1].q = g.q1; let qu = g.q2, qha = qu; if (qz) { const ax = v3.no(d2), rel = q4.mal(q4.um(qu), qz); let tw = 2 * Math.atan2(rel[0] * ax[0] + rel[1] * ax[1] + rel[2] * ax[2], rel[3]); if (tw > Math.PI) tw -= 2 * Math.PI; if (tw < -Math.PI) tw += 2 * Math.PI; tw = Math.max(-2.3, Math.min(2.3, tw)) * (1 - frei); const qt = q4.mal(qu, q4.achse(ax, tw)); qha = q4.misch(qu, qz, 1 - frei); const re = q4.mal(q4.um(qt), qha), wi = 2 * Math.acos(Math.min(1, Math.abs(re[3]))); if (wi > 1.35) qha = q4.misch(qt, qha, 1.35 / wi); qu = q4.mal(qu, q4.achse(ax, tw * .6)) }
    B[A + 2].p = g.E; B[A + 2].q = qu; B[A + 3].p = g.Z; B[A + 3].q = qha; r.ell[i] = g; const kr_ = v3.no(v3.kr(h.f, h.n)); kn(A + 4, A + 3, q4.achse(kr_, a.cu * .9)); kn(A + 5, A + 4, q4.achse(kr_, a.cu * 1.15)) }
  r.fehl = 0; for (let i = 0; i < 2; i++) { const s = SEI[i], b = KN.bein + i * 4, f = fuss[i], H = v3.plus(B[0].p, q4.dreh(B[0].q, v3.minus(J[b], J[0]))), d1 = v3.minus(J[b + 1], J[b]), d2 = v3.minus(J[b + 2], J[b + 1]), kd = Math.sin(f.yaw), pol = [kd + s * (.1 + p.knie), 0, Math.cos(f.yaw)], g = zweiGelenk(H, f.a, v3.len(d1), v3.len(d2), pol, d1, d2, [s * .1, 0, 1]); B[b].p = H; B[b].q = g.q1; B[b + 1].p = g.E; B[b + 1].q = g.q2; B[b + 2].p = g.Z; B[b + 2].q = f.q; kn(b + 3, b + 2, q4.achse([1, 0, 0], -Math.max(0, f.nick))); r.fehl = Math.max(r.fehl, g.fehl) }
  // Matrizen in die Textur schreiben
  const D = r.daten; for (let i = 0; i < KN.n; i++) { const { p: P, q: [x, y, z, w] } = B[i], o = J[i], a = i * 16, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2; const m0 = 1 - yy - zz, m1 = xy + wz, m2 = xz - wy, m4 = xy - wz, m5 = 1 - xx - zz, m6 = yz + wx, m8 = xz + wy, m9 = yz - wx, m10 = 1 - xx - yy; D[a] = m0; D[a + 1] = m1; D[a + 2] = m2; D[a + 3] = 0; D[a + 4] = m4; D[a + 5] = m5; D[a + 6] = m6; D[a + 7] = 0; D[a + 8] = m8; D[a + 9] = m9; D[a + 10] = m10; D[a + 11] = 0; D[a + 12] = P[0] - (m0 * o[0] + m4 * o[1] + m8 * o[2]); D[a + 13] = P[1] - (m1 * o[0] + m5 * o[1] + m9 * o[2]); D[a + 14] = P[2] - (m2 * o[0] + m6 * o[1] + m10 * o[2]); D[a + 15] = 1 } if (r.kopfZ) { const n = B[4].p, h = r.kopfZ; for (const i of [4, 5, 6, KN.haar]) { const a = i * 16; for (const q of [0, 4, 8]) for (let c = 0; c < 3; c++) D[a + q + c] *= h; for (let c = 0; c < 3; c++) D[a + 12 + c] = n[c] + (D[a + 12 + c] - n[c]) * h } } r.tex.needsUpdate = true;
  for (const e of r.mm) for (let j = 0; j < e.namen.length; j++) e.infl[j] = r.infl[e.namen[j]] || 0; if (r.rot) r.rot.value = p.ge[4] }
/** Von einer Körperform in eine neue gleiten: die alte Form liegt als Morph über der neuen */
function gleiten(r, Palt) { if (!Palt || Palt.length !== r.P.length) return false; const D = new Float32Array(r.P.length); let mx = 0; for (let i = 0; i < D.length; i++) { D[i] = Palt[i] - r.P[i]; if (i < 40140) mx = Math.max(mx, Math.abs(D[i])) } if (mx < .004) return false; let su = null;
  for (const e of r.mm) { if (e.namen.includes('gleit')) continue; let X; const A = e.geo.attributes.position.array, n = A.length / 3; if (e.haut) { const K = AVA.K.v; su ??= nahSuche(r.P, i => AVA.F[r.g].arm[i] < 100); X = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const z = (i < K.length ? K[i] : su(A[i * 3], A[i * 3 + 1], A[i * 3 + 2])) * 3; X[i * 3] = D[z]; X[i * 3 + 1] = D[z + 1]; X[i * 3 + 2] = D[z + 2] } } else if (e.b) X = feldAuf(e.b, D, 3); if (!X) continue; e.geo.morphAttributes.position = [...(e.geo.morphAttributes.position || []), new DREI.BufferAttribute(X, 3)]; e.geo.morphTargetsRelative = true; e.namen.push('gleit'); e.infl.push(1); for (const m of e.netze) { m.morphTargetInfluences = e.infl; m.morphTargetDictionary = {} } } r.infl.gleit = 1; return true }
