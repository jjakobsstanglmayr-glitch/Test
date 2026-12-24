import type { BodyInput } from './body.ts';
import { DEFAULT_LOOK, type Look } from './look.ts';
import type { Shape } from './params.ts';

export const SAVE_VERSION = 1;
export interface Personality { openness: number; warmth: number; humor: number; temper: number; confidence: number; discipline: number; about: string }
export interface Vitals {
  /** 0–100 */
  satiety: number; hydration: number; energy: number; fitness: number; mood: number; health: number; stress: number; hygiene: number;
  /** Alkohol im Magen (g) und im Blut (‰) */
  alcoholStomach: number; bac: number;
  /** noch nicht verdaute Energie (kcal) */
  kcalPending: number;
}
export type Condition = 'awake' | 'asleep' | 'unconscious';
export interface Healing { id: string; label: string; area: Area; hoursLeft: number; total: number; swelling: Shape }
export type Area = 'brust' | 'po' | 'bauch' | 'gesicht' | 'nase' | 'lippen' | 'arme' | 'beine' | 'haut' | 'sonstiges';
export interface Memory { t: number; text: string; importance: number }
export interface LogEntry { t: number; kind: 'gewicht' | 'eingriff' | 'aussehen' | 'ereignis'; text: string }
export interface ChatMsg { id: string; role: 'user' | 'char' | 'event'; text: string; t: number; real: number; emo?: string }
export interface Character {
  v: number; name: string; ageYears: number; heightCm: number; heritage: BodyInput['heritage'];
  fatKg: number; leanKg: number; shape: Shape; look: Look; personality: Personality; vitals: Vitals;
  condition: Condition; healing: Healing[]; training: number;
  relationship: { affection: number; trust: number; familiarity: number };
  memories: Memory[]; log: LogEntry[]; chat: ChatMsg[]; summary: string; summarizedUpTo: number;
  /** Spielzeit in Minuten seit Tag 1, 00:00 */
  minutes: number; start: { weightKg: number; minutes: number }; lastWeightLog: number;
  history: { day: number; weight: number; fatPct: number }[];
  /** Zeitpunkt der letzten Speicherung (ms), entscheidet zwischen Browser- und Kontostand */
  savedAt?: number;
  settings: { metabolism: number; timeScale: number; voice: boolean; proactive: boolean };
}

export const DEFAULT_SHAPE: Shape = {
  proportions: 0.6, eyeSize: 0.35, lipFullUpper: 0.15, lipFullLower: 0.1, jawWidth: -0.6, chinWidth: -0.3, noseWidth: -0.5, noseTip: 0.35, noseVolume: -0.3, browHeight: 0.35, browDepth: -0.6, cheekBones: 0.35,
  mouthCorners: 0.3, browAngle: 0.8, face_oval: 0.3, eyeOuter: 0.35, shoulderWidth: -0.6, waist: -0.5, neckWidth: -0.3, breastSize: 0.35, breastFirmness: 0.3, hipWidth: 0.25, buttSize: 0.3,
};
export function newCharacter(over: Partial<Character> = {}): Character {
  const c: Character = {
    v: SAVE_VERSION, name: 'Mia', ageYears: 26, heightCm: 168, heritage: { european: 1, asian: 0, african: 0 }, fatKg: 15.5, leanKg: 43.5, shape: { ...DEFAULT_SHAPE }, look: { ...DEFAULT_LOOK },
    personality: { openness: 65, warmth: 70, humor: 65, temper: 40, confidence: 60, discipline: 45, about: '' },
    vitals: { satiety: 70, hydration: 75, energy: 85, fitness: 40, mood: 70, health: 95, stress: 20, hygiene: 90, alcoholStomach: 0, bac: 0, kcalPending: 300 },
    condition: 'awake', healing: [], training: 0, relationship: { affection: 40, trust: 40, familiarity: 5 }, memories: [], log: [], chat: [], summary: '', summarizedUpTo: 0,
    minutes: 10 * 60, start: { weightKg: 0, minutes: 600 }, lastWeightLog: 0, history: [], settings: { metabolism: 3, timeScale: 1, voice: false, proactive: true }, ...over,
  };
  c.ageYears = Math.max(18, c.ageYears); c.start = { weightKg: c.fatKg + c.leanKg, minutes: c.minutes }; c.lastWeightLog = c.start.weightKg;
  return c;
}
export const bodyOf = (c: Character): BodyInput => {
  // Schwellungen nach Eingriffen klingen mit der Heilung ab
  const shape = { ...c.shape };
  for (const h of c.healing) { const k = Math.max(0, h.hoursLeft / h.total); for (const p in h.swelling) shape[p] = (shape[p] ?? 0) + h.swelling[p] * k; }
  return { ageYears: c.ageYears, heritage: c.heritage, heightCm: c.heightCm, leanKg: c.leanKg, fatKg: c.fatKg, shape };
};
export const clock = (min: number) => { const d = Math.floor(min / 1440) + 1, m = Math.floor(min % 1440); return { day: d, hour: m / 60, text: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }; };
/** Prüft und repariert geladene Spielstände (unbekannte/fehlende Felder werden aus den Vorgaben ergänzt) */
export function migrate(raw: unknown): Character | null {
  if (!raw || typeof raw !== 'object') return null; const r = raw as Partial<Character>, d = newCharacter();
  if (typeof r.name !== 'string' || !Number.isFinite(r.fatKg) || !Number.isFinite(r.leanKg)) return null;
  const c: Character = { ...d, ...r, v: SAVE_VERSION, look: { ...d.look, ...r.look }, vitals: { ...d.vitals, ...r.vitals }, personality: { ...d.personality, ...r.personality }, relationship: { ...d.relationship, ...r.relationship }, settings: { ...d.settings, ...r.settings }, heritage: { ...d.heritage, ...r.heritage }, shape: { ...(r.shape ?? d.shape) } } as Character;
  c.ageYears = Math.max(18, Number(c.ageYears) || 26); c.fatKg = Math.max(2, c.fatKg); c.leanKg = Math.max(20, c.leanKg);
  for (const k of Object.keys(c.vitals) as (keyof Vitals)[]) if (!Number.isFinite(c.vitals[k])) c.vitals[k] = d.vitals[k];
  for (const k in c.shape) if (!Number.isFinite(c.shape[k])) delete c.shape[k];
  for (const k of ['healing', 'memories', 'log', 'chat', 'history'] as const) if (!Array.isArray(c[k])) (c[k] as unknown[]) = [];
  return c;
}
