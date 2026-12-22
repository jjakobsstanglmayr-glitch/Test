import type { Ereignis } from '../../logik/typen'
import { datum } from '../../logik/kalender'
import { besteFreunde } from '../../logik/kern'

export const klippe: Ereignis[] = [
  {
    id: 'hut', titel: 'Ein Hut aus dem Nichts', bei: ['klippe'], einmalig: true,
    text: 'Der Aufwind trägt einen Hut aus dem Wolkenmeer herauf. Altmodisch, trocken, noch warm vom Kopf. Er dreht sich vor dir in der Luft wie ein Fragezeichen.',
    optionen: [
      { text: 'Aufsetzen', ergebnis: { text: 'Für einen Augenblick riechst du Brot und hörst Teller klappern. Dann ist es nur ein Hut.', werte: { ausstrahlung: 3, magie: 2 }, merke: { hut: 1 } } },
      { text: 'Zurückwerfen', ergebnis: { text: 'Er fällt. Sehr leise, sehr weit unten, sagt jemand: „Na endlich.“', werte: { magie: 3 }, merke: { stimmen: 1 } } },
      { text: 'Der Rektorin bringen', ergebnis: { text: 'Ferrant setzt sich hin, bevor sie den Hut nimmt. Du hast sie noch nie sitzen sehen. „Wo genau?“, fragt sie.', gunst: { odile: 10 } } },
    ],
  },
  {
    id: 'gelaender', titel: 'Das lose Geländer', bei: ['klippe'],
    text: 'Das Geländer am Klippenweg hängt nur noch an einer Schraube. Dahinter kommt lange nichts.',
    optionen: [
      { text: 'Reparieren', ergebnis: { text: 'Mit deinem Gürtel, zwei Nägeln und Bruno, der zufällig vorbeikommt und das Ganze einfach festhält.', bez: { bruno: 6 }, werte: { ruf: 3 } } },
      { text: 'Melden', ergebnis: { text: 'Es gibt ein Formular. Es gibt ein Formular für das Formular. Aber zwei Wochen später ist es heil.', werte: { ruf: 2, laune: -1 } } },
      { text: 'Mit Regenfäden festbinden', zauber: 'regenfaden', ergebnis: { text: 'Das Geländer hält und glitzert. Man nennt die Stelle jetzt „Perlenweg“.', werte: { ruf: 6, magie: 2 } } },
      { text: 'Darüberbalancieren', probe: ['gesundheit', 58], ergebnis: { text: 'Elf Schritte, kein Atemzug. Unten applaudiert ein Schwarm Schwalben.', werte: { laune: 8, ruf: 2 } }, daneben: { text: 'Beim neunten Schritt fängt dich eine Bö auf. Du bist sicher, dass es kein Zufall war.', werte: { gesundheit: -5, laune: -3 } } },
    ],
  },
  {
    id: 'ziege', titel: 'Die Ziege Professor Emeritus', bei: ['klippe', 'schlaf'],
    text: 'Eine Ziege steht in deinem Zimmer und frisst deine Mitschriften. Sie kaut nachdenklich, als prüfe sie den Inhalt.',
    optionen: [
      { text: 'Mit Brot ablenken', ergebnis: { text: 'Sie tauscht Kapitel fünf gegen zwei Scheiben Roggen. Ein fairer Handel.', lern: -2, werte: { laune: 5 } } },
      { text: 'Ihr den Stoff vortragen', ergebnis: { text: 'Beim Erklären merkst du, was du nicht verstanden hast. Die Ziege wusste es längst.', lern: 4 } },
      { text: 'Sie Viktor ins Zimmer stellen', ergebnis: { text: 'Sein Schrei ist erstaunlich hoch. Die Ziege kommt satt zurück.', bez: { viktor: -8 }, werte: { laune: 8 } } },
    ],
  },
  {
    id: 'flaschenpost', titel: 'Glaspost', bei: ['klippe', 'stadt'],
    text: 'In den Netzen am Hafen hängt ein verkorktes Glas mit einem Zettel: „An die Person, die das findet: Wie ist das Wetter bei euch?“ Kein Absender.',
    optionen: [
      { text: 'Antworten und ins Wolkenmeer werfen', ergebnis: { text: 'Du schreibst: „Unentschlossen. Und bei euch?“', werte: { laune: 4 }, spaeter: { id: 'glaspost-antwort', tage: [30, 70] } } },
      { text: 'An die Kneipenwand hängen', ergebnis: { text: 'Bald kleben zwanzig Antworten daneben. Die meisten betreffen Bier.', werte: { ruf: 3, laune: 3 } } },
      { text: 'Das Glas untersuchen', probe: ['wissen', 38], ergebnis: { text: 'Mundgeblasen, zweihundert Jahre alte Technik, aber die Tinte ist frisch. Karadağ pfeift durch die Zähne.', gunst: { karadag: 6 }, werte: { wissen: 3 } }, daneben: { text: 'Es ist ein Glas. Es war ein Glas.', werte: { laune: -2 } } },
    ],
  },
  {
    id: 'glaspost-antwort', titel: 'Bei uns ist Abend',
    text: 'Wieder hängt ein Glas im Netz, dieselbe Schrift: „Bei uns ist Abend. Schon länger. Danke, dass ihr fragt.“ Beigelegt ist ein getrockneter Zweig Lavendel. Lavendel wächst hier nirgends.',
    optionen: [
      { text: 'Weiterschreiben', ergebnis: { text: 'Daraus wird eine Brieffreundschaft mit jemandem, der nie sagt, wo er wohnt.', werte: { laune: 7, magie: 2 }, merke: { stimmen: 1, brieffreund: 1 } } },
      { text: 'Odile den Lavendel zeigen', ergebnis: { text: 'Sie riecht daran und schließt die Augen. „Auf der Fensterbank“, sagt sie. „In Altwind stand er auf jeder Fensterbank. Steht in den Büchern“, fügt sie schnell hinzu.', gunst: { odile: 9 } } },
    ],
  },
  {
    id: 'sternschnuppe', titel: 'Gefallener Stern', bei: ['klippe', 'magie'],
    text: 'Eine Sternschnuppe schlägt zehn Schritte vor dir ein und bleibt zischend im Gras liegen, groß wie eine Pflaume.',
    optionen: [
      { text: 'Aufheben', probe: ['magie', 38], ergebnis: { text: 'Heiß, aber freundlich. In deiner Lampe brennt sie noch ein ganzes Jahr.', werte: { magie: 5, laune: 5 } }, daneben: { text: 'Heiß. Nur heiß.', werte: { gesundheit: -6, magie: 2 } } },
      { text: 'Verkaufen', ergebnis: { text: 'Der Juwelier zahlt in großen Scheinen und kleinen Komplimenten.', werte: { geld: 26 } } },
      { text: 'Dir etwas wünschen und warten, bis sie erlischt', ergebnis: { text: 'Es dauert bis Mitternacht. Du verrätst niemandem, was es war.', werte: { laune: 9 } } },
    ],
  },
  {
    id: 'nebelfischer', titel: 'Der alte Nebelfischer', bei: ['klippe'],
    text: 'Am Rand der Klippe sitzt ein Mann und angelt im Wolkenmeer. „Beißt was?“, fragst du. „Manchmal“, sagt er. „Letztes Jahr ein Kochtopf. Noch voll.“',
    optionen: [
      { text: 'Dich dazusetzen', ergebnis: { text: 'Zwei Stunden kein Wort, kein Biss. Beim Abschied gibt er dir einen Haken aus Mondsilber.', werte: { laune: 6, magie: 2 } } },
      { text: 'Fragen, was in dem Topf war', ergebnis: { text: '„Linsensuppe. War gut.“ Er zwinkert, aber seine Hände zittern.', werte: { wissen: 2 }, merke: { stimmen: 1 } } },
      { text: 'Selbst auswerfen', probe: ['magie', 30], ergebnis: { text: 'Ein Ruck! Du ziehst ein Straßenschild herauf: „Lindengasse“. Der Alte wird sehr still.', werte: { magie: 3, ruf: 2 }, gunst: { odile: 3 } }, daneben: { text: 'Du fängst deinen eigenen Mantel.', werte: { laune: 2 } } },
    ],
  },
  {
    id: 'mini-tornado', titel: 'Haustier auf Zeit', bei: ['magie', 'wg'],
    text: 'Beim Üben ist dir ein Tornado entstanden, etwa so groß wie eine Katze. Er schnurrt und räumt dein Regal um.',
    optionen: [
      { text: 'Behalten und benennen', ergebnis: { text: 'Er heißt jetzt Bröckchen. Bröckchen schläft im Papierkorb.', werte: { laune: 8, geld: -3 }, merke: { tornado: 1 }, spaeter: { id: 'broeckchen', tage: [40, 80] } } },
      { text: 'Ordentlich auflösen', probe: ['magie', 26], ergebnis: { text: 'Ein sauberer Gegenwirbel. Nkemelu hätte genickt.', werte: { magie: 3 } }, daneben: { text: 'Jetzt sind es zwei.', werte: { laune: -2, magie: 1 }, bez: { rafael: -4 } } },
      { text: 'Als Staubsauger vermieten', ergebnis: { text: 'Vier Zimmer, vier Tropfen das Stück, nur ein verschwundener Hamster. Er tauchte wieder auf, begeistert.', werte: { geld: 16 } } },
    ],
  },
  {
    id: 'broeckchen', titel: 'Bröckchen wird groß',
    text: 'Dein Haustornado reicht jetzt bis zur Decke und hat heute früh ein Fahrrad verschluckt. Er schaut schuldbewusst, soweit Wirbel das können.',
    optionen: [
      { text: 'Auf der Klippe freilassen', ergebnis: { text: 'Er dreht noch eine Ehrenrunde um dich, dann zieht er hinaus. Manchmal liegt morgens ein Fahrradteil vor deiner Tür. Ein Geschenk.', werte: { laune: 5, magie: 4, ruf: 3 } } },
      { text: 'Dem Blitzfang-Team schenken', ergebnis: { text: 'Bestes Trainingsgerät seit Jahren. Wanda strickt ihm eine sehr weite Mütze.', training: 7, bez: { wanda: 8 } } },
      { text: 'Heimlich weiter behalten', ergebnis: { text: 'Das geht genau zwei Nächte gut. Dann fehlt der WG das Dach.', verwarnung: 1, werte: { geld: -18, laune: 4 } } },
    ],
  },
  {
    id: 'farbregen', titel: 'Farbregen', bei: ['magie', 'klippe'],
    text: 'Dein Übungsregen fällt heute violett. Der ganze Innenhof verfärbt sich, einschließlich Prof. Vossberg.',
    optionen: [
      { text: 'Dich stellen', ergebnis: { text: '„Welche Mischung?“, fragt sie nur und hält ihr Notizheft unter den Schirm.', gunst: { vossberg: 7 }, werte: { magie: 2 } } },
      { text: 'Es Kunst nennen', probe: ['ausstrahlung', 34], ergebnis: { text: 'Bis zum Abend stehen Leute Schlange, um violett zu werden.', werte: { ruf: 8, geld: 8 } }, daneben: { text: 'Die Wäscherei hat eine andere Meinung zur Kunst.', werte: { geld: -10, ruf: -2 } } },
      { text: 'Schnell mit Klarregen nachspülen', probe: ['magie', 32], ergebnis: { text: 'Nach zehn Minuten ist nur noch die Katze violett. Ihr steht es.', werte: { magie: 3 } }, daneben: { text: 'Aus Violett wird Senfgelb.', werte: { ruf: -4 } } },
    ],
  },
  {
    id: 'verwehter-brief', titel: 'Ein verwehter Brief', bei: ['klippe', 'stadt'], figur: 'bekannt',
    text: 'Der Wind klatscht dir einen Brief ins Gesicht. Es ist ein Liebesbrief ohne Empfänger, unterschrieben von {F}. Er ist wirklich schön.',
    optionen: [
      { text: 'Diskret zurückgeben', ergebnis: { text: '{F} wird rot bis zum Kragen. „Du hast nichts gelesen.“ „Kein Wort.“ Ihr wisst beide, dass das nicht stimmt.', naehe: 11 } },
      { text: 'Am schwarzen Brett aushängen', ergebnis: { text: 'Bis Mittag kennt ihn jeder auswendig. {F} redet nicht mehr mit dir, dafür schreiben {ihm} drei Leute zurück.', naehe: -20, werte: { laune: 2, ruf: -5 } } },
      { text: 'Einen besseren Schluss dazuschreiben', probe: ['wissen', 34], ergebnis: { text: '{F} liest, stutzt und umarmt dich. Der Brief geht noch am selben Abend raus.', naehe: 14, werte: { ausstrahlung: 1 } }, daneben: { text: 'Du reimst „Herz“ auf „März“. {F} nimmt dir den Stift weg, aber lachend.', naehe: 5 } },
    ],
  },
  {
    id: 'windstille', titel: 'Drei Stunden Windstille', bei: ['klippe', 'magie', 'chor'], wenn: (s) => datum(s.tag).jahr >= 2,
    text: 'Plötzlich steht die Luft. Keine Fahne, kein Blatt, kein Laut. Das gab es zuletzt vor dreißig Jahren. Aus der Tiefe, ganz deutlich, hört die ganze Klippe eine Frau zum Abendessen rufen.',
    optionen: [
      { text: 'Antworten: „Wir kommen gleich!“', ergebnis: { text: 'Stille. Dann, erstaunt: „… wer ist wir?“ Der Wind setzt wieder ein, und niemand will darüber reden.', werte: { magie: 4, laune: -2 }, merke: { stimmen: 1 }, gunst: { odile: 5 } } },
      { text: 'Die anderen beruhigen', ergebnis: { text: '„Nur ein Echo aus Unterwind“, sagst du, so fest du kannst. Sie glauben es gern.', werte: { ruf: 5 } } },
      { text: 'Zu Ferrants Fenster hochsehen', ergebnis: { text: 'Sie steht dort, beide Hände am Rahmen. Sie weint nicht. Sie zählt.', gunst: { odile: 7 }, werte: { wissen: 1 } } },
    ],
  },
  {
    id: 'picknick', titel: 'Picknick im Sturm', bei: ['klippe', 'freunde'], wenn: (s) => besteFreunde(s).length > 0, figur: 'freund',
    text: '{F} hat ein Picknick geplant. Es stürmt. {F} hat trotzdem ein Picknick geplant. Die Decke fliegt bereits.',
    optionen: [
      { text: 'Einen Ruhekreis zaubern', zauber: 'sturmauge', ergebnis: { text: 'Außen Orkan, innen Kerzenlicht. {F} schaut dich an, als hättest du die Welt erfunden.', naehe: 16, werte: { magie: 2, laune: 8 } } },
      { text: 'Die Brote im Flug essen', ergebnis: { text: 'Man muss nur den Mund aufhalten. Ihr lacht, bis ihr nicht mehr könnt.', naehe: 10, werte: { laune: 8, gesundheit: -2 } } },
      { text: 'In die WG umziehen', ergebnis: { text: 'Ihr breitet die Decke auf dem Küchenboden aus. Ameisen kommen trotzdem.', naehe: 7, werte: { laune: 5 } } },
    ],
  },
]
