import { weightKg } from './body.ts';
import type { Action } from './actions.ts';
import { drunkenness, slur } from './simulation.ts';
import type { Character } from './state.ts';

/**
 * Regelbasierter Ersatz, wenn keine KI-API erreichbar ist. Übersetzt deutsche Sätze in dieselben Aktionen,
 * die auch die KI benutzt. Die Antworten sind bewusst einfach – die Oberfläche kennzeichnet diesen Modus.
 */
type Food = [RegExp, string, number, Extract<Action, { name: 'eat' }>['input']['look']];
const FOOD: Food[] = [[/pizza/, 'Pizza', 950, 'pizza'], [/burger/, 'Burger', 750, 'burger'], [/pommes|fritten/, 'Pommes', 480, 'bowl'], [/döner|kebab/, 'Döner', 720, 'bread'], [/fast ?food|mcdonald|menü/, 'Fast-Food-Menü', 1350, 'burger'], [/donut/, 'Donut', 320, 'sweet'], [/torte|kuchen/, 'Kuchen', 450, 'sweet'], [/schoko|süßig|süßes|kekse|pralinen/, 'Süßigkeiten', 420, 'sweet'], [/\beis\b|eiscreme/, 'Eis', 330, 'icecream'], [/chips/, 'Chips', 540, 'bowl'], [/nudel|pasta|spaghetti/, 'Pasta', 720, 'bowl'], [/salat/, 'Salat', 220, 'bowl'], [/apfel|obst|banane|frucht/, 'Obst', 90, 'apple'], [/sushi/, 'Sushi', 480, 'bowl'], [/suppe/, 'Suppe', 260, 'bowl'], [/brot|brötchen|sandwich|toast/, 'Sandwich', 380, 'bread'], [/frühstück/, 'Frühstück', 550, 'bread'], [/steak|fleisch|schnitzel/, 'Schnitzel', 650, 'bowl']];
type Drink = [RegExp, string, number, number, number, Extract<Action, { name: 'drink' }>['input']['look'], string];
const DRINK: Drink[] = [[/cocktail|mojito|caipi|aperol|spritz/, 'Cocktail', 300, 240, 25, 'glass', '#f08a4b'], [/rotwein|wein(?!ig)/, 'Wein', 200, 160, 19, 'wine', '#6e1428'], [/sekt|champagner|prosecco/, 'Sekt', 120, 95, 11, 'wine', '#f0d98c'], [/bier/, 'Bier', 500, 215, 20, 'bottle', '#8a5a1e'], [/vodka|wodka|shot|schnaps|tequila|whisk|rum\b|gin\b/, 'Shot', 40, 95, 13, 'glass', '#e6e2d4'], [/cola|limo|fanta|sprite/, 'Cola', 400, 170, 0, 'cup', '#c8322d'], [/milchshake|shake/, 'Milchshake', 450, 620, 0, 'cup', '#e8a7b8'], [/kaffee|espresso|cappuccino|latte/, 'Kaffee', 200, 40, 0, 'mug', '#3b2314'], [/\btee\b/, 'Tee', 300, 5, 0, 'mug', '#a8622a'], [/saft/, 'Saft', 300, 135, 0, 'glass', '#f5a623'], [/wasser/, 'Wasser', 400, 0, 0, 'glass', '#cfe6f2'], [/alkohol/, 'Cocktail', 300, 240, 25, 'glass', '#f08a4b']];
const COLORS: [RegExp, string][] = [[/platin|weiß/, '#e6dfd0'], [/blond/, '#c9a063'], [/schwarz/, '#17130f'], [/rot(?!wein)/, '#8c2f1b'], [/braun|brünett/, '#4a2e1c'], [/pink|rosa/, '#d9729c'], [/blau/, '#2f5fa8'], [/grün/, '#3f7a52'], [/lila|violett/, '#6d4a96'], [/grau|silber/, '#9a9894'], [/orange|kupfer/, '#b5592a'], [/gelb/, '#d9b23c'], [/türkis/, '#2f8f95'], [/beige|creme/, '#cdbba5']];
const NUM: Record<string, number> = { ein: 1, eine: 1, einen: 1, einem: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, zwölf: 12, zwanzig: 20 };
const N = '(\\d+(?:[.,]\\d+)?|' + Object.keys(NUM).sort((a, b) => b.length - a.length).join('|') + ')';
const num = (s?: string) => (s ? NUM[s] ?? parseFloat(s.replace(',', '.')) : undefined);
const color = (t: string) => COLORS.find(([r]) => r.test(t))?.[1];

export function interpret(text: string): Action[] {
  const t = ' ' + text.toLowerCase().replace(/[!?.,;:„“"]+/g, ' ').replace(/\s+/g, ' ') + ' ', out: Action[] = [];
  // Fragen und Bemerkungen lösen keine Handlung aus
  const wish = /\b(iss|esse?n?|ess|trink|trinke?n?|bestell|geh|gehen|mach|machen|lass|lasst|zieh|färb|schneid|nimm|hol|gönn|schlaf|leg|tanz|jogg|trainier|setz|wink|steh|wach|dusch|komm|lächel|lach|umarm|dreh|zeig|probier|will|möchte|sollst|sollen|kannst du|noch ein|hier|bitte|vergrößer|verkleiner|spritz)/.test(t);
  if (/\b(was hältst|was denkst|findest du|magst du|hast du|würdest|warum|wieso|wie viel|wie geht)\b/.test(t) || !wish) return out;
  const big = /extrem|gigantisch|riesig|maximal/.test(t) ? 3 : /sehr|richtig|viel|deutlich|stark/.test(t) ? 1.7 : /etwas|bisschen|leicht|dezent|wenig/.test(t) ? 0.4 : 0.85, less = /kleiner|verkleiner|schmaler|verschmäler|reduzier|dünner|weniger|abflach/.test(t), k = less ? -big : big;
  const op = (name: string, area: Extract<Action, { name: 'procedure' }>['input']['area'], changes: Record<string, number>, fat = 0) => out.push({ name: 'procedure', input: { name, area, changes: Object.entries(changes).map(([param, delta]) => ({ param, delta })), remove_fat_kg: fat } });
  const surgical = /operier|\bop\b|vergrößer|verkleiner|spritz|straff|absaug|implant|korrigier|größer|kleiner|voller|schmaler|breiter|lift|richten|machen lassen/.test(t);
  if (surgical) {
    if (/brust|brüste|busen|oberweite/.test(t)) op(/straff|lift/.test(t) ? 'Bruststraffung' : less ? 'Brustverkleinerung' : 'Brustvergrößerung', 'brust', /straff|lift/.test(t) ? { breastFirmness: 0.8, breastHeight: 0.5 } : { breastSize: k, breastFirmness: 0.2 });
    if (/\bpo\b|hintern|\bpopo\b|gesäß/.test(t)) op(less ? 'Po-Verkleinerung' : 'Po-Vergrößerung', 'po', { buttSize: k, hipDepth: k * 0.2 });
    if (/lippe/.test(t)) op(less ? 'Lippenreduktion' : 'Lippen aufspritzen', 'lippen', { lipFullUpper: k, lipFullLower: k * 0.9 });
    if (/nase/.test(t)) op('Nasenoperation', 'nase', /größer|breiter/.test(t) ? { noseWidth: big, noseLength: big * 0.5 } : { noseWidth: -big, noseVolume: -big * 0.6, noseHump: -big, noseTip: big * 0.5 });
    if (/absaug|fettabsaugung/.test(t)) op('Fettabsaugung', 'bauch', { belly: -0.3 }, num(t.match(new RegExp(N + ' ?(?:kilo|kg|liter)'))?.[1]) ?? 4 * big);
    if (/bauch/.test(t) && /straff/.test(t)) op('Bauchstraffung', 'bauch', { belly: -0.6, bellyTone: -0.8, waist: -0.5 });
    if (/wangen/.test(t)) op('Wangenkorrektur', 'gesicht', { cheekBones: k, cheekVolume: k * 0.3 }); if (/kinn|kiefer/.test(t)) op('Kinnkorrektur', 'gesicht', { chinProminent: k * 0.6, jawWidth: k * 0.6 });
    if (/hüfte/.test(t)) op('Hüftmodellierung', 'po', { hipWidth: k }); if (/taille/.test(t)) op('Taillenkorrektur', 'bauch', { waist: less || /schmal/.test(t) ? -big : big }); if (/facelift|gesicht.*straff/.test(t)) op('Facelift', 'gesicht', { eyeBags: -0.8, doubleChin: -0.6, faceFat: -0.2 });
    if (out.length) return out;
  }
  const span = t.match(new RegExp(`${N} (tag|tage|tagen|woche|wochen|monat|monate|monaten)\\b`));
  if (span) { const days = num(span[1])! * (/woche/.test(span[2]) ? 7 : /monat/.test(span[2]) ? 30 : 1), junk = /fast ?food|süßig|viel (essen|iss)|pizza|burger|schlemm/.test(t), diet = /diät|abnehm|wenig essen|gesund/.test(t), tr = /sport|train|fitness|gym|jogg/.test(t); return [{ name: 'pass_time', input: { days: Math.min(365, days), kcal_per_day: junk ? 4600 : diet ? 1300 : 2000, training_minutes_per_day: tr ? 75 : 0 } }]; }
  const cnt = (r: RegExp) => { const m = t.match(new RegExp(N + '(?: \\w+)? \\S*(?:' + r.source + ')')); return Math.min(20, Math.max(1, num(m?.[1]) ?? 1)); };
  for (const [r, food, kcal, look] of FOOD) if (r.test(t)) { const n = cnt(r); out.push({ name: 'eat', input: { food, kcal: kcal * n, look, amount: n > 1 ? `${n}×` : undefined } }); if (food.startsWith('Fast')) break; }
  if (!out.length && /\b(iss|essen|etwas zu essen)\b/.test(t)) out.push({ name: 'eat', input: { food: 'eine warme Mahlzeit', kcal: 650, look: 'bowl' } });
  for (const [r, drink, ml, kcal, g, look, col] of DRINK) if (r.test(t)) { const n = cnt(r); out.push({ name: 'drink', input: { drink: n > 1 ? `${n}× ${drink}` : drink, ml: ml * n, kcal: kcal * n, alcohol_grams: g * n, look, color: col } }); break; }
  if (/fitness|gym|\bsport|trainier|workout|krafttrain|hantel/.test(t)) out.push({ name: 'exercise', input: { kind: 'krafttraining', minutes: 60, intensity: 0.75 } }); else if (/jogg|laufen|renn/.test(t)) out.push({ name: 'exercise', input: { kind: 'laufen', minutes: 40, intensity: 0.7 } }); else if (/kniebeuge|squat/.test(t)) out.push({ name: 'exercise', input: { kind: 'kniebeugen', minutes: 15, intensity: 0.8 } }); else if (/hampelm/.test(t)) out.push({ name: 'exercise', input: { kind: 'hampelmann', minutes: 10, intensity: 0.9 } }); else if (/yoga/.test(t)) out.push({ name: 'exercise', input: { kind: 'yoga', minutes: 45, intensity: 0.5 } }); else if (/tanz/.test(t)) out.push({ name: 'exercise', input: { kind: 'tanzen', minutes: 15, intensity: 0.7 } });
  if (/schlafen|schlaf |ins bett|hinlegen/.test(t)) out.push({ name: 'rest', input: { kind: 'schlafen', hours: 8 } }); else if (/aufwach|wach auf|aufsteh|steh auf/.test(t)) out.push({ name: 'rest', input: { kind: 'aufstehen', hours: 0 } }); else if (/dusch/.test(t)) out.push({ name: 'rest', input: { kind: 'duschen', hours: 0.25 } }); else if (/setz dich|hinsetzen|ausruh|entspann|chill/.test(t)) out.push({ name: 'rest', input: { kind: 'entspannen', hours: 1 } });
  const st: Extract<Action, { name: 'style' }>['input'] = {}, col = color(t);
  if (/haar|frisur|färb/.test(t)) { if (col) st.hairColor = col; if (/kurz/.test(t)) { st.hair = 'short03'; } if (/lang/.test(t)) { st.hair = 'long01'; st.hairLength = 1; } if (/bob/.test(t)) st.hair = 'bob02'; if (/zopf|pferdeschwanz/.test(t)) st.hair = 'ponytail01'; if (/afro/.test(t)) st.hair = 'afro01'; if (/glatze/.test(t)) st.hair = 'none'; }
  if (/lippenstift/.test(t)) st.lipColor = col ?? '#b01e2e'; if (/kleid\b/.test(t)) { st.outfit = /lang|abend/.test(t) ? 'longdress' : 'dress'; if (col) st.topColor = col; } else if (/jeans/.test(t)) st.outfit = 'casual'; else if (/sportsachen|sportoutfit/.test(t)) st.outfit = 'sport'; else if (/pullover/.test(t)) { st.outfit = 'sweater'; if (col) st.topColor = col; } else if (/bluse|schick|elegant/.test(t)) st.outfit = 'elegant'; else if (/\brock\b/.test(t)) st.outfit = 'skirt'; else if (/shirt|oberteil/.test(t) && col) st.topColor = col; if (/barfuß|schuhe aus/.test(t)) st.shoes = 'none';
  if (Object.keys(st).length) out.push({ name: 'style', input: st });
  if (!out.length) for (const [r, g] of [[/wink/, 'wave'], [/umarm|knuddel/, 'hug'], [/dreh dich|zeig dich/, 'turn'], [/lach|lächel/, 'laugh'], [/streck/, 'stretch']] as const) if (r.test(t)) { out.push({ name: 'emote', input: { gesture: g } }); break; }
  return out;
}

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export function offlineReply(c: Character, text: string, results: { name: string; ok: boolean; text: string }[]): { emotion: string; intensity: number; text: string } {
  const v = c.vitals, d = drunkenness(v.bac), low = text.toLowerCase(), gain = weightKg(c) - c.start.weightKg; let e = 'freude', r = '';
  if (c.condition === 'unconscious') return { emotion: 'neutral', intensity: 0.2, text: '…' };
  const bad = results.find((x) => !x.ok), names = results.filter((x) => x.ok).map((x) => x.name);
  if (bad) { e = 'verlegen'; r = `Hm, das geht gerade nicht. ${bad.text}`; }
  else if (names.includes('procedure')) { e = 'stolz'; r = pick(['Uff, geschafft. Es spannt noch ordentlich, aber schau mal – ich bin echt gespannt, wie es aussieht, wenn die Schwellung weg ist.', 'So, das war mutig. Noch fühlt sich alles geschwollen an. Wie findest du es?']); }
  else if (names.includes('pass_time')) { e = Math.abs(gain) > 2 ? 'überrascht' : 'neutral'; r = gain > 2 ? `Die Zeit ist verflogen … und an mir sind die Tage auch nicht spurlos vorbeigegangen. Meine Hose sitzt enger als am Anfang.` : gain < -2 ? 'Wow, ich fühl mich richtig leicht. Man sieht schon was, oder?' : 'Ging schnell vorbei, oder?'; }
  else if (names.includes('eat')) r = v.satiety > 92 ? pick(['Puh, ich platze gleich … aber das war’s wert.', 'Okay, jetzt bin ich wirklich pappsatt.']) : pick(['Mmh, genau das hab ich gebraucht!', 'Oh, lecker. Willst du auch was?', 'Danke! Das war richtig gut.']);
  else if (names.includes('drink')) r = v.bac > 1.2 ? 'Upsi, langsam dreht sich alles ein bisschen …' : v.bac > 0.3 ? 'Prost! Ich merk’s schon ein bisschen.' : pick(['Ah, das tut gut.', 'Danke, ich hatte echt Durst.']);
  else if (names.includes('exercise')) { e = 'stolz'; r = v.energy < 25 ? 'Ich bin … fix und fertig. Aber gut fertig.' : 'Das hat gutgetan! Nächstes Mal machst du mit, ja?'; }
  else if (names.includes('rest')) r = v.energy > 90 ? 'Guten Morgen! Ich hab richtig gut geschlafen.' : 'Das hat gutgetan.';
  else if (names.includes('style')) { e = 'stolz'; r = pick(['Tadaa! Und, steht mir das?', 'Fertig. Ich mag’s, glaub ich.']); }
  else if (names.length) r = pick(['Hihi, okay.', 'So etwa?']);
  else if (/zugenommen|dicker|gewicht|abgenommen/.test(low)) { if (gain > 2) { e = 'verlegen'; r = `Ja … ich hab’s auch gemerkt, das sind etwa ${Math.round(gain)} Kilo mehr als am Anfang. Stört’s dich? Mich eigentlich nur beim Treppensteigen.`; } else if (gain < -2) { e = 'stolz'; r = `Stimmt, rund ${Math.round(-gain)} Kilo weniger. Schön, dass du’s siehst.`; } else { e = 'überrascht'; r = 'Findest du? Mein Gewicht ist eigentlich gleich geblieben.'; } }
  else if (/wie geht|alles gut|wie fühlst/.test(low)) r = v.satiety < 25 ? 'Ganz okay, aber ich hab einen Bärenhunger.' : v.energy < 25 ? 'Ich bin hundemüde, ehrlich gesagt.' : v.mood > 60 ? 'Mir geht’s gut! Und dir?' : 'Geht so. Ist gerade nicht mein Tag.';
  else if (/hallo|hey|\bhi\b|guten/.test(low)) r = `Hey! Schön, dass du da bist.`; else if (/hübsch|schön|süß|lieb/.test(low)) { e = 'verlegen'; r = 'Ach, hör auf … aber danke, das freut mich.'; }
  else { e = 'nachdenklich'; r = pick(['Darüber muss ich kurz nachdenken.', 'Erzähl mir mehr davon.', 'Hm, spannend. Und was meinst du dazu?']); }
  return { emotion: e, intensity: 0.7, text: slur(r, d) };
}
