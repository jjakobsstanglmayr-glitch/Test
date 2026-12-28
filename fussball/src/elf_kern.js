// ---------- Fußball elf gegen elf: die Simulation. Ohne Bild, ohne Ton, ohne Browser ----------
// Fester Takt von 60 Schritten je Sekunde. Feld: x -34 bis 34, z 0 bis 105.
// Mannschaft 0 greift immer das Tor bei z = 0 an, Mannschaft 1 das bei z = 105.
// „u“ ist der Weg nach vorn aus Sicht einer Mannschaft: 0 eigene Torlinie, 105 gegnerische.
const ELF_AUFSTELLUNG = [[4, 0], [27, -23], [21, -8], [21, 8], [27, 23], [38, 0], [48, -12], [48, 12], [68, -23], [71, 0], [68, 23]];
const ELF_REIHE = [0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3];
const ELF_TOR = { b: 3.66, h: 2.44 };
const elfKl = (x, a, b) => x < a ? a : x > b ? b : x, elfMix = (a, b, t) => a + (b - a) * t, elfWinkel = w => Math.atan2(Math.sin(w), Math.cos(w));

/** Ballflug, ein Schritt. Auch für Vorhersagen benutzt, damit Bild, KI und Torwart dieselbe Physik sehen */
function elfFlug(p, dt, T) {
  const B = T.ball, r = B.radius, v = Math.hypot(p.vx, p.vy, p.vz);
  if (p.y > r + .012 || p.vy > .05) {
    const l = Math.exp(-B.luft * v * dt);
    if (p.dr) { const h = Math.hypot(p.vx, p.vz) || 1, a = B.magnus * p.dr * v * dt; const nx = -p.vz / h, nz = p.vx / h; p.vx += nx * a; p.vz += nz * a }
    p.vx *= l; p.vz *= l; p.vy = p.vy * l - (B.schwerkraft + B.magnus * (p.top || 0) * v) * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.y < r) { p.y = r; if (p.vy < -1.1) { p.vy *= -B.sprung; p.vx *= B.sprungBremse; p.vz *= B.sprungBremse; p.dr = (p.dr || 0) * .5; p.top = 0 } else p.vy = 0 }
  } else {
    p.y = r; p.vy = 0; const h = Math.hypot(p.vx, p.vz);
    if (h > 0) { const n = Math.max(0, h - (B.rollFest + B.rollTempo * h) * dt) / h; if (p.dr) { const a = B.magnus * p.dr * h * dt * .22; const nx = -p.vz / h, nz = p.vx / h; p.vx += nx * a; p.vz += nz * a } p.vx *= n; p.vz *= n }
    p.x += p.vx * dt; p.z += p.vz * dt;
  }
  if (p.dr) p.dr *= Math.exp(-B.drallVerlust * dt);
}

/** c: { teams: [{ sp: [11 Spieler], bank: [], q }], mensch, halbzeit, pokal, saat, darf, tune }
 *  Spieler: { name, nr, du, w: { tempo, schuss, pass, drib, def, phys, aus, tor, elfer, frei, kopf, weit } } mit Werten von 0 bis 1
 *  q: Spielverstand der KI von 0 bis 1. Er ändert Reaktion, Entscheidungen und Genauigkeit, nie das Tempo */
function elfSim(c) {
  const T = c.tune || ELF_TUNE, DT = 1 / 60, { b: TB, h: TH } = ELF_TOR, PI = Math.PI;
  let saat = (c.saat ?? Math.random() * 4294967296) >>> 0;
  const zuf = () => { saat = saat + 0x6D2B79F5 | 0; let t = Math.imul(saat ^ saat >>> 15, 1 | saat); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const gauss = () => (zuf() + zuf() + zuf() + zuf() - 2) * 1.73, von = (a, b) => a + zuf() * (b - a), aus = l => l[Math.floor(zuf() * l.length)];
  const vorn = t => t ? 1 : -1, zu = (t, u) => t ? u : 105 - u, gz = t => t ? 105 : 0, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), U = p => p.t ? p.z : 105 - p.z;
  const b = { x: 0, y: .11, z: 52.5, vx: 0, vy: 0, vz: 0, dr: 0, top: 0, o: null, l1: null, l2: null, ziel: null, seit: 9 };
  const L = [], Q = [c.teams[0].q, c.teams[1].q], leereStat = () => ({ schuss: 0, tor: 0, pass: 0, an: 0, zwei: 0, fang: 0, foul: 0, ecke: 0, gelb: 0, rot: 0, besitz: 0, abseits: 0, parade: 0 });
  const S = {
    L, b, T, Q, zeit: 0, tore: [0, 0], hz: 1, uhr: 0, nach: 0, unter: 0, ruhe: null, jubel: 0, ende: false, elf: null, pause: false,
    aktiv: null, stick: null, sprint: false, pressen: false, eng: false, autoWechsel: true, ereignisse: [], liste: [], stat: [leereStat(), leereStat()],
    du: { p: 0, pa: 0, s: 0, sa: 0, l: 0, lg: 0, m: 0 }, besitz: 0, passZiel: null, schuss: null, netz: { x: 0, y: 1, tief: 0, v: 0, t: 0 }, puffer: null, bank: [[], []], wechselFrei: [5, 5], karten: [], verletzt: null, zufall: zuf
  };
  const melde = (art, d = {}) => { S.ereignisse.push({ art, ...d }) };
  const team = t => t ? L.slice(n0()) : L.slice(0, n0()), n0 = () => { let n = 0; for (const p of L) if (!p.t) n++; return n };
  let M = [[], []]; const reihen = () => { M = [L.filter(p => !p.t), L.filter(p => p.t)] };
  const neuP = (s, t, i) => ({ i, t, g: ELF_REIHE[i], name: s.name, nr: s.nr, du: !!s.du, w: s.w, x: 0, z: 0, vx: 0, vz: 0, ox: 0, oz: 0, ry: t ? 0 : PI, akt: null, stun: 0, cd: 0, bcd: 0, aus: s.aus ?? 1, gelb: 0, tb: 0, seitK: 9, trick: 0, weich: 0, denk: zuf() * .4, plan: null, lauf: null, laufP: 0, wa: zuf() * 6.28, sx: 0, sz: 0, frisch: 0, gangV: 0, bilanz: { tore: 0, vor: 0, pass: 0, an: 0, schuss: 0, zwei: 0 } });
  for (const t of [0, 1]) { c.teams[t].sp.forEach((s, i) => L.push(neuP(s, t, i))); S.bank[t] = (c.teams[t].bank || []).slice() }
  reihen();
  const mensch = p => c.mensch && !p.t && p === S.aktiv, nah = (p, A) => { let d = 99, r = null; for (const q of A) { if (q === p) continue; const e = dist(p, q); if (e < d) { d = e; r = q } } return [d, r] };
  const feld = t => M[t].filter(p => p.i), gegner = p => M[1 - p.t], torw = t => M[t].find(p => !p.i) || M[t][0];
  S.minute = () => { const H = c.halbzeit || T.regeln.halbzeit, R = [0, 45, 90, 105, 120], l = S.hz > 2 ? 15 : 45, H_ = S.hz > 2 ? H / 3 : H; return { m: Math.min(R[S.hz], R[S.hz - 1] + Math.floor(S.uhr / H_ * l)), plus: Math.max(0, Math.floor((S.uhr - H_) / H_ * l) + (S.uhr >= H_ ? 1 : 0)) } };
  const hzDauer = () => (c.halbzeit || T.regeln.halbzeit) / (S.hz > 2 ? 3 : 1);

  // ---------- Laufen ----------
  const muede = p => 1 - T.spieler.muedeTempo * elfKl(1 - p.aus * 1.25, 0, 1);
  const vTrab = p => (T.spieler.trab + T.spieler.trabPlus * p.w.tempo) * muede(p), vSprint = p => (T.spieler.sprint + T.spieler.sprintPlus * p.w.tempo) * muede(p);
  S.vSprint = vSprint; S.vTrab = vTrab;
  /** Eine Figur mit Masse: Antritt, Bremsweg und ein Wendekreis, der mit dem Tempo wächst */
  function lenke(p, dx, dz, v, dt, f = 1) {
    p.stemm = Math.max(0, (p.stemm || 0) - dt * 3.4);
    const s = T.spieler, l = Math.hypot(dx, dz), sp = Math.hypot(p.vx, p.vz); p.wx = l > 1e-4 ? dx / l * v : 0; p.wz = l > 1e-4 ? dz / l * v : 0;
    if (v < .06 || l < 1e-4) { const n = Math.max(0, sp - s.bremsen * dt); if (sp > 0) { p.vx *= n / sp; p.vz *= n / sp } return }
    const zx = dx / l, zz = dz / l, a = (s.beschl + s.beschlPlus * p.w.tempo) * (1 - s.antrittAbfall * Math.min(1, sp / vSprint(p)) ** s.antrittKurve) * (p.ruhig ? s.locker : 1) + .4;
    if (sp < 2.1) { const ex = zx * v - p.vx, ez = zz * v - p.vz, e = Math.hypot(ex, ez), m = Math.min(e, a * 1.25 * dt); if (e > 0) { p.vx += ex / e * m; p.vz += ez / e * m } return }
    const h = Math.atan2(p.vx, p.vz), w = elfWinkel(Math.atan2(zx, zz) - h), aw = Math.abs(w); if (aw > .95 && sp > 2.4 && p.stemm < .25) { p.stemm = 1; p.stemmS = Math.sign(w); p.stemmW = Math.atan2(zx, zz) } else if (p.stemm > 0) p.stemmW = Math.atan2(zx, zz);
    if (aw > s.kehrt) { const n = Math.max(0, sp - s.bremsen * 1.75 * dt); p.vx = p.vx / sp * n + zx * 2.2 * dt; p.vz = p.vz / sp * n + zz * 2.2 * dt; return }
    const om = s.wenden * f * (.82 + .36 * p.w.drib) / Math.max(3, sp), dreh = Math.sign(w) * Math.min(aw, om * dt), vz = v * (1 - .34 * Math.min(1, aw / 1.7));
    let n = sp; if (n < vz) n = Math.min(vz, n + a * dt); else n = Math.max(vz, n - s.bremsen * .55 * dt);
    const h2 = h + dreh; p.vx = Math.sin(h2) * n; p.vz = Math.cos(h2) * n;
  }
  /** Zu einem Punkt laufen und dort zum Stehen kommen */
  function geh(p, x, z, v, dt) { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz); lenke(p, dx, dz, l < .22 ? 0 : Math.min(v, Math.sqrt(2 * T.spieler.bremsen * .62 * l)), dt) }
  /** Laufen ohne Ball: Das Ziel wandert ständig mit dem Spiel. Wie in FC Mobile läuft der Spieler dessen Tempo mit und gleicht den Rest
   *  sanft aus, statt hinzusprinten, zu stoppen und wieder loszulaufen */
  function halte(p, x, z, k, dt, r = 2.4) {
    const h = p.hz; if (!h || S.zeit - h.t > .25 || Math.hypot(x - h.x, z - h.z) > 9) p.hz = { x, z, t: S.zeit, vx: 0, vz: 0 }; else { const g = 1 - Math.exp(-dt / .3), dx = (x - h.x) * g, dz = (z - h.z) * g, f = 1 - Math.exp(-dt / .35); h.x += dx; h.z += dz; h.vx += (dx / dt - h.vx) * f; h.vz += (dz / dt - h.vz) * f; h.t = S.zeit }
    const Ob = b.o; if (Ob && Ob !== p && Ob.t === p.t && Ob.i) { const ax = x - Ob.x - Ob.vx * .5, az = z - Ob.z - Ob.vz * .5, a = Math.hypot(ax, az); if (a < T.ki.platzLassen) { const f = T.ki.platzLassen / Math.max(.5, a); p.hz.x += (Ob.x + Ob.vx * .5 + ax * f - p.hz.x) * dt * 2.5; p.hz.z += (Ob.z + Ob.vz * .5 + az * f - p.hz.z) * dt * 2.5 } }
    const q = p.hz, ex = q.x - p.x, ez = q.z - p.z, d = Math.hypot(ex, ez), zv = Math.hypot(q.vx, q.vz); if (zv < .9 && (p.rast ? d < r * .6 : d < .45)) { p.rast = true; p.ruhig = true; lenke(p, 0, 0, 0, dt); p.ruhig = false; return }
    p.rast = false; const wx = q.vx + ex * 1.15, wz = q.vz + ez * 1.15, w = Math.hypot(wx, wz); p.ruhig = k < .9 || k >= 1 && d < 3 && !p.kurz; let v = eil(p, k); if (k >= 1) v = elfMix(Math.min(v, vTrab(p)), v, elfKl((d - 3.5) / 5, 0, 1)); lenke(p, wx, wz, Math.min(w, v), dt); p.ruhig = false;
  }
  const eil = (p, k) => k >= 1 ? (p.sprintet = true, vSprint(p)) : k >= .9 ? vTrab(p) * 1.08 : vTrab(p) * k * T.ki.gemuetlich;

  // ---------- Bahn des freien Balls voraussehen ----------
  let bahn = [], bahnT = -1;
  const planen = () => { const p = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, dr: b.dr, top: b.top }; bahn = [[p.x, p.z, p.y]]; for (let i = 0; i < 40; i++) { for (let k = 0; k < 4; k++) elfFlug(p, .025, T); bahn.push([p.x, p.z, p.y]) } bahnT = S.zeit };
  /** Frühester Punkt, an dem p den Ball erreicht: [Zeit, x, z, Höhe] */
  function treff(p, hoch = 1.2) {
    if (!bahn.length) planen();
    const v = vSprint(p) * .97, alt = S.zeit - bahnT; let e = null;
    for (let i = Math.max(1, Math.ceil(alt / .1)); i < bahn.length; i++) { const [x, z, y] = bahn[i], t = i * .1 - alt; if (y > (p.i ? hoch : 2.3)) continue; if (Math.abs(x) > 34.6 || z < -.4 || z > 105.4) break; e = [x, z, y];
      const d = Math.hypot(x - p.x, z - p.z), an = Math.max(0, .28 - .06 * ((p.vx * (x - p.x) + p.vz * (z - p.z)) / (d || 1))); if (d < .6 + v * Math.max(0, t - an) + 3 * Math.min(t, an)) return [t, x, z, y] }
    const q = e || bahn[bahn.length - 1]; return [4 + Math.hypot(p.x - q[0], p.z - q[1]) / v, q[0], q[1], .1];
  }
  /** Ball im Lauf mitnehmen: nicht den frühesten Punkt suchen, sondern den, der den Schritt nicht bricht. Der Läufer bleibt im Tempo und
   *  der Ball kommt zu ihm, statt dass er abstoppt und ihm entgegenläuft. Kommt ein Gegner früher hin, wird es der frühere Punkt */
  function treffLauf(p, rx, rz) {
    const frueh = treff(p), l = Math.hypot(rx, rz), db_ = Math.hypot(b.x - p.x, b.z - p.z); if (l < .1 || db_ < 1 || frueh[0] >= 4) return frueh;
    const v = vSprint(p) * .97, sp = Math.hypot(p.vx, p.vz), alt = S.zeit - bahnT, G = gegner(p); let e = frueh, w = -99; rx /= l; rz /= l;
    for (let i = Math.max(1, Math.ceil(alt / .1)); i < bahn.length; i++) { const [x, z, y] = bahn[i], t = i * .1 - alt; if (y > 1.1 && p.i) continue; if (Math.abs(x) > 33.6 || z < 1 || z > 104) break; if (t > frueh[0] + 2.2) break;
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || .01; if (d > .5 + v * t - Math.max(0, v - sp) * .3) continue; let g = 9; for (const q of G) if (q.stun <= .3) g = Math.min(g, Math.max(0, Math.hypot(q.x - x, q.z - z) - .5) / vSprint(q) + .12);
      const n = Math.min(1, d / t / v) * (dx * rx + dz * rz) / d * 1.5 - t * .12 - Math.max(0, t + .12 - g) * 3; if (n > w) { w = n; e = [t, x, z, y] } }
    return e;
  }
  S.treff = treff; S.luecke = (...a) => luecke(...a); S.imAbseits = m => imAbseits(m);

  // ---------- Ballkontakt ----------
  function besitzer(p) {
    if (b.o === p) return; const alt = b.o, war = S.besitz;
    if (alt && alt.t !== p.t) { S.stat[p.t].zwei++; p.bilanz.zwei++ }
    if (!alt && b.pass) { const q = b.pass; if (q.von.t === p.t && q.von !== p) { S.stat[p.t].an++; q.von.bilanz.an++; if (!q.von.t && (q.mensch || q.von.du)) S.du.pa++ } else if (q.von.t !== p.t) S.stat[p.t].fang++ }
    b.pass = null; S.schuss = null; S.besitz = p.t; b.o = p; b.ziel = null; p.tb = 0; p.am = false; p.lage = undefined; p.seitK = 9; p.frisch = .16; p.plan = null; p.denk = Math.min(p.denk, .22) + .1 * zuf(); p.halt = 0; p.vorlage = 0; merke(p);
    if (war !== p.t) { for (const q of L) q.lauf = null; abs = null; Object.assign(pr[war], { verlust: S.zeit, vx: p.x, vz: p.z }); konter[p.t] = S.zeit }
    if (vorteil && vorteil.t !== p.t) return vorteilAus();
    if (!p.t) { S.aktiv = p } else if (war !== p.t || alt) autoWechsel(true);
  }
  const merke = p => { if (b.l1 !== p) { b.l2 = b.l1; b.l1 = p } };
  const los = () => { b.o = null; b.seit = 0; planen() };
  /** Ballführung: Der Ball gehört zum Fuß. Er pendelt im Takt der Schritte vor dem Spieler, zieht bei einer Wende zuerst mit
   *  und wartet nie irgendwo. Frei wird er nur durch Gegner, Schuss, Pass oder Vorlage */
  function kontakt(p, wx, wz) { p.dw = Math.atan2(wx, wz); p.ph = 0; p.am = true; p.seitK = 0; p.fuss = -(p.fuss || 1); merke(p); melde('kontakt', { p, v: Math.hypot(p.vx, p.vz) }) }
  function dribble(p, dt, wx, wz, v, sprint) {
    const D = T.dribbling, d = Math.hypot(b.x - p.x, b.z - p.z), sp = Math.hypot(p.vx, p.vz); p.tb -= dt; p.seitK += dt;
    if (p.vorlage > 0) { p.vorlage -= dt; p.am = false; if (d > D.verlorenVorlage) { p.vorlage = 0; return los() } if (d < 1.15 && p.seitK > .3) p.vorlage = 0; else return }
    if (!p.am) { if (d > D.verloren) return los(); if (d < D.reichweite && b.y < .9 && p.tb <= 0) { p.am = true; p.dw = d > .15 ? Math.atan2(b.x - p.x, b.z - p.z) : p.ry; p.ph = 0; p.seitK = 0 } else return }
    // Richtung: Der Ball geht mit dem Stick, der Körper folgt
    const ziel = v > .4 ? Math.atan2(wx, wz) : p.dw, w = elfWinkel(ziel - p.dw), n = Math.min(Math.abs(w), elfMix(D.drehen, D.drehenSprint, sprint) * dt); if (Math.abs(w) > .5 && p.seitK > .16) { p.seitK = 0; p.fuss = -(p.fuss || 1); p.ph = 0; melde('kontakt', { p, v: sp }) } p.dw += Math.sign(w) * n;
    const takt = p.eng ? D.taktEng : elfMix(D.takt, D.taktSprint, sprint), tempo_ = Math.min(1, sp / 4.5); p.ph += dt / takt * tempo_; if (p.ph >= 1) { p.ph -= 1; p.seitK = 0; p.fuss = -(p.fuss || 1); merke(p); melde('kontakt', { p, v: sp }) }
    const vor = p.eng ? D.vorEng : elfMix(D.vor, D.vorSprint, sprint), hub = (p.eng ? .06 : elfMix(D.hub, D.hubSprint, sprint)) * (1.15 - .3 * p.w.drib) * tempo_; p.lage = (p.lage ?? vor) + (vor - (p.lage ?? vor)) * Math.min(1, dt * 9);
    const l = p.lage + hub * Math.sin(p.ph * PI), X = p.x + p.vx * dt + Math.sin(p.dw) * l - b.x, Z = p.z + p.vz * dt + Math.cos(p.dw) * l - b.z, k = 1 - Math.exp(-dt * D.fest); let vx = X * k / dt, vz = Z * k / dt; const vb = Math.hypot(vx, vz), mx = Math.max(11, sp + 7); if (vb > mx) { vx *= mx / vb; vz *= mx / vb } b.vx = vx; b.vz = vz; b.dr = b.top = 0; if (b.y > .13) b.vy = Math.min(b.vy, -2); else { b.y = T.ball.radius; b.vy = 0 }
  }
  /** Freien Ball annehmen. Der Stick bestimmt die Richtung des ersten Kontakts */
  function annahme(p, rx, rz, v) {
    const A = T.annahme, rel = Math.hypot(b.vx - p.vx, b.vz - p.vz), dr = nah(p, gegner(p))[0], gut = .55 * p.w.drib + .45 * p.w.pass, h = Math.hypot(rx, rz), sp = Math.hypot(p.vx, p.vz);
    const f = elfKl((rel - 7) / 22, 0, 1) * (1.15 - gut) * A.fehler + (b.y > .6 ? .12 : 0) + (dr < 1.6 ? .1 * (1.2 - gut) : 0), wx = h > .1 ? rx / h : sp > 1 ? p.vx / sp : Math.sin(p.ry), wz = h > .1 ? rz / h : sp > 1 ? p.vz / sp : Math.cos(p.ry), e = gauss() * f * 1.1, cs = Math.cos(e), sn = Math.sin(e), vv = (h > .1 ? 2.1 + sp * .75 : .9 + sp * .5) + f * 5.5;
    besitzer(p); b.vx = p.vx * .25 + (wx * cs - wz * sn) * vv; b.vz = p.vz * .25 + (wx * sn + wz * cs) * vv; b.vy = b.y > .4 ? -1.5 : 0; b.dr = b.top = 0; p.tb = f > .25 ? .16 : .05; p.am = false; p.lage = undefined; p.seitK = 0; melde('annahme', { p, v: rel }); void v;
  }

  // ---------- Zielen ----------
  /** Starttempo eines flachen Balls, der nach d Metern noch mit v1 ankommt, und seine Laufzeit */
  const rollen = (d, v1) => { const A = T.ball.rollFest, B = T.ball.rollTempo; let v = v1, t = 0; const n = Math.max(1, Math.ceil(d)), h = d / n; for (let i = 0; i < n; i++) { t += h / v; v += (A + B * v) / v * h } return [Math.min(v, 34), t] };
  /** Anfangsgeschwindigkeit, mit der der Ball nach t Sekunden bei (x, y, z) ist. Rechnet Luft und Effet mit ein */
  function wurf(x, y, z, t, dr = 0, top = 0) {
    const g = T.ball.schwerkraft, v = [(x - b.x) / t, (y - b.y) / t + g * t / 2, (z - b.z) / t], n = Math.max(6, Math.round(t * 60)), h = t / n;
    for (let k = 0; k < 5; k++) { const p = { x: b.x, y: b.y, z: b.z, vx: v[0], vy: v[1], vz: v[2], dr, top, r: 1 }; for (let i = 0; i < n; i++) { const l = Math.hypot(p.vx, p.vy, p.vz), e = Math.exp(-T.ball.luft * l * h), H = Math.hypot(p.vx, p.vz) || 1, a = T.ball.magnus * p.dr * l * h, nx = -p.vz / H, nz = p.vx / H; p.vx = (p.vx + nx * a) * e; p.vz = (p.vz + nz * a) * e; p.vy = p.vy * e - (g + T.ball.magnus * p.top * l) * h; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; p.dr *= Math.exp(-T.ball.drallVerlust * h) } v[0] += (x - p.x) / t; v[1] += (y - p.y) / t; v[2] += (z - p.z) / t }
    return v;
  }
  function stoss(p, vx, vy, vz, dr = 0, top = 0) { b.vx = vx; b.vy = vy; b.vz = vz; b.dr = dr; b.top = top; b.y = Math.max(b.y, .12); p.cd = .42; merke(p); if (S.ruhe) { S.ruhe = null; S.unter++ } los() }
  /** Freie Bahn: wie viel Vorsprung hat der Ball vor dem schnellsten Gegner? Negativ heißt abgefangen */
  function luecke(x0, z0, x, z, tB, t, hoch) {
    const dx = x - x0, dz = z - z0, l = Math.hypot(dx, dz) || 1; let e = 9; for (const r of M[t]) { if (r.stun > .3) continue; const s = elfKl(((r.x + r.vx * .25 - x0) * dx + (r.z + r.vz * .25 - z0) * dz) / l, 0, l); if (s < 1.2) continue; if (hoch && s < l - 4) continue; const q = Math.hypot(x0 + dx * s / l - r.x - r.vx * .2, z0 + dz * s / l - r.z - r.vz * .2), zeit = tB * s / l; e = Math.min(e, q - .85 - Math.max(0, zeit - .18) * T.spieler.sprint * .84 * (r.i ? 1 : .8)) } return e;
  }
  /** Ist m im Moment des Abspiels im Abseits? */
  function abseitsLinie(t) { const u = M[1 - t].map(r => 105 - U(r)).sort((a, b) => b - a); return Math.max(52.5, u[1] ?? 105, t ? b.z : 105 - b.z) }
  const imAbseits = (m, li = abseitsLinie(m.t)) => U(m) > li + .12;
  /** Mitspieler zur Stickrichtung suchen: Winkel, Entfernung, freier Weg, Bewachung, Abseits */
  function partner(p, rx, rz, art, kraft = 0) {
    const G = T.pass, steil = art === 'steil', hoch = /hoch/.test(art), li = abseitsLinie(p.t), wunsch = 11 + kraft * 32; let e = null, w = 1e9;
    for (const m of M[p.t]) { if (m === p || m.stun > .6) continue; const dx = m.x + m.vx * .3 - p.x, dz = m.z + m.vz * .3 - p.z, d = Math.hypot(dx, dz); if (d < 2.2 || d > (hoch ? 62 : 48)) continue; const a = Math.acos(elfKl((dx * rx + dz * rz) / d, -1, 1)); if (a > 1.9 && !S.ruhe) continue;
      const z = rollen(d, G.ankunft)[1], f = luecke(b.x, b.z, m.x, m.z, z, 1 - p.t, hoch), vor = (U(m) - U(p)) / 30;
      const n = a * G.winkel + Math.abs(d - (kraft > .12 ? wunsch : elfKl(d, 4, 15))) * (kraft > .12 ? .034 : .04) + (f < 0 ? G.weg + Math.min(.4, -f * .2) : f < .7 ? G.weg * .4 : 0) + (nah(m, M[1 - p.t])[0] < 1.3 ? G.gedeckt : 0) + (!S.ruhe && imAbseits(m, li) ? G.abseits : 0) + (m.i ? 0 : 1.1) - (steil ? elfKl(vor, -.4, .8) * .8 : 0) - (m === S.passZiel ? .1 : 0);
      if (n < w) { w = n; e = m } }
    return e && (w < 4.2 || S.ruhe) ? e : null;
  }
  S.partner = partner;
  /** Punkt vor dem Mitspieler: drei Laufwege prüfen, den freiesten nehmen */
  function steilPunkt(p, m, kraft, hoch) {
    const v = vSprint(m), bv = Math.hypot(m.vx, m.vz), h0 = bv > 2.5 ? Math.atan2(m.vx, m.vz) : Math.atan2(0, vorn(p.t)), hv = Math.atan2(-m.x * .02, vorn(p.t)), h = hv + elfKl(elfWinkel(h0 - hv), -1, 1) * .7; let e = null, w = -99;
    for (const s of [-.42, -.2, 0, .2, .42]) for (const t0 of [1, 1.45, 1.9]) { const l = v * t0 * (.97 + .28 * kraft), X = elfKl(m.x + Math.sin(h + s) * l, -31.5, 31.5), Z = zu(p.t, elfKl(U(m) + (Math.cos(h + s) * vorn(p.t)) * l, 3, 99.5)), d = Math.hypot(X - b.x, Z - b.z), tB = hoch ? .55 + d / 24 : rollen(d, T.pass.steil)[1]; let frei = 9; for (const r of M[1 - p.t]) frei = Math.min(frei, Math.max(0, Math.hypot(r.x - X, r.z - Z) - .5) / vSprint(r) + .22 - t0 - .12); const f = Math.min(1.5, luecke(b.x, b.z, X, Z, tB, 1 - p.t, hoch)), n = Math.min(.8, frei) * 2.4 + f * .8 - Math.abs(tB - t0) * 1.1 - Math.abs(s) * .5 + (U({ t: p.t, z: Z }) - U(m)) * .03; if (n > w) { w = n; e = [X, Z, d, t0] } }
    return e;
  }
  /** Ungenauigkeit eines Passes als Winkel: Werte, Druck, Körperdrehung, Direktspiel */
  const passFehler = (p, x, z, direkt) => { const [d] = nah(p, gegner(p)), a = Math.abs(elfWinkel(Math.atan2(x - p.x, z - p.z) - p.ry)), ki = mensch(p) ? .9 : 1.25 - .5 * Q[p.t]; return T.pass.streuung * (1.25 - p.w.pass) * (1 + (d < 1.5 ? T.pass.druck : 0)) * (1 + .4 * Math.max(0, a - .9)) * (direkt ? 1.35 : 1) * (.94 + .12 * (1 - p.aus)) * ki };

  // ---------- Pässe ----------
  /** art: flach, scharf, hoch, hochscharf, doppel, steil, steilhoch. o: { kraft, rx, rz, fest: Mitspieler, punkt: [x, z] } */
  function spielPass(p, art, o = {}) {
    let rx = o.rx, rz = o.rz; if (rx == null) { rx = Math.sin(p.ry); rz = Math.cos(p.ry) } const kr = o.kraft || 0, steil = /steil/.test(art), hoch0 = /hoch/.test(art), li = abseitsLinie(p.t), fs = b.o !== p && !S.ruhe;
    let m = o.fest && M[p.t].includes(o.fest) ? o.fest : o.punkt ? null : partner(p, rx, rz, steil ? 'steil' : art, kr), X, Z, hoch = hoch0, v1 = art === 'scharf' ? T.pass.scharf : T.pass.ankunft; const typ = S.ruhe?.typ;
    if (m && T.pass.hilfe < 1) { const d = dist(p, m), w = Math.atan2(rx, rz), z = Math.atan2(m.x - p.x, m.z - p.z), n = w + elfWinkel(z - w) * T.pass.hilfe; if (T.pass.hilfe < .35) { o.punkt = [p.x + Math.sin(n) * d, p.z + Math.cos(n) * d] } }
    if (o.punkt) { [X, Z] = o.punkt; if (steil && !m) m = M[p.t].filter(q => q !== p && q.i).sort((a, c_) => Math.hypot(a.x - X, a.z - Z) - Math.hypot(c_.x - X, c_.z - Z))[0]; if (steil) v1 = T.pass.steil }
    else if (!m) { const d = 14 + kr * 26; X = p.x + rx * d; Z = p.z + rz * d }
    else if (steil && m.i && typ !== 'einwurf') { [X, Z] = steilPunkt(p, m, kr, hoch); v1 = T.pass.steil }
    else if (hoch && Math.abs(b.x) > 12 && U(p) > 74 && Math.abs(m.x) < 14 && U(m) > 80) { /* Flanke: in den Lauf vor das Tor */ X = elfKl(m.x + m.vx * .5, -11, 11) + gauss() * .6; Z = zu(p.t, elfKl(U(m) + 2.6, 90, 99.6)) }
    else { X = m.x; Z = m.z; for (let i = 0; i < 4; i++) { const d = Math.hypot(X - b.x, Z - b.z), t = hoch ? .5 + d / 25 : rollen(d, v1)[1]; X = m.x + m.vx * t * .82; Z = m.z + m.vz * t * .82 } X = elfKl(X, -33.2, 33.2); Z = elfKl(Z, 1, 104) }
    let dx = X - b.x, dz = Z - b.z, d = Math.hypot(dx, dz) || 1; const e = gauss() * passFehler(p, X, Z, fs) * (typ ? .6 : 1) * (hoch ? 1.25 : 1) * (art === 'scharf' ? 1.2 : 1), cs = Math.cos(e), sn = Math.sin(e); [dx, dz] = [dx * cs - dz * sn, dx * sn + dz * cs]; d *= 1 + gauss() * passFehler(p, X, Z, fs) * (hoch ? .9 : .5);
    X = b.x + dx / Math.hypot(dx, dz) * d; Z = b.z + dz / Math.hypot(dx, dz) * d; const l = d;
    const abs_ = typ === 'einwurf' || typ === 'ecke' || typ === 'abstoss' || !T.regeln.abseits ? [] : M[p.t].filter(q => q !== p && imAbseits(q, li));
    if (typ === 'einwurf') { const t = .35 + l / 17, v = wurf(X, 1, Z, t); stoss(p, v[0], v[1], v[2]); b.y = 1.9 }
    else if (hoch) { const t = art === 'hochscharf' ? .35 + l / 30 : .62 + l / 25.5, v = wurf(X, m && U(p) > 74 && !steil ? 1.7 : .5, Z, t, 0, l > 25 ? -.12 : 0); stoss(p, v[0], v[1], v[2], 0, l > 25 ? -.12 : 0) }
    else { const [v] = rollen(l, v1); stoss(p, dx / Math.hypot(dx, dz) * v, l > 24 ? 1 : 0, dz / Math.hypot(dx, dz) * v) }
    S.passZiel = null; b.ziel = m; b.pass = { von: p, mensch: mensch(p), zu: m, steil }; if (m && steil) m.imLauf = Math.atan2(X - m.x, Z - m.z); abs = abs_.length ? { t: p.t, L: abs_ } : null; S.stat[p.t].pass++; p.bilanz.pass++; if (!p.t && (mensch(p) || p.du)) S.du.p++;
    if (m) { m.lauf = { x: X, z: Z, bis: S.zeit + 3.2, ball: true }; if (!p.t && c.mensch) S.aktiv = m }
    if (c.mensch && !p.t && p.i && !typ && art !== 'doppel' && p.i !== 2 && p.i !== 3 && U(p) > 28 && U(p) < 90) { p.lauf = { x: elfKl(p.x + rx * 3, -31, 31), z: zu(0, Math.min(li - .5, U(p) + 10)), bis: S.zeit + 1.7, nach: true }; if (p.lauf.z > p.z) p.lauf = null }
    if (art === 'doppel') { const [sx, sz] = [elfKl(p.x + rx * 6, -31, 31), zu(p.t, elfKl(U(p) + 17, 0, li - .5))]; p.lauf = { x: sx, z: sz, bis: S.zeit + 2.6 } }
    melde('pass', { p, m, sorte: art, d: l, v: Math.hypot(b.vx, b.vy, b.vz), hoch }); return m;
  }

  // ---------- Schüsse ----------
  /** art: normal, schlenzer, heber, power, kopf. o: { kraft, zx, zy: Zielpunkt im Tor, v, effet, rx, rz } */
  function schiess(p, art, o = {}) {
    const G = T.schuss, t = p.t, z = gz(t), dz = z - b.z, k = torw(1 - t), typ = S.ruhe?.typ, elf = typ === 'elfer', kr = o.kraft ?? .5, m = mensch(p) || o.mensch, d0 = Math.hypot(b.x, dz), direkt = b.o !== p && !typ;
    let zx = o.zx, zy = o.zy;
    if (zx == null) { const r = o.rx != null && Math.hypot(o.rx, o.rz) > .2; if (r && o.rz * vorn(t) > -.35) { const gx = Math.atan2(-b.x, Math.abs(dz)), w = elfWinkel(Math.atan2(o.rx, o.rz * vorn(t)) - gx); zx = Math.abs(w) < .16 ? 0 : Math.sign(w) * elfMix(1.5, 3.05, elfKl((Math.abs(w) - .16) / .5, 0, 1)); if (!zx) zx = k.x > b.x * .1 ? -2.7 : 2.7 } else zx = k.x - b.x * .08 > 0 ? -2.75 : 2.75 }
    if (m && o.fein && Math.abs(zx) <= 1.1) zx = (k.x > zx * .5 ? -1 : 1) * 2.5; // Wisch auf die Mitte: Ecke, in der der Torwart nicht steht
    if (m && Math.abs(zx) > 1.1 && art !== 'heber') zx = Math.sign(zx) * elfMix(Math.abs(zx), 3.18, .7);
    if (zy == null) zy = art === 'heber' ? 1.5 : art === 'kopf' ? .5 + zuf() * .9 : .25 + kr * 1.75 + (kr > .82 ? (kr - .82) * 5 : 0);
    const wert = typ === 'elfer' ? p.w.elfer ?? p.w.schuss : typ === 'frei' ? p.w.frei ?? p.w.schuss : art === 'kopf' ? p.w.kopf ?? p.w.phys : d0 > 21 ? p.w.weit ?? p.w.schuss : p.w.schuss, druck = nah(p, gegner(p))[0], sp = Math.hypot(p.vx, p.vz), a = Math.abs(elfWinkel(Math.atan2(zx - b.x, dz) - (sp > 1 ? Math.atan2(p.vx, p.vz) : p.ry)));
    const seite = Math.sign((b.x - p.x) * Math.cos(p.ry) - (b.z - p.z) * Math.sin(p.ry)) || 1, schwach = !typ && art !== 'kopf' && seite === (p.w.links ? -1 : 1) && !(p.w.beid) ? 1 : 0;
    let v = o.v ?? (art === 'power' ? G.powerTempo - 3 + 4 * wert : art === 'kopf' ? 13 + 4 * wert : (G.tempo + G.tempoPlus * Math.min(1, kr + .12) * (.75 + .4 * wert)) * (art === 'schlenzer' ? G.schlenzerTempo : 1)); if (elf) v = elfKl(v, 20, 27); if (schwach) v *= .92;
    let sd = G.streuung * (1.32 - wert) * (1 + G.ueberladen * (o.fein ? .35 : 1) * Math.max(0, kr - .55)) * (druck < 1.4 && !typ ? 1 + G.druck : 1) * (schwach ? G.schwach : 1) * (1 + G.balance * elfKl((a - .7) / 1.2, 0, 1)) * (sp > 7 ? 1.18 : 1) * (direkt ? 1.3 : 1) * (art === 'schlenzer' ? .72 : art === 'power' ? .82 : art === 'kopf' ? 1.5 : 1) * (1 + .25 * (1 - p.aus)) * (m ? .74 : 1.42 - .5 * Q[t]);
    if (elf) sd *= .5; const D = Math.hypot(zx - b.x, dz); if (S.zuspiel === p) sd *= .9;
    const X = zx + gauss() * sd * D, Y = Math.max(.12, zy + Math.abs(gauss()) * 0 + gauss() * sd * D * .55);
    let dr = o.effet ?? 0; if (art === 'schlenzer' && !o.effet) dr = -Math.sign((zx - b.x * .15) || 1) * vorn(t) * G.schlenzerDrall * -1; const tt = D / (v * .9);
    if (art === 'heber') { const w = Math.max(.75, D / (G.tempo * G.heberTempo * 1.2)), q = wurf(X, Y, z, w); stoss(p, q[0], q[1], q[2], 0, -.05) } else { const top = art === 'power' ? .05 : zy > 1.6 && D > 18 ? .12 : 0, q = wurf(X, Y, z, tt, dr, top); stoss(p, q[0], q[1], q[2], dr, top) }
    if (art === 'kopf') b.y = Math.max(b.y, 1.9);
    const dann = { t, von: p, t0: S.zeit, z, X, Y, drauf: Math.abs(X) < TB && Y < TH, elf, art }; S.schuss = dann; b.pass = null; b.ziel = null; abs = null; S.stat[t].schuss++; p.bilanz.schuss++; if (dann.drauf) S.stat[t].tor++; if (!t && (mensch(p) || p.du)) { S.du.s++; if (dann.drauf) S.du.sa++ }
    k.halt_ = null; if (elf) elferTor(k, dann); melde('schuss', { p, v, wie: art, drauf: dann.drauf, d: D });
  }

  // ---------- Aktionen mit Ausholen ----------
  /** Startet sofort sichtbar; der Ball wird erst berührt, wenn der Fuß ihn wirklich erreicht */
  function hole(p, art, aus_, was) { if (p.akt && !p.akt.frei) return false; p.trick = 0; p.sohle = false; p.akt = { bef: p.befN, art, t: 0, treff: aus_, n: aus_ + (art === 'power' ? .5 : art === 'schuss' ? .34 : .24), was, frei: false }; return true }
  function befehlAus(p, f) {
    p.befN = f.art + f.sorte;
    const R = { rx: f.rx, rz: f.rz };
    if (f.art === 'pass' || f.art === 'steil') { const hoch = /hoch/.test(f.sorte); return hole(p, 'pass', hoch ? T.pass.ausholenHoch : T.pass.ausholen, () => spielPass(p, f.sorte, { ...R, kraft: f.kraft, fest: f.fest, punkt: f.punkt })) }
    if (f.art === 'schuss') { const pw = f.sorte === 'power'; return hole(p, pw ? 'power' : 'schuss', pw ? T.schuss.powerAusholen : T.schuss.ausholen, () => { const hoch = b.y > 1.35; const s = S.stick; if (s && f.zx == null) { R.rx = s.x; R.rz = s.z } if (U(p) < 48 && !S.ruhe) return spielPass(p, 'steilhoch', { ...R, kraft: f.kraft }); schiess(p, hoch ? 'kopf' : f.sorte, { ...R, kraft: f.kraft, zx: f.zx, zy: f.zy, v: f.v, effet: f.effet, fein: f.fein, mensch: !p.t && c.mensch }) }) }
    return false;
  }
  function aktion(p, dt) {
    const a = p.akt; if (!a) return; a.t += dt;
    if (a.art === 'pass' || a.art === 'schuss' || a.art === 'power') {
      if (!a.frei && a.t >= a.treff) { const d = Math.hypot(b.x - p.x, b.z - p.z), da = b.o === p || !b.o || S.ruhe; if (!da) { p.akt = null; return } if (d < (S.ruhe ? 9 : 1.25) && b.y < 2.6) { a.frei = true; a.t = a.treff; p.ry = Math.atan2(b.x - p.x + Math.sin(p.ry) * .4, b.z - p.z + Math.cos(p.ry) * .4); const war = b.vx; a.was(); if (b.o === p) b.o = null; void war } else if ((a.warte = (a.warte || 0) + dt) > .7) p.akt = null; else a.t = a.treff }
      else if (a.frei && a.t > a.n) p.akt = null; return;
    }
    if (a.art === 'steh' || a.art === 'hart' || a.art === 'graetsch') return tackle(p, a, dt);
    if (a.t > a.n) { if (a.art === 'hecht') p.stun = .35; p.akt = null }
  }

  // ---------- Zweikampf ----------
  let vorteil = null, abs = null;
  const strafraum = (t, x, z) => Math.abs(x) < 20.16 && (t ? z > 88.5 : z < 16.5); // Strafraum, den t angreift
  function starteTackle(p, art) {
    if (p.stun > 0 || p.akt || b.o === p || !p.i && art !== 'steh') return false; const Z = T.zweikampf, O = b.o, tx = b.x + (O ? O.vx : b.vx) * .16, tz = b.z + (O ? O.vz : b.vz) * .16, d = Math.hypot(tx - p.x, tz - p.z) || 1; let rx = (tx - p.x) / d, rz = (tz - p.z) / d;
    if (d > 6) { rx = Math.sin(p.ry); rz = Math.cos(p.ry) } const sp = Math.hypot(p.vx, p.vz), v = art === 'steh' ? Math.max(3.4, Math.min(sp + 1.6, d * 5)) : art === 'hart' ? Math.max(6.2, sp + 1.5) : Math.max(sp + .8, Z.graetschTempo);
    p.vx = rx * v; p.vz = rz * v; p.ry = Math.atan2(rx, rz); p.akt = { art, t: 0, n: art === 'steh' ? Z.stehDauer : art === 'hart' ? Z.hartDauer : Z.graetschDauer, wurf: 0, gut: 0 }; melde(art === 'graetsch' ? 'graetsche' : 'tackle', { p }); return true;
  }
  function tackle(p, a, dt) {
    const Z = T.zweikampf, O = b.o, reich = a.art === 'steh' ? Z.stehReich : a.art === 'hart' ? Z.hartReich : Z.graetschReich, ab = a.art === 'graetsch' ? .05 : .04; if (a.art === 'graetsch') { const n = Math.exp(-1.9 * dt); p.vx *= n; p.vz *= n }
    if (!a.gut && a.t > ab && a.t < a.n - .06) {
      const fx = p.x + Math.sin(p.ry) * (a.art === 'graetsch' ? .75 : .4), fz = p.z + Math.cos(p.ry) * (a.art === 'graetsch' ? .75 : .4), db = Math.hypot(b.x - fx, b.z - fz), r = reich - (a.art === 'graetsch' ? .35 : .4);
      if (!O) { if (db < r && b.y < .8) { a.gut = 1; const g = a.art === 'steh' && Math.hypot(b.vx, b.vz) < 14; if (g) { annahme(p, p.vx, p.vz) } else { b.vx = b.vx * .15 + Math.sin(p.ry) * 7 + gauss() * 2; b.vz = b.vz * .15 + Math.cos(p.ry) * 7 + gauss() * 2; merke(p); S.schuss = null; b.pass = null; los() } } }
      else if (O.t !== p.t) {
        const dO = dist(p, O), hinten = Math.cos(elfWinkel(p.ry - O.ry)) > .55 && (p.x - O.x) * Math.sin(O.ry) + (p.z - O.z) * Math.cos(O.ry) < -.15;
        if (db < r && b.y < .8 && !a.wurf) { a.wurf = 1; const frei = Math.hypot(b.x - O.x, b.z - O.z), W = Z.wertGewicht, g = Z.stehErfolg + (a.art === 'hart' ? .16 : a.art === 'graetsch' ? .14 : 0) + W * (p.w.def - .5 * O.w.drib - .5 * O.w.phys) + .22 * (frei - .6) - (hinten ? .3 : 0) - (O.trick > 0 ? .55 : 0) - (O.eng ? .12 : 0) - (O.sohle ? .15 : 0) + (O.akt?.art === 'power' ? .3 : 0) + (mensch(p) ? .08 : .12 * (Q[p.t] - .5));
          if (zuf() < g && O.i) { a.gut = 1; O.stun = Z.taumeln * (a.art === 'steh' ? 1.3 : 1.7); O.akt = null; S.stat[p.t].zwei++; p.bilanz.zwei++; melde('gewonnen', { p, wie: a.art }); if (a.art === 'steh' && zuf() < .72) { b.o = null; b.pass = null; besitzer(p); b.vx = p.vx * .7 + Math.sin(p.ry) * 1.6; b.vz = p.vz * .7 + Math.cos(p.ry) * 1.6; p.tb = .12; p.frisch = .75 } else { const w = p.ry + gauss() * .7; b.o = null; b.vx = Math.sin(w) * (a.art === 'steh' ? 4.5 : 7.5); b.vz = Math.cos(w) * (a.art === 'steh' ? 4.5 : 7.5); merke(p); los(); p.cd = a.art === 'graetsch' ? .5 : .1 } return } }
        if (dO < .82 && a.t > .08) { /* Kontakt mit dem Gegner, ohne den Ball zu haben */ const h = a.art === 'steh' ? .045 + (hinten ? .16 : 0) : a.art === 'hart' ? Z.hartFoul + (hinten ? .3 : 0) : Z.graetschFoul + (hinten ? .3 : 0); if (!a.foul) { a.foul = 1; if (zuf() < h * T.regeln.foul) return foul(p, O, a.art, hinten) } }
      }
    }
    if (a.t > a.n) { p.stun = a.gut ? .06 : a.art === 'steh' ? Z.stehPause : a.art === 'hart' ? Z.hartPause : Z.graetschPause; if (a.gut && a.art === 'graetsch') p.stun = .4; p.liegt = a.art === 'graetsch' ? p.stun : 0; p.akt = null }
  }
  function foul(p, O, art, hinten) {
    S.stat[p.t].foul++; const t = O.t, box = strafraum(t, O.x, O.z), frei = !gegner(O).some(r => r.i && r !== p && U(O) < 105 - U(r)) && U(O) > 72; O.stun = art === 'steh' ? .35 : .9; O.akt = null; O.faellt = art === 'steh' ? 0 : .9;
    const h = T.regeln.gelb * (art === 'steh' ? .25 : art === 'hart' ? 1 : 1.25) * (hinten ? 1.5 : 1); let karte = null; if (frei && art !== 'steh' && zuf() < .5 || art === 'graetsch' && hinten && zuf() < .035) karte = 'rot'; else if (zuf() < h) karte = ++p.gelb > 1 ? 'gelbrot' : 'gelb';
    if (O.du && art !== 'steh' && zuf() < .02) S.verletzt = { tage: 3 + Math.floor(zuf() * 9) };
    const stelle = { x: box ? 0 : elfKl(O.x, -33.5, 33.5), z: box ? zu(t, 94) : elfKl(O.z, 1, 104), typ: box ? 'elfer' : 'frei', t }; melde('foul', { p, O, box, karte: null });
    if (karte) { S.karten.push({ m: S.minute().m, name: p.name, t: p.t, art: karte }); S.stat[p.t][karte === 'gelb' ? 'gelb' : 'rot']++; }
    // Vorteil: Der Ball rollt weiter, solange die gefoulte Mannschaft gut steht
    const mit = !box && !karte && M[t].some(q => q !== O && q.stun <= 0 && Math.hypot(q.x - b.x, q.z - b.z) < 4.5 && nah(q, M[1 - t])[0] > 1.5);
    if (mit) { b.o = null; const q = M[t].filter(q => q !== O && q.i).sort((a, c_) => dist(a, b) - dist(c_, b))[0]; b.vx *= .3; b.vz *= .3; b.ziel = q; los(); vorteil = { t, stelle, bis: S.zeit + 2 }; melde('vorteil', { t }) } else { if (karte) melde('karte', { p, karte }); setz(stelle.typ, t, stelle.x, stelle.z); if (karte && karte !== 'gelb') platzverweis(p) }
  }
  function vorteilAus() { const v = vorteil; vorteil = null; if (v) setz(v.stelle.typ, v.t, v.stelle.x, v.stelle.z) }
  function platzverweis(p) { const t = p.t; if (!p.i || M[t].length <= 7) return; L.splice(L.indexOf(p), 1); p.raus = true; reihen(); if (S.aktiv === p) S.aktiv = M[0][1]; if (S.ruhe?.n === p) S.ruhe.n = M[t][1]; melde('raus', { p }) }
  /** Passiver Zweikampf: Gegner, der den freien Ball am Fuß hat, bekommt ihn. Der Körper des Ballführenden schirmt ab */
  function gedraenge(dt) {
    const O = b.o, Z = T.zweikampf; if (!O || !O.i || O.frisch > 0) return; const dO = Math.hypot(b.x - O.x, b.z - O.z);
    for (const p of M[1 - O.t]) {
      const d = Math.hypot(b.x - p.x, b.z - p.z); if (p.stun > 0 || p.cd > 0 || p.akt || b.y > 1) continue;
      if (!p.i) { if (d < 1.15 && strafraum(O.t, p.x, p.z)) { O.stun = .3; b.o = null; besitzer(p); b.y = .9; p.haelt = true; melde('gefangen', { p }); return } continue }
      if (d > Z.fuss) continue; const zwischen = (O.x - p.x) * (b.x - p.x) + (O.z - p.z) * (b.z - p.z) > 0 && dist(p, O) < d + .1; if (zwischen) continue;
      const frei = dO > .92 ? 1 : 0, k = Z.passiv * (.55 + p.w.def - .45 * O.w.drib) * (O.trick > 0 ? .1 : 1) * (O.eng || O.sohle ? .5 : 1) * (mensch(O) ? 1 : 1);
      if (frei && d < dO - .15 && O.vorlage <= 0 || O.vorlage > 0 && d < dO || zuf() < k * dt * 8) { O.stun = .55; b.o = null; S.stat[p.t].zwei++; p.bilanz.zwei++; besitzer(p); b.vx = p.vx * .8 + gauss(); b.vz = p.vz * .8 + gauss(); p.tb = .1; p.frisch = .75; melde('gewonnen', { p, wie: 'steh' }); return } p.cd = Math.max(p.cd, .1);
    }
  }
  /** Tricks: uebersteiger (antippen), lupfer (hoch), sohle (links), roulette (rechts), zurueck (runter im Stand) */
  const TRICKS = { uebersteiger: .5, lupfer: 1.05, sohle: .42, roulette: .62, zurueck: .4 };
  function trick(p, art = 'uebersteiger') {
    if (b.o !== p || p.akt || p.trick > 0 || S.zeit < (p.trickP || 0) || S.ruhe || !p.i || !TRICKS[art]) return false; const d0 = Math.hypot(b.x - p.x, b.z - p.z); if (d0 > 1.7 || b.y > .7) return false;
    const st = S.stick && mensch(p) ? S.stick : null, sp = Math.hypot(p.vx, p.vz), h = sp > 1 ? Math.atan2(p.vx, p.vz) : p.ry; let s = st ? Math.atan2(st.x, st.z) : p.plan && !mensch(p) ? Math.atan2(...p.plan.r) : h; const [, r] = nah(p, gegner(p).filter(q => q.i)), seite = r && (r.x - p.x) * Math.cos(s) - (r.z - p.z) * Math.sin(s) > 0 ? -1 : 1;
    if (art === 'lupfer' && r && dist(p, r) < 4 && Math.abs(elfWinkel(Math.atan2(r.x - p.x, r.z - p.z) - s)) < .9) s = Math.atan2(r.x + r.vx * .3 - p.x, r.z + r.vz * .3 - p.z); // genau über den Gegner
    p.trick = p.trickN = TRICKS[art]; p.trickArt = art; p.trickS = seite; p.trickP = S.zeit + p.trick + .45; p.trickW = art === 'uebersteiger' ? s + seite * .85 : art === 'roulette' ? s + seite * .6 : art === 'zurueck' ? h + PI : s; p.trickH = h; p.trickV = sp; p.sohle = false; p.vorlage = 0; p.frisch = .2; merke(p); let gut = false;
    if (art === 'lupfer') { const v = Math.max(4.6, Math.min(6.4, sp + 1.3)); b.x = p.x + Math.sin(s) * .45; b.z = p.z + Math.cos(s) * .45; b.y = .2; b.vx = Math.sin(s) * v; b.vz = Math.cos(s) * v; b.vy = 6.5; b.dr = b.top = 0; melde('tritt', { p, v: 9 }) }
    for (const q of gegner(p)) { if (!q.i || dist(p, q) > (art === 'sohle' ? 3.2 : 2.9)) continue; const lauft = Math.hypot(q.vx, q.vz) > 3.5; if (zuf() < T.zweikampf.trickErfolg + .5 * (p.w.drib - q.w.def) - (mensch(p) ? .22 * (Q[1] - .5) : 0) + (q.akt ? .25 : 0) - (art === 'sohle' && !lauft ? .5 : 0)) { q.stun = Math.max(q.stun, (art === 'lupfer' ? .62 : .48) + .2 * zuf()); q.akt = null; q.taumelt = 1; gut = true } }
    if (!p.t && (mensch(p) || p.du)) { S.du.l++; if (gut) S.du.lg++ } melde('trick', { p, gut, wie: art }); return true;
  }
  /** Ball während eines Tricks am Fuß führen: Er läuft auf einen Punkt neben dem Spieler zu */
  const amFuss = (p, w, l) => { const X = p.x + p.vx * .05 + Math.sin(w) * l - b.x, Z = p.z + p.vz * .05 + Math.cos(w) * l - b.z, d = Math.hypot(X, Z) || 1, v = Math.min(11, d / .055); b.vx = X / d * v; b.vz = Z / d * v; b.y = TB_; b.vy = 0; p.seitK = .3; p.tb = 0; p.am = true; p.dw = w }, TB_ = T.ball.radius;
  function trickLauf(p, dt) {
    const t = p.trickN - p.trick, a = p.trickArt, w = p.trickW, ende = p.trick <= dt * 1.5;
    if (a === 'lupfer') { /* Ball fliegt, der Spieler läuft am Gegner vorbei zum Landepunkt */ const dx = b.x + b.vx * .12 - p.x, dz = b.z + b.vz * .12 - p.z, hv = Math.hypot(b.vx, b.vz), vor = (b.x - p.x) * Math.sin(w) + (b.z - p.z) * Math.cos(w); lenke(p, dx, dz, Math.min(vSprint(p), Math.max(1.5, hv + (vor - .75) * 3.2)), dt, 1.3); if (b.y < .7 && t > .35 && Math.hypot(b.x - p.x, b.z - p.z) < 1.15) { p.trick = 0; p.seitK = 9; p.tb = 0 } else if (ende) { p.trick = 0; p.vorlage = 1 } return }
    if (a === 'sohle') { const n = Math.exp(-13 * dt); p.vx *= n; p.vz *= n; amFuss(p, p.trickH, .34); if (ende) p.sohle = true; return }
    if (a === 'roulette') { lenke(p, Math.sin(w), Math.cos(w), Math.max(3.6, Math.min(4.6, p.trickV)), dt, 2); amFuss(p, w + Math.sin(t / p.trickN * PI) * .9 * p.trickS, .42) }
    else if (a === 'zurueck') { lenke(p, Math.sin(w), Math.cos(w), 3.6, dt, 2); amFuss(p, p.trickH + (p.trickW - p.trickH) * elfKl(t / p.trickN * 1.3, 0, 1), .42) }
    else { const vor = t < .27; lenke(p, Math.sin(vor ? p.trickH : w), Math.cos(vor ? p.trickH : w), vor ? Math.max(1.6, p.trickV * .62) : vSprint(p) * .95, dt, 2.4); amFuss(p, vor ? p.trickH : w, vor ? .5 : .62) }
    if (ende) { p.trick = 0; p.tb = 0; p.seitK = 9; const v = Math.max(4.2, Math.hypot(p.vx, p.vz)); p.vx = Math.sin(w) * v; p.vz = Math.cos(w) * v; kontakt(p, Math.sin(w), Math.cos(w)) }
  }

  // ---------- Torwart ----------
  function elferTor(k, s) { const m = c.mensch && !k.t && S.stick, w = m ? Math.sign(S.stick.x) : zuf() < .1 ? 0 : zuf() < .5 ? -1 : 1; k.elf = { w, t: S.zeit + (m ? 0 : .06), richtig: s.X * w > 0 } }
  function hecht(k, dx, y, t) { const s = Math.sign(dx) || 1; k.akt = { art: 'hecht', t: 0, n: Math.max(.55, t + .3), seite: s, dx, y, weit: elfKl(Math.abs(dx), 0, 3.6), dauer: Math.max(.2, t), v: 0 }; melde('hecht', { p: k }) }
  function torwart(p, dt) {
    const t = p.t, g = gz(1 - t), s = S.schuss, W = T.torwart, wert = p.w.tor ?? p.w.def; if (p.akt?.art === 'hecht') { const a = p.akt, vm = W.sprungTempo + W.sprungPlus * wert, rest = Math.max(0, a.weit - W.arm * .82 - a.ge); if (a.ge == null) a.ge = 0; if (rest > 0 || a.ge === 0) { a.v = Math.min(vm, a.v + W.sprungBeschl * dt); const w = Math.min(a.v * dt, Math.max(0, a.weit - W.arm * .82 - a.ge)); a.ge += w; p.vx = a.seite * w / dt; p.vz = 0 } else { p.vx *= .9; p.vz = 0 } return }
    if (b.o === p) { p.haelt = strafraum(1 - t, p.x, p.z); lenke(p, 0, 0, 0, dt); b.x = p.x + Math.sin(p.ry) * .32; b.z = p.z + Math.cos(p.ry) * .32; b.y = p.haelt ? 1.05 : .11; b.vx = b.vy = b.vz = 0; p.halt = (p.halt || 0) + dt; p.ry += elfWinkel(Math.atan2(0, vorn(t)) - p.ry) * Math.min(1, dt * 6); if (!mensch(p) && p.halt > 1.1 || p.halt > 2.2 && !S.stick || p.halt > 6) return abwurf(p); if (mensch(p) && S.stick && p.haelt && p.halt > .4) { const u = U({ t, z: p.z + S.stick.z * .3 }); if (Math.abs(p.x + S.stick.x * .3) < 19 && u > .6 && u < 15.5) lenke(p, S.stick.x, S.stick.z, 3.2, dt) } return } p.haelt = false;
    if (s && s.t !== t && !b.o) {
      const vz = b.vz * -vorn(t); // Tempo zum Tor
      if (vz > 2) { const alter = S.zeit - s.t0, reakt = s.elf ? (p.elf ? p.elf.t - s.t0 : .2) : W.reaktion - W.reaktionPlus * (.55 * wert + .45 * Q[t]);
        if (alter < reakt) { lenke(p, 0, 0, 0, dt); return }
        // Schnittpunkt mit der Torwartebene aus der echten Flugbahn, mit einem Lesefehler je nach Können
        const q = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, dr: b.dr, top: b.top }, zk = p.z; let n = 0; while (n < 120 && (q.z - zk) * vorn(t) > .05) { elfFlug(q, .0167, T); n++ } const tt = n * .0167;
        if (n < 120) { p.les ??= gauss() * W.lesen * (1.15 - .6 * wert - .3 * Q[t]) * elfKl(tt * 1.4, .35, 1); const kurve = b.dr ? elfKl(-b.dr * Math.sign(b.vz) * W.kurve * tt * tt * 9, -.95, .95) * (1.2 - .5 * wert) : 0; let dx = q.x + p.les + kurve - p.x, y = q.y; if (Math.abs(q.x) > TB + 1.4 || y > TH + .9) { geh(p, elfKl(q.x, -3, 3), p.z, vTrab(p), dt); return }
          if (s.elf && p.elf) { dx = p.elf.richtig ? dx + gauss() * .3 : p.elf.w * 2.2; if (!p.elf.w) dx = 0; p.elf = null; if (!dx) return hecht(p, .01, 1, tt); return hecht(p, dx, p.elf?.richtig ? y : .8, tt) }
          if (Math.abs(dx) < .42) { lenke(p, dx, 0, Math.min(5, Math.abs(dx) * 6), dt); return } const zeit = Math.abs(dx) - W.arm * .8 < 0 ? .18 : .2 + Math.abs(dx) / (W.sprungTempo + W.sprungPlus * wert); if (tt > zeit + .14) { lenke(p, dx, 0, W.schritt, dt); return } return hecht(p, dx, y, tt) } }
    } else p.les = null;
    // Stellungsspiel: auf der Winkelhalbierenden, weiter draußen, wenn der Ball näher kommt
    const O = b.o, dx = b.x, dz = b.z - g, d = Math.hypot(dx, dz) || 1; let r = d < 40 ? elfKl(1.2 + (d - 8) * .13, .9, 4.6) : elfKl(4 + (d - 40) * .16, 4, 13);
    if (O && O.t !== t && d < W.raus + 6 * wert && Math.abs(O.x) < 17) { const hin = M[t].some(q => q.i && dist(q, O) < 3 && Math.abs(q.z - g) < Math.abs(O.z - g) + .3); if (!hin) { p.raus_ = 1; const f = d < 7.5 ? .2 : .3; return geh(p, b.x + O.vx * f + (0 - b.x) * .16, b.z + O.vz * f + (g - b.z) * .16, vSprint(p) * .82, dt) } }
    if (!O && !(s && s.t !== t)) { const T_ = treff(p); if (Math.abs(T_[1]) < 18 && Math.abs(T_[2] - g) < 16 && T_[0] < 3) { let e = 9; for (const q of M[1 - t]) e = Math.min(e, treff(q)[0]); if (T_[0] < e - .12 + .1 * wert || Math.hypot(b.vx, b.vz) < 2 && T_[0] < e + .1) return geh(p, T_[1], T_[2], vSprint(p) * .95, dt) } }
    geh(p, elfKl(dx / d * r, -5, 5), g + dz / d * r, Math.max(3.2, vTrab(p) * .85), dt);
  }
  const abwurf = p => { const o = M[p.t].filter(m => m.i && m.g < 3 && dist(p, m) < 45).map(m => [Math.min(9, nah(m, gegner(m))[0]) + Math.min(2.5, luecke(p.x, p.z, m.x, m.z, dist(p, m) / 15, 1 - p.t)) * 1.4 - dist(p, m) * .06 + zuf() * 1.5, m]).sort((a, c_) => c_[0] - a[0])[0]; const m = o[1], weit = dist(p, m) > 27 || o[0] < 3; p.haelt = false; b.y = .3; spielPass(p, weit ? 'hoch' : 'flach', { fest: m, rx: 0, rz: vorn(p.t) }); p.akt = { art: 'pass', t: .07, treff: .07, n: .3, frei: true } };
  /** Trifft der Ball Hände oder Körper des Torwarts? */
  function parade(k, x0, y0, z0) {
    const s = S.schuss, W = T.torwart, wert = k.w.tor ?? k.w.def, a = k.akt?.art === 'hecht' ? k.akt : null, f = a ? elfKl(a.t / Math.min(.3, a.dauer), 0, 1) : 0, hx = k.x + (a ? a.seite * W.arm * f : 0), hy = a ? elfMix(1, elfKl(a.y, .2, 2.5), f) : elfKl(b.y, .3, 2.25), r = a ? .34 : .5;
    const n = 4; for (let i = 1; i <= n; i++) { const u = i / n, X = elfMix(x0, b.x, u), Y = elfMix(y0, b.y, u), Z = elfMix(z0, b.z, u); if (Math.abs(Z - k.z) > .5) continue; const l = hx - k.x, uu = l ? elfKl((X - k.x) / l, 0, 1) : 0, cy = a ? elfMix(.75 + (a.y > 1.2 ? .35 : 0), hy, uu) : 0, d = a ? Math.hypot(X - (k.x + l * uu), Y - cy) : Math.abs(Y - 1) < 1.35 ? Math.abs(X - k.x) - .12 : 9;
      if (d < r + .11) { const v = Math.hypot(b.vx, b.vy, b.vz), mitte = d < r * .55; b.x = X; b.y = Math.max(.12, Y); b.z = Z;
        if (zuf() < W.patzer * (1.6 - 1.4 * wert) * (v > 20 ? 1.5 : 1)) { b.vx *= .55; b.vy *= .3; b.vz *= .5; k.cd = .5; melde('patzer', { p: k }); los(); return true }
        S.stat[k.t].parade++; if (v < W.fangen * (.72 + .5 * wert) && (mitte || !a) || v < 11) { S.schuss = null; b.o = null; b.pass = null; besitzer(k); k.haelt = true; k.akt = a ? { ...a, n: a.t + .45 } : null; k.halt = -.3; melde('gehalten', { p: k, fest: true }); return true }
        const aus_ = a ? a.seite : Math.sign(X - k.x) || 1; b.vx = aus_ * (4 + zuf() * 6) * (a ? 1 : .7); b.vz = b.vz * -(.06 + .2 * zuf()) ; b.vy = 1.5 + zuf() * 3; if ((Math.abs(X) > 1.7 || Y > 1.8) && zuf() < .62) { b.vz = -vorn(k.t) * (5 + zuf() * 3); if (Y > 1.8) b.vy = 4.5 } b.dr = b.top = 0; k.cd = .35; merke(k); S.schuss = null; los(); melde('gehalten', { p: k, fest: false, s }); return true } }
    return false;
  }

  // ---------- Freier Ball: Pfosten, Körper, Annahme, Aus ----------
  function freierBall(dt) {
    const x0 = b.x, y0 = b.y, z0 = b.z; elfFlug(b, dt, T); b.seit += dt;
    for (const g of [0, 1]) if (pfosten(gz(g), x0, y0, z0)) planen();
    if (S.schuss) { const k = torw(1 - S.schuss.t); if (k.stun <= 0 && k.cd <= 0 && parade(k, x0, y0, z0)) return true }
    const v = Math.hypot(b.vx, b.vz), sx = b.x - x0, sz = b.z - z0, sl = sx * sx + sz * sz || 1e-9; let best = null, w = 9;
    for (const p of L) { if (p.cd > 0 || p.stun > .12 || p.akt?.art === 'hecht') continue; const kick = p.akt && !p.akt.frei && p.akt.was; if (p.akt && !kick && p.akt.art !== 'pass' && p.akt.art !== 'schuss') continue; if (kick) continue;
      const eigen = b.l1 && b.l1.t === p.t, hoehe = p.i ? T.annahme.kopf : strafraum(1 - p.t, p.x, p.z) ? 2.7 : T.annahme.kopf; if (b.y > hoehe) continue; if (S.schuss && eigen && v > 13 && p.i) { if (Math.hypot(b.x - p.x, b.z - p.z) > .34) continue }
      const u = elfKl(((p.x - x0) * sx + (p.z - z0) * sz) / sl, 0, 1), d = Math.hypot(x0 + sx * u - p.x, z0 + sz * u - p.z), r = T.annahme.reichweite + (b.ziel === p ? T.annahme.hilfe : 0) + (p.i ? 0 : .35) - (!eigen ? v > 11 ? .32 : .2 : 0) - (S.schuss ? .3 : 0) - (b.y > 1 ? .15 : 0); if (d < r && d - (b.ziel === p ? .2 : 0) < w) { w = d; best = p } }
    if (best) { const r = beruehrt(best, v); if (r) return true }
    return raus(x0, y0, z0);
  }
  function beruehrt(p, v) {
    const fremd = b.l1 && b.l1.t !== p.t, w = p.w; if (abs && abs.t === p.t && abs.L.includes(p)) { const u = U(p), z = p.z, x = p.x; S.stat[p.t].abseits++; melde('abseits', { p }); setz('frei', 1 - p.t, x, zu(1 - p.t, elfKl(105 - u, 1, 104)), 'abseits'); void z; return true } if (fremd) abs = null;
    if (!p.i && strafraum(1 - p.t, p.x, p.z) && (fremd || b.y > .5)) { besitzer(p); p.haelt = true; p.halt = 0; b.y = 1; b.vx = b.vy = b.vz = 0; melde('gefangen', { p }); return true }
    if (S.schuss && p.t !== S.schuss.t || fremd && v > 13) { /* scharfer Ball: abfangen, abfälschen oder durchlassen */ const g = elfKl(1.12 - v / 34 + .45 * (w.def - .5) + (b.ziel === p ? .3 : 0) + (b.y > .9 ? -.25 : 0) + .12 * (Q[p.t] - .5), .08, .97); if (zuf() > g || S.schuss) { const n = Math.atan2(b.x - p.x, b.z - p.z) + gauss() * .6, r = v * (.18 + .3 * zuf()); if (S.schuss && zuf() < .25) { const e = gauss() * .35, cs = Math.cos(e), sn = Math.sin(e);[b.vx, b.vz] = [(b.vx * cs - b.vz * sn) * .72, (b.vx * sn + b.vz * cs) * .72]; b.vy += zuf() * 2.5 } else { b.vx = Math.sin(n) * r; b.vz = Math.cos(n) * r; b.vy = 1 + zuf() * 3; S.schuss = null } merke(p); p.cd = .3; b.pass = null; b.ziel = null; b.dr = b.top = 0; los(); melde('block', { p, v }); return true } }
    if (b.y > T.annahme.brust) return kopfball(p, v);
    const st = mensch(p) ? S.stick : null; if (st) annahme(p, st.x, st.z, st.l); else { const z = p.plan?.r || (p.t || !c.mensch ? [0, 0] : [0, 0]); annahme(p, z[0], z[1]) } return true;
  }
  function kopfball(p) {
    const u = U(p), fremd = b.l1 && b.l1.t !== p.t, gegnerN = nah(p, gegner(p)); if (gegnerN[0] < .9 && zuf() < .35 + .3 * (gegnerN[1].w.phys - p.w.phys)) { p.cd = .25; return false }
    p.cd = .4; p.kopf = .42; melde('kopf', { p }); if (u > 88 && Math.abs(p.x) < 13 && !(mensch(p) && S.puffer?.art === 'pass')) { schiess(p, 'kopf', { kraft: .5, rx: mensch(p) ? S.stick?.x : undefined, rz: S.stick?.z ?? 0 }); return true }
    if (u < 24 || fremd && zuf() < .5) { merke(p); b.pass = null; b.ziel = null; b.vx = b.vx * .15 + gauss() * 4; b.vz = vorn(p.t) * (8 + zuf() * 5); b.vy = 3 + zuf() * 3; b.dr = b.top = 0; los(); return true }
    const m = partner(p, 0, vorn(p.t), 'flach'); if (m && dist(p, m) < 16) { const t = .35 + dist(p, m) / 14, v = wurf(m.x + m.vx * t, .3, m.z + m.vz * t, t); stoss(p, v[0] + gauss(), v[1], v[2] + gauss()); b.ziel = m; b.pass = { von: p, mensch: mensch(p), zu: m }; S.stat[p.t].pass++; p.bilanz.pass++; return true }
    besitzer(p); b.vx = p.vx + gauss(); b.vz = p.vz + vorn(p.t); b.vy = -1; return true;
  }
  /** Pfosten und Latte als Rohre, der Ball prallt physisch ab */
  function pfosten(g, x0, y0, z0) {
    if (Math.abs(b.z - g) > 1.2 && Math.abs(z0 - g) > 1.2) return false; const R = .06 + T.ball.radius, n = Math.max(2, Math.ceil(Math.hypot(b.x - x0, b.y - y0, b.z - z0) / .07));
    for (let i = 1; i <= n; i++) { const u = i / n, X = elfMix(x0, b.x, u), Y = elfMix(y0, b.y, u), Z = elfMix(z0, b.z, u); let nx, ny, nz, d; const s = Math.sign(X) || 1, px = s * (TB + .06);
      if (Y < TH + .1 && (d = Math.hypot(X - px, Z - g)) < R) { nx = (X - px) / (d || 1); nz = (Z - g) / (d || 1); ny = 0 } else if (Math.abs(X) < TB + .1 && (d = Math.hypot(Y - TH - .06, Z - g)) < R) { ny = (Y - TH - .06) / (d || 1); nz = (Z - g) / (d || 1); nx = 0 } else continue;
      const v = b.vx * nx + b.vy * ny + b.vz * nz; if (v >= 0) continue; const e = 1 + T.ball.pfosten; b.vx -= e * v * nx; b.vy -= e * v * ny; b.vz -= e * v * nz; b.x = X + nx * .02; b.y = Math.max(.11, Y + ny * .02); b.z = Z + nz * .02; b.dr = b.top = 0; if (S.schuss && !S.schuss.alu) { S.schuss.alu = true; if (S.schuss.drauf) { S.stat[S.schuss.t].tor-- ; S.schuss.drauf = false } } melde('alu', { latte: !!ny, v: Math.abs(v) }); return true } return false;
  }
  function raus(x0, y0, z0) {
    if (Math.abs(b.x) <= 34 + .11 && b.z >= -.11 && b.z <= 105.11) return false; const t = b.z < 0 ? 0 : 1, g = gz(t);
    if (b.z < -.11 || b.z > 105.11) { const u = (g - z0) / ((b.z - z0) || 1), X = elfMix(x0, b.x, elfKl(u, 0, 1)), Y = elfMix(y0, b.y, elfKl(u, 0, 1)); if (Math.abs(X) < TB && Y < TH) { tor(t); return true }
      const l = b.l1?.t ?? t, war = S.schuss; if (war && war.drauf) { S.stat[war.t].tor--; if (!war.t && war.von && (war.von.du || c.mensch)) S.du.sa = Math.max(0, S.du.sa - 1) } S.schuss = null; b.pass = null; if (vorteil) return vorteilAus(), true;
      if (l === t) { melde('daneben', { schuss: !!war, hoch: b.y > TH, knapp: Math.abs(X) < TB + 1.6 && Y < TH + 1.3 }); setz('abstoss', 1 - t, b.x > 0 ? 6 : -6, zu(1 - t, 5.5)) } else { S.stat[t].ecke++; melde('ecke', { t }); setz('ecke', t, (Math.sign(b.x) || 1) * 33.7, zu(t, 104.7)) } return true }
    if (vorteil) return vorteilAus(), true; b.pass = null; S.schuss = null; setz('einwurf', 1 - (b.l1?.t ?? 1), Math.sign(b.x) * 34, elfKl(b.z, 1, 104)); melde('einwurf', { t: S.ruhe.t }); return true;
  }
  function tor(t) {
    const l = b.l1, eigen = l && l.t !== t && !(b.l2 && b.l2.t === t && S.schuss), p = l && l.t === t ? l : !eigen && b.l2?.t === t ? b.l2 : null, v = p && b.passT?.zu === p && b.passT.von !== p && b.passT.von.t === t && S.zeit - b.passT.z < 12 ? b.passT.von : null;
    if (S.elf) { S.elf.drin = true; S.schuss = null; b.o = null; abs = null; melde('elftor', { t }); return } vorteil = null;
    S.tore[t]++; if (p) p.bilanz.tore++; if (v) v.bilanz.vor++; if (S.schuss && !S.schuss.drauf && S.schuss.t === t) { S.stat[t].tor++; if (!t && S.schuss.von.du) S.du.sa++ } const e = { m: Math.max(1, S.minute().m), plus: S.minute().plus, t, p, v, eigen: !p }; S.liste.push(e); S.jubel = 3.4; S.jubelT = t; S.schuss = null; b.o = null; b.pass = null; abs = null; S.puffer = null; for (const q of L) { q.akt = null; q.stun = 0; q.jubelt = q.t === t && q.i ? 1 + (q === p ? 1 : 0) : 0 } melde('tor', { ...e });
  }
  /** Netz als gedämpfte Feder hinter der Linie */
  function netz(dt) {
    const g = b.z < 50 ? 0 : 105, s = g ? 1 : -1, tief = (b.z - g) * s, N = S.netz; if (tief > 0 && tief < 3 && Math.abs(b.x) < TB + .7 && b.y < TH + .5) { const wand = 2 - 1.1 * elfKl(b.y / TH, 0, 1), e = tief - wand + .11; if (e > 0) { b.vz -= s * e * 240 * dt; b.vz *= Math.exp(-9 * dt); b.vx *= Math.exp(-5 * dt); if (b.vz * s < -1.6) b.vz = -s * 1.6; if (e > .55) { b.z = g + s * (wand + .44); b.vz *= .2 } if (!N.t) melde('netz', { v: Math.hypot(b.vx, b.vy, b.vz) }); N.x = b.x; N.y = b.y; N.g = g; N.v = Math.max(N.v, e); N.t = .6 } const sx = Math.abs(b.x) - TB + .11; if (sx > 0 && tief > .1) { b.vx = -Math.sign(b.x) * Math.abs(b.vx) * .25; b.x = Math.sign(b.x) * (TB - .12) } if (b.y > TH - .1 && tief > .1) { b.vy = Math.min(0, b.vy) * .3; b.y = TH - .1 } }
    N.t = Math.max(0, N.t - dt); N.tief = N.v * Math.sin(Math.min(1, N.t / .6) * PI) ; if (!N.t) N.v = 0;
  }

  // ---------- Standards ----------
  function setz(typ, t, x, z, grund) {
    b.o = null; b.ziel = null; b.pass = null; S.schuss = null; abs = null; vorteil = null; S.puffer = null; S.passZiel = null; let n; const A = M[t].filter(p => p.i), duP = M[0].find(p => p.du), re = { ecke: 'ecke', frei: 'frei', elfer: 'elfer' }[typ], nahTor = Math.hypot(x, z - gz(t)) < 34; const gut = (k, L_ = A) => L_.slice().sort((p, q) => (q.w[k] ?? q.w.schuss) - (p.w[k] ?? p.w.schuss))[0];
    if (typ === 'abstoss') n = torw(t); else if (typ === 'anstoss') n = A.find(p => p.i === 9) || A[A.length - 1]; else if (!t && duP && re && c.darf?.[re] && (typ !== 'frei' || nahTor)) n = duP; else if (typ === 'elfer') n = gut('elfer', A.filter(p => !(p.du && c.darf && !c.darf.elfer))); else if (typ === 'frei' && nahTor) n = gut('frei', A.filter(p => !(p.du && c.darf && !c.darf.frei))); else if (typ === 'ecke') n = A.filter(p => p.g >= 2 && p.i !== 9 && !p.du).sort((p, q) => q.w.pass - p.w.pass)[0] || A[0]; else n = A.slice().sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0];
    S.ruhe = { typ, t, n, x, z, zt: 0, da: false, ok: false, grund, vor: typ === 'anstoss' ? 0 : typ === 'einwurf' ? .55 : .95 }; S.besitz = t; if (!t && c.mensch) S.aktiv = n; else if (c.mensch) autoWechsel(true);
  }
  S.setz = setz;
  /** Plätze bei ruhendem Ball. Wird nach einer kurzen Blende auf einen Schlag eingenommen */
  function aufstellen() {
    const r = S.ruhe, { typ, t, n, x, z } = r, v = vorn(t), g = Math.hypot(x, z - gz(t)); b.x = x; b.z = z; b.y = .11; b.vx = b.vy = b.vz = b.dr = b.top = 0; r.da = true; r.zt = 0; const ecke = Math.sign(x) || 1;
    for (const p of L) { p.vx = p.vz = 0; p.akt = null; p.stun = 0; p.lauf = null; p.trick = 0; p.mauer = 0; p.haelt = false; p.faellt = 0; p.liegt = 0; const an = p.t === t; let X, Z;
      if (p === n) { const h = typ === 'einwurf' ? [ecke * .35, 0] : typ === 'ecke' ? [ecke * .7, v * .7] : typ === 'elfer' ? [.5, -v * 2.6] : typ === 'frei' && g < 34 ? [.9, -v * 2] : typ === 'anstoss' ? [0, v * -.6] : [.2, -v * 1.6]; X = x + h[0]; Z = z + h[1] }
      else if (typ === 'anstoss') { const [u, q] = ELF_AUFSTELLUNG[p.i]; X = (p.t ? -1 : 1) * q; Z = zu(p.t, p.i ? Math.min(u * .7, an ? 51 : 42) : 4); if (an && p.i === 7) { X = 7; Z = 52.5 - v * 5 } }
      else if (typ === 'elfer') { if (!p.i && !an) { X = 0; Z = zu(p.t, .35) } else if (!p.i) { X = 0; Z = zu(p.t, 8) } else { X = S.elf ? (p.i - 5.5) * 1.6 : (p.i - 5.5) * 3.2; Z = S.elf ? zu(t, 54 + (an ? 0 : 4)) : zu(t, 86.5 - (an ? 0 : 1.6) - p.i % 3) } }
      else if (typ === 'ecke' && p.i && (an ? p.g > 1 || p.i === 2 || p.i === 3 : p.i !== 9)) { const k = p.i, P = an ? { 2: [-1, 93], 3: [3, 92], 5: [-4, 83], 6: [6, 86], 7: [ecke * 13, 96], 8: [-ecke * 6, 97], 9: [ecke * -1, 98], 10: [ecke * 3.5, 97.5] } : { 1: [ecke * 3.4, 101], 2: [ecke * 1, 99.6], 3: [-ecke * 1.6, 99], 4: [-ecke * 3.6, 101], 5: [ecke * 4.2, 98.2], 6: [-ecke * 4.8, 96], 7: [1, 94.5], 8: [ecke * 11, 95], 10: [-3, 86] }; const q = P[k] || [k * 2 - 10, 82]; X = q[0]; Z = zu(t, q[1]) }
      else if (typ === 'frei' && g < 34 && !an && p.i >= 5 && p.i <= 8) { /* Mauer */ const ex = -x / g, ez = (gz(t) - z) / g, k = p.i - 6.5 + Math.sign(x || 1) * .4; X = x + ex * 9.2 - ez * k * .62; Z = z + ez * 9.2 + ex * k * .62; p.mauer = 1 }
      else if (typ === 'frei' && g < 36 && p.i && (an ? p.g > 1 : p.g === 1)) { const k = p.i, q = an ? { 5: [0, 72], 6: [-8, 84], 7: [9, 84], 8: [-6, 91], 9: [1.5, 91.5], 10: [6, 91] }[k] : { 1: [-7, 92], 2: [-2.6, 92.5], 3: [3, 92.5], 4: [7.4, 92] }[k]; X = q[0]; Z = zu(t, Math.min(q[1], abseitsLinie(t) - (an ? .6 : 0) || q[1])) }
      else if (!p.i) { const d = Math.abs(gz(1 - p.t) - z); X = elfKl(x * .08, -2, 2); Z = zu(p.t, typ === 'frei' && !an && g < 34 ? .8 : elfKl(d * .12, 1.2, 12)); if (typ === 'frei' && !an && g < 34) X = Math.sign(x || 1) * -1 }
      else[X, Z] = platz(p);
      if (typ === 'einwurf' && p !== n && an && Math.hypot(X - x, Z - z) < 16) { const h = Math.atan2(X - x, Z - z), d = elfKl(Math.hypot(X - x, Z - z), 6, 16); X = x + Math.sin(h) * d; Z = z + Math.cos(h) * d } if (!an && p.i && typ !== 'elfer' && typ !== 'ecke' && !p.mauer) { const d = Math.hypot(X - x, Z - z), mi = typ === 'einwurf' ? 4 : typ === 'abstoss' ? 18 : 9.3; if (d < mi) { X = x + (X - x) / (d || 1) * mi; Z = z + (Z - z) / (d || 1) * mi } }
      p.x = elfKl(X, -34.4, 34.4); p.z = elfKl(Z, -.7, 105.7); p.ox = p.x; p.oz = p.z; p.ry = Math.atan2(x - p.x, z - p.z); if (p === n && typ !== 'einwurf') p.ry = Math.atan2(typ === 'ecke' ? -p.x : x - p.x, (typ === 'ecke' ? zu(t, 95) : z) - p.z) }
    b.ox = b.x; b.oy = b.y; b.oz = b.z; if (typ === 'einwurf') { b.y = 1.9; b.x = ecke * 33.95; b.z = n.z } melde('schnitt', { typ, t }); if (c.mensch && t) autoWechsel(true);
  }
  function ruht(dt) {
    const r = S.ruhe, { typ, t } = r; r.zt += dt; S.puffer = null;
    if (!r.da) { for (const p of L) { if (p.stun > 0) p.stun -= dt; aktion(p, dt); lenke(p, 0, 0, 0, dt); p.x += p.vx * dt; p.z += p.vz * dt } if (b.z > -8 && b.z < 113 && Math.abs(b.x) < 44) { elfFlug(b, dt, T); netz(dt) } if (r.zt > r.vor) aufstellen(); return }
    r.ok = r.zt > (typ === 'einwurf' ? .3 : .5); const n = r.n;
    for (const p of L) { aktion(p, dt); if (!S.ruhe) return; if (p === n) { if (p.akt) { const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz); if (d > .55 && !p.akt.frei) { p.vx = dx / d * 5.2; p.vz = dz / d * 5.2; p.x += p.vx * dt; p.z += p.vz * dt } } else p.vx = p.vz = 0; continue } if (typ === 'elfer' && !p.i && p.t !== t) { p.x = Math.sin(S.zeit * 3) * .35; p.vx = Math.cos(S.zeit * 3) * 1; continue } p.vx = p.vz = 0; if (!p.i || p.mauer || typ === 'elfer' || typ === 'anstoss') continue; if (typ === 'ecke' || typ === 'frei' && Math.hypot(r.x, r.z - gz(t)) < 34) { p.x += Math.sin(S.zeit * 1.7 + p.wa) * .3 * dt; p.vx = Math.sin(S.zeit * 1.7 + p.wa) * .3 } else { const [x, z] = platz(p), e = Math.hypot(x - r.x, z - r.z); if (p.t === t || e > 10) { geh(p, x, z, vTrab(p) * .55, dt); p.x += p.vx * dt; p.z += p.vz * dt } } }
    if (!r.ok || n.akt) return; const ki = t || !c.mensch, warte = ki ? (typ === 'elfer' ? 1.1 : typ === 'einwurf' ? .5 : .75) : T.regeln.warten; if (r.zt > warte) standardKI(r);
    else if (typ === 'elfer' && S.elf && !ki && r.zt > T.regeln.warten) standardKI(r);
  }
  const anlauf = (r, art, was) => { const d = Math.hypot(r.n.x - b.x, r.n.z - b.z), t = r.typ === 'einwurf' ? .22 : Math.max(.08, (d - .6) / 5.2); r.n.akt = { art, t: 0, treff: t, n: t + .35, was, frei: false } };
  function standardKI(r) {
    const { typ, t, n, x, z } = r, g = Math.hypot(x, z - gz(t)); if (typ === 'elfer') return anlauf(r, 'schuss', () => schiess(n, 'normal', { zx: (zuf() < .5 ? 1 : -1) * von(1.7, 3), zy: von(.2, 1.7), kraft: .5 }));
    if (typ === 'frei' && g < 27 && Math.abs(x) < 17 && r.grund !== 'abseits') return anlauf(r, 'schuss', () => schiess(n, 'schlenzer', { zx: (zuf() < .7 ? -Math.sign(x || 1) : Math.sign(x || 1)) * von(2, 3), zy: von(1.1, 2.1), kraft: .55 }));
    if (typ === 'ecke' || typ === 'frei' && U({ t, z }) > 70 && Math.abs(x) > 14) { const m = aus(M[t].filter(m => m !== n && m.i && U(m) > 88 && Math.abs(m.x) < 12)) || M[t].find(m => m.i === 9); return anlauf(r, 'pass', () => { spielPass(n, 'hoch', { fest: m, rx: 0, rz: 1 }); boxLauf(t, m) }) }
    const L_ = M[t].filter(m => m !== n && m.i).map(m => { const d = dist(n, m), f = Math.min(3, luecke(x, z, m.x, m.z, d / 14, 1 - t, typ === 'einwurf')); return [Math.min(7, nah(m, M[1 - t])[0]) + f * 1.6 - d * (typ === 'abstoss' ? .07 : typ === 'einwurf' ? .3 : .13) + (U(m) - U(n)) * .03 + zuf(), m, f] }).sort((a, c_) => c_[0] - a[0])[0]; const m = L_[1]; anlauf(r, 'pass', () => spielPass(n, typ !== 'einwurf' && (L_[2] < .2 || dist(n, m) > 30) ? 'hoch' : 'flach', { fest: m, rx: 0, rz: 1 }));
  }
  function boxLauf(t, ziel) { for (const p of M[t]) if (p.i && U(p) > 82 && p !== ziel && p !== b.l1) p.lauf = { x: elfKl(p.x + gauss() * 2, -8, 8), z: zu(t, elfKl(U(p) + 4, 90, 100)), bis: S.zeit + 1.6 } }

  // ---------- Stellungsspiel ----------
  /** Platz in der Formation, verschoben mit dem Ball */
  /** Beide Mannschaften schieben als kompakter Block mit dem Ball. Die Stützwerte stammen aus den Minikarten von FC Mobile (REFERENZ.md):
   *  [Ball aus eigener Sicht, letzte Reihe, vorderste Reihe] */
  const BLOCK = { hat: T.ki.blockAngriff, ohne: T.ki.blockAbwehr }, kurve = (K, bu) => { let i = 1; while (i < K.length - 1 && bu > K[i][0]) i++; const A = K[i - 1], B = K[i], f = elfKl((bu - A[0]) / (B[0] - A[0]), 0, 1); return [elfMix(A[1], B[1], f), elfMix(A[2], B[2], f)] };
  function platz(p) {
    const t = p.t, bu = t ? b.z : 105 - b.z, hat = S.besitz === t, [u0, x0] = ELF_AUFSTELLUNG[p.i], x_ = (t ? -1 : 1) * x0; if (!p.i) return [0, zu(t, 4)]; const druck = S.uhr / hzDauer() > .8 && S.hz === 2 ? elfKl(S.tore[1 - t] - S.tore[t], -1, 1) * 4 : 0;
    const [hinten, vorn_] = kurve(hat ? BLOCK.hat : BLOCK.ohne, bu), r0 = (u0 - 21) / 50, r = hat ? r0 : p.g === 3 && p.i !== 9 ? .66 : r0 ** 1.35; let u = hinten + (vorn_ - hinten) * r + druck, x = hat ? x_ * T.ki.breite + b.x * .14 : x_ * T.ki.breiteAbwehr + b.x * .34;
    if (hat) { if (bu > 74 && p.g === 3) { u = Math.max(u, p.i === 9 ? 95 : 91); x = p.i === 9 ? -Math.sign(b.x || 1) * 2 : Math.sign(x_) === Math.sign(b.x) && Math.abs(b.x) > 9 ? x_ * .78 : x_ * .4 } if (bu > 76 && p.g === 2 && p.i !== 5) { u = Math.max(u, 82); x = x_ * .8 + b.x * .1 } u = Math.min(elfKl(u, 7, 99), abseitsLinie(t) - .7) } else u = elfKl(u, p.g === 1 ? 7 : 12, 88);
    return [elfKl(x, -32, 32), zu(t, u)];
  }
  /** Freilaufen: ein paar Punkte um den Platz prüfen, den mit freiem Passweg und Abstand nehmen */
  function anbieten(p) {
    const O = b.o || b.l1, [px, pz] = platz(p), li = abseitsLinie(p.t) - .6; let e = [px, pz], w = -99; const d0 = O ? dist(p, O) : 30, q = Q[p.t];
    for (let i = 0; i < 9; i++) { const a = i * .785 + p.wa, r = i ? 4.5 + (i % 3) * 1.6 : 0, x = elfKl(px + Math.sin(a) * r, -32.5, 32.5), u = elfKl(U({ t: p.t, z: pz }) + Math.cos(a) * r, 6, li), z = zu(p.t, u), P = { x, z }; let frei = 9; for (const g of M[1 - p.t]) frei = Math.min(frei, dist(g, P)); let eng = 9; for (const m of M[p.t]) if (m !== p) eng = Math.min(eng, dist(m.lauf || m, P)); const d = O ? dist(O, P) : 20, l = O ? luecke(O.x, O.z, x, z, d / 15, 1 - p.t) : 1; const n = Math.min(6, frei) * .3 + elfKl(l, -1.5, 1.5) * (.8 + .5 * q) + Math.min(11, eng) * .24 - r * .13 - Math.max(0, 14 - d) * .3 - Math.hypot(x - p.x, z - p.z) * .045 + (u - U({ t: p.t, z: pz })) * .03; if (n > w) { w = n; e = [x, z] } } void d0; return e;
  }
  /** Anbieten mit fester Aufgabe. Drei Mitspieler besetzen je einen Bereich um den Ballführenden:
   *  vorn zwischen den Linien, seitlich, und sicher dahinter oder auf der anderen Seite. Jeder sucht dort laufend den Punkt,
   *  der frei steht UND anspielbar ist. Ist er zugestellt, sprintet er in die nächste Lücke */
  const BEREICHE = [{ n: 'vorn', w: [-.75, -.35, 0, .35, .75], r: [11, 15, 19], tief: .05 }, { n: 'seite', w: [1.0, 1.4, 1.8], r: [11, 15, 19], tief: .01 }, { n: 'seite2', w: [-1.0, -1.4, -1.8], r: [11, 15, 19], tief: .01 }, { n: 'hinten', w: [2.4, 2.8, 3.14, -2.8, -2.4], r: [11, 14, 17], tief: 0 }, { n: 'vorn2', w: [.3, .6, .95], r: [11, 15, 19], tief: .05 }, { n: 'vorn3', w: [-.3, -.6, -.95], r: [11, 15, 19], tief: .05 }];
  function kurzKommen(O) {
    const t = O.t, li = abseitsLinie(t) - .6, h0 = Math.atan2(0, vorn(t)), mensch_ = c.mensch && !t, zahl = mensch_ ? T.ki.kurzDu : T.ki.kurz, F = M[t].filter(p => p.i && p !== O && !(p.lauf && !p.lauf.ball) && !mensch(p) && p.stun <= 0 && dist(p, O) < 34), vergeben = new Set(), B = mensch_ ? U(O) < 24 ? [1, 2, 4, 5, 3] : [4, 5, 1, 2, 3] : U(O) < 24 ? [1, 2, 0, 3] : [0, 1, 2, 3];
    const orte = B.slice(0, zahl).map(k => { const b_ = BEREICHE[k], P = []; for (const w of b_.w) for (const r of b_.r) { const a = h0 + w * vorn(t), x = O.x + O.vx * .9 + Math.sin(a) * r, z = O.z + O.vz * .9 + Math.cos(a) * r, u = U({ t, z }); if (Math.abs(x) > 32.8 || u < 4 || u > li) continue; let frei = 9; for (const g of M[1 - t]) frei = Math.min(frei, Math.hypot(g.x + g.vx * .3 - x, g.z + g.vz * .3 - z)); const l = luecke(O.x + O.vx * .3, O.z + O.vz * .3, x, z, r / 13, 1 - t); P.push({ x, z, a, k, n: Math.min(4.5, frei) * .34 + elfKl(l, -2, 1.1) * 1.5 + (u - U(O)) * b_.tief, frei, l }) } return P });
    for (const P of orte) { let e = null, w = -99; for (const p of F) { if (vergeben.has(p)) continue; for (const q of P) { const d = Math.hypot(q.x - p.x, q.z - p.z), n = q.n - d * .115 + (p.kurz && p.kurz.k === q.k ? .45 : 0) + (p.kurz && Math.hypot(p.kurz.x - q.x, p.kurz.z - q.z) < 3.2 ? .35 : 0) - (p.g === 1 && (p.i === 2 || p.i === 3) ? q.k ? .5 : 2.5 : 0) + Math.sin(S.zeit * .6 + p.wa) * .1; if (n > w) { w = n; e = [p, q] } } } if (e) { vergeben.add(e[0]); e[0].kurz = e[1] } }
    for (const p of M[t]) if (!vergeben.has(p)) p.kurz = null;
  }
  /** Freie Gasse hinter der Kette: x mit dem meisten Platz zwischen den Verteidigern */
  const gasse = (p, li) => { let e = p.x, w = -99; for (let i = -4; i <= 4; i++) { const x = elfKl(p.x + i * 3, -29, 29); let f = 9; for (const g of M[1 - p.t]) if (g.i && 105 - U(g) > li - 9) f = Math.min(f, Math.abs(g.x - x)); const n = f - Math.abs(i) * .7 - Math.abs(x) * .03; if (n > w) { w = n; e = x } } return e };
  /** Zweimal je Sekunde: Läufe in die Tiefe, Hinterlaufen, Strafraum besetzen */
  let regieT = 0; const deckt = [new Map(), new Map()];
  function regie() {
    const O = b.o; if (!O) return; const t = O.t, u = U(O), li = abseitsLinie(t), A = M[t].filter(p => p.i && p !== O), frei = nah(O, gegner(O))[0], aktivL = A.filter(p => p.lauf && !p.lauf.ball).length, q = Q[t];
    const du = c.mensch && !t, tiefe = A.filter(p => p.lauf?.tief).length, li_ = li + .1;
    // Läufe in die Tiefe: aus vollem Lauf in die Gasse, immer von hinter der Abseitslinie. Danach kurz Pause, dann wieder
    const mut = u < 42 ? -1 : u < 62 ? 0 : 1; /* hinten ruhig aufbauen, vorne Vollgas (gemessen) */ if (tiefe < Math.max(1, (du ? T.ki.laeufeDu : T.ki.laeufe) + mut) && u > 26) { const K = A.filter(p => !(p.lauf) && !mensch(p) && p.g >= 2 && p.i !== 5 && S.zeit > p.laufP && U(p) > u - 4 && U(p) < li_ && dist(p, O) < 38 && li < 99).map(p => { const [d] = nah(p, gegner(p)), f = li - U(p); return [d * .2 + (p.g === 3 ? 1 : 0) + p.w.tempo + (f > .5 && f < 9 ? .8 : 0) + zuf() * 1.2 - (p.kurz && p.kurz.k !== 1 && p.kurz.k !== 2 ? .6 : 0), p] }).sort((a, c_) => c_[0] - a[0]); if (K.length && (du || zuf() < .12 + .2 * q)) { const p = K[0][1]; p.kurz = null; p.lauf = { x: gasse(p, li), z: zu(t, Math.min(99, Math.max(li, U(p)) + 12)), bis: S.zeit + 2.3, tief: true }; p.laufP = S.zeit + (du ? T.ki.laufPauseDu * (mut < 0 ? 3 : mut ? 1 : 2) : T.ki.laufPause) + zuf() * 1.5; if (du) for (const q of A) if (q !== p && mut < 1) q.laufP = Math.max(q.laufP || 0, S.zeit + (mut < 0 ? 2.2 : 1)) } }
    // Hinterlaufen: außen am Ballführenden vorbei, erst neben ihn, dann in den freien Raum davor
    if (u > 44 && u < 94 && !A.some(p => p.lauf?.hinter) && S.zeit > (S.hinterP?.[t] || 0) && (du || Math.abs(O.x) > 11)) { const s_ = Math.abs(O.x) > 7 ? Math.sign(O.x) : zuf() < .5 ? -1 : 1, h = A.filter(p => p.g < 3 && p.i !== 2 && p.i !== 3 && !p.lauf && !mensch(p) && U(p) < u + 3 && dist(p, O) < 24).map(p => [dist(p, O) - (Math.sign(p.x - O.x) === s_ ? 6 : 0) - (p.i === 1 || p.i === 4 ? 4 : 0), p]).sort((a, c_) => a[0] - c_[0])[0]?.[1]; if (h && (du || zuf() < .3 + .3 * q)) { (S.hinterP ??= [0, 0])[t] = S.zeit + (du ? 4 : 9); h.kurz = null; const x = elfKl(O.x + s_ * 6.5, -32, 32); h.lauf = { x, z: O.z, ziel2: { x: elfKl(O.x + s_ * 7.5, -32, 32), z: zu(t, Math.min(99, li > u + 4 ? Math.min(li - .4, u + 15) : u + 13)) }, bis: S.zeit + 3.6, hinter: true } } }
    // Flanke droht: erster Pfosten, zweiter Pfosten, Elfmeterpunkt, Rückraum
    if (Math.abs(O.x) > 11 && u > 76) { const s = Math.sign(O.x), P = [[s * 2.6, 99], [-s * 4.4, 98], [0, 93], [-s * 2, 86]], K = A.filter(p => p.g >= 2 && U(p) > 48 && !(p.lauf && p.lauf.ball) && !mensch(p)).sort((a, c_) => U(c_) - U(a)); P.forEach(([x, uu], i) => { const p = K[i]; if (p) p.lauf = { x, z: zu(t, Math.min(uu, Math.max(li - .3, u - .5))), bis: S.zeit + .9 } }) }
  }
  function zuordnen(t) {
    const O = b.o || (b.ziel && b.ziel.t !== t ? b.ziel : null), D = deckt[t]; D.clear(); if (!O) return; const G = M[1 - t].filter(r => r !== O && r.i).sort((a, c_) => U(c_) - U(a)), F = new Set(M[t].filter(p => p.i && p.stun <= .3)); const E = [...F].sort((a, c_) => dist(a, O) - dist(c_, O)); E.slice(0, 2).forEach(p => F.delete(p)); const bu = U(O);
    for (const r of G) { const u = U(r); if (u < 45 && dist(r, O) > 18 || u < bu - 20) continue; let e = null, w = 17; for (const p of F) { const n = dist(p, r) + (105 - U(p) < u - 1 ? 5 : 0) + (p.g === 3 ? 7 : 0) - (p.g === 1 && u > 66 ? 3 : 0); if (n < w) { w = n; e = p } } if (e) { D.set(e, r); F.delete(e) } }
  }

  // ---------- Verteidigen ----------
  const spur = []; // Vergangenheit des Ballführenden: Die KI sieht ihn erst nach ihrer Reaktionszeit
  const gesehen = t => { const k = Math.round((T.ki.reaktion - T.ki.reaktionPlus * Q[t]) * 60); return spur[Math.max(0, spur.length - 1 - k)] || { x: b.x, z: b.z, vx: 0, vz: 0, bx: b.x, bz: b.z } };
  function stellen(p, dt, O, hart, dran = false) {
    const g = { x: 0, z: gz(1 - p.t) }, A = gesehen(p.t), rk = (T.ki.reaktion - T.ki.reaktionPlus * Q[p.t]) * .55, ax = A.x + A.vx * rk, az = A.z + A.vz * rk, l = Math.hypot(g.x - ax, g.z - az) || 1, ex = (g.x - ax) / l, ez = (g.z - az) / l, d = dist(p, O), db = Math.hypot(b.x - p.x, b.z - p.z), davor = (p.x - O.x) * ex + (p.z - O.z) * ez, v = vSprint(p), q = dran ? .7 : Q[p.t];
    // Zustechen, wenn der Ball freiliegt. Schwächere stechen oft zur falschen Zeit
    p.stich = (p.stich ?? .6) - dt; const frei = Math.hypot(b.x - O.x, b.z - O.z); if (!dran && p.stich < 0 && db < T.zweikampf.stehReich + .25 && O.i && O.frisch <= 0) { const box = strafraum(O.t, p.x, p.z), gut = frei > .57 ? .34 + .5 * q : .06 + .16 * (1 - q); p.stich = .22 + .5 * (1 - q) * zuf() + (box ? .2 : 0); if (zuf() < gut * (hart ? 1.25 : 1) * (davor > -.3 ? 1 : .35)) { p.stich = 1.7 + zuf() * 1.1 - .9 * q; return void starteTackle(p, 'steh') } }
    if (davor < -.4 || d > 5.5) { const f = elfKl(d / v * .8, .1, 1.1); return geh(p, ax + A.vx * f + ex * 1.4, az + A.vz * f + ez * 1.4, eil(p, 1), dt) }
    const eng_ = U(O) > 78 ? .5 * q : 0, w = hart ? .75 : T.ki.pressen + (1 - q) * .5 - eng_, vv = Math.hypot(A.vx, A.vz); lenke(p, ax + A.vx * .22 + ex * w - p.x, az + A.vz * .22 + ez * w - p.z, Math.min(eil(p, 1), Math.hypot(ax + A.vx * .22 + ex * w - p.x, az + A.vz * .22 + ez * w - p.z) * 4 + vv * .8), dt);
  }
  /** Wie hart presst Mannschaft t gerade? 0 = nur Raum zustellen, 1 = voll drauf.
   *  Hinten darf der Gegner spielen. Angegriffen wird ab der Pressinglinie, kurz nach Ballverlust, in kurzen Pressingphasen und bei Rückstand am Ende */
  const pr = [0, 1].map(() => ({ stufe: 0, bis: -9, naechste: 12 + zuf() * 14, verlust: -9, vx: 0, vz: 0 }));
  function druckStufe(t, O) {
    const k = T.ki, P = pr[t], u = U(O), linie = k.pressLinie - k.pressLiniePlus * Q[t]; let d = elfKl((u - linie) / k.pressTiefe, 0, 1);
    if (S.zeit - P.verlust < k.gegenpress && u > 34 && Math.hypot(O.x - P.vx, O.z - P.vz) < 10) d = Math.max(d, .5 + .4 * Q[t]);
    if (S.zeit > P.naechste) { P.bis = S.zeit + 3.5 + zuf() * 2.5; P.naechste = P.bis + k.pressPause * (1.35 - .6 * Q[t]) * (.7 + .6 * zuf()) } if (S.zeit < P.bis && u > 22) d = Math.max(d, .5 + .35 * Q[t]);
    if (S.hz === 2 && S.uhr / hzDauer() > .8 && S.tore[t] < S.tore[1 - t]) d = Math.max(d, .75);
    // Auslöser: Der Ballführende steht mit dem Rücken zum Spiel und hat den Ball gerade erst bekommen
    if (u > linie - 5 && O.halt < .6 && Math.cos(elfWinkel(O.ry - Math.atan2(0, vorn(O.t)))) < -.5) d = Math.max(d, .55);
    return c.mensch && !t && S.pressen ? 1 : d;
  }
  S.druck = t => pr[t].stufe;
  function verteidige(p, dt, O, rang) {
    const g = { x: 0, z: gz(1 - p.t) }, q = Q[p.t], menschD = c.mensch && !p.t, D = pr[p.t].stufe, l = dist(O, g) || 1, ex = (g.x - O.x) / l, ez = (g.z - O.z) / l;
    if (rang === 0 && (D > elfMix(.88, .72, q) || dist(p, O) < 2.6 && D > .35)) return stellen(p, dt, O, menschD ? S.pressen : false);
    if (rang === 0) { /* Zustellen: zwischen Ball und Tor bleiben, Abstand halten, mitschieben, nicht hinterherrennen */ const w = elfMix(T.ki.abstandWeit, elfMix(4.6, 2.6, q), elfKl(D / .72, 0, 1)), [px, pz] = platz(p), nX = O.x * .8 + ex * w + px * .06, nZ = O.z + ez * w, uN = 105 - U({ t: p.t, z: nZ }); void uN; const vor = U({ t: p.t, z: nZ }), grenze = U({ t: p.t, z: pz }) + elfMix(5, 24, D), z = zu(p.t, Math.min(vor, grenze)); return halte(p, nX, z, D > .55 && Math.hypot(nX - p.x, z - p.z) > 6 ? 1 : .8, dt, elfMix(2.6, 1, D)) }
    if (rang === 1 && D > .5) { const w = T.ki.sichern - 1.4 * q; return halte(p, O.x + O.vx * .3 + ex * w - Math.sign(O.x || 1) * 1.6, O.z + O.vz * .3 + ez * w, dist(p, O) > 9 ? 1 : .85, dt, 1.2) }
    let [x, z] = platz(p), k = .75; const r = deckt[p.t].get(p); if (r) { const X = r.x + r.vx * (.15 + .25 * q), Z = r.z + r.vz * (.15 + .25 * q), gl = Math.hypot(g.x - X, g.z - Z) || 1, bl = Math.hypot(b.x - X, b.z - Z) || 1, w = 1.3 + (1 - q) * 2.8 + (1 - D) * 1.6, tief = r.lauf?.tief || U(r) > 70, n = elfKl((U(r) - 38) / 34, .3, 1) * (tief ? 1 : .22 + .4 * D); x = elfMix(x, X + (g.x - X) / gl * w + (b.x - X) / bl * .9 * q, n); z = elfMix(z, Z + (g.z - Z) / gl * w + (b.z - Z) / bl * .9 * q, n); k = tief && Math.hypot(r.vx, r.vz) > 5 || Math.hypot(p.x - x, p.z - z) > 5 && D > .4 ? 1 : .8 }
    if (Math.hypot(p.x - x, p.z - z) > (U({ t: p.t, z: p.z }) > U({ t: p.t, z }) + 6 ? 9 : D > .4 ? 12 : 20)) k = 1; halte(p, x, z, k, dt, r ? elfMix(2.2, 1.3, D) : 2.8);
  }

  // ---------- Entscheidungen am Ball ----------
  /** Geschätzte Torchance aus Entfernung, Winkel, Gegnern in der Schussbahn und Torwart */
  function chance(x, z, t) { const dz = Math.abs(gz(t) - z), d = Math.hypot(x, dz), w = Math.atan2(TB * 2 * dz, x * x + dz * dz - TB * TB), k = torw(1 - t); let bl = 0; for (const r of M[1 - t]) { if (!r.i) continue; const s = ((r.x - x) * -x + (r.z - z) * (gz(t) - z)) / d; if (s > .3 && s < d) { const e = Math.abs((r.x - x) * (gz(t) - z) / d - (r.z - z) * -x / d); if (e < .9) bl += .32; else if (e < 1.8) bl += .1 } } const raus_ = dist(k, { x: 0, z: gz(t) }) > 9 ? 1.5 : 1; return elfKl(Math.exp(-d * .115) * 1.25 * Math.min(1, (w < 0 ? 3 : w) * 1.5) * Math.max(.12, 1 - bl) * raus_, 0, .9) }
  S.chance = chance;
  const konter = [-9, -9];
  function denken(p, dt) {
    const t = p.t, q = Q[t], u = U(p), [dn, r] = nah(p, gegner(p)), v = vorn(t); p.denk -= dt; if (r && dn < 2.4 && p.halt > .3 && (r.x - p.x) * p.vx + (r.z - p.z) * p.vz > 0) p.denk = Math.min(p.denk, .3 - .2 * q); if (p.akt) return zumBall(p, dt);
    if (p.denk <= 0) {
      p.denk = Math.max(.12, T.ki.denken - T.ki.denkenPlus * q + zuf() * .2) + (dn > 5 && u < 58 && S.zeit - konter[t] > 5 ? .55 + zuf() * .5 : 0); const rausch = (T.ki.rauschen - T.ki.rauschenPlus * q), c0 = chance(p.x, p.z, t), li = abseitsLinie(t), O = []; const N = () => gauss() * rausch * .22;
      if (u > 68) O.push([c0 * 2.5 * T.ki.schussLust + (u > 97 && Math.abs(p.x) < 9 ? .3 : 0) - (c0 < .055 ? .4 : 0) + (dn < 1.5 ? .04 : 0) + N(), 'schuss']);
      for (const m of M[t]) { if (m === p || !m.i && u > 30 || m.stun > .3) continue; const d = dist(p, m); if (d < 4 || d > 42) continue; const mu = U(m), z = rollen(d, T.pass.ankunft)[1], f = luecke(b.x, b.z, m.x + m.vx * z * .6, m.z + m.vz * z * .6, z, 1 - t), sicher = elfKl(.55 + f * .32, 0, 1), frei = Math.min(6, nah(m, gegner(m))[0]) / 6, gewinn = elfKl((mu - u) / 34, -.6, .8), ca = chance(m.x, m.z, t); if (imAbseits(m, li)) continue;
        O.push([sicher * .9 + frei * .24 + gewinn * .34 + ca * 1.5 - .8 - d * .0035 - (u < 30 ? (1 - sicher) * .5 : 0) - (m === b.l2 ? .06 : 0) + (dn < 3 ? .32 * (1 - dn / 4) : 0) * sicher + N(), 'flach', m, sicher]);
        if (m.g > 1 && mu > u - 8 && mu > 45 && (m.lauf?.tief || mu > li - 7) && mu < li + .1) { const [X, Z, D] = steilPunkt(p, m, .4, false), tB = rollen(D, T.pass.steil)[1], fs = luecke(b.x, b.z, X, Z, tB, 1 - t); let e = 9; for (const g of gegner(p)) e = Math.min(e, dist(g, { x: X, z: Z }) / vSprint(g) - dist(m, { x: X, z: Z }) / vSprint(m)); if (fs > -.3 && e > -.1) O.push([.3 + elfKl(e, 0, .8) * .55 + elfKl(fs, 0, 1) * .25 + chance(X, Z, t) * 1.3 - .12 + (m.lauf?.tief ? .15 : 0) + N(), 'steil', m]); else if (e > .15 && D > 20) O.push([.02 + elfKl(e, 0, .8) * .5 + chance(X, Z, t) + N(), 'steilhoch', m]) }
        if (d > 26 && frei > .7 && f < .3) O.push([-.16 + frei * .22 + gewinn * .34 + N(), 'hoch', m]) }
      if (Math.abs(p.x) > 12 && u > 82) for (const m of M[t]) if (m !== p && m.i && Math.abs(m.x) < 10 && U(m) > 87 && !imAbseits(m, li)) O.push([.36 + Math.min(4, nah(m, gegner(m))[0]) * .07 + N(), 'hoch', m]);
      if (u < 20 && dn < 1.9) O.push([.16 + N(), 'weg']);
      // Weiter dribbeln: wie viel Platz liegt vor dem Spieler?
      const ziel = Math.atan2(-p.x * (u > 78 ? 1 : .25), (gz(t) - p.z)); let bw = ziel, bn = -9; for (const s of [-1.3, -.85, -.45, 0, .45, .85, 1.3]) { const h = ziel + s; let raum = 9; for (const g of gegner(p)) { const dx = g.x + g.vx * .35 - p.x, dz = g.z + g.vz * .35 - p.z, l = Math.hypot(dx, dz), a = Math.abs(elfWinkel(Math.atan2(dx, dz) - h)); if (a < .75 && l < 9) raum = Math.min(raum, l + a * 3) } const X = p.x + Math.sin(h) * 5, Z = p.z + Math.cos(h) * 5; if (Math.abs(X) > 32.5 || Z < 2 || Z > 103) raum -= 6; const n = raum * .13 - Math.abs(s) * .24; if (n > bn) { bn = n; bw = h } } p.plan = { r: [Math.sin(bw), Math.cos(bw)], raum: bn, w: 0 };
      O.push([bn * .52 - .12 + (u > 70 ? .1 : 0) - (u < 30 ? .15 : 0) - (p.halt > 3 ? .1 * (p.halt - 3) : 0) + p.w.drib * .1 + N(), 'lauf']); O.sort((a, c_) => c_[0] - a[0]); const [n, was, m] = O[0]; p.kiWahl = was; void n;
      const s = Math.sin(p.ry), k = Math.cos(p.ry); if (was === 'schuss') { const kp = torw(1 - t), e = zuf() < .55 + .35 * q ? (kp.x - p.x * .1 > 0 ? -1 : 1) : (zuf() < .5 ? 1 : -1), D = Math.hypot(p.x, gz(t) - p.z), art = Math.abs(gz(t) - kp.z) > 7 && D > 11 && zuf() < q ? 'heber' : D < 24 && Math.abs(p.x) > 5 && zuf() < .25 + .3 * q ? 'schlenzer' : D > 20 && dn > 4 && zuf() < .25 ? 'power' : 'normal'; return void befehlAus(p, { art: 'schuss', sorte: art, kraft: elfKl(.3 + D / 60 + gauss() * .1, .2, .85), zx: e * von(2, 3.1), zy: art === 'heber' ? 1.2 : von(.2, 1.8) }) }
      if (was === 'weg') { const m2 = M[t].filter(m => m.g === 3).sort((a, c_) => nah(c_, gegner(c_))[0] - nah(a, gegner(a))[0])[0]; return void befehlAus(p, { art: 'pass', sorte: 'hoch', fest: m2, rx: s, rz: k }) } if (was !== 'lauf') return void befehlAus(p, { art: 'pass', sorte: was === 'flach' && zuf() < .15 * q && u > 55 ? 'doppel' : was, fest: m, rx: (m.x - p.x) / (dist(p, m) || 1), rz: (m.z - p.z) / (dist(p, m) || 1), kraft: .4 });
      if (r && dn < 1.9 && zuf() < (.1 + .32 * q) * p.w.drib && r.i) trick(p, zuf() < .6 ? 'uebersteiger' : zuf() < .7 ? 'roulette' : 'lupfer');
    }
    const P = p.plan?.r || [0, v], raum = p.plan?.raum ?? 1, ruhig = u < 58 && dn > 5 && S.zeit - konter[t] > 5, sprint = raum > .8 && dn > 2.6 && u < 96 && !ruhig ? 1 : 0, vv = (sprint ? eil(p, 1) : vTrab(p) * (ruhig ? .72 : 1)) * T.dribbling_; fuehren(p, dt, P[0], P[1], vv, sprint);
  }
  T.dribbling_ = T.spieler.ballTempo;
  /** Während des Ausholens: zum Ball, damit der Fuß ihn auch erreicht. Der Körper bleibt in Bewegung */
  function zumBall(p, dt, s) { const dx = b.x + b.vx * .08 - p.x, dz = b.z + b.vz * .08 - p.z, d = Math.hypot(dx, dz), sp = Math.hypot(p.vx, p.vz); if (p.akt.art === 'power' && d < .9) return lenke(p, 0, 0, 0, dt); if (d > .75) return lenke(p, dx, dz, Math.max(4.5, Math.min(vSprint(p), sp + 2)), dt, 1.4); lenke(p, s ? s.x : p.vx, s ? s.z : p.vz, Math.max(sp * .97, s ? 2 : 0), dt) }
  /** Laufen mit Ball: Die Beine folgen dem Ball, wenn er weiter weg liegt */
  function fuehren(p, dt, wx, wz, v, sprint) {
    const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz); let x = wx, z = wz, vv = v; if (p.trick > 0) return trickLauf(p, dt); if (p.sohle) { if (v > .4) { p.sohle = false; p.tb = 0; p.seitK = 9 } else { const n = Math.exp(-13 * dt); p.vx *= n; p.vz *= n; return amFuss(p, p.trickH, .34) } }
    if (p.vorlage > 0) { x = dx / (d || 1); z = dz / (d || 1); vv = vSprint(p); p.sprintet = true }
    else if (!p.am && d > .8) { const f = v > 2 && d < 1.9 && dx * wx + dz * wz > .35 * d ? .4 : .85; /* Ball liegt schon vor ihm: im Lauf bleiben */ x = wx * (1 - f) + dx / d * f; z = wz * (1 - f) + dz / d * f; vv = Math.max(v, Math.min(vSprint(p), Math.hypot(b.vx, b.vz) + 2.5)) }
    lenke(p, x, z, vv, dt, T.spieler.ballWenden); dribble(p, dt, wx, wz, v, sprint)
  }

  // ---------- Befehle des Spielers ----------
  /** f: { art: pass|steil|schuss|trick|vorlegen|stopp|finte|schicken|wechsel|steh|hart|graetsch, sorte, kraft, rx, rz, fest, punkt, zx, zy, v, effet } */
  S.befehl = f => {
    const p = S.aktiv; if (!p || S.ende || S.jubel > 0) return false; const s = S.stick; if (f.rx == null) { f.rx = s ? s.x : undefined; f.rz = s ? s.z : undefined }
    const r = S.ruhe; if (r) { if (r.t || !r.ok || r.n.akt) return false; const n = r.n; if (!f.fest && f.rx == null) { f.rx = r.typ === 'einwurf' ? -Math.sign(r.x) * .7 : r.typ === 'ecke' ? -Math.sign(r.x) : 0; f.rz = r.typ === 'anstoss' ? 1 : -1 }
      if (f.art === 'schuss' && r.typ !== 'einwurf' && r.typ !== 'abstoss' && r.typ !== 'anstoss') { if (r.typ === 'ecke') { anlauf(r, 'pass', () => { spielPass(n, 'hoch', { ...f, fest: f.fest || M[0].filter(m => m !== n && U(m) > 88 && Math.abs(m.x) < 12).sort((a, c_) => (c_.w.kopf ?? c_.w.phys) - (a.w.kopf ?? a.w.phys))[0] }); boxLauf(0, b.ziel) }); return true } anlauf(r, 'schuss', () => { if (S.stick && f.zx == null) { f.rx = S.stick.x; f.rz = S.stick.z } if (Math.hypot(r.x, r.z) > 42) return spielPass(n, 'steilhoch', f); schiess(n, f.sorte === 'power' ? 'normal' : f.sorte || (r.typ === 'frei' ? 'schlenzer' : 'normal'), { ...f, mensch: 1 }) }); return true }
      if (['pass', 'steil', 'schuss'].includes(f.art)) { const sorte = r.typ === 'einwurf' ? 'flach' : f.art === 'schuss' ? 'steilhoch' : r.typ === 'ecke' && f.sorte === 'flach' && !(f.kraft < .2 && s && Math.abs(s.z) < .4) ? 'hoch' : f.sorte; anlauf(r, 'pass', () => { spielPass(n, sorte, f); if (r.typ === 'ecke') boxLauf(0, b.ziel) }); return true } return false }
    if (f.art === 'wechsel') return wechsel(f.fest);
    if (b.o === p) {
      if (!p.i && p.haelt && ['pass', 'steil', 'schuss'].includes(f.art)) { p.haelt = false; b.y = .3; spielPass(p, f.art === 'schuss' ? 'steilhoch' : f.sorte, { ...f, rx: f.rx ?? 0, rz: f.rz ?? -1 }); p.akt = { art: 'pass', t: .07, treff: .07, n: .3, frei: true }; return true }
      if (f.art === 'trick') return trick(p, f.sorte); if (f.art === 'finte') return finte(p); if (f.art === 'vorlegen') return vorlegen(p); if (f.art === 'stopp') return trick(p, 'sohle'); if (f.art === 'schicken') return schicken(p, f); if (p.akt && !p.akt.frei) { if (p.akt.art === 'power' || p.akt.bef === f.art + f.sorte) return true; p.akt = null } return befehlAus(p, f) }
    if (['steh', 'hart', 'graetsch'].includes(f.art)) return starteTackle(p, f.art);
    if (['pass', 'steil', 'schuss'].includes(f.art) && !(b.o && b.o.t)) { S.puffer = { f, bis: S.zeit + (b.ziel === p || !b.o ? T.eingabe.pufferAnnahme : T.eingabe.puffer) }; return true } if (f.art === 'schicken' && b.o && !b.o.t) return schicken(b.o, f); return false;
  };
  function finte(p) { if (p.akt) return false; p.akt = { art: 'finte', t: 0, n: .3 }; let gut = false; for (const q of gegner(p)) if (dist(p, q) < 3.4 && zuf() < .62 - .3 * Q[q.t]) { q.stun = Math.max(q.stun, .36); q.taumelt = 1; gut = true } const k = torw(1 - p.t); if (U(p) > 84 && zuf() < .45 - .3 * Q[k.t]) k.stun = Math.max(k.stun, .2); if (!p.t) { S.du.l++; if (gut) S.du.lg++ } melde('trick', { p, gut, finte: true }); return true }
  function vorlegen(p) { if (Math.hypot(p.vx, p.vz) < 2) return trick(p, 'zurueck'); const s = S.stick, sp = Math.hypot(p.vx, p.vz), wx = s ? s.x : Math.sin(p.ry), wz = s ? s.z : Math.cos(p.ry), d = Math.hypot(b.x - p.x, b.z - p.z); if (d > 1.7) return false; const v = sp + T.dribbling.vorlage; b.vx = wx * v; b.vz = wz * v; p.vorlage = 1.9; p.am = false; p.seitK = 0; melde('kontakt', { p, v, vor: 1 }); return true }
  function schicken(p, f) { const m = partner(p, f.rx ?? 0, f.rz ?? vorn(p.t), 'steil', .3); if (!m) return false; const li = abseitsLinie(p.t); m.lauf = { x: elfKl(m.x * .8, -29, 29), z: zu(p.t, Math.min(99, Math.max(li + 9, U(m) + 14))), bis: S.zeit + 2.6, tief: true }; S.passZiel = m; melde('schicken', { m }); return true }

  // ---------- Spielerwechsel ----------
  /** Wer als Nächstes sinnvoll ist: nah am Ball, zwischen Ball und eigenem Tor, bei freiem Ball der Schnellste */
  const wechselWert = p => { if (!b.o) return treff(p)[0] * 6; const O = b.o, X = O.x + O.vx * .45, Z = O.z + O.vz * .45; return Math.hypot(p.x - X, p.z - Z) + (p.z < Z - .8 ? 4 : 0) + p.stun * 5 };
  const wechselListe = () => M[0].filter(p => p.i && p.stun < .75).map(p => [wechselWert(p), p]).sort((a, c_) => a[0] - c_[0]).slice(0, 5).map(q => q[1]); S.wechselListe = wechselListe; let wReihe = null;
  function wechsel(fest) { if (b.o && !b.o.t && !S.ruhe) return false; if (fest) { S.aktiv = fest; S.wechselT = S.handT = S.zeit; melde('wechsel', { p: fest }); return true } if (!wReihe || S.zeit - wReihe.t > 1.4) wReihe = { L: wechselListe(), i: -1 }; wReihe.t = S.zeit; for (let k = 0; k < wReihe.L.length; k++) { wReihe.i = (wReihe.i + 1) % wReihe.L.length; if (wReihe.L[wReihe.i] !== S.aktiv) break } S.aktiv = wReihe.L[wReihe.i] || S.aktiv; S.wechselT = S.handT = S.zeit; melde('wechsel', { p: S.aktiv }); return true }
  function autoWechsel(sofort) { if (!c.mensch || !S.autoWechsel && !sofort || S.zeit - (S.handT ?? -9) < 1.2 || !sofort && S.zeit - (S.wechselT ?? -9) < .5) return; const W = wechselListe(), n = W[0]; if (!n || n === S.aktiv) return; const a = S.aktiv && M[0].includes(S.aktiv) ? wechselWert(S.aktiv) : 99; if (S.aktiv?.akt && !sofort) return; if (a > wechselWert(n) + (sofort ? 1 : 5)) { S.aktiv = n; S.wechselT = S.zeit } }

  // ---------- Positionen tauschen und auswechseln ----------
  S.tauschen = (p, r) => { if (!p || !r || p === r || p.t !== r.t || !p.i || !r.i) return false; [p.i, r.i] = [r.i, p.i]; [p.g, r.g] = [r.g, p.g]; for (const q of [p, r]) { q.lauf = q.kurz = null; q.rast = false; q.anT = 0 } melde('tausch', { p, r }); return true };
  S.auswechseln = (t, raus_, k) => { const p = M[t].find(q => q === raus_), n = S.bank[t][k]; if (!p || !n || S.wechselFrei[t] < 1) return false; S.wechselFrei[t]--; S.bank[t].splice(k, 1); const alt = { name: p.name, nr: p.nr }; p.name = n.name; p.nr = n.nr; p.w = n.w; p.aus = n.aus ?? 1; p.gelb = 0; p.neu = true; p.du = false; p.bilanz = { tore: 0, vor: 0, pass: 0, an: 0, schuss: 0, zwei: 0 }; melde('auswechslung', { t, p, alt }); return true };
  function kiWechsel() { for (const t of [0, 1]) { if (c.mensch && !t) continue; if (S.hz < 2 || !S.bank[t].length) continue; const m = S.minute().m; if (m < 58 + (S.wechselZ?.[t] || 0) * 9) continue; (S.wechselZ ??= [0, 0])[t]++; const p = M[t].filter(q => q.i && !q.du).sort((a, c_) => a.aus - c_.aus)[0], k = S.bank[t].findIndex(n => n.g === p?.g); if (p && k >= 0) S.auswechseln(t, p, k) } }

  // ---------- Steuerung der aktiven Figur ----------
  let stillT = 0;
  function selbst(p, dt) {
    const s = S.stick, hat = b.o === p, spr = S.sprint ? 1 : 0; p.eng = S.eng && hat;
    if (hat) { if (!p.i) return torwart(p, dt); p.halt += dt; const v = !s ? 0 : (spr && !p.eng ? eil(p, 1) : vTrab(p) * s.l) * T.spieler.ballTempo * (p.eng ? T.dribbling.eng : 1); if (p.akt && !p.akt.frei) return zumBall(p, dt, s); fuehren(p, dt, s ? s.x : 0, s ? s.z : 0, v, spr && s ? 1 : 0); S.du.m += Math.hypot(p.vx, p.vz) * dt; return }
    if (p.akt && ['steh', 'hart', 'graetsch'].includes(p.akt.art)) return;
    if (!b.o) { /* Der Ball kommt zu dir: Die Figur geht ihm entgegen, der Stick hilft mit und bestimmt den ersten Kontakt */ const lp = b.ziel === p && b.pass && !S.puffer && !p.akt, vl = Math.hypot(p.vx, p.vz), [t, x, z] = lp && b.pass.steil ? treffLauf(p, Math.sin(p.imLauf ?? p.ry), Math.cos(p.imLauf ?? p.ry)) : lp && vl > 3 && s && (s.x * p.vx + s.z * p.vz) / vl > .5 ? treffLauf(p, s.x, s.z) : treff(p, p.akt && !p.akt.frei || S.puffer?.f.art === 'schuss' ? 2.2 : 1.2), db_ = Math.hypot(b.x - p.x, b.z - p.z), mein = b.ziel === p || db_ < 3.2 || b.ziel == null && (!s || t < 1.8 && (x - p.x) * s.x + (z - p.z) * s.z > .1 * Math.hypot(x - p.x, z - p.z)); if (mein) { const d = Math.hypot(x - p.x, z - p.z), v = d > 1.2 || t < .5 ? eil(p, d / Math.max(.12, t) > vTrab(p) * .92 || spr ? 1 : .95) : vTrab(p); if (d < .25) return lenke(p, b.x - p.x, b.z - p.z, 2.2, dt); return lenke(p, x - p.x, z - p.z, Math.min(v, Math.max(2.6, d / Math.max(.1, t) * 1.05)), dt, 1.5) } }
    const O = b.o; if (O?.t && spr && s && dist(p, O) < 4.2 && (O.x - p.x) * s.x + (O.z - p.z) * s.z > .3 * dist(p, O)) { /* Sprint neben dem Gegner: enger Druck */ const f = elfKl(dist(p, O) / 9, .06, .4), X = b.x + O.vx * f, Z = b.z + O.vz * f; const l = Math.hypot(X - p.x, Z - p.z) || 1; lenke(p, (X - p.x) / l * .6 + s.x * .4, (Z - p.z) / l * .6 + s.z * .4, eil(p, 1), dt); if (Math.hypot(b.x - p.x, b.z - p.z) < 1 && (p.stich = (p.stich ?? 0) - dt) < 0) { p.stich = .5; starteTackle(p, 'steh') } return }
    if (s) { stillT = 0; return lenke(p, s.x, s.z, spr ? eil(p, 1) : vTrab(p) * s.l, dt) } stillT += dt; if (!p.i) return torwart(p, dt); if (O && O.t && stillT > .45) return stellen(p, dt, O, false, true); if (O && !O.t && stillT > .6) { const [x, z] = anbieten(p); return geh(p, x, z, vTrab(p), dt) } lenke(p, 0, 0, 0, dt);
  }

  // ---------- Ein Takt ----------
  S.schritt = () => {
    if (S.ende || S.pause) return; const dt = DT; S.zeit += dt; b.ox = b.x; b.oy = b.y; b.oz = b.z; for (const p of L) { p.ox = p.x; p.oz = p.z; p.sprintet = false; p.kopf = Math.max(0, (p.kopf || 0) - dt); p.bremst = Math.max(0, (p.bremst || 0) - dt); p.liegt = Math.max(0, (p.liegt || 0) - dt); p.faellt = Math.max(0, (p.faellt || 0) - dt) }
    if (S.elf) return elfmeter(dt);
    if (S.jubel > 0) { S.jubel -= dt; elfFlug(b, dt, T); netz(dt); jubeln(dt); if (S.jubel <= 0) { for (const p of L) p.jubelt = 0; setz('anstoss', 1 - S.jubelT, 0, 52.5); aufstellen() } return }
    if (S.ruhe) { S.unterT = (S.unterT || 0) + dt; ruht(dt); netz(dt); if (!S.ruhe) for (const p of L) p.mauer = 0; else gang(dt); return }
    // Uhr mit Nachspielzeit. Abpfiff erst, wenn kein Angriff mehr läuft
    S.uhr += dt; const H = hzDauer(); if (S.uhr >= H && !S.nach) { S.nach = (1 + Math.min(3, Math.floor(S.unter / 9))) * H / 45; melde('nachspiel', { min: Math.max(1, Math.round(S.nach / H * 45)) }) } if (S.nach && S.uhr >= H + S.nach) { const O = b.o, heiss = S.schuss || O && U(O) > 76 || !O && b.z && (b.z < 22 || b.z > 83) && Math.hypot(b.vx, b.vz) > 4; if (!heiss || S.uhr > H + S.nach + 9) return abpfiff() }
    if (vorteil && S.zeit > vorteil.bis) vorteil = null; if (b.pass) b.passT = { ...b.pass, z: b.passT?.von === b.pass.von && b.passT.zu === b.pass.zu ? b.passT.z : S.zeit };
    const O = b.o; S.stat[S.besitz].besitz += dt; if (O) { spur.push({ x: O.x, z: O.z, vx: elfMix(O.vx, O.wx || 0, .6), vz: elfMix(O.vz, O.wz || 0, .6), bx: b.x, bz: b.z }) } else spur.push({ x: b.x, z: b.z, vx: b.vx, vz: b.vz, bx: b.x, bz: b.z }); if (spur.length > 45) spur.shift(); if (!O && S.zeit - bahnT > .3) planen();
    if ((regieT -= dt) <= 0) { regieT = .25; if (O) { regie(); kurzKommen(O); zuordnen(1 - O.t); pr[1 - O.t].stufe = druckStufe(1 - O.t, O) } else { zuordnen(0); zuordnen(1) } kiWechsel(); if (O?.t && c.mensch) autoWechsel(dist(S.aktiv, O) > 15) }
    for (const p of L) { p.stun = Math.max(0, p.stun - dt); p.cd = Math.max(0, p.cd - dt); p.frisch = Math.max(0, p.frisch - dt); p.trick = Math.max(0, p.trick - dt); if (b.o !== p) { p.sohle = false; if (p.trick > 0 && p.trickArt !== 'lupfer') p.trick = 0 } if (p.lauf && S.zeit > p.lauf.bis) p.lauf = null; if (p.stun <= 0) p.taumelt = 0 }
    puffer();
    // Wer geht zum freien Ball? Je Mannschaft der Schnellste, dazu der angespielte Mitspieler
    let J = null, rang = null; if (!b.o) { J = [0, 1].map(t => { let e = [99, null, null]; const spaet = b.pass && b.pass.von.t !== t && b.seit < (T.ki.reaktion - T.ki.reaktionPlus * Q[t]) * T.ki.passReaktion; if (spaet) return e; for (const p of M[t]) { if (p.stun > .2 || !p.i && Math.hypot(b.x, b.z - gz(1 - t)) > 20) continue; const T_ = treff(p); let z = T_[0] - (b.ziel === p ? 1.1 : 0); if (z < e[0]) e = [z, p, T_] } return e }); if (c.mensch && S.besitz !== 0 | b.ziel == null && J[0][1] && J[0][1] !== S.aktiv && S.zeit - (S.wechselT ?? -9) > .5 && J[0][1].i) { const a = S.aktiv && M[0].includes(S.aktiv) ? treff(S.aktiv)[0] : 99; if (a > J[0][0] + .35) { S.aktiv = J[0][1]; S.wechselT = S.zeit } } }
    else { rang = new Map(); const E = M[1 - O.t].filter(p => p.i && p.stun <= 0 && !(mensch(p) && (S.stick || S.sprint))).map(p => [dist(p, O) + (105 - U(p) < U(O) - 1 ? 8 : 0) + (p.g === 1 && U(O) < 60 ? 9 : 0) - (p.r0 ? 1.5 : 0), p]).sort((a, c_) => a[0] - c_[0]); for (const e of E) e[1].r0 = false; if (E[0]) E[0][1].r0 = true; E.slice(0, 2).forEach((e, k) => rang.set(e[1], k)); if (!O.t === false && c.mensch && S.aktiv && !S.pressen && rang.get(E[0]?.[1]) === 0 && dist(S.aktiv, O) < 7 && S.stick) { rang.set(E[0][1], 1); if (E[1]) rang.delete(E[1][1]) } }
    for (const p of L.slice()) {
      if (S.ruhe || S.jubel > 0) break; aktion(p, dt); if (S.ruhe || S.jubel > 0) break; const a = p.akt;
      if (a && ['steh', 'hart', 'graetsch'].includes(a.art)) continue; if (p.stun > 0 && mensch(p) && p.i && !p.liegt && !p.faellt) { p.stun = Math.max(0, Math.min(p.stun, .34) - dt * .4); if (S.stick) lenke(p, S.stick.x, S.stick.z, vTrab(p) * .72, dt); continue }
      if (p.stun > 0) { const n = Math.exp(-7 * dt); p.vx *= n; p.vz *= n; if (b.o === p && p.stun > .3) { b.o = null; los() } continue }
      if (mensch(p)) { selbst(p, dt); continue } if (!p.i) { torwart(p, dt); if (b.o !== p && a && !a.frei && a.art === 'hecht') continue; continue }
      if (b.o === p) { p.halt += dt; denken(p, dt); continue }
      if (!b.o && J) { const j = J[p.t]; if (b.ziel === p) { const vl = Math.hypot(p.vx, p.vz), [, x, z] = b.pass?.steil ? treffLauf(p, Math.sin(p.imLauf ?? p.ry), Math.cos(p.imLauf ?? p.ry)) : vl > 4 && p.vz * vorn(p.t) > 2 && U(p) < 86 ? treffLauf(p, p.vx, p.vz) : treff(p, U(p) > 86 ? 2 : 1.1); geh(p, x, z, eil(p, 1), dt); if (U(p) > 84 && !p.akt) volleyKI(p); continue } if (j[1] === p) { geh(p, j[2][1], j[2][2], eil(p, 1), dt); if (p.t !== b.l1?.t && j[2][0] < .2 && !p.akt && Math.hypot(b.vx, b.vz) > 9 && zuf() < .02) starteTackle(p, 'steh'); continue } }
      if (p.lauf?.ziel2 && b.o) { /* hinterlaufen: erst neben den Ballführenden, dann vorbei */ const O = b.o, z = p.lauf.ziel2; if ((z.z - p.z) * vorn(p.t) < 11.5 || Math.hypot(p.lauf.x - p.x, p.lauf.z - p.z) < 2.5) { p.lauf.x = z.x; p.lauf.z = z.z; p.lauf.ziel2 = null } else p.lauf.z = O.z }
      if (p.lauf) { geh(p, p.lauf.x, p.lauf.z, eil(p, 1), dt); if (p.lauf.tief && imAbseits(p, abseitsLinie(p.t) - .35) && b.l1?.t === p.t && b.o) { /* wartet an der Abseitslinie */ const n = Math.exp(-9 * dt); p.vz *= n } continue }
      const besitz = b.o ? b.o.t : S.besitz; if (besitz !== p.t) { if (b.o) verteidige(p, dt, b.o, rang?.get(p) ?? 9); else { const [x, z] = platz(p), r = deckt[p.t].get(p); if (r) halte(p, elfMix(x, r.x, .6), elfMix(z, r.z - vorn(p.t) * 1.3, .6), .85, dt); else halte(p, x, z, .8, dt) } continue }
      if (p.kurz && b.o && b.o.t === p.t) { const d = Math.hypot(p.kurz.x - p.x, p.kurz.z - p.z), zugestellt = p.kurz.l < 0 || p.kurz.frei < 1.8; halte(p, p.kurz.x, p.kurz.z, d > 5 || d > 2 && zugestellt ? 1 : .95, dt, 1.1); continue }
      if (S.zeit > (p.anT || 0)) { p.anT = S.zeit + .4 + zuf() * .3; p.an = anbieten(p) } const [x, z] = p.an || platz(p), d = Math.hypot(x - p.x, z - p.z); halte(p, x, z, d > (p.g === 1 ? 8 : 12) || d > 4 && p.g > 1 && (p.t ? b.z : 105 - b.z) > 62 ? 1 : d > 5 ? .8 : .5, dt)
    }
    if (S.ruhe || S.jubel > 0) return; koerper(); ausdauer(dt); gang(dt);
    if (b.o) { const p = b.o; if (p.i || !p.haelt) { elfFlug(b, dt, T); if (p.i) { gedraenge(dt); if (b.o && raus(b.ox, b.oy, b.oz)) { b.o = null; return } } } } else if (freierBall(dt)) { if (S.jubel > 0 || S.ruhe) return }
    if (c.mensch && b.o && !b.o.t && b.o !== S.aktiv) S.aktiv = b.o;
  };
  /** Direktabnahme der KI bei Flanken und Rückpässen */
  function volleyKI(p) { const [t] = treff(p, 1.25); if (t > .16 || b.y > 1.3) return; const ch_ = chance(p.x, p.z, p.t); if (ch_ > .12 && zuf() < .25 + .3 * Q[p.t]) { const k = torw(1 - p.t); befehlAus(p, { art: 'schuss', sorte: 'normal', kraft: .4, zx: (k.x > 0 ? -1 : 1) * von(1.8, 3), zy: von(.2, 1.6) }) } }
  /** Gepufferter Befehl: wird direkt bei oder nach der Ballannahme ausgeführt */
  function puffer() { const q = S.puffer; if (!q) return; if (S.zeit > q.bis && !(b.ziel === S.aktiv && !b.o && S.zeit < q.bis + .5)) { S.puffer = null; return } const p = S.aktiv; if (b.o === p) { S.puffer = null; if (S.stick) { q.f.rx = S.stick.x; q.f.rz = S.stick.z } befehlAus(p, q.f); return } if (b.o || p.akt || p.stun > 0) return; const aus_ = q.f.art === 'schuss' ? q.f.sorte === 'power' ? .2 : T.schuss.ausholen : T.pass.ausholen, dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), an = (d - .7) / Math.max(2, -((b.vx - p.vx) * dx + (b.vz - p.vz) * dz) / (d || 1)); if (an < aus_ + .02 && d < 7 && b.y < 2.7) { S.puffer = null; if (S.stick) { q.f.rx = S.stick.x; q.f.rz = S.stick.z } if (q.f.sorte === 'power') q.f.sorte = 'normal'; befehlAus(p, q.f) } }
  /** Figuren laufen nicht ineinander. Stärkere drücken Schwächere weg */
  function gerangel(O, r) {
    if (!O.i || !r.i || O.sohle || r.akt || r.stun > 0) return; const dx = r.x - O.x, dz = r.z - O.z, d = Math.hypot(dx, dz) || 1, wv = Math.hypot(O.wx || 0, O.wz || 0); if (wv < 1.5) return; const vor = ((O.wx) * dx + (O.wz) * dz) / d / wv; if (vor < .2) return;
    // Zur Seite abrollen: Richtung nach dem Stick, bei genau frontalem Kontakt nach dem Ball
    let q = O.wx * dz - O.wz * dx; if (Math.abs(q) < .25 * wv * d) q = (b.x - O.x) * dz - (b.z - O.z) * dx; const sg = Math.sign(q) || 1, k = 3.4 * DT * (.8 + .5 * O.w.drib); O.x += dz / d * sg * k; O.z -= dx / d * sg * k; if (Math.hypot(b.x - O.x, b.z - O.z) < 1.2) { b.x += dz / d * sg * k; b.z -= dx / d * sg * k }
    if (S.zeit - (O.gerT || -9) > .3) O.ger = 0; O.gerT = S.zeit; O.ger = (O.ger || 0) + DT; if (O.ger < T.zweikampf.gerangel) return; O.ger = 0;
    const g = .5 + .55 * (.55 * O.w.phys + .45 * O.w.drib - .5 * r.w.phys - .5 * r.w.def) + (mensch(O) ? .1 - .16 * (Q[r.t] - .5) : 0); if (zuf() < g) { r.stun = .3 + .2 * zuf(); r.taumelt = 1; O.trickP = Math.max(O.trickP || 0, S.zeit + .55); O.tb = 0; melde('gerangel', { p: O }) } else if (Math.hypot(b.x - r.x, b.z - r.z) < 1.5) { O.stun = .6; b.o = null; S.stat[r.t].zwei++; r.bilanz.zwei++; besitzer(r); b.vx = r.vx * .5 + Math.sin(r.ry) * 1.5; b.vz = r.vz * .5 + Math.cos(r.ry) * 1.5; r.tb = .12; r.frisch = .75; melde('gewonnen', { p: r, wie: 'steh' }) } else r.cd = .3;
  }
  function koerper() { const R = T.spieler.radius * 2; for (const p of L) { p.x = elfKl(p.x + p.vx * DT, -37, 37); p.z = elfKl(p.z + p.vz * DT, -2.4, 107.4) } for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) { const p = L[i], r = L[k], dx = r.x - p.x, dz = r.z - p.z; if (Math.abs(dx) > R || Math.abs(dz) > R) continue; const d = Math.hypot(dx, dz); if (d >= R || d < 1e-4 || p.t !== r.t && (r.taumelt && S.zeit < (p.trickP || 0) || p.taumelt && S.zeit < (r.trickP || 0) || p.trick > 0 && p.trickArt === 'lupfer' || r.trick > 0 && r.trickArt === 'lupfer')) continue; const m = .5 + .5 * (r.w.phys - p.w.phys) * .8, e = R - d; if (p.t !== r.t && (p === b.o || r === b.o)) gerangel(p === b.o ? p : r, p === b.o ? r : p); p.x -= dx / d * e * m; p.z -= dz / d * e * m; r.x += dx / d * e * (1 - m); r.z += dz / d * e * (1 - m); if (p.t !== r.t && !p.sohle && !r.sohle) { const f = (p.vx - r.vx) * dx / d + (p.vz - r.vz) * dz / d; if (f > 1) { const s = f * .22; p.vx -= dx / d * s; p.vz -= dz / d * s; r.vx += dx / d * s; r.vz += dz / d * s } } } }
  function ausdauer(dt) { const f = 180 / (c.halbzeit || T.regeln.halbzeit); for (const p of L) { const v = Math.hypot(p.vx, p.vz); p.aus = elfKl(p.aus + (v > vSprint(p) * .8 ? -T.spieler.sprintKosten * (1.35 - .8 * (p.w.aus ?? .5)) : v < 2.6 ? T.spieler.erholung : -.0008) * dt * f, .08, 1) } }
  /** Blickrichtung */
  function gang(dt) { for (const p of L) { const v = Math.hypot(p.vx, p.vz), O = b.o; let w = p.ry, f = 13; if (p.akt?.art === 'hecht') continue; if (p.akt && (p.akt.art === 'graetsch' || p.akt.art === 'hart')) continue; if (p === O && p.seitK < .5 && v > 1) w = Math.atan2(p.vx, p.vz); else if (v > (O && O.t !== p.t && dist(p, O) < 6 || S.eng && p === O ? 4.6 : 1.1) && (p.i || v > 3.6)) w = Math.atan2(p.vx, p.vz); else { w = Math.atan2(b.x - p.x, b.z - p.z); f = 9 } if (p === O && p.haelt) continue; if (p === O && v < .8) { w = S.stick && mensch(p) ? Math.atan2(S.stick.x, S.stick.z) : p.ry } const dw = elfWinkel(w - p.ry), mx = (v > 2.5 || p === O ? 13 : 6.5) * dt; p.ry += Math.sign(dw) * Math.min(mx, Math.abs(dw) * Math.min(1, dt * f)) } }
  function jubeln(dt) { const e = S.liste[S.liste.length - 1], h = e.p || M[S.jubelT].find(p => p.i), X = (Math.sign(h.x) || 1) * 27, Z = zu(S.jubelT, 98); for (const p of L) { if (p.jubelt) { if (p === h) geh(p, X, Z, vTrab(p) * 1.1, dt); else geh(p, h.x + Math.sin(p.wa) * 1.7, h.z + Math.cos(p.wa) * 1.7, dist(p, h) > 35 ? vTrab(p) * .5 : vTrab(p) * 1.15, dt) } else lenke(p, p.vx, p.vz, Math.min(1.2, Math.hypot(p.vx, p.vz)), dt) } koerper(); gang(dt); for (const p of L) if (Math.hypot(p.vx, p.vz) > .8) p.ry += elfWinkel(Math.atan2(p.vx, p.vz) - p.ry) * .2 }

  // ---------- Halbzeiten, Verlängerung, Elfmeterschießen ----------
  function abpfiff() {
    S.nach = 0; S.unter = 0; vorteil = null; const gleich = S.tore[0] + (c.vorsprung || 0) === S.tore[1]; for (const p of L) p.aus = Math.min(1, p.aus + (S.hz === 1 ? .18 : .1));
    if (S.hz === 1) { S.hz = 2; S.uhr = 0; melde('halbzeit'); setz('anstoss', 1, 0, 52.5); return aufstellen() } if (S.hz === 2) { if (!c.pokal || !gleich) return fertig(); S.hz = 3; S.uhr = 0; melde('verlaengerung'); setz('anstoss', 0, 0, 52.5); return aufstellen() } if (S.hz === 3) { S.hz = 4; S.uhr = 0; melde('halbzeit', { v: 1 }); setz('anstoss', 1, 0, 52.5); return aufstellen() }
    if (!gleich) return fertig(); S.elf = { t: 0, n: [0, 0], tor: [0, 0], folge: [[], []], z: 0, phase: 'neu' }; melde('elfmeterschiessen');
  }
  function elfmeter(dt) {
    const e = S.elf; if (e.phase === 'neu') { const A = M[e.t].filter(p => p.i).sort((p, q) => (q.w.elfer ?? q.w.schuss) - (p.w.elfer ?? p.w.schuss)), n = A[e.n[e.t] % A.length]; setz('elfer', e.t, 0, zu(e.t, 94)); S.ruhe.n = n; if (!e.t && c.mensch) S.aktiv = n; aufstellen(); e.phase = 'warten'; e.drin = false; e.z = 0; return }
    if (e.phase === 'warten') { ruht(dt); gang(dt); if (!S.ruhe) e.phase = 'flug'; return }
    e.z += dt; const k = torw(1 - e.t); for (const p of L) { p.cd = Math.max(0, p.cd - dt); p.stun = Math.max(0, p.stun - dt); aktion(p, dt); if (p === k) torwart(p, dt); else lenke(p, 0, 0, 0, dt); p.x += p.vx * dt; p.z += p.vz * dt } const s = S.schuss, x0 = b.x, y0 = b.y, z0 = b.z; if (b.o) b.o = b.o === k ? k : null; if (!b.o) { elfFlug(b, dt, T); if (!e.drin && !e.vorbei) { pfosten(gz(e.t), x0, y0, z0); if (s && k.cd <= 0 && parade(k, x0, y0, z0)) e.vorbei = true; else if (b.z < -.11 || b.z > 105.11) { if (Math.abs(b.x) < TB && b.y < TH) tor(e.t); else e.vorbei = true } } netz(dt) }
    if (e.z > (e.drin ? 2 : 1.7)) { e.folge[e.t].push(e.drin ? 1 : 0); e.n[e.t]++; if (e.drin) e.tor[e.t]++; melde('elferstand', { t: e.t, drin: e.drin }); const [a, c_] = e.tor, [na, nc] = e.n, ra = Math.max(0, 5 - na), rc = Math.max(0, 5 - nc); e.vorbei = false; S.schuss = null; if (na >= 5 && nc >= 5 ? na === nc && a !== c_ : a > c_ + rc || c_ > a + ra) { S.elfSieger = a > c_ ? 0 : 1; return fertig() } e.t = 1 - e.t; e.phase = 'neu' }
  }
  function fertig() { S.ende = true; melde('ende') }
  /** Spielernoten 1 (stark) bis 6 */
  S.note = p => elfKl(3.6 - p.bilanz.tore * .8 - p.bilanz.vor * .5 - p.bilanz.zwei * .07 - (p.bilanz.pass ? (p.bilanz.an / p.bilanz.pass - .7) * 1.4 : 0) - (p.i ? 0 : (S.stat[p.t].parade - S.tore[1 - p.t]) * .18) - (S.tore[p.t] - S.tore[1 - p.t]) * .15, 1, 6);
  S.M = t => M[t]; S.abseitsLinie = abseitsLinie; S.kontrolle = p => mensch(p); S.vorteil = () => vorteil;
  if (c.duPos > 0 && c.duPos < 11) { const d = M[0].find(p => p.du), r = M[0].find(p => p.i === c.duPos); if (d && r && d !== r) S.tauschen(d, r); S.ereignisse.length = 0 }
  S.aktiv = M[0].find(p => p.i === 9) || M[0][0]; setz('anstoss', c.anstoss ?? 0, 0, 52.5); aufstellen(); void team; return S;
}
if (typeof module !== 'undefined') { const t = require('./elf_tuning.js'); globalThis.ELF_TUNE ??= t.ELF_TUNE; module.exports = { elfSim, elfFlug, ELF_TOR, ELF_AUFSTELLUNG } }
