import { STANDARD_OPTIONEN, type Optionen } from '../daten/optionen';

const SCHLUESSEL = 'morgenklipp.optionen';
const VERSION = 1;

/** Liest gespeicherte Optionen. Fehlende oder falsche Werte fallen auf den Standard zurück. */
export function ladeOptionen(): Optionen {
  const optionen = { ...STANDARD_OPTIONEN };
  try {
    const roh = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? 'null');
    if (roh?.version !== VERSION || typeof roh.werte !== 'object') return optionen;
    for (const k of Object.keys(optionen) as (keyof Optionen)[]) {
      if (typeof roh.werte?.[k] === typeof optionen[k]) Object.assign(optionen, { [k]: roh.werte[k] });
    }
  } catch {
    // Privater Modus oder beschädigte Daten: mit Standardwerten weiterspielen.
  }
  return optionen;
}

export function speichereOptionen(werte: Optionen): void {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify({ version: VERSION, werte }));
  } catch {
    // Speichern ist hier nicht möglich, das Spiel läuft trotzdem.
  }
}
