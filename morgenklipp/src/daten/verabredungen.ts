export interface Szene { text: string; wahl: { text: string; folge: string; punkte: number }[] }
export interface Treffpunkt { id: string; name: string; platz: { raum: string; a: [number, number, number]; b: [number, number, number] }; szenen: Szene[] }

/** {name} wird durch den Vornamen ersetzt. */
export const TREFFPUNKTE: Treffpunkt[] = [
  {
    id: 'terrasse', name: 'Sterne auf der Westterrasse', platz: { raum: 'insel', a: [-34.6, -3, -90], b: [-34.6, -1.9, -90] },
    szenen: [
      { text: 'Die beiden Monde stehen tief über dem Wald. {name} lehnt sich neben dich an die Brüstung. „Wenn du einem Stern einen Namen geben dürftest?“', wahl: [
        { text: '„Ich würde ihn nach dir nennen.“', folge: '{name} wird rot und tut so, als wäre es das Mondlicht.', punkte: 8 },
        { text: '„Kartoffel. Damit ihn alle mögen.“', folge: '{name} lacht so laut, dass unten im Wald etwas zurückkichert.', punkte: 8 },
        { text: '„Sterne haben schon Nummern.“', folge: '„Stimmt“, sagt {name} und sucht eine Weile nach deiner.', punkte: 2 },
      ] },
      { text: 'Es wird kühl. {name} zieht den Umhang enger.', wahl: [
        { text: 'Deinen Umhang mit {name} teilen', folge: 'Ihr passt knapp beide darunter. Keiner von euch beschwert sich.', punkte: 8 },
        { text: 'Einen Lichtklang zum Wärmen anstimmen', folge: 'Das kleine Licht setzt sich zwischen euch wie eine zufriedene Katze.', punkte: 7 },
      ] },
      { text: 'Vom Turm schlägt es spät. {name} sieht dich an und sagt nichts, sehr lange und sehr freundlich.', wahl: [
        { text: 'Vorsichtig {name}s Hand nehmen', folge: 'Eure Finger finden sich, als hätten sie es geübt. So bleibt ihr, bis der erste Mond untergeht.', punkte: 10 },
        { text: '„Danke für diesen Abend.“', folge: '„Danke, dass du gefragt hast“, sagt {name} leise.', punkte: 7 },
      ] },
    ],
  },
  {
    id: 'strand', name: 'Spaziergang am Südstrand', platz: { raum: 'insel', a: [14, 163, 0], b: [15.2, 163, 0] },
    szenen: [
      { text: 'Die Wellen leuchten, wo ihr hineintretet. {name} hält sich eine Flüstermuschel ans Ohr. „Sie sagt, du bist nervös.“', wahl: [
        { text: '„Die Muschel hat recht.“', folge: '„Ich auch“, sagt {name}. „Dann gleicht es sich aus.“', punkte: 9 },
        { text: '„Muscheln lügen ständig.“', folge: '{name} flüstert der Muschel zu: „Siehst du, das sagen alle.“ Ihr lacht beide.', punkte: 6 },
      ] },
      { text: '{name} zeichnet mit einem Stock etwas in den Sand und stellt sich schnell davor.', wahl: [
        { text: 'Lieb fragen, was es ist', folge: 'Es sind zwei Strichfiguren unter zwei Monden. Eine trägt deinen Umhang.', punkte: 8 },
        { text: 'Selbst etwas danebenzeichnen', folge: 'Am Ende ist es ein ganzes Dorf mit einem sehr schiefen Turm.', punkte: 8 },
      ] },
      { text: 'Die Flut holt sich das Bild langsam zurück. „Schade“, sagt {name}.', wahl: [
        { text: '„Dann müssen wir wiederkommen.“', folge: '{name} hakt sich bei dir ein. „Das war der Plan.“', punkte: 10 },
        { text: '{name} umarmen', folge: 'Es ist eine lange Umarmung, und das Meer schaut höflich weg.', punkte: 9 },
      ] },
    ],
  },
  {
    id: 'hoehle', name: 'Kristallkonzert in der Klippenhöhle', platz: { raum: 'hoehle', a: [-0.6, 0.5, 180], b: [0.6, 0.5, 180] },
    szenen: [
      { text: 'Jeder Tropfen, der hier fällt, ist ein Ton. {name} flüstert: „Hörst du? Die Höhle improvisiert.“', wahl: [
        { text: 'Leise mitsummen', folge: '{name} stimmt ein. Für einen Moment seid ihr ein Trio mit dem Stein.', punkte: 9 },
        { text: 'Die Augen schließen und zuhören', folge: 'Als du sie wieder öffnest, sieht {name} nicht die Kristalle an, sondern dich.', punkte: 9 },
      ] },
      { text: '{name} hebt einen kleinen Kristall auf und dreht ihn im Licht. „Woran denkst du?“', wahl: [
        { text: '„Dass ich gerade nirgendwo anders sein will.“', folge: '{name} legt den Kristall in deine Hand und lässt die eigene Hand darauf liegen.', punkte: 10 },
        { text: '„Ob das Ding essbar ist.“', folge: '„Jemand aus der Glut hat es probiert“, sagt {name}. „Danach hat jeder Schritt geklingelt. Zwei Tage lang.“', punkte: 7 },
      ] },
    ],
  },
];
