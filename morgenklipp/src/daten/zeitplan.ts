export type Fach = 'klang' | 'traenke' | 'runen' | 'sterne' | 'pflanzen';
export const FAECHER: Record<Fach, { name: string; lehrkraft: string; zauber: string; erklaerung: string }> = {
  klang: { name: 'Klanglehre', lehrkraft: 'hallgrim', zauber: 'tanzklang', erklaerung: 'Triff die Töne, wenn sie die Linie erreichen.' },
  traenke: { name: 'Trankkunst', lehrkraft: 'brauwasser', zauber: 'farbklang', erklaerung: 'Gib die Zutaten in der richtigen Reihenfolge hinein und halte die Hitze im grünen Bereich.' },
  runen: { name: 'Runenkunde', lehrkraft: 'runge', zauber: 'schrumpfklang', erklaerung: 'Merke dir, in welcher Reihenfolge die Runen klingen, und wiederhole sie.' },
  sterne: { name: 'Sternkunde', lehrkraft: 'abendroth', zauber: 'echoklang', erklaerung: 'Präge dir das Sternbild ein und verbinde danach die Sterne in derselben Reihenfolge.' },
  pflanzen: { name: 'Pflanzenkunde', lehrkraft: 'gruenspecht', zauber: 'wuchsklang', erklaerung: 'Gib jeder Pflanze, was sie gerade braucht, bevor sie welkt.' },
};
export const FACHLISTE = Object.keys(FAECHER) as Fach[];

/** Zwei Fächer am Tag, nach fünf Tagen beginnt es von vorn. */
const STUNDENPLAN: [Fach, Fach][] = [['klang', 'traenke'], ['runen', 'pflanzen'], ['sterne', 'klang'], ['traenke', 'runen'], ['pflanzen', 'sterne']];
export const faecherAm = (tag: number): [Fach, Fach] => STUNDENPLAN[(tag - 1) % STUNDENPLAN.length];

export type Phase = 'nacht' | 'aufstehen' | 'fruehstueck' | 'stunde1' | 'pause' | 'stunde2' | 'freizeit' | 'abendessen' | 'abend';
export const ZEITPLAN: { ab: number; phase: Phase; name: string }[] = [
  { ab: 0, phase: 'nacht', name: 'Nachtruhe' },
  { ab: 6 * 60, phase: 'aufstehen', name: 'Aufstehen' },
  { ab: 7 * 60, phase: 'fruehstueck', name: 'Frühstück' },
  { ab: 9 * 60, phase: 'stunde1', name: '1. Stunde' },
  { ab: 11 * 60, phase: 'pause', name: 'Pause' },
  { ab: 11 * 60 + 30, phase: 'stunde2', name: '2. Stunde' },
  { ab: 13 * 60 + 30, phase: 'freizeit', name: 'Freizeit' },
  { ab: 18 * 60, phase: 'abendessen', name: 'Abendessen' },
  { ab: 20 * 60, phase: 'abend', name: 'Abend' },
  { ab: 22 * 60, phase: 'nacht', name: 'Nachtruhe' },
];
export const phaseUm = (minute: number) => [...ZEITPLAN].reverse().find((z) => minute >= z.ab)!;
export const NACHTRUHE_AB = 22 * 60;
export const NACHTRUHE_BIS = 6 * 60;
export const istNachtruhe = (minute: number) => minute >= NACHTRUHE_AB || minute < NACHTRUHE_BIS;
export const AUFSTEHZEIT = 6 * 60 + 45;
export const WOCHENTAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const uhrzeit = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m / 10) * 10 % 60).padStart(2, '0')}`;
