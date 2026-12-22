/** Dinge, die man ansehen kann. Schlüssel werden beim Bau der Welt verwendet. */
export const BETRACHTEN: Record<string, { name: string; text: string }> = {
  brunnen: {
    name: 'Stimmbrunnen',
    text: 'Eine mannshohe Stimmgabel ragt aus dem Wasser. Wenn du ganz still stehst, spürst du ein tiefes Summen in den Fußsohlen.',
  },
  aushang: {
    name: 'Schwarzes Brett',
    text: '„Willkommen im neuen Semester! Frühstück im Klangsaal ab 7 Uhr. Wer seine Stimmgabel verloren hat: Bitte NICHT pfeifen, um sie zu suchen.“',
  },
  banner_gezeiten: {
    name: 'Wohngemeinschaft Gezeiten',
    text: '„Komm wieder, geh wieder, bleib in Bewegung.“ Hier wohnt, wer gern zuhört, bevor er antwortet.',
  },
  banner_glut: {
    name: 'Wohngemeinschaft Glut',
    text: '„Klein halten, lange wärmen.“ Hier wohnt, wer etwas anfängt und auch um Mitternacht noch daran sitzt.',
  },
  banner_wurzel: {
    name: 'Wohngemeinschaft Wurzel',
    text: '„Tief genug hält jedem Sturm stand.“ Hier wohnt, wer geduldig ist, mit Pflanzen, Menschen und sich selbst.',
  },
  kamin: {
    name: 'Kaminfeuer',
    text: 'Die Flammen brennen an den Rändern grün und summen leise. Jemand hat zwei Kartoffeln in die Glut gelegt und offenbar vergessen.',
  },
  tresen: {
    name: 'Klangküche',
    text: 'Es duftet nach Mondbeerkuchen, Honigbrot und Glockenblumensuppe. Die Töpfe rühren sich von selbst um, immer genau im Dreivierteltakt. (Essen kommt in Etappe 5.)',
  },
  fernrohr: {
    name: 'Altes Fernrohr',
    text: 'Weit draußen stehen Felsen im Wasser. Für einen Moment sieht es so aus, als wären es gestern noch drei gewesen.',
  },
  klangstein: {
    name: 'Klangstein',
    text: 'Eine glatte Steinplatte mit feinen Rillen. Jemand hat unten eingeritzt: „Er antwortet nur, wenn du den richtigen Ton triffst.“',
  },
  tuer_turm: {
    name: 'Tür zum Großen Turm',
    text: 'Verschlossen. Durch das Schlüsselloch zieht warme Luft, als würde der Turm atmen.',
  },
  tuer_west: {
    name: 'Tür zum Kuppelturm',
    text: 'Verschlossen. Dahinter tickt etwas in einem Takt, der nicht ganz zu einer Uhr passt.',
  },
};

export const MELDUNGEN = {
  strandgut: 'Eine Welle hebt dich sanft hoch und setzt dich wieder an Land ab.',
};

export const TITEL = {
  name: 'Morgenklipp',
  vorzeile: 'Akademie',
  untertitel: 'Hochschule für Klangmagie auf der Klippeninsel',
  stand: 'Etappe 1: Ankommen in der Zauberschule',
};
