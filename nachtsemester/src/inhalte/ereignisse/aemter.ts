import type { Ereignis } from '../../logik/typen'
import { notiz, verwarnen } from '../../logik/kern'

const gewaehlt = (amt: 'wg' | 'rat') => (s: Parameters<typeof notiz>[0]) => { s.amt = amt; s.amtZuletzt = s.tag; notiz(s, amt === 'wg' ? 'Zum WG-Sprecheramt gewählt' : 'In den Studierendenrat gewählt') }

export const aemter: Ereignis[] = [
  {
    id: 'wahl-wg', titel: 'Wahl in der WG',
    text: (s) => (s.amt === 'wg' ? 'Dein Jahr im WG-Amt ist um. Der Putzplan hängt noch, das ist mehr, als deine Vorgänger geschafft haben. Trittst du wieder an?' : 'Die WG {wg} wählt, wer sie ein Jahr lang vertritt. Rechte: die WG-Kasse, ein Wort im Rektorat, jeden Monat etwas durchsetzen. Pflichten: zuhören, schlichten, Putzplan.'),
    optionen: [
      { text: 'Mit einer Rede kandidieren', probe: ['ausstrahlung', 27], ergebnis: { text: 'Du sprichst über warme Suppe und kalte Füße, und alle nicken. Gewählt! Führe das Amt mindestens alle drei Wochen aus, sonst gibt es Ärger.', werte: { ruf: 6, laune: 5 }, wirkung: gewaehlt('wg') }, daneben: { text: 'Du verlierst mit drei Stimmen Abstand gegen eine Topfpflanze. Sie hat sehr gute Umfragewerte.', werte: { laune: -5 }, wirkung: (s) => { if (s.amt === 'wg') s.amt = null } } },
      { text: 'Mit deinem Ruf überzeugen', probe: ['ruf', 30], ergebnis: { text: 'Du sagst nur: „Ihr kennt mich.“ Es reicht. Vergiss die Pflichten nicht: alle drei Wochen Amtsgeschäfte.', werte: { ruf: 4, laune: 4 }, wirkung: gewaehlt('wg') }, daneben: { text: '„Eben“, murmelt jemand. Es reicht nicht.', werte: { laune: -4 }, wirkung: (s) => { if (s.amt === 'wg') s.amt = null } } },
      { text: 'Nicht kandidieren', braucht: (s) => s.amt !== 'rat', ergebnis: { text: 'Du wählst und isst Kuchen. Auch das ist Demokratie.', werte: { laune: 3 }, wirkung: (s) => { if (s.amt === 'wg') s.amt = null } } },
      { text: 'Als Ratsmitglied die Wahl leiten', braucht: (s) => s.amt === 'rat', ergebnis: { text: 'Du zählst zweimal, damit niemand meckert. Es meckern trotzdem alle, aber über das Ergebnis.', werte: { ruf: 2 }, wirkung: (s) => { s.amtZuletzt = s.tag } } },
    ],
  },
  {
    id: 'wahl-rat', titel: 'Der Studierendenrat',
    text: 'Im Studierendenrat ist ein Platz frei. Wer dort sitzt, redet bei Strafen, Festen und Stipendien mit. Cosima Strahl kandidiert auch. Ihre Plakate sind aus Seide.',
    optionen: [
      { text: 'Ehrlichen Wahlkampf führen', probe: ['ruf', 44], ergebnis: { text: 'Kein Plakat, dafür hundert Gespräche. Du gewinnst mit elf Stimmen. Cosima gratuliert dir mit einem Händedruck, der wehtut.', werte: { ruf: 9, laune: 7 }, bez: { cosima: -4 }, wirkung: gewaehlt('rat') }, daneben: { text: 'Seide schlägt Ehrlichkeit, dieses Jahr zumindest.', werte: { laune: -6 } } },
      { text: 'Große Versprechen machen', probe: ['ausstrahlung', 40], ergebnis: { text: '„Warmes Badewasser für alle!“ Jubel. Du bist gewählt und hast jetzt ein Problem mit Badewasser.', werte: { ruf: 7 }, wirkung: gewaehlt('rat'), spaeter: { id: 'badewasser', tage: [30, 60] } }, daneben: { text: 'Cosima verspricht zwei Badewannen pro Kopf. Dagegen kommst du nicht an.', werte: { laune: -5 } } },
      { text: 'Cosima ein Bündnis anbieten', ergebnis: { text: 'Sie lächelt wie eine Schachuhr. „Du den Sitz, ich die Tagesordnung.“ Ihr regiert zusammen, meistens in ihrem Sinn.', bez: { cosima: 14 }, werte: { ruf: 3 }, wirkung: gewaehlt('rat'), merke: { cosima_bund: 1 } } },
      { text: 'Beim WG-Amt bleiben', ergebnis: { text: 'Die große Politik kann warten. Der Abfluss nicht.', werte: { laune: 2 } } },
    ],
  },
  {
    id: 'badewasser', titel: 'Das Badewasser', wenn: (s) => s.amt === 'rat',
    text: 'Vor deiner Tür stehen dreißig Leute in Handtüchern. Auf einem Schild steht dein Wahlversprechen, wörtlich, mit Datum.',
    optionen: [
      { text: 'Mit Halina den Kessel umbauen', probe: ['magie', 45], ergebnis: { text: 'Um drei Uhr nachts gurgelt es, dann dampft es. Aus allen Hähnen kommt Sommer. Man trägt dich im Handtuch durch den Flur.', werte: { ruf: 12, laune: 8, gesundheit: -4 }, bez: { halina: 10 } }, daneben: { text: 'Aus allen Hähnen kommt Hagel. Halina lacht Tränen, die dreißig nicht.', werte: { ruf: -7 }, bez: { halina: 6 } } },
      { text: 'Zugeben, dass es Unsinn war', ergebnis: { text: 'Es wird still. Dann sagt jemand: „Wenigstens ehrlich.“ Das Schild bleibt trotzdem hängen.', werte: { ruf: -2, laune: 1 }, merke: { ehrlich: 1 } } },
      { text: 'Eine Kommission gründen', ergebnis: { text: 'Sie tagt bis heute.', werte: { ruf: -4, ausstrahlung: 2 } } },
    ],
  },
  {
    id: 'amt-mahnung', titel: 'Vernachlässigtes Amt',
    text: 'An deiner Tür klebt ein Zettel. Dann noch einer. Beim genaueren Hinsehen ist es eine Tapete aus Beschwerden: Du hast dein Amt zu lange liegen lassen.',
    optionen: [
      { text: 'Alles in einer Nacht abarbeiten', ergebnis: { text: 'Um fünf Uhr ist der letzte Zettel erledigt. Er betraf die Zettel.', werte: { gesundheit: -6, laune: -3, ruf: 2 }, wirkung: (s) => { s.amtZuletzt = s.tag } } },
      { text: 'Jemanden bestechen, es zu tun (12 Tropfen)', braucht: (s) => s.werte.geld >= 12, ergebnis: { text: 'Pim erledigt alles in einer Stunde und wirkt dabei beunruhigend erfahren.', werte: { geld: -12 }, bez: { pim: 3 }, wirkung: (s) => { s.amtZuletzt = s.tag } } },
      { text: 'Zurücktreten', ergebnis: { text: 'Du übergibst das Protokollbuch. Es wiegt mehr, als du dachtest.', werte: { ruf: -6, laune: 4 }, wirkung: (s) => { s.amt = null; notiz(s, 'Vom Amt zurückgetreten') } } },
    ],
  },
  {
    id: 'antrag-wg', titel: 'Das Recht der WG',
    text: 'Einmal im Monat darfst du für die WG etwas durchsetzen. Was soll es sein?',
    optionen: [
      { text: 'Gemeinsames Festessen aus der Kasse', ergebnis: { text: 'Drei Gänge, neun Nachtische. Für einen Abend sind alle miteinander einverstanden.', werte: { laune: 9, gesundheit: 3 } } },
      { text: 'Eine Verwarnung anfechten', braucht: (s) => s.verwarnungen > 0, probe: ['ausstrahlung', 36], ergebnis: { text: 'Muckenfuß prüft, brummt und streicht. Eine Verwarnung weniger.', wirkung: (s) => verwarnen(s, -1) }, daneben: { text: 'Er prüft, brummt und unterstreicht.', werte: { laune: -3 } } },
      { text: 'Einen stillen Lernraum einrichten', ergebnis: { text: 'Ihr räumt die Abstellkammer aus und findet einen Lernraum, zwei Stühle und einen vermissten Regenbogen.', lern: 5, werte: { ruf: 2 } } },
      { text: 'In die Kasse greifen', probe: ['ausstrahlung', 30], ergebnis: { text: 'Fünfzehn Tropfen „Bürokosten“. Niemand fragt. Vorerst.', werte: { geld: 15 }, spaeter: { id: 'kassenpruefung', tage: [20, 50] } }, daneben: { text: 'Halina zählt die Kasse jeden Abend. Heute auch.', werte: { ruf: -9 }, verwarnung: 1, bez: { halina: -10 } } },
    ],
  },
  {
    id: 'kassenpruefung', titel: 'Kassenprüfung',
    text: 'Rafael sitzt mit Rechenschieber im Gemeinschaftsraum. „Fünfzehn Tropfen Bürokosten? Wir haben kein Büro.“',
    optionen: [
      { text: 'Zurückzahlen und entschuldigen', braucht: (s) => s.werte.geld >= 15, ergebnis: { text: 'Rafael atmet auf. „Danke. Ich hätte sonst eine Tabelle machen müssen.“', werte: { geld: -15, laune: -2 }, bez: { rafael: 5 } } },
      { text: 'Quittungen erfinden', probe: ['wissen', 48], ergebnis: { text: 'Eine Meisterleistung in Buchhaltung und Schande.', werte: { laune: -3, wissen: 1 }, merke: { geschummelt: 1 } }, daneben: { text: 'Rafael erkennt sofort, dass der „Nebelmond 31“ nicht existiert.', verwarnung: 1, werte: { ruf: -8 }, wirkung: (s) => { if (s.amt === 'wg') { s.amt = null; notiz(s, 'Wegen Kassenbetrugs aus dem Amt entfernt') } } } },
      { text: 'Alles gestehen', ergebnis: { text: 'Du arbeitest es mit Spüldienst ab. Vier Wochen. Mit Rafaels Tabelle.', werte: { laune: -5, ruf: -2 }, merke: { ehrlich: 1 } } },
    ],
  },
  {
    id: 'antrag-rat', titel: 'Ein Beschluss im Rat',
    text: 'Der Rat hört dir zu, jedenfalls die Hälfte, die wach ist. Welchen Antrag bringst du ein?',
    optionen: [
      { text: 'Höhere Stipendien', braucht: (s) => !s.merker.stipendium_plus, probe: ['ausstrahlung', 48], ergebnis: { text: 'Kassenwart Fröhlich verlässt den Saal und kommt mit einem größeren Beutel zurück. Ab jetzt sechs Tropfen mehr im Monat, für alle.', werte: { ruf: 10 }, merke: { stipendium_plus: 1 } }, daneben: { text: 'Fröhlich lacht zum ersten Mal seit Jahren. Es ist kein schönes Geräusch.', werte: { laune: -3 } } },
      { text: 'Strafen mildern', braucht: (s) => s.verwarnungen > 0, ergebnis: { text: 'Der Beschluss gilt rückwirkend. Zufällig hilft er auch dir.', werte: { ruf: 2 }, wirkung: (s) => verwarnen(s, -1) } },
      { text: 'Ein Fest finanzieren', ergebnis: { text: 'Ein Fest ohne Anlass! Man tanzt auf der Klippe und tauft es „Dazwischenfest“.', werte: { laune: 10, ruf: 5, gesundheit: -2 } } },
      { text: 'Ausleihe von Prüfungsgläsern erlauben', ergebnis: { text: 'Endlich darf man mit alten Aufgaben üben. Die Bibliothek ist drei Tage lang überfüllt.', lern: 7, werte: { ruf: 4 } } },
    ],
  },
  {
    id: 'laermbeschwerde', titel: 'Lärm nach Mitternacht', bei: ['amt', 'wg'],
    text: 'Zwei Zimmer, ein Streit: Mattis übt nachts Ziehharmonika, Kim steht um fünf Uhr auf. Beide sehen dich an, als hättest du die Uhr erfunden.',
    optionen: [
      { text: 'Einen Übungsplan verhandeln', probe: ['ausstrahlung', 26], ergebnis: { text: 'Ziehharmonika bis zehn, danach nur noch gedacht. Beide geben sich die Hand.', bez: { mattis: 6, kim: 6 }, werte: { ruf: 3 } }, daneben: { text: 'Sie einigen sich. Darauf, dass du keine Hilfe warst.', bez: { mattis: -4, kim: -4 } } },
      { text: 'Mattis recht geben', ergebnis: { text: 'Kunst braucht die Nacht. Kim braucht jetzt Ohrstöpsel.', bez: { mattis: 9, kim: -8 } } },
      { text: 'Kim recht geben', ergebnis: { text: 'Mattis spielt von nun an auf der Klippe. Den Wolken gefällt es.', bez: { kim: 9, mattis: -8 } } },
      { text: 'Donnerruhe über das Zimmer legen', zauber: 'donnerruhe', ergebnis: { text: 'Er spielt, sie schläft, niemand hört etwas. Man sollte dir ein Denkmal bauen, ein leises.', bez: { mattis: 9, kim: 9 }, werte: { ruf: 4 } } },
    ],
  },
  {
    id: 'plakatkrieg', titel: 'Plakatkrieg', bei: ['amt'],
    text: 'Über Nacht hat jemand allen Aushängen deines Amtes Schnurrbärte gemalt. Es sind gute Schnurrbärte.',
    optionen: [
      { text: 'Selbst einen Schnurrbart tragen', ergebnis: { text: 'Du erscheinst mit Tintenbart zur Sitzung. Der Rat ist zum ersten Mal vollzählig wach.', werte: { ruf: 6, laune: 5 } } },
      { text: 'Die Person finden', probe: ['wissen', 38], ergebnis: { text: 'Tintenreste, Fußspur, Falafelkrümel: Juno. Sie gesteht stolz und malt dir ein richtiges Porträt.', bez: { juno: 9 } }, daneben: { text: 'Du verdächtigst Toivo. Toivo ist drei Tage lang noch stiller als sonst.', bez: { toivo: -9 } } },
      { text: 'Alles neu drucken', ergebnis: { text: 'Vierzig neue Plakate. Am Morgen haben sie Monokel.', werte: { geld: -4, laune: -2 } } },
    ],
  },
]
