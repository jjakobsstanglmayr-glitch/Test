import { STANDARDAUSSEHEN, type Aussehen } from '../figur/aussehen';

export interface Vorlage { name: string; art: 'weiblich' | 'männlich'; aussehen: Aussehen }
const v = (name: string, art: Vorlage['art'], a: Partial<Aussehen>): Vorlage => ({ name, art, aussehen: { ...STANDARDAUSSEHEN, ...a } });
const W = { schulter: 0.92, taille: 0.92, becken: 1.06, groesse: 0.97 };
const M = { schulter: 1.1, taille: 1.02, becken: 0.97, groesse: 1.03 };

export const VORLAGEN: Vorlage[] = [
  v('Sternguckerin', 'weiblich', { ...W, frisur: 'lang', haar: 0x2b2030, haut: 0xe6b894, augen: 0x4a6fa5 }),
  v('Funkensammlerin', 'weiblich', { ...W, frisur: 'locken', haar: 0x3a1f18, haut: 0x8a5637, augen: 0x5b3a1e, mantel: 0x7a3b4e }),
  v('Pfadfinderin', 'weiblich', { ...W, frisur: 'zopf', haar: 0xb5562b, haut: 0xf0c8a8, augen: 0x4c7a4a, mantel: 0x3f6652 }),
  v('Nachtschwärmer', 'männlich', { ...M, frisur: 'kurz', haar: 0x1f1b22, haut: 0xc68e63, augen: 0x3a2c22 }),
  v('Tüftler', 'männlich', { ...M, frisur: 'kinnlang', haar: 0xc9a25e, haut: 0xf0c8a8, augen: 0x4a7fa0, brille: true, mantel: 0x5a4a3a }),
  v('Wanderer', 'männlich', { ...M, frisur: 'locken', haar: 0x2a1a14, haut: 0x6b412a, augen: 0x3b2414, bart: true, mantel: 0x3f6652 }),
];

export const HAUTTOENE = [0xf6d6bd, 0xe6b894, 0xd9a27c, 0xc68e63, 0xa86f48, 0x8a5637, 0x6b412a, 0x4a2c1e];
export const HAARFARBEN = [0x1f1b22, 0x3a1f18, 0x5a2f22, 0x8a5a34, 0xc9a25e, 0xe8d3a0, 0xb5562b, 0x9a9aa4, 0x3f8f8a, 0x7a5cc0, 0xd06a9a, 0x3c63b8];
export const MANTELFARBEN = [0x4a4478, 0x2f4a6e, 0x3f6652, 0x7a3b4e, 0x5a4a3a, 0x3a3a44, 0x8a7a66, 0x6a4a86];
export const UMHANGFARBEN = [0x2f2a5c, 0x1f2a3e, 0x24402f, 0x5a2030, 0x2a2228, 0x54406e, 0x6e5a34, 0xcfc6b4];
export const AUGENFARBEN = [0x5b3a1e, 0x35605a, 0x4a6fa5, 0x4c7a4a, 0x7a5cc0, 0xb0782f];
