import { NPCS, type NpcDaten } from '../daten/npcs';
import { FAECHER, faecherAm, phaseUm, type Fach } from '../daten/zeitplan';

const STUDIERENDE = NPCS.filter((n) => n.rolle === 'studium');
const nummerInWg = (n: NpcDaten) => STUDIERENDE.filter((s) => s.wg === n.wg).indexOf(n) + 1;
const PLAETZE_JE_FACH: Record<Fach, number> = { klang: 8, traenke: 8, runen: 8, sterne: 6, pflanzen: 6 };

/** Verteilt die Studierenden auf die beiden Fächer des Tages, morgens und mittags getauscht. */
export function unterrichtVon(n: NpcDaten, tag: number, stunde: 1 | 2): string | undefined {
  const i = STUDIERENDE.indexOf(n);
  const [a, b] = faecherAm(tag);
  const fach = (i + stunde) % 2 ? a : b;
  const platz = Math.floor(i / 2) + 1;
  return platz <= PLAETZE_JE_FACH[fach] ? `${fach}.schueler${platz}` : undefined;
}

/** Wo sich eine Figur zu dieser Zeit aufhalten soll. */
export function planVon(n: NpcDaten, tag: number, minute: number): string {
  const { phase } = phaseUm(minute);
  const i = NPCS.indexOf(n);
  if (n.rolle === 'studium') {
    const gem = `gem_${n.wg}`;
    const nr = nummerInWg(n);
    switch (phase) {
      case 'nacht': return `${gem}.bett${nr}`;
      case 'aufstehen': return minute < 6 * 60 + 25 ? `${gem}.bett${nr}` : `${gem}.sofa${nr}`;
      case 'fruehstueck': return `saal.${i * 5 + 1}`;
      case 'stunde1': return unterrichtVon(n, tag, 1) ?? `${gem}.sofa${nr}`;
      case 'pause': return n.frei[(tag + 1) % n.frei.length];
      case 'stunde2': return unterrichtVon(n, tag, 2) ?? `${gem}.sofa${nr}`;
      case 'freizeit': return n.frei[(tag + Math.floor((minute - 13.5 * 60) / 90)) % n.frei.length];
      case 'abendessen': return `saal.${i * 5 + 1}`;
      case 'abend': return minute < 21 * 60 && i % 2 ? n.frei[tag % n.frei.length] : `${gem}.sofa${nr}`;
    }
  }
  if (n.rolle === 'lehre') {
    if (phase === 'stunde1' || phase === 'stunde2') {
      const fach = faecherAm(tag).find((f) => FAECHER[f].lehrkraft === n.id);
      if (fach) return `${fach}.lehre`;
    }
  }
  if (n.isstImSaal && (phase === 'fruehstueck' ? minute < 8 * 60 + 10 : phase === 'abendessen' && minute < 19 * 60 + 10)) return `saal.${i * 5 + 1}`;
  if (phase === 'nacht' && n.schlaf) return n.schlaf;
  return n.arbeit!;
}

/** Nachts gehen diese Figuren Patrouille. */
export const PATROUILLEN: Record<string, string[]> = {
  knarr: ['gangM', 'gangO', 'saalNN', 'saalM', 'hofSaal', 'hofO', 'hofN', 'gangM', 'gangW'],
  runge: ['turmhalle', 'wohnflur', 'schlaftreppe:b', 'wohnflur', 'turmhalle', 'bibliothek', 'turmhalle', 'gangM', 'gangW', 'gangM'],
};
