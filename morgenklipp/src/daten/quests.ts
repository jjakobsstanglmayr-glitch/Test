import type { Zauberart } from './zauber';
export type Schritt = { text: string } & (
  | { art: 'rede'; npc: string; saetze: string[]; antworten?: { text: string; folge: string; merke?: string }[]; gib?: string; nimm?: [string, number] }
  | { art: 'sammle'; ding: string; anzahl: number; orte: [number, number][] }
  | { art: 'station'; id: string; saetze: string[] }
  | { art: 'zauber'; zauber: Zauberart; ort: { x: number; z: number; raum?: string; radius: number }; saetze: string[]; merke?: string }
  | { art: 'fach'; sterne: number }
  | { art: 'raetsel'; id: string; frage: string; wahl: string[]; richtig: number; saetze: string[] }
  | { art: 'finale'; id: string }
);
export interface Quest {
  id: string; name: string; haupt?: boolean;
  /** Wer die Aufgabe vergibt. Ohne Angabe startet sie von selbst. */
  start?: { npc: string; angebot: string; annahme: string; nach?: string };
  schritte: Schritt[];
  lohn: { punkte: number; muenzen: number; freund?: string; ding?: string };
  /** So sieht der Wandelraum während dieser Aufgabe aus. */
  wandelraum?: string;
}

export const QUESTS: Quest[] = [
  {
    id: 'grundton', name: 'Der Grundton', haupt: true, wandelraum: 'archiv', lohn: { punkte: 100, muenzen: 50 },
    schritte: [
      { art: 'rede', npc: 'sonnwacht', text: 'Stelle dich Rektorin Sonnwacht vor. Ihr Büro liegt im Kollegium, durch die Turmhalle.', saetze: [
        'Da bist du ja. Ich bin Aurelia Sonnwacht. Bevor du auspackst, möchte ich dich etwas fragen: Hast du es auch gehört, als du durchs Tor kamst?',
        'Dieses tiefe Summen. Die meisten hören es nie. Der Turm trägt diesen Ton seit Jahrhunderten, und seit dem Sommer verstimmt er sich.',
        'Ich brauche jemanden mit frischen Ohren. Am Klippenweg steht ein alter Klangstein. Geh hin und lass deinen Lichtklang erklingen. Dann komm nicht zu mir, sondern folge dem, was du hörst.',
      ], antworten: [{ text: 'Ich habe es gehört. Ich helfe Ihnen.', folge: 'Das dachte ich mir. Die Insel irrt sich selten.', merke: 'hoert_ton' }, { text: 'Ich habe nur meinen Magen gehört.', folge: 'Dann geh zuerst frühstücken und danach zum Stein. In dieser Reihenfolge, das ist Lehrmeinung.' }] },
      { art: 'zauber', zauber: 'lichtklang', ort: { x: 11.5, z: 47, radius: 7 }, text: 'Wirke den Lichtklang am Klangstein, draußen am Klippenweg hinter dem Tor.', saetze: [
        'Der Stein antwortet. Rillen glühen auf und bilden Worte: „Vier Seiten fehlen, ein Ton schläft. Wo Bücher stehen, liegt sein Name.“',
      ] },
      { art: 'station', id: 'buch', text: 'Suche in der Bibliothek nach dem Namen des schlafenden Tons.', saetze: [
        'Zwischen zwei dicken Bänden steckt ein schmales Heft: „Der Grundton“. Eine Skizze zeigt die Insel von der Seite. Unter dem Wasser geht sie weiter. Sie hat einen Rücken, Flossen und ein geschlossenes Auge.',
        'Darunter steht: „Morgenklipp ist kein Fels. Morgenklipp schläft. Solange der Grundton klingt, träumt sie gut. Drei Splitter haben wir verborgen, falls er je verstummt.“',
      ] },
      { art: 'fach', sterne: 2, text: 'Um alte Töne zu finden, musst du besser werden. Erreiche in irgendeinem Fach mindestens 2 Sterne.' },
      { art: 'sammle', ding: 'tonsplitter', anzahl: 3, orte: [[-78, 62], [22, 168], [-30, 8]], text: 'Finde die drei Tonsplitter: im Harfenwald, am Südstrand und auf der Westterrasse.' },
      { art: 'rede', npc: 'sonnwacht', text: 'Zeige Rektorin Sonnwacht die Tonsplitter.', saetze: [
        'Du hast sie wirklich gefunden. Dann weißt du es jetzt also auch. Ja. Wir leben auf einem Lebewesen. Die Gründerin hat ihm ein Schlaflied gebaut, so hoch wie ein Turm.',
        'Der Ton ist müde geworden, und die Insel träumt schlecht. In der Turmhalle hängt ein stummes Wandbild. Dahinter liegt der Wandelraum. Er zeigt jedem, was er gerade braucht. Für mich war er immer leer.',
        'Sprich das Wandbild mit deinem Lichtklang an. Es wird dich erkennen.',
      ] },
      { art: 'zauber', zauber: 'lichtklang', ort: { x: -6.8, z: 7, raum: 'turmhalle', radius: 4.5 }, merke: 'wandbild_offen', text: 'Wirke den Lichtklang vor dem stummen Wandbild in der Turmhalle.', saetze: ['Der gemalte Mond dreht sich, und das Bild wird tief wie ein Gang. Du kannst hindurchtreten.'] },
      { art: 'raetsel', id: 'wandel', text: 'Betritt den Wandelraum und befrage ihn.', frage: 'Der Raum flüstert: „Ich trage eine Stadt und wiege nichts. Man hört mich nur, wenn alle schweigen. Zerbrochen heile ich, wenn drei zusammenklingen. Was bin ich?“', wahl: ['Ein Spiegel', 'Ein Ton', 'Ein Schatten', 'Das Meer'], richtig: 1, saetze: [
        'Die drei Splitter steigen aus deiner Tasche und verschmelzen zu einem warmen, tiefen Klang. An der Nordwand öffnet sich eine Treppe, die weit hinabführt.',
      ] },
      { art: 'finale', id: 'grundton', text: 'Folge der tiefen Treppe zur Klippenhöhle und spiele dem singenden Stein den Grundton vor.' },
    ],
  },
  {
    id: 'gabel', name: 'Die verlorene Stimmgabel', wandelraum: 'fundbuero', start: { npc: 'milo', angebot: 'Kannst du ein Geheimnis behalten? Ich habe meine Stimmgabel verloren. Beim Klettern. Auf etwas, auf das man nicht klettert.', annahme: 'Du bist großartig! Es war irgendwo im Hof beim Brunnen. Oder an der Mauer. Oder beides.' },
    schritte: [
      { art: 'sammle', ding: 'stimmgabel', anzahl: 1, orte: [[17, 15.4]], text: 'Suche Milos silberne Stimmgabel im Innenhof.' },
      { art: 'rede', npc: 'milo', nimm: ['stimmgabel', 1], text: 'Bring Milo seine Stimmgabel zurück.', saetze: ['Meine Gabel! Komm in meine Arme! Nein, du nicht, die Gabel. Na gut, du auch.'] },
    ], lohn: { punkte: 15, muenzen: 12, freund: 'milo' },
  },
  {
    id: 'pilze', name: 'Pilze für Berta', wandelraum: 'kueche', start: { npc: 'berta', angebot: 'Mir sind die Leuchtpilze ausgegangen, und morgen ist Pfannentag. Meine Knie mögen den Wald nicht mehr. Deine schon, oder?', annahme: 'Vier Stück reichen. Sie wachsen im Harfenwald, in Richtung der Hütte.' },
    schritte: [
      { art: 'sammle', ding: 'leuchtpilz', anzahl: 4, orte: [[-30, 46], [-40, 36], [-48, 56], [-36, 54]], text: 'Sammle vier Leuchtpilze im Harfenwald.' },
      { art: 'rede', npc: 'berta', nimm: ['leuchtpilz', 4], text: 'Bring Berta die Pilze in die Klangküche.', saetze: ['Prachtkerle! Die Pfanne heißt ab heute nach dir. Und hier, das ist aus der eigenen Kasse.'] },
    ], lohn: { punkte: 15, muenzen: 18, freund: 'berta', ding: 'honigbonbons' },
  },
  {
    id: 'brief', name: 'Ein Brief ins Dorf', wandelraum: 'post', start: { npc: 'staub', angebot: 'Verzeihung, eine heikle Bitte. Ich habe einen Brief geschrieben. An Frau Tausendfach im Hafendorf. Ich trage ihn seit sechs Wochen mit mir herum.', annahme: 'Oh. Oh! Hier. Bitte nicht rennen. Oder doch rennen, sonst nehme ich ihn zurück.' },
    schritte: [
      { art: 'rede', npc: 'pippa', nimm: ['brief', 1], text: 'Bring Emmerichs Brief zu Pippa Tausendfach in den Kramladen im Hafendorf.', saetze: ['Von Emmerich? Sechs Wochen alt? Moment. ... Er schreibt, mein Laden rieche nach „ungelesenen Kapiteln“. Das ist das Netteste, was je jemand gesagt hat.', 'Sag ihm: Ja. Er weiß dann schon.'] },
      { art: 'rede', npc: 'staub', text: 'Überbringe Emmerich Staub die Antwort.', saetze: ['Sie hat „Ja“ gesagt? Zu dem Spaziergang? Ich muss mich setzen. Ich sitze schon. Ich muss aufstehen!'] },
    ], lohn: { punkte: 20, muenzen: 15, freund: 'staub', ding: 'notenheft' },
  },
  {
    id: 'hoernchen', name: 'Ausgebüxt!', wandelraum: 'nest', start: { npc: 'wilhelmina', angebot: 'Ein Summhörnchen fehlt. Klein, flauschig, eingebildet. Es liebt den Strand, weil dort niemand zurücksummt.', annahme: 'Geh langsam ran. Und wenn es dich anschnurrt, schnurr zurück. Das ist Vorschrift.' },
    schritte: [
      { art: 'sammle', ding: 'hoernchen', anzahl: 1, orte: [[4, 158]], text: 'Finde das ausgebüxte Summhörnchen am Südstrand.' },
      { art: 'rede', npc: 'wilhelmina', nimm: ['hoernchen', 1], text: 'Bring das Summhörnchen zu Wilhelmina zurück.', saetze: ['Da bist du ja, du kleiner Vagabund. Nicht du, das Hörnchen. Danke. Du hast ein gutes Händchen.'] },
    ], lohn: { punkte: 20, muenzen: 15, freund: 'wilhelmina', ding: 'mondbeere' },
  },
  {
    id: 'minze', name: 'Silberminze', wandelraum: 'garten', start: { npc: 'lindqvist', angebot: 'Mir fehlt Silberminze für die Beulensalbe. Bei den Gewächshäusern wächst sie wild, aber ich komme hier nicht weg.', annahme: 'Drei Zweige, bitte. Und vielen Dank, du rettest einige Stirnen.' },
    schritte: [
      { art: 'sammle', ding: 'heilkraut', anzahl: 3, orte: [[23.5, 33], [36, 27], [47, 30]], text: 'Pflücke drei Zweige Silberminze bei den Gewächshäusern.' },
      { art: 'rede', npc: 'lindqvist', nimm: ['heilkraut', 3], text: 'Bring Noor Lindquist die Silberminze in die Krankenstation.', saetze: ['Wie das duftet! Die nächste Beule widme ich dir. Also, die Salbe. Du weißt schon.'] },
    ], lohn: { punkte: 15, muenzen: 12, freund: 'lindqvist' },
  },
  {
    id: 'raetsel', name: 'Die drei Fragen des Professors', wandelraum: 'raetsel', start: { npc: 'runge', angebot: 'Du willst wissen, ob du Verstand hast? Ich auch. Drei Fragen. Keine Nachschlagewerke, keine Tränen.', annahme: 'Der Runenstein in der Mitte der Turmhalle wird dich prüfen. Geh.' },
    schritte: [
      { art: 'raetsel', id: 'pruefstein', text: 'Beantworte die erste Frage am Runenstein der Turmhalle.', frage: '„Ich habe Zähne und beiße nie. Ich ordne, was der Wind verwirrt.“', wahl: ['Der Kamm', 'Die Säge', 'Das Zahnrad', 'Die Mauer'], richtig: 0, saetze: ['Der Stein nickt. Falls Steine nicken können.'] },
      { art: 'raetsel', id: 'pruefstein', text: 'Beantworte die zweite Frage am Runenstein.', frage: '„Je mehr du von mir nimmst, desto mehr lässt du hinter dir.“', wahl: ['Zeit', 'Schritte', 'Kuchen', 'Schulden'], richtig: 1, saetze: ['Ein leises, beinahe zufriedenes Brummen.'] },
      { art: 'raetsel', id: 'pruefstein', text: 'Beantworte die dritte Frage am Runenstein.', frage: '„Drei Freunde teilen vier Kuchen gerecht und ohne Messer. Wie?“', wahl: ['Gar nicht', 'Einer verzichtet', 'Sie laden einen vierten Freund ein', 'Sie zaubern'], richtig: 2, saetze: ['Der Stein leuchtet auf: „So ist es recht.“'] },
      { art: 'rede', npc: 'runge', text: 'Berichte Professor Runge.', saetze: ['Alle drei? Hm. Die letzte beantworten die wenigsten richtig. Ich selbst habe damals „Einer verzichtet“ gesagt. Das hat mich lange beschäftigt.'] },
    ], lohn: { punkte: 30, muenzen: 20, freund: 'runge', ding: 'kristallsplitter' },
  },
  {
    id: 'tanz', name: 'Kasimirs Geheimnis', wandelraum: 'ballsaal', start: { npc: 'kasimir', angebot: 'Hör zu, das bleibt unter uns. Ich möchte tanzen. Vor Leuten. Aber es soll nicht aussehen, als ob ich es möchte. Du verstehst mein Problem.', annahme: 'Lerne den Tanzklang und wirke ihn auf mich, wenn ich nicht damit rechne. Ich werde mich fürchterlich beschweren.', nach: 'gabel' },
    schritte: [
      { art: 'zauber', zauber: 'tanzklang', ort: { x: 0, z: 0, raum: 'npc:kasimir', radius: 9 }, text: 'Wirke den Tanzklang auf Kasimir. Du lernst ihn mit 2 Sternen in Klanglehre.', saetze: ['Kasimir beschwert sich fürchterlich. Er strahlt dabei über das ganze Gesicht.'] },
      { art: 'rede', npc: 'kasimir', text: 'Sprich danach mit Kasimir.', saetze: ['Skandalös. Unverschämt. ... Haben alle zugesehen? Gut. Danke. Wenn ich je ein zehntes Porträt bekomme, dann eines, auf dem ich tanze.'] },
    ], lohn: { punkte: 25, muenzen: 25, freund: 'kasimir', ding: 'sternkarte' },
  },
];
export const quest = (id: string): Quest => QUESTS.find((q) => q.id === id)!;

/** Verwandlungen des Wandelraums: Beschreibung und Farbe. */
export const WANDLUNGEN: Record<string, { text: string; farbe: number; moebel: string }> = {
  archiv: { text: 'Regale voller Klanggläser. In jedem schläft ein anderer Ton.', farbe: 0xffcf7a, moebel: 'regal' },
  fundbuero: { text: 'Truhen mit allem, was je auf der Insel verloren ging. Auch ein linker Handschuh, der winkt.', farbe: 0x8ff0dc, moebel: 'truhe' },
  kueche: { text: 'Eine winzige Küche, die nach Bertas Kindheit riecht.', farbe: 0xffa060, moebel: 'kessel' },
  post: { text: 'Hunderte ungeschickte Briefe hängen in der Luft. Manche seufzen.', farbe: 0xff9ecb, moebel: 'pult' },
  nest: { text: 'Ein weiches Nest aus Moos, so groß wie du.', farbe: 0x9fe8a0, moebel: 'pflanze' },
  garten: { text: 'Ein Nachtgarten, in dem jede Blüte eine andere Uhrzeit anzeigt.', farbe: 0x9fe8a0, moebel: 'beet' },
  raetsel: { text: 'Lauter Türen ohne Wände. Alle sind abgeschlossen, bis auf die, durch die du gekommen bist.', farbe: 0xa8b8ff, moebel: 'spiegel' },
  ballsaal: { text: 'Ein kleiner Ballsaal. Die Harfen spielen, sobald niemand hinsieht.', farbe: 0xff9ecb, moebel: 'harfe' },
  ruhe: { text: 'Ein stiller Raum mit einem Sessel, der genau deine Größe hat.', farbe: 0xc79bff, moebel: 'sessel' },
};
