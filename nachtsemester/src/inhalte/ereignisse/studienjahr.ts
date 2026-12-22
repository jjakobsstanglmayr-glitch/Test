import type { Ereignis, FachId, Kontext, Spiel } from '../../logik/typen'
import { datum } from '../../logik/kalender'
import { einreihen, notiz, noteAus, pruefungsPunkte, verwarnen, wert } from '../../logik/kern'
import { zwischen } from '../../logik/zufall'
import { FAECHER, WGS } from '../welt'

const AUFGABEN: Record<FachId, string[]> = {
  wolkenkunde: ['Vor dir hängt eine echte Wolke an einer Schnur. Aufgabe eins: Bestimmen Sie Art, Alter und Laune.', '„Zeichnen Sie eine Wolke, die es nicht gibt, und begründen Sie, warum nicht.“'],
  glaslehre: ['Auf dem Tisch stehen fünf Gläser. Eines davon wird in zwanzig Minuten platzen. „Welches?“, steht auf dem Blatt.', 'Du sollst ein Glas berechnen, das einen Orkan drei Jahre lang hält, und dann eines, das ihn wieder loslässt.'],
  blitzphysik: ['Die Prüfungsaufgabe ist an eine Batterie angeschlossen. Wer falsch antwortet, merkt es sofort.', 'Zwirner hat die Decke geöffnet. „Aufgabe drei kommt von oben“, sagt er vergnügt.'],
  windfuehrung: ['Du sollst eine Feder durch den Saal lenken, ohne dass jemand es merkt. Nebenan niest jemand.', 'Nkemelu flüstert die Aufgaben nur einmal. Der Wind trägt sie herum, man muss sie eben fangen.'],
  nebelrecht: ['„Ein Nebel zieht von Grundstück A nach B und vergisst dort einen Hut. Prüfen Sie die Ansprüche.“', 'Achtzehn Seiten Sachverhalt, eine Frage: „Wer war es?“'],
  tiefenkunde: ['Brandvik legt ein nasses Seil auf dein Pult. „Wie tief war es, und was hat daran gezogen?“', 'Die Aufgaben stehen auf der Innenseite eines beschlagenen Glases. Beim Lesen läuft es dir kalt den Rücken hinunter.'],
}
const setze = (s: Spiel, k: Kontext, extra: number) => { s.merker['p_' + k.fach!] = pruefungsPunkte(s, k.fach!) + extra }
const gefuehl = (s: Spiel, k: Kontext) => {
  const n = noteAus(s.merker['p_' + k.fach!])
  return n <= 1.7 ? 'Du gibst als Erstes ab und weißt: Das saß.' : n <= 3 ? 'Eine Aufgabe war gemein, der Rest lief ordentlich.' : n <= 4 ? 'Du hast viel geschrieben und wenig geglaubt. Es könnte reichen.' : 'Das Blatt blieb weißer als der Nebel vor dem Fenster.'
}

export const studienjahr: Ereignis[] = [
  {
    id: 'ankunft', titel: 'Vierhundert Stufen', einmalig: true,
    text: (s) => `Die Klippentreppe von Unterwind zur Sturmwarte hat vierhundert Stufen, und auf jeder einzelnen bereust du deinen Koffer. Oben steht eine Frau im Sturmmantel und mustert dich wie eine Wetterlage.\n\n„Ferrant. Rektorin. Sie sind spät, der Regen war pünktlich.“ Sie drückt dir ein leeres Glas in die Hand. „Sieben Jahre. Füllen Sie es.“\n\nDeine WG: ${WGS[s.wg].name}.`,
    optionen: [
      { text: '„Womit soll ich es füllen?“', ergebnis: { text: 'Sie hebt eine Braue. „Eine gute erste Frage. Die meisten fragen nach dem Bad.“', werte: { wissen: 2 }, gunst: { odile: 3 }, merke: { odile_frage: 1 } } },
      { text: 'Das Glas in den Wind halten', probe: ['magie', 12], ergebnis: { text: 'Eine Bö springt hinein und wirbelt wie ein kleiner Hund. Hinter dir pfeift jemand anerkennend.', werte: { magie: 3, ruf: 3 } }, daneben: { text: 'Der Wind nimmt dir das Glas aus der Hand. Ferrant fängt es, ohne hinzusehen. „Morgen dann.“', werte: { laune: -2, magie: 1 } } },
      { text: 'Erst mal hinsetzen', ergebnis: { text: 'Du sinkst auf deinen Koffer. Pim aus dem Dachboden setzt sich dazu und teilt wortlos ein Käsebrot mit dir.', werte: { gesundheit: 3, laune: 3 }, bez: { pim: 8 } } },
    ],
  },
  {
    id: 'neues-jahr', titel: 'Ein neues Studienjahr',
    text: (s) => { const j = datum(s.tag).jahr; return `Jahr ${j} an der Sturmwarte. ${['', '', 'Die Neuen schleppen Koffer herauf und sehen aus wie du damals. Du zeigst einer Person den falschen Weg zum Bad, der Tradition wegen.', 'Langsam grüßen dich auch die Türen. Du kennst die Stufe, die knarrt, und die, die lügt.', 'Halbzeit rückt näher. In deinem Schrank stehen mehr Gläser als Hemden.', 'Ab jetzt darfst du Tiefenkunde hören. Der Saal liegt drei Stockwerke unter dem Keller.', 'Man fragt dich um Rat. Du gibst ihn und hoffst, dass er stimmt.', 'Dein letztes Jahr. Das leere Glas von damals steht noch immer auf dem Fensterbrett.'][j]}\n\nWas nimmst du dir vor?` },
    optionen: [
      { text: 'Bessere Noten', ergebnis: { text: 'Du kaufst Hefte, spitzt Stifte und legst einen Plan an. Der Plan ist wunderschön.', werte: { wissen: 3 }, merke: { vorsatz_noten: 1 } } },
      { text: 'Mehr Menschen', ergebnis: { text: 'Du klopfst am ersten Abend an jede Tür im Gang. Vier gehen auf.', werte: { ausstrahlung: 3, laune: 3 } } },
      { text: 'Mehr Schlaf', ergebnis: { text: 'Du hängst dickere Vorhänge auf. Der Mond nimmt es persönlich.', werte: { gesundheit: 6 } } },
      { text: 'Stärker werden', ergebnis: { text: 'Du steigst aufs Dach und fängst die erste Bö des Jahres mit bloßen Händen.', werte: { magie: 3 } } },
    ],
  },
  {
    id: 'pruefung', titel: 'Prüfung: {fach}',
    text: (s, k) => `Der Prüfungssaal ist so still, dass man die Tinte trocknen hört. ${AUFGABEN[k.fach!][datum(s.tag).jahr % 2]}\n\nDein Lernstand: ${Math.round(s.lernstand[k.fach!] ?? 0)} von 100.`,
    optionen: [
      { text: 'Ruhig und ehrlich schreiben', ergebnis: { text: gefuehl, wirkung: (s, k) => setze(s, k, zwischen(-4, 7)) } },
      { text: 'Kreativ antworten und hoffen', ergebnis: { text: gefuehl, wirkung: (s, k) => setze(s, k, zwischen(-16, 19)) } },
      { text: 'Beim Nebentisch abschreiben', probe: ['ausstrahlung', 34], ergebnis: { text: 'Ein Hüsteln, ein schräger Blick, eine Seite Gold. Niemand hat etwas gemerkt. Dein Nebentisch schon.', wirkung: (s, k) => setze(s, k, 20), merke: { geschummelt: 1 }, spaeter: { id: 'mitwisser', tage: [18, 40] } }, daneben: { text: 'Ein Schatten fällt auf dein Blatt. {lehr} nimmt es dir aus der Hand. „Nicht bestanden. Und das Rektorat erfährt es.“', verwarnung: 1, werte: { ruf: -7, laune: -8 }, merke: { erwischt: 1 } } },
      { text: 'Das Spickglas benutzen', braucht: (s) => (s.dinge.spickglas ?? 0) > 0, probe: ['ruf', 0], ergebnis: { text: 'Das Glas flüstert dir die Antworten ins Ohr, mit leichtem Hafenakzent. Fehlerfrei.', wirkung: (s, k) => { s.dinge.spickglas--; setze(s, k, 36) }, merke: { geschummelt: 1 } }, daneben: { text: 'Das Spickglas flüstert zu laut. Der ganze Saal hört: „Aufgabe vier, Unterpunkt b!“ Stille. Dann Schritte.', verwarnung: 1, werte: { ruf: -9 }, merke: { erwischt: 1 }, wirkung: (s) => { s.dinge.spickglas-- } } },
      { text: 'Aufstehen und gehen', ergebnis: { text: 'Draußen scheint die Sonne auf die falsche Entscheidung. Es fühlt sich trotzdem kurz herrlich an. Die Prüfung gilt als nicht bestanden.', werte: { laune: 5, ruf: -2 } } },
    ],
  },
  {
    id: 'mitwisser', titel: 'Jemand hat es gesehen', figur: 'bekannt',
    text: '{F} setzt sich neben dich und schiebt dir einen Zettel hin. Darauf steht nur der Name der Prüfung, in der du abgeschrieben hast. „Schöne Note. Ich schreibe übrigens auch gern gute Noten“, sagt {er}.',
    optionen: [
      { text: 'Schweigegeld zahlen (15 Tropfen)', braucht: (s) => s.werte.geld >= 15, ergebnis: { text: '{F} zählt nach und verschwindet. Du fühlst dich leichter, aber nur in der Tasche.', werte: { geld: -15, laune: -4 } } },
      { text: 'Alles selbst melden', ergebnis: { text: 'Im Rektorat ist es lange still. „Mut zur falschen Zeit ist auch Mut“, sagt Ferrant. Du kommst mit einer Nachprüfung und einem roten Kopf davon.', werte: { ruf: 5, laune: -3 }, gunst: { odile: 5 }, merke: { ehrlich: 1 } } },
      { text: '„Beweis es doch.“', probe: ['ausstrahlung', 45], ergebnis: { text: '{F} blinzelt zuerst. Damit ist es erledigt.', naehe: -8, werte: { ausstrahlung: 1 } }, daneben: { text: '{F} kann es beweisen. Am Nachmittag liegt die Verwarnung in deinem Fach.', naehe: -10, verwarnung: 1, werte: { ruf: -5 } } },
      { text: 'Anbieten, gemeinsam zu lernen', ergebnis: { text: '{F} schaut überrascht, dann erleichtert. „Ich verstehe das Kapitel mit den Fallwinden wirklich nicht.“', naehe: 9, lern: 3 } },
    ],
  },
  {
    id: 'zeugnis', titel: 'Das Zeugnis',
    text: (s) => { const z = s.zeugnisse.at(-1)!; const f = (n: number) => n.toFixed(1).replace('.', ','); return `Die Noten hängen im Wind über dem Innenhof, jeder Zettel findet seinen Besitzer.\n\n${z.noten.map((n) => `${FAECHER[n.fach].name}: ${f(n.note)}`).join('\n')}\n\nDurchschnitt: ${f(z.schnitt)}. ${z.schnitt <= 1.5 ? 'Dein Zettel hat einen Goldrand.' : z.schnitt <= 2.7 ? 'Solide. Dein Zettel flattert zufrieden.' : z.schnitt <= 4 ? 'Bestanden ist bestanden.' : 'Der Zettel wollte dir erst gar nicht in die Hand.'}${s.probezeit === 1 ? '\n\nZwei Fächer nicht bestanden: Du stehst unter Probezeit. Passiert das im nächsten Semester wieder, musst du gehen.' : ''}` },
    optionen: [
      { text: 'Einrahmen', braucht: (s) => s.zeugnisse.at(-1)!.schnitt <= 2.3, ergebnis: { text: 'Du hängst den Zettel über dein Bett. Er raschelt nachts stolz.', werte: { laune: 8 } } },
      { text: 'Feiern gehen', ergebnis: { text: 'Egal was draufsteht: Es ist vorbei. Unterwind leuchtet, und ihr singt auf der Mole.', werte: { laune: 7, geld: -4 } } },
      { text: 'Fehler nacharbeiten', ergebnis: { text: 'Du gehst jede rote Stelle durch. Ab der zwölften findest du sie fast freundlich.', werte: { wissen: 3, laune: -2 } } },
    ],
  },
  {
    id: 'leistung-raus', titel: 'Der letzte Aushang',
    text: 'Zum zweiten Mal in Folge bist du in mehreren Fächern durchgefallen. Im Rektorat steht dein Koffer schon neben dem Stuhl. Ferrant sieht aus dem Fenster. „Haben Sie noch etwas zu sagen, {name}?“',
    optionen: [
      { text: 'Um eine letzte Chance bitten', probe: ['ruf', 48], ergebnis: { text: '„Drei Ihrer Dozierenden haben sich für Sie verbürgt“, sagt sie schließlich. „Ein Semester. Keinen Tag mehr.“', wirkung: (s) => { s.probezeit = 1 }, werte: { laune: -5 }, merke: { gerettet: 1 } }, daneben: { text: '„Die Sturmwarte dankt Ihnen für den Versuch“, sagt sie, und es klingt nicht einmal kalt. Vierhundert Stufen abwärts gehen schneller als aufwärts.', merke: { ende_rauswurf: 1 } } },
      { text: 'Erhobenen Hauptes gehen', ergebnis: { text: 'Du gibst ihr das Glas vom ersten Tag zurück. Sie schüttelt den Kopf und schließt deine Finger darum.', merke: { ende_rauswurf: 1 } } },
    ],
  },
  {
    id: 'anhoerung', titel: 'Anhörung im Nebelsaal',
    text: (s) => `Drei Verwarnungen. Im Nebelsaal sitzen sieben Lehrende hinter sieben Kerzen, und nur die in der Mitte flackert nicht: Ferrants.\n\n„${s.merker.anhoerungen ? 'Schon wieder Sie.' : 'Wir entscheiden heute, ob Sie bleiben.'}“`,
    optionen: [
      { text: 'Reue zeigen', probe: ['ausstrahlung', 38], ergebnis: { text: 'Deine Stimme zittert, aber sie trägt. Vier Kerzen gehen auf Grün. Du bleibst, auf Bewährung und mit Küchendienst.', werte: { laune: -5, ruf: -3 }, merke: { anhoerungen: 1 }, wirkung: (s) => verwarnen(s, -2) }, daneben: { text: 'Sie haben solche Reden schon oft gehört. Fünf Kerzen erlöschen.', wirkung: (s) => rausOderGnade(s) } },
      { text: 'Auf deine Leistungen verweisen', probe: ['ruf', 46], ergebnis: { text: 'Muckenfuß findet einen Paragrafen, der dich rettet. Er wirkt selbst überrascht.', merke: { anhoerungen: 1 }, wirkung: (s) => verwarnen(s, -1) }, daneben: { text: '„Gerade deshalb ist es enttäuschend“, sagt Vossberg.', wirkung: (s) => rausOderGnade(s) } },
      { text: 'Eine Empfehlung vorlegen', braucht: (s) => (s.merker.empfehlungen ?? 0) > 0, ergebnis: { text: 'Der Brief wandert von Hand zu Hand. Er ist besser, als du es gerade verdienst. Du bleibst, aber der Brief ist verbraucht.', merke: { anhoerungen: 1, empfehlungen: -1 }, wirkung: (s) => verwarnen(s, -2) } },
    ],
  },
  {
    id: 'krank', titel: 'Krankenflügel',
    text: 'Du wachst zwischen gestärkten Laken auf. Über dem Bett hängt eine kleine, warme Wolke, die nach Kamille riecht. Schwester Hildburg notiert etwas und schüttelt dabei den Kopf. „Sie sind kein Glas. Man kann Sie nicht einfach nachfüllen.“',
    optionen: [
      { text: 'Brav liegen bleiben', ergebnis: { text: 'Du schläfst sechzehn Stunden, isst Grießbrei und wirst wieder ein Mensch.', werte: { gesundheit: 34, laune: 4 }, lern: -5 } },
      { text: 'Die gute Medizin bezahlen (20 Tropfen)', braucht: (s) => s.werte.geld >= 20, ergebnis: { text: 'Sie schmeckt nach Metall und Sommer. Am Abend stehst du wieder.', werte: { gesundheit: 42, geld: -20 } } },
      { text: 'Heimlich weiterlernen', ergebnis: { text: 'Du liest unter der Decke. Hildburg nimmt dir erst das Buch ab, dann die Lampe, dann die zweite Lampe.', werte: { gesundheit: 20, wissen: 2 }, lern: 2 } },
    ],
  },
  {
    id: 'krise', titel: 'Grau in Grau',
    text: 'Seit Tagen fühlt sich alles an wie nasse Watte. Du sitzt auf der Kellertreppe und weißt nicht mehr genau, warum du eigentlich hier bist.',
    optionen: [
      { text: 'Jemandem davon erzählen', ergebnis: { text: (s) => `Es dauert, bis die Worte kommen. Dann sitzt da plötzlich halb ${WGS[s.wg].name} neben dir auf der Treppe, mit Decken und Tee, und niemand hat eine Lösung. Es hilft trotzdem.`, werte: { laune: 26 } } },
      { text: 'Zur Seelsorge am Leuchtfeuer gehen', ergebnis: { text: 'Der alte Leuchtfeuerwärter hört zu, bis die Lampe einmal rundum ist. „Wetter“, sagt er, „geht vorbei. Aber man muss nicht allein darin stehen.“ Ihr macht einen Termin für nächste Woche.', werte: { laune: 22, gesundheit: 4 } } },
      { text: 'Ein paar Tage raus', ergebnis: { text: 'Du nimmst das erste Boot und fährst die Küste entlang, bis du wieder Hunger hast. Der Stoff läuft dir davon, aber du läufst ihm wieder nach.', werte: { laune: 30, geld: -5 }, lern: -5 } },
    ],
  },
  {
    id: 'mahnung', titel: 'Post von der Quästur',
    text: (s) => `Ein Umschlag mit schwarzem Siegel. Du schuldest der Sturmwarte ${Math.abs(Math.round(s.werte.geld))} Tropfen. Unterschrieben hat ein gewisser „Fröhlich, Kassenwart“, der Name täuscht.`,
    optionen: [
      { text: 'Küchendienst ableisten', ergebnis: { text: 'Neun Abende Kartoffeln. Du kannst sie jetzt am Klang unterscheiden.', werte: { geld: 45, laune: -7, gesundheit: -3 } } },
      { text: 'Gläser verpfänden', ergebnis: { text: 'Deine schönsten Unwetter wandern über den Tresen. Der Pfandleiher schüttelt eines und lächelt.', werte: { geld: 55, magie: -3 } } },
      { text: 'Den Brief verbrennen', ergebnis: { text: 'Der nächste Brief ist aus Blech. Beigelegt ist eine Verwarnung.', verwarnung: 1, werte: { ruf: -4, laune: 2 } } },
    ],
  },
  {
    id: 'ferien-winter', titel: 'Stillmond',
    text: 'Vier Wochen ohne Vorlesungen. Die Sturmwarte hält Winterschlaf, nur die Heizung und ein paar Hartnäckige bleiben wach. Womit fängst du an?',
    optionen: [
      { text: 'Bei den Gebliebenen bleiben', ergebnis: { text: 'Ihr schiebt im großen Saal die Tische zusammen und kocht jeden Abend für die, die gerade da sind.', werte: { laune: 10 }, bez: { kim: 6, noor: 6, toivo: 6 } } },
      { text: 'Im Archiv aushelfen (20 Tropfen)', ergebnis: { text: 'Du entstaubst zweihundert Jahre Regen. In Regal 40 steht ein Glas, das laut Etikett „nichts“ enthält. Es ist warm.', werte: { geld: 20, wissen: 3 }, merke: { archivglas: 1 } } },
      { text: 'Eistauchen mit Kim', ergebnis: { text: 'Kim springt zuerst, natürlich. Danach seid ihr drei Stunden lang unbesiegbar.', werte: { gesundheit: 7, laune: 4 }, bez: { kim: 8 } } },
    ],
  },
  {
    id: 'ferien-sommer', titel: 'Blaumond',
    text: 'Sommerferien. Das Wolkenmeer liegt so flach da, dass die Schwalben darauf landen wollen. Ein ganzer Monat gehört dir.',
    optionen: [
      { text: 'Auf einem Wolkenkutter anheuern', probe: ['gesundheit', 45], ergebnis: { text: 'Drei Wochen Wind, Zwieback und Sonnenaufgänge. Am Ende darfst du ans Steuer.', werte: { geld: 28, magie: 3, gesundheit: 4 } }, daneben: { text: 'Du bist drei Wochen lang seekrank, was auf Wolken als besondere Leistung gilt.', werte: { geld: 18, gesundheit: -8 } } },
      { text: 'Mit Freunden zelten', ergebnis: { text: 'Mattis spielt, Bruno backt Stockbrot, Elif erklärt den Himmel. Niemand will zuerst schlafen.', werte: { laune: 13 }, bez: { mattis: 7, bruno: 7, elif: 7 } } },
      { text: 'Vorlernen', ergebnis: { text: 'Du sitzt mit den Büchern in der Hängematte. Es ist schöner, als du zugeben würdest.', werte: { wissen: 5, laune: -1 } } },
    ],
  },
  {
    id: 'abschlussfeier', titel: 'Das letzte Glas', einmalig: true,
    text: 'Sieben Jahre. Auf der Klippe brennen Laternen, eine für jede Person deines Jahrgangs. Odile Ferrant geht die Reihe ab und bleibt vor dir stehen.\n\n„Damals haben Sie von mir ein leeres Glas bekommen.“ Sie hält die Hand auf. „Zeigen Sie mal.“',
    optionen: [
      { text: 'Es ihr geben', ergebnis: { text: 'Sie hält es gegen das Licht, lange. „Voll“, sagt sie, und das eine Wort ist das größte Lob, das du je von ihr bekommen hast.', merke: { ende_abschluss: 1, glas_gegeben: 1 }, wirkung: (s) => notiz(s, 'Abschluss an der Sturmwarte.') } },
      { text: 'Es ins Wolkenmeer werfen', ergebnis: { text: 'Das Glas fällt, und diesmal hörst du etwas: ein Klingen, weit unten, wie eine Antwort. Ferrant lächelt. Du hast es genau gesehen.', merke: { ende_abschluss: 1, glas_geworfen: 1 }, wirkung: (s) => notiz(s, 'Abschluss an der Sturmwarte.') } },
      { text: 'Es behalten', ergebnis: { text: '„Gut“, sagt sie. „Wer fertig ist, gibt es her. Sie sind nicht fertig.“ Es klingt wie ein Segen.', merke: { ende_abschluss: 1, glas_behalten: 1 }, wirkung: (s) => notiz(s, 'Abschluss an der Sturmwarte.') } },
    ],
  },
  {
    id: 'fundstueck', titel: 'Es kommt anders',
    text: 'Du setzt deinen Plan in die Tat um, jedenfalls fast. Auf halbem Weg rollt dir ein versiegeltes Glas vor die Füße. Darin schläft eine winzige, rosafarbene Wolke.',
    optionen: [
      { text: 'Freilassen', ergebnis: { text: 'Sie gähnt, dreht eine Runde um deinen Kopf und regnet dir dankbar auf die Schuhe.', werte: { laune: 5, magie: 1 } } },
      { text: 'Verkaufen', ergebnis: { text: 'Der Händler zahlt gut. Die Wolke schaut dir vorwurfsvoll nach.', werte: { geld: 12, laune: -2 } } },
      { text: 'Im Fundbüro abgeben', ergebnis: { text: 'Zwei Tage später bedankt sich eine sehr erleichterte Forscherin öffentlich bei dir.', werte: { ruf: 4 } } },
    ],
  },
  {
    id: 'razzia', titel: 'Lichtkegel', figur: undefined,
    text: 'Die Hafenwache! Ein Lichtkegel gleitet über den dritten Steg und bleibt genau zwischen dir und den Kisten stehen.',
    optionen: [
      { text: 'Ins Hafenbecken springen', probe: ['gesundheit', 42], ergebnis: { text: 'Kalt, dunkel, still. Als du auftauchst, sind Wache und Ware weg, aber du bist frei.', werte: { gesundheit: -8, geld: -6 } }, daneben: { text: 'Du tauchst direkt neben dem Wachboot auf. Man reicht dir eine Decke und ein Protokoll.', verwarnung: 1, werte: { gesundheit: -10, ruf: -8, geld: -12 } } },
      { text: 'Hinter Nebel verschwinden', zauber: 'nebelschleier', ergebnis: { text: 'Du ziehst den Nebel hoch wie eine Bettdecke. Die Wache läuft an dir vorbei und entschuldigt sich sogar.', werte: { magie: 2, laune: 4 } } },
      { text: 'Freundlich grüßen', probe: ['ausstrahlung', 50], ergebnis: { text: '„Einmachgläser für die Uni-Küche“, sagst du. Der Wachmann hilft dir tragen.', werte: { ausstrahlung: 2, geld: 6 } }, daneben: { text: 'Er öffnet ein Einmachglas. Ein Hagelschauer mischt seine Mütze auf. Das wird teuer.', verwarnung: 1, werte: { geld: -20, ruf: -6 } } },
      { text: 'Die Wache schmieren (18 Tropfen)', braucht: (s) => s.werte.geld >= 18, ergebnis: { text: 'Das Licht wandert weiter. Ab jetzt kennt man dich hier, in beide Richtungen.', werte: { geld: -18 }, merke: { bestochen: 1 }, spaeter: { id: 'wache-nochmal', tage: [30, 60] } } },
    ],
  },
  {
    id: 'wache-nochmal', titel: 'Ein alter Bekannter',
    text: 'Der bestochene Wachmann lehnt an der Klippentreppe und kaut Lakritz. „Meine Tochter will an die Sturmwarte. Sie könnten ihr doch ein bisschen helfen. Unter Freunden.“',
    optionen: [
      { text: 'Der Tochter Nachhilfe geben', ergebnis: { text: 'Sie ist klüger als ihr Vater und schneller als du. Am Ende lernst du auch etwas.', werte: { wissen: 3, laune: 2, ruf: 2 } } },
      { text: 'Ablehnen', ergebnis: { text: '„Schade“, sagt er. Eine Woche später liegt ein anonymer Hinweis im Rektorat.', verwarnung: 1, werte: { ruf: -3 } } },
      { text: 'Ihn an seine eigene Akte erinnern', probe: ['ausstrahlung', 48], ergebnis: { text: 'Er verschluckt sein Lakritz. Ihr seid quitt.', werte: { ausstrahlung: 2 } }, daneben: { text: 'Er lacht nur. „Wem glaubt man wohl?“ Am Ende zahlst du doch.', werte: { geld: -16, laune: -4 } } },
    ],
  },
]
function rausOderGnade(s: Spiel) {
  if (s.merker.anhoerungen || s.werte.ruf < 25) { s.merker.ende_rauswurf = 1; notiz(s, 'Rauswurf nach der Anhörung.') }
  else { s.merker.anhoerungen = 1; verwarnen(s, -1); wert(s, 'laune', -12); wert(s, 'ruf', -8); einreihen(s, 'gnade') }
}
export const gnade: Ereignis = {
  id: 'gnade', titel: 'Eine Kerze zu wenig',
  text: 'Fünf Kerzen sind aus, es hätten sechs sein müssen. Ferrant hat ihre brennen lassen. „Beim nächsten Mal puste ich selbst“, sagt sie im Hinausgehen.',
  optionen: [
    { text: 'Danke sagen', ergebnis: { text: '„Danken Sie mir mit Langeweile. Ich will ein Jahr lang nichts von Ihnen hören.“', gunst: { odile: 2 }, werte: { laune: 3 } } },
    { text: 'Schweigend gehen', ergebnis: { text: 'Draußen regnet es. Du lässt dich nass werden, bis das Herzklopfen aufhört.', werte: { laune: -1 } } },
  ],
}
