export type WertName = 'laune' | 'gesundheit' | 'wissen' | 'ausstrahlung' | 'magie' | 'ruf' | 'geld'
export type Werte = Record<WertName, number>
export type Geschlecht = 'w' | 'm' | 'n'
export type Orientierung = 'frauen' | 'maenner' | 'alle' | 'niemand'
export type WgId = 'dachboden' | 'kesselraum' | 'glashaus' | 'leuchtturm'
export type HerkunftId = 'salzruh' | 'hochkar' | 'unterwind' | 'ebene' | 'wanderzirkel'
export type FachId = 'wolkenkunde' | 'glaslehre' | 'blitzphysik' | 'windfuehrung' | 'nebelrecht' | 'tiefenkunde'
export type LehrId = 'odile' | 'vossberg' | 'karadag' | 'zwirner' | 'nkemelu' | 'muckenfuss' | 'brandvik'
export type JobId = 'glas' | 'kneipe' | 'drachen' | 'schmuggel'
export type WetterId = 'klar' | 'nebel' | 'regen' | 'gewitter' | 'schnee' | 'sturm' | 'nordlicht'
export type Phase = 0 | 1 | 2
export type AmtId = 'wg' | 'rat'

/** Zusatzdaten, mit denen ein Ereignis geöffnet wird (z. B. welche Figur beteiligt ist). */
export interface Kontext {
  figur?: string
  fach?: FachId
  runde?: number
  punkte?: number
  gegnerPunkte?: number
  gegner?: string
  variante?: number
  ort?: string
}

export interface Ausgang {
  text: string | ((s: Spiel, k: Kontext) => string)
  werte?: Partial<Werte>
  /** Nähe zur Figur des Ereignisses */
  naehe?: number
  /** Romantik zur Figur des Ereignisses */
  romantik?: number
  /** Nähe zu festen Figuren */
  bez?: Record<string, number>
  gunst?: Partial<Record<LehrId, number>>
  lern?: number
  training?: number
  verwarnung?: number
  merke?: Record<string, number>
  /** Spätere Folge: Ereignis nach [min, max] Tagen */
  spaeter?: { id: string; tage: [number, number] }
  wirkung?: (s: Spiel, k: Kontext) => void
}

export type ProbeWert = WertName | 'training' | 'naehe' | 'lernstand'

export interface Option {
  text: string | ((s: Spiel, k: Kontext) => string)
  braucht?: (s: Spiel, k: Kontext) => boolean
  zauber?: string
  probe?: [ProbeWert, number]
  ergebnis: Ausgang
  daneben?: Ausgang
}

export type FigurWahl = 'freund' | 'rivale' | 'mitbewohner' | 'partner' | 'bekannt'

export interface Ereignis {
  id: string
  titel: string
  text: string | ((s: Spiel, k: Kontext) => string)
  /** Bei welchen Tätigkeiten das Ereignis auftreten kann. Leer: nur durch Kalender oder als Folge. */
  bei?: string[]
  wenn?: (s: Spiel) => boolean
  gewicht?: number
  einmalig?: boolean
  /** Tage, bis das Ereignis wieder auftreten darf (Standard 200) */
  pause?: number
  figur?: FigurWahl | (string & {})
  optionen: Option[]
}

export interface KiOption {
  text: string
  ergebnis: string
  werte: Partial<Werte>
  naehe: number
}
export interface KiEreignis {
  titel: string
  text: string
  figur: string
  optionen: KiOption[]
}

export interface Aenderung { name: string; delta: number }
export interface Wartend { id: string; k: Kontext }

export type KiAuftrag =
  | { art: 'ereignis'; taetigkeit: string }
  | { art: 'frei'; eingabe: string }

export type Aktuell =
  | { art: 'ereignis'; id: string; k: Kontext }
  | { art: 'ki'; ereignis: KiEreignis }
  | { art: 'kiLaedt'; auftrag: KiAuftrag; ersatz: Wartend; nr: number }
  | { art: 'ergebnis'; titel: string; text: string; aenderungen: Aenderung[]; gelungen?: boolean; figur?: string; ki?: boolean }
  | { art: 'zeitraffer'; tage: number; text: string[]; aenderungen: Aenderung[]; grund: string }

export interface Beziehung { naehe: number; romantik: number; zuletzt: number }
export interface Nachricht { von: 'ich' | 'andere'; text: string }
export interface Zeugnis { semester: number; noten: { fach: FachId; note: number }[]; schnitt: number }
export interface KartenBericht { titel: string; text: string; aenderungen: Aenderung[] }

export interface Spiel {
  version: 1
  name: string
  geschlecht: Geschlecht
  orientierung: Orientierung
  herkunft: HerkunftId
  wg: WgId
  tag: number
  phase: Phase | 3
  karten: (KartenBericht | null)[]
  wetter: WetterId
  werte: Werte
  lernstand: Partial<Record<FachId, number>>
  zeugnisse: Zeugnis[]
  probezeit: number
  beziehungen: Record<string, Beziehung>
  gunst: Record<LehrId, number>
  merker: Record<string, number>
  geplant: { tag: number; id: string; k: Kontext }[]
  gesehen: Record<string, number>
  warteschlange: Wartend[]
  aktuell: Aktuell | null
  chronik: { tag: number; text: string }[]
  verwarnungen: number
  job: JobId | null
  schichten: Record<JobId, number>
  blitz: { training: number; angemeldet: boolean; kader: boolean; stamm: boolean; kapitaen: boolean; siege: number; niederlagen: number; pokale: number }
  amt: AmtId | null
  amtZuletzt: number
  odile: { offen: boolean; kapitel: number; stunden: number }
  zauber: string[]
  zauberFortschritt: number
  dinge: Record<string, number>
  partner: string | null
  aufwind: { angesehen: string[]; matches: string[]; wischTag: number; wische: number; chats: Record<string, Nachricht[]>; chatTag: Record<string, number>; offen: Record<string, KiEreignis | null> }
  ende: null | 'abschluss' | 'rauswurf'
  kiNr: number
}
