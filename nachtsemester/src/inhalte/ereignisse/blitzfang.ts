import type { Ereignis, Kontext, Spiel } from '../../logik/typen'
import { einreihen, notiz, wert } from '../../logik/kern'
import { chance, ganz } from '../../logik/zufall'
import { EIGENES_TEAM } from '../welt'

const LAGEN = [
  'Der erste Blitz tastet sich an den Fangstangen entlang. Euer Drachen steht gut, der von {gegner} steht höher.',
  'Hagel. Das Dach ist glatt, eine Leine hat sich um den Schornstein gewickelt, und {gegner} lacht.',
  'Gleißendes Licht, zwei Blitze gleichzeitig. Fünf Leute schreien fünf verschiedene Anweisungen.',
  'Der Wind dreht. Für drei Sekunden gehört der Himmel niemandem.',
  'Letzte Wolke, letzter Blitz. Auf den Nachbardächern sitzen die Leute mit Decken und halten den Atem an.',
]
function naechsteRunde(s: Spiel, k: Kontext, wir: number, gegner: number) {
  const n: Kontext = { ...k, punkte: (k.punkte ?? 0) + wir, gegnerPunkte: (k.gegnerPunkte ?? 0) + gegner, runde: (k.runde ?? 1) + 1 }
  einreihen(s, n.runde! > 3 ? 'turnier-ende' : 'turnier', n, true)
}

export const blitzfang: Ereignis[] = [
  {
    id: 'probespiel', titel: 'Probespiel',
    text: 'Wanda Glück wartet auf dem Dach, zwei verschiedene Socken, ein Klemmbrett. „Drei Anläufe, ein Blitz. Wer das Glas fallen lässt, wischt es auf.“ Es donnert, als hätte sie es bestellt.',
    optionen: [
      { text: 'Hoch und schnell fliegen', probe: ['training', 24], ergebnis: { text: 'Dein Drachen schießt in die Wolke, das Glas glüht auf. Wanda macht einen Haken. „Ersatzbank. Mittwochs und samstags. Bring Handschuhe mit.“', werte: { laune: 10, ruf: 4 }, bez: { wanda: 8 }, wirkung: (s) => { s.blitz.kader = true; notiz(s, 'Aufnahme in den Kader der Querschläger') } }, daneben: { text: 'Zu hoch, zu schnell, zu nass. „Trainier weiter und komm wieder“, sagt Wanda, und sie meint es ernst.', werte: { laune: -5 }, training: 3 } },
      { text: 'Geduldig auf den richtigen Moment warten', probe: ['training', 18], ergebnis: { text: 'Zwei Anläufe nichts. Beim dritten kommt der Blitz fast von allein. „Nerven hast du“, sagt Wanda. „Du bist drin.“', werte: { laune: 8, ruf: 3 }, bez: { wanda: 6 }, wirkung: (s) => { s.blitz.kader = true; notiz(s, 'Aufnahme in den Kader der Querschläger') } }, daneben: { text: 'Du wartest so geduldig, dass das Gewitter vorüberzieht. Alle klatschen höflich in die Stille.', werte: { laune: -4 }, training: 2 } },
      { text: 'Doch nicht antreten', ergebnis: { text: 'Du gibst die Leine zurück. Die Anmeldung bleibt nicht stehen, aber das Dach läuft nicht weg.', werte: { laune: 1 }, wirkung: (s) => { s.blitz.angemeldet = false } } },
    ],
  },
  {
    id: 'stammplatz', titel: 'Fünf von acht',
    text: 'Der Aushang fürs nächste Turnier: fünf Namen, acht Hoffnungen. Wanda winkt dich heran. „Ein Platz ist offen. Überzeug mich.“',
    optionen: [
      { text: 'Auf dem Dach vorführen, was du kannst', probe: ['training', 40], ergebnis: { text: 'Drei Blitze in vier Minuten. Wanda schreibt deinen Namen mit Tinte statt mit Bleistift.', werte: { laune: 9, ruf: 6 }, wirkung: (s) => { s.blitz.stamm = true; notiz(s, 'Stammplatz bei den Querschlägern') } }, daneben: { text: 'Die Leine reißt im falschen Moment. „Nächsten Monat“, sagt sie.', werte: { laune: -5 }, training: 3 } },
      { text: 'Mit Teamgeist argumentieren', probe: ['ausstrahlung', 42], ergebnis: { text: '„Du redest zu viel“, sagt Wanda. „Aber das Team lacht, wenn du da bist.“ Stammplatz.', werte: { laune: 8, ruf: 4 }, wirkung: (s) => { s.blitz.stamm = true; notiz(s, 'Stammplatz bei den Querschlägern') } }, daneben: { text: '„Reden fängt keine Blitze.“ Der Bleistift bleibt über einem anderen Namen stehen.', werte: { laune: -4 } } },
    ],
  },
  {
    id: 'kapitaen', titel: 'Die Armbinde',
    text: 'Wanda legt eine angesengte Armbinde vor dich. „Ich mach’s nicht mehr. Zu viele Socken im Kopf. Das Team hat abgestimmt, und die meisten haben deinen Namen richtig geschrieben.“',
    optionen: [
      { text: 'Annehmen', probe: ['ruf', 34], ergebnis: { text: 'Die Binde riecht nach Rauch und passt. Ab jetzt schauen in jeder Wolke vier Leute zuerst auf dich.', werte: { ruf: 9, laune: 9 }, wirkung: (s) => { s.blitz.kapitaen = true; notiz(s, 'Kapitänsbinde der Querschläger') } }, daneben: { text: 'Zwei aus dem Team murren. Ihr einigt euch auf ein halbes Jahr Bedenkzeit.', werte: { laune: -4 } } },
      { text: 'Wanda überreden, zu bleiben', ergebnis: { text: 'Du kaufst ihr ein drittes, glückliches Paar Socken. Sie bleibt und vergisst dir das nie.', bez: { wanda: 18 }, werte: { geld: -3, laune: 4 } } },
    ],
  },
  {
    id: 'ersatzbank', titel: 'Ersatzbank gegen {gegner}',
    text: 'Du sitzt mit Decke und Ersatzleine am Rand. Drei Runden lang passiert dir nichts. Dann rutscht Toivo aus und hält sich den Knöchel. Wanda dreht sich zu dir um.',
    optionen: [
      { text: 'Aufs Dach rennen', probe: ['training', 32], ergebnis: { text: 'Ein Blitz, ein Griff, ein Glas voll Licht. Ihr gewinnt mit einem Punkt, und es ist deiner.', werte: { ruf: 8, laune: 10 }, training: 3, wirkung: (s) => { s.blitz.siege++ } }, daneben: { text: 'Du gibst alles. {gegner} gibt mehr. Toivo humpelt herüber und teilt seine Schokolade mit dir.', bez: { toivo: 8 }, werte: { laune: -2 }, training: 3, wirkung: (s) => { s.blitz.niederlagen++ } } },
      { text: 'Toivo verarzten und anfeuern', ergebnis: { text: 'Du wickelst den Knöchel und brüllst dich heiser. Zu viert reicht es für ein Unentschieden, das sich anfühlt wie ein Sieg.', bez: { toivo: 12, wanda: 4 }, werte: { laune: 5 } } },
    ],
  },
  {
    id: 'turnier', titel: `${EIGENES_TEAM} gegen {gegner}`,
    text: (_s, k) => `${k.variante === 9 ? 'FINALE. ' : ''}Runde ${k.runde} von 3. Stand ${k.punkte} zu ${k.gegnerPunkte}.\n\n${k.runde === 3 ? LAGEN[4] : LAGEN[((k.variante ?? 0) + (k.runde ?? 1)) % 4]}`,
    optionen: [
      { text: 'Steigen lassen, alles auf einen Blitz', probe: ['training', 80], ergebnis: { text: 'Der Drachen verschwindet im Weiß. Dann ein Schlag, der durch die Schuhsohlen geht, und ein Glas so hell, dass Schatten Schatten werfen. Zwei Punkte!', wirkung: (s, k) => { wert(s, 'ruf', 1); naechsteRunde(s, k, 2, chance(0.35) ? 1 : 0) } }, daneben: { text: 'Zu gierig. Die Leine brennt durch, und {gegner} pflückt sich euren Blitz.', werte: { gesundheit: -3 }, wirkung: (s, k) => naechsteRunde(s, k, 0, ganz(1, 2)) } },
      { text: 'Sauber und sicher fangen', probe: ['training', 56], ergebnis: { text: 'Kein Kunststück, nur Handwerk. Ein Punkt im Glas.', wirkung: (s, k) => naechsteRunde(s, k, 1, chance(0.45) ? 1 : 0) }, daneben: { text: 'Der Blitz schlägt eine Handbreit daneben ein. Es riecht nach verbranntem Moos.', wirkung: (s, k) => naechsteRunde(s, k, 0, 1) } },
      { text: 'Das Team ansagen lassen und decken', probe: ['ausstrahlung', 54], ergebnis: { text: 'Du brüllst drei Namen und eine Richtung. Vier Leute werden zu einem Tier mit acht Händen. Punkt, und {gegner} geht leer aus.', bez: { wanda: 3 }, wirkung: (s, k) => naechsteRunde(s, k, 1, 0) }, daneben: { text: 'Links! Nein, das andere Links! {gegner} bedankt sich.', wirkung: (s, k) => naechsteRunde(s, k, 0, 1) } },
      { text: 'Lichtbogen spannen', zauber: 'lichtbogen', ergebnis: { text: 'Du verbindest zwei Fangstangen mit einem stehenden Blitz. Die Schiedsleute blättern im Regelheft. Es steht nicht drin. Zwei Punkte.', wirkung: (s, k) => naechsteRunde(s, k, 2, 0) } },
    ],
  },
  {
    id: 'turnier-ende', titel: 'Abpfiff gegen {gegner}',
    text: (_s, k) => { const d = k.punkte! - k.gegnerPunkte!; return `Endstand ${k.punkte} zu ${k.gegnerPunkte}. ${d > 0 ? (k.variante === 9 ? 'Der Pokal ist eine verbeulte Suppenkelle, und sie gehört euch!' : 'Gewonnen! Das Dach bebt, jemand weint in deine Kapuze.') : d < 0 ? 'Verloren. Der Regen hat wenigstens den Anstand, stärker zu werden.' : 'Unentschieden. Beide Teams behaupten, gewonnen zu haben.'}` },
    optionen: [
      { text: 'Mit dem Team feiern oder trauern', ergebnis: { text: 'In der Hafenkneipe gibt es ein Lied für Siege und eins für Niederlagen. Die Melodie ist dieselbe.', werte: { geld: -4, laune: 6 }, bez: { wanda: 4, toivo: 4 }, wirkung: wertung } },
      { text: 'Dem anderen Team die Hand geben', ergebnis: { text: 'Nasse Handschuhe, ehrlicher Druck. „Bis nächstes Mal“, sagt ihre Kapitänin.', werte: { ruf: 4 }, wirkung: wertung } },
      { text: 'Sofort die Fehler durchgehen', ergebnis: { text: 'Du zeichnest Leinenwinkel auf eine Serviette, bis die Lampen ausgehen.', training: 5, werte: { laune: -1 }, wirkung: wertung } },
    ],
  },
  {
    id: 'leine-angesengt', titel: 'Angesengte Leine', bei: ['blitzfang'], wenn: (s) => s.blitz.kader,
    text: 'Vor dem Training merkst du, dass deine Lenkleine angeschnitten ist. Kein Verschleiß, ein sauberer Schnitt.',
    optionen: [
      { text: 'Still ersetzen und die Augen offen halten', probe: ['wissen', 35], ergebnis: { text: 'Drei Tage später siehst du, wer im Schuppen herumschleicht: jemand von der Nordnadel. Wanda regelt das. Laut.', werte: { ruf: 4 }, bez: { wanda: 6 } }, daneben: { text: 'Du findest niemanden, nur eine zweite angeschnittene Leine. Ab jetzt schlaft ihr abwechselnd im Schuppen.', werte: { gesundheit: -3 }, training: 2 } },
      { text: 'Viktor beschuldigen', ergebnis: { text: 'Viktor wird blass vor Wut. „Ich gewinne ungern knapp, aber ich betrüge nie.“ Er sagt die Wahrheit, das siehst du sofort.', bez: { viktor: -12 }, werte: { ruf: -4 } } },
      { text: 'Mit der Leine trotzdem fliegen', probe: ['gesundheit', 60], ergebnis: { text: 'Sie hält. Das Team nennt dich ab jetzt „Seidenfaden“.', werte: { ruf: 5 } }, daneben: { text: 'Sie hält nicht.', werte: { gesundheit: -12, laune: -4 } } },
    ],
  },
  {
    id: 'moewe', titel: 'Die Möwe Admiral', bei: ['blitzfang', 'klippe'],
    text: 'Eine riesige Möwe hat sich deinen Trainingsdrachen als Nest ausgesucht. Sie trägt etwas, das wie eine alte Schulterklappe aussieht, und salutiert.',
    optionen: [
      { text: 'Zurücksalutieren', ergebnis: { text: 'Sie räumt den Drachen und bringt dir am nächsten Morgen einen Fisch. Jeden Morgen.', werte: { laune: 6, gesundheit: 2 }, merke: { admiral: 1 } } },
      { text: 'Verscheuchen', ergebnis: { text: 'Sie merkt sich dein Gesicht. Möwen haben ein gutes Gedächtnis und schlechte Manieren.', werte: { laune: -4 }, training: 2 } },
      { text: 'Als Maskottchen anmelden', probe: ['ausstrahlung', 28], ergebnis: { text: 'Die Möwe bekommt eine Startnummer. Die Kupferkrähen legen Protest ein und werden bekleckert.', werte: { ruf: 5, laune: 5 }, merke: { admiral: 1 } }, daneben: { text: 'Das Formular hat kein Feld für Gefieder.', werte: { laune: 1 } } },
    ],
  },
  {
    id: 'blitz-im-schuh', titel: 'Blitz im Schuh', bei: ['blitzfang'],
    text: 'Ein kleiner Blitz ist aus dem Trainingsglas entkommen und hat sich in deinem linken Schuh versteckt. Er brummt.',
    optionen: [
      { text: 'Vorsichtig herauslocken', probe: ['magie', 30], ergebnis: { text: 'Mit einem Löffel und viel Zureden. Er wohnt jetzt in deiner Leselampe.', werte: { magie: 3, laune: 4 } }, daneben: { text: 'Er lässt sich nicht locken. Er lässt los.', werte: { gesundheit: -5 }, bez: { juno: 5 } } },
      { text: 'Den Schuh anziehen und rennen', ergebnis: { text: 'So schnell warst du noch nie auf dem Dach. Oder vom Dach.', training: 5, werte: { gesundheit: -4 } } },
      { text: 'Den Schuh an Zwirner verkaufen', ergebnis: { text: 'Er zahlt, ohne zu fragen, und zieht ihn sofort an.', werte: { geld: 10 }, gunst: { zwirner: 5 } } },
    ],
  },
  {
    id: 'nachwuchs', titel: 'Kleine Querschläger', bei: ['blitzfang', 'amt'], wenn: (s) => s.blitz.kapitaen,
    text: 'Vor dem Dachaufgang stehen sieben Leute aus dem ersten Jahr mit selbst gebauten Drachen. Einer besteht aus Butterbrotpapier. Sie schauen dich an, als wärst du das Wetter.',
    optionen: [
      { text: 'Eine Nachwuchsgruppe gründen', ergebnis: { text: 'Es kostet dich jeden Samstag. Aber als der Butterbrotdrachen zum ersten Mal steigt, schreist du am lautesten.', werte: { ruf: 9, laune: 6, gesundheit: -3 }, merke: { nachwuchs: 1 } } },
      { text: 'Autogramme geben und weitergehen', ergebnis: { text: 'Sie strahlen. Du fühlst dich kurz groß und dann ein bisschen klein.', werte: { ruf: 3, laune: 1 } } },
    ],
  },
]
function wertung(s: Spiel, k: Kontext) {
  const d = k.punkte! - k.gegnerPunkte!
  if (d > 0) { s.blitz.siege++; wert(s, 'ruf', 7); wert(s, 'laune', 8); if (k.variante === 9) { s.blitz.pokale++; notiz(s, 'Die Querschläger gewinnen den Pokal!') } else notiz(s, `Sieg gegen ${k.gegner}`) }
  else if (d < 0) { s.blitz.niederlagen++; wert(s, 'laune', -5); notiz(s, `Niederlage gegen ${k.gegner}`) }
}
