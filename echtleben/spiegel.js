// ---------- „Gesichtsausdrücke“ vor dem Spiegel: eine Figur, auf Knopfdruck ein Alltagsgesicht ----------
// Unter „Mein Körper“ siehst du nur dich, bei der Person an deiner Seite nur sie. Umschalten zwischen ganzer Figur und Gesicht (s.spnah).
// Zeiten in Sekunden seit Beginn des Ausdrucks (Dauer SPD, mit neu() eigener Ablauf und eigene Dauer). kopf: [nicken, drehen, neigen]
const SPD = 3.4, glocke = (t, a, b, c, d) => ss(a, b, t) * ss(d, c, t);
const SPIEGEL = [
  { n: 'Gähnen', d: 'Du gähnst mit weit offenem Mund', p: N => `${N} gähnt mit weit offenem Mund`, f: t => { const e = glocke(t, .2, 1.2, 2.1, 2.9); return { offen: 1.5 * e, zu: .7 * e, brauehoch: .9 * e, laecheln: -.5 * e, kopf: [0, 0, .14 * e] } } },
  { n: 'Niesen', d: 'Du musst niesen. Ha… ha… tschi!', p: N => `${N} muss niesen. Ha… ha… tschi!`, f: t => { const a = glocke(t, .2, 1, 1.35, 1.5), z = glocke(t, 1.42, 1.55, 1.8, 2.3); return { offen: .55 * a + .7 * z, brauehoch: 1.3 * a, zu: .5 * a + z, laecheln: -.45 * (a + z), 'lippen-': .8 * z, streng: .6 * z, kopf: [-.1 * a + .5 * z, 0, 0], schnell: 1 } } },
  { n: 'Saure Zitrone', d: 'Du beißt in eine Zitrone', p: N => `${N} beißt in eine Zitrone`, f: t => { const e = glocke(t, .5, .8, 2.2, 2.9); return { zu: e, 'lippen-': 2.4 * e, laecheln: -.6 * e, 'laecheln:R': 1.4 * e, streng: .7 * e, kopf: [.12 * e, .2 * Math.sin(t * 17) * glocke(t, .9, 1.1, 1.8, 2.2), .12 * e], schnell: 1 } } },
  { n: 'Schwerer Koffer', d: 'Du hebst einen viel zu schweren Koffer', p: N => `${N} hebt einen viel zu schweren Koffer`, f: t => { const e = glocke(t, .3, .9, 2.3, 2.8), z = Math.sin(t * 38) * .02 * e; return { 'lippen-': 1.9 * e, 'mund-': .7 * e, 'augen+': 2 * e, laecheln: -.4 * e, brauehoch: .5 * e, rot: .8 * e, kopf: [.1 * e + z, 0, z], druck: e } } },
  { n: 'Lachanfall', d: 'Du bekommst einen Lachanfall', p: N => `${N} bekommt einen Lachanfall`, f: t => { const e = glocke(t, .2, .6, 2.6, 3.2), h = Math.sin(t * 15) * e; return { laecheln: .85 * e, 'mund+': .7 * e, offen: (.75 + .2 * Math.sin(t * 15)) * e, brauehoch: .9 * e, streng: -1.6 * e, zu: .5 * e, rot: .6 * e, kopf: [.06 * h, 0, .08 * Math.sin(t * 4) * e], lach: h, schnell: 1 } } },
  { n: 'Erschrecken', d: 'Eine Spinne! Du erschrickst', p: N => `Eine Spinne! ${N} erschrickt`, f: t => { const e = glocke(t, .3, .42, 1.6, 2.6); return { 'augen+': 2.8 * e, offen: .8 * e, brauehoch: 1.6 * e, streng: -1.5 * e, laecheln: -.5 * e, kopf: [-.06 * e, 0, 0], schnell: 1 } } },
  { n: 'Schmollen', d: 'Du schmollst, weil der Pudding alle ist', p: N => `${N} schmollt, weil der Pudding alle ist`, f: t => { const e = glocke(t, .2, .8, 2.5, 3.1); return { 'lippen-': 1.4 * e, 'mund-': .8 * e, laecheln: -1 * e, streng: .9 * e, kopf: [.12 * e, .16 * e, 0] } } },
  { n: 'Gerührt sein', d: 'Du liest einen lieben Brief und bist gerührt', p: N => `${N} liest einen lieben Brief und ist gerührt`, f: t => { const e = glocke(t, .2, 1, 2.6, 3.2); return { brauehoch: 1.1 * e, streng: -1.9 * e, 'lippen-': .7 * e, laecheln: .25 * e, rot: .4 * e, kopf: [.05 * e, 0, .12 * e] } } }];
const SPSATZ = ['Kein Gesicht ist peinlich. Es macht einfach, was es will.', 'Komisch aussehen darf jeder. Du auch.', 'Niemand sieht immer aus wie auf einem Foto.'];

/** Formen vor dem Spiegel. Eigene Formen aus massage.js kommen dort dazu */
const LFORM = ['augen+', 'lippen-', 'mund-', 'mund+', 'streng', 'brauehoch:L', 'laecheln:R'];
const SPFORM = [...LFORM];
/** Ausdrücke mit erw gibt es nur für Erwachsene nach der Schulzeit */
const spListe = pa => SPIEGEL.map((g, i) => [g, i]).filter(([g]) => !g.erw || g.erw(pa));

/** pa: Person an deiner Seite oder null für dich selbst */
function spiegelAuf(pa, zurueck) {
  const N = pa ? vorP(pa) : 'Du', h = Math.round(Math.max(220, Math.min(400, innerHeight * .44)));
  fenster(pa ? `${N} vor dem Spiegel` : 'Du vor dem Spiegel', `<div class="portrait spiegel" id=spb style="height:${h}px"><canvas role=img aria-label="${esc(N)} vor dem Spiegel" style="width:100%;height:${h}px"></canvas><button type=button class=spnah id=spn></button></div><p id=spt aria-live=polite>${pa ? `Was soll ${esc(N)} machen?` : 'Was willst du machen?'}</p><div class=spk>${spListe(pa).map(([g, i]) => `<button class=o data-sp=${i} aria-pressed=false>${esc(g.n)}</button>`).join('')}</div><button class="o h" id=spw>Zurück</button>`, false);
  $('#spw').onclick = zurueck; const S = { t: 0, g: null, nah: s.spnah ? 1 : 0 }, schild = () => { $('#spn').textContent = s.spnah ? 'Ganze Figur' : 'Gesicht' }; schild(); $('#spn').onclick = () => { s.spnah = s.spnah ? 0 : 1; schild(); speicher() };
  const druck = i => D().querySelectorAll('[data-sp]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.sp === i)); S.fertig = () => { druck(-1); if ($('#spt')) $('#spt').textContent = frischT('spiegel', SPSATZ) };
  D().querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { const i = +b.dataset.sp, g = SPIEGEL[i]; if (S.g === g && g.stopp) return g.stopp(S.p, S.t); S.g?.ende?.(S); S.g = g; S.t = 0; S.p = g.neu?.(); druck(i); $('#spt').textContent = (pa ? g.p(N) : g.d).replace(/([^!])$/, '$1.'); if (!s.getan.spiegel) { s.getan.spiegel = 1; wirke({ g: 3 }); if (s.pein) s.pein = Math.max(0, s.pein - 6); speicher() } });
  let ok = false; try { ok = spiegelLos($('#spb'), pa, S) } catch (e) { console.warn('Spiegel', e) } if (!ok) $('#spb')?.remove() }

/** S: { t, g: Ausdruck, p: Plan, nah, fertig }. Zusätzlich möglich: k = fester Körper, nur = immer Gesicht, eng = etwas näher, halt = Zeit steht */
function spiegelLos(B, pa, S) {
  if (!anfang3() || !AVA) return false; const c = B.firstElementChild; c.width = Math.round((B.clientWidth || 340) * Math.min(2, DP())); c.height = Math.round(B.clientHeight * Math.min(2, DP()));
  let G; MEHR = SPFORM; try { const k = S.k || (pa ? partnerK(pa).k : ich()); G = baueLeb({ ...k, an: { ...k.an, tarn: 0 } }, null) } finally { MEHR = [] } const r = G.userData.rig; if (!r) { weg3(G); return false }
  const u = G.userData, st = neuerZustand(0), M = {}, amp = ruhig ? .6 : 1; for (const n of ['zu', 'laecheln', 'offen', 'brauehoch', ...SPFORM, 'rot', 'lach', 'druck', 'schulter', 'k0', 'k1', 'k2']) M[n] = 0; Object.assign(st, { stumm: 1, sperr: 1, naechste: 99 }); st.test = { prom: 0, satt: 0, laune: 70, muede: 0 };
  // Kamera gleitet zwischen ganzer Figur und Gesicht
  const oben = u.hoch + .3, unten = u.kopfY - 1.15, GANZ = [u.hoch + .8, u.hoch / 2 + .05, (u.weite || 4.5) + .3], NAH = S.eng ? [(oben - unten) * .9, unten + (oben - unten) * .5, 1.8] : [oben - unten, (oben + unten) / 2, 2], kamera = () => { const w = ss(0, 1, S.nah);[u.hoehe, u.mitte, u.breit] = GANZ.map((v, i) => v + (NAH[i] - v) * w); u.kamHoch = 0 }; kamera();
  let t = 0; st.extra = T => { T.ko[0] += M.k0; T.ko[1] += M.k1; T.ko[2] += M.k2; T.w2[0] += .09 * M.druck + .03 * M.lach; for (const q of T.arm) q.cl[0] += M.schulter; const w = S.g?.neu && S.g.f(S.t, S.p).strecken; if (w != null) AKT.strecken.f(T, w, null, r); T.schnell = 11; S.g?.haltung?.(T, S, r) };
  st.gesicht = (q, st_, r_, dt) => { const W = S.g ? S.g.f(S.t, S.p) : {}, Z = { laecheln: .55, brauehoch: .15 }; for (const n in W) if (n in M) Z[n] = n === 'laecheln' ? .55 + W[n] : W[n]; const [a, b, d] = W.kopf || [0, 0, 0]; st_.bebenZ = W.beben || 0; Object.assign(Z, { k0: a * amp, k1: b * amp, k2: d * amp });
    const f = 1 - Math.exp(-dt * (W.schnell ? 22 : 9)); for (const n in M) M[n] += ((Z[n] || 0) - M[n]) * f; if (S.g?.neu) { st_.lid = 0; st_.lidT = 1.2 } const li = st_.lid > 0 && !S.g ? Math.sin(st_.lid * Math.PI) ** .6 : 0; q.au = [0, 0]; q.ge = q.ge.slice(); q.ge[4] = M.rot; r_.infl['bauch+'] = 0; for (const n of ['laecheln', 'offen', 'brauehoch', ...SPFORM]) r_.infl[n] = M[n]; r_.infl.laecheln += .04 * Math.sin(t * 1.9); r_.infl.zu = Math.min(1, Math.max(M.zu, li)) };
  const l = { c, G, st, a: { k: {}, wer: 0 }, d: 0, v: 0, blick: 0, zb: 0, neu: 1, zug: 0, frei: 1 };
  l.szene = dt => { t += dt; if (S.g && !S.halt) { S.t += dt; if (S.t >= (S.p?.dauer ?? SPD)) { S.g.ende?.(S); S.g = null; S.fertig() } } S.immer?.(l, r, dt); S.g?.bild?.(l, r, S, dt); const z = S.nur || s?.spnah ? 1 : 0; if (S.nah !== z) { S.nah = ruhig ? z : S.nah + Math.sign(z - S.nah) * Math.min(Math.abs(z - S.nah), dt / .45); kamera() } };
  rigSchritt(l, r, st, .016); male3(c, G, { dreh: 0 }); S.l = l; S.M = M; LEB.add(l); c._leb = l; if (!lebU) lebU = requestAnimationFrame(takt3); return true }

// ---------- Einträge: „Mein Körper“ zeigt nur dich, das Partner-Menü nur die andere Person ----------
SYM.unshift([/^Gesichtsausdrücke/, '🤪']);
const spKnopf = (pa, zurueck) => { const p = D().querySelector('.di .portrait'); if (!p || $('#spa')) return; p.insertAdjacentHTML('afterend', '<button class=o id=spa><i class=sy>🤪</i><span class=tx><b>Gesichtsausdrücke</b><small>Vor dem Spiegel ausprobieren</small></span><i class=pk>•••</i></button>'); $('#spa').onclick = () => spiegelAuf(pa, zurueck) };
const mKoerperSp = mKoerper; mKoerper = function () { mKoerperSp(); if (s.alter >= 18) spKnopf(null, mKoerper) };
const mPartnerKSp = mPartnerK; mPartnerK = function (pa) { mPartnerKSp(pa); spKnopf(pa, () => mPartnerK(pa)) };
const partnerAktionenSp = partnerAktionen; partnerAktionen = function (pa, x, k, mach) { const l = partnerAktionenSp(pa, x, k, mach), i = l.findIndex(q => /^Zusammen betrinken/.test(q[0])); l.splice(i < 0 ? 0 : i, 0, ['Gesichtsausdrücke', `Vor dem Spiegel. Nur ${vorP(pa)}, du suchst das Gesicht aus`, () => spiegelAuf(pa, () => mPerson(pa)), s.haft > 0]); return l };
