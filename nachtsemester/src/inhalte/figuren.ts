import type { Geschlecht, LehrId, WgId } from '../logik/typen'

export interface Portraet {
  haut: string; haar: string; mantel: string
  frisur: 'kurz' | 'lang' | 'locken' | 'dutt' | 'zopf' | 'glatze' | 'wirbel' | 'bob'
  brille?: boolean; bart?: boolean; sprossen?: boolean; ohrring?: boolean
}
export interface Figur {
  id: string; name: string; geschlecht: Geschlecht
  /** Alter bei Spielbeginn. Alle Figuren sind erwachsen. */
  alter: number
  wg?: WgId; beruf?: string
  /** Zu welchen Geschlechtern sich die Figur hingezogen fühlt (leer: datet nicht) */
  mag: Geschlecht[]
  wesen: string; bio: string; vorlieben: string
  start?: number
  bild: Portraet
}
const A: Geschlecht[] = ['w', 'm', 'n']

export const FIGUREN: Figur[] = [
  { id: 'juno', name: 'Juno Habicht', geschlecht: 'w', alter: 19, wg: 'dachboden', mag: A, wesen: 'laut, loyal, brandgefährlich', start: 14, bio: 'Habe die Bibliothek nur einmal angezündet. Suche jemanden mit Humor und Löschdecke.', vorlieben: 'Feuerwerk, Falafel, schlechte Ideen', bild: { haut: '#e8b98f', haar: '#b5432e', mantel: '#d9694f', frisur: 'wirbel', sprossen: true } },
  { id: 'mattis', name: 'Mattis Krähwinkel', geschlecht: 'm', alter: 20, wg: 'dachboden', mag: ['w', 'n'], wesen: 'verträumt, unpünktlich, musikalisch', bio: 'Spiele Ziehharmonika für Gewitter. Komme vielleicht zu spät, aber dann mit Lied.', vorlieben: 'Mollakkorde, Pfützen, Mittagsschlaf', bild: { haut: '#f0cda9', haar: '#5b4636', mantel: '#4f6d8a', frisur: 'locken' } },
  { id: 'pim', name: 'Pim Ollerich', geschlecht: 'n', alter: 19, wg: 'dachboden', mag: A, wesen: 'trocken, schnell, immer hungrig', start: 6, bio: 'Drei Dinge, die ich kann: Schlösser, Suppe, Schweigen im richtigen Moment.', vorlieben: 'Suppe, Schlösser, Abkürzungen', bild: { haut: '#c98d62', haar: '#2b2a33', mantel: '#e0a33e', frisur: 'kurz', ohrring: true } },
  { id: 'selma', name: 'Selma Tausendschön', geschlecht: 'w', alter: 21, wg: 'dachboden', mag: ['m', 'w'], wesen: 'theatralisch, warmherzig, wettsüchtig', bio: 'Leite das Nebeltheater. Suche Hauptrolle oder wenigstens jemanden, der klatscht.', vorlieben: 'Bühnenluft, Wetten, Samt', bild: { haut: '#8d5a3b', haar: '#1f1a1a', mantel: '#8b3f64', frisur: 'lang', ohrring: true } },
  { id: 'bruno', name: 'Bruno Esswein', geschlecht: 'm', alter: 20, wg: 'kesselraum', mag: ['m'], wesen: 'gutmütig, stark, leicht gerührt', start: 8, bio: 'Kann ein Auto heben und bei Sonnenuntergängen weinen. Manchmal gleichzeitig.', vorlieben: 'Brot backen, Schrauben, Sonnenuntergänge', bild: { haut: '#f3d0b0', haar: '#a8742f', mantel: '#7a5a3c', frisur: 'kurz', bart: true } },
  { id: 'halina', name: 'Halina Rost', geschlecht: 'w', alter: 22, wg: 'kesselraum', mag: ['m', 'n'], wesen: 'direkt, praktisch, sarkastisch', bio: 'Repariere alles außer Egos. Erst Werkzeug zurückgeben, dann flirten.', vorlieben: 'Zahnräder, Ehrlichkeit, Kaffee schwarz', bild: { haut: '#eec3a0', haar: '#d8b45c', mantel: '#5d6b57', frisur: 'dutt' } },
  { id: 'toivo', name: 'Toivo Lammi', geschlecht: 'm', alter: 19, wg: 'kesselraum', mag: ['w', 'm'], wesen: 'still, genau, überraschend witzig', bio: 'Ich rede wenig, aber meine Drachen fliegen gerade.', vorlieben: 'Stille, Sauna, Holz', bild: { haut: '#f5dcc4', haar: '#e6d3a3', mantel: '#3f5f63', frisur: 'zopf' } },
  { id: 'wanda', name: 'Wanda Glück', geschlecht: 'w', alter: 20, wg: 'kesselraum', mag: ['w'], wesen: 'abergläubisch, mutig, sportlich', bio: 'Stammplatz bei den Querschlägern. Trage zwei verschiedene Socken, sonst verlieren wir.', vorlieben: 'Blitzfang, Glücksbringer, Wettrennen', bild: { haut: '#6f4630', haar: '#241a18', mantel: '#c94f3d', frisur: 'zopf' } },
  { id: 'elif', name: 'Elif Morgenrot', geschlecht: 'w', alter: 19, wg: 'glashaus', mag: ['m', 'w', 'n'], wesen: 'neugierig, höflich, unerbittlich', start: 10, bio: 'Ich stelle Fragen. Die meisten davon harmlos.', vorlieben: 'Fußnoten, Tee, Sternwarten', bild: { haut: '#d9a477', haar: '#2f2230', mantel: '#5fb59a', frisur: 'bob', brille: true } },
  { id: 'linus', name: 'Linus Farnweber', geschlecht: 'm', alter: 21, wg: 'glashaus', mag: ['w'], wesen: 'sanft, zerstreut, pflanzenverrückt', bio: 'Meine Farne haben Namen. Du dann hoffentlich auch, ich vergesse sie leicht.', vorlieben: 'Farne, Regenwetter, Marmelade', bild: { haut: '#f1c9a5', haar: '#6b7a3a', mantel: '#6d8f5c', frisur: 'wirbel', brille: true } },
  { id: 'noor', name: 'Noor Sandström', geschlecht: 'n', alter: 22, wg: 'glashaus', mag: A, wesen: 'gelassen, scharfsinnig, geheimnisvoll', bio: 'Sammle Geräusche in Gläsern. Dein Lachen fehlt mir noch.', vorlieben: 'Echos, Nachtspaziergänge, Rätsel', bild: { haut: '#a86f4b', haar: '#7c8fa8', mantel: '#35495e', frisur: 'bob', ohrring: true } },
  { id: 'ottilie', name: 'Ottilie Veen', geschlecht: 'w', alter: 23, wg: 'glashaus', mag: ['m'], wesen: 'exzentrisch, großzügig, vergesslich', bio: 'Zweites Studium, erste große Neugier. Kann Barometer singen hören.', vorlieben: 'Barometer, Kuchen, Erbstücke', bild: { haut: '#f6dcc8', haar: '#c56b4a', mantel: '#a88ac2', frisur: 'dutt', sprossen: true } },
  { id: 'viktor', name: 'Viktor Eisenhut', geschlecht: 'm', alter: 20, wg: 'leuchtturm', mag: ['m', 'w'], wesen: 'stolz, brillant, einsam', start: -24, bio: 'Jahrgangsbester. Ich gewinne ungern knapp.', vorlieben: 'Siege, Schach, gebügelte Kragen', bild: { haut: '#f2d3bd', haar: '#1c2430', mantel: '#e4c35a', frisur: 'kurz' } },
  { id: 'cosima', name: 'Cosima Strahl', geschlecht: 'w', alter: 20, wg: 'leuchtturm', mag: ['w', 'm', 'n'], wesen: 'charmant, berechnend, ehrgeizig', start: -10, bio: 'Kandidiere für alles. Wähl mich.', vorlieben: 'Reden, Seide, letzte Worte', bild: { haut: '#e9bd97', haar: '#e9d18b', mantel: '#345a7d', frisur: 'lang' } },
  { id: 'rafael', name: 'Rafael Dünnebier', geschlecht: 'm', alter: 22, wg: 'leuchtturm', mag: ['w', 'n'], wesen: 'nervös, fleißig, treu', bio: 'Habe für dieses Profil eine Gliederung geschrieben. Punkt 1: Hallo.', vorlieben: 'Listen, Laufen, Himbeeren', bild: { haut: '#b87d55', haar: '#30221c', mantel: '#6a7f94', frisur: 'locken', brille: true } },
  { id: 'kim', name: 'Kim Hollander', geschlecht: 'n', alter: 21, wg: 'leuchtturm', mag: ['w', 'm', 'n'], wesen: 'cool, diszipliniert, heimlich albern', bio: 'Morgens laufe ich die 212 Stufen. Abends mache ich Handpuppen. Frag nicht.', vorlieben: 'Sport, Handpuppen, Sonnenaufgang', bild: { haut: '#ecc6a2', haar: '#33506b', mantel: '#b4483f', frisur: 'glatze', ohrring: true } },
  // Leute aus Unterwind, nur über die App "Aufwind"
  { id: 'mireille', name: 'Mireille Tann', geschlecht: 'w', alter: 23, beruf: 'Hafenlotsin', mag: ['w', 'm'], wesen: 'ruhig, wettergegerbt, verlässlich', bio: 'Ich bringe Schiffe durch Nebel. Deinen Alltag schaffe ich auch.', vorlieben: 'Seekarten, Rum, Pünktlichkeit', bild: { haut: '#a26a48', haar: '#3a2a22', mantel: '#2f5d73', frisur: 'zopf' } },
  { id: 'jorin', name: 'Jorin Pfeffer', geschlecht: 'm', alter: 22, beruf: 'Bäcker', mag: ['w', 'm', 'n'], wesen: 'fröhlich, mehlig, frühaufstehend', bio: 'Wenn du schlafen gehst, stehe ich auf. Dazwischen frühstücken wir.', vorlieben: 'Zimt, Volkstanz, Morgenluft', bild: { haut: '#f1cba6', haar: '#c9803b', mantel: '#e8dcc0', frisur: 'wirbel', sprossen: true } },
  { id: 'ayla', name: 'Ayla Winterfeld', geschlecht: 'w', alter: 21, beruf: 'Uhrmacherin', mag: ['m', 'n', 'w'], wesen: 'präzise, romantisch, ungeduldig', bio: 'Komm pünktlich, dann bleibt die Zeit stehen.', vorlieben: 'Taschenuhren, Tango, Quitten', bild: { haut: '#d6a27c', haar: '#4a2d3a', mantel: '#8a6a3c', frisur: 'dutt', brille: true } },
  { id: 'dario', name: 'Dario Molenkamp', geschlecht: 'm', alter: 24, beruf: 'Leuchtfeuerwärter', mag: ['m', 'n'], wesen: 'nachdenklich, belesen, nachtaktiv', bio: 'Ich blinke jede Nacht 1.200 Mal. Einmal davon könnte für dich sein.', vorlieben: 'Gedichte, Strickpullis, Fernweh', bild: { haut: '#e2b48d', haar: '#2a2f38', mantel: '#46586b', frisur: 'locken', bart: true } },
  { id: 'romy', name: 'Romy Achterberg', geschlecht: 'w', alter: 22, beruf: 'Schlagzeugerin', mag: ['m', 'w'], wesen: 'wild, ehrlich, taktfest', bio: 'Ich haue auf Dinge, bis sie Musik sind.', vorlieben: 'Lautstärke, Lakritz, Motorboote', bild: { haut: '#f4d6bf', haar: '#3f8f88', mantel: '#222b38', frisur: 'kurz', ohrring: true } },
  { id: 'lio', name: 'Lio Brandt', geschlecht: 'n', alter: 20, beruf: 'Kartenzeichner*in', mag: A, wesen: 'schüchtern, fantasievoll, genau', bio: 'Zeichne Karten von Orten, die es noch nicht gibt. Suche Reisebegleitung.', vorlieben: 'Tusche, Inseln, Umwege', bild: { haut: '#c58a63', haar: '#d47f8c', mantel: '#4e7a6a', frisur: 'bob', brille: true } },
  { id: 'anselm', name: 'Anselm Torf', geschlecht: 'm', alter: 23, beruf: 'Totengräber und Komiker', mag: ['w'], wesen: 'schwarzhumorig, höflich, groß', bio: 'Tagsüber ernst, abends Bühne. Mein Publikum ist nur manchmal lebendig.', vorlieben: 'Wortspiele, Spaten, Mondschein', bild: { haut: '#efd2c0', haar: '#8d8f94', mantel: '#3a3340', frisur: 'lang' } },
  { id: 'tamsin', name: 'Tamsin Okoro', geschlecht: 'w', alter: 21, beruf: 'Fährfrau', mag: ['w', 'n'], wesen: 'schlagfertig, frei, wetterfest', bio: 'Überfahrt gratis bei guter Geschichte.', vorlieben: 'Strömungen, Karten spielen, Mangos', bild: { haut: '#5f3a28', haar: '#1b1514', mantel: '#d0793a', frisur: 'locken', ohrring: true } },
]
export const figur = (id: string): Figur | undefined => FIGUREN.find((f) => f.id === id)
export const vorname = (id: string) => (figur(id)?.name ?? LEHRENDE[id as LehrId]?.name ?? id).split(' ')[0]

export const LEHRENDE: Record<LehrId, { name: string; titel: string; text: string; bild: Portraet }> = {
  odile: { name: 'Odile Ferrant', titel: 'Rektorin', text: 'Ehemalige Sturmjägerin. Schroff, einäugig höflich, hört nachts Stimmen aus dem Wolkenmeer.', bild: { haut: '#d8a98a', haar: '#c9d2d6', mantel: '#1f2e3d', frisur: 'zopf', ohrring: true } },
  vossberg: { name: 'Prof. Henrike Vossberg', titel: 'Wolkenkunde', text: 'Redet mit Wolken, siezt Studierende, duzt niemanden.', bild: { haut: '#f3d7c3', haar: '#a7adb5', mantel: '#7d95ab', frisur: 'dutt', brille: true } },
  karadag: { name: 'Dozent Ismet Karadağ', titel: 'Glaslehre', text: 'Hände voller Brandnarben, Taschen voller Bonbons.', bild: { haut: '#b98258', haar: '#2c2420', mantel: '#b8643a', frisur: 'glatze', bart: true } },
  zwirner: { name: 'Prof. Leopold Zwirner', titel: 'Blitzphysik', text: 'Dreimal getroffen, dreimal begeistert.', bild: { haut: '#f2c7a8', haar: '#e8e2cf', mantel: '#d4a72c', frisur: 'wirbel' } },
  nkemelu: { name: 'Dr. Amara Nkemelu', titel: 'Windführung', text: 'Leise Stimme, die man bis Unterwind hört.', bild: { haut: '#5a3826', haar: '#1d1716', mantel: '#4f8f8a', frisur: 'locken', ohrring: true } },
  muckenfuss: { name: 'Prof. Theodor Muckenfuß', titel: 'Nebelrecht', text: 'Zitiert Paragrafen im Schlaf, meistens in Ihrem.', bild: { haut: '#eec4a6', haar: '#7a6a58', mantel: '#4b4038', frisur: 'kurz', bart: true, brille: true } },
  brandvik: { name: 'Dr. Salka Brandvik', titel: 'Tiefenkunde', text: 'War weiter unten als alle anderen und spricht ungern darüber.', bild: { haut: '#f0d5c5', haar: '#26313c', mantel: '#253f52', frisur: 'bob' } },
}
