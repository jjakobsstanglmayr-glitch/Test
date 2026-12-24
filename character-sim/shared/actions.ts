import { z } from 'zod';
import { weightKg } from './body.ts';
import { HAIR_STYLES, OUTFITS, SHOES } from './look.ts';
import { PARAM_BY_ID, PARAMS } from './params.ts';
import { advance, log, type SimEvent } from './simulation.ts';
import type { Area, Character } from './state.ts';

/**
 * Das Aktionssystem ist die einzige Stelle, die den Charakter verändert – KI-Werkzeuge, Offline-Parser
 * und Schaltflächen der Oberfläche benutzen alle dieselben Aktionen.
 */
const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as [T, ...T[]];
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const BODY_IDS = PARAMS.map((p) => p.id) as [string, ...string[]];
export const EMOTES = ['wave', 'shrug', 'nod', 'shake', 'laugh', 'cry', 'shy', 'angry', 'surprised', 'hug', 'think', 'dance', 'stretch', 'handOnHip', 'lookBody', 'turn'] as const;

export const ACTIONS = {
  eat: { desc: 'Etwas essen. Jedes beliebige Lebensmittel; schätze die Gesamtkalorien realistisch für die ganze Menge.',
    schema: z.object({ food: z.string().describe('Name auf Deutsch, z. B. "Pizza Salami"'), kcal: z.number().min(0).max(20000).describe('Kalorien insgesamt'), amount: z.string().optional().describe('z. B. "2 Stück"'), look: z.enum(['pizza', 'burger', 'sweet', 'icecream', 'apple', 'bowl', 'bread']).describe('am ehesten passendes Requisit') }) },
  drink: { desc: 'Etwas trinken. Alkohol in Gramm reinem Alkohol angeben (Bier 0,5 l ≈ 20, Wein 0,2 l ≈ 19, Cocktail ≈ 25, Shot ≈ 6,5), sonst 0.',
    schema: z.object({ drink: z.string(), ml: z.number().min(0).max(5000), kcal: z.number().min(0).max(5000), alcohol_grams: z.number().min(0).max(300), look: z.enum(['glass', 'wine', 'bottle', 'mug', 'cup']), color: hex.describe('Farbe des Getränks') }) },
  exercise: { desc: 'Sport machen oder ins Fitnessstudio gehen.',
    schema: z.object({ kind: z.enum(['laufen', 'krafttraining', 'kniebeugen', 'hampelmann', 'yoga', 'tanzen']), minutes: z.number().min(1).max(600), intensity: z.number().min(0.2).max(1).describe('0.2 locker … 1 Vollgas') }) },
  rest: { desc: 'Schlafen, hinsetzen/entspannen, duschen, aufstehen oder aufwachen.',
    schema: z.object({ kind: z.enum(['schlafen', 'entspannen', 'duschen', 'aufstehen']), hours: z.number().min(0).max(24).describe('Dauer; bei aufstehen 0') }) },
  procedure: { desc: 'Schönheitsoperation oder kosmetischer Eingriff. Verändert Körperparameter dauerhaft. Änderungen sind relativ: 0.3 dezent, 0.8 deutlich, 1.5 sehr groß, darüber extrem; negativ = kleiner/schmaler. Mehrere Parameter gleichzeitig möglich.',
    schema: z.object({ name: z.string().describe('z. B. "Brustvergrößerung"'), area: z.enum(['brust', 'po', 'bauch', 'gesicht', 'nase', 'lippen', 'arme', 'beine', 'haut', 'sonstiges']), changes: z.array(z.object({ param: z.enum(BODY_IDS), delta: z.number() })).describe('leer lassen bei reiner Fettabsaugung'), remove_fat_kg: z.number().min(0).max(100).describe('abgesaugtes Fett, sonst 0') }) },
  style: { desc: 'Frisur, Haarfarbe, Make-up, Augenfarbe (Linsen), Kleidung oder Schuhe ändern. Nur die Felder angeben, die sich ändern.',
    schema: z.object({ hair: z.enum(keys(HAIR_STYLES)).optional(), hairLength: z.number().min(0.05).max(3).optional().describe('1 = Originallänge'), hairColor: hex.optional(), hairTips: z.number().min(0).max(1).optional(), hairTipColor: hex.optional(), eyeColor: hex.optional(), lipstick: z.number().min(0).max(1).optional(), lipColor: hex.optional(), eyeshadow: z.number().min(0).max(1).optional(), eyeshadowColor: hex.optional(), nailColor: hex.optional(), outfit: z.enum(keys(OUTFITS)).optional(), topColor: hex.optional(), bottomColor: hex.optional(), shoes: z.enum(keys(SHOES)).optional() }) },
  pass_time: { desc: 'Zeit vergehen lassen, mit einer Lebensweise in dieser Zeit (z. B. "eine Woche lang viel Fast Food").',
    schema: z.object({ days: z.number().min(0.02).max(365), kcal_per_day: z.number().min(0).max(20000).describe('normal ca. 2000, viel Fast Food 4000+, Diät 1300'), training_minutes_per_day: z.number().min(0).max(480) }) },
  emote: { desc: 'Eine sichtbare Bewegung/Geste ausführen.', schema: z.object({ gesture: z.enum(EMOTES) }) },
  remember: { desc: 'Etwas Wichtiges über den Spieler, euch oder dich dauerhaft merken (Name, Vorlieben, Versprechen, Ereignisse).', schema: z.object({ fact: z.string().max(300), importance: z.number().min(1).max(5) }) },
  feel: { desc: 'Wie sich dieses Gespräch auf dich und die Beziehung auswirkt. Änderungen −20 … 20.', schema: z.object({ mood: z.number().min(-20).max(20), stress: z.number().min(-20).max(20), affection: z.number().min(-20).max(20), trust: z.number().min(-20).max(20) }) },
} as const;
export type ActionName = keyof typeof ACTIONS;
export type ActionInput<N extends ActionName> = z.infer<(typeof ACTIONS)[N]['schema']>;
export type Action = { [N in ActionName]: { name: N; input: ActionInput<N> } }[ActionName];
export interface Outcome { ok: boolean; text: string; events: SimEvent[] }

export function parseAction(name: string, input: unknown): Action | { error: string } {
  if (!Object.hasOwn(ACTIONS, name)) return { error: `Unbekannte Aktion ${name}` }; const r = ACTIONS[name as ActionName].schema.safeParse(input);
  return r.success ? ({ name, input: r.data } as Action) : { error: r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') };
}

const clamp = (x: number, a = 0, b = 100) => Math.min(b, Math.max(a, x)), kg = (x: number) => x.toFixed(1).replace('.', ',') + ' kg';
const MET = { laufen: 8.5, krafttraining: 5, kniebeugen: 5.5, hampelmann: 7.5, yoga: 2.8, tanzen: 5.5 } as const;
const HEAL: Partial<Record<Area, number>> = { brust: 96, po: 96, bauch: 120, gesicht: 72, nase: 72, lippen: 18, arme: 60, beine: 60, haut: 24 };

export function applyAction(c: Character, a: Action): Outcome {
  const v = c.vitals, no = (text: string): Outcome => ({ ok: false, text, events: [] }), yes = (text: string, events: SimEvent[] = []): Outcome => ({ ok: true, text, events });
  if (c.condition === 'unconscious' && !['remember', 'feel', 'pass_time'].includes(a.name)) return no(`${c.name} ist bewusstlos und kann gerade nichts tun.`);
  if (c.condition === 'asleep' && ['eat', 'drink', 'exercise', 'procedure', 'emote'].includes(a.name)) c.condition = 'awake';
  switch (a.name) {
    case 'eat': {
      const { food, kcal, amount } = a.input, fill = kcal / 16; if (v.satiety > 97 && kcal > 150) return no(`Pappsatt (Sättigung ${v.satiety.toFixed(0)} %) – es passt gerade nichts mehr rein.`);
      const over = v.satiety + fill > 125; v.satiety = clamp(v.satiety + fill); v.kcalPending += kcal; v.mood = clamp(v.mood + (over ? -4 : Math.min(8, kcal / 120))); if (kcal > 600) v.health = clamp(v.health - 0.4);
      const e = advance(c, Math.min(60, 8 + kcal / 60)); return yes(`${amount ? amount + ' ' : ''}${food} gegessen (${Math.round(kcal)} kcal). Sättigung jetzt ${v.satiety.toFixed(0)} %${over ? ', überfressen und etwas übel' : ''}.`, e);
    }
    case 'drink': {
      const { drink, ml, kcal, alcohol_grams: g } = a.input; v.hydration = clamp(v.hydration + ml / 14 - g * 0.25); v.kcalPending += kcal; v.satiety = clamp(v.satiety + kcal / 60); v.alcoholStomach += g; if (/kaffee|espresso|energy|cola|matcha|tee/i.test(drink)) v.energy = clamp(v.energy + 8);
      const e = advance(c, 10); return yes(`${drink} getrunken (${Math.round(ml)} ml${g ? `, ${Math.round(g)} g Alkohol` : ''}).${g ? ` Pegel ${v.bac.toFixed(2)} ‰, steigt noch.` : ''}`, e);
    }
    case 'exercise': {
      const { kind, minutes, intensity } = a.input; if (v.bac > 1.2) return no('Zu betrunken für Sport.'); if (v.energy < 12) return no('Viel zu müde für Sport.'); if (c.healing.some((h) => !['lippen', 'haut'].includes(h.area) && h.hoursLeft > h.total * 0.4)) return no('Nach dem Eingriff noch Sportverbot.');
      // Dauer ist durch Energie begrenzt; Fitness hilft
      const max = (v.energy - 8) * (1.6 + v.fitness * 0.03) / intensity, min = Math.min(minutes, max), str = kind === 'krafttraining' || kind === 'kniebeugen' ? intensity : 0.15 * intensity;
      const w0 = weightKg(c), e = advance(c, min, { met: 1 + (MET[kind] - 1) * (0.4 + 0.6 * intensity), strength: str }); c.training = clamp(c.training + (min / 60) * str * 0.12, 0, 1); v.fitness = clamp(v.fitness + (min / 60) * intensity * 3.2 * (1 - v.fitness / 115)); c.leanKg += (min / 60) * str * 0.012 * c.settings.metabolism * Math.max(0.1, 1 - c.leanKg / 95);
      v.mood = clamp(v.mood + 5); v.stress = clamp(v.stress - 12 * intensity); v.health = clamp(v.health + 0.8); return yes(`${Math.round(min)} min ${kind}${min < minutes - 1 ? ' (danach zu erschöpft für mehr)' : ''}. Fitness ${v.fitness.toFixed(0)}, Energie ${v.energy.toFixed(0)} %, Gewicht ${kg(w0)} → ${kg(weightKg(c))}.`, e);
    }
    case 'rest': {
      const { kind, hours } = a.input;
      if (kind === 'aufstehen') { c.condition = 'awake'; return yes('Aufgestanden.'); } if (kind === 'duschen') { v.hygiene = 100; v.stress = clamp(v.stress - 6); return yes('Frisch geduscht.', advance(c, 15)); }
      if (kind === 'entspannen') { v.stress = clamp(v.stress - 10 * Math.max(0.3, hours)); return yes(`${hours} h entspannt.`, advance(c, hours * 60, { met: 1.1, strength: 0 })); }
      c.condition = 'asleep'; const t0 = c.minutes, e: SimEvent[] = []; for (let m = 0; m < hours * 60 && (c.condition as string) !== 'awake'; m += 10) e.push(...advance(c, 10)); if (hours > 0) c.condition = 'awake';
      return yes(hours > 0 ? `${((c.minutes - t0) / 60).toFixed(1)} h geschlafen, Energie ${v.energy.toFixed(0)} %${v.bac > 0.1 ? `, noch ${v.bac.toFixed(1)} ‰` : ''}.` : 'Eingeschlafen.', [...new Set(e)]);
    }
    case 'procedure': {
      const { name, area, changes, remove_fat_kg: rm } = a.input; if (!changes.length && !rm) return no('Eingriff ohne Änderung – bitte Parameter oder Fettmenge angeben.'); if (v.health < 25) return no('Gesundheitszustand zu schlecht für eine Operation.');
      const parts: string[] = [], swell: Record<string, number> = {};
      for (const { param, delta } of changes) { const p = PARAM_BY_ID.get(param)!, b = c.shape[param] ?? 0; c.shape[param] = b + delta; parts.push(`${p.label} ${b.toFixed(1)} → ${(b + delta).toFixed(1)}`); if (delta > 0 && p.group !== 'Fettverteilung') swell[param] = Math.min(0.5, delta * 0.22); }
      const fat = Math.min(rm, Math.max(0, c.fatKg - 4)); if (fat) { const w = weightKg(c); c.fatKg -= fat; parts.push(`Gewicht ${kg(w)} → ${kg(weightKg(c))}`); c.lastWeightLog = weightKg(c); }
      if (['gesicht', 'nase', 'lippen'].includes(area)) swell.cheekVolume = area === 'lippen' ? 0 : 0.35;
      const total = HEAL[area] ?? 48; c.healing.push({ id: `${c.minutes}-${c.healing.length}`, label: name, area, hoursLeft: total, total, swelling: swell }); v.energy = clamp(v.energy - 25); v.health = clamp(v.health - 6); v.stress = clamp(v.stress + 8);
      log(c, 'eingriff', `${name}: ${parts.join(', ')}`); return yes(`${name} durchgeführt: ${parts.join(', ')}. Heilung ca. ${total} h, anfangs geschwollen.`, advance(c, 180, { met: 1, strength: 0 }));
    }
    case 'style': {
      const ch: Record<string, string | number | boolean> = Object.fromEntries(Object.entries(a.input).filter(([, x]) => x !== undefined)); if (!Object.keys(ch).length) return no('Keine Änderung angegeben.'); const out = [];
      if ('hairColor' in ch) ch.browColor = ch.hairColor; if ('lipColor' in ch && !('lipstick' in ch)) ch.lipstick = Math.max(0.7, c.look.lipstick); if ('eyeshadowColor' in ch && !('eyeshadow' in ch)) ch.eyeshadow = 0.6; if ('nailColor' in ch) ch.nails = 1; if ('topColor' in ch) ch.recolor = true; if ('outfit' in ch && !('topColor' in ch)) ch.recolor = false; if ('hairTipColor' in ch && !('hairTips' in ch)) ch.hairTips = 0.8;
      Object.assign(c.look, ch); if (a.input.hair) out.push(`Frisur ${HAIR_STYLES[a.input.hair]}`); if (a.input.hairLength) out.push('Haarlänge'); if (a.input.hairColor || a.input.hairTipColor) out.push('Haarfarbe'); if (a.input.outfit) out.push(OUTFITS[a.input.outfit].label); if (a.input.topColor || a.input.bottomColor) out.push('Kleiderfarbe'); if (a.input.shoes) out.push(SHOES[a.input.shoes]); if (a.input.lipColor || a.input.lipstick !== undefined || a.input.eyeshadowColor || a.input.nailColor) out.push('Make-up'); if (a.input.eyeColor) out.push('Augenfarbe');
      if (a.input.hair || a.input.hairColor || a.input.hairLength || a.input.eyeColor) log(c, 'aussehen', `Neuer Look: ${out.join(', ')}`); v.mood = clamp(v.mood + 2); return yes(`Geändert: ${out.join(', ') || 'Look'}.`, advance(c, 10));
    }
    case 'pass_time': {
      const { days, kcal_per_day: kc, training_minutes_per_day: tr } = a.input, w0 = weightKg(c), f0 = v.fitness, slices = Math.max(1, Math.round(days * 24)); c.condition = 'awake'; const e = new Set<SimEvent>();
      for (let i = 0; i < slices; i++) {
        const hr = (c.minutes / 60) % 24, sleep = hr < 7 || hr >= 23, mins = (days * 1440) / slices; if (!sleep) { v.kcalPending += (kc / 24) * (24 / 16) * (mins / 60); v.satiety = clamp(Math.max(v.satiety, Math.min(85, 25 + kc / 40))); v.hydration = Math.max(v.hydration, 70); v.energy = Math.max(v.energy, 45); }
        c.condition = sleep ? 'asleep' : 'awake'; const part = sleep ? 0 : Math.min(1, tr / 960); for (const x of advance(c, mins, { met: 1.4 + part * 5, strength: part * 0.5 })) if (x === 'healed') e.add(x);
        v.fitness = clamp(v.fitness + ((tr / 60) * (days / slices)) * 1.6 * (1 - v.fitness / 115)); c.training = clamp(c.training + (tr / 60) * (days / slices) * 0.05, 0, 1); c.leanKg += (tr / 60) * (days / slices) * 0.006 * c.settings.metabolism * Math.max(0.1, 1 - c.leanKg / 95);
      }
      c.condition = 'awake'; v.energy = Math.max(v.energy, 60); if (kc > 3500) v.health = clamp(v.health - Math.min(20, days * 0.4)); log(c, 'ereignis', `${days >= 1 ? Math.round(days) + ' Tag(e)' : Math.round(days * 24) + ' Stunden'} vergangen (${Math.round(kc)} kcal/Tag, ${Math.round(tr)} min Training)`);
      return yes(`Zeit vergangen: ${days >= 1 ? days.toFixed(0) + ' Tage' : (days * 24).toFixed(1) + ' h'}. Gewicht ${kg(w0)} → ${kg(weightKg(c))}, Fitness ${f0.toFixed(0)} → ${v.fitness.toFixed(0)}.`, [...e]);
    }
    case 'emote': return yes('Geste ausgeführt.');
    case 'remember': { if (!c.memories.some((m) => m.text === a.input.fact)) c.memories.push({ t: c.minutes, text: a.input.fact, importance: a.input.importance }); if (c.memories.length > 200) { const i = c.memories.reduce((b, m, j, l) => (m.importance < l[b].importance ? j : b), 0); c.memories.splice(i, 1); } return yes('Gemerkt.'); }
    case 'feel': { const r = c.relationship; v.mood = clamp(v.mood + a.input.mood); v.stress = clamp(v.stress + a.input.stress); r.affection = clamp(r.affection + a.input.affection); r.trust = clamp(r.trust + a.input.trust); return yes('Gefühl angepasst.'); }
  }
}
