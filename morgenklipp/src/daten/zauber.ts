export type Zauberart = 'lichtklang' | 'schwebeklang' | 'farbklang' | 'tanzklang' | 'schrumpfklang' | 'echoklang' | 'wuchsklang';
export interface Zauber { name: string; text: string; farbe: number; anFigur: boolean; dauer: number; woher: string; toene: number[] }

/** Alle Zauber. Wirkungen auf Figuren sind immer harmlos und vergehen von selbst. */
export const ZAUBER: Record<Zauberart, Zauber> = {
  lichtklang: { name: 'Lichtklang', text: 'Ein Ton wird hell und folgt dir.', farbe: 0xffe0a0, anFigur: false, dauer: 0, woher: 'Kennst du von Anfang an', toene: [69, 76] },
  schwebeklang: { name: 'Schwebeklang', text: 'Lässt jemanden sanft in der Luft hängen.', farbe: 0x8ff0dc, anFigur: true, dauer: 9, woher: 'Kennst du von Anfang an', toene: [64, 71, 76] },
  tanzklang: { name: 'Tanzklang', text: 'Die Füße wollen einfach mit.', farbe: 0xff9ecb, anFigur: true, dauer: 10, woher: '2 Sterne in Klanglehre', toene: [67, 71, 74, 79] },
  farbklang: { name: 'Farbklang', text: 'Färbt Haare für einen halben Tag bunt.', farbe: 0xffcf7a, anFigur: true, dauer: 60, woher: '2 Sterne in Trankkunst', toene: [62, 69, 74] },
  schrumpfklang: { name: 'Schrumpfklang', text: 'Macht jemanden für kurze Zeit ganz klein.', farbe: 0xc79bff, anFigur: true, dauer: 14, woher: '2 Sterne in Runenkunde', toene: [79, 74, 67, 62] },
  echoklang: { name: 'Echoklang', text: 'Verborgenes antwortet. Zeigt dir nahe Fundsachen und Geheimes.', farbe: 0xa8b8ff, anFigur: false, dauer: 0, woher: '2 Sterne in Sternkunde', toene: [57, 69, 81] },
  wuchsklang: { name: 'Wuchsklang', text: 'Um dich herum sprießen leuchtende Blumen.', farbe: 0x9fe8a0, anFigur: false, dauer: 0, woher: '2 Sterne in Pflanzenkunde', toene: [60, 64, 67, 72] },
};
export const ZAUBERLISTE = Object.keys(ZAUBER) as Zauberart[];
