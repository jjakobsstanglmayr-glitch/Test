export const TAGE_MONAT = 28
export const MONATE = ['Nebelmond', 'Reifmond', 'Sturmmond', 'Frostmond', 'Stillmond', 'Taumond', 'Windmond', 'Hagelmond', 'Glutmond', 'Blaumond']
export const WOCHENTAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
export const PHASEN = ['Morgen', 'Nachmittag', 'Nacht']
export const TAGE_JAHR = TAGE_MONAT * MONATE.length
export const LETZTER_TAG = 6 * TAGE_JAHR + 9 * TAGE_MONAT

export interface Datum {
  jahr: number; monat: number; tag: number; wochentag: number
  semester: number; ferien: boolean; pruefungen: boolean; vorlesung: boolean
}
export function datum(tag: number): Datum {
  const jahr = Math.floor(tag / TAGE_JAHR) + 1
  const imJahr = tag % TAGE_JAHR
  const monat = Math.floor(imJahr / TAGE_MONAT)
  const t = (imJahr % TAGE_MONAT) + 1
  const wochentag = tag % 7
  const ferien = monat === 4 || monat === 9
  const pruefungen = (monat === 3 || monat === 8) && t >= 22
  return { jahr, monat, tag: t, wochentag, semester: (jahr - 1) * 2 + (monat < 5 ? 1 : 2), ferien, pruefungen, vorlesung: !ferien && !pruefungen && wochentag < 5 }
}
export const datumText = (tag: number) => { const d = datum(tag); return `${WOCHENTAGE[d.wochentag]}, ${d.tag}. ${MONATE[d.monat]}` }
export const kurzDatum = (tag: number) => { const d = datum(tag); return `${d.tag}. ${MONATE[d.monat]}, Jahr ${d.jahr}` }
