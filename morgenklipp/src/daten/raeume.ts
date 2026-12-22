/**
 * Innenräume, die über Türen betreten werden. Koordinaten sind Raummeter:
 * Mitte ist 0/0, x nach Osten, z nach Süden. `d` ist die Drehung in Grad, 0 schaut nach Süden.
 */
export type Moebelart =
  | 'tisch' | 'stuhl' | 'sessel' | 'sofa' | 'bett' | 'regal' | 'pult' | 'tafel' | 'kessel' | 'kamin' | 'teppich' | 'pflanze'
  | 'schrank' | 'globus' | 'teleskop' | 'harfe' | 'beet' | 'krankenbett' | 'theke' | 'runenstein' | 'truhe' | 'saeule' | 'banner'
  | 'kristall' | 'buecherstapel' | 'wandbild' | 'orgel' | 'sternkarte' | 'fels' | 'kristallgruppe' | 'schreibtisch' | 'spiegel';

/** art, x, z, Drehung in Grad, Zusatz (Größe oder Variante) */
export type Moebel = [Moebelart, number, number, number?, (number | string)?];
export type Seite = 'n' | 's' | 'w' | 'o';
export interface Raumplan {
  id: string; name: string; untertitel: string;
  breite: number; tiefe: number; hoehe: number;
  wand: number; boden: number; holz?: number; licht: number;
  art?: 'gewoelbe' | 'glas' | 'hoehle' | 'kuppel';
  moebel: Moebel[];
  /** Aufenthaltsorte für Figuren: Name → x, z, Drehung */
  plaetze: Record<string, [number, number, number]>;
  /** Interaktionen: Kennung, Beschriftung, x, z */
  stationen?: [string, string, number, number][];
  /** Zählt nachts als erlaubter Bereich */
  wohnung?: boolean;
}

const wohnraum = (id: string, name: string, untertitel: string, wand: number, boden: number, extra: Moebel[]): Raumplan => ({
  id, name, untertitel, breite: 20, tiefe: 15, hoehe: 5, wand, boden, licht: 0xffb765, wohnung: true,
  moebel: [
    ['teppich', -3.5, 0, 0, 3.4], ['kamin', -9.2, 0, 90], ['sofa', -3.5, -3, 0], ['sofa', -3.5, 3, 180], ['sessel', -6.6, 2.7, 135], ['tisch', -3.5, 0, 0, 0.55],
    ['regal', -7, -7, 0], ['regal', -4.6, -7, 0], ['schreibtisch', 0.6, -6.6, 0],
    ['banner', -1.6, -7.35, 0, id.slice(4)], ['pflanze', 2.4, 6.6], ['buecherstapel', -7.8, 5.9],
    ['bett', 8, -5.6, -90], ['bett', 8, -2, -90], ['bett', 8, 2, -90], ['bett', 8, 5.6, -90], ['truhe', 5.4, -7, 0], ['schrank', 5.2, 6.9, 180], ...extra,
  ],
  plaetze: {
    mitte: [1.8, 0, 90], sofa1: [-4.2, -3, 0], sofa2: [-2.8, -3, 0], sofa3: [-4.2, 3, 180], sofa4: [-2.8, 3, 180], sessel: [-6.6, 2.7, 135],
    bett1: [8, -5.6, -90], bett2: [8, -2, -90], bett3: [8, 2, -90], bett4: [8, 5.6, -90],
  },
});

const klasse = (id: string, name: string, untertitel: string, wand: number, boden: number, licht: number, station: [string, string], moebel: Moebel[]): Raumplan => ({
  id, name, untertitel, breite: 15, tiefe: 13, hoehe: 5.4, wand, boden, licht, art: 'gewoelbe',
  moebel: [
    ['tafel', 0, -6.3], ['pult', 3.4, -4.6, 0], ['regal', -6, -6, 0], ['regal', 6.3, -6, 0],
    ...[-4.2, 4.2].flatMap((x) => [0, 3.2].flatMap((z): Moebel[] => [['tisch', x, z, 0, 'lang'], ['stuhl', x - 0.75, z + 0.95, 180], ['stuhl', x + 0.75, z + 0.95, 180]])),
    ...moebel,
  ],
  plaetze: {
    mitte: [0, 1.5, 180], lehre: [1.6, -4.4, 0],
    schueler1: [-4.95, 0.95, 180], schueler2: [-3.45, 0.95, 180], schueler3: [3.45, 0.95, 180], schueler4: [4.95, 0.95, 180],
    schueler5: [-4.95, 4.15, 180], schueler6: [-3.45, 4.15, 180], schueler7: [3.45, 4.15, 180], schueler8: [4.95, 4.15, 180],
  },
  stationen: [[station[0], station[1], 0, -4]],
});

export const RAEUME: Raumplan[] = [
  {
    id: 'turmhalle', name: 'Turmhalle', untertitel: 'Das Herz des Großen Turms', breite: 22, tiefe: 18, hoehe: 9, wand: 0x9c92a8, boden: 0x8f86a6, licht: 0xffc27a, art: 'gewoelbe',
    moebel: [
      ['teppich', 0, 0, 0, 4], ['runenstein', 0, 0, 0, 1.4], ['saeule', -5, -4], ['saeule', 5, -4], ['saeule', -5, 4], ['saeule', 5, 4],
      ['banner', -2.2, -8.85, 0, 'gezeiten'], ['banner', 0, -8.85, 0, 'glut'], ['banner', 2.2, -8.85, 0, 'wurzel'],
      ['wandbild', -6.8, 8.9, 180, 2.6], ['pflanze', -10, -8], ['pflanze', 10, -8], ['pflanze', 10, 8], ['kristallgruppe', -10, 8, 0, 1.3],
      ['sofa', -9.6, 0, 90], ['sofa', 9.6, 0, -90],
    ],
    plaetze: { mitte: [0, 3, 180], halle1: [-3, 1.5, 90], halle2: [3, 2, -90], halle3: [2.6, -2.4, 0], bank1: [-9.6, 0.7, 90], bank2: [9.6, 0.7, -90] },
    stationen: [['wandbild', 'Stummes Wandbild ansehen', -6.8, 7.8], ['pruefstein', 'Runenstein berühren', 0, 1.6]],
  },
  klasse('klang', 'Klanglehre', 'Hier wird leise gelernt und laut geübt', 0x8d86b0, 0x6f5a48, 0xffc27a, ['fach:klang', 'Klangstab spielen'], [['orgel', -3.4, -5.6, 0], ['harfe', 6.2, 5.2, -120], ['harfe', -6.4, 5.4, 120], ['kristall', 0, 0, 0, 2], ['kristall', -2, 2, 0, 1], ['kristall', 2, 2, 0, 3]]),
  klasse('traenke', 'Trankkunst', 'Bitte nichts probieren', 0x6f8a80, 0x5a5560, 0x9fe8a0, ['fach:traenke', 'Trank brauen'], [['kessel', 0, -3, 0, 1.2], ['kessel', -6.2, 5.2, 0, 0.8], ['schrank', 6.8, 2.5, -90], ['schrank', -6.8, 0.6, 90], ['kristallgruppe', 6.2, 5.6, 0, 0.8]]),
  klasse('runen', 'Runenkunde', 'Alte Zeichen vergessen nichts', 0xa08a78, 0x5d5876, 0xc79bff, ['fach:runen', 'Runen lesen'], [['runenstein', 0, -2.6, 0, 1], ['runenstein', -6.2, 5.2, 0, 0.7], ['runenstein', 6.2, 5.2, 0, 0.7], ['buecherstapel', -4.6, -5.4]]),
  {
    id: 'sterne', name: 'Sternwarte', untertitel: 'Das Fach Sternkunde', breite: 15, tiefe: 15, hoehe: 7, wand: 0x34325e, boden: 0x2f3358, licht: 0xa8b8ff, art: 'kuppel',
    moebel: [['teleskop', 0, -3.6, 0], ['sternkarte', -3.2, -7.2], ['sternkarte', 3.2, -7.2], ['globus', -5.6, -4.6], ['regal', -6.9, 1, 90], ['regal', -6.9, 3.4, 90], ['pult', 4.8, -4.6, -30],
      ['stuhl', -3, 1.6, 180], ['stuhl', -1.5, 2.1, 180], ['stuhl', 1.5, 2.1, 180], ['stuhl', 3, 1.6, 180], ['stuhl', -2.6, 4, 180], ['stuhl', 2.6, 4, 180], ['kristall', -4, 5, 0, 1], ['kristall', 4, 5, 0, 2]],
    plaetze: { mitte: [0, 1, 180], lehre: [3, -3.6, 0], fernrohr: [-1.4, -2.6, 150], fernrohr2: [1.4, -2.4, -150], schueler1: [-3, 1.6, 180], schueler2: [-1.5, 2.1, 180], schueler3: [1.5, 2.1, 180], schueler4: [3, 1.6, 180], schueler5: [-2.6, 4, 180], schueler6: [2.6, 4, 180] },
    stationen: [['fach:sterne', 'Sternbilder verbinden', 0, -2.2]],
  },
  {
    id: 'pflanzen', name: 'Gewächshaus', untertitel: 'Das Fach Pflanzenkunde', breite: 11, tiefe: 17, hoehe: 5, wand: 0x8fb8a0, boden: 0x8a7258, licht: 0xd8ffc0, art: 'glas',
    moebel: [['beet', -3.8, -5, 0], ['beet', -3.8, 0, 0], ['beet', -3.8, 5, 0], ['beet', 3.8, -5, 0], ['beet', 3.8, 0, 0], ['beet', 3.8, 5, 0], ['tisch', 0, -6.6, 0, 'lang'], ['pflanze', -1.9, -7.6, 0, 1.4], ['pflanze', 1.9, -7.6, 0, 1.4]],
    plaetze: { mitte: [0, 2, 180], lehre: [1.2, -4.6, 0], schueler1: [-1.6, -2.6, 180], schueler2: [1.6, -2.4, 180], schueler3: [-1.6, 0, 90], schueler4: [1.6, 0, -90], schueler5: [-1.6, 2.6, 90], schueler6: [1.6, 2.6, -90] },
    stationen: [['fach:pflanzen', 'Pflanzen pflegen', 0, -5.4]],
  },
  {
    id: 'bibliothek', name: 'Bibliothek', untertitel: 'Manche Bücher lesen zurück', breite: 20, tiefe: 16, hoehe: 7, wand: 0x86705e, boden: 0x5d4436, licht: 0xffb765, art: 'gewoelbe',
    moebel: [
      ...[-7.5, -4.9, 4.9, 7.5].flatMap((x): Moebel[] => [['regal', x, -7.5, 0], ['regal', x, -3.4, 0, 'frei'], ['regal', x, 0.4, 0, 'frei']]),
      ['regal', -2.4, -7.5, 0], ['regal', 0, -7.5, 0], ['regal', 2.4, -7.5, 0], ['regal', -9.6, 4.4, 90, 'geheim'],
      ['theke', 6.4, 5, 0], ['tisch', -4.6, 4.8, 0, 'lang'], ['stuhl', -5.4, 5.75, 180], ['stuhl', -3.9, 5.75, 180], ['stuhl', -5.4, 3.85, 0], ['stuhl', -3.9, 3.85, 0],
      ['sessel', -1.8, -2.4, 40], ['sessel', 1.8, -2.4, -40], ['globus', 0, -4.6], ['buecherstapel', 2.8, 6.8], ['teppich', 0, -1.5, 0, 2.2],
    ],
    plaetze: { mitte: [0, 3, 180], theke: [6.4, 6.2, 180], lesen1: [-5.4, 5.75, 180], lesen2: [-3.9, 5.75, 180], lesen3: [-5.4, 3.85, 0], lesen4: [-3.9, 3.85, 0], sessel1: [-1.8, -2.4, 40], sessel2: [1.8, -2.4, -40], regal: [-1.4, -6.4, 180] },
    stationen: [['buch', 'Buch „Der Grundton“ suchen', 0, -6.4]],
  },
  {
    id: 'kranken', name: 'Krankenstation', untertitel: 'Ruhe heilt, Suppe auch', breite: 15, tiefe: 11, hoehe: 4.8, wand: 0xcfd6d8, boden: 0x9fb0b4, licht: 0xfff0d0,
    moebel: [['krankenbett', -5.6, -4, 0], ['krankenbett', -2.8, -4, 0], ['krankenbett', 2.8, -4, 0], ['krankenbett', 5.6, -4, 0], ['schrank', 6.9, 1.4, -90], ['schreibtisch', 5, 4.6, 180], ['pflanze', -6.6, 4.6], ['kristallgruppe', 0, -4.6, 0, 0.8], ['regal', -3, 5, 180]],
    plaetze: { mitte: [0, 1.5, 180], pflege: [3.4, 2.6, 180], bett: [-2.8, -1.8, 180] },
    stationen: [['ausruhen', 'Kurz ausruhen', 2.8, -2.2]],
  },
  {
    id: 'kollegium', name: 'Kollegium', untertitel: 'Die Büros der Lehrkräfte', breite: 22, tiefe: 13, hoehe: 5, wand: 0x7a6a86, boden: 0x5a4438, licht: 0xffb765,
    moebel: [
      ['schreibtisch', -8.4, -4.4, 0, 'gross'], ['regal', -10.3, -2, 90], ['buecherstapel', -6.2, -5.6], ['schreibtisch', -2.8, -4.4, 0, 'gross'], ['kessel', -0.6, -5.4, 0, 0.6],
      ['schreibtisch', 2.8, -4.4, 0, 'gross'], ['runenstein', 5.2, -5.4, 0, 0.5], ['schreibtisch', 8.4, -4.4, 0, 'gross'], ['globus', 10, -5.4],
      ['schreibtisch', -8.4, 3.6, 180, 'gross'], ['pflanze', -10, 5.4, 0, 1.3], ['schreibtisch', 7.6, 3.4, 180, 'gross'], ['kristallgruppe', 10, 5.4, 0, 1], ['kristall', 7.6, 5, 0, 2],
      ['teppich', 0, 0, 0, 2.6], ['saeule', -5.6, -5.9], ['saeule', 0, -5.9], ['saeule', 5.6, -5.9],
    ],
    plaetze: { mitte: [0, 1, 180], rektorat: [7.6, 4.7, 180], buero1: [-8.4, -5.6, 0], buero2: [-2.8, -5.6, 0], buero3: [2.8, -5.6, 0], buero4: [8.4, -5.6, 0], buero5: [-8.4, 4.8, 180] },
  },
  {
    id: 'wohnflur', name: 'Schlaftreppe', untertitel: 'Zu den Wohngemeinschaften', breite: 19, tiefe: 7, hoehe: 5, wand: 0x8a7f9c, boden: 0x5d5876, licht: 0xffb765, art: 'gewoelbe',
    moebel: [['teppich', 0, 0.4, 0, 2], ['banner', -4, -3.35, 0, 'gezeiten'], ['banner', 2, -3.35, 0, 'glut'], ['banner', 8, -3.35, 0, 'wurzel'], ['pflanze', -8.8, 2.8], ['pflanze', 8.8, 2.8], ['sofa', -4.6, 2.8, 180], ['kristallgruppe', 5, 2.9, 0, 0.8]],
    plaetze: { mitte: [0, 0.6, 180], ecke: [3, 1.4, -90] },
  },
  wohnraum('gem_gezeiten', 'Gemeinschaft Gezeiten', 'Komm wieder, geh wieder', 0x4f7f94, 0x4a5a70, [['harfe', 1.8, -2.8, -60], ['kristall', -3.5, 0, 0, 1]]),
  wohnraum('gem_glut', 'Gemeinschaft Glut', 'Klein halten, lange wärmen', 0x9c5a48, 0x5a3c34, [['kessel', 1.8, -2.8, 0, 0.6], ['kristall', -3.5, 0, 0, 0]]),
  wohnraum('gem_wurzel', 'Gemeinschaft Wurzel', 'Tief genug hält jedem Sturm stand', 0x6a8058, 0x5a4a36, [['pflanze', 1.8, -2.8, 0, 1.6], ['pflanze', -9, -4, 0, 1.4], ['kristall', -3.5, 0, 0, 1]]),
  {
    id: 'wandelraum', name: 'Wandelraum', untertitel: 'Er wird, was du gerade brauchst', breite: 16, tiefe: 14, hoehe: 7, wand: 0x4a3f78, boden: 0x3a3560, licht: 0xc79bff, art: 'kuppel',
    moebel: [['runenstein', 0, 0, 0, 1.6], ['kristallgruppe', -6.6, -5.6, 0, 1.4], ['kristallgruppe', 6.6, -5.6, 0, 1.4], ['kristallgruppe', 6.6, 5.6, 0, 1.1]],
    plaetze: { mitte: [0, 3, 180] },
    stationen: [['wandel', 'Den Raum befragen', 0, 1.7]],
  },
  {
    id: 'huette', name: 'Hütte der Inselwärterin', untertitel: 'Es riecht nach Heu und Honig', breite: 9, tiefe: 8, hoehe: 3.6, wand: 0x9a7a58, boden: 0x6a4e38, licht: 0xffa858,
    moebel: [['kamin', -3.9, 0, 90], ['tisch', 0, -1.2, 0, 0.8], ['stuhl', 0, -2.4, 0], ['stuhl', 1.3, -1.2, -90], ['bett', 3, -2.6, 0], ['regal', -2.4, -3.6, 0], ['truhe', 3.4, 2.8, -90], ['pflanze', -3.6, 3.1], ['teppich', 0, 1, 0, 1.5]],
    plaetze: { mitte: [0, 1.4, 180], sitz: [0, -2.4, 0], bett: [3, -2.6, 0] },
  },
  {
    id: 'laden', name: 'Tausendfachs Kramladen', untertitel: 'Alles hier hat eine Geschichte', breite: 11, tiefe: 9, hoehe: 4, wand: 0x9a6a7a, boden: 0x5d4436, licht: 0xffb765,
    moebel: [['theke', 0, -1.6, 0], ['regal', -3.6, -4.1, 0], ['regal', -1.2, -4.1, 0], ['regal', 1.2, -4.1, 0], ['regal', 3.6, -4.1, 0], ['globus', -4.4, 1], ['truhe', 4.4, 0.6, -90], ['spiegel', 5.1, -2, -90], ['kristallgruppe', -4.5, 3.4, 0, 0.8], ['buecherstapel', 4.4, 3.4], ['teppich', 0, 1.8, 0, 1.5], ['harfe', -4.4, -1.6, 90]],
    plaetze: { mitte: [0, 2, 180], theke: [0, -2.7, 0], stoebern: [3, 1.6, 90] },
    stationen: [['laden', 'Einkaufen', 0, -0.5]],
  },
  {
    id: 'hoehle', name: 'Klippenhöhle', untertitel: 'Hier unten singt der Stein', breite: 20, tiefe: 22, hoehe: 8, wand: 0x57506a, boden: 0x4a4560, licht: 0x7fe3ff, art: 'hoehle',
    moebel: [['fels', -8, -4, 0, 2.2], ['fels', 8, 0, 0, 2.4], ['fels', -7.6, 6, 0, 1.8], ['fels', 7.4, 8, 0, 1.6], ['kristallgruppe', -6, -8, 0, 2.6], ['kristallgruppe', 6.4, -8, 0, 2.8], ['kristallgruppe', -8, 1.6, 0, 1.6], ['kristallgruppe', 6, 4.4, 0, 1.6], ['kristallgruppe', -4, -9.6, 0, 1.8], ['runenstein', 0, -6, 0, 2.2]],
    plaetze: { mitte: [0, 2, 180], date1: [-1, 0, 180], date2: [1, 0, 180] },
    stationen: [['grundton', 'Den singenden Stein berühren', 0, -3.6]],
  },
];

export const raumplan = (id: string): Raumplan | undefined => RAEUME.find((r) => r.id === id);

/** Ein Ende einer Verbindung: im Freien/in der Burg mit Weltkoordinaten oder an einer Raumwand. */
export type Ende = { x: number; z: number; blick: number; y?: number } | { raum: string; seite: Seite; pos: number };
export interface Verbindung {
  id: string; a: Ende; b: Ende;
  /** Geheimgänge haben eigene Beschriftungen für beide Enden. */
  geheim?: [string, string];
  /** Erst offen, wenn dieser Merker gesetzt ist */
  braucht?: string;
}
const G = Math.PI / 180;
export const VERBINDUNGEN: Verbindung[] = [
  { id: 'turm', a: { x: 0, z: -22.5, blick: 0 }, b: { raum: 'turmhalle', seite: 's', pos: 0 } },
  { id: 'kuppel', a: { x: -22.5, z: -21, blick: 90 * G }, b: { raum: 'sterne', seite: 's', pos: 0 } },
  { id: 'glashaus', a: { x: 30, z: 27.6, blick: Math.PI }, b: { raum: 'pflanzen', seite: 's', pos: 0 } },
  { id: 'huettentuer', a: { x: -46.6, z: 42, blick: 90 * G }, b: { raum: 'huette', seite: 's', pos: 0 } },
  { id: 'ladentuer', a: { x: 84, z: 135.6, blick: 0 }, b: { raum: 'laden', seite: 's', pos: 0 } },
  { id: 'hoehlentor', a: { x: -26, z: 160.4, blick: 0 }, b: { raum: 'hoehle', seite: 's', pos: 0 } },
  { id: 'bibliothek', a: { raum: 'turmhalle', seite: 'n', pos: -7 }, b: { raum: 'bibliothek', seite: 's', pos: 0 } },
  { id: 'schlaftreppe', a: { raum: 'turmhalle', seite: 'n', pos: 7 }, b: { raum: 'wohnflur', seite: 'w', pos: 0.5 } },
  { id: 'klang', a: { raum: 'turmhalle', seite: 'w', pos: -5.5 }, b: { raum: 'klang', seite: 's', pos: 0 } },
  { id: 'traenke', a: { raum: 'turmhalle', seite: 'w', pos: 5 }, b: { raum: 'traenke', seite: 's', pos: 0 } },
  { id: 'runen', a: { raum: 'turmhalle', seite: 'o', pos: -5.5 }, b: { raum: 'runen', seite: 's', pos: 0 } },
  { id: 'kranken', a: { raum: 'turmhalle', seite: 'o', pos: 5 }, b: { raum: 'kranken', seite: 's', pos: 0 } },
  { id: 'kollegium', a: { raum: 'turmhalle', seite: 's', pos: 7 }, b: { raum: 'kollegium', seite: 's', pos: 0 } },
  { id: 'gem_gezeiten', a: { raum: 'wohnflur', seite: 'n', pos: -6 }, b: { raum: 'gem_gezeiten', seite: 's', pos: -0.5 } },
  { id: 'gem_glut', a: { raum: 'wohnflur', seite: 'n', pos: 0 }, b: { raum: 'gem_glut', seite: 's', pos: -0.5 } },
  { id: 'gem_wurzel', a: { raum: 'wohnflur', seite: 'n', pos: 6 }, b: { raum: 'gem_wurzel', seite: 's', pos: -0.5 } },
  { id: 'wandelraum', a: { raum: 'turmhalle', seite: 's', pos: -6.8 }, b: { raum: 'wandelraum', seite: 's', pos: 0 }, geheim: ['Durch das Wandbild treten', 'Zurück durch das Wandbild'], braucht: 'wandbild_offen' },
  { id: 'kamingang', a: { x: 40.6, z: -11.4, blick: -90 * G }, b: { raum: 'bibliothek', seite: 'w', pos: 4.4 }, geheim: ['Losen Kaminstein drücken', 'Am seltsamen Regal ziehen'] },
  { id: 'emporengang', a: { x: 26, z: 15.6, y: 3.8, blick: Math.PI }, b: { raum: 'wohnflur', seite: 'o', pos: 0.5 }, geheim: ['Hinter den Wandteppich schlüpfen', 'Hinter den Wandteppich schlüpfen'] },
  { id: 'hoehlengang', a: { raum: 'wandelraum', seite: 'n', pos: 0 }, b: { raum: 'hoehle', seite: 'n', pos: 0 }, geheim: ['Der tiefen Treppe folgen', 'Die Treppe hinaufsteigen'] },
];
