import type { FachId, HerkunftId, JobId, LehrId, WerteTeil, WetterId, WgId, WertName } from './welt-typen'

export const WERTE: Record<WertName, { name: string; farbe: string; info: string }> = {
  laune: { name: 'Laune', farbe: '#f0b341', info: 'Flüssiges Sonnenlicht. Sinkt durch Stress, steigt durch Freunde, Feste und Ausschlafen.' },
  gesundheit: { name: 'Gesundheit', farbe: '#6fbf8b', info: 'Klares Regenwasser. Durchgemachte Nächte trüben es. Ist das Glas leer, landest du im Krankenflügel.' },
  wissen: { name: 'Wissen', farbe: '#5aa9d6', info: 'Blauer Morgennebel. Wächst durch Vorlesungen und Bücher und hilft in jeder Prüfung.' },
  ausstrahlung: { name: 'Ausstrahlung', farbe: '#e8847c', info: 'Eingefangenes Abendrot. Wichtig für Wahlen, Dates und gute Ausreden.' },
  magie: { name: 'Magie', farbe: '#b59be8', info: 'Ein kleines Gewitter. Je voller, desto schwierigere Wetterzauber kannst du lernen.' },
  ruf: { name: 'Ruf', farbe: '#d98f4e', info: 'Warmer Föhnwind. So redet die Sturmwarte über dich, auch wenn du nicht im Raum bist.' },
  geld: { name: 'Geld', farbe: '#c9d6d8', info: 'Silbertropfen, die Währung von Unterwind. Am Monatsersten kommen Stipendium und Miete.' },
}

export const WGS: Record<WgId, { name: string; art: string; text: string; bonus: string; farbe: string }> = {
  dachboden: { name: 'Dachboden', art: 'Chaos', farbe: '#d9694f', bonus: 'Streiche, Partys und Treffen bringen mehr Laune.', text: 'Schiefe Balken, sieben Hängematten, drei Bewohner zu viel. Hier wird nachts gekocht und morgens gesucht, was dabei explodiert ist.' },
  kesselraum: { name: 'Kesselraum', art: 'Handwerk', farbe: '#c98a4b', bonus: 'Nebenjobs bringen mehr Geld, Training wirkt stärker.', text: 'Unter den Fundamenten, wo der Dampfkessel der Uni schnauft. Alle hier können löten, niemand kann leise sein.' },
  glashaus: { name: 'Glashaus', art: 'Neugier', farbe: '#5fb59a', bonus: 'Neue Wetterzauber lernst du schneller.', text: 'Ein altes Gewächshaus voller beschlagener Scheiben. An jeder steht mit dem Finger geschrieben eine offene Frage.' },
  leuchtturm: { name: 'Leuchtturm', art: 'Ehrgeiz', farbe: '#e4c35a', bonus: 'Lernen bringt mehr für deine Prüfungen.', text: '212 Stufen bis zum Gemeinschaftsraum. Wer oben ankommt, hat unterwegs schon einen Plan für die Woche gemacht.' },
}

export const HERKUNFT: Record<HerkunftId, { name: string; text: string; werte: WerteTeil }> = {
  salzruh: { name: 'Fischerdorf Salzruh', text: 'Du kannst Netze flicken und riechst Regen drei Stunden vorher.', werte: { gesundheit: 12, magie: 4 } },
  hochkar: { name: 'Bergweiler Hochkar', text: 'Dein nächster Nachbar wohnte einen Gipfel weiter. Du redest wenig und triffst genau.', werte: { magie: 8, gesundheit: 6, ausstrahlung: -3 } },
  unterwind: { name: 'Hafenstadt Unterwind', text: 'Du kennst jede Gasse unter der Klippe und die meisten Leute, denen man dort nichts leihen sollte.', werte: { ausstrahlung: 8, geld: 25 } },
  ebene: { name: 'Beamtenfamilie aus der Ebene', text: 'Bei euch gab es Wetter nur als Tabelle. Dafür hast du alle Tabellen gelesen.', werte: { wissen: 12, ruf: 4 } },
  wanderzirkel: { name: 'Wanderzirkus Federspiel', text: 'Aufgewachsen zwischen Zeltstangen. Lampenfieber kennst du nur vom Hörensagen.', werte: { ausstrahlung: 12, laune: 6, wissen: -3 } },
}

export const FAECHER: Record<FachId, { name: string; lehrend: LehrId; text: string }> = {
  wolkenkunde: { name: 'Wolkenkunde', lehrend: 'vossberg', text: 'Formen, Launen und Stammbäume der Wolken' },
  glaslehre: { name: 'Glaslehre', lehrend: 'karadag', text: 'Welches Glas welches Wetter aushält' },
  blitzphysik: { name: 'Blitzphysik', lehrend: 'zwirner', text: 'Helles, Schnelles und Brandschutz' },
  windfuehrung: { name: 'Windführung', lehrend: 'nkemelu', text: 'Luft überreden, statt sie zu schieben' },
  nebelrecht: { name: 'Nebelrecht', lehrend: 'muckenfuss', text: 'Wem gehört ein Regenbogen, und wer haftet?' },
  tiefenkunde: { name: 'Tiefenkunde', lehrend: 'brandvik', text: 'Lotungen im Wolkenmeer, erst ab dem fünften Jahr' },
}
export const SEMESTERPLAN: FachId[][] = [
  ['wolkenkunde', 'glaslehre', 'nebelrecht'], ['wolkenkunde', 'windfuehrung', 'glaslehre'],
  ['blitzphysik', 'windfuehrung', 'nebelrecht'], ['blitzphysik', 'glaslehre', 'wolkenkunde'],
  ['windfuehrung', 'nebelrecht', 'blitzphysik'], ['wolkenkunde', 'blitzphysik', 'glaslehre'],
  ['nebelrecht', 'windfuehrung', 'wolkenkunde'], ['glaslehre', 'blitzphysik', 'windfuehrung'],
  ['tiefenkunde', 'wolkenkunde', 'nebelrecht'], ['tiefenkunde', 'blitzphysik', 'glaslehre'],
  ['tiefenkunde', 'windfuehrung', 'nebelrecht'], ['tiefenkunde', 'glaslehre', 'wolkenkunde'],
  ['tiefenkunde', 'blitzphysik', 'windfuehrung'], ['tiefenkunde', 'wolkenkunde', 'nebelrecht'],
]

export const ZAUBER: { id: string; name: string; jahr: number; magie: number; text: string }[] = [
  { id: 'taukuss', name: 'Taukuss', jahr: 1, magie: 0, text: 'Legt frischen Tau auf jede Fläche. Unterschätzt, vor allem auf Treppen.' },
  { id: 'fluesterbrise', name: 'Flüsterbrise', jahr: 1, magie: 14, text: 'Trägt ein Flüstern quer durch einen vollen Hörsaal.' },
  { id: 'nebelschleier', name: 'Nebelschleier', jahr: 2, magie: 22, text: 'Hüllt dich so ein, dass man dich für schlechte Sicht hält.' },
  { id: 'funkenhand', name: 'Funkenhand', jahr: 2, magie: 30, text: 'Ein zahmer Blitz in der Handfläche. Kitzelt.' },
  { id: 'regenfaden', name: 'Regenfaden', jahr: 3, magie: 37, text: 'Spinnt Regen zu Schnüren, die alles halten, solange du nicht niest.' },
  { id: 'windtritt', name: 'Windtritt', jahr: 3, magie: 43, text: 'Drei Schritte auf reiner Luft. Der vierte ist dein Problem.' },
  { id: 'frostschrift', name: 'Frostschrift', jahr: 4, magie: 49, text: 'Schreibt Nachrichten aus Eis, die nur eine Person lesen kann.' },
  { id: 'echowolke', name: 'Echowolke', jahr: 4, magie: 55, text: 'Eine handgroße Wolke, die sich ein Gespräch merkt.' },
  { id: 'donnerruhe', name: 'Donnerruhe', jahr: 5, magie: 61, text: 'Nimmt einem Raum jedes Geräusch, auch das eigene Herzklopfen.' },
  { id: 'hagelwall', name: 'Hagelwall', jahr: 5, magie: 67, text: 'Eine Mauer aus schwebenden Eiskörnern.' },
  { id: 'lichtbogen', name: 'Lichtbogen', jahr: 6, magie: 72, text: 'Verbindet zwei Punkte mit einem stehenden Blitz.' },
  { id: 'sturmauge', name: 'Sturmauge', jahr: 6, magie: 77, text: 'Ein Kreis völliger Ruhe mitten im Orkan.' },
  { id: 'tiefenruf', name: 'Tiefenruf', jahr: 7, magie: 81, text: 'Spricht ins Wolkenmeer und wartet auf Antwort.' },
  { id: 'zeitgewitter', name: 'Zeitgewitter', jahr: 7, magie: 85, text: 'Ein Gewitter, das einen Augenblick lang rückwärts zieht.' },
]

export const JOBS: Record<JobId, { name: string; ort: string; text: string; lohn: number; wert: WertName }> = {
  glas: { name: 'Glasbläserei', ort: 'Bei Meisterin Orsolya Tamm', text: 'Heiß, laut, und nach einem Jahr kannst du deine eigenen Sturmgläser ziehen.', lohn: 8, wert: 'magie' },
  kneipe: { name: 'Hafenkneipe', ort: '„Zum nassen Docht“', text: 'Krüge schleppen, Seemannsgarn ertragen, Trinkgeld kassieren.', lohn: 9, wert: 'ausstrahlung' },
  drachen: { name: 'Drachenwerkstatt', ort: 'Bei Gebrüder Quast', text: 'Du spannst Seide über Rahmen und fliegst zur Probe, was andere bestellt haben.', lohn: 8, wert: 'gesundheit' },
  schmuggel: { name: 'Schmuggel', ort: 'Dritter Steg, nach Mitternacht', text: 'Unverzollte Unwetter in Einmachgläsern. Viel Geld, wenig Fragen, echtes Risiko.', lohn: 18, wert: 'geld' },
}

export const LADEN: { id: string; name: string; preis: number; text: string; markt?: boolean; dauerhaft?: boolean }[] = [
  { id: 'geschenk', name: 'Glas mit Sommerregen', preis: 14, text: 'Ein Geschenk. Wirkt beim nächsten Treffen oder Date.' },
  { id: 'mantel', name: 'Wetterfester Mantel', preis: 45, text: 'Steht dir. Dauerhaft etwas mehr Ausstrahlung und weniger Erkältungen.', dauerhaft: true },
  { id: 'atlas', name: 'Wolkenatlas, 3. Auflage', preis: 35, text: 'Mit Randnotizen von Unbekannt. Lernen bringt dauerhaft mehr.', dauerhaft: true },
  { id: 'tonikum', name: 'Lebertran-Tonikum', preis: 10, text: 'Schmeckt nach Reue, hilft sofort der Gesundheit.' },
  { id: 'lenkleine', name: 'Lenkleine aus Mondseide', preis: 50, text: 'Dauerhaft bessere Chancen beim Blitzfang.', dauerhaft: true },
  { id: 'fernrohr', name: 'Messingfernrohr', preis: 140, text: 'Für das Fensterbrett. Wetter einfangen bringt dauerhaft mehr Magie.', dauerhaft: true },
  { id: 'boot', name: 'Kleines Boot mit rotem Segel', preis: 380, text: 'Gehört ganz dir und liegt am ersten Steg. Klippenwege werden zu Ausfahrten und heben die Laune stärker.', dauerhaft: true },
  { id: 'spickglas', name: 'Spickglas', preis: 25, text: 'Flüstert in einer Prüfung die Antworten. Streng verboten.', markt: true },
  { id: 'wachwetter', name: 'Wachwetter im Fläschchen', preis: 16, text: 'Bringt zauberischen Schub und kostet Gesundheit.', markt: true },
  { id: 'rufrauch', name: 'Gerücht nach Maß', preis: 30, text: 'Morgen erzählt man sich Gutes über dich. Meistens.', markt: true },
]

export const WETTER: Record<WetterId, { name: string; text: string }> = {
  klar: { name: 'Klar', text: 'Man sieht bis zum Rand der Welt, und der ist weich.' },
  nebel: { name: 'Nebel', text: 'Das Wolkenmeer ist über Nacht die Treppe hochgekommen.' },
  regen: { name: 'Regen', text: 'Es regnet schräg, wie immer, wenn jemand schlecht geträumt hat.' },
  gewitter: { name: 'Gewitter', text: 'Auf den Dächern summen die Fangstangen.' },
  schnee: { name: 'Schnee', text: 'Der Schnee fällt heute nach oben. Niemand sagt etwas dazu.' },
  sturm: { name: 'Sturm', text: 'Alle halten ihre Hüte fest, auch die ohne Hut.' },
  nordlicht: { name: 'Nordlicht', text: 'Grünes Licht über der Klippe. Die Gläser im Archiv leuchten mit.' },
}

export const TEAMS = ['Kupferkrähen', 'Nordnadel', 'Die Barfüßigen', 'Kap Ohm', 'Salzige Sieben']
export const EIGENES_TEAM = 'Querschläger'
export const ORTE = [
  { id: 'cafe', name: 'Café Pegelstand', text: 'Der Boden steht bei Flut knöcheltief unter Wasser, deshalb sitzen alle auf hohen Hockern.', preis: 5 },
  { id: 'mole', name: 'Die lange Mole', text: 'Zwei Kilometer Stein, links Hafen, rechts Wolken.', preis: 0 },
  { id: 'kino', name: 'Nebelkino Laterna', text: 'Filme werden hier auf echten Nebel geworfen. Wer niest, verschiebt die Handlung.', preis: 8 },
  { id: 'markt', name: 'Drachenmarkt', text: 'Hunderte Papierdrachen an Leinen, dazwischen gebrannte Mandeln.', preis: 6 },
]
