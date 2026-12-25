// ---------- Gesichtsausdruck „Wohlgefühl“: ankommen, ruhig atmen, gähnen, strecken, lächeln. Wie nach einem warmen Bad ----------
// Zeiten in Sekunden. Anteile 0 bis 1, 1 = 100 %
const WOHL = {
  // Ablauf, zusammen etwa 30 s: ankommen, 4 ruhige Atemzüge, „Mmh“, Gähnen mit Strecken, Seufzer, Ausklang
  ankommen: 5, atemAuf: 1.1, atemZu: 1.4, zufall: .1, mmh: 2.5, gaehnen: 5, seufzer: 2.5, ausklang: 5, abbruch: .9,
  mund: [.12, .18, .24, .30],                     // ein Wert je Atemzug
  mundGaehnen: .85, mundSeufzer: .30,
  lidHalb: .45, lidAusklang: .70,                 // Lider offen: im Wechsel mit ganz zu, im Ausklang
  laecheln: [.15, .50],                           // Ankommen, Ausklang
  lippen: 1,                                      // zusammengepresst beim „Mmh“, nur vor dem Spiegel
  zittern: 0,                                    // aus
  brauen: .25, wangen: .20, neigung: 5,           // neigung in Grad: Kopf rollt langsam nach links und rechts
  schulterAtem: .05, schulterSeufzer: .20,        // Einheiten der Figur: heben beim Atmen, sinken beim Seufzer
  intensitaet: 1, nachStrecken: .5, lieblingsessen: .5 }; // die letzten zwei: Chance beim Strecken und beim Essen im Zimmer
// Umrechnung: So viel Regler der Figur entspricht 100 %. Mund: weitestes Gähnen. Lippen: fest zusammengepresst. Wangen: Deckkraft im Hautmaterial
const WOHLMASS = { mund: 1.5, brauehoch: 1.1, innen: -1.9, lippen: 1.4, wangen: 1 / .72 };

/** Ein Durchlauf mit eigenem, leicht zufälligem Atemrhythmus. intensitaet 0..1 skaliert alle Ausschläge */
function wohlPlan(intensitaet = WOHL.intensitaet) { const v = () => 1 + zwi(-WOHL.zufall, WOHL.zufall); let t = WOHL.ankommen; const zuege = WOHL.mund.map(h => { const z = { h, a: t, b: t + WOHL.atemAuf * v() }; t = z.c = z.b + WOHL.atemZu * v(); return z }), mmh = t, gaehn = mmh + WOHL.mmh, seufzer = gaehn + WOHL.gaehnen, aus = seufzer + WOHL.seufzer; return { k: Math.max(0, Math.min(1, intensitaet)), zuege, mmh, gaehn, seufzer, aus, dauer: aus + WOHL.ausklang } }
/** Weich beenden: ab Sekunde t blendet alles in WOHL.abbruch Sekunden zu neutral */
function wohlAbbruch(P, t) { if (P.stopp != null) return; P.stopp = t; P.dauer = Math.min(P.dauer, t + WOHL.abbruch) }
/** Stützpunkte [Sekunde, Wert] weich verbinden */
const wohlLinie = (t, L_) => { let i = 0; while (i < L_.length - 1 && t >= L_[i + 1][0]) i++; const a = L_[i], b = L_[i + 1]; return !b ? a[1] : a[1] + (b[1] - a[1]) * ss(a[0], b[0], t) };
/** Ausschläge zur Sekunde t, am Anfang und am Ende alle 0. ruhe: wie weit die Stirn gelöst ist. strecken: Fortschritt 0..1 oder null */
function wohlKurve(t, P) {
  const { zuege: Z, mmh: M, gaehn: G, seufzer: S, aus: A } = P, N = WOHL.ankommen, D = A + WOHL.ausklang, k = P.k * (P.stopp == null ? 1 : ss(P.stopp + WOHL.abbruch, P.stopp, t)), an = ss(0, N, t), warm = ss(N, M, t), halb = 1 - WOHL.lidHalb, w = WOHL.neigung * Math.PI / 180, [l1, l2] = WOHL.laecheln;
  let mund = 0, atem = 0; for (const z of Z) { const e = ss(z.a, z.b, t) * ss(z.c, z.b, t); mund += z.h * e; atem += z.h / WOHL.mund.at(-1) * e }
  mund += wohlLinie(t, [[G, 0], [G + 1.8, WOHL.mundGaehnen], [G + 3, WOHL.mundGaehnen], [S - .5, 0], [S, 0], [S + .8, WOHL.mundSeufzer], [A - .4, WOHL.mundSeufzer], [A + .6, 0]]);
  // Augen: halb zu, ganz zu, halb zu, ganz zu beim „Mmh“, kurz halb auf, ganz zu beim Gähnen, dann langsam auf
  const lid = wohlLinie(t, [[0, 0], [N, halb], [Z[0].c - .8, 1], [Z[1].c - .6, 1], [Z[2].b, halb], [Z[3].a + .4, halb], [Z[3].c, 1], [G - .9, 1], [G - .1, halb], [G + 1.4, 1], [S + .3, 1], [S + 1.5, halb], [A - .6, 1], [A + .4, 1], [A + 2.4, 1 - WOHL.lidAusklang], [D - 1.5, 1 - WOHL.lidAusklang], [D, 0]]);
  return { zu: lid * k, mund: mund * k, laecheln: wohlLinie(t, [[0, 0], [N, l1], [M, l1], [M + 1.2, l1 * 2], [G, l1], [G + 1.2, 0], [S, 0], [A, l1], [A + 1.6, l2], [D - 1.2, l2], [D, 0]]) * k, lippen: WOHL.lippen * ss(M, M + .7, t) * ss(G - .1, G - .8, t) * k, brauen: WOHL.brauen * warm * ss(A + 1.5, A, t) * k, ruhe: an * ss(D, D - 1, t) * k, wangen: WOHL.wangen * warm * ss(D, A, t) * k,
    schulter: (WOHL.schulterAtem * atem - WOHL.schulterSeufzer * ss(S + .2, S + 1.7, t) * ss(D, A + 1, t)) * k, neigen: wohlLinie(t, [[N, 0], [Z[1].b, w], [M, -w], [G, 0], [S, 0], [A, w * .8], [A + 1.5, w * .8], [D, 0]]) * k, beben: WOHL.zittern * wohlLinie(t, [[N, 0], [M, .4], [G, .5], [G + 1.8, 1], [S - .5, .5], [S + .5, .8], [A, .3], [D - 1.5, 0]]) * k, strecken: k > .4 && t > G && t < S ? (t - G) / WOHL.gaehnen : null } }

// ---------- Vor dem Spiegel ----------
const wohlSpiegel = (t, P) => { const w = wohlKurve(t, P); return { zu: w.zu, offen: w.mund * WOHLMASS.mund, laecheln: w.laecheln, brauehoch: .15 * (1 - w.ruhe) + w.brauen * WOHLMASS.brauehoch, streng: w.brauen * WOHLMASS.innen, rot: w.wangen * WOHLMASS.wangen, 'lippen-': w.lippen * WOHLMASS.lippen, strecken: w.strecken, schulter: w.schulter, beben: w.beben, kopf: [0, 0, w.neigen] } };

