import type { Ereignis } from '../../logik/typen'
import { datum } from '../../logik/kalender'

export const stadt: Ereignis[] = [
  {
    id: 'taschendieb', titel: 'Kleine Finger', bei: ['stadt'],
    text: 'Im Gedränge am Fischmarkt spürst du eine Hand in deiner Tasche. Sie gehört einem Affen im Matrosenanzug. Er grinst.',
    optionen: [
      { text: 'Hinterherrennen', probe: ['gesundheit', 48], ergebnis: { text: 'Über Kisten, unter Netzen durch. Du bekommst dein Geld zurück und seine Mütze dazu.', werte: { laune: 6, geld: 3 } }, daneben: { text: 'Der Affe kennt Unterwind besser als du.', werte: { geld: -12, laune: -3 } } },
      { text: 'Ihm etwas Besseres anbieten', ergebnis: { text: 'Ein Apfel gegen deinen Beutel. Er prüft ihn, beißt hinein und salutiert.', werte: { geld: -1, laune: 5, ausstrahlung: 1 } } },
      { text: 'Laut nach dem Besitzer rufen', ergebnis: { text: 'Ein Drehorgelspieler wird sehr klein. Er zahlt dir das Doppelte, damit du leiser rufst.', werte: { geld: 9 } } },
    ],
  },
  {
    id: 'wetterdomino', titel: 'Wetterdomino', bei: ['stadt'],
    text: 'Die beiden Alten im Café Pegelstand suchen eine dritte Person fürs Wetterdomino. Einsatz: acht Tropfen. Regeln: „Lernst du unterwegs.“',
    optionen: [
      { text: 'Mitspielen', braucht: (s) => s.werte.geld >= 8, probe: ['wissen', 34], ergebnis: { text: 'Du legst Föhn an Kaltfront, und die beiden schweigen respektvoll. Zwanzig Tropfen.', werte: { geld: 20, laune: 5 } }, daneben: { text: 'Hagel darf nie an Dienstag. Das hättest du wissen müssen, sagen sie.', werte: { geld: -8, laune: 1 } } },
      { text: 'Zuschauen und lernen', ergebnis: { text: 'Nach zwei Stunden verstehst du drei Regeln. Sie widersprechen sich.', werte: { wissen: 2, laune: 2 } } },
      { text: 'Nach früher fragen', ergebnis: { text: '„Früher“, sagt der eine, „hat man vom Hafen aus noch Glocken gehört. Von unten.“ Der andere legt schnell den nächsten Stein.', merke: { stimmen: 1 }, werte: { wissen: 2 } } },
    ],
  },
  {
    id: 'hafenfest-tombola', titel: 'Tombola am Kai', bei: ['stadt'],
    text: 'Eine Tombola zugunsten der Hafenmöwen. Hauptpreis: „Etwas sehr Großes unter einem Tuch“. Es atmet.',
    optionen: [
      { text: 'Drei Lose kaufen (6 Tropfen)', braucht: (s) => s.werte.geld >= 6, probe: ['laune', 60], ergebnis: { text: 'Gewonnen! Unter dem Tuch: ein Blasebalg von der Größe eines Bootes. Die Drachenwerkstatt kauft ihn dir sofort ab.', werte: { geld: 24, laune: 6 } }, daneben: { text: 'Drei Nieten und ein Trostpreis: eine getrocknete Makrele mit Schleife.', werte: { geld: -6, laune: 2 } } },
      { text: 'Unter das Tuch schauen', ergebnis: { text: 'Es ist ein Blasebalg. Er ist fast ein bisschen enttäuscht, dass du es jetzt weißt.', werte: { wissen: 1, laune: 1 } } },
    ],
  },
  {
    id: 'strassenmusik', titel: 'Hut auf dem Pflaster', bei: ['stadt', 'chor'],
    text: 'Mattis macht Straßenmusik und winkt dich heran. „Ich spiele, du singst, wir teilen.“ Es ist Markttag.',
    optionen: [
      { text: 'Singen', probe: ['ausstrahlung', 26], ergebnis: { text: 'Beim Refrain singt der Fischhändler mit. Der Hut klimpert.', werte: { geld: 14, ausstrahlung: 2, laune: 5 }, bez: { mattis: 7 } }, daneben: { text: 'Man gibt euch Geld, damit ihr umzieht.', werte: { geld: 5, laune: 3 }, bez: { mattis: 5 } } },
      { text: 'Dazu ein Tanzlüftchen zaubern', probe: ['magie', 28], ergebnis: { text: 'Röcke, Hüte und Servietten tanzen über den Markt. So voll war der Hut noch nie.', werte: { geld: 18, magie: 2 }, bez: { mattis: 7 } }, daneben: { text: 'Es tanzt auch das Gemüse.', werte: { geld: -5, laune: 4 }, bez: { mattis: 4 } } },
      { text: 'Etwas in den Hut werfen', ergebnis: { text: 'Mattis spielt dir dafür deine eigene kleine Melodie. Sie bleibt dir den ganzen Tag.', werte: { geld: -2, laune: 6 }, bez: { mattis: 4 } } },
    ],
  },
  {
    id: 'touristen', titel: 'Einmal mit Wetter, bitte', bei: ['stadt'],
    text: 'Eine Reisegruppe aus der Ebene hält dich für die Stadtführung. Zwölf Hüte schauen dich erwartungsvoll an.',
    optionen: [
      { text: 'Eine Führung improvisieren', probe: ['ausstrahlung', 32], ergebnis: { text: '„Zu Ihrer Linken der Stein, auf dem niemals jemand saß.“ Sie schreiben mit. Sie geben Trinkgeld.', werte: { geld: 18, laune: 6 } }, daneben: { text: 'Ihr landet in der Kläranlage. Zwei fragen, ob das inklusive ist.', werte: { laune: 2, ruf: -2 } } },
      { text: 'Ihnen echten Nebel verkaufen', ergebnis: { text: 'In Marmeladengläsern, mit handgeschriebenem Etikett. Der Nebel ist echt, der Preis unverschämt.', werte: { geld: 13 } } },
      { text: 'Den Weg zum Verkehrsbüro zeigen', ergebnis: { text: 'Zwölf Hüte ziehen im Gänsemarsch davon. Einer winkt.', werte: { ruf: 2 } } },
    ],
  },
  {
    id: 'schwarzmarkt-glas', titel: 'Ein Glas ohne Schatten', bei: ['schwarzmarkt'], einmalig: true,
    text: 'Eine Händlerin mit nur einem Handschuh schiebt dir ein Glas zu, das keinen Schatten wirft. „Abendlicht aus Altwind. Echt. Zwanzig Tropfen, und Sie haben mich nie gesehen.“',
    optionen: [
      { text: 'Kaufen', braucht: (s) => s.werte.geld >= 20, ergebnis: { text: 'Zu Hause öffnest du es einen Spalt. Das Zimmer füllt sich mit goldenem Licht und dem Klang von Besteck. Du schließt es sofort wieder.', werte: { geld: -20, magie: 6 }, merke: { abendlicht: 1, stimmen: 1 } } },
      { text: 'Fragen, was Altwind ist', ergebnis: { text: 'Sie zieht das Glas zurück. „Fragen kosten extra.“ Am nächsten Tag ist ihr Stand leer.', werte: { wissen: 2 } } },
      { text: 'Sie der Hafenwache melden', ergebnis: { text: 'Man findet nur den einen Handschuh. Er ist sehr alt.', werte: { ruf: 3 } } },
    ],
  },
  {
    id: 'hehler', titel: 'Ein Gefallen', bei: ['schwarzmarkt', 'job-schmuggel'],
    text: 'Der Mann, den alle nur „den Pegel“ nennen, legt dir den Arm um die Schulter. „Ein Paket. Eine Nacht unter deinem Bett. Fünfundzwanzig Tropfen. Nicht schütteln.“',
    optionen: [
      { text: 'Annehmen', ergebnis: { text: 'Das Paket weint nachts leise. Am Morgen ist es weg, das Geld liegt da.', werte: { geld: 25, laune: -4, gesundheit: -2 }, spaeter: { id: 'paket-folge', tage: [12, 35] } } },
      { text: 'Annehmen und hineinsehen', ergebnis: { text: 'Drinnen sitzt eine Babywolke, verboten jung. Du lässt sie frei und dem Pegel ein Glas Dampf zurück.', werte: { laune: 6, magie: 2 }, merke: { pegel_feind: 1 }, spaeter: { id: 'paket-folge', tage: [12, 35] } } },
      { text: 'Ablehnen', ergebnis: { text: '„Schade“, sagt er. „Ich mag Leute, die Nein sagen können. Aus der Ferne.“', werte: { ruf: 1 } } },
    ],
  },
  {
    id: 'paket-folge', titel: 'Der Pegel erinnert sich',
    text: (s) => (s.merker.pegel_feind ? '„Dampf“, sagt der Pegel. „Ich habe einem sehr wichtigen Menschen Dampf verkauft.“ Hinter ihm stehen zwei, die nicht lächeln.' : '„Gute Arbeit neulich“, sagt der Pegel. „Ich hätte da etwas Dauerhaftes.“'),
    optionen: [
      { text: 'Dich freikaufen (20 Tropfen)', braucht: (s) => s.werte.geld >= 20, ergebnis: { text: 'Er zählt nach, nickt und vergisst dein Gesicht. Er ist sehr gut im Vergessen.', werte: { geld: -20, laune: 3 } } },
      { text: 'Ihm die Stirn bieten', probe: ['ausstrahlung', 46], ergebnis: { text: 'Du erzählst ihm ruhig, was du alles weißt. Er lacht zuerst, dann nicht mehr. Man lässt dich künftig in Frieden.', werte: { ruf: 6, ausstrahlung: 3 } }, daneben: { text: 'Du verlierst zwei Zähne an Selbstbewusstsein und ein Paar Schuhe.', werte: { gesundheit: -9, laune: -5, geld: -8 } } },
      { text: 'Der Hafenwache alles erzählen', ergebnis: { text: 'Der Pegel wandert für ein Jahr hinter Gitter. Das Rektorat erfährt leider auch von deinem Teil.', verwarnung: 1, werte: { ruf: 5 } } },
    ],
  },
  // Jobs
  {
    id: 'glas-meisterstueck', titel: 'Dein erstes eigenes Glas', bei: ['job-glas'], wenn: (s) => s.schichten.glas >= 8, einmalig: true,
    text: 'Meisterin Tamm legt die Zange hin. „Heute machen Sie. Ich schaue nur böse.“ Der Ofen faucht.',
    optionen: [
      { text: 'Ein klassisches Sturmglas', probe: ['magie', 28], ergebnis: { text: 'Rund, dicht, ohne eine einzige Blase. Tamm klopft dagegen, lauscht und stellt es ins Schaufenster.', werte: { ruf: 6, geld: 14, laune: 8 }, gunst: { karadag: 6 }, merke: { meisterglas: 1 } }, daneben: { text: 'Es wird eine Vase. Tamm stellt eine einzelne Distel hinein. „Auch gut.“', werte: { laune: 4, magie: 2 } } },
      { text: 'Etwas völlig Neues', probe: ['magie', 42], ergebnis: { text: 'Ein Glas mit zwei Kammern, in dem Sonne und Regen einander zusehen. Tamm sagt drei Minuten lang nichts.', werte: { ruf: 10, geld: 20, magie: 3 }, gunst: { karadag: 10 }, merke: { meisterglas: 1 } }, daneben: { text: 'Es ist neu. Es ist auch kaputt. Beides stimmt.', werte: { magie: 3, geld: -4 } } },
    ],
  },
  {
    id: 'glas-verbrennung', titel: 'Heiße Pfeife', bei: ['job-glas'],
    text: 'Ein Moment Unachtsamkeit, und die glühende Pfeife rollt auf den Lehrjungen zu.',
    optionen: [
      { text: 'Mit der Hand stoppen', ergebnis: { text: 'Es zischt. Jetzt hast du auch so eine Narbe wie Karadağ. Tamm zahlt dir den doppelten Tag.', werte: { gesundheit: -9, geld: 12, ruf: 5 }, gunst: { karadag: 5 } } },
      { text: 'Mit einer Bö ablenken', probe: ['magie', 30], ergebnis: { text: 'Ein kurzer Stoß, und sie rollt in den Sand. „Windhände“, brummt Tamm. „Nützlich.“', werte: { magie: 3, geld: 5 } }, daneben: { text: 'Die Bö facht den Ofen an. Jetzt rennen alle.', werte: { gesundheit: -4, geld: -5 } } },
    ],
  },
  {
    id: 'kneipe-schlaegerei', titel: 'Stühle fliegen', bei: ['job-kneipe'],
    text: 'Zwei Schiffsmannschaften, ein Tisch, eine Beleidigung über die Mutter eines Steuermanns. Der erste Stuhl hebt ab.',
    optionen: [
      { text: 'Auf den Tresen steigen und brüllen', probe: ['ausstrahlung', 36], ergebnis: { text: '„Wer wirft, zahlt!“ Der Stuhl wird sehr sanft abgestellt. Die Wirtin gibt dir eine Runde Trinkgeld.', werte: { geld: 14, ruf: 5, ausstrahlung: 2 } }, daneben: { text: 'Der zweite Stuhl gilt dir.', werte: { gesundheit: -8, geld: 5 } } },
      { text: 'Freibier auf Kosten des Hauses', ergebnis: { text: 'Frieden in vier Sekunden. Die Wirtin zieht es dir vom Lohn ab, aber lächelnd.', werte: { geld: -7, ruf: 3, laune: 4 } } },
      { text: 'Hinter dem Fass abwarten', ergebnis: { text: 'Dort ist es gemütlich. Anselm vom Friedhof sitzt auch da und verteilt Visitenkarten.', werte: { laune: 4 } } },
    ],
  },
  {
    id: 'kneipe-seemann', titel: 'Seemannsgarn', bei: ['job-kneipe', 'stadt'],
    text: 'Ein alter Matrose winkt dich heran. „Ich war auf der ‚Möwenklage‘“, sagt er. „Mit der Ferrant. Bevor sie Rektorin war. Willst du wissen, was wirklich passiert ist?“',
    optionen: [
      { text: 'Ihm ein Bier hinstellen', ergebnis: { text: '„Das Seil ist nicht gerissen. Sie hat es durchgeschnitten, sonst wären wir alle weg. Seitdem hört sie ihn rufen.“ Er trinkt aus. „Wir hören ihn alle.“', werte: { geld: -2, wissen: 3 }, merke: { stimmen: 1, moewenklage: 1 } } },
      { text: 'Es nicht wissen wollen', ergebnis: { text: '„Klug“, sagt er und dreht sein Glas. „Klüger als ich.“', gunst: { odile: 3 }, werte: { laune: 1 } } },
    ],
  },
  {
    id: 'drachen-probeflug', titel: 'Probeflug', bei: ['job-drachen'],
    text: 'Die Gebrüder Quast haben einen Drachen gebaut, der einen Menschen tragen soll. Beide schauen dich an. „Du bist doch versichert?“',
    optionen: [
      { text: 'Einsteigen', probe: ['gesundheit', 50], ergebnis: { text: 'Vier Minuten über Unterwind. Die Dächer sehen aus wie Schuppen, das Wolkenmeer wie ein schlafendes Tier. Du schreist vor Glück.', werte: { laune: 14, geld: 12, ruf: 5 }, training: 4 }, daneben: { text: 'Vier Sekunden über Unterwind. Der Heringsstand fängt dich auf.', werte: { gesundheit: -9, geld: 8, laune: 2 } } },
      { text: 'Einen Sandsack schicken', ergebnis: { text: 'Der Sandsack kommt nie zurück. Er hat jetzt ein besseres Leben, sagt der jüngere Quast.', werte: { geld: 5, wissen: 1 } } },
      { text: 'Toivo fragen, ob er will', ergebnis: { text: 'Toivo sagt „Hm“, fliegt eine perfekte Acht und sagt noch mal „Hm“.', bez: { toivo: 11 } } },
    ],
  },
  {
    id: 'drachen-bruder', titel: 'Der Streit um den Leim', bei: ['job-drachen'],
    text: 'Heute reden die Gebrüder Quast wirklich nicht mehr miteinander. Du trägst Sätze von einer Werkbank zur anderen. „Sag ihm, sein Leim ist wie er: klumpig.“',
    optionen: [
      { text: 'Falsch, aber freundlich übersetzen', probe: ['ausstrahlung', 30], ergebnis: { text: '„Er sagt, er vermisst euren gemeinsamen Leim.“ Stille. Eine Umarmung. Sehr klebrig.', werte: { geld: 12, laune: 8 } }, daneben: { text: 'Sie merken es sofort und sind sich einig: über dich.', werte: { geld: 3, laune: -2 } } },
      { text: 'Einen dritten Leim erfinden', probe: ['wissen', 38], ergebnis: { text: 'Er hält Seide, Holz und, wie sich zeigt, Familien.', werte: { geld: 16, wissen: 2, ruf: 3 } }, daneben: { text: 'Er hält vor allem dich. Am Tisch. Bis zum Abend.', werte: { laune: 1, gesundheit: -1 } } },
    ],
  },
  {
    id: 'schmuggel-gewissen', titel: 'Kiste Nummer fünf', bei: ['job-schmuggel'],
    text: 'Eine der Kisten ist beschriftet: „Dürre, konzentriert. Bestimmung: Hochkar.“ Wer das im Bergdorf öffnet, hat jahrelang keinen Regen mehr.',
    optionen: [
      { text: 'Über Bord gehen lassen', ergebnis: { text: 'Das Meer zischt kurz und schluckt. Dein Lohn heute: null. Du schläfst trotzdem gut.', werte: { geld: -15, laune: 6 }, merke: { gewissen: 1 } } },
      { text: 'Abliefern und schweigen', ergebnis: { text: 'Doppelter Lohn. Im Radio reden sie Wochen später über Hochkar.', werte: { geld: 30, laune: -10 }, merke: { duerre: 1 }, spaeter: { id: 'duerre-folge', tage: [40, 90] } } },
      { text: 'Gegen Sommerregen austauschen', probe: ['magie', 36], ergebnis: { text: 'Wer immer das bestellt hat, wird sich wundern. Hochkar hat die beste Apfelernte seit Jahrzehnten.', werte: { geld: 10, laune: 8, magie: 2 } }, daneben: { text: 'Beim Umfüllen trocknet dir die Hand aus wie altes Leder. Es heilt, langsam.', werte: { gesundheit: -8 } } },
    ],
  },
  {
    id: 'duerre-folge', titel: 'Die Leute aus Hochkar',
    text: 'Am Fuß der Klippe lagern Familien aus Hochkar mit leeren Eimern. Seit Wochen kein Tropfen. Du weißt, warum. Sonst weiß es niemand.',
    optionen: [
      { text: 'Mit Vossberg Regen hinaufbringen', ergebnis: { text: 'Drei Tage Arbeit, dann regnet es in Hochkar. Vossberg fragt nicht, woher du die genaue Zusammensetzung der Dürre kennst. Sie notiert es nur.', werte: { gesundheit: -7, laune: 8, ruf: 6, magie: 3 }, gunst: { vossberg: 4 }, merke: { duerre: -1, gewissen: 1 } } },
      { text: 'Alles gestehen', ergebnis: { text: 'Es kostet dich eine Verwarnung und viel Schlaf. Eine alte Frau aus Hochkar gibt dir trotzdem die Hand.', verwarnung: 1, werte: { laune: 3 }, merke: { duerre: -1, ehrlich: 1 } } },
      { text: 'Geld spenden und schweigen', braucht: (s) => s.werte.geld >= 30, ergebnis: { text: 'Du wirfst die dreißig Tropfen in die Büchse. Sie klingen hohl.', werte: { geld: -30, laune: -5 } } },
      { text: 'Einen anderen Weg nehmen', ergebnis: { text: 'Es gibt noch eine zweite Treppe. Sie hat mehr Stufen, als du in Erinnerung hattest.', werte: { laune: -9 } } },
    ],
  },
  // Ferien
  {
    id: 'ferien-heimweh', titel: 'Das alte Zimmer', bei: ['ferien'],
    text: 'Zuhause ist alles kleiner geworden. In der Schublade liegt eine Liste, die du als Kind geschrieben hast: „Dinge, die ich mal können will.“ Punkt eins: „Regen machen.“',
    optionen: [
      { text: 'Punkt eins abhaken, live', ergebnis: { text: 'Ein winziger Schauer im Kinderzimmer. Deine Familie steht in der Tür und sagt nichts. Dann holt jemand Handtücher und jemand anderes Kuchen.', werte: { laune: 13, magie: 1 } } },
      { text: 'Neue Punkte ergänzen', ergebnis: { text: 'Ganz unten schreibst du etwas, das du noch niemandem gesagt hast. Dann legst du die Liste zurück.', werte: { laune: 7, wissen: 2 } } },
    ],
  },
  {
    id: 'ferien-familie', titel: 'Was machst du da eigentlich?', bei: ['ferien'],
    text: 'Beim Essen fragt die ganze Verwandtschaft, was man mit Wettermagie „später mal“ macht. Eine Tante schlägt Zahnmedizin vor.',
    optionen: [
      { text: 'Ihren Kaffee umrühren, ohne ihn zu berühren', probe: ['magie', 26], ergebnis: { text: 'Der Löffel dreht sich, die Tante auch. Das Thema Zahnmedizin ist erledigt.', werte: { laune: 8, ausstrahlung: 2 } }, daneben: { text: 'Der Kaffee rührt sich. Quer über die Tischdecke. „Zahnmedizin“, sagt die Tante.', werte: { laune: 2 } } },
      { text: 'Ehrlich sagen, dass du es nicht weißt', ergebnis: { text: '„Wusste ich mit vierzig auch noch nicht“, sagt dein Großonkel. Es ist sein längster Satz seit Jahren.', werte: { laune: 6 } } },
    ],
  },
  {
    id: 'zeitung', titel: 'Der Unterwinder Bote', bei: ['stadt', 'freunde'], wenn: (s) => s.werte.ruf >= 35 && datum(s.tag).jahr >= 2,
    text: 'Eine Reporterin vom „Unterwinder Boten“ will ein Porträt über dich schreiben: „Junge Talente der Klippe“. Sie hat einen sehr spitzen Bleistift.',
    optionen: [
      { text: 'Bescheiden bleiben', ergebnis: { text: 'Der Artikel ist kurz, warm und richtig. Deine Familie bestellt vierzig Stück.', werte: { ruf: 6, laune: 4 } } },
      { text: 'Ein wenig übertreiben', probe: ['ausstrahlung', 40], ergebnis: { text: '„Zähmte einen Orkan mit einem Löffel.“ Niemand prüft es nach. Alle grüßen.', werte: { ruf: 11 } }, daneben: { text: 'Sie prüft es nach. Die Überschrift lautet „Der Löffel der Wahrheit“.', werte: { ruf: -7 } } },
      { text: 'Über die Stimmen im Wolkenmeer reden', ergebnis: { text: 'Der Artikel erscheint nie. Dafür liegt eine Karte von Odile in deinem Fach: „Danke für den Versuch.“', gunst: { odile: 6 }, werte: { ruf: -1 } } },
    ],
  },
]
