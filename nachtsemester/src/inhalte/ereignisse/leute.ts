import type { Ereignis } from '../../logik/typen'
import { bezug, rivale, studierende } from '../../logik/kern'
import { datum } from '../../logik/kalender'

export const leute: Ereignis[] = [
  // Streiche, Duelle, Rache
  {
    id: 'streich-1', titel: 'Zimmer voller Schnee', figur: 'rivale',
    text: 'Du stehst mit drei Gläsern Pulverschnee vor {F}s Tür. Ein Atemzug, ein Deckel, und drinnen ist Winter.',
    optionen: [
      { text: 'Alle drei öffnen', probe: ['magie', 24], ergebnis: { text: 'Kniehoch! {F} baut am Morgen aus Trotz einen Schneemann, der dir ähnlich sieht.', naehe: -7, werte: { laune: 9, ruf: 3 }, merke: { streiche: 1 }, spaeter: { id: 'rache', tage: [5, 18] } }, daneben: { text: 'Der Schnee fällt nach außen, auf dich und auf die Hausaufsicht dahinter.', werte: { ruf: -3, gesundheit: -3 }, verwarnung: 1, naehe: -3 } },
      { text: 'Nur ein Glas, mit Karotte', ergebnis: { text: 'Ein kleiner Schneemann auf dem Schreibtisch. Selbst {F} muss schmunzeln.', naehe: 5, werte: { laune: 5 }, merke: { streiche: 1 } } },
      { text: 'Es dir anders überlegen', ergebnis: { text: 'Du trinkst den Schnee später als Limonade.', werte: { laune: 1 } } },
    ],
  },
  {
    id: 'streich-2', titel: 'Die persönliche Regenwolke', figur: 'rivale',
    text: 'Eine handliche Regenwolke, geeicht auf {F}s Mütze. Sie würde {ihm} einen Tag lang folgen. Überall hin.',
    optionen: [
      { text: 'Loslassen', probe: ['magie', 28], ergebnis: { text: '{F} geht einen Tag lang unter eigenem Wetter. In der Vorlesung bilden sich Pfützen und Legenden.', naehe: -9, werte: { laune: 8, ruf: 4 }, merke: { streiche: 1 }, spaeter: { id: 'rache', tage: [5, 18] } }, daneben: { text: 'Die Wolke verwechselt die Mützen und folgt dir.', werte: { laune: -4, gesundheit: -4, ruf: 1 } } },
      { text: 'Mit Konfetti statt Regen füllen', ergebnis: { text: '{F} zieht einen Tag lang eine Parade hinter sich her und genießt es leider sehr.', naehe: 8, werte: { laune: 6 }, merke: { streiche: 1 } } },
      { text: 'Die Schuld auf Juno lenken', probe: ['ausstrahlung', 32], ergebnis: { text: 'Juno nimmt die Schuld an, obwohl sie es nicht war. „Schöne Arbeit. Hätte von mir sein können.“', naehe: 0, bez: { juno: 4 }, werte: { laune: 6 }, merke: { streiche: 1 } }, daneben: { text: 'Juno hat ausgerechnet heute ein Alibi. Alle Augen wandern zu dir.', verwarnung: 1, naehe: -8, bez: { juno: -6 } } },
    ],
  },
  {
    id: 'streich-3', titel: 'Das Echo im Schrank', figur: 'rivale',
    text: 'Du hast ein Echo gefangen, das jeden Satz mit einer halben Stunde Verspätung wiederholt. {F}s Kleiderschrank steht offen.',
    optionen: [
      { text: 'Hineinsetzen', probe: ['ausstrahlung', 26], ergebnis: { text: 'Um drei Uhr nachts streitet {F} mit dem eigenen Selbstgespräch. Der Flur hört zu und wählt eine Seite.', naehe: -6, werte: { laune: 8 }, merke: { streiche: 1 }, spaeter: { id: 'rache', tage: [5, 18] } }, daneben: { text: 'Das Echo wiederholt als Erstes: „Psst, hoffentlich merkt {F} nicht, dass ich es war.“ In deiner Stimme.', naehe: -10, werte: { ruf: -2 } } },
      { text: 'Vorher etwas Nettes hineinsprechen', ergebnis: { text: 'Mitten in der Nacht sagt der Schrank: „Du machst das gut.“ {F} schläft zum ersten Mal seit Tagen durch.', naehe: 12, werte: { laune: 4 } } },
      { text: 'Behalten, für den eigenen Schrank', ergebnis: { text: 'Es erinnert dich jeden Morgen daran, wo die Schlüssel liegen.', werte: { wissen: 1, laune: 2 } } },
    ],
  },
  {
    id: 'rache', titel: 'Post von {F}', figur: 'rivale',
    text: 'Auf deinem Kopfkissen liegt ein Glas mit Schleife. „Mit besten Grüßen, {F}.“ Es tickt. {F} hat nichts vergessen.',
    optionen: [
      { text: 'Aus dem Fenster werfen', probe: ['gesundheit', 40], ergebnis: { text: 'Es explodiert auf halber Höhe zu grünem Schleim. Der Efeu wächst seitdem doppelt so schnell.', werte: { laune: 5 } }, daneben: { text: 'Das Fenster war zu.', werte: { gesundheit: -4, laune: -5 } } },
      { text: 'Öffnen, mit Würde', ergebnis: { text: 'Du trägst drei Tage lang grünes Haar und so viel Haltung, dass am vierten Tag zwei andere auch grünes Haar tragen.', werte: { ausstrahlung: 4, ruf: 4 }, naehe: 3 } },
      { text: 'Hingehen und Frieden schließen', probe: ['ausstrahlung', 32], ergebnis: { text: 'Ihr sitzt auf der Bettkante und zählt auf, wer wem was getan hat. Bei Punkt neun müsst ihr beide lachen.', naehe: 20 }, daneben: { text: '„Frieden?“, sagt {F}. „Jetzt, wo es gerade steht, dass ich vorn liege?“ Tür zu.', naehe: -3 } },
    ],
  },
  {
    id: 'duell', titel: 'Wetterduell mit {F}', figur: 'rivale',
    text: 'Der Duellkreis hinter dem Kohlenschuppen. Zuschauer auf jeder Mauer. {F} knöpft sich die Ärmel auf, und über euch beiden ziehen sich zwei sehr kleine, sehr wütende Wolken zusammen.',
    optionen: [
      { text: 'Frontal: Blitz gegen Blitz', probe: ['magie', 42], ergebnis: { text: 'Es kracht einmal. Als der Rauch sich legt, sitzt {F} im Gras und blinzelt. Die Mauern toben.', werte: { ruf: 10, magie: 2, laune: 7 }, naehe: -6, merke: { duelle: 1 } }, daneben: { text: 'Es kracht einmal. Du siehst den Himmel. Er ist sehr schön von hier unten.', werte: { gesundheit: -10, ruf: -5, laune: -5 }, naehe: 2 } },
      { text: 'Ausweichen und müde machen', probe: ['gesundheit', 55], ergebnis: { text: 'Nach zwanzig Minuten regnet {F}s Wolke nur noch müde vor sich hin. Du tippst {ihm} an die Schulter. Gewonnen.', werte: { ruf: 7, gesundheit: -4 }, naehe: 3, merke: { duelle: 1 } }, daneben: { text: 'Du wirst zuerst müde.', werte: { gesundheit: -9, ruf: -4 } } },
      { text: 'Hinter einem Hagelwall warten', zauber: 'hagelwall', ergebnis: { text: 'Alles prallt ab. {F} stützt die Hände auf die Knie. „Wo hast du das gelernt?“ Es klingt fast nach Respekt.', werte: { ruf: 11 }, naehe: 8, merke: { duelle: 1 } } },
      { text: 'Die Wolken zum Kuscheln bringen', probe: ['ausstrahlung', 46], ergebnis: { text: 'Du redest deiner Wolke gut zu. Sie schwebt hinüber und lehnt sich an die andere. Unentschieden durch Zärtlichkeit. Das steht so im Protokoll.', werte: { ruf: 6, laune: 8 }, naehe: 14 }, daneben: { text: 'Deine Wolke ist verwirrt. {F}s Wolke nicht.', werte: { gesundheit: -7, ruf: -3 } } },
    ],
  },
  {
    id: 'viktor-allein', titel: 'Licht im Leuchtturm', bei: ['freunde', 'studium', 'wg'], wenn: (s) => bezug(s, 'viktor').naehe < 25, einmalig: true, figur: 'viktor',
    text: 'Spät in der Nacht findest du Viktor allein auf der Leuchtturmtreppe. Neben ihm liegt ein Brief von zu Hause. „Zweitbester Schnitt“, sagt er. „Sie fragen, was schiefgelaufen ist.“',
    optionen: [
      { text: 'Dich neben ihn setzen', ergebnis: { text: 'Ihr sagt lange nichts. „Danke, dass du nicht ‚Kopf hoch‘ gesagt hast“, meint er irgendwann.', naehe: 26, werte: { laune: 2 }, merke: { viktor_nah: 1 }, spaeter: { id: 'viktor-dank', tage: [40, 100] } } },
      { text: 'Ihn zum Schach fordern', ergebnis: { text: 'Er schlägt dich in elf Zügen und lächelt dabei zum ersten Mal ohne Zähne.', naehe: 18, werte: { wissen: 1 }, merke: { viktor_nah: 1 }, spaeter: { id: 'viktor-dank', tage: [40, 100] } } },
      { text: 'Es weitererzählen', ergebnis: { text: 'Am nächsten Tag weiß es der ganze Hof. Viktor geht aufrecht hindurch. Du hast noch nie jemanden so aufrecht gehen sehen.', naehe: -30, werte: { ruf: -6, laune: -5 } } },
    ],
  },
  {
    id: 'viktor-dank', titel: 'Eine Schuld, sagt Viktor', figur: 'viktor',
    text: 'Viktor passt dich vor dem Rektorat ab. „Jemand wollte dich wegen einer alten Sache melden. Ich habe erklärt, dass du an dem Abend mit mir Schach gespielt hast.“ Er räuspert sich. „Damit sind wir quitt.“',
    optionen: [
      { text: '„Sind wir Freunde?“', ergebnis: { text: '„Das“, sagt Viktor steif, „ist eine sehr direkte Frage.“ Dann: „Ja.“', naehe: 22, werte: { laune: 8 } } },
      { text: '„Revanche. Heute Abend.“', ergebnis: { text: 'Du verlierst wieder, diesmal in vierzehn Zügen. Fortschritt.', naehe: 16, werte: { wissen: 2, laune: 5 } } },
    ],
  },
  // Freundschaft
  {
    id: 'geburtstag', titel: 'Vergessener Geburtstag', bei: ['freunde', 'wg', 'stadt'], figur: 'freund', pause: 260,
    text: 'Es ist kurz vor Mitternacht, und dir fällt ein: {F} hat heute Geburtstag. Noch acht Minuten.',
    optionen: [
      { text: 'Rennen, mit einer Kerze auf einem Brötchen', ergebnis: { text: 'Eine Minute vor zwölf. {F} pustet und tut so, als wäre genau das der Plan gewesen.', naehe: 13, werte: { laune: 5, gesundheit: -1 } } },
      { text: 'Ein Feuerwerk aus Funken ans Fenster malen', zauber: 'funkenhand', ergebnis: { text: '„Alles Gute“ in goldenem Knistern, spiegelverkehrt. {F} hebt es sich in einem Glas auf.', naehe: 18, werte: { laune: 6 } } },
      { text: 'Morgen eine gute Ausrede haben', probe: ['ausstrahlung', 36], ergebnis: { text: '„Ich wollte warten, bis der Rummel vorbei ist.“ {F} nimmt es dir ab. Gerade so.', naehe: 3 }, daneben: { text: '„Schon gut“, sagt {F}, und das ist nie gut.', naehe: -9, werte: { laune: -3 } } },
    ],
  },
  {
    id: 'geheimnis-freund', titel: 'Unter uns', bei: ['freunde'], figur: 'freund',
    text: '{F} zieht dich in eine Nische. „Ich überlege, hinzuschmeißen. Die Sturmwarte. Alles. Sag es niemandem.“',
    optionen: [
      { text: 'Zuhören, ohne Rat zu geben', ergebnis: { text: 'Am Ende hat {F} alle Antworten selbst gefunden und bedankt sich bei dir dafür. {Er} bleibt.', naehe: 15, werte: { laune: 2 } } },
      { text: 'Gründe zum Bleiben aufzählen', probe: ['ausstrahlung', 34], ergebnis: { text: 'Bei Grund siebzehn (der Kakao) muss {F} lachen. Bei achtzehn bist du selbst gerührt.', naehe: 14 }, daneben: { text: 'Es klingt nach Broschüre. {F} nickt höflich und geht allein spazieren.', naehe: -3, werte: { laune: -3 } } },
      { text: 'Heimlich eine Lehrkraft einweihen', ergebnis: { text: 'Es hilft tatsächlich, aber {F} erfährt, von wem es kam. Dankbar und verletzt zugleich, das geht.', naehe: -5, werte: { ruf: 3 }, gunst: { nkemelu: 4 } } },
    ],
  },
  {
    id: 'geld-leihen', titel: 'Nur bis Montag', bei: ['freunde', 'wg'], figur: 'bekannt', wenn: (s) => s.werte.geld >= 15,
    text: '{F} druckst herum. Es geht um fünfzehn Tropfen. „Nur bis Montag.“ Welcher Montag, bleibt offen.',
    optionen: [
      { text: 'Leihen', ergebnis: { text: '{F} drückt dir die Hand mit beiden Händen.', naehe: 8, werte: { geld: -15 }, spaeter: { id: 'geld-zurueck', tage: [14, 40] } } },
      { text: 'Schenken', ergebnis: { text: '„Das kann ich nicht annehmen“, sagt {F} und nimmt es an, mit feuchten Augen.', naehe: 14, werte: { geld: -15, laune: 3 } } },
      { text: 'Ablehnen', ergebnis: { text: '„Klar, versteh ich.“ Es bleibt eine kleine Delle in der Luft.', naehe: -5 } },
    ],
  },
  {
    id: 'geld-zurueck', titel: 'Montag', figur: 'bekannt',
    text: '{F} steht vor deiner Tür. In der Hand kein Geld, aber ein sehr ordentlich verpacktes Etwas. „Ich hab die Tropfen nicht. Aber ich hab das hier gebaut. Für dich.“',
    optionen: [
      { text: 'Auspacken', ergebnis: { text: 'Ein kleines Barometer, das nur deine Stimmung anzeigt. Es steht auf „gerührt“.', naehe: 12, werte: { laune: 9 } } },
      { text: 'Auf dem Geld bestehen', ergebnis: { text: 'Zwei Tage später bekommst du zwanzig Tropfen in kleinen Münzen. Gezählt. Ohne Gruß.', naehe: -14, werte: { geld: 20 } } },
    ],
  },
  {
    id: 'zwischen-stuehlen', titel: 'Zwischen zwei Stühlen', bei: ['freunde', 'wg', 'party'],
    text: 'Juno und Halina reden nicht mehr miteinander. Es geht um einen Schraubenschlüssel, also um Vertrauen. Beide wollen wissen, auf wessen Seite du stehst.',
    optionen: [
      { text: 'Auf Junos', ergebnis: { text: 'Juno hebt die Faust, Halina hebt die Augenbraue.', bez: { juno: 9, halina: -9 } } },
      { text: 'Auf Halinas', ergebnis: { text: 'Halina nickt sachlich. Juno sagt „Aha“, und zwar sehr lang.', bez: { halina: 9, juno: -9 } } },
      { text: 'Beide zusammen in einen Raum sperren', probe: ['ausstrahlung', 32], ergebnis: { text: 'Zwei Stunden Geschrei, eine Stunde Stille, dann Gelächter. Sie bauen inzwischen gemeinsam etwas. Du fragst lieber nicht, was.', bez: { juno: 8, halina: 8 }, werte: { ruf: 3 } }, daneben: { text: 'Halina baut das Schloss von innen aus. Beide sind sich jetzt einig: gegen dich.', bez: { juno: -5, halina: -5 } } },
      { text: 'Einen neuen Schraubenschlüssel kaufen', braucht: (s) => s.werte.geld >= 6, ergebnis: { text: 'Beide starren auf den Schlüssel, dann einander an. „Darum ging’s doch gar nicht“, sagen sie gleichzeitig.', bez: { juno: 5, halina: 5 }, werte: { geld: -6 } } },
    ],
  },
  {
    id: 'theater', titel: 'Selma braucht einen Baum', bei: ['freunde', 'chor', 'party'], figur: 'selma',
    text: 'Im Nebeltheater fehlt für heute Abend ein Baum. Selma hat dich schon ausgemessen. „Du musst nur stehen. Mit Gefühl.“',
    optionen: [
      { text: 'Der beste Baum deines Lebens sein', probe: ['ausstrahlung', 28], ergebnis: { text: 'In Akt zwei raschelst du so traurig, dass die erste Reihe schluchzt. Die Zeitung schreibt: „Der Baum!“', naehe: 11, werte: { ausstrahlung: 4, ruf: 5 } }, daneben: { text: 'In Akt zwei musst du niesen. Der Baum entschuldigt sich beim Publikum.', naehe: 6, werte: { laune: 5, ruf: -1 } } },
      { text: 'Lieber das Licht machen', ergebnis: { text: 'Du findest den Mond im Schaltkasten. Er hängt etwas schief, aber es passt.', naehe: 7, werte: { magie: 1 } } },
      { text: 'Absagen', ergebnis: { text: 'Bruno wird Baum. Bruno wird zur Eiche. Alle reden über Bruno.', naehe: -6, bez: { bruno: 2 } } },
    ],
  },
  {
    id: 'farn-krank', titel: 'Hubertus kränkelt', bei: ['freunde', 'wg'], figur: 'linus',
    text: 'Linus trägt einen Farn auf dem Arm wie ein krankes Kind. „Hubertus lässt den Wedel hängen. Er mag dich. Rede mit ihm.“',
    optionen: [
      { text: 'Mit dem Farn reden', ergebnis: { text: 'Du erzählst Hubertus von deinem Tag. Am Morgen steht er aufrecht, und du fühlst dich auch besser.', naehe: 12, werte: { laune: 5 } } },
      { text: 'Tau auf die Blätter legen', zauber: 'taukuss', ergebnis: { text: 'Der allererste Zauber, den du je gelernt hast. Hubertus rollt ein neues Blatt aus. Linus schnieft.', naehe: 15, werte: { magie: 1 } } },
      { text: 'Ehrlich sagen, dass es nur ein Farn ist', ergebnis: { text: 'Linus hält Hubertus die Ohren zu. Er hat keine Ohren. Linus tut es trotzdem.', naehe: -10 } },
    ],
  },
  {
    id: 'noors-glas', titel: 'Dein Lachen im Glas', bei: ['freunde'], figur: 'noor', einmalig: true,
    text: 'Noor stellt ein Glas vor dich hin. Wenn man es öffnet, hört man dein Lachen vom ersten Semester. „Ich sammle Geräusche. Das hier wollte ich dir irgendwann zeigen, bevor du es vergisst.“',
    optionen: [
      { text: 'Es Noor lassen', ergebnis: { text: '„Gut“, sagt Noor. „Dann komme ich es dir vorspielen, wenn du es brauchst.“', naehe: 15, werte: { laune: 8 } } },
      { text: 'Es mitnehmen', ergebnis: { text: 'Es steht nun neben deinem Bett. An schlechten Tagen reicht ein kleiner Spalt.', naehe: 8, werte: { laune: 12 } } },
      { text: 'Fragen, was sonst noch in der Sammlung ist', ergebnis: { text: 'Regen auf Blech. Odile, die ein Kinderlied summt. Und ein Glas, aus dem jemand „Odi?“ flüstert. Noor weiß nicht, woher es stammt.', naehe: 10, merke: { stimmen: 1 }, werte: { wissen: 2 } } },
    ],
  },
  // WG
  {
    id: 'kochunfall', titel: 'Es war Eintopf', bei: ['wg'], figur: 'mitbewohner',
    text: 'Der Eintopf von {F} hat ein eigenes Wetter entwickelt. Über dem Topf blitzt es. Etwas darin hat gerade „Mahlzeit“ gesagt.',
    optionen: [
      { text: 'Trotzdem essen', probe: ['gesundheit', 46], ergebnis: { text: 'Erstaunlich gut. Du kannst danach zwei Stunden lang durch Wände hören.', naehe: 9, werte: { laune: 5, magie: 2 } }, daneben: { text: 'Der Eintopf gewinnt.', naehe: 5, werte: { gesundheit: -8 } } },
      { text: 'Den Deckel zunageln', ergebnis: { text: 'Ihr versenkt den Topf im Wolkenmeer. Am nächsten Tag ist er wieder da. Gespült.', naehe: 5, werte: { magie: 1, laune: 3 }, merke: { stimmen: 1 } } },
      { text: 'Alle zum Fischbrötchen einladen', braucht: (s) => s.werte.geld >= 8, ergebnis: { text: 'Einmal Unterwind und zurück. Die WG spricht von einer weisen Entscheidung.', naehe: 6, werte: { geld: -8, laune: 6, ruf: 2 } } },
    ],
  },
  {
    id: 'putzplan', titel: 'Der Putzplan', bei: ['wg', 'schlaf'], figur: 'mitbewohner',
    text: 'Laut Putzplan ist {F} seit neun Wochen mit dem Bad dran. In der Wanne wächst etwas. Es hat dich angesehen.',
    optionen: [
      { text: 'Selbst putzen', ergebnis: { text: 'Drei Stunden, zwei Bürsten, ein kurzer Kampf. Danach glänzt alles, auch dein Heiligenschein.', werte: { gesundheit: -2, ruf: 3 }, naehe: 5 } },
      { text: '{F} mit Eimer wecken', ergebnis: { text: 'Um sechs Uhr. Mit Wasser. {F} putzt schweigend und plant.', naehe: -9, werte: { laune: 5 } } },
      { text: 'Dem Ding in der Wanne einen Namen geben', ergebnis: { text: '„Gerda“ zahlt inzwischen Miete, in Form von warmem Wasser.', werte: { laune: 7 } } },
    ],
  },
  {
    id: 'strom-weg', titel: 'Kerzenabend', bei: ['wg', 'schlaf'],
    text: 'Ein Blitz ist in den Verteilerkasten eingezogen und will nicht wieder raus. Die ganze Sturmwarte liegt im Dunkeln. Aus den Zimmern kommen Leute mit Kerzen.',
    optionen: [
      { text: 'Geschichten erzählen', probe: ['ausstrahlung', 24], ergebnis: { text: 'Deine Geschichte vom Hut geht um. Um Mitternacht erzählt sie jemand dir, als wäre sie wahr.', werte: { ausstrahlung: 3, laune: 7, ruf: 3 } }, daneben: { text: 'Du vergisst die Pointe. Kim rettet sie mit einer Handpuppe.', werte: { laune: 5 }, bez: { kim: 7 } } },
      { text: 'Den Blitz herausbitten', probe: ['magie', 36], ergebnis: { text: 'Du klopfst. Du wartest. Du sagst „bitte“. Das Licht geht an, und irgendwo donnert es „gern“.', werte: { magie: 4, ruf: 5 } }, daneben: { text: 'Er mag es dort. Er zeigt es dir.', werte: { gesundheit: -5 } } },
      { text: 'Die Dunkelheit zum Schlafen nutzen', ergebnis: { text: 'Neun Stunden. Ohne Traum. Köstlich.', werte: { gesundheit: 7 } } },
    ],
  },
  {
    id: 'schlafwandeln', titel: 'Barfuß auf der Mauer', bei: ['schlaf'], einmalig: true,
    text: 'Du wachst auf und stehst barfuß auf der Klippenmauer. Der Wind hält dich an den Schultern. Unter dir ruft jemand einen Namen. Nicht deinen. Trotzdem hättest du fast geantwortet.',
    optionen: [
      { text: 'Rückwärts hinuntersteigen', ergebnis: { text: 'Hinter dir steht Odile Ferrant im Nachthemd, mit einem Seil in der Hand. „Beim nächsten Mal“, sagt sie heiser, „binden Sie sich vorher fest. Ich mache das seit Jahren so.“', gunst: { odile: 9 }, werte: { gesundheit: -2 }, merke: { stimmen: 1 } } },
      { text: 'Noch einen Moment lauschen', ergebnis: { text: 'Teller. Ein Lachen. Eine Tür. Dann nur noch Wind. Du frierst und willst trotzdem nicht gehen.', werte: { magie: 5, gesundheit: -5 }, merke: { stimmen: 1 } } },
    ],
  },
  {
    id: 'dachboden-ente', titel: 'Der Schrank zieht um', bei: ['wg'], wenn: (s) => s.wg === 'dachboden',
    text: 'Auf dem Dachboden ist ein Schrank über Nacht von allein drei Meter weitergezogen. Mattis schwört, er habe ihn dabei singen hören.',
    optionen: [
      { text: 'Zu einem Wettrennen antreten lassen', ergebnis: { text: 'Schrank gegen Truhe. Selma nimmt Wetten an. Der Schrank siegt mit einer Türbreite.', werte: { geld: 9, laune: 7 }, bez: { selma: 6 } } },
      { text: 'Hineinklettern', probe: ['magie', 22], ergebnis: { text: 'Innen weht ein warmer Wind aus einer Ritze, die tiefer reicht, als das Haus hoch ist.', werte: { magie: 4 } }, daneben: { text: 'Er schließt die Tür und zieht weiter. Du siehst das Haus von einer neuen Seite.', werte: { laune: 3, gesundheit: -2 } } },
    ],
  },
  {
    id: 'kesselraum-uhr', titel: 'Der dreizehnte Schlag', bei: ['wg'], wenn: (s) => s.wg === 'kesselraum',
    text: 'Halina hat aus Kesselblech eine Uhr gebaut. Sie schlägt dreizehn. Danach steht für einen Atemzug alles still, sogar der Dampf.',
    optionen: [
      { text: 'Den dreizehnten Schlag untersuchen', probe: ['wissen', 34], ergebnis: { text: 'Ein Stück Kesselblech stammt aus dem Tal, sagt der Stempel: „Altwind“. Ihr legt es sehr vorsichtig zurück.', werte: { wissen: 4, magie: 2 }, bez: { halina: 8 } }, daneben: { text: 'Jetzt schlägt sie vierzehn.', werte: { laune: 3 }, bez: { halina: 3 } } },
      { text: 'In der Stille Kuchen klauen', ergebnis: { text: 'Ein Atemzug reicht für genau ein Stück. Brunos Gesicht danach reicht für ein ganzes Jahr.', werte: { laune: 7 }, bez: { bruno: -2 } } },
    ],
  },
  {
    id: 'glashaus-frage', titel: 'Die Frage an der Scheibe', bei: ['wg'], wenn: (s) => s.wg === 'glashaus',
    text: 'An der beschlagenen Scheibe steht morgens eine neue Frage, die keiner von euch geschrieben hat: „Ist es bei euch schon später?“',
    optionen: [
      { text: '„Ja“ darunterschreiben', ergebnis: { text: 'Am Mittag steht dort: „Wie viel?“ Am Abend ist die Scheibe leer, und Ottilie hat Gänsehaut.', werte: { magie: 3 }, merke: { stimmen: 1 }, bez: { ottilie: 6 } } },
      { text: 'Alle Scheiben kartieren', ergebnis: { text: 'Elif, Noor und du katalogisiert 214 Fragen. Elf davon sind in derselben fremden Schrift.', werte: { wissen: 5 }, bez: { elif: 6, noor: 6 } } },
    ],
  },
  {
    id: 'leuchtturm-stufen', titel: '212 Stufen', bei: ['wg'], wenn: (s) => s.wg === 'leuchtturm',
    text: 'Kim hat eine Bestzeit an die Leuchtturmtür geschrieben: 212 Stufen in 61 Sekunden. Darunter ist sehr viel Platz für deinen Namen.',
    optionen: [
      { text: 'Rennen', probe: ['gesundheit', 56], ergebnis: { text: '58 Sekunden. Oben wirst du ohnmächtig, aber als Legende.', werte: { ruf: 6, gesundheit: 3 }, bez: { kim: 7 } }, daneben: { text: '94 Sekunden und ein Seitenstechen, das eine eigene Postanschrift hat.', werte: { gesundheit: -3 }, bez: { kim: 4 } } },
      { text: 'Mit Windtritt abkürzen', zauber: 'windtritt', ergebnis: { text: 'Neun Sekunden, außen herum. Kim erklärt es für ungültig und fragt dann, wie es geht.', werte: { laune: 8 }, bez: { kim: 9 } } },
      { text: 'Einen Flaschenzug bauen', ergebnis: { text: 'Rafael rechnet, du kurbelst. Ab jetzt fährt wenigstens der Einkauf nach oben.', werte: { ruf: 4 }, bez: { rafael: 9 } } },
    ],
  },
  // Partys, Chor
  {
    id: 'tanzgewitter', titel: 'Tanzgewitter', bei: ['party'], figur: 'bekannt',
    text: 'Jemand hat ein echtes Tanzgewitter entkorkt. Donner im Viervierteltakt, Blitze als Scheinwerfer. {F} zieht dich in die Mitte.',
    optionen: [
      { text: 'Alles geben', probe: ['ausstrahlung', 30], ergebnis: { text: 'Ein Kreis bildet sich. Selbst der Donner wartet auf deinen nächsten Schritt.', naehe: 9, werte: { ausstrahlung: 3, ruf: 5, laune: 8 } }, daneben: { text: 'Ein Kreis bildet sich, zur Sicherheit.', naehe: 5, werte: { laune: 5, ruf: -1 } } },
      { text: 'Am Rand reden, bis es hell wird', ergebnis: { text: 'Ihr redet über Geschwister, Angst und Käse. Beim Sonnenaufgang seid ihr heiser und vertraut.', naehe: 14, werte: { gesundheit: -4, laune: 5 } } },
      { text: 'Rechtzeitig heimgehen', ergebnis: { text: 'Am nächsten Morgen bist du als einzige Person im Speisesaal wach. Es ist herrlich ruhig.', werte: { gesundheit: 5 } } },
    ],
  },
  {
    id: 'blaue-bowle', titel: 'Die blaue Bowle', bei: ['party'],
    text: 'Die Bowle leuchtet blau. Juno sagt, sie sei harmlos. Junos Haare schweben.',
    optionen: [
      { text: 'Ein Glas trinken', probe: ['gesundheit', 44], ergebnis: { text: 'Du schwebst eine Stunde lang eine Handbreit über dem Boden und findest das völlig normal.', werte: { laune: 10, magie: 1 }, bez: { juno: 5 } }, daneben: { text: 'Du schwebst. Dann schwebt dein Abendessen.', werte: { gesundheit: -8, laune: 2 }, bez: { juno: 4 } } },
      { text: 'Heimlich mit Wasser strecken', ergebnis: { text: 'Zum ersten Mal in der Geschichte des Dachbodens erinnern sich alle an die Party.', werte: { ruf: 4 } } },
      { text: 'Eine Probe für Karadağ abfüllen', ergebnis: { text: 'Er analysiert sie mit hochgezogenen Brauen und bittet um das Rezept. Für die Forschung.', gunst: { karadag: 7 } } },
    ],
  },
  {
    id: 'party-aufsicht', titel: 'Aufsicht!', bei: ['party'], pause: 140,
    text: 'Schritte auf der Treppe. Muckenfuß, im Schlafrock, mit Laterne. Es ist halb drei, Sperrstunde war um eins, und auf dem Tisch steht jemand und singt. Es bist du.',
    optionen: [
      { text: 'Alle ins Dunkel ziehen', probe: ['magie', 30], ergebnis: { text: 'Lichter aus, Atem an. Die Laterne wandert vorbei. Dreißig Leute verlieben sich ein bisschen in dich.', werte: { ruf: 7, laune: 5 } }, daneben: { text: 'Du löschst das Licht und stolperst über Muckenfuß.', verwarnung: 1, werte: { ruf: -2 }, gunst: { muckenfuss: -6 } } },
      { text: 'Weitersingen', probe: ['ausstrahlung', 42], ergebnis: { text: 'In der zweiten Strophe summt er mit. Es ist ein altes Lied über Paragrafen. Er geht, ohne etwas gesehen zu haben.', gunst: { muckenfuss: 8 }, werte: { ruf: 8 } }, daneben: { text: 'Er lässt dich ausreden. Dann schreibt er, sehr lange.', verwarnung: 1 } },
      { text: 'Die Schuld auf dich nehmen', ergebnis: { text: '„Allein? Mit vierzig Gläsern?“ Du nickst tapfer. Eine Verwarnung für dich, vierzig Freunde fürs Leben.', verwarnung: 1, werte: { ruf: 10, laune: 4 } } },
    ],
  },
  {
    id: 'solo', titel: 'Das Solo', bei: ['chor'],
    text: 'Die Chorleiterin zeigt auf dich. „Das Solo im Westwind. Alle anderen sind erkältet oder feige.“ In der ersten Reihe sitzt halb Unterwind.',
    optionen: [
      { text: 'Singen', probe: ['ausstrahlung', 34], ergebnis: { text: 'Beim letzten Ton dreht draußen der Wetterhahn nach Westen. Niemand klatscht. Dann alle.', werte: { ausstrahlung: 5, ruf: 7, laune: 8 } }, daneben: { text: 'Beim letzten Ton dreht der Wetterhahn sich weg.', werte: { laune: -4, ausstrahlung: 1 } } },
      { text: 'Mattis auf die Bühne ziehen', ergebnis: { text: 'Zu zweit klingt sogar der Fehler gut.', bez: { mattis: 10 }, werte: { laune: 6, ausstrahlung: 2 } } },
      { text: 'Eine Erkältung vortäuschen', ergebnis: { text: 'Du hustest überzeugend. Zu überzeugend: Du bekommst Lebertran.', werte: { gesundheit: 2, laune: -2 } } },
    ],
  },
  {
    id: 'heiser', titel: 'Der Chor der Tiefe', bei: ['chor'], wenn: (s) => datum(s.tag).jahr >= 2,
    text: 'Ihr übt am offenen Fenster einen Kanon. Beim dritten Einsatz merkt ihr es: Jemand singt die vierte Stimme. Der Chor ist dreistimmig.',
    optionen: [
      { text: 'Weitersingen', ergebnis: { text: 'Bis zum Ende, vierstimmig. Danach zählt ihr dreimal durch und geht dann eng beieinander nach Hause.', werte: { magie: 4, laune: 3 }, merke: { stimmen: 1 } } },
      { text: 'Das Fenster schließen', ergebnis: { text: 'Dreistimmig ist auch schön. Nur etwas leer.', werte: { laune: -1 } } },
      { text: 'Den Ton mit einer Echowolke festhalten', zauber: 'echowolke', ergebnis: { text: 'Odile hört sich die Aufnahme an, allein, elfmal. Dann schenkt sie dir ihre alte Stimmgabel.', gunst: { odile: 12 }, werte: { ruf: 3 } } },
    ],
  },
  {
    id: 'geruechte', titel: 'Man erzählt sich', bei: ['freunde', 'party', 'stadt'], figur: 'rivale', wenn: (s) => bezug(s, rivale(s).id).naehe < -5,
    text: 'Seit gestern erzählt {F}, du hättest deine Aufnahmeprüfung gekauft. Beim Mittagessen wird es leiser, wenn du dich setzt.',
    optionen: [
      { text: 'Aufstehen und zaubern', probe: ['magie', 32], ergebnis: { text: 'Ein kleiner Regenbogen, sauber von Suppenschüssel zu Suppenschüssel. „Noch Fragen?“ Keine.', werte: { ruf: 9 }, naehe: -4 }, daneben: { text: 'Ein kleiner Regenbogen, der leider als Schauer endet. In die Suppe.', werte: { ruf: -5, laune: -4 } } },
      { text: 'Ein besseres Gerücht streuen', probe: ['ausstrahlung', 34], ergebnis: { text: 'Bis zum Abend glaubt man, {F} schlafe mit einem Kuscheltier namens Doktor Hase. Es stimmt sogar.', naehe: -10, werte: { laune: 7 } }, daneben: { text: 'Man findet dein Gerücht kleinlich.', werte: { ruf: -4 } } },
      { text: '{F} fragen, was wirklich los ist', ergebnis: { text: '{F} wollte in Wahrheit nur, dass du {ihn} endlich mal ansprichst. So kompliziert kann es sein.', naehe: 15, werte: { laune: 2 } } },
    ],
  },
  {
    id: 'mutprobe', titel: 'Eine Wette mit Selma', bei: ['freunde', 'party', 'wg'], figur: 'selma',
    text: '„Zehn Tropfen“, sagt Selma, „dass du dich nicht traust, Ferrants Sturmmantel anzuziehen.“ Der Mantel hängt am Haken vor dem Rektorat. Er ist allein.',
    optionen: [
      { text: 'Anziehen', probe: ['ausstrahlung', 32], ergebnis: { text: 'Er ist schwer und riecht nach weit weg. In der Tasche steckt eine Kinderzeichnung von einem Schiff. Du steckst sie zurück und nimmst die zehn Tropfen.', naehe: 6, werte: { geld: 10, laune: 6 } }, daneben: { text: '„Steht Ihnen“, sagt Ferrant hinter dir. „Der Küchendienst wird Ihnen auch stehen.“', gunst: { odile: 1 }, werte: { laune: -4, geld: -10 } } },
      { text: 'Um zwanzig Tropfen erhöhen: Selma zuerst', ergebnis: { text: 'Selma tut es sofort, mit Verbeugung. Du hättest es wissen müssen.', naehe: 9, werte: { geld: -12, laune: 5 } } },
      { text: 'Ablehnen', ergebnis: { text: '„Langweilig“, sagt Selma, aber sie sagt es nett.', naehe: -2 } },
    ],
  },
  {
    id: 'freundin-weg', titel: 'Ein Abend zu acht', bei: ['wg', 'freunde'], wenn: (s) => studierende.filter((f) => bezug(s, f.id).naehe >= 30).length >= 3, pause: 280,
    text: 'Du schaust dich am Tisch um. Acht Leute, die dir vor kurzem noch fremd waren. Jemand gibt dir Kartoffeln, ohne zu fragen, ob du willst, weil man das hier inzwischen weiß.',
    optionen: [
      { text: 'Einen Trinkspruch halten', ergebnis: { text: '„Auf das Wetter!“ „Auf jedes!“, rufen alle zurück. Daraus wird ein Brauch.', werte: { laune: 13, ausstrahlung: 2 }, merke: { tischrunde: 1 } } },
      { text: 'Es still genießen', ergebnis: { text: 'Du merkst dir alles: das Licht, das Durcheinander, den Geruch. Man kann auch ohne Glas etwas einfangen.', werte: { laune: 15 }, merke: { tischrunde: 1 } } },
    ],
  },
]
