import { bodyFatPct, weightKg } from './body.ts';
import { clock, type Character } from './state.ts';

/** Zeitliche Entwicklung des Charakters. Reine Zustandsänderung, kein DOM, kein 3D. */
const clamp = (x: number, a = 0, b = 100) => Math.min(b, Math.max(a, x));
const KCAL_FAT = 7700, KCAL_LEAN = 1800;
/** Obergrenze für einen Rechenschritt, damit lange Sprünge genauso rechnen wie Echtzeit */
const STEP = 10;

/** Grundumsatz pro Tag nach Katch-McArdle; berücksichtigt die Körperzusammensetzung */
export const bmr = (c: Character) => 370 + 21.6 * c.leanKg + 2.2 * c.fatKg;
export interface Activity { met: number; strength: number }
export const IDLE: Activity = { met: 1.35, strength: 0 };
export type SimEvent = 'passedOut' | 'wokeUp' | 'sober' | 'starving' | 'hungry' | 'thirsty' | 'exhausted' | 'healed' | 'fellAsleep';

function applyEnergy(c: Character, kcal: number, strength: number) {
  const k = c.settings.metabolism;
  if (kcal >= 0) {
    // Überschuss: überwiegend Fett, mit Krafttraining mehr Magermasse
    const p = Math.min(0.55, 0.12 + strength * 0.4 + c.training * 0.25);
    c.fatKg += ((kcal * (1 - p)) / KCAL_FAT) * k; c.leanKg += ((kcal * p) / KCAL_LEAN) * 0.35 * k;
  } else {
    // Defizit: je weniger Fett, desto mehr Muskelabbau (Forbes); Training schützt
    const fatShare = Math.min(0.97, c.fatKg / (c.fatKg + 5 * (1 - 0.6 * c.training)));
    const f = (-kcal * fatShare * k) / KCAL_FAT, l = (-kcal * (1 - fatShare) * k) / KCAL_LEAN;
    c.fatKg = Math.max(2, c.fatKg - f); c.leanKg = Math.max(26, c.leanKg - l * 0.6);
  }
}

export function advance(c: Character, minutes: number, act: Activity = IDLE): SimEvent[] {
  const ev = new Set<SimEvent>();
  for (let left = minutes; left > 1e-9; ) {
    const dt = Math.min(STEP, left), h = dt / 60, v = c.vitals; left -= dt; c.minutes += dt;
    const asleep = c.condition !== 'awake', met = asleep ? 0.95 : act.met;
    // --- Energiehaushalt: Verdauung liefert, Umsatz verbraucht
    const digest = Math.min(v.kcalPending, 330 * h + v.kcalPending * 0.12 * h); v.kcalPending -= digest;
    const burn = (bmr(c) / 24) * met * h; applyEnergy(c, digest - burn, act.strength);
    const before = { sat: v.satiety, hyd: v.hydration, en: v.energy, bac: v.bac };
    v.satiety = clamp(v.satiety - (asleep ? 3 : 6.2 + (met - 1.35) * 2.5) * h); v.hydration = clamp(v.hydration - (asleep ? 3 : 6.5 + (met - 1.35) * 4 + v.bac * 2) * h);
    // --- Alkohol: Aufnahme aus dem Magen, Abbau ca. 0,15 ‰/h (Widmark, r = 0,55–0,68)
    const r = 0.68 - bodyFatPct(c) * 0.003, absorb = v.alcoholStomach * (1 - Math.exp(-dt / (18 + v.satiety * 0.35)));
    v.alcoholStomach -= absorb; if (v.alcoholStomach < 0.05) v.alcoholStomach = 0; v.bac = Math.max(0, v.bac + absorb / (weightKg(c) * Math.max(0.3, r)) - 0.15 * h);
    // --- Schlaf, Energie, Stimmung
    if (asleep) { v.energy = clamp(v.energy + (c.condition === 'asleep' ? 11.5 : 6) * h); v.stress = clamp(v.stress - 5 * h); }
    else v.energy = clamp(v.energy - (4.2 + (met - 1.35) * (5.5 - v.fitness * 0.035) + v.bac * 1.5) * h);
    v.hygiene = clamp(v.hygiene - (1.6 + (met > 3 ? 14 : 0)) * h);
    const need = (v.satiety < 25 ? 1 : 0) + (v.hydration < 25 ? 1 : 0) + (v.energy < 20 ? 1 : 0) + (v.health < 50 ? 1 : 0);
    v.mood = clamp(v.mood + ((62 - v.stress * 0.25 - need * 14 - v.mood) * 0.05 + (v.bac > 0.2 && v.bac < 1.2 ? 3 : v.bac > 2 ? -4 : 0)) * h); v.stress = clamp(v.stress + (need * 2.2 - 0.6) * h);
    const heal = c.healing.length ? 0.4 : 1;
    v.health = clamp(v.health + (0.5 * heal * (v.satiety > 15 && v.hydration > 15 ? 1 : 0) - (v.satiety < 3 ? 2 : 0) - (v.hydration < 3 ? 4 : 0) - Math.max(0, v.bac - 2.5) * 3) * h);
    // --- Fitness: baut sich ohne Training langsam ab
    c.training = Math.max(0, c.training - 0.0035 * h); v.fitness = clamp(v.fitness - 0.02 * h * (v.fitness / 40));
    // --- Heilung
    for (const x of c.healing) x.hoursLeft -= h; const n = c.healing.length; c.healing = c.healing.filter((x) => x.hoursLeft > 0); if (c.healing.length < n) ev.add('healed');
    // --- Zustandswechsel
    if (c.condition === 'awake') {
      if (v.bac >= 2.9 || (v.energy <= 0.5 && v.health < 40)) { c.condition = 'unconscious'; ev.add('passedOut'); log(c, 'ereignis', v.bac >= 2.9 ? `Bewusstlos nach zu viel Alkohol (${v.bac.toFixed(1)} ‰)` : 'Vor Erschöpfung zusammengebrochen'); }
      else if (v.energy <= 0.5) { c.condition = 'asleep'; ev.add('fellAsleep'); }
    } else if (c.condition === 'unconscious' ? v.bac < 1.9 && v.energy > 12 : v.energy >= 99) { c.condition = 'awake'; ev.add('wokeUp'); }
    if (before.sat >= 25 && v.satiety < 25) ev.add('hungry'); if (before.sat >= 5 && v.satiety < 5) ev.add('starving'); if (before.hyd >= 25 && v.hydration < 25) ev.add('thirsty');
    if (before.en >= 15 && v.energy < 15) ev.add('exhausted'); if (before.bac >= 0.15 && v.bac < 0.15) ev.add('sober');
    track(c);
  }
  return [...ev];
}
export function log(c: Character, kind: Character['log'][number]['kind'], text: string) { c.log.push({ t: c.minutes, kind, text }); if (c.log.length > 400) c.log.splice(0, c.log.length - 400); }
function track(c: Character) {
  const w = weightKg(c), day = clock(c.minutes).day, last = c.history.at(-1);
  if (!last || last.day !== day) { c.history.push({ day, weight: w, fatPct: bodyFatPct(c) }); if (c.history.length > 1000) c.history.shift(); } else { last.weight = w; last.fatPct = bodyFatPct(c); }
  const d = w - c.lastWeightLog; if (Math.abs(d) >= Math.max(1, c.lastWeightLog * 0.02)) { log(c, 'gewicht', `${d > 0 ? 'Zugenommen' : 'Abgenommen'}: ${c.lastWeightLog.toFixed(1)} → ${w.toFixed(1)} kg`); c.lastWeightLog = w; }
}

/** 0 nüchtern … 1 kurz vor der Bewusstlosigkeit */
export const drunkenness = (bac: number) => clamp((bac - 0.15) / 2.4, 0, 1);
export function drunkText(bac: number) { return bac < 0.15 ? 'nüchtern' : bac < 0.5 ? 'leicht angeheitert' : bac < 1 ? 'angetrunken' : bac < 1.7 ? 'betrunken' : bac < 2.4 ? 'stark betrunken' : 'extrem betrunken'; }
/** Verschleift Sprache je nach Pegel – nur für die Sprachausgabe bzw. den Offline-Modus */
export function slur(text: string, d: number, rnd = Math.random) {
  if (d < 0.2) return text;
  return text.split(' ').map((w) => {
    if (rnd() < d * 0.5) w = w.replace(/s(?=[a-zäöü])/gi, (m) => m + 'ch').replace(/ein/g, "'n").replace(/ich\b/g, 'ich').replace(/([aeiouäöü])(?=[^aeiouäöü]*$)/i, '$1$1');
    if (rnd() < d * 0.12) w += '… *hicks*'; return w;
  }).join(' ');
}
