export interface Gegenstand { name: string; text: string; preis?: number; geschenk?: boolean; farbe: number }
export const GEGENSTAENDE: Record<string, Gegenstand> = {
  mondbeere: { name: 'Mondbeere', text: 'Leuchtet noch eine Stunde nach dem Pflücken.', geschenk: true, farbe: 0xc79bff },
  glockenblume: { name: 'Glockenblume', text: 'Klingelt, wenn jemand lügt. Oder wenn es windig ist.', geschenk: true, farbe: 0x8fa8ff },
  muschel: { name: 'Flüstermuschel', text: 'Darin rauscht nicht das Meer, sondern ein sehr leises Gespräch.', geschenk: true, farbe: 0xffc0b0 },
  kristallsplitter: { name: 'Kristallsplitter', text: 'Summt in der Nähe von Musik.', geschenk: true, farbe: 0x8ff0dc },
  honigbonbons: { name: 'Honigbonbons', text: 'Machen die Stimme für einen Moment samtweich.', preis: 6, geschenk: true, farbe: 0xffcf7a },
  notenheft: { name: 'Altes Notenheft', text: 'Die letzte Seite ist mit unsichtbarer Tinte geschrieben.', preis: 14, geschenk: true, farbe: 0xe9dfc8 },
  sternkarte: { name: 'Taschensternkarte', text: 'Zeigt auch Sterne, die es erst morgen gibt.', preis: 14, geschenk: true, farbe: 0x7f8cff },
  teemischung: { name: 'Kaminabend-Tee', text: 'Schmeckt nach Rauch, Birne und Feierabend.', preis: 8, geschenk: true, farbe: 0xb5764a },
  zahnrad: { name: 'Singendes Zahnrad', text: 'Aus einer Uhr, die nur gute Stunden zählte.', preis: 12, geschenk: true, farbe: 0xd0a04a },
  stimmgabel: { name: 'Silberne Stimmgabel', text: 'Am Griff ist ein kleines M eingeritzt.', farbe: 0xe0e6f0 },
  tonsplitter: { name: 'Tonsplitter', text: 'Ein Stück eines sehr alten, sehr tiefen Tons.', farbe: 0xffe0a0 },
  leuchtpilz: { name: 'Leuchtpilz', text: 'Berta schwört, dass sie nach Butter schmecken.', farbe: 0x8ff0dc },
  heilkraut: { name: 'Silberminze', text: 'Kühlt Beulen und hitzige Gemüter.', farbe: 0xbfe8d8 },
  brief: { name: 'Versiegelter Brief', text: 'An Pippa Tausendfach. Riecht nach Bibliothek.', farbe: 0xf4ead2 },
  hoernchen: { name: 'Ausgebüxtes Summhörnchen', text: 'Es schnurrt in Terzen.', farbe: 0xb9a0d8 },
};
export type Ding = keyof typeof GEGENSTAENDE;

/** Wo Dinge zum Verschenken jeden Tag nachwachsen. */
export const FUNDORTE: { ding: string; orte: [number, number][] }[] = [
  { ding: 'mondbeere', orte: [[-40, 47], [-58, 30], [-72, 38], [-34, 62], [-48, 70]] },
  { ding: 'glockenblume', orte: [[-16, 10], [18, 9], [8, 36], [-6, 52], [20, 30]] },
  { ding: 'muschel', orte: [[-8, 164], [10, 170], [26, 164], [-14, 170]] },
  { ding: 'kristallsplitter', orte: [[-34, -6], [14, 60], [-14, 90], [22, 108]] },
];
