export interface Optionen {
  mausTempo: number;
  mausUmkehren: boolean;
  schatten: boolean;
  aufloesung: 'automatisch' | 'hoch' | 'niedrig';
  leistungsanzeige: boolean;
}

export const STANDARD_OPTIONEN: Optionen = {
  mausTempo: 1,
  mausUmkehren: false,
  schatten: true,
  aufloesung: 'automatisch',
  leistungsanzeige: false,
};
