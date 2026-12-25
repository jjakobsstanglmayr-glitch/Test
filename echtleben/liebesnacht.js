// ---------- Nächte zu zweit: Erfolg, Ort und Bett. Nur für Erwachsene, immer mit Abblende ----------
// Gespeichert wird im vorhandenen Spielstand: s.pein (Peinlichkeit 0 bis 100), s.bett (Bettstufe), s.ons (Bekanntschaften für eine Nacht)
const ergaenzeN = ergaenze; ergaenze = function () { ergaenzeN(); s.pein ??= 0; s.bett ??= 0; s.ons ??= []; s.zuletzt ??= {} };

const VERWANDT = [...FAM, 'Familie', 'Patentante oder Patenonkel', 'Kind', 'Sohn', 'Tochter', 'Neffe', 'Nichte', 'Patenkind'];
const verwandtMit = p => VERWANDT.includes(p.rolle) || !!p.verwandt || s.kinder.some(k => k.name === p.name) || s.leute.some(q => q !== p && VERWANDT.includes(q.rolle) && q.name === p.name);
/** Einzige Stelle für alle Sperren. Gibt den Grund zurück oder '' */
function nachtSperre(p) {
  if (!(s.alter >= 18)) return 'Erst ab 18';
  if (s.haft > 0) return 'Nicht in Haft';
  if (!p) return s.orient === 'niemand' ? 'Du verliebst dich in niemanden. Das kannst du unter Liebe ändern' : '';
  if (!(p.alter >= 18)) return 'Nur unter Erwachsenen';
  if (verwandtMit(p)) return 'Ihr seid verwandt';
  return '' }
/** Frauen ab 48 bekommen keine Kinder mehr, davor sinkt die Chance langsam */
const frauAlter = p => p.g === 'w' ? p.alter : s.g === 'w' ? s.alter : 35, kindGeht = p => kannKind(p.g) && !s.schwanger && s.kinder.length < 8 && frauAlter(p) < 48, kindChance = (p, schutz) => { const a = frauAlter(p); return schutz ? .01 : a < 35 ? .3 : a < 42 ? .15 : .04 };

// ---------- Bett ----------
// [Name, trägt gut bis kg, Preis, Text]
const BETTEN = [['Altes Holzbett', 190, 0, 'Quietscht schon beim Hinsehen'], ['Eichenbett', 300, 480, 'Massiv, mit Mittelstrebe'], ['Schmiedeeisernes Bett', 440, 1400, 'Von Hand vernietet'], ['XXL-Schwerlastbett', 760, 3600, 'Hat nachweislich zwei Sumoringer überlebt']];
const paarKg = k => kg3(s.koerper) + kg3(k);
const bruchChance = (kg, traegt) => kl((kg / traegt - .6) * .55, .01, .9);
const pz = p => `${Math.round(p * 100)} %`;
function mBett(zurueck) {
  wahl('Dein Bett', `Du hast: ${BETTEN[s.bett][0]}. ${BETTEN[s.bett][3]}. Trägt bequem ${BETTEN[s.bett][1]} kg. Du hast ${eur(s.geld)}.`, [
    ...BETTEN.map((b, i) => [b, i]).filter(([, i]) => i > s.bett).map(([b, i]) => [b[0], `${b[3]}. Trägt ${b[1]} kg. ${eur(b[2])}`, () => { s.geld -= b[2]; s.bett = i; sag(`Neues Bett: ${b[0]}.`); speicher(); zurueck() }, s.geld < b[2]]),
    ['Zurück', '', zurueck]], false) }

// ---------- Orte ----------
// erw: Chance, erwischt zu werden. bonus: auf den Erfolg. spass: Glück und Leidenschaft
const NACHTORTE = [
  { id: 'heim', n: 'Zuhause', t: 'Dein Bett, deine Regeln', erw: 0, bonus: .02, spass: 0, bett: 1 },
  { id: 'kamin', n: 'Vor dem Kamin', t: 'Fell, Feuer, Schatten an der Wand', erw: 0, bonus: .04, spass: 2, paar: 1 },
  { id: 'bad', n: 'In der Badewanne', t: 'Schaum bis zur Decke', erw: 0, bonus: .04, spass: 4, wenn: () => hatRaum('bad') },
  { id: 'hotel', n: 'Hotel „Zum schweigenden Portier“', t: 'Dicke Wände, gute Matratze', erw: 0, bonus: .08, spass: 4, preis: 120, bett: 1, traegt: 380 },
  { id: 'boot', n: 'Hausboot im Nebel', t: 'Schaukelt verdächtig', erw: .14, bonus: 0, spass: 7 },
  { id: 'turm', n: 'Alte Burgruine', t: 'Mit Aussicht und Führungen', erw: .24, bonus: -.02, spass: 10 },
  { id: 'garten', n: 'Rosengarten', t: 'Die Hecken haben Ohren', erw: .3, bonus: -.03, spass: 12 },
  { id: 'party', n: 'Garderobe auf einer Party', t: 'Zwischen vierzig fremden Jacken', erw: .42, bonus: -.05, spass: 15 }];
const erwischtChance = o => o.erw;
const launeBonus = () => (s.w.g - 50) / 500;
/** Feste Beziehung: vor allem Verhältnis. Eine Nacht: vor allem Ausstrahlung. Laune, Ort und Peinlichkeit wirken nur klein */
const nachtChance = (n, o) => kl((n.fest ? .08 + n.p.n * .0082 : .06 + s.w.a * .0085) + launeBonus() + o.bonus + (n.v != null ? (n.v - 45) / 220 : 0) - s.pein / 900, .04, .96);

const ERW = [
  N => `Ein Nachtwächter räuspert sich. Sein Dackel räuspert sich auch. ${N} hält sich deine Jacke vor und grüßt sehr höflich.`,
  N => `„Und hier sehen Sie …“ Die Reisegruppe sieht. Vor allem euch. Jemand hebt eine Kamera, ${N} hebt den Daumen.`,
  N => `Eine ältere Dame sucht ihre Katze. Sie findet ${N} und dich. „Lasst euch nicht stören“, sagt sie und bleibt stehen.`,
  N => `Ein Bewegungsmelder springt an. Dann der nächste. Dann alle. ${N} und du sammelt in Rekordzeit eure Sachen ein.`,
  N => `Zwei Jugendliche finden eure Schuhe und verkaufen sie euch am Ausgang zurück. ${N} handelt sie auf die Hälfte herunter.`];
const BRUCH = [
  N => `Es knackt. Ihr haltet inne. Es knackt noch einmal, sehr endgültig, und dann liegt ${N} mit dir samt Matratze auf dem Fußboden.`,
  N => `Erst gibt das linke hintere Bein auf, dann aus Solidarität die anderen drei. Eine Staubwolke. Darin ${N}: „War das wir?“`,
  N => `Der Lattenrost verabschiedet sich Latte für Latte, wie ein Xylophon. ${N} und du sinkt sehr würdevoll nach unten.`,
  N => `Das Kopfteil kippt, das Fußteil folgt, und ${N} sitzt in der Mitte eines ehemaligen Bettes. Im Stockwerk darunter wird geklatscht.`];
const KORB = [
  N => `${N} lächelt und schüttelt den Kopf. „Heute nicht.“ Du nickst, und damit ist es gut.`,
  N => `„Du bist nett“, sagt ${N}. „Aber ich gehe allein nach Hause.“ Ihr verabschiedet euch freundlich.`,
  N => `${N} gähnt, meint es aber nicht böse. Es bleibt bei einem Gespräch und einem Glas Apfelschorle.`];

/** Ortswahl mit allen Chancen vorab. n: {p Person, x Mitschüler oder null, k Körper, fest, gib, key, zurueck, vor} */
function nachtWahl(n) {
  const grund = nachtSperre(n.p); if (grund) return meld(n.p.name, `${grund}.`, [], false);
  if (n.fest ? zuBetrunken(n.p) : zsVon(s).prom >= 50) return meld(n.p.name, 'Ihr seid viel zu betrunken dafür. Ein Glas Wasser, eine Decke, und morgen sehen wir weiter.', [], false);
  const N = vorP(n.p), kg = paarKg(n.k);
  wahl(n.fest ? 'Liebe machen' : `Eine Nacht mit ${N}`, `${n.fest ? `Entscheidend ist euer Verhältnis (${Math.round(n.p.n)}).` : `Entscheidend ist deine Ausstrahlung (${Math.round(s.w.a)}).`} Zusammen wiegt ihr ${kg} kg. Wo?`, [
    ...(s.pein >= 1 ? [['Peinlichkeit', 'Senkt deine Chancen ein wenig und klingt von selbst ab', () => { }, true, s.pein]] : []),
    ...NACHTORTE.filter(o => (!o.wenn || o.wenn()) && (!o.paar || n.fest)).map(o => { const e = erwischtChance(o), b = o.bett ? bruchChance(kg, o.traegt || BETTEN[s.bett][1]) : 0;
      return [`${o.n}${o.preis ? `, ${eur(o.preis)}` : ''}`, `${o.t}. Erfolg ${pz(nachtChance(n, o))}. ${e ? `Riskant: erwischt ${pz(e)}` : 'Sicher'}${o.bett ? `. Bett bricht ${pz(b)}` : ''}`, () => nachtSchutz(n, o), !!o.preis && s.geld < o.preis] }),
    ['Stabileres Bett', s.bett >= BETTEN.length - 1 ? 'Du hast schon das beste' : `Jetzt: ${BETTEN[s.bett][0]}`, () => mBett(() => nachtWahl(n)), s.bett >= BETTEN.length - 1],
    ...(n.fest ? [['Doch lieber nur kuscheln', '', () => { tat(n.key); n.gib(5); meld(n.p.name, 'Eine Decke, zwei Tassen Kakao und ein Buch, das keiner von euch liest.', wirke({ g: 7 })) }]] : [['Doch nicht', 'Ihr sagt freundlich Gute Nacht', () => meld(N, 'Ein gutes Gespräch, ein Winken, ein ruhiger Heimweg.', wirke({ g: 2 }))]])], false);
  D().querySelector('.di').insertAdjacentHTML('afterbegin', bildKopf(n.k)) }

function nachtSchutz(n, o) {
  const moeglich = n.fest ? kindGeht(n.p) : onsKindGeht(n.p); if (!moeglich) return nachtLos(n, o, true);
  wahl('Kurz noch', `${vorP(n.p)} schaut dich an. „Verhüten wir?“`, [['Verhüten', 'Ein Kind ist fast ausgeschlossen', () => nachtLos(n, o, true)], ['Nicht verhüten', 'Ihr könntet ein Kind bekommen', () => nachtLos(n, o, false)], ['Zurück', '', () => nachtWahl(n)]], false) }

function nachtLos(n, o, schutz) {
  const N = vorP(n.p), kg = paarKg(n.k), pa = paarVon(s); tat(n.key); n.vor?.();
  if (!ch(nachtChance(n, o))) { n.gib(n.fest ? -1 : 0); return meld(n.p.name, frischT('korb', KORB)(N), wirke({ g: -2 })) }
  if (o.preis) s.geld -= o.preis;
  if (n.fest && kindGeht(n.p) && ch(kindChance(n.p, schutz))) s.schwanger = { tag: s.tag, name: n.p.name, g: n.p.g, alter: n.p.alter, pid: n.p.id, wer: n.p.g === 'w' || s.g !== 'w' ? 'p' : 'i' };
  n.gib(9); if (n.fest) glut(n.p, 6 + o.spass);
  else { s.ons.unshift({ name: n.p.name, g: n.p.g, alter: n.p.alter, k: n.p.k, tag: s.tag, ort: o.id }); s.ons.length = Math.min(12, s.ons.length) }
  const r = wirke({ g: 11 + Math.round(o.spass / 2), h: 1, a: 1, d: !n.fest && pa ? 3 : 0 }), text = `${frischT('szene', n.fest ? STIMM.slice(0, 3).flatMap(q => q[4]) : SZENE1)(N)} ${frischT('ende', n.fest ? ENDEN : ENDE1)}`;
  const e = erwischtChance(o), pb = o.bett ? bruchChance(kg, o.traegt || BETTEN[s.bett][1]) : 0;
  if (!n.fest) { onsFolgen(n.p, schutz); fremdMerken(n.p, 'eine Nacht', .012 + e * .06) }
  if (ch(pb)) return bettBruch(n, o, r);
  if (ch(e)) return erwischt(n, o, r);
  // Zufallsereignis: insgesamt bei etwa jeder vierten gelungenen Nacht
  if (ch(Math.min(1, .25 / ((1 - pb) * (1 - e))))) return nachtEreignis(n, o, r);
  meld(o.n, text, r) }

const SZENE1 = [
  N => `Ihr redet auf dem ganzen Weg, und an der Tür plötzlich nicht mehr. ${N} zieht dich am Kragen hinein, und das Licht geht aus.`,
  N => `${N} lacht über deinen letzten Witz, bis das Lachen leiser wird und näher kommt. Der Rest gehört nur euch beiden.`,
  N => `Zwei Jacken landen auf demselben Haken. Einer fällt herunter. Niemand hebt ihn auf.`,
  N => `„Nur auf einen Tee“, sagt ${N}. Der Tee steht am Morgen unberührt da.`];
const ENDE1 = ['Am Morgen liegt ein Zettel auf dem Kissen: „Das war schön.“', 'Beim Frühstück seid ihr beide etwas schüchtern und sehr gut gelaunt.', 'Ihr verabschiedet euch mit einem Grinsen und ohne Versprechen.'];

function erwischt(n, o, r0) {
  const N = vorP(n.p), zu = (t, pein, e) => { s.pein = kl(s.pein + pein); geruecht(`Wurde mit jemandem erwischt: ${o.n}`, pein * 2, n.fest ? 0 : 1); const r = [...r0, ...wirke(e), ['Peinlichkeit', pein]]; meld('Erwischt!', t, r) };
  sag(`Erwischt: ${o.n}.`);
  wahl('Erwischt!', frischT('erw', ERW)(N), [
    ['Freundlich winken und gehen', `Ausstrahlung, ${wie(pr('a', 45))}`, () => probe('a', 45) ? zu(`Du verbeugst dich. Es gibt Applaus. ${N} verbeugt sich auch.`, 8, { ruf: 1, g: 3 }) : zu('Du winkst und läufst gegen eine Säule. Das erzählt man sich länger als alles andere.', 22, { ruf: -4, g: -3 })],
    ['Rennen!', `Gesundheit, ${wie(pr('h', 55))}`, () => probe('h', 55) ? zu(`Ihr seid weg, bevor jemand Namen fragt. ${N} lacht noch drei Straßen weiter.`, 5, { g: 4 }) : zu('Ihr kommt genau bis zum Brunnen. Nass seid ihr noch leichter zu erkennen.', 20, { ruf: -3, h: -3 })],
    ['Bußgeld zahlen, Kopf runter', '80 €, wenig Aufsehen', () => zu('Du zahlst, bekommst eine Quittung und einen sehr langen Blick.', 10, { geld: -80, ruf: -1 }), s.geld < 80]], false) }

function bettBruch(n, o, r0) {
  const N = vorP(n.p), hotel = o.id === 'hotel', kosten = hotel ? 220 : 60 + s.bett * 120, kann_ = s.geld >= kosten;
  const zahl = () => { if (s.geld >= kosten) return { geld: -kosten }; if (!hotel) s.bett = 0; const g = Math.max(0, s.geld); return g ? { geld: -g } : {} };
  const zu = (t, pein, dn, e) => { if (pein) { s.pein = kl(s.pein + pein); geruecht('Hat ein ganzes Bett zerlegt', pein * 1.6, n.fest ? 0 : 1) } if (dn) n.gib(dn); meld('Das Bett ist hin', t, [...r0, ...wirke(e), ...(pein ? [['Peinlichkeit', pein]] : [])]) };
  sag(`Das Bett ist zusammengebrochen (${hotel ? o.n : BETTEN[s.bett][0]}).`);
  const rest = kann_ ? `Die Reparatur kostet ${eur(kosten)}.` : hotel ? 'Du gibst, was du hast, und spülst morgen Teller.' : 'Für die Reparatur reicht das Geld nicht. Vorerst tut es wieder ein altes Holzbett.';
  wahl('Krach!', `${frischT('bruch', BRUCH)(N)} ${rest}`, [
    ['Laut loslachen', '', () => ch(.85) ? zu(`${N} lacht zuerst, dann du, dann könnt ihr beide nicht mehr aufhören. Das wird eure Geschichte.`, 3, 6, { ...zahl(), g: 7 }) : zu(`Du lachst. ${N} sucht gerade eine Socke und findet es erst später lustig.`, 9, -2, zahl())],
    ['Verlegen entschuldigen', '', () => zu(`Du wirst rot bis zu den Ohren. „Es war sowieso alt“, sagt ${N} und zieht dir eine Latte aus dem Haar.`, 12, 3, zahl())],
    ['Mit dem Akkuschrauber flicken', `Klugheit, ${wie(pr('k', 45))}`, () => probe('k', 45) ? zu(`Nach zehn Minuten steht das Bett wieder, fester als vorher. ${N} ist sichtlich beeindruckt.`, 0, 5, { g: 5, k: 1 }) : zu('Es ist am Ende fertig. Als Regal. Ihr schlaft auf dem Teppich.', 12, 1, zahl())]], false) }

// ---------- Anschluss an das Vorhandene ----------
/** Erwachsene Zufallsbekanntschaft, passend zur Orientierung, nie verwandt */
function gast() { const nach = s.name.split(' ').at(-1); let p, i = 0; do { p = neuP() } while (i++ < 20 && (p.name.endsWith(' ' + nach) || verwandtMit(p))); return p }
const BARTEXT = ['summt leise den falschen Text zur richtigen Melodie', 'baut einen Turm aus Bierdeckeln und wirkt sehr konzentriert', 'liest eine Speisekarte, als wäre sie ein Krimi', 'verliert gerade gegen sich selbst beim Schach', 'hat den besten Platz am Fenster und noch einen Stuhl frei'];
function barAbend() {
  if (s.kraft < 1) return meld('Bar „Zur letzten Runde“', 'Für heute bist du zu müde. Die Bar läuft nicht weg.', [], false);
  const grund = nachtSperre(); if (grund) return meld('Bar „Zur letzten Runde“', `${grund}.`, [], false);
  const p = gast(), N = vorP(p), pa = paarVon(s);
  wahl('Bar „Zur letzten Runde“', `${p.name}, ${p.alter} Jahre, ${kg3(p.k)} kg, ${frischT('bar', BARTEXT)}.${pa ? ` Du bist mit ${vorP(pa)} zusammen. Das wäre Fremdgehen.` : ''}`, [
    ['Ansprechen', `Mit etwas Glück geht ihr zusammen. Entscheidend ist deine Ausstrahlung (${Math.round(s.w.a)})`, () => nachtWahl({ p, x: null, k: p.k, fest: 0, gib: () => { }, key: 'ons' })],
    ['Weiterschauen', 'Jemand anders kennenlernen', barAbend],
    ['Nach Hause', '', schliess]], false);
  D().querySelector('.di').insertAdjacentHTML('afterbegin', bildKopf(p.k)) }
/** Peinlichkeit klingt jeden Tag etwas ab */
TAKT.push(() => { if (s.pein) s.pein = Math.max(0, s.pein - (.8 + s.pein * .04)) });
