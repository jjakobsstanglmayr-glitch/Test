import { PARAMS, type Shape } from './params.ts';

/** Reine Funktionen: Körperzustand → Gewichte der Morph-Targets. */
export interface BodyInput {
  ageYears: number;
  /** Mischverhältnis der Gesichts-/Knochenstruktur, wird normalisiert */
  heritage: { european: number; asian: number; african: number };
  heightCm: number;
  leanKg: number;
  fatKg: number;
  shape: Shape;
}
export type Weights = Map<string, number>;

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const ADULT_AGE = 18;

export const weightKg = (b: { leanKg: number; fatKg: number }) => b.leanKg + b.fatKg;
export const bmi = (b: BodyInput) => weightKg(b) / (b.heightCm / 100) ** 2;
export const bodyFatPct = (b: { leanKg: number; fatKg: number }) => (100 * b.fatKg) / weightKg(b);
/** Fettfreie-Masse-Index → −1 schmächtig … 0 normal … +1 sehr muskulös, darüber offen. */
export function muscleLevel(b: BodyInput): number {
  const ffmi = b.leanKg / (b.heightCm / 100) ** 2;
  // Mit starkem Übergewicht steigt auch die fettfreie Masse (Stützgewebe, Wasser) – nicht als Muskel zeigen
  const support = Math.max(0, b.fatKg / (b.heightCm / 100) ** 2 - 8) * 0.12;
  const x = ffmi - support - 15.6;
  return x < 0 ? x / 3 : x / 5;
}
/** Zielvolumen des Meshes in Litern (Dichte Fett 0,9; fettfrei 1,1). */
export const targetVolume = (b: { leanKg: number; fatKg: number }) => b.fatKg / 0.9 + b.leanKg / 1.1;

/** 0 = jung (≤25), 1 = alt (90). Kinder-Morphs existieren im Projekt nicht. */
export const ageFactor = (years: number) => clamp((Math.max(ADULT_AGE, years) - 25) / 65, 0, 1.1);

function tri(x: number): [number, number, number] {
  // [min, avg, max]; außerhalb ±1 läuft die Interpolation linear weiter
  return x >= 0 ? [0, 1 - x, x] : [-x, 1 + x, 0];
}

/**
 * @param fatness  Fettgrad t (−1 dürr, 0 durchschnittlich, 1 stark übergewichtig, darüber offen).
 *                 Wird von BodyModel so gelöst, dass das Mesh-Volumen zum Gewicht passt.
 * @param withShape false = nur Grundkörper (für die Volumenlösung), Regler bleiben so unabhängig vom Gewicht
 */
export function computeWeights(b: BodyInput, fatness: number, withShape = true): Weights {
  const w: Weights = new Map();
  const add = (n: string, v: number) => { if (Math.abs(v) > 1e-5) w.set(n, (w.get(n) ?? 0) + v); };
  const s = (id: string) => b.shape[id] ?? 0;

  const old = ageFactor(b.ageYears);
  const ages: [string, number][] = [['young', 1 - old], ['old', old]];
  const h = b.heritage, sum = h.european + h.asian + h.african || 1;
  for (const [age, a] of ages) {
    add(`macro/caucasian-female-${age}`, (a * h.european) / sum);
    add(`macro/asian-female-${age}`, (a * h.asian) / sum);
    add(`macro/african-female-${age}`, (a * h.african) / sum);
  }

  const m = muscleLevel(b);
  // Muskelkontur verschwindet unter dicker Fettschicht
  const mVis = clamp(m, -1.4, 3) * (m > 0 ? 1 / (1 + Math.max(0, fatness - 0.3)) : 1);
  const mt = tri(clamp(mVis, -1.4, 1.5)), extraM = Math.max(0, mVis - 1.5);
  // Das Max-Gewicht-Target wird nur bis T0 benutzt
  const T0 = 1.1, tb = Math.min(fatness, T0), over = Math.max(0, fatness - T0);
  const ft = tri(Math.max(tb, -1.25));
  const names = ['min', 'average', 'max'];
  for (const [age, a] of ages) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    if (i === 1 && j === 1) continue; // Nullmorph: entspricht dem Basemesh
    add(`macro/universal-female-${age}-${names[i]}muscle-${names[j]}weight`, a * mt[i] * ft[j]);
  }
  const mp = Math.max(0, m); add('torso/torso-scale-horiz-incr', mp * 0.3); add('torso/torso-scale-depth-incr', mp * 0.35); add('arms/lowerarm-fat-incr', mp * 0.3); add('legs/upperleg-fat-incr', mp * 0.3); add('hip/hip-scale-depth-incr', mp * 0.2);
  add('arms/upperarm-muscle-incr', extraM); add('legs/upperleg-muscle-incr', extraM); add('torso/torso-muscle-dorsi-incr', extraM);
  add('arms/upperarm-shoulder-muscle-incr', extraM); add('legs/lowerleg-muscle-incr', extraM * 0.7); add('arms/lowerarm-muscle-incr', extraM * 0.7);
  add('stomach/stomach-tone-incr', clamp(m, 0, 1.5) * clamp(0.6 - fatness, 0, 1));

  // ---- regionale Fettverteilung: bis T0 anatomische Targets, darüber eigene Fett-Morphs (offen nach oben) ----
  const g = clamp(fatness, 0, T0), thin = Math.max(0, -fatness);
  const d = (id: string) => Math.max(0, 1 + (withShape ? s(id) : 0) * 0.8);
  const belly = d('distBelly'), hips = d('distHips'), butt = d('distButt'), legs = d('distLegs'), arms = d('distArms'), face = d('distFace');
  const fat = 0.12 * g * g + over * 1.5;
  add('stomach/stomach-pregnant-incr', 0.17 * g * belly); add('stomach/stomach-tone-decr', 0.4 * g * belly);
  add('hip/hip-scale-horiz-incr', 0.1 * g * hips); add('buttocks/buttocks-volume-incr', (0.15 * g + 0.12 * Math.min(over, 2)) * butt);
  add('legs/upperleg-fat-incr', 0.12 * g * legs); add('arms/upperarm-fat-incr', 0.12 * g * arms);
  add('fat/belly', fat * 1.15 * belly); add('fat/torso', fat * 0.8); add('fat/hips', fat * 0.9 * hips); add('fat/butt', fat * 0.45 * butt);
  add('fat/legs', fat * 0.85 * legs); add('fat/arms', fat * 0.75 * arms); add('fat/neck', fat * 0.45);
  // Gesicht sättigt: auch bei sehr hohem Gewicht bleiben die Züge erkennbar
  const fc = g * 0.4 + 0.75 * (1 - Math.exp(-over * 0.8));
  add('head/head-fat-incr', fc * face); add('cheek/cheek-volume-incr', fc * 0.7 * face); add('neck/neck-double-incr', (Math.max(0, g - 0.4) * 0.5 + 1.1 * (1 - Math.exp(-over * 0.7))) * face);
  add('cheek/cheek-volume-decr', thin * 0.5); add('head/head-fat-decr', thin * 0.4);

  // ---- Größe: Proportionen über Targets, exakte Endgröße skaliert BodyModel ----
  const hf = (b.heightCm - 166) / 28;
  add(hf >= 0 ? 'macro/maxheight' : 'macro/minheight', clamp(Math.abs(hf), 0, 1) * 0.9);
  if (!withShape) return w;

  // ---- Brust: Cup × Festigkeit ----
  const cup = s('breastSize') + (0.3 * g + 0.75 * (1 - Math.exp(-over * 0.5))) * d('distBreast') - thin * 0.35;
  const firm = clamp(s('breastFirmness') - old * 0.8 - Math.max(0, fatness - 0.5) * 0.3, -1.3, 1.2);
  // über Cup 1.6 hinaus kommt zusätzliches Volumen aus Umfang/Projektion, damit die Form rund bleibt
  const ct = tri(clamp(cup, -1, 1.6)), co = Math.max(0, cup - 1.6), fr = tri(firm);
  for (const [age, a] of ages) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    if (i === 1 && j === 1) continue;
    add(`breast/${age}-${names[i]}cup-${names[j]}firmness`, a * ct[i] * fr[j]);
  }
  add('breast/breast-point-decr', 0.7); // Grundform rundet unter Kleidung
  add('breast/breast-point-incr', co * 0.5); add('torso/measure-bust-circ-incr', co * 0.8);
  for (const [age, a] of ages) add(`breast/${age}-maxcup-averagefirmness`, a * co * 0.75);

  // ---- alle direkten Regler ----
  for (const def of PARAMS) {
    const v = s(def.id);
    if (!v) continue;
    if (v > 0 && def.over) { for (const n of def.pos) add(n, Math.min(v, 1)); add(def.over, Math.max(0, v - 1) * 0.8); }
    else if (v > 0) for (const n of def.pos) add(n, v); else for (const n of def.neg) add(n, -v);
  }
  return w;
}
