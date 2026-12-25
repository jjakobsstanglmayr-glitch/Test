// ---------- Alleine trinken: kostet nichts, macht nur betrunken ----------
SYM.unshift([/^Alleine trinken|^Noch ein Glas/, '🥃'], [/^Kleiderschrank/, '👗']);
const SOLO = ['Du stellst dich mit deinem Becher in eine ruhige Ecke. Prost, sagst du. Prost, sagst du zurück.', 'Ein Becher, eine Wand, keine Gespräche. Es brennt bis in die Zehen.', 'Du trinkst aus. Die Wand hört dir sehr aufmerksam zu.', 'Noch ein Schluck. Die Lampions haben jetzt Zwillinge.'];
const SOLOVOLL = 'Mehr geht nicht. Das Glas ist leer, und der Boden schwankt auch ohne Musik.';
/** Nur der Promillewert steigt: keine €, keine Kraft, kein Zufallsereignis */
function alleinTrinken() {
  if (!istErw(s)) return; trinken(s, rnd(20, 28)); s.alkP = kl((s.alkP || 0) + 3); if (s.thera?.alk) { delete s.thera.alk; sag('Die Entziehung ist abgebrochen. Morgen kannst du neu anfangen.') }
  speicher(); const p = zsVon(s).prom, voll = p >= 100;
  wahl('Alleine trinken', `${voll ? SOLOVOLL : aus(SOLO)}\nDu bist jetzt ${promWort(p)}.`, [['Noch ein Glas', voll ? 'Du bist schon randvoll' : 'Kostet nichts', alleinTrinken, voll], ['Zurück zur Party-Auswahl', '', mParty], ['Genug für heute', '', () => { schliess(); zeige() }]], false); portraitOben(200); pegelRein(s) }

// ---------- Kleiderschrank der Person an deiner Seite ----------
// Wie bei dir selbst: Grundausstattung und alles, was schon einmal getragen oder geschenkt wurde, ist frei. Neues kostet einmal.
const SCHRANKTEILE = ['outfit', 'ober', 'unter', 'kleid', 'schuhe', 'jacke', 'acc'];
const paBesitz = (pa, k) => { pa.schrank ??= []; for (const f in PREIS) if (k[f] != null && k[f] !== '' && !pa.schrank.includes(f + ':' + k[f])) pa.schrank.push(f + ':' + k[f]) };
const paStueck = (pa, f, v) => !PREIS[f] || v === '' || v == null || FREI[f]?.some(x => String(x) === String(v)) || pa.schrank?.includes(f + ':' + v) ? 0 : PREIS[f];
// Auch Geschenke landen im Schrank
const setzPS = setzP; setzP = function (pa, a) { paBesitz(pa, partnerK(pa).k); setzPS(pa, a); paBesitz(pa, a) };
function kleiderschrank(pa, zur) {
  const { k, x } = partnerK(pa), haus = x ? x.haus : null, N = vorP(pa), a = kopie(k), q = kopie(k); paBesitz(pa, k);
  const preis = (v, n) => Object.keys(PREIS).reduce((m, f) => m + (gl(v[f], n[f]) ? 0 : paStueck(pa, f, n[f])), 0);
  edR = 'outfit'; editor({ titel: `Kleiderschrank von ${N}`, k: q, haus, schueler: !istErw(pa), nur: SCHRANKTEILE, preis, geld: s.geld, laden: (f, v) => paStueck(pa, f, v), verwerfen: zur,
    fertig: () => { const p = preis(a, q); if (JSON.stringify(q) === JSON.stringify(a)) return zur(); pa.urk ??= kopie(a); pa.vor ??= []; pa.vor.push(['Kleiderschrank', a]); if (pa.vor.length > 6) pa.vor.shift(); setzP(pa, q); if (p) wirke({ geld: -p }); speicher(); zeige(); zur() } }) }
const partnerAktionenKS = partnerAktionen; partnerAktionen = function (pa, x, k, mach) { const l = partnerAktionenKS(pa, x, k, mach); l.unshift(['Kleiderschrank', `Kleidung für ${vorP(pa)} aussuchen`, () => kleiderschrank(pa, () => mPerson(pa)), s.haft > 0]); return l };
