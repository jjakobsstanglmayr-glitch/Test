import type { Ereignis } from '../../logik/typen'

export const feste: Ereignis[] = [
  {
    id: 'fest-glaeser-a', titel: 'Nacht der leeren Gläser',
    text: 'Am dritten Abend des Jahres tragen alle ein leeres Glas auf die Klippe. Man flüstert hinein, was man loswerden will, und stellt es bis zum Morgen in den Wind. Hunderte Gläser summen im Dunkeln.',
    optionen: [
      { text: 'Eine Angst hineinflüstern', ergebnis: { text: 'Am Morgen ist das Glas beschlagen und du bist ein wenig leichter.', werte: { laune: 9 } } },
      { text: 'Ein Geheimnis hineinflüstern', ergebnis: { text: 'Der Wind nimmt es mit. Wohin, erfährst du vielleicht noch.', werte: { laune: 5, magie: 2 }, spaeter: { id: 'geheimnis-zurueck', tage: [25, 70] } } },
      { text: 'Bei anderen lauschen', probe: ['ausstrahlung', 25], ergebnis: { text: 'Cosima hat Lampenfieber, Bruno Heimweh. Du behältst beides für dich und bist ab jetzt netter zu ihnen.', bez: { cosima: 6, bruno: 6 }, werte: { wissen: 1 } }, daneben: { text: 'Man erwischt dich mit dem Ohr am falschen Glas. Peinliche Stille, sechshundert Gläser lang.', werte: { ruf: -5, laune: -4 } } },
    ],
  },
  {
    id: 'geheimnis-zurueck', titel: 'Der Wind plaudert',
    text: 'Beim Frühstück weht eine Bö durch den Saal und flüstert, sehr deutlich und mit deiner Stimme, genau das, was du in der Nacht der leeren Gläser gesagt hast. Alle Löffel halten still.',
    optionen: [
      { text: '„Ja. Und?“', probe: ['ausstrahlung', 30], ergebnis: { text: 'Jemand klatscht. Dann erzählen drei andere ihr eigenes Geheimnis. Es wird das beste Frühstück des Jahres.', werte: { ruf: 6, laune: 6 } }, daneben: { text: 'Deine Stimme kippt beim „Und“. Man ist nett zu dir, das ist fast schlimmer.', werte: { laune: -6 } } },
      { text: 'Es jemand anderem zuschieben', ergebnis: { text: 'Alle schauen Mattis an. Mattis schaut dich an.', bez: { mattis: -12 }, werte: { ruf: 1 } } },
      { text: 'Unter den Tisch kriechen', ergebnis: { text: 'Dort sitzt schon Rafael. Er hat auch in ein Glas geflüstert. Ihr versteht euch sofort.', bez: { rafael: 10 }, werte: { laune: -1 } } },
    ],
  },
  {
    id: 'fest-glaeser-b', titel: 'Nacht der leeren Gläser',
    text: 'Dieses Jahr stehen auch Gläser der Neuen am Rand der Klippe, schief und viel zu nah am Abgrund. Eine Person im ersten Jahr zittert vor Kälte und Ehrfurcht.',
    optionen: [
      { text: 'Deinen Mantel verleihen', ergebnis: { text: 'Du frierst dir die Ohren ab. Am nächsten Tag liegt der Mantel gebügelt vor deiner Tür, mit einem Glas Honig.', werte: { ruf: 5, gesundheit: -3, laune: 4 } } },
      { text: 'Eine Gruselgeschichte erzählen', ergebnis: { text: 'Die mit dem Hut, der nach seinem Besitzer sucht. Drei schreien, eine lacht. Ferrant, hinter euch, lacht nicht.', werte: { laune: 6, ausstrahlung: 2 }, gunst: { odile: 1 } } },
      { text: 'Dein Glas ganz nach vorn stellen', probe: ['magie', 30], ergebnis: { text: 'Es füllt sich bis zum Rand mit Mondlicht. So hell war lange keins.', werte: { magie: 4, ruf: 3 } }, daneben: { text: 'Es kippt. Man hört nie, dass es aufschlägt.', werte: { laune: -3 } } },
    ],
  },
  {
    id: 'fest-laternen-a', titel: 'Laternensturm',
    text: 'In der längsten Nacht lässt ganz Unterwind Papierlaternen steigen, und die Sturmwarte schickt Wind dazu. Der Himmel sieht aus, als hätte jemand die Sterne nachgeliefert.',
    optionen: [
      { text: 'Beim Lenken der Winde helfen', probe: ['magie', 28], ergebnis: { text: 'Ihr zeichnet mit den Laternen einen Fisch, dann ein Schiff. Die Kinder am Hafen kreischen vor Glück.', werte: { magie: 3, ruf: 6 }, gunst: { nkemelu: 4 } }, daneben: { text: 'Der Fisch wird ein Knoten, der Knoten brennt. Verletzt wird niemand, außer dein Stolz.', werte: { ruf: -3, laune: -3 } } },
      { text: 'Glühmost trinken und staunen', ergebnis: { text: 'Mit warmen Händen und kaltem Nacken stehst du zwischen deinen Leuten. Mehr braucht es nicht.', werte: { laune: 10, geld: -3 } } },
      { text: 'Laternen verkaufen', ergebnis: { text: 'Du verkaufst jede einzelne, die letzte an dich selbst.', werte: { geld: 18, gesundheit: -2 } } },
    ],
  },
  {
    id: 'fest-laternen-b', titel: 'Laternensturm', figur: 'freund',
    text: 'Eine Laterne steigt nicht, sondern sinkt, still und gerade, ins Wolkenmeer. {F} greift nach deinem Ärmel. Lange passiert nichts. Dann blinkt es unten. Einmal. Zweimal.',
    optionen: [
      { text: 'Mit deiner Laterne zurückblinken', ergebnis: { text: 'Dreimal kurz. Von unten: dreimal kurz. {F} flüstert: „Das glaubt uns keiner.“', naehe: 9, werte: { magie: 2 }, merke: { stimmen: 1 } } },
      { text: 'Es der Rektorin melden', ergebnis: { text: 'Ferrant hört dich an, ohne zu blinzeln. „Wie oft?“, fragt sie nur. Dann gießt sie sich und dir einen Schnaps ein und trinkt beide.', gunst: { odile: 6 } } },
      { text: 'Es für eine Spiegelung halten', ergebnis: { text: 'Bestimmt. Eine Spiegelung. Ihr geht schneller nach Hause als sonst.', werte: { laune: 2 }, naehe: 3 } },
    ],
  },
  {
    id: 'fest-tauball-a', titel: 'Tauball',
    text: 'Zum Ende des Winters tanzt man barfuß im Innenhof, während der Schnee schmilzt. Je besser das Fest, sagt man, desto früher der Frühling. Die Kapelle stimmt schon die Regenrohre.',
    optionen: [
      { text: 'Als Erste Person tanzen', probe: ['ausstrahlung', 30], ergebnis: { text: 'Drei Takte allein, dann füllt sich der Hof. Am nächsten Morgen blühen Krokusse.', werte: { laune: 9, ruf: 5, ausstrahlung: 2 } }, daneben: { text: 'Drei Takte allein. Dann zwölf. Dann erbarmt sich Bruno.', werte: { laune: 2 }, bez: { bruno: 7 } } },
      { text: 'Jemanden zum Tanz auffordern', ergebnis: { text: (s) => (s.partner ? 'Du ziehst {partner} in die Mitte. Ihr tretet euch abwechselnd auf die Füße und merkt es beide nicht.' : 'Du forderst Selma auf. Sie dreht dich, bis der Mond verwischt.'), werte: { laune: 8 }, wirkung: (s) => { const b = s.beziehungen[s.partner ?? 'selma'] ??= { naehe: 0, romantik: 0, zuletzt: s.tag }; b.naehe = Math.min(100, b.naehe + 7); if (s.partner) b.romantik = Math.min(100, b.romantik + 8) } } },
      { text: 'Am Buffet Stellung beziehen', ergebnis: { text: 'Pim und du haltet das Buffet bis Mitternacht. Es fällt ehrenvoll.', werte: { gesundheit: 3, laune: 5 }, bez: { pim: 7 } } },
    ],
  },
  {
    id: 'fest-tauball-b', titel: 'Tauball', figur: 'rivale',
    text: 'Der Hof ist voller Pfützen und Musik. Auf der Tanzfläche streckt dir ausgerechnet {F} die Hand hin. „Waffenstillstand. Ein Lied lang.“',
    optionen: [
      { text: 'Annehmen', ergebnis: { text: '{F} tanzt gut und entschuldigt sich schlecht. Beides zählt.', naehe: 16, werte: { laune: 4 } } },
      { text: 'Annehmen und ein Bein stellen', ergebnis: { text: 'Die Pfütze ist tiefer als gedacht. Der Hof johlt, {F} nicht.', naehe: -16, werte: { laune: 6, ruf: -2 }, spaeter: { id: 'rache', tage: [6, 20] } } },
      { text: 'Höflich ablehnen', ergebnis: { text: '{F} zuckt mit den Schultern und tanzt mit einem Besen. Leider sehr elegant.', naehe: -3, werte: { ruf: 1 } } },
    ],
  },
  {
    id: 'fest-blitze-a', titel: 'Fest der ersten Blitze',
    text: 'Das erste Sommergewitter wird traditionell nicht gefangen, sondern bewirtet. Auf dem Dach steht ein gedeckter Tisch mit Silberbesteck, damit der Blitz sich willkommen fühlt.',
    optionen: [
      { text: 'Dem Blitz Suppe servieren', probe: ['magie', 34], ergebnis: { text: 'Er schlägt sanft in den Teller ein, löffelt und verschwindet. Die Suppe schmeckt danach nach Sommer und Kupfer.', werte: { magie: 5, laune: 5, ruf: 3 }, gunst: { zwirner: 6 } }, daneben: { text: 'Der Blitz nimmt die Suppe, den Teller und einen Teil deiner Frisur.', werte: { gesundheit: -7, laune: 3 }, gunst: { zwirner: 4 } } },
      { text: 'Eine Rede auf das Wetter halten', probe: ['ausstrahlung', 34], ergebnis: { text: 'Beim Wort „Dankbarkeit“ donnert es genau richtig. Manche weinen.', werte: { ruf: 7 } }, daneben: { text: 'Beim Wort „Dankbarkeit“ donnert es, beim Rest leider auch. Niemand hat etwas verstanden, alle klatschen.', werte: { laune: 2, ruf: 1 } } },
      { text: 'Unter dem Tisch bleiben', ergebnis: { text: 'Klug. Dort liegt auch der gute Käse.', werte: { laune: 5, gesundheit: 2 } } },
    ],
  },
  {
    id: 'fest-blitze-b', titel: 'Fest der ersten Blitze',
    text: 'Dieses Jahr bleibt der Blitz aus. Die Suppe wird kalt, die Kapelle spielt zum vierten Mal dasselbe Stück. Zwirner sieht aus wie ein Kind ohne Geburtstag.',
    optionen: [
      { text: 'Selbst einen Blitz machen', zauber: 'funkenhand', ergebnis: { text: 'Du hebst die Hand, und ein zahmer Funke setzt sich höflich auf den Ehrenplatz. Zwirner umarmt dich vor allen Leuten.', werte: { ruf: 9, magie: 2 }, gunst: { zwirner: 12 } } },
      { text: 'Alle zum Trommeln anstiften', ergebnis: { text: 'Zweihundert Löffel auf zweihundert Tellern. Der Himmel schaut verwundert vorbei und bringt schließlich doch noch einen kleinen Blitz mit.', werte: { laune: 9, ausstrahlung: 2, ruf: 3 } } },
      { text: 'Die Suppe aufessen', ergebnis: { text: 'Jemand muss es ja tun.', werte: { gesundheit: 4, laune: 3 } } },
    ],
  },
]
