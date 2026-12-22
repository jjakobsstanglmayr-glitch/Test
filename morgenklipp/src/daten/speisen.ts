/** `kraft` ist die Energie einer Portion. Ein Tag braucht ohne viel Bewegung ungefähr 10. */
export interface Speise { id: string; name: string; text: string; kraft: number; zeit: 'morgens' | 'abends' | 'immer'; farbe: number }
export const SPEISEN: Speise[] = [
  { id: 'brei', name: 'Haferbrei mit Honig', text: 'Rührt sich selbst um', kraft: 3, zeit: 'morgens', farbe: 0xe7d9a8 },
  { id: 'eier', name: 'Rührei mit Schnittlauch', text: 'Knistert ein bisschen', kraft: 3, zeit: 'morgens', farbe: 0xf2cf5a },
  { id: 'waffeln', name: 'Sternwaffeln', text: 'Fünf Zacken, viel Sirup', kraft: 4, zeit: 'morgens', farbe: 0xd9a050 },
  { id: 'brot', name: 'Honigbrot', text: 'Noch warm', kraft: 2, zeit: 'immer', farbe: 0xc78a45 },
  { id: 'obst', name: 'Apfel und Mondbeeren', text: 'Frisch und saftig', kraft: 1, zeit: 'immer', farbe: 0xc0392f },
  { id: 'suppe', name: 'Glockenblumensuppe', text: 'Macht warme Hände', kraft: 2, zeit: 'abends', farbe: 0x8fa8d8 },
  { id: 'auflauf', name: 'Kartoffelauflauf', text: 'Mit doppelter Kruste', kraft: 5, zeit: 'abends', farbe: 0xe0a848 },
  { id: 'pilze', name: 'Leuchtpilzpfanne', text: 'Man sieht auch im Dunkeln, was man isst', kraft: 3, zeit: 'abends', farbe: 0x8ff0dc },
  { id: 'eintopf', name: 'Bohneneintopf', text: 'Bertas ganzer Stolz', kraft: 4, zeit: 'abends', farbe: 0xa8573a },
  { id: 'kuchen', name: 'Mondbeerkuchen', text: 'Ein Stück ist nie genug', kraft: 4, zeit: 'immer', farbe: 0x7a4a9a },
  { id: 'kakao', name: 'Wolkenkakao', text: 'Die Sahne schwebt darüber', kraft: 2, zeit: 'immer', farbe: 0x7a4a30 },
];
export const TAGESBEDARF = 10;
