import type { Ereignis } from '../../logik/typen'
import { datum } from '../../logik/kalender'

export const studium: Ereignis[] = [
  {
    id: 'wolke-entlaufen', titel: 'Entlaufene Wolke', bei: ['studium'],
    text: 'Mitten in der Vorlesung reißt sich Vossbergs Anschauungswolke los und versteckt sich unter deinem Pult. Sie zittert. „Hat jemand meinen Kumulus gesehen?“',
    optionen: [
      { text: 'Die Wolke ausliefern', ergebnis: { text: 'Vossberg leint sie an und notiert deinen Namen, auf der guten Seite des Hefts.', gunst: { vossberg: 6 }, werte: { laune: -1 } } },
      { text: 'Die Wolke im Mantel hinausschmuggeln', probe: ['ausstrahlung', 26], ergebnis: { text: 'Auf der Klippe lässt du sie frei. Seitdem regnet es nie auf deinen Heimweg.', werte: { laune: 6, magie: 2 }, merke: { wolkenfreund: 1 }, spaeter: { id: 'wolke-dank', tage: [40, 90] } }, daneben: { text: 'Dein Mantel donnert. „Interessant“, sagt Vossberg.', gunst: { vossberg: -7 }, werte: { ruf: -2 } } },
      { text: 'Laut fragen, ob Wolken Angst haben', ergebnis: { text: 'Vossberg stockt. Der Rest der Stunde wird die beste des Semesters.', lern: 3, gunst: { vossberg: 4 }, werte: { wissen: 2 } } },
    ],
  },
  {
    id: 'wolke-dank', titel: 'Ein bekannter Kumulus',
    text: 'Ein Platzregen erwischt den ganzen Hof. Nur über dir bleibt ein trockener Kreis. Hoch oben wackelt eine kleine Wolke mit dem Rand. Die Wolke von damals hat Freunde mitgebracht.',
    optionen: [
      { text: 'Winken', ergebnis: { text: 'Sie formt sich zu etwas, das eine Hand sein könnte oder ein Pfannkuchen.', werte: { laune: 9, magie: 3 } } },
      { text: 'Andere unter den trockenen Kreis lassen', ergebnis: { text: 'Neun Leute drängen sich um dich. Danach kennt dich der ganze Hof.', werte: { ruf: 6, laune: 5 } } },
    ],
  },
  {
    id: 'zwischenfrage', titel: 'Kalt erwischt', bei: ['studium', 'lehrende'],
    text: '„Und was meinen Sie, {name}?“ Der ganze Saal dreht sich um. Du hast gerade aus dem Fenster geschaut.',
    optionen: [
      { text: 'Aus dem Bauch antworten', probe: ['wissen', 22], ergebnis: { text: '„Genau“, sagt es von vorn, hörbar überrascht. Du auch.', werte: { ruf: 4, wissen: 1 } }, daneben: { text: 'Deine Antwort betrifft leider ein anderes Fach.', werte: { ruf: -2, laune: -2 } } },
      { text: 'Zugeben, dass du geträumt hast', ergebnis: { text: '„Wovon?“ Du erzählst es. Es passt erstaunlich gut zum Thema.', werte: { ausstrahlung: 2, laune: 2 } } },
      { text: 'Die Frage zurückgeben', probe: ['ausstrahlung', 32], ergebnis: { text: '„Das würde mich auch interessieren, von Ihnen.“ Raunen. Ein Lächeln vorn am Pult.', werte: { ruf: 5 } }, daneben: { text: 'Das Raunen ist diesmal kein gutes.', werte: { ruf: -4 } } },
      { text: 'Dir die Lösung zuflüstern lassen', zauber: 'fluesterbrise', ergebnis: { text: 'Eine Brise trägt dir Elifs Flüstern ans Ohr. Wort für Wort richtig.', bez: { elif: 4 }, werte: { ruf: 3 } } },
    ],
  },
  {
    id: 'randnotizen', titel: 'Randnotizen', bei: ['bibliothek'],
    text: 'In einem alten Lehrbuch hat jemand an den Rand geschrieben: „Falsch.“ Und auf der nächsten Seite: „Auch falsch.“ Auf Seite 90 steht: „Regal 40. Nachts.“',
    optionen: [
      { text: 'Nachts nachsehen', probe: ['magie', 20], ergebnis: { text: 'Hinter Regal 40 steht ein Glas ohne Etikett. Es ist warm. Du stellst es zurück, aber die Wärme bleibt dir in den Händen.', werte: { magie: 3 }, merke: { archivglas: 1 } }, daneben: { text: 'Die Bibliothekarin sitzt nachts auch dort. Sie strickt. Sie strickt sehr bedrohlich.', werte: { ruf: -2 } } },
      { text: 'Die Randnotizen auswendig lernen', ergebnis: { text: 'Wer auch immer es war: Die Person hatte recht. Meistens.', lern: 4, werte: { wissen: 2 } } },
      { text: 'Eine eigene Notiz dazuschreiben', ergebnis: { text: 'Du schreibst: „Wer sind Sie?“ Du klappst das Buch zu.', spaeter: { id: 'randnotiz-antwort', tage: [15, 45] }, werte: { laune: 2 } } },
    ],
  },
  {
    id: 'randnotiz-antwort', titel: 'Eine Antwort am Rand', einmalig: true,
    text: 'Du schlägst das alte Lehrbuch wieder auf. Unter deiner Frage steht in frischer Tinte: „Jemand, der hier auch zu viel gelesen hat. Kapitel 9 ist gut. A. F.“',
    optionen: [
      { text: 'Kapitel 9 lesen', ergebnis: { text: 'Es ist das beste Kapitel, das du je gelesen hast. Im Inhaltsverzeichnis steht es nicht.', werte: { wissen: 5, magie: 2 } } },
      { text: 'Odile nach „A. F.“ fragen', ergebnis: { text: 'Sie nimmt dir das Buch aus der Hand und streicht über die Tinte. „Mein Bruder“, sagt sie. „Er ist seit dreißig Jahren fort.“ Die Tinte ist noch feucht.', gunst: { odile: 8 }, merke: { stimmen: 1 } } },
    ],
  },
  {
    id: 'gruppenreferat', titel: 'Das Gruppenreferat', bei: ['studium'],
    text: 'Referat zu viert über Fallwinde. Viktor hat schon alles fertig, Mattis hat das Thema vergessen und Selma will es als Oper aufführen.',
    optionen: [
      { text: 'Viktors Version nehmen', ergebnis: { text: 'Fehlerfrei, seelenlos, 1,3. Viktor nickt dir fast freundlich zu.', lern: 4, bez: { viktor: 6, selma: -4 } } },
      { text: 'Die Oper aufführen', probe: ['ausstrahlung', 30], ergebnis: { text: 'Mattis spielt den Wind, Selma stirbt zweimal. Stehender Applaus und ein Vermerk: „Fachlich korrekt, leider.“', werte: { ruf: 7, laune: 7 }, bez: { selma: 9, mattis: 8, viktor: -3 } }, daneben: { text: 'Die Kulisse fällt auf die Tafel. Der Fallwind war immerhin anschaulich.', werte: { ruf: -3, laune: 3 }, bez: { selma: 6, mattis: 5, viktor: -8 } } },
      { text: 'Alles zusammenbringen', probe: ['wissen', 32], ergebnis: { text: 'Viktors Zahlen, Selmas Stimme, Mattis’ Musik. Zum ersten Mal klingt ihr wie eine Gruppe.', lern: 4, werte: { ruf: 5 }, bez: { viktor: 6, selma: 6, mattis: 6 } }, daneben: { text: 'Am Ende redet ihr alle gleichzeitig.', werte: { laune: -3 } } },
    ],
  },
  {
    id: 'glas-platzt', titel: 'Ein Riss im Glas', bei: ['studium', 'magie'],
    text: 'Im Praktikum knackt es. Ein feiner Riss läuft über das Sturmglas auf Junos Tisch. Sie hat es noch nicht bemerkt.',
    optionen: [
      { text: 'Dich davorwerfen', ergebnis: { text: 'Der Sturm geht durch deinen Ärmel statt durch ihr Gesicht. Juno sagt lange nichts und dann sehr viel.', werte: { gesundheit: -8, ruf: 6 }, bez: { juno: 16 } } },
      { text: 'Den Riss mit Magie halten', probe: ['magie', 34], ergebnis: { text: 'Deine Finger zittern, das Glas nicht. Karadağ schiebt dir hinterher ein Bonbon zu. Das macht er sonst nie.', gunst: { karadag: 9 }, werte: { magie: 3 }, bez: { juno: 8 } }, daneben: { text: 'Du hältst ihn vier Sekunden. Das reicht zum Ducken.', werte: { gesundheit: -4, magie: 1 }, bez: { juno: 5 } } },
      { text: 'Laut „RUNTER!“ rufen', ergebnis: { text: 'Alle liegen flach, als der Sturm durchs Fenster davonzieht. Die Vorhänge findet man nie wieder.', werte: { ruf: 4 }, gunst: { karadag: 3 } } },
    ],
  },
  {
    id: 'liste-anwesenheit', titel: 'Die Anwesenheitsliste', bei: ['schwaenzen'], pause: 90,
    text: 'Während du im Bett liegst, geht im Hörsaal die Liste herum. Muckenfuß lässt neuerdings Unterschriften vergleichen.',
    optionen: [
      { text: 'Schnell noch hinlaufen', probe: ['gesundheit', 45], ergebnis: { text: 'Im Schlafanzug, mit Haltung. Du unterschreibst als Letzte Person.', werte: { ausstrahlung: 2, laune: 2 } }, daneben: { text: 'Du kommst an, als er die Tür abschließt. Er zieht die Taschenuhr und schweigt.', gunst: { muckenfuss: -5 }, werte: { ruf: -2 } } },
      { text: 'Pim für dich unterschreiben lassen', probe: ['ausstrahlung', 24], ergebnis: { text: 'Pims Version deiner Unterschrift ist schöner als deine.', bez: { pim: 4 } }, daneben: { text: 'Muckenfuß besitzt eine Lupe. Beide bekommt ihr Post vom Rektorat.', verwarnung: 1, bez: { pim: -8 }, werte: { ruf: -4 } } },
      { text: 'Liegen bleiben', ergebnis: { text: 'Ein Strich mehr in seinem Heft. Das Kissen ist auf der kühlen Seite.', gunst: { muckenfuss: -4 }, werte: { laune: 4 } } },
    ],
  },
  {
    id: 'beim-schwaenzen-erwischt', titel: 'Begegnung im Café', bei: ['schwaenzen'], pause: 120,
    text: 'Du schwänzt gemütlich im Café Pegelstand. Am Nebentisch senkt sich eine Zeitung. Dahinter: Dr. Nkemelu, die diese Stunde eigentlich unterrichten sollte.',
    optionen: [
      { text: 'Gemeinsam schweigen', ergebnis: { text: 'Sie faltet die Zeitung wieder auf. Ihr habt einander nie gesehen.', gunst: { nkemelu: 6 }, werte: { laune: 5 } } },
      { text: 'Nach dem Stoff fragen', ergebnis: { text: 'Sie erklärt dir das ganze Kapitel anhand von Kaffeedampf. Es bleibt für immer hängen.', lern: 6, gunst: { nkemelu: 4 } } },
      { text: 'Durch die Küche flüchten', ergebnis: { text: 'Du verlässt das Lokal durch ein Fenster, das für Kuchen gedacht war.', werte: { laune: 2, gesundheit: -2 } } },
    ],
  },
  {
    id: 'plagiat', titel: 'Fremde Federn', bei: ['bibliothek'], figur: 'rivale',
    text: 'In der Auslage der besten Hausarbeiten liegt ein Text von {F}. Drei Seiten davon hast du geschrieben. Wörtlich, mit deinem Tippfehler.',
    optionen: [
      { text: '{F} unter vier Augen ansprechen', ergebnis: { text: 'Langes Schweigen. „Ich war verzweifelt“, sagt {F}. Am nächsten Tag steht dein Name mit auf dem Blatt.', naehe: 12, werte: { ruf: 3 } } },
      { text: 'Beim Lehrstuhl melden', ergebnis: { text: '{F} bekommt eine Verwarnung, du bekommst recht und einen Feind auf Lebenszeit.', naehe: -18, werte: { ruf: 4 }, gunst: { muckenfuss: 5 }, spaeter: { id: 'rache', tage: [10, 30] } } },
      { text: 'Um Gegenleistung feilschen', ergebnis: { text: '{F} macht einen Monat lang deine Protokolle. Sie sind besser als deine.', lern: 6, naehe: -4 } },
    ],
  },
  {
    id: 'nachtbibliothek', titel: 'Eingeschlossen', bei: ['bibliothek'], figur: 'bekannt',
    text: 'Du schaust auf, und die Bibliothek ist dunkel und abgeschlossen. Aus dem Gang mit den Atlanten kommt ein Niesen. {F} ist auch noch da.',
    optionen: [
      { text: 'Aus Atlanten ein Lager bauen', ergebnis: { text: 'Ihr schlaft auf Kontinenten. Um vier Uhr gesteht {F}, dass {er} die Wolken manchmal grüßt.', naehe: 13, werte: { laune: 5, gesundheit: -2 } } },
      { text: 'Die Nacht durcharbeiten', ergebnis: { text: 'Bis zum Morgen habt ihr drei Kapitel und eine gemeinsame Abneigung gegen Fußnoten.', lern: 6, naehe: 6, werte: { gesundheit: -4 } } },
      { text: 'Ein Fenster aufhebeln', probe: ['gesundheit', 50], ergebnis: { text: 'Regenrinne, Efeu, Freiheit. {F} ist beeindruckt.', naehe: 6, werte: { laune: 3 } }, daneben: { text: 'Die Regenrinne hält nicht, der Komposthaufen schon.', werte: { gesundheit: -6, ruf: -1 }, naehe: 7 } },
    ],
  },
  {
    id: 'karadag-ofen', titel: 'Der Ofen in Saal drei', bei: ['lehrende', 'studium'],
    text: 'Karadağ winkt dich nach der Stunde zu sich. Im Ofen glüht ein Glas, das er allein nicht drehen kann. „Meine Hände sind nicht mehr, was sie waren. Ihre sind noch nicht, was sie werden. Zusammen geht es.“',
    optionen: [
      { text: 'Mit anfassen', ergebnis: { text: 'Ihr dreht im selben Takt, eine Stunde lang. Das Glas wird rund und still. Er ritzt eure beiden Initialen hinein.', gunst: { karadag: 10 }, werte: { magie: 2, gesundheit: -2, laune: 4 } } },
      { text: 'Nach den Narben fragen', ergebnis: { text: 'Zu jeder gehört eine Geschichte. Die mit dem Tornado und der Hochzeit erzählt er zweimal.', gunst: { karadag: 7 }, werte: { wissen: 2 } } },
      { text: 'Dich entschuldigen, keine Zeit', ergebnis: { text: 'Er nickt und nimmt sich ein Bonbon. Nur eines, nicht zwei.', gunst: { karadag: -4 } } },
    ],
  },
  {
    id: 'zwirner-versuch', titel: 'Freiwillige vor', bei: ['lehrende', 'studium'],
    text: 'Zwirner braucht eine Person mit guter Erdung für einen „völlig harmlosen“ Versuch. Seine Augenbrauen rauchen noch vom letzten.',
    optionen: [
      { text: 'Melden', probe: ['gesundheit', 48], ergebnis: { text: 'Der Strom kitzelt durch dich hindurch und zündet am anderen Ende eine Kerze an. Applaus. Du riechst drei Tage nach Toast.', gunst: { zwirner: 10 }, werte: { magie: 4, ruf: 3 } }, daneben: { text: 'Die Kerze bleibt aus. Du nicht.', gunst: { zwirner: 7 }, werte: { gesundheit: -10, magie: 2 } } },
      { text: 'Auf den Feuerlöscher zeigen', ergebnis: { text: 'Zwirner lobt deine Weitsicht und benutzt ihn sieben Minuten später.', gunst: { zwirner: 4 }, werte: { wissen: 2 } } },
      { text: 'Viktor vorschlagen', ergebnis: { text: 'Viktor meldet sich mit zusammengebissenen Zähnen. Seine Haare stehen gut dabei.', bez: { viktor: -6 }, werte: { laune: 5 } } },
    ],
  },
  {
    id: 'muckenfuss-schlaf', titel: 'Paragraf im Schlaf', bei: ['lehrende', 'studium'],
    text: 'Muckenfuß ist am Pult eingeschlafen und redet weiter. „Paragraf vierzehn … gilt nicht … wenn der Nebel … gelogen hat …“ Das kommt sicher in der Prüfung dran.',
    optionen: [
      { text: 'Alles mitschreiben', ergebnis: { text: 'Acht Seiten reines Traumrecht. Drei davon stimmen sogar.', lern: 5 } },
      { text: 'Ihn zudecken', ergebnis: { text: 'Beim Aufwachen findet er deinen Schal um seine Schultern. Er bringt ihn dir gewaschen zurück, mit einem Aktenzeichen.', gunst: { muckenfuss: 9 }, werte: { laune: 3 } } },
      { text: 'Ihm eine Frage zuflüstern', probe: ['ausstrahlung', 28], ergebnis: { text: '„Aufgabe zwei“, murmelt er, „der Hut.“ Du weißt jetzt, was du lernen musst.', lern: 9, merke: { geschummelt: 1 } }, daneben: { text: 'Ein Auge öffnet sich. „Das ist Bestechung eines Schlafenden, Paragraf neun.“', gunst: { muckenfuss: -8 }, werte: { ruf: -3 } } },
    ],
  },
  {
    id: 'stipendium-preis', titel: 'Der Regenmesser-Preis', bei: ['lehrende', 'bibliothek'], wenn: (s) => datum(s.tag).jahr >= 2,
    text: 'Einmal im Jahr wird der Goldene Regenmesser für die beste eigene Beobachtung verliehen. Abgabe ist morgen. Du hast eine halbe Idee und eine ganze Nacht.',
    optionen: [
      { text: 'Die Nacht durchschreiben', probe: ['wissen', 42], ergebnis: { text: '„Über das Zögern des Regens vor Dachkanten“. Die Jury zögert ebenfalls und gibt dir dann den Preis.', werte: { geld: 30, ruf: 10, gesundheit: -4 }, merke: { regenmesser: 1 } }, daneben: { text: 'Lobende Erwähnung, zwischen einem Gedicht und einem Kaffeefleck.', werte: { ruf: 2, gesundheit: -4, wissen: 2 } } },
      { text: 'Gemeinsam mit Elif einreichen', probe: ['wissen', 34], ergebnis: { text: 'Ihre Fragen, deine Antworten. Ihr teilt euch den Regenmesser wochenweise.', werte: { geld: 15, ruf: 6 }, bez: { elif: 12 } }, daneben: { text: 'Ihr verliert, habt aber die ganze Nacht über Tau gestritten. Es war großartig.', bez: { elif: 10 } } },
      { text: 'Schlafen', ergebnis: { text: 'Viktor gewinnt. Er sieht müde aus.', werte: { gesundheit: 4 }, bez: { viktor: 1 } } },
    ],
  },
  {
    id: 'erstsemester', titel: 'Tränen im Treppenhaus', bei: ['studium', 'wg'], wenn: (s) => datum(s.tag).jahr >= 3,
    text: 'Auf der Treppe sitzt jemand aus dem ersten Jahr und starrt auf eine 5,0 in Wolkenkunde. „Alle anderen können das. Ich gehöre nicht hierher.“',
    optionen: [
      { text: 'Von deiner schlechtesten Note erzählen', ergebnis: { text: 'Aus Schluchzen wird Schluckauf, aus Schluckauf Lachen. Von da an grüßt dich jemand jeden Morgen.', werte: { ruf: 4, laune: 5 }, spaeter: { id: 'erstsemester-dank', tage: [90, 180] } } },
      { text: 'Nachhilfe anbieten', ergebnis: { text: 'Beim Erklären verstehst du es selbst endlich ganz.', werte: { wissen: 3, ruf: 4 }, lern: 3, spaeter: { id: 'erstsemester-dank', tage: [90, 180] } } },
      { text: 'Leise vorbeigehen', ergebnis: { text: 'Drei Stufen lang tust du so, als hättest du es nicht gesehen. Es ist eine lange Treppe.', werte: { laune: -4 } } },
    ],
  },
  {
    id: 'erstsemester-dank', titel: 'Eine 1,7 in Wolkenkunde',
    text: 'Jemand rennt quer über den Hof auf dich zu und schwenkt einen Zettel. Die Person von der Treppe, damals mit der 5,0. „Eins Komma sieben! Wegen dir!“ Dann überreicht sie dir ein selbst geblasenes, sehr schiefes Glas.',
    optionen: [
      { text: 'Es ins Fenster stellen', ergebnis: { text: 'Es steht dort neben deinem leeren. Morgens werfen beide denselben Schatten.', werte: { laune: 12, ruf: 5 }, merke: { mentor: 1 } } },
      { text: '„Wegen dir selbst.“', ergebnis: { text: 'Das hört man selten genug. Es sitzt.', werte: { laune: 9, ausstrahlung: 3, ruf: 5 }, merke: { mentor: 1 } } },
    ],
  },
]
