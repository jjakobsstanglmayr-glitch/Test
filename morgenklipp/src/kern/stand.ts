import type { Wohngemeinschaft } from '../daten/farben';
import type { Fach } from '../daten/zeitplan';
import type { Zauberart } from '../daten/zauber';
import { STANDARDAUSSEHEN, type Aussehen } from '../figur/aussehen';

export interface Queststand { schritt: number; genommen: number[]; fertig: boolean }
/** Alles, was über den Spielverlauf gespeichert wird. */
export interface Stand {
  version: 2;
  name: string; wg: Wohngemeinschaft; aussehen: Aussehen;
  tag: number; minute: number;
  punkte: number; muenzen: number;
  /** Sichtbare Körperfülle und wohin sie sich entwickelt */
  fuelle: number; fuelleZiel: number; gegessen: number; gelaufen: number;
  /** 0 ausgeschlafen bis 1 völlig übermüdet */
  muede: number; geschlafen: boolean;
  zauber: Zauberart[]; gewaehlt: Zauberart;
  freundschaft: Record<string, number>;
  /** Was passiert ist: Figuren und Aufgaben fragen das ab. Wert ist der Tag. */
  merker: Record<string, number>;
  tasche: Record<string, number>;
  quests: Record<string, Queststand>;
  faecher: Partial<Record<Fach, number>>;
  heute: { gesprochen: string[]; geschenkt: string[]; gesammelt: string[]; unterricht: Fach[]; date: boolean };
  dates: Record<string, number>; partner?: string;
}
export const FUELLE_MIN = -0.6;
export const FUELLE_MAX = 3;
const SCHLUESSEL = 'morgenklipp.stand';

export function neuerStand(name: string, wg: Wohngemeinschaft, aussehen: Aussehen): Stand {
  return {
    version: 2, name, wg, aussehen, tag: 1, minute: 7 * 60 + 20, punkte: 0, muenzen: 20, fuelle: 0, fuelleZiel: 0, gegessen: 0, gelaufen: 0,
    muede: 0, geschlafen: false, zauber: ['lichtklang', 'schwebeklang'], gewaehlt: 'lichtklang', freundschaft: {}, merker: {}, tasche: {},
    quests: { grundton: { schritt: 0, genommen: [], fertig: false } }, faecher: {}, heute: neuerTag(), dates: {},
  };
}
export const neuerTag = (): Stand['heute'] => ({ gesprochen: [], geschenkt: [], gesammelt: [], unterricht: [], date: false });

export function speichereStand(s: Stand): boolean {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

/** Ergänzt fehlende Felder, damit ältere Stände nach Erweiterungen weiterlaufen. */
export function pruefeStand(roh: unknown): Stand | undefined {
  const s = roh as Partial<Stand> | null;
  if (!s || s.version !== 2 || typeof s.name !== 'string' || !s.wg || !['gezeiten', 'glut', 'wurzel'].includes(s.wg)) return undefined;
  const leer = neuerStand(s.name, s.wg, { ...STANDARDAUSSEHEN, ...s.aussehen });
  const voll = { ...leer, ...s, aussehen: leer.aussehen, heute: { ...leer.heute, ...s.heute } } as Stand;
  for (const k of ['tag', 'minute', 'punkte', 'muenzen', 'fuelle', 'fuelleZiel', 'gegessen', 'gelaufen', 'muede'] as const) {
    if (!Number.isFinite(voll[k])) voll[k] = leer[k];
  }
  return voll;
}

export function ladeStand(): Stand | undefined {
  try {
    return pruefeStand(JSON.parse(localStorage.getItem(SCHLUESSEL) ?? 'null'));
  } catch {
    return undefined;
  }
}

/** Neue Zielform nach einem Tag aus Essen, Grundbedarf und Bewegung. */
export function naechsteFuelle(ziel: number, gegessen: number, gelaufen: number, bedarf: number): number {
  const bilanz = gegessen - bedarf - (gelaufen / 1000) * 2;
  const wandel = Math.max(-0.22, Math.min(0.35, bilanz * 0.035));
  return Math.max(FUELLE_MIN, Math.min(FUELLE_MAX, ziel + wandel));
}
