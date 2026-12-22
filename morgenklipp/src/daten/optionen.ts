export interface Optionen {
  mausTempo: number;
  mausUmkehren: boolean;
  schatten: boolean;
  aufloesung: 'automatisch' | 'hoch' | 'niedrig';
  leistungsanzeige: boolean;
  musik: number;
  effekte: number;
  /** Echte Minuten je Spieltag */
  tageslaenge: number;
  koerperform: boolean;
  ki: boolean;
}

export const STANDARD_OPTIONEN: Optionen = {
  mausTempo: 1,
  mausUmkehren: false,
  schatten: true,
  aufloesung: 'automatisch',
  leistungsanzeige: false,
  musik: 0.5,
  effekte: 0.7,
  tageslaenge: 20,
  koerperform: true,
  ki: false,
};
