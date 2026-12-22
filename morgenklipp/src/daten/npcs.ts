import { mitWohngemeinschaft, STANDARDAUSSEHEN, type Aussehen } from '../figur/aussehen';
import type { Wohngemeinschaft } from './farben';

export type Charakter = 'schuechtern' | 'lustig' | 'stolz' | 'streng' | 'sanft' | 'neugierig' | 'muerrisch' | 'poetisch';
export interface Antwort { text: string; folge: string; punkte: number; merke?: string }
export interface Thema { frage: string; text: string; ab?: number; antworten?: Antwort[] }
export interface NpcDaten {
  id: string; name: string; rolle: 'studium' | 'lehre' | 'personal'; titel: string; alter: number;
  wg?: Wohngemeinschaft; charakter: Charakter; aussehen: Aussehen;
  /** Begrüßung für Fremde, Bekannte und Freunde */
  gruss: [string, string, string];
  themen: Thema[];
  mag: string[]; magNicht: string[];
  /** Sätze, wenn ein Merker im Spielstand gesetzt ist */
  erinnert?: Record<string, string>;
  /** Orte in der Freizeit, wechseln von Tag zu Tag */
  frei: string[];
  /** Fester Platz statt Studienalltag */
  arbeit?: string; schlaf?: string; isstImSaal?: boolean;
  dating?: { ab: number; frage: string; ja: string; nein: string; nie?: boolean; abschied: string };
}

const W = { schulter: 0.92, taille: 0.92, becken: 1.06, groesse: 0.96 };
const M = { schulter: 1.1, taille: 1.02, becken: 0.97, groesse: 1.03 };
const kleid = (a: Partial<Aussehen>, wg?: Wohngemeinschaft): Aussehen => {
  const alles = { ...STANDARDAUSSEHEN, ...a };
  return wg ? mitWohngemeinschaft(alles, wg) : alles;
};

export const NPCS: NpcDaten[] = [
  // Studierende
  {
    id: 'juna', name: 'Juna Falkenried', rolle: 'studium', titel: 'Studentin, 2. Jahr', alter: 20, wg: 'gezeiten', charakter: 'neugierig',
    aussehen: kleid({ ...W, frisur: 'dutt', haar: 0x2b2030, haut: 0xc68e63, augen: 0x4a6fa5, brille: true, mantel: 0x2f4a6e }, 'gezeiten'),
    gruss: ['Oh, ein neues Gesicht! Darf ich dich etwas fragen? Nein? Ich frage trotzdem.', 'Du kommst genau richtig, ich habe eine Theorie.', 'Da bist du ja! Ich habe dir einen Stern reserviert.'],
    themen: [
      { frage: 'Was beobachtest du da?', text: 'Die Felsen vor der Küste. Gestern waren es drei, heute sind es vier. Entweder kann ich nicht zählen, oder die Insel bewegt sich.', antworten: [
        { text: 'Ich glaube dir. Lass uns das messen.', folge: 'Wirklich? Alle anderen sagen, ich brauche eine neue Brille. Danke!', punkte: 6, merke: 'juna_glauben' },
        { text: 'Vielleicht hast du dich verzählt.', folge: 'Hm. Das ist auch eine Hypothese. Eine langweilige.', punkte: -1 },
      ] },
      { frage: 'Warum Sternkunde?', text: 'Weil Sterne ehrlich sind. Sie sagen dir genau, wie alt ihr Licht ist. Menschen runden immer ab.', ab: 15 },
      { frage: 'Wovor hast du Angst?', text: 'Dass ich etwas Wichtiges entdecke und niemand zuhört. Bei dir habe ich davor keine Angst.', ab: 40, antworten: [{ text: 'Ich höre dir immer zu.', folge: 'Das merke ich mir. Mit Datum und Uhrzeit.', punkte: 5 }] },
    ],
    mag: ['sternkarte', 'kristallsplitter'], magNicht: ['teemischung'], erinnert: { juna_glauben: 'Ich habe nachgemessen. Der vierte Felsen ist wieder weg. Du bist mein einziger Zeuge.' },
    frei: ['sterne.fernrohr', 'terrasse2', 'bibliothek.lesen1'],
    dating: { ab: 45, frage: 'Würdest du dir mit mir die Sterne ansehen? Nur wir zwei?', ja: 'Ja! Also, ja. Ich bringe das kleine Fernrohr mit. Und eine Decke. Und ein Protokoll. Nein, kein Protokoll.', nein: 'Ich mag dich, aber dafür kenne ich dich noch zu wenig. Frag mich später noch einmal?', abschied: 'Ich finde, wir waren ein schönes Sternbild. Lass uns befreundet bleiben.' },
  },
  {
    id: 'tarek', name: 'Tarek Winterhall', rolle: 'studium', titel: 'Student, 3. Jahr', alter: 22, wg: 'gezeiten', charakter: 'sanft',
    aussehen: kleid({ ...M, frisur: 'locken', haar: 0x1f1b22, haut: 0x8a5637, augen: 0x3a2c22, bart: true, mantel: 0x3a3a44 }, 'gezeiten'),
    gruss: ['Hallo. Setz dich ruhig dazu, ich spiele nur leise.', 'Schön, dich zu hören. Deine Schritte haben einen eigenen Takt.', 'Hey du. Ich habe eine Melodie angefangen, die nach dir klingt.'],
    themen: [
      { frage: 'Was spielst du?', text: 'Ein Schlaflied aus dem Hafendorf. Seltsam ist: Die Insel summt es manchmal zurück. Eine Oktave tiefer.', antworten: [
        { text: 'Spielst du es mir vor?', folge: 'Gern. Schließ die Augen. ... Siehst du? Jetzt hat der Boden mitgesungen.', punkte: 6, merke: 'tarek_lied' },
        { text: 'Schlaflieder sind doch für Kinder.', folge: 'Dann hast du lange nicht gut geschlafen.', punkte: -2 },
      ] },
      { frage: 'Bist du immer so ruhig?', text: 'Nein. Aber wer laut ist, hört weniger. Ich möchte nichts verpassen.', ab: 15 },
      { frage: 'Hast du schon Pläne für später?', text: 'Ich möchte durch die Dörfer ziehen und alte Lieder sammeln, bevor sie jemand vergisst.', ab: 35, antworten: [{ text: 'Da käme ich gern ein Stück mit.', folge: 'Dann packe ich eine zweite Tasse ein.', punkte: 5 }] },
    ],
    mag: ['notenheft', 'muschel'], magNicht: ['zahnrad'], erinnert: { tarek_lied: 'Seit ich dir das Lied vorgespielt habe, summt der Boden öfter. Ich glaube, er mag dich.' },
    frei: ['klang.mitte', 'hof_bank1', 'steg'],
    dating: { ab: 45, frage: 'Tarek, gehst du mit mir aus?', ja: 'Das würde ich sehr gern. Ich hatte gehofft, dass du fragst, bevor ich zu schüchtern werde.', nein: 'Das ist lieb von dir. Lass uns erst noch ein bisschen Zeit miteinander verbringen.', abschied: 'Manche Lieder enden leise. Es war ein gutes.' },
  },
  {
    id: 'ilvy', name: 'Ilvy Sandmann', rolle: 'studium', titel: 'Studentin, 1. Jahr', alter: 19, wg: 'gezeiten', charakter: 'schuechtern',
    aussehen: kleid({ ...W, frisur: 'lang', haar: 0xe8d3a0, haut: 0xf6d6bd, augen: 0x4a7fa0, mantel: 0x54406e }, 'gezeiten'),
    gruss: ['Oh. Äh. Hallo. Ich wollte gerade ... nichts.', 'Hallo! Diesmal habe ich dich zuerst gesehen.', 'Du! Endlich. Mit dir ist reden gar nicht schwer.'],
    themen: [
      { frage: 'Bist du auch neu hier?', text: 'Seit drei Wochen. Ich habe mich elfmal verlaufen. Einmal bin ich hinter dem Kamin im Klangsaal gelandet, da ist ein loser Stein!', antworten: [
        { text: 'Das ist ein Geheimgang! Großartig!', folge: 'Findest du? Ich dachte, ich hätte etwas kaputt gemacht.', punkte: 6, merke: 'ilvy_gang' },
        { text: 'Du brauchst eine Karte.', folge: 'Ich hatte eine. Ich habe sie verloren.', punkte: 0 },
      ] },
      { frage: 'Wie geht es dir hier?', text: 'Besser, seit jemand mit mir spricht. Danke, dass du fragst.', ab: 15 },
    ],
    mag: ['honigbonbons', 'glockenblume'], magNicht: [], erinnert: { ilvy_gang: 'Ich habe den Gang hinter dem Kamin noch dreimal benutzt. Er endet in der Bibliothek!' },
    frei: ['bibliothek.lesen3', 'turmhalle.bank1', 'hof_bank2'],
  },
  {
    id: 'milo', name: 'Milo Brandner', rolle: 'studium', titel: 'Student, 2. Jahr', alter: 21, wg: 'glut', charakter: 'lustig',
    aussehen: kleid({ ...M, frisur: 'kurz', haar: 0xb5562b, haut: 0xf0c8a8, augen: 0x4c7a4a, mantel: 0x7a3b4e }, 'glut'),
    gruss: ['Halt! Passwort! Es ist „Kuchen“. Du darfst rein.', 'Na, schon was angestellt heute? Nein? Der Tag ist noch jung.', 'Da kommt mein liebstes Publikum!'],
    themen: [
      { frage: 'Hast du einen Witz für mich?', text: 'Was sagt eine Stimmgabel zur anderen? „Du triffst einfach immer den richtigen Ton.“ ... Ich arbeite noch daran.', antworten: [
        { text: 'Der war großartig!', folge: 'Endlich Geschmack auf dieser Insel!', punkte: 5, merke: 'milo_witz' },
        { text: 'Der war furchtbar.', folge: 'Ja, oder? Ich bin so stolz.', punkte: 3 },
      ] },
      { frage: 'Wie komme ich nachts an Kuchen?', text: 'Rein theoretisch: Schlaftreppe, Wandteppich, Empore. Schleichen, nie rennen. Hausmeister Knarr hört Rennen bis ins Dorf. Rein theoretisch.', ab: 10 },
      { frage: 'Bist du auch mal ernst?', text: 'Manchmal. Meine kleine Schwester war lange krank. Lachen war das Einzige, was ich mitbringen konnte. Es ist hängen geblieben.', ab: 40, antworten: [{ text: 'Sie hat Glück, dich zu haben.', folge: 'Sag ihr das. Sie sagt, ich schnarche.', punkte: 6 }] },
    ],
    mag: ['honigbonbons', 'mondbeere'], magNicht: ['notenheft'], erinnert: { milo_witz: 'Ich habe den Stimmgabelwitz jetzt vierzehn Leuten erzählt. Du bist immer noch die einzige Person, die gelacht hat.' },
    frei: ['hof_brunnen', 'saal_theke', 'gem_glut.sofa1'],
  },
  {
    id: 'yara', name: 'Yara Okonjo', rolle: 'studium', titel: 'Studentin, 4. Jahr', alter: 23, wg: 'glut', charakter: 'stolz',
    aussehen: kleid({ ...W, schulter: 1, groesse: 1.02, frisur: 'zopf', haar: 0x1f1b22, haut: 0x4a2c1e, augen: 0x5b3a1e, mantel: 0x5a2030 }, 'glut'),
    gruss: ['Du stehst in meiner Übungsfläche.', 'Nicht schlecht, du bist pünktlich. Wofür auch immer.', 'Gut, dass du da bist. Allein gewinnen ist langweilig.'],
    themen: [
      { frage: 'Wofür übst du so hart?', text: 'Für das Klangturnier. Meine Großmutter hat es dreimal gewonnen. Ich will es viermal.', antworten: [
        { text: 'Zeig mir einen Trick.', folge: 'Atme aus, bevor du anschlägst. Nicht danach. Und jetzt noch einmal.', punkte: 6, merke: 'yara_trick' },
        { text: 'Ist Gewinnen so wichtig?', folge: 'Wer fragt, hat noch nie knapp verloren.', punkte: 0 },
      ] },
      { frage: 'Machst du auch mal Pause?', text: 'Pause ist, wenn ich langsamer übe. ... Schau nicht so. Na gut, sonntags backe ich.', ab: 20 },
      { frage: 'Was denkst du über mich?', text: 'Du hast Rhythmus. Und du gibst nicht auf. Beides sage ich selten.', ab: 40, antworten: [{ text: 'Das bedeutet mir viel.', folge: 'Dann sorg dafür, dass es so bleibt.', punkte: 5 }] },
    ],
    mag: ['teemischung', 'kristallsplitter'], magNicht: ['honigbonbons', 'glockenblume'], erinnert: { yara_trick: 'Du atmest jetzt vor dem Anschlag aus. Ich habe es gehört.' },
    frei: ['hof_uebung', 'hof_uebung', 'runen.mitte'],
    dating: { ab: 55, frage: 'Yara, ich würde gern mit dir ausgehen.', ja: 'Mutig. Gefällt mir. Einverstanden, aber ich suche den Weg aus. Na gut, du darfst den Ort aussuchen.', nein: 'Direkt, das respektiere ich. Aber nein. Noch nicht. Überzeug mich.', abschied: 'Kein Drama. Du warst eine würdige Begleitung.' },
  },
  {
    id: 'fenno', name: 'Fenno Achterberg', rolle: 'studium', titel: 'Student, 2. Jahr', alter: 20, wg: 'glut', charakter: 'neugierig',
    aussehen: kleid({ ...M, schulter: 1, frisur: 'kinnlang', haar: 0x3f8f8a, haut: 0xe6b894, augen: 0x7a5cc0, mantel: 0x5a4a3a }, 'glut'),
    gruss: ['Vorsicht, nicht anfassen! Ach, ist schon explodiert. Hallo!', 'Du! Halt das mal kurz. Nicht schütteln.', 'Mein liebster Versuchsmensch! Also, Assistenz. Freiwillig.'],
    themen: [
      { frage: 'Woran baust du?', text: 'An einer Uhr, die rückwärts läuft, wenn man sich langweilt. Bisher läuft sie nur weg.', antworten: [
        { text: 'Kann ich helfen?', folge: 'Du kannst sie fangen! Sie ist unter dem dritten Regal.', punkte: 6, merke: 'fenno_uhr' },
        { text: 'Klingt gefährlich.', folge: 'Nur dienstags.', punkte: 1 },
      ] },
      { frage: 'Sind deine Haare echt so?', text: 'Ein Farbklang, der nie verklungen ist. Magistra Brauwasser nennt es einen Unfall. Ich nenne es Stil.', ab: 10 },
      { frage: 'Hast du nie Angst zu scheitern?', text: 'Ständig. Aber jede kaputte Idee klingt anders, wenn sie zerbricht. Irgendwann ergibt das ein Lied.', ab: 40, antworten: [{ text: 'Das ist wunderschön gesagt.', folge: 'Ja? Ich schreibe es auf. Wo ist mein Stift? Ah. Explodiert.', punkte: 6 }] },
    ],
    mag: ['zahnrad', 'kristallsplitter'], magNicht: ['muschel'], erinnert: { fenno_uhr: 'Die Uhr ist wieder da! Sie hatte Heimweh. Uhren haben Heimweh, wer hätte das gedacht?' },
    frei: ['traenke.mitte', 'gem_glut.sofa3', 'laden.stoebern'],
    dating: { ab: 40, frage: 'Fenno, hättest du Lust auf ein Date?', ja: 'Mit mir? Ja! Moment, ich notiere: Bestes Ergebnis des Semesters.', nein: 'Oh! Das kommt unerwartet. Ich brauche mehr Daten. Also Zeit. Zeit ist, was ich meine.', abschied: 'Experiment beendet, Ergebnis: Freundschaft. Das ist ein gutes Ergebnis.' },
  },
  {
    id: 'leevi', name: 'Leevi Moosgard', rolle: 'studium', titel: 'Student, 4. Jahr', alter: 24, wg: 'wurzel', charakter: 'sanft',
    aussehen: kleid({ ...M, groesse: 1.07, frisur: 'lang', haar: 0x8a5a34, haut: 0xf0c8a8, augen: 0x4c7a4a, bart: true, mantel: 0x3f6652 }, 'wurzel'),
    gruss: ['Hallo. Pass auf, wo du hintrittst, da wächst gerade jemand.', 'Schön, dass du da bist. Der Farn hat schon nach dir gefragt.', 'Du bringst jedes Mal ein bisschen Sonne mit.'],
    themen: [
      { frage: 'Sprichst du mit den Pflanzen?', text: 'Ich höre eher zu. Die Harfenbäume sind unruhig in letzter Zeit. Als hätte etwas unter ihnen schlecht geträumt.', antworten: [
        { text: 'Was könnte das sein?', folge: 'Etwas Großes. Und Altes. Es klingt nicht böse, nur müde.', punkte: 6, merke: 'leevi_traum' },
        { text: 'Bäume träumen nicht.', folge: 'Das sagen Bäume über uns auch.', punkte: 0 },
      ] },
      { frage: 'Hilfst du mir mit Pflanzenkunde?', text: 'Immer erst schauen, dann gießen. Die meisten Pflanzen ertrinken an zu viel Liebe.', ab: 10 },
      { frage: 'Was wünschst du dir?', text: 'Einen Garten, in dem jeder willkommen ist. Mit einer Bank für zwei.', ab: 40, antworten: [{ text: 'Die Bank würde ich gern ausprobieren.', folge: 'Dann baue ich sie ein bisschen breiter. Oder schmaler.', punkte: 6 }] },
    ],
    mag: ['glockenblume', 'mondbeere'], magNicht: ['zahnrad'], erinnert: { leevi_traum: 'Ich habe auch von dem großen Müden geträumt. Es hat gesummt.' },
    frei: ['pflanzen.schueler3', 'waldrand', 'gehege_zaun'],
    dating: { ab: 45, frage: 'Leevi, möchtest du mit mir ausgehen?', ja: 'Sehr gern. Ich bringe Tee mit. Und vielleicht einen kleinen Kaktus, er kommt sonst nie raus.', nein: 'Du bist mir lieb, aber Wurzeln brauchen Zeit. Lass uns noch ein wenig wachsen.', abschied: 'Nicht alles, was endet, verwelkt. Bleib in meiner Nähe, ja?' },
  },
  {
    id: 'runa', name: 'Runa Thorwald', rolle: 'studium', titel: 'Studentin, 3. Jahr', alter: 22, wg: 'wurzel', charakter: 'muerrisch',
    aussehen: kleid({ ...W, frisur: 'kurz', haar: 0x9a9aa4, haut: 0xe6b894, augen: 0x35605a, mantel: 0x3a3a44 }, 'wurzel'),
    gruss: ['Was.', 'Ach, du. Von mir aus.', 'Setz dich. Du darfst sogar reden.'],
    themen: [
      { frage: 'Schlechte Laune?', text: 'Nein. Das ist mein Gesicht.', antworten: [
        { text: 'Es ist ein gutes Gesicht.', folge: '... Hm. Danke. Jetzt geh weg, ich muss kurz lächeln.', punkte: 6, merke: 'runa_gesicht' },
        { text: 'Versuch doch mal zu lächeln.', folge: 'Versuch doch mal zu schweigen.', punkte: -4 },
      ] },
      { frage: 'Was liest du?', text: 'Ein Buch über die Gründung der Akademie. Drei Seiten fehlen. Sauber herausgeschnitten. Niemand schneidet langweilige Seiten heraus.', ab: 10 },
      { frage: 'Hast du jemanden?', text: 'Meine Freundin segelt auf dem Postboot. Jeden dritten Monat ist sie hier. Es reicht. Meistens.', ab: 30 },
    ],
    mag: ['teemischung', 'notenheft'], magNicht: ['honigbonbons'], erinnert: { runa_gesicht: 'Mein Gesicht und ich haben über dich gesprochen. Du bist in Ordnung.' },
    frei: ['bibliothek.sessel1', 'gem_wurzel.sessel', 'bibliothek.sessel1'],
    dating: { ab: 0, nie: true, frage: 'Runa, würdest du mit mir ausgehen?', ja: '', nein: 'Nein. Ich bin vergeben, und ich bin es gern. Aber die Frage war höflich. Bleib trotzdem sitzen.', abschied: '' },
  },
  {
    id: 'samira', name: 'Samira Nachtigall', rolle: 'studium', titel: 'Studentin, 2. Jahr', alter: 21, wg: 'wurzel', charakter: 'poetisch',
    aussehen: kleid({ ...W, frisur: 'locken', haar: 0x3a1f18, haut: 0xa86f48, augen: 0xb0782f, mantel: 0x6a4a86 }, 'wurzel'),
    gruss: ['Jemand Neues tritt ins Lampenlicht. So fangen gute Geschichten an.', 'Du bist wieder da, und der Nebel macht dir Platz.', 'Ich habe dir eine Zeile aufgehoben. Sie endet auf deinen Namen.'],
    themen: [
      { frage: 'Schreibst du Gedichte?', text: 'Nur eins. Seit vier Jahren. Es wird immer kürzer. Am Ende soll nur noch das richtige Wort dastehen.', antworten: [
        { text: 'Welches Wort ist es heute?', folge: '„Beinahe.“ Gestern war es „Tee“.', punkte: 6, merke: 'samira_wort' },
        { text: 'Das klingt mühsam.', folge: 'Alles Leichte ist einmal schwer gewesen.', punkte: 0 },
      ] },
      { frage: 'Glaubst du an Geister?', text: 'Die Burg singt nachts. Vielleicht sind es Geister, vielleicht Rohre. Ich habe mich für die schönere Antwort entschieden.', ab: 10 },
      { frage: 'Worüber schreibst du gerade?', text: 'Über jemanden, der eine fremde Insel betritt und merkt, dass sie gewartet hat.', ab: 40, antworten: [{ text: 'Geht es gut aus?', folge: 'Das hängt davon ab, ob du bleibst.', punkte: 6 }] },
    ],
    mag: ['notenheft', 'muschel'], magNicht: ['zahnrad'], erinnert: { samira_wort: 'Das Wort hat sich geändert. Es heißt jetzt „Wieder“. Weil du wiedergekommen bist.' },
    frei: ['terrasse1', 'bibliothek.sessel2', 'hof_abends'],
    dating: { ab: 45, frage: 'Samira, darf ich dich ausführen?', ja: 'Ja. Ein kleines Wort, und plötzlich ist der ganze Abend hell.', nein: 'Noch ist unser Kapitel zu kurz dafür. Schreib ein wenig weiter mit mir.', abschied: 'Dann setze ich hier keinen Punkt, sondern ein Komma. Wir lesen uns.' },
  },
  {
    id: 'kasimir', name: 'Kasimir Dorn', rolle: 'studium', titel: 'Student, 4. Jahr', alter: 25, wg: 'gezeiten', charakter: 'stolz',
    aussehen: kleid({ ...M, frisur: 'kinnlang', haar: 0xe8d3a0, haut: 0xf6d6bd, augen: 0x4a6fa5, mantel: 0x1f2a3e }, 'gezeiten'),
    gruss: ['Ah. Man lässt jetzt also jeden herein.', 'Du schon wieder. Immerhin grüßt du ordentlich.', 'Ich gebe es ungern zu, aber ich hatte gehofft, dass du vorbeikommst.'],
    themen: [
      { frage: 'Bist du immer so freundlich?', text: 'Nur zu Leuten, die ich mir merken muss.', antworten: [
        { text: 'Dann merk dir mich gut.', folge: 'Ha. Frech. Das ist wenigstens nicht langweilig.', punkte: 5, merke: 'kasimir_frech' },
        { text: 'Du bist ganz schön überheblich.', folge: 'Das sagt mein Spiegel nie.', punkte: -2 },
      ] },
      { frage: 'Deine Familie ist berühmt, oder?', text: 'Neun Generationen Dorn an dieser Akademie. Weißt du, wie laut neun Porträts schweigen können, wenn man eine Drei schreibt?', ab: 20 },
      { frage: 'Was würdest du gern tun?', text: 'Tanzen. Nicht vorführen, nur tanzen. Wenn du das jemandem sagst, leugne ich alles.', ab: 45, antworten: [{ text: 'Dein Geheimnis ist sicher.', folge: 'Gut. ... Danke.', punkte: 8 }] },
    ],
    mag: ['sternkarte', 'teemischung'], magNicht: ['mondbeere', 'honigbonbons'], erinnert: { kasimir_frech: 'Mein freches Gegenüber. Ich habe mir deinen Namen tatsächlich gemerkt.' },
    frei: ['turmhalle.halle1', 'sterne.fernrohr2', 'gem_gezeiten.sessel'],
    dating: { ab: 0, nie: true, frage: 'Kasimir, hättest du Lust auf ein Date?', ja: '', nein: 'Ich fühle mich geehrt, wirklich. Aber Romantik ist nichts für mich, mit niemandem. Eine Partie Runenschach dagegen jederzeit.', abschied: '' },
  },
  // Lehrkräfte
  {
    id: 'sonnwacht', name: 'Aurelia Sonnwacht', rolle: 'lehre', titel: 'Rektorin', alter: 61, charakter: 'sanft',
    aussehen: kleid({ ...W, groesse: 1.04, frisur: 'dutt', haar: 0xcfcfd8, haut: 0xc68e63, augen: 0xb0782f, mantel: 0x8a6a2e, umhang: 0x5a2030, futter: 0xd0a04a, schal: 0xf4ead2 }),
    gruss: ['Willkommen auf Morgenklipp. Die Insel hat dich schon gehört, bevor ich dich gesehen habe.', 'Wie schön. Setz dich, wenn du Zeit hast. Zeit ist hier relativ.', 'Du bist mir ans Herz gewachsen, weißt du das?'],
    themen: [
      { frage: 'Wie alt ist die Akademie?', text: 'Älter als ihr Dach und jünger als ihr Fundament. Die Gründerin hat den Turm nicht gebaut. Sie hat ihn gefunden.' },
      { frage: 'Was passiert, wenn der Kristall im Turm verstummt?', text: 'Dann wird es sehr still. Und Stille ist auf dieser Insel kein gutes Zeichen.', ab: 10 },
    ],
    mag: ['teemischung', 'muschel'], magNicht: [], frei: [], arbeit: 'kollegium.rektorat', isstImSaal: true,
  },
  {
    id: 'hallgrim', name: 'Balduin Hallgrim', rolle: 'lehre', titel: 'Professor für Klanglehre', alter: 54, charakter: 'lustig',
    aussehen: kleid({ ...M, taille: 1.3, becken: 1.15, frisur: 'glatze', haar: 0x5a3a2a, haut: 0xf0c8a8, augen: 0x4a7fa0, bart: true, mantel: 0x3b3d8f, umhang: 0x24305c, futter: 0xffcf7a, schal: 0xc79bff }),
    gruss: ['Ein neues Instrument in meinem Orchester! Willkommen!', 'Ah, du! Bitte einmal kräftig einatmen. Sehr schön.', 'Mein Lieblingsklang tritt ein!'],
    themen: [
      { frage: 'Haben Sie einen Rat für mich?', text: 'Hör nicht auf den Ton. Hör auf die Lücke davor. Da wohnt der Zauber.' },
      { frage: 'Singt die Insel wirklich?', text: 'Aber ja. Immer denselben Ton, sehr tief. Seit diesem Jahr allerdings einen Hauch zu hoch. Das macht mir Sorgen.', ab: 8 },
    ],
    mag: ['honigbonbons', 'notenheft'], magNicht: [], frei: [], arbeit: 'kollegium.buero1', isstImSaal: true,
  },
  {
    id: 'brauwasser', name: 'Ottilie Brauwasser', rolle: 'lehre', titel: 'Magistra der Trankkunst', alter: 47, charakter: 'streng',
    aussehen: kleid({ ...W, frisur: 'zopf', haar: 0x2a4a3a, haut: 0xe6b894, augen: 0x4c7a4a, brille: true, mantel: 0x2a4038, umhang: 0x1c2c28, futter: 0x86f0a0, schal: 0x4f9a8a }),
    gruss: ['Hände weg vom Kessel. Guten Tag.', 'Du lebst noch. Dann hast du aufgepasst.', 'Du darfst heute umrühren. Das sage ich nicht jedem.'],
    themen: [
      { frage: 'Worauf kommt es beim Brauen an?', text: 'Reihenfolge, Hitze, Geduld. Und niemals niesen.' },
      { frage: 'Ist Ihnen schon einmal etwas misslungen?', text: 'Einmal. Der Westflügel hatte danach kurz kein Dach. Es war sehr lehrreich.', ab: 10 },
    ],
    mag: ['mondbeere', 'teemischung'], magNicht: ['muschel'], frei: [], arbeit: 'kollegium.buero2', isstImSaal: true,
  },
  {
    id: 'runge', name: 'Cornelius Runge', rolle: 'lehre', titel: 'Professor für Runenkunde', alter: 68, charakter: 'streng',
    aussehen: kleid({ ...M, schulter: 1, frisur: 'kinnlang', haar: 0xd8d8e0, haut: 0xf6d6bd, augen: 0x4a6fa5, bart: true, brille: true, mantel: 0x4a4038, umhang: 0x2a2228, futter: 0xc79bff, schal: 0x6a4a86 }),
    gruss: ['Pünktlichkeit ist die erste Rune. Du kennst sie hoffentlich.', 'Guten Tag. Aufrecht stehen, bitte. Auch innerlich.', 'Ah. Mit dir spreche ich gern. Das bleibt unter uns.'],
    themen: [
      { frage: 'Was steht auf dem Turm?', text: 'Eine einzige Zeile, die sich um den Schaft windet. Der Anfang fehlt, und das Ende sagt: „... und weckt es nicht zu früh.“' },
      { frage: 'Warum patrouillieren Sie nachts?', text: 'Weil junge Menschen glauben, Regeln seien für andere da. Und weil ich schlecht schlafe.', ab: 10 },
    ],
    mag: ['notenheft', 'kristallsplitter'], magNicht: ['honigbonbons'], frei: [], arbeit: 'kollegium.buero3', isstImSaal: true,
  },
  {
    id: 'abendroth', name: 'Selene Abendroth', rolle: 'lehre', titel: 'Professorin für Sternkunde', alter: 39, charakter: 'poetisch',
    aussehen: kleid({ ...W, groesse: 1.02, frisur: 'lang', haar: 0x3c3a78, haut: 0x6b412a, augen: 0x7a5cc0, mantel: 0x1f2a5e, umhang: 0x14163a, futter: 0xa8b8ff, schal: 0xe0e6f0 }),
    gruss: ['Du bist früh. Oder die Sterne sind spät.', 'Dein Name stand heute im Morgenhimmel. Fast richtig geschrieben.', 'Komm, ich zeige dir einen, den noch niemand benannt hat.'],
    themen: [
      { frage: 'Welches Sternbild mögen Sie am liebsten?', text: 'Die Offene Tür. Sie ist nur sichtbar, wenn man gerade nicht hinausgehen will.' },
      { frage: 'Stimmt etwas mit dem Himmel nicht?', text: 'Mit dem Himmel ist alles in Ordnung. Es ist die Insel, die sich unter ihm dreht. Ein Grad seit dem Sommer.', ab: 8 },
    ],
    mag: ['sternkarte', 'glockenblume'], magNicht: [], frei: [], arbeit: 'kollegium.buero4', isstImSaal: true,
  },
  {
    id: 'gruenspecht', name: 'Till Grünspecht', rolle: 'lehre', titel: 'Magister der Pflanzenkunde', alter: 44, charakter: 'lustig',
    aussehen: kleid({ ...M, frisur: 'locken', haar: 0x6f8a3a, haut: 0xa86f48, augen: 0x4c7a4a, bart: true, mantel: 0x4f7038, umhang: 0x2c4424, futter: 0xe9d9a0, schal: 0xb98b5b }),
    gruss: ['Achtung, die Ranke beißt! Kleiner Scherz. Die linke beißt.', 'Du hast Erde an der Nase. Steht dir!', 'Mein grünster Daumen! Also deiner. Du weißt schon.'],
    themen: [
      { frage: 'Welche Pflanze ist die schwierigste?', text: 'Die Beleidigte Distel. Man muss sich jeden Morgen bei ihr entschuldigen. Wofür, sagt sie nicht.' },
      { frage: 'Geht es den Pflanzen gut?', text: 'Sie wachsen alle nach unten. Als wollten sie jemanden zudecken. Rührend, aber für die Tomaten unpraktisch.', ab: 8 },
    ],
    mag: ['glockenblume', 'mondbeere'], magNicht: [], frei: [], arbeit: 'kollegium.buero5', isstImSaal: true,
  },
  // Personal und Dorf
  {
    id: 'staub', name: 'Emmerich Staub', rolle: 'personal', titel: 'Bibliothekar', alter: 57, charakter: 'schuechtern',
    aussehen: kleid({ ...M, schulter: 0.95, frisur: 'kurz', haar: 0x9a9aa4, haut: 0xf0c8a8, augen: 0x3a2c22, brille: true, mantel: 0x6a5238, umhang: 0x4a3a30, futter: 0xb98b5b, schal: 0x9c2f45 }),
    gruss: ['Pst. Oh, Verzeihung. Guten Tag. Pst.', 'Ihr Buch ist noch nicht zurück. Ach, Sie haben gar keins. Gut.', 'Ich habe etwas für Sie zurückgelegt. Es wollte unbedingt zu Ihnen.'],
    themen: [
      { frage: 'Gibt es verbotene Bücher?', text: 'Verboten nicht. Eher ... launisch. Eins hat letzte Woche den Katalog gefressen.' },
      { frage: 'Wissen Sie etwas über fehlende Seiten?', text: 'In der Gründungschronik? Ja. Herausgeschnitten, vor sehr langer Zeit. Der Titel der Seiten steht noch im Register: „Der Grundton“.', ab: 5 },
    ],
    mag: ['notenheft', 'teemischung'], magNicht: ['zahnrad'], frei: [], arbeit: 'bibliothek.theke', schlaf: 'bibliothek.theke', isstImSaal: true,
  },
  {
    id: 'lindqvist', name: 'Noor Lindquist', rolle: 'personal', titel: 'Heilerin', alter: 35, charakter: 'sanft',
    aussehen: kleid({ ...W, frisur: 'dutt', haar: 0x1f1b22, haut: 0xa86f48, augen: 0x3a2c22, mantel: 0xdfe6ea, umhang: 0x9fb8c0, futter: 0x7cc0b0, schal: 0x7cc0b0 }),
    gruss: ['Tut etwas weh? Nein? Wunderbar, das ist selten hier.', 'Du siehst gut aus. Trinkst du genug?', 'Komm rein. Tee gibt es auch für Gesunde.'],
    themen: [
      { frage: 'Was behandeln Sie am häufigsten?', text: 'Schluckauf in d-Moll. Und Leute, die zu wenig schlafen und dann gegen Säulen laufen.' },
      { frage: 'Können Sie mir einen Rat geben?', text: 'Schlaf, iss, was dir schmeckt, und rede mit jemandem, bevor es schwer wird. Mehr weiß die Heilkunst eigentlich auch nicht.', ab: 5 },
    ],
    mag: ['teemischung', 'glockenblume'], magNicht: [], frei: [], arbeit: 'kranken.pflege', schlaf: 'kranken.pflege', isstImSaal: true,
  },
  {
    id: 'berta', name: 'Berta Kesselring', rolle: 'personal', titel: 'Köchin', alter: 52, charakter: 'lustig',
    aussehen: kleid({ ...W, taille: 1.35, becken: 1.3, schulter: 1.08, frisur: 'dutt', haar: 0xb5562b, haut: 0xf0c8a8, augen: 0x5b3a1e, mantel: 0xe8dcc8, umhang: 0x9c2f45, futter: 0xf4ead2, schal: 0x9c2f45 }),
    gruss: ['Hunger? Natürlich hast du Hunger. Such dir was aus!', 'Na, hat es geschmeckt? Sag ja.', 'Für dich habe ich das Randstück aufgehoben!'],
    themen: [
      { frage: 'Was ist Ihr Geheimrezept?', text: 'Butter. Und ein tiefes G über dem Teig. Aber wenn du das Runge erzählst, gibt es Rüben.' },
      { frage: 'Kocht die Küche von selbst?', text: 'Die Töpfe rühren sich, aber abschmecken können sie nicht. Einmal habe ich sie allein gelassen. Es gab Suppe. Drei Wochen lang.', ab: 5 },
    ],
    mag: ['mondbeere', 'honigbonbons'], magNicht: [], frei: [], arbeit: 'kueche', schlaf: 'kollegium.mitte',
  },
  {
    id: 'knarr', name: 'Ruprecht Knarr', rolle: 'personal', titel: 'Hausmeister', alter: 59, charakter: 'muerrisch',
    aussehen: kleid({ ...M, schulter: 1.15, frisur: 'kurz', haar: 0x5a5a60, haut: 0xe6b894, augen: 0x3a2c22, bart: true, mantel: 0x4a4a44, umhang: 0x2f2f2c, futter: 0x7f7c88, schal: 0x5b3b28 }),
    gruss: ['Schuhe abputzen.', 'Du schon wieder. Immerhin mit sauberen Schuhen.', 'Na? Setz dich. Aber nicht auf die frisch gewischte Stelle.'],
    themen: [
      { frage: 'Haben Sie viel zu tun?', text: 'Zweihundertzwölf Türen, und jede quietscht in einer anderen Tonart. Ich könnte sie ölen. Aber dann höre ich euch nachts nicht mehr.' },
      { frage: 'Woher kommen die Risse im Hof?', text: 'Die waren vorgestern nicht da. Der Boden hebt sich. Als würde er atmen. Ich sage das der Rektorin seit Wochen.', ab: 8 },
    ],
    mag: ['zahnrad', 'teemischung'], magNicht: ['glockenblume'], frei: [], arbeit: 'hof_nord', schlaf: 'kollegium.mitte', isstImSaal: true,
  },
  {
    id: 'wilhelmina', name: 'Wilhelmina Harm', rolle: 'personal', titel: 'Inselwärterin', alter: 48, charakter: 'muerrisch',
    aussehen: kleid({ ...W, schulter: 1.1, groesse: 1.05, frisur: 'zopf', haar: 0x8a5a34, haut: 0xc68e63, augen: 0x4c7a4a, mantel: 0x5a4a3a, umhang: 0x3a4a30, futter: 0x8a7a50, schal: 0x4f7a45, stiefel: 0x3a2a20 }),
    gruss: ['Leise. Das Nebelkalb ist gerade eingeschlafen.', 'Ach, du bist es. Die Summhörnchen haben dich angekündigt.', 'Komm her, hilf mir mit dem Eimer. Danach gibt es Honigbrot.'],
    themen: [
      { frage: 'Was sind das für Wesen?', text: 'Summhörnchen, Nebelkälber, Glimmschnecken. Die Schnecken sind die klügsten. Sie haben nur keine Eile, es zu zeigen.' },
      { frage: 'Sind die Tiere unruhig?', text: 'Seit dem Sommer schlafen sie alle mit dem Ohr am Boden. Tiere tun nichts ohne Grund.', ab: 5 },
    ],
    mag: ['mondbeere', 'teemischung'], magNicht: ['zahnrad'], frei: [], arbeit: 'gehege_zaun2', schlaf: 'huette.sitz',
  },
  {
    id: 'pippa', name: 'Pippa Tausendfach', rolle: 'personal', titel: 'Händlerin im Hafendorf', alter: 33, charakter: 'neugierig',
    aussehen: kleid({ ...W, frisur: 'locken', haar: 0xd06a9a, haut: 0xe6b894, augen: 0x35605a, mantel: 0x7a5cc0, umhang: 0x9a5a3a, futter: 0xffcf7a, schal: 0x3f8f8a }),
    gruss: ['Hereinspaziert! Alles echt, fast alles legal!', 'Meine liebste Kundschaft! Sag das nicht den anderen.', 'Für dich gibt es heute die gute Schublade.'],
    themen: [
      { frage: 'Woher haben Sie das alles?', text: 'Vom Meer, vom Dachboden und einmal von einem sehr traurigen Zauberer. Den habe ich zurückgegeben.' },
      { frage: 'Was erzählt man sich im Dorf?', text: 'Dass die Insel früher woanders lag. Mein Urgroßvater ist einmal hinausgerudert, und als er zurückkam, war der Steg auf der anderen Seite.', ab: 5 },
    ],
    mag: ['muschel', 'kristallsplitter'], magNicht: [], frei: [], arbeit: 'laden.theke', schlaf: 'laden.theke',
  },
  {
    id: 'jorin', name: 'Jorin Tiefwasser', rolle: 'personal', titel: 'Fährmann', alter: 64, charakter: 'poetisch',
    aussehen: kleid({ ...M, frisur: 'kurz', haar: 0xe0e0e6, haut: 0x8a5637, augen: 0x4a7fa0, bart: true, mantel: 0x2f4a5e, umhang: 0x24343e, futter: 0x7fb3c9, schal: 0x9c2f45 }),
    gruss: ['Das Wasser ist heute gesprächig. Du auch?', 'Der Wind hat dich hergepustet. Guter Wind.', 'Setz dich auf den Steg. Er trägt uns beide.'],
    themen: [
      { frage: 'Fahren Sie oft hinaus?', text: 'Jeden Morgen. Und jeden Abend liegt die Insel ein kleines Stück näher am Sonnenuntergang.' },
      { frage: 'Kennen Sie die Klippenhöhle?', text: 'Ich war einmal drin, als junger Kerl. Der Stein dort hat meinen Namen gesungen. Ich bin gerannt. Heute würde ich zurücksingen.', ab: 5 },
    ],
    mag: ['notenheft', 'honigbonbons'], magNicht: [], frei: [], arbeit: 'steg2', schlaf: 'steg2',
  },
];
export const npcDaten = (id: string): NpcDaten => NPCS.find((n) => n.id === id)!;

type Reaktion = 'schwebeklang' | 'tanzklang' | 'farbklang' | 'schrumpfklang';
/** Was Figuren rufen, wenn man sie verzaubert. Die Zahl ändert die Freundschaft. */
export const REAKTIONEN: Record<Charakter, { punkte: number } & Record<Reaktion, string>> = {
  schuechtern: { punkte: 0, schwebeklang: 'Huch! Bitte nicht so hoch!', tanzklang: 'Alle schauen her! Oh nein. Oh doch.', farbklang: 'Meine Haare! Sind sie ... hübsch?', schrumpfklang: 'Endlich passe ich hinter jede Topfpflanze.' },
  lustig: { punkte: 3, schwebeklang: 'Höher! Höher! Ich kann mein Zimmer sehen!', tanzklang: 'Endlich fragt mal jemand!', farbklang: 'Steht mir das? Natürlich steht mir das!', schrumpfklang: 'Wer hat die Burg so groß gemacht?' },
  stolz: { punkte: -3, schwebeklang: 'Lass mich sofort herunter! Mit Würde!', tanzklang: 'Das ... ist ... unter meinem Niveau!', farbklang: 'Weißt du, wie lange ich vor dem Spiegel stand?', schrumpfklang: 'Ich bin immer noch größer als du. Innerlich.' },
  streng: { punkte: -4, schwebeklang: 'Das wird ein Nachspiel haben.', tanzklang: 'Aufhören! ... Eins, zwei, drei ... Aufhören!', farbklang: 'Unerhört. Punktabzug.', schrumpfklang: 'Ich sehe dich auch von hier unten sehr genau!' },
  sanft: { punkte: 1, schwebeklang: 'Oh, das fühlt sich an wie Schwimmen.', tanzklang: 'Tanzt du mit?', farbklang: 'Eine schöne Farbe. Danke für die Überraschung.', schrumpfklang: 'Das Gras ist von hier aus ein Wald.' },
  neugierig: { punkte: 3, schwebeklang: 'Faszinierend! Notierst du die Höhe?', tanzklang: 'Meine Beine folgen einem Vierertakt! Interessant!', farbklang: 'Welche Wellenlänge ist das? Noch einmal!', schrumpfklang: 'Maßstab eins zu drei! Fantastisch!' },
  muerrisch: { punkte: -2, schwebeklang: 'Runter. Jetzt.', tanzklang: 'Ich hasse es. Und meine Füße lieben es.', farbklang: 'Wenn das jemand sieht, war es der Wind.', schrumpfklang: 'Einen Kommentar, und ich beiße dir in den Knöchel.' },
  poetisch: { punkte: 2, schwebeklang: 'So also fühlt sich ein Gedanke an.', tanzklang: 'Der Körper reimt sich auf die Nacht.', farbklang: 'Ich trage heute den Abendhimmel.', schrumpfklang: 'Je kleiner ich bin, desto größer das Wunder.' },
};
