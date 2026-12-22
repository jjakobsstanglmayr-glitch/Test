import { WOHNGEMEINSCHAFTEN, type Wohngemeinschaft } from '../daten/farben';

export const FRISUREN = {
  kurz: 'Kurz', kinnlang: 'Kinnlang', lang: 'Lang', zopf: 'Zopf', dutt: 'Dutt', locken: 'Locken', glatze: 'Ohne Haar',
} as const;
export type Frisur = keyof typeof FRISUREN;

/** Maße (Faktoren um 1) und Farben einer Figur. */
export interface Aussehen {
  groesse: number; schulter: number; taille: number; becken: number;
  frisur: Frisur; bart?: boolean; brille?: boolean;
  haut: number; haar: number; augen: number;
  mantel: number; umhang: number; futter: number; hose: number; stiefel: number; schal: number;
}

export const STANDARDAUSSEHEN: Aussehen = {
  groesse: 1, schulter: 1, taille: 1, becken: 1, frisur: 'kinnlang',
  haut: 0xd9a27c, haar: 0x5a2f22, augen: 0x35605a,
  mantel: 0x4a4478, umhang: 0x2f2a5c, futter: 0x8a3f6e, hose: 0x3d3548, stiefel: 0x5b3b28, schal: 0xd0a04a,
};

/** Kleidet eine Figur in den Farben ihrer Wohngemeinschaft. */
export function mitWohngemeinschaft(a: Aussehen, wg: Wohngemeinschaft): Aussehen {
  return { ...a, futter: WOHNGEMEINSCHAFTEN[wg].farbe, schal: WOHNGEMEINSCHAFTEN[wg].farbe };
}
