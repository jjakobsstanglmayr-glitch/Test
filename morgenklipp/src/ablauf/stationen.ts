import { GEGENSTAENDE } from '../daten/gegenstaende';
import { WANDLUNGEN } from '../daten/quests';
import { SPEISEN, TAGESBEDARF } from '../daten/speisen';
import { FAECHER, faecherAm, phaseUm, type Fach } from '../daten/zeitplan';
import { ZAUBER } from '../daten/zauber';
import { el, farbe, knopf } from '../oberflaeche/dom';
import { spieleFach } from '../oberflaeche/minispiele';
import type { Spiel } from '../spiel';

/** Was passiert, wenn man etwas in der Welt benutzt, das kein Möbel und keine Tür ist. */
export async function nutzeStation(sp: Spiel, id: string): Promise<void> {
  const st = sp.stand;
  const raetsel = sp.quests.passende('raetsel', (s) => s.id === id);
  if (raetsel) {
    const s = raetsel.schritt;
    const wahl = await sp.fenster.frage(raetsel.quest.name, s.frage, s.wahl);
    if (wahl !== s.richtig) {
      sp.klang.schlecht();
      await sp.fenster.frage(raetsel.quest.name, 'Stille. Das war es wohl nicht. Denk noch einmal nach und versuche es wieder.', ['Weiter']);
    } else {
      sp.klang.gut();
      for (const t of s.saetze) await sp.fenster.frage(raetsel.quest.name, t, ['Weiter']);
      sp.questWeiter(raetsel.quest.id);
    }
    sp.fenster.schliesse();
    return;
  }
  const station = sp.quests.passende('station', (s) => s.id === id);
  if (station) {
    for (const t of station.schritt.saetze) await sp.fenster.frage(station.quest.name, t, ['Weiter']);
    sp.questWeiter(station.quest.id);
    sp.fenster.schliesse();
    return;
  }
  if (id.startsWith('fach:')) return unterricht(sp, id.slice(5) as Fach);
  const sage = async (name: string, text: string) => {
    await sp.fenster.frage(name, text, ['Weiter']);
    sp.fenster.schliesse();
  };
  switch (id) {
    case 'schlafen': return schlafen(sp);
    case 'essen': return essen(sp);
    case 'laden': return laden(sp);
    case 'grundton': return finale(sp);
    case 'ausruhen':
      st.muede *= 0.4;
      sp.vergeheZeit(45);
      return sage('Krankenstation', 'Du legst dich kurz hin. Jemand deckt dich zu und stellt Tee neben das Bett. Danach fühlst du dich deutlich wacher.');
    case 'fuettern':
      sp.welt.wesen.freue();
      sp.klang.folge([76, 79, 76, 83], 0.12, 0.12);
      if (!st.merker[`gefuettert_${st.tag}`]) {
        st.merker[`gefuettert_${st.tag}`] = st.tag;
        st.punkte += 3;
        st.freundschaft.wilhelmina = Math.min(100, (st.freundschaft.wilhelmina ?? 0) + 2);
      }
      return sage('Wesengehege', 'Du verteilst Honigklee. Die Summhörnchen hüpfen, das Nebelkalb lehnt sich an den Zaun, und eine Glimmschnecke ist in ungefähr einer Stunde bei dir.');
    case 'buch': return sage('Bibliothek', st.quests.grundton?.fertig || (st.quests.grundton?.schritt ?? 0) > 2 ? 'An der Stelle, wo das Heft lag, ist das Holz noch warm.' : 'Hunderte Buchrücken. Ohne zu wissen, wonach du suchst, findest du hier nur Staub und ein Lesezeichen.');
    case 'wandbild': return sage('Stummes Wandbild', st.merker.wandbild_offen ? 'Der gemalte Mond leuchtet. Du könntest einfach hindurchgehen.' : 'Ein Mond über schwarzem Wasser. Je länger du hinsiehst, desto sicherer bist du, dass er zurücksieht.');
    case 'pruefstein': return sage('Runenstein', 'Der Stein summt leise. Im Moment hat er keine Fragen an dich.');
    case 'wandel': {
      const w = WANDLUNGEN[sp.wandlung()];
      return sage('Wandelraum', `Der Raum hat sich für dich verändert. ${w.text}`);
    }
  }
}

async function unterricht(sp: Spiel, fach: Fach): Promise<void> {
  const st = sp.stand;
  const f = FAECHER[fach];
  const { phase, ab } = phaseUm(st.minute);
  const zeigt = (phase === 'stunde1' || phase === 'stunde2') && faecherAm(st.tag).includes(fach) && !st.heute.unterricht.includes(fach);
  const ergebnis = await spieleFach(sp.fenster, fach, sp.klang, `${f.name}${zeigt ? '' : ' (Übung)'}`);
  if (ergebnis === undefined) return;
  const vorher = st.faecher[fach] ?? 0;
  st.faecher[fach] = Math.max(vorher, ergebnis);
  if (zeigt) {
    st.heute.unterricht.push(fach);
    st.punkte += ergebnis * 10;
    st.muenzen += ergebnis * 4;
    st.freundschaft[f.lehrkraft] = Math.min(100, (st.freundschaft[f.lehrkraft] ?? 0) + ergebnis * 2);
    const ende = ab + (phase === 'stunde1' ? 115 : 115);
    sp.vergeheZeit(Math.max(0, Math.min(70, ende - st.minute)));
    sp.melde(ergebnis ? `Unterricht: ${ergebnis * 10} Punkte und ${ergebnis * 4} Münzen` : 'Heute war nicht dein Tag. Üben hilft!');
  }
  const z = f.zauber as keyof typeof ZAUBER;
  if (ergebnis >= 2 && !st.zauber.includes(z)) {
    st.zauber.push(z);
    sp.waehleZauber(z);
    sp.klang.folge(ZAUBER[z].toene, 0.16);
    await sp.fenster.frage('Neuer Zauber', `Du beherrschst jetzt den ${ZAUBER[z].name}. ${ZAUBER[z].text}`, ['Wunderbar!']);
    sp.fenster.schliesse();
  }
  sp.pruefeFachschritte();
  sp.speichere();
}

async function schlafen(sp: Spiel): Promise<void> {
  const st = sp.stand;
  const h = st.minute / 60;
  const nacht = h >= 19 || h < 6;
  const wahl = nacht ? ['Bis zum Morgen schlafen', 'Doch noch nicht'] : ['Eine Stunde dösen', 'Bis zum Abend ausruhen', 'Doch nicht'];
  const text = nacht ? (h >= 0 && h < 6 ? 'Es ist schon sehr spät. Viel Schlaf bleibt dir nicht mehr.' : 'Dein Bett sieht sehr einladend aus. Schlafen beendet den Tag und speichert das Spiel.') : 'Zum Schlafen ist es noch zu früh, aber ausruhen kannst du dich.';
  const i = await sp.fenster.frage('Dein Bett', text, wahl);
  sp.fenster.schliesse();
  if (nacht) {
    if (i === 0) await sp.schlafe();
  } else if (i < 2) {
    const minuten = i ? Math.max(30, 18 * 60 - st.minute) : 60;
    st.muede = Math.max(0, st.muede - minuten / 400);
    await sp.oberflaeche.ueberblende(() => sp.vergeheZeit(minuten), 'Du ruhst dich aus …');
  }
}

function essen(sp: Spiel): void {
  const st = sp.stand;
  const h = st.minute / 60;
  const karte = SPEISEN.filter((s) => s.zeit === 'immer' || (s.zeit === 'morgens' ? h >= 5 && h < 11.5 : h >= 11.5));
  const menge = new Map<string, number>();
  const k = el('div', 'mahl');
  k.append(el('p', 'leer', 'Such dir aus, worauf du Lust hast. Nachschlag gibt es immer.'));
  const los = knopf('Guten Appetit!', () => {
    const teller = karte.flatMap((s) => Array.from({ length: menge.get(s.id) ?? 0 }, () => s));
    sp.fenster.schliesse();
    if (teller.length) void sp.speise(teller);
  });
  los.disabled = true;
  for (const s of karte) {
    const e = el('div', 'eintrag');
    const t = el('i', 'tupfer');
    t.style.background = farbe(s.farbe);
    const m = el('div');
    m.append(el('b', '', s.name), el('span', '', s.text));
    const r = el('div', 'rechts');
    r.style.flexDirection = 'row';
    const zahl = el('span', 'menge', '0');
    const aendere = (d: number) => {
      menge.set(s.id, Math.max(0, Math.min(6, (menge.get(s.id) ?? 0) + d)));
      zahl.textContent = String(menge.get(s.id));
      los.disabled = ![...menge.values()].some(Boolean);
    };
    const minus = knopf('−', () => aendere(-1), 'zart');
    const plus = knopf('+', () => aendere(1), 'zart');
    minus.setAttribute('aria-label', `Weniger ${s.name}`);
    plus.setAttribute('aria-label', `Mehr ${s.name}`);
    r.append(minus, zahl, plus);
    e.append(t, m, r);
    k.append(e);
  }
  const unten = el('div', 'unten');
  const satt = st.gegessen <= 0 ? 'Heute noch nichts gegessen' : st.gegessen < TAGESBEDARF * 0.6 ? 'Schon etwas im Bauch' : 'Gut gestärkt';
  unten.append(el('span', '', satt), los);
  k.append(unten);
  sp.fenster.zeige(k, { titel: 'Klangküche' });
}

function laden(sp: Spiel): void {
  const st = sp.stand;
  const k = el('div', 'mahl');
  k.append(el('p', 'leer', `Du hast ${st.muenzen} Münzen. Pippa kauft auch Fundsachen für 3 Münzen das Stück.`));
  for (const [id, g] of Object.entries(GEGENSTAENDE)) {
    const hat = st.tasche[id] ?? 0;
    if (!g.preis && !(g.geschenk && hat)) continue;
    const e = el('div', 'eintrag');
    const t = el('i', 'tupfer');
    t.style.background = farbe(g.farbe);
    const m = el('div');
    m.append(el('b', '', g.name), el('span', '', g.text + (hat ? ` Du hast ${hat}.` : '')));
    const b = g.preis
      ? knopf(`${g.preis} Münzen`, () => {
          st.muenzen -= g.preis!;
          sp.quests.nimmAuf(id);
          sp.klang.fund();
          laden(sp);
        })
      : knopf('Verkaufen', () => {
          st.muenzen += 3;
          st.tasche[id]--;
          sp.klang.klick();
          laden(sp);
        }, 'zart');
    b.style.fontSize = '15px';
    b.disabled = !!g.preis && st.muenzen < g.preis;
    e.append(t, m, b);
    k.append(e);
  }
  sp.fenster.zeige(k, { titel: 'Tausendfachs Kramladen' });
}

async function finale(sp: Spiel): Promise<void> {
  const st = sp.stand;
  const q = sp.quests.passende('finale', () => true);
  if (!q) {
    await sp.fenster.frage('Singender Stein', st.merker.quest_grundton ? 'Der Stein summt ruhig und tief. Wenn du die Hand auflegst, atmet etwas sehr Großes langsam ein und aus.' : 'Der Stein summt einen Ton, der nicht ganz stimmt. Du weißt noch nicht, was er braucht.', ['Weiter']);
    sp.fenster.schliesse();
    return;
  }
  const sage = (t: string, w = ['Weiter']) => sp.fenster.frage('Der Grundton', t, w);
  await sage('Du legst den verschmolzenen Ton auf den Stein. Die ganze Höhle hält den Atem an. Dann beginnt tief unter dir etwas zu lauschen.');
  const e = await spieleFach(sp.fenster, 'klang', sp.klang, 'Der Grundton');
  if (!e) {
    await sage('Der Ton bricht ab, bevor er unten ankommt. Aber er hat dich gehört. Du kannst es noch einmal versuchen.');
    sp.fenster.schliesse();
    return;
  }
  const w = await sage('Der Grundton erfüllt die Höhle, den Turm, den Wald. Ein Auge, so groß wie der Innenhof, blinzelt im Dunkel unter dem Wasser. Die Insel ist halb wach und sieht dich freundlich an. Was singst du ihr zum Schluss?', ['Ein Schlaflied: „Träum weiter, wir passen auf dich auf.“', 'Einen Gruß: „Guten Morgen. Schön, dich kennenzulernen.“']);
  if (w === 0) {
    st.merker.insel_schlaeft = st.tag;
    await sage('Das Auge schließt sich. Ein warmer Seufzer hebt die ganze Insel um eine Handbreit und legt sie sanft wieder ab. Oben im Turm klingt der Kristall klarer als seit hundert Jahren.');
  } else {
    st.merker.insel_gegruesst = st.tag;
    await sage('Ein tiefes, glückliches Brummen antwortet. Du verstehst kein Wort und doch alles: „Guten Morgen, {name}. Bleibt ruhig. Ich trage euch gern.“ Dann gähnt sie und schläft lächelnd wieder ein.'.replace('{name}', st.name));
  }
  sp.klang.folge([50, 57, 62, 66, 69, 74, 78, 81], 0.28, 0.25);
  sp.questWeiter('grundton');
  await sage('Du hast das Geheimnis von Morgenklipp bewahrt. Das Leben an der Akademie geht weiter: mit Freundschaften, Festessen, neuen Zaubern und allem, was du noch nicht entdeckt hast.', ['Zurück ins Leben']);
  sp.fenster.schliesse();
  sp.speichere();
}
