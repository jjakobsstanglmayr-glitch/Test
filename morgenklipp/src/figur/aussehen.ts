import { FARBE } from '../daten/farben';

/** Maße und Farben einer Figur. Etappe 2 macht sie im Editor einstellbar. */
export interface Aussehen {
  /** Faktoren um 1 */
  schulter: number; taille: number; becken: number;
  haut: number; haar: number; augen: number;
  mantel: number; umhang: number; futter: number; hose: number; stiefel: number; schal: number;
}

export const STANDARDAUSSEHEN: Aussehen = {
  schulter: 1, taille: 1, becken: 1,
  haut: 0xd9a27c, haar: 0x5a2f22, augen: 0x35605a,
  mantel: 0x4a4478, umhang: 0x2f2a5c, futter: 0x8a3f6e, hose: 0x3d3548, stiefel: 0x5b3b28, schal: FARBE.messing,
};
