import { CARS, type CarId } from '../sim/specs';
import type { Difficulty } from '../sim/ai';
import type { ThemeId } from '../track/defs';

export interface Settings {
  car: CarId; paints: Partial<Record<CarId, number>>; track: ThemeId;
  opponents: number; difficulty: Difficulty; weapons: boolean; catchUp: boolean;
  quality: 0 | 1 | 2; dynamicRes: boolean; showFps: boolean;
  control: 'buttons' | 'joystick' | 'tilt'; autoGas: boolean; sensitivity: number; leftHanded: boolean; tiltInvert: boolean;
  master: number; music: number; sfx: number;
}
export interface Best { lap?: number; race?: number; lapCar?: CarId; raceCar?: CarId }
const DEFAULTS: Settings = {
  car: 'stock', paints: {}, track: 'canyon', opponents: 5, difficulty: 'medium', weapons: true, catchUp: true,
  quality: 1, dynamicRes: true, showFps: false, control: 'buttons', autoGas: false, sensitivity: 1, leftHanded: false, tiltInvert: false, master: 0.8, music: 0.55, sfx: 0.9,
};
const KEY = 'asphalt-legenden:v1', BEST = 'asphalt-legenden:best:v2';
function read<T>(k: string): Partial<T> { try { return JSON.parse(localStorage.getItem(k) ?? '{}') ?? {}; } catch { return {}; } }
function write(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privater Modus: dann eben nicht gespeichert */ } }

export const settings: Settings = { ...DEFAULTS, ...read<Settings>(KEY) };
if (!CARS.some((c) => c.id === settings.car)) settings.car = 'stock';
export const save = () => write(KEY, settings);
export const paintOf = (id: CarId) => settings.paints[id] ?? CARS.find((c) => c.id === id)!.colors[0];

const best = read<Record<ThemeId, Best>>(BEST);
export const bestOf = (t: ThemeId): Best => best[t] ?? {};
/** Trägt Zeiten ein und meldet, was ein Rekord ist. */
export function record(t: ThemeId, kind: 'lap' | 'race', time: number, car: CarId): boolean {
  const b = (best[t] ??= {}), old = b[kind];
  if (old !== undefined && old <= time) return false;
  b[kind] = time; b[kind === 'lap' ? 'lapCar' : 'raceCar'] = car; write(BEST, best);
  return true;
}
export const fmt = (t: number | undefined) => (t === undefined ? '–' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0').replace('.', ',')}`);
