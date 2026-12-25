// ---------- „Liebe machen“: Die Figur blendet sich angezogen über dem Ergebnistext ein und reagiert nur mit dem Gesicht ----------
// Hier wird nichts gewürfelt und kein Text geändert. Das Spiel verbucht sein Ergebnis wie immer, diese Datei liest es nur mit.
let LIEBE = null;
/** Alle Beteiligten mindestens 18 */
const alleErwachsen = (...L) => L.every(o => o && Number.isFinite(o.alter) && o.alter >= 18);
const merkeErgebnis = (r, fest) => { if (LIEBE && !LIEBE.gezeigt && (fest || !LIEBE.r)) LIEBE.r = r };
/** Mitlesen, was verbucht wird: höchstens 0 = Abfuhr, 5 = nur kuscheln, 9 = gelungen */
const nachtWahlF = nachtWahl; nachtWahl = function (n) { if (!alleErwachsen(s, n?.p)) return meld(n?.p?.name || 'Liebe machen', 'Nur unter Erwachsenen.', [], false);
  if (!n.lf) { const gib_ = n.gib, L = { k: n.k, r: null, gezeigt: 0 }; n = { ...n, lf: L, gib: d => { if (LIEBE === L) merkeErgebnis(d <= 0 ? 'schlecht' : d >= 9 ? 'gut' : 'mittel'); return gib_(d) } } } LIEBE = n.lf; return nachtWahlF(n) };
const bettBruchF = bettBruch; bettBruch = function (n, o, r) { merkeErgebnis('panne', 1); return bettBruchF(n, o, r) };
const erwischtF = erwischt; erwischt = function (n, o, r) { merkeErgebnis('panne', 1); return erwischtF(n, o, r) };
/** Zufallsereignis einordnen: peinlich = Panne, schön = gut, sonst mittel */
const ereignisArt = e => { const W = Array.isArray(e[3]) ? e[3].flatMap(q => q.slice(2).filter(w => w && typeof w === 'object')) : [e[3]], m = f => Math.max(0, ...W.map(w => w?.[f] || 0)); return m('pein') >= 4 ? 'panne' : m('n') >= 5 || m('g') >= 6 ? 'gut' : 'mittel' };
const zeigEreignisF = zeigEreignis; zeigEreignis = function (e, n, o, r) { merkeErgebnis(ereignisArt(e), 1); return zeigEreignisF(e, n, o, r) };
/** Sobald das Ergebnisfenster offen ist, kommt die Figur dazu. Danach keine zweite, auch nicht in Folgefenstern */
const fensterF = fenster; fenster = function (t, h, zu = true) { D().classList.remove('lfeng', 'lfquer'); fensterF(t, h, zu); const L = LIEBE; if (L && L.r !== null && !L.gezeigt) { L.gezeigt = 1; LIEBE = null; try { liebesFigur(L.k, L.r) } catch (e) { console.warn('Liebesfigur', e); $('#lf')?.remove() } } };

// ---------- Mimik ----------
const LRUHE = { zu: 0, laecheln: .35, offen: 0, brauehoch: 0, 'augen+': 0, 'lippen-': 0, 'mund-': 0, 'mund+': 0, streng: 0, 'brauehoch:L': 0, 'laecheln:R': 0, rot: 0, blickX: 0, blickY: 0, glanz: 0, herz: 0, tropfen: 0 };
const GESICHT = {
  verliebt: { laecheln: 1.3, brauehoch: .7, streng: -1.5, zu: .12, rot: .6, glanz: .5, herz: .5 },
  normal: { laecheln: 1.3, brauehoch: .4, streng: -.9, rot: .35, glanz: .3, herz: .25 },
  gut1: { offen: 1.15, laecheln: 1.2, brauehoch: 1.2, streng: -1.7, 'augen+': 2.2, zu: -.3, rot: .7, glanz: 1, herz: 1 },
  gut2: { offen: .7, laecheln: 1.75, 'mund+': 1.1, brauehoch: .9, streng: -1.5, 'augen+': .8, rot: .8, glanz: .9, herz: 1 },
  mittel: { 'laecheln:R': 1.9, 'mund+': .5, 'brauehoch:L': 2.6, streng: -.6, blickX: -.1, rot: .25, glanz: .2 },
  schlecht: { 'lippen-': 2.2, 'mund-': .4, laecheln: -.5, streng: -2.4, brauehoch: .5, 'augen+': .8, blickX: .27, blickY: .1, rot: 1, tropfen: 1 },
  panne1: { offen: 1.4, 'augen+': 2.8, zu: -.5, brauehoch: 1.6, streng: -2.2, 'mund-': .5, rot: .3 },
  panne2: { laecheln: 1.75, 'mund+': 1.3, offen: .2, streng: -2.3, brauehoch: .6, 'augen+': .6, blickX: .2, rot: 1, tropfen: 1 } };
/** Welches Gesicht zu welcher Sekunde. Erst kurz verliebt, dann passend zum Ergebnis */
const mimikZu = (r, t) => t < 1.7 ? 'verliebt' : r === 'gut' ? t < 2.9 ? 'gut1' : 'gut2' : r === 'mittel' ? 'mittel' : r === 'schlecht' ? 'schlecht' : r === 'panne' ? t < 3.2 ? 'panne1' : 'panne2' : 'normal';

// ---------- Herzen und Schweißtropfen ----------
function herzBau(f) { const P = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832; P.push([Math.sin(a) ** 3 * .95, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17]) } const X = [0, .05, .24, 0, .05, -.24], N = [0, 0, 1, 0, 0, -1], I = []; for (const [x, y] of P) { X.push(x, y, 0); N.push(x * .8, y * .8, .5) } for (let i = 0; i < 26; i++) { const a = 2 + i, b = 2 + (i + 1) % 26; I.push(0, b, a, 1, a, b) } const g = new DREI.BufferGeometry(); g.setAttribute('position', new DREI.BufferAttribute(new Float32Array(X), 3)); g.setAttribute('normal', new DREI.BufferAttribute(new Float32Array(N), 3)); g.setIndex(I); const m = new DREI.Mesh(g, new DREI.MeshStandardMaterial({ color: f, emissive: f, emissiveIntensity: .55, roughness: .4, side: 2 })); m.castShadow = false; return m }
function zutaten(r) { const BG = r.G.userData.BG, G = new DREI.Group(), H = Array.from({ length: 9 }, (_, i) => { const m = herzBau(['#ff4f7d', '#ff7fa6', '#e8325f'][i % 3]); m.scale.setScalar(.001); G.add(m); return { m, u: i / 9, s: i % 2 ? 1 : -1, x: .2 + (i * 37 % 10) / 10 } }), T = gruppe(ball(.17, '#7cc4f2', 0, 0, 0, .19, .14, { rau: .1 }), rund(.005, .15, .32, '#7cc4f2', 0, .24, 0, { rau: .1 })), L = SEI.map(() => ball(.05, '#ffffff', 0, 0, 0, .05, .03, { rau: .1 })); T.traverse(m => { m.castShadow = false }); for (const m of L) { m.castShadow = false; m.material.emissive?.set('#ffffff'); G.add(m) } G.add(T); BG.add(G); return { G, H, T, L } }

// ---------- Einblenden ----------
/** Immer angezogen: Statt Bademode, Unterwäsche oder Uniform trägt die Figur hier Alltagskleidung */
const liebesKleid = k => { const o = kleid3(k); if (!o.kra && !o.u && !o.pr && !OUTFIT[k.outfit]?.bad && !(k.ob !== '' && OBER[k.ob]?.bad) && !(k.un !== '' && UNTER[k.un]?.bad)) return k; return { ...k, outfit: Math.max(0, OUTFIT.findIndex(q => q.n === 'Jeans und weißes T-Shirt')), ob: '', un: '', um: 0, sch: '' } };
function liebesFigur(k, r) {
  const d = D(), di = d.querySelector('.di'); if (!di || !d.open || !k || k.jung != null || !anfang3() || !AVA) return; s.lfnah ??= 1; d.querySelector('#lf')?.remove(); d.classList.remove('lfeng', 'lfquer');
  const B = document.createElement('div'); B.id = 'lf'; B.className = 'portrait liebesfigur'; B.innerHTML = '<canvas role=img aria-label="Figur"></canvas><button type=button class=lfnah></button>'; di.prepend(B); const c = B.firstElementChild;
  // Höhe so wählen, dass Text und Knöpfe ohne Scrollen sichtbar bleiben
  const frei = () => { B.style.height = '0px'; const m = parseFloat(getComputedStyle(d).maxHeight) || innerHeight * .9; return m - [...d.children].reduce((a, e) => a + (e === di ? di.scrollHeight : e.offsetHeight), 0) - 6 };
  let h = frei(); if (h < 150) { d.classList.add('lfeng'); h = frei() } if (h < 130 && innerWidth > innerHeight) { d.classList.add('lfquer'); h = di.clientHeight - 32 }
  h = Math.round(Math.max(170, Math.min(430, innerHeight * .56, h))); B.style.height = h + 'px'; const b = B.clientWidth || 330; c.style.cssText = `width:100%;height:${h}px`; c.width = Math.round(b * Math.min(2, DP())); c.height = Math.round(h * Math.min(2, DP()));
  const los_ = () => { if (!B.isConnected) return; try { liebesLos(B, c, k, r) } catch (e) { console.warn('Liebesfigur', e); B.remove() } }; requestAnimationFrame(() => requestAnimationFrame(los_)) }
function liebesLos(B, c, k0, r) {
  let G; MEHR = LFORM; try { G = baueLeb({ ...liebesKleid(k0), zst: {} }, null) } finally { MEHR = [] } const rig = G.userData.rig; if (!rig) { weg3(G); B.remove(); return }
  const u = G.userData, st = neuerZustand(0), M = { ...LRUHE }, Z = zutaten(rig); st.t = 0; st.stumm = 1; st.sperr = 1; st.test = { prom: 0, satt: 0, laune: 60, muede: 0 }; let t = 0, wackel = 0;
  // Kamera: ganze Figur von vorn, oben und unten mit Luft, breit genug für jede Körperform und die Herzen
  // Der Knopf wechselt zu „Brust bis Gesicht“. Die Wahl bleibt im Spielstand (s.lfnah) und gilt auch beim nächsten Mal
  const oben = u.hoch + .22, unten = u.kopfY - 1.3, GANZ = [u.hoch + 1.15, u.hoch / 2 + .1, Math.max(u.weite || 4.5, 5.2) + .5], NAH = [oben - unten, (oben + unten) / 2, 2.1], kn = B.querySelector('.lfnah'); let nah = s.lfnah ? 1 : 0;
  const kamera = () => { const w = ss(0, 1, nah);[u.hoehe, u.mitte, u.breit] = GANZ.map((v, i) => v + (NAH[i] - v) * w) }, schild = () => { kn.textContent = s.lfnah ? 'Ganze Figur' : 'Gesicht'; kn.setAttribute('aria-label', s.lfnah ? 'Ganze Figur zeigen' : 'Nur Gesicht zeigen') };
  kn.onclick = () => { s.lfnah = s.lfnah ? 0 : 1; schild(); speicher() }; schild(); kamera(); u.kamHoch = 0;
  const l = { c, G, st, a: { k: {}, wer: 0 }, d: 0, v: 0, blick: 0, zb: 0, neu: 1, zug: 0, frei: 1 };
  // Körper: aufrecht, Arme hängen, sonst nichts
  st.eigen = T0 => { const T = neueHaltung(); for (let i = 0; i < 2; i++) { T.arm[i].p = rig.haeng[i].slice(); T.arm[i].f = rig.hand[i].f.slice(); T.arm[i].n = rig.hand[i].n.slice(); T.arm[i].pol = [SEI[i] * .55, 0, -1]; T.arm[i].cu = .34 } T.b[1] = -.05; T.schnell = 9; return T };
  st.gesicht = (q, st_, r_, dt) => { const Ziel = { ...LRUHE, ...GESICHT[mimikZu(r, t)] }, k = 1 - Math.exp(-dt * 7.5); for (const n in M) M[n] += (Ziel[n] - M[n]) * k; const leben = Math.sin(t * 2.1) * .06, lach = r === 'gut' && t > 2.9 ? .13 * Math.sin(t * 6.5) : 0;
    q.au = [M.blickX, M.blickY + leben * .4]; q.ge = q.ge.slice(); q.ge[4] = M.rot; const li = st_.lid > 0 && !(r === 'panne' && t > 1.6 && t < 3.3) ? Math.sin(st_.lid * Math.PI) ** .6 : 0; r_.infl['bauch+'] = 0; r_.infl.zu = Math.min(1, Math.max(M.zu, li)); for (const n of ['laecheln', 'offen', 'brauehoch', ...LFORM]) r_.infl[n] = M[n]; r_.infl.offen += lach * .6; r_.infl.laecheln += lach * .5 + leben;
    // Kopfpunkt für Herzen, Tropfen und Augenglanz
    const kopf_ = p => anKn(r_.B[4], r_.J[4], p), au = r_.au; Z.H.forEach((h, i) => { h.u += dt * (.27 + .03 * (i % 3)); if (h.u >= 1) h.u -= 1; const an = i < 9 * M.herz - .4 ? 1 : 0; h.an = (h.an || 0) + (an - (h.an || 0)) * Math.min(1, dt * 5); const g = h.an * Math.min(ss(0, .16, h.u), ss(1, .7, h.u)) * (.3 + .17 * (i % 3)); h.m.scale.setScalar(Math.max(.001, g * (1 - .35 * nah))); h.m.position.set(h.s * (1.75 - .4 * nah + h.x * (1 - .75 * nah) + .22 * Math.sin(t * 2 + i)), au[1] - 1.15 + h.u * 2.7, .5); h.m.rotation.set(0, .5 * Math.sin(t * 1.7 + i), h.s * -.18) });
    const tr = M.tropfen, f = (t * .42) % 1; Z.T.scale.setScalar(Math.max(.001, tr * ss(0, .12, f) * ss(1, .85, f) * (1.15 - .4 * nah))); Z.T.position.set(...kopf_([.93, au[1] + .75 - f * 1.05, au[2] - .1])); Z.L.forEach((m, i) => { const an = M.glanz * (1 - r_.infl.zu * .9); m.scale.setScalar(Math.max(.001, .042 * (1 - .42 * nah) * an * (1 + .25 * Math.sin(t * 5 + i)))); m.position.set(...kopf_([SEI[i] * au[0] + .06, au[1] + .07, au[2] + .055])) }) };
  l.szene = dt => { t += dt; const zu_ = s.lfnah ? 1 : 0; if (nah !== zu_) { nah = ruhig ? zu_ : nah + Math.sign(zu_ - nah) * Math.min(Math.abs(zu_ - nah), dt / .45); kamera() } if (!D().open || !B.isConnected) { B.remove(); c.remove(); return } if (r === 'panne' && !wackel && t > 1.75) { wackel = 1; if (!ruhig) B.classList.add('wackeln') } };
  // Erstes Bild fertig zeichnen, erst dann aufploppen: so ruckelt nichts
  rigSchritt(l, rig, st, .016); male3(c, G, { dreh: 0 }); LEB.add(l); c._leb = l; B.classList.add('da'); if (!lebU) lebU = requestAnimationFrame(takt3) }
