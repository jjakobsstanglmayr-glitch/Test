import type { BodyMetrics } from './CharacterView.ts';

/**
 * Prozedurale Bewegungen. Ein Clip liefert Steuerwerte (Winkel in rad, Wege in dm);
 * Animator.ts löst daraus per inverser Kinematik die Knochen – passend zu jeder Körperform.
 */
export const KEYS = [
  'hipX', 'hipY', 'hipZ', 'pelX', 'pelY', 'pelZ', 'spX', 'spY', 'spZ', 'hdX', 'hdY', 'hdZ', 'look', 'squash',
  'shL', 'shR', 'flL', 'flR', 'abL', 'abR', 'twL', 'twR', 'elL', 'elR', 'foL', 'foR', 'wrL', 'wrR', 'cuL', 'cuR',
  'mouthL', 'mouthR', 'hipHandL', 'hipHandR', 'bellyL', 'bellyR',
  'fxL', 'fyL', 'fzL', 'fpL', 'fwL', 'fxR', 'fyR', 'fzR', 'fpR', 'fwR',
  'lie', 'rootY', 'rootZ', 'knee', 'jx', 'jy',
] as const;
export type Ctl = Partial<Record<(typeof KEYS)[number], number>>;
export interface ClipCtx { t: number; phase: number; m: BodyMetrics; energy: number; intensity: number; legLen: number; bedY: number; seatY: number; backZ: number }
export type Clip = (c: ClipCtx) => Ctl;
const { sin, cos, max, min, abs, PI } = Math;
const ease = (x: number) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
/** 0→1→0 mit Halten */
const pulse = (t: number, a: number, b: number, r = 0.35) => ease((t - a) / r) * (1 - ease((t - b) / r));

const stand: Ctl = { look: 1, elL: 0.22, elR: 0.22, flL: 0.03, flR: 0.03, foL: -0.15, foR: -0.15, cuL: 0.4, cuR: 0.4 };
const idle: Clip = ({ t }) => {
  // langsame Gewichtsverlagerung
  const s = sin(t * 0.31) + 0.4 * sin(t * 0.13 + 1);
  return { ...stand, hipX: s * 0.22, pelZ: -s * 0.035, spZ: s * 0.045, pelY: 0.05 * sin(t * 0.17), hdZ: 0.03 * sin(t * 0.23 + 2), flL: 0.04 + 0.03 * sin(t * 0.4), flR: 0.04 + 0.03 * sin(t * 0.36 + 2), elL: 0.25 + 0.05 * sin(t * 0.27), elR: 0.25 + 0.05 * sin(t * 0.3 + 1), hipY: -0.05 };
};
const rep = (t: number, period: number) => (t % period) / period;

export const CLIPS: Record<string, { clip: Clip; dur: number; loop?: boolean }> = {
  idle: { clip: idle, dur: 1e9, loop: true },
  handOnHip: { dur: 9, clip: (c) => ({ ...idle(c), hipHandR: 1, cuR: 0.5, hipX: -0.28, pelZ: 0.06, spZ: -0.07, hdZ: 0.06 }) },
  think: { dur: 5, clip: (c) => ({ ...idle(c), mouthR: 0.93, jy: -0.75, elL: 1.45, flL: 0.35, twL: 0.9, cuL: 0.5, cuR: 0.6, hdZ: 0.1, hdX: -0.08, look: 0.4, hdY: 0.18 }) },
  wave: { dur: 2.8, clip: (c) => { const w = pulse(c.t, 0.1, 2.3); return { ...idle(c), abR: 1.05 * w, flR: 0.65 * w + 0.04, elR: 0.25 + 1.75 * w, twR: -1.1 * w, foR: 0.35 - 0.3 * w, wrR: 0, spZ: -0.05 * w, shR: 0.12 * w, cuR: 0.28 - 0.25 * w, abL: 0, hdZ: -0.08 * w, pelY: 0.25 * w * 0.2 * sin(c.t * 9) } } },
  shrug: { dur: 1.9, clip: (c) => { const w = pulse(c.t, 0, 1.2, 0.3); return { ...idle(c), shL: 0.3 * w, shR: 0.3 * w, elL: 0.25 + 1.25 * w, elR: 0.25 + 1.25 * w, abL: 0.25 * w, abR: 0.25 * w, twL: -0.6 * w, twR: -0.6 * w, foL: 0.35 - 1.2 * w, foR: 0.35 - 1.2 * w, cuL: 0.1, cuR: 0.1, hdZ: 0.14 * w }; } },
  nod: { dur: 1.3, clip: (c) => ({ ...idle(c), hdX: 0.16 * abs(sin(c.t * 5)) * pulse(c.t, 0, 1, 0.2) }) },
  shake: { dur: 1.5, clip: (c) => ({ ...idle(c), hdY: 0.24 * sin(c.t * 8.5) * pulse(c.t, 0, 1.1, 0.25) }) },
  laugh: { dur: 2.6, clip: (c) => { const w = pulse(c.t, 0, 2.0), j = abs(sin(c.t * 11)); return { ...idle(c), spX: (-0.06 + 0.05 * j) * w + 0.05 * w, shL: 0.1 * j * w, shR: 0.1 * j * w, hdX: -0.14 * w, bellyR: 0.9 * w, cuR: 0.35 }; } },
  cry: { dur: 5, clip: (c) => { const w = pulse(c.t, 0, 4.4, 0.6), j = max(0, sin(c.t * 7)) * 0.04; return { ...idle(c), spX: (0.18 + j) * w, hdX: 0.32 * w, shL: 0.12 * w + j, shR: 0.12 * w + j, mouthR: 0.95 * w, mouthL: 0.95 * w, jy: 0.35, look: 1 - w, cuL: 0.35, cuR: 0.35 }; } },
  shy: { dur: 4, clip: (c) => { const w = pulse(c.t, 0, 3.4, 0.5); return { ...idle(c), hdX: 0.16 * w, hdZ: 0.16 * w, hdY: 0.2 * w, look: 1 - 0.45 * w, bellyL: w, bellyR: w, pelY: 0.12 * sin(c.t * 1.6) * w, cuL: 0.6, cuR: 0.6 }; } },
  angry: { dur: 4, clip: (c) => { const w = pulse(c.t, 0, 3.5); return { ...idle(c), hipHandL: w, hipHandR: w, cuL: 0.6, cuR: 0.6, spX: 0.05 * w, hdX: 0.07 * w, hipX: -0.2 }; } },
  surprised: { dur: 1.8, clip: (c) => { const w = pulse(c.t, 0, 1.3, 0.18); return { ...idle(c), spX: -0.1 * w, hdX: -0.08 * w, mouthR: 0.94 * w, jy: -0.3, shL: 0.15 * w, shR: 0.15 * w, elL: 0.25 + 0.9 * w, cuR: 0.2 }; } },
  hug: { dur: 3.2, clip: (c) => { const w = pulse(c.t, 0, 2.6, 0.5); return { ...idle(c), flL: 1.15 * w, flR: 1.15 * w, elL: 0.25 + 0.75 * w, elR: 0.25 + 0.75 * w, twL: 0.55 * w, twR: 0.55 * w, abL: 0.3 * w, abR: 0.3 * w, hdZ: 0.18 * w, spX: 0.1 * w }; } },
  turn: { dur: 6, clip: (c) => ({ ...idle(c), look: 0.2 }) }, // Drehung selbst macht der Regisseur
  lookBody: { dur: 5, clip: (c) => { const w = pulse(c.t, 0.1, 4.3, 0.5); return { ...idle(c), look: 1 - w, hdX: 0.52 * w, spX: 0.1 * w, bellyL: w, bellyR: w, cuL: 0.12, cuR: 0.12, hdY: 0.16 * sin(c.t * 1.4) * w, pelY: 0.14 * sin(c.t * 1.4) * w }; } },
  stretch: { dur: 4.5, clip: (c) => { const w = pulse(c.t, 0, 3.6, 0.8); return { ...idle(c), flL: 2.75 * w, flR: 2.75 * w, elL: 0.25 + 0.3 * w, elR: 0.25 + 0.3 * w, spX: -0.16 * w, hdX: -0.22 * w, look: 1 - w, shL: 0.2 * w, shR: 0.2 * w, hipY: 0.1 * w }; } },
  dance: { dur: 14, clip: (c) => { const b = c.t * PI * 2 * 1.05, s = sin(b), k = sin(b / 2); return { look: 0.8, hipX: 0.42 * s, hipY: -0.35 - 0.2 * abs(cos(b)), pelZ: -0.1 * s, pelY: 0.22 * k, spZ: 0.13 * s, spY: -0.22 * k, spX: 0.03, hdZ: -0.08 * s, hdX: 0.05 * abs(s), flL: 0.65 + 0.35 * s, flR: 0.65 - 0.35 * s, elL: 1.5 + 0.25 * k, elR: 1.5 - 0.25 * k, abL: 0.42 + 0.2 * k, abR: 0.42 - 0.2 * k, twL: 0.25, twR: 0.25, shL: 0.09 * s, shR: -0.09 * s, cuL: 0.5, cuR: 0.5, fyL: max(0, s) * 0.35, fyR: max(0, -s) * 0.35, fpL: max(0, s) * 0.3, fpR: max(0, -s) * 0.3 }; } },
  eat: { dur: 11, clip: (c) => { const p = rep(c.t, 3.6), up = pulse(p * 3.6, 0.15, 1.35, 0.55); return { ...idle(c), look: 1 - 0.35 * up, elR: 1.35, flR: 0.32, twR: 0.5, foR: 0.1, mouthR: up * 0.98, jx: 0.6, cuR: 0.6, hdX: 0.06 * up, elL: 0.9, flL: 0.22, twL: 0.5 }; } },
  drink: { dur: 8.4, clip: (c) => { const p = rep(c.t, 4.2) * 4.2, up = pulse(p, 0.3, 2.1, 0.6); return { ...idle(c), look: 1 - 0.3 * up, elR: 1.4, flR: 0.3, twR: 0.4, foR: 0.15, mouthR: up, jx: 1, cuR: 0.55, hdX: -0.17 * pulse(p, 0.9, 1.9, 0.4) }; } },
  walk: { dur: 1e9, loop: true, clip: (c) => { const p = c.phase, st = c.legLen * 0.34 * c.intensity, L = sin(p), R = -L, lift = (q: number) => max(0, cos(q)) * c.legLen * 0.09;
    return { look: 0.35, fzL: st * L, fzR: st * R, fyL: lift(p), fyR: lift(p + PI), fpL: max(0, -L) * 0.45 - max(0, L) * 0.22 * max(0, cos(p) > 0 ? 1 : 0.3), fpR: max(0, L) * 0.45 - max(0, R) * 0.22 * (cos(p + PI) > 0 ? 1 : 0.3), hipY: -c.legLen * 0.035 + abs(cos(p)) * 0.12, hipX: -cos(p) * 0.16, pelY: L * -0.13, pelZ: cos(p) * 0.045, spY: L * 0.16, spX: 0.04, flL: 0.05 + 0.42 * R * c.intensity, flR: 0.05 + 0.42 * L * c.intensity, elL: 0.35 + 0.15 * max(0, R), elR: 0.35 + 0.15 * max(0, L), foL: 0.35, foR: 0.35, cuL: 0.35, cuR: 0.35 }; } },
  run: { dur: 14, loop: true, clip: (c) => { const p = c.t * 2 * PI * (1.15 + 0.35 * c.energy), st = c.legLen * 0.38, L = sin(p), R = -L;
    return { look: 0.7, fzL: st * L - 0.6, fzR: st * R - 0.6, fyL: max(0, cos(p)) * c.legLen * 0.3 + max(0, -L) * 0.8, fyR: max(0, -cos(p)) * c.legLen * 0.3 + max(0, L) * 0.8, fpL: max(0, -L) * 0.9, fpR: max(0, L) * 0.9, hipY: -0.6 + abs(cos(p)) * 0.55, pelY: -L * 0.15, spY: L * 0.25, spX: 0.13, flL: 0.1 + 0.7 * R, flR: 0.1 + 0.7 * L, elL: 1.6, elR: 1.6, twL: 0.25, twR: 0.25, cuL: 0.85, cuR: 0.85 }; } },
  squat: { dur: 14, loop: true, clip: (c) => { const d = 0.5 - 0.5 * cos(c.t * 2 * PI / (2.3 - 0.5 * c.energy)), k = d * min(1, 0.5 + 0.5 * c.energy); return { look: 1, hipY: -c.legLen * 0.44 * k, hipZ: -2.6 * k, spX: 0.42 * k, pelX: 0.32 * k, hdX: -0.45 * k, flL: 0.1 + 1.35 * k, flR: 0.1 + 1.35 * k, elL: 0.3 + 0.35 * k, elR: 0.3 + 0.35 * k, twL: 0.5 * k, twR: 0.5 * k, fxL: 0.45, fxR: -0.45, fwL: 0.3, fwR: -0.3, cuL: 0.2, cuR: 0.2 }; } },
  jacks: { dur: 12, loop: true, clip: (c) => { const o = 0.5 - 0.5 * cos(c.t * 2 * PI * (0.75 + 0.25 * c.energy)), a = abs(sin(c.t * 2 * PI * (0.75 + 0.25 * c.energy))); return { look: 1, abL: 2.45 * o, abR: 2.45 * o, elL: 0.3, elR: 0.3, fxL: 1.6 * o, fxR: -1.6 * o, fyL: 0.5 * a, fyR: 0.5 * a, fpL: 0.35 * a, fpR: 0.35 * a, hipY: -0.5 + 0.75 * a - 0.3 * o, cuL: 0.1, cuR: 0.1 }; } },
  curls: { dur: 13, loop: true, clip: (c) => { const w = c.t * 2 * PI * 0.45, a = 0.5 - 0.5 * cos(w), b = 0.5 + 0.5 * cos(w); return { ...stand, elL: 0.25 + 2.0 * a, elR: 0.25 + 2.0 * b, foL: 0.35 - 1.6 * a, foR: 0.35 - 1.6 * b, cuL: 1, cuR: 1, spX: -0.03, fxL: 0.3, fxR: -0.3, hipY: -0.15 }; } },
  yoga: { dur: 14, loop: true, clip: (c) => { const w = 0.5 - 0.5 * cos(c.t * 0.9); return { look: 0.3, abL: 1.45, abR: 1.45, elL: 0.05, elR: 0.05, fxL: 3.2, fxR: -3.2, fwL: 1.2, fwR: -0.2, hipY: -c.legLen * (0.16 + 0.12 * w), hipX: 0.9 * w, hdY: 0.9, spZ: -0.05 * w, cuL: 0, cuR: 0 }; } },
  sit: { dur: 1e9, loop: true, clip: (c) => { const s = sin(c.t * 0.3); return { look: 1, hipY: c.seatY, hipZ: 0, pelX: -0.1, spX: 0.1 + 0.02 * s, fzL: 4.2, fzR: 4.4, fxL: 0.25, fxR: -0.25, flL: 0.62, flR: 0.62, elL: 0.95, elR: 0.95, twL: 0.45, twR: 0.45, abL: 0.05, abR: 0.05, foL: 0.7, foR: 0.7, cuL: 0.25, cuR: 0.25, hdZ: 0.03 * s }; } },
  sleep: { dur: 1e9, loop: true, clip: (c) => ({ lie: 1, rootY: c.bedY + c.backZ, rootZ: 0, look: 0, hdX: 0.12, hdY: 0.3, hdZ: 0.05, bellyR: 1, abL: 0.35, elL: 0.35, foL: 0.6, cuL: 0.4, cuR: 0.3, fxL: 0.3, fxR: -0.2, fpL: 0.45, fpR: 0.45, fwL: 0.35, fwR: -0.35, fyR: 0.4 }) },
  passout: { dur: 1e9, loop: true, clip: (c) => ({ lie: 1, rootY: c.backZ, look: 0, hdY: 0.75, hdX: 0.02, hdZ: 0.1, abL: 1.0, elL: 0.85, flL: 0.1, abR: 0.55, elR: 0.25, foL: -0.8, foR: 0.2, cuL: 0.45, cuR: 0.4, fxL: 1.1, fzL: 0, fyL: 1.9, fxR: -0.3, fpL: 0.5, fpR: 0.6, fwL: 0.7, fwR: -0.6 }) },
  sick: { dur: 5, clip: (c) => { const w = pulse(c.t, 0, 4.2, 0.6); return { ...idle(c), spX: 0.5 * w, hdX: 0.25 * w, bellyL: w, bellyR: w, hipZ: -0.8 * w, hipY: -0.6 * w, look: 1 - w, cuL: 0.4, cuR: 0.4 }; } },
};
/** Rede-Gesten werden zur aktuellen Haltung addiert */
export const talkGesture = (t: number, amp: number): Ctl => {
  const a = max(0, sin(t * 0.9)) * amp, b = max(0, sin(t * 0.7 + 2.4)) * amp;
  return { elL: 0.95 * a + 0.12 * sin(t * 4.3) * a, flL: 0.3 * a, twL: 0.15 * a, foL: -0.75 * a, elR: 0.95 * b + 0.12 * sin(t * 4.9) * b, flR: 0.3 * b, twR: 0.15 * b, foR: -0.75 * b, cuL: -0.12 * a, cuR: -0.12 * b, hdX: 0.03 * sin(t * 3.1) * amp, hdZ: 0.035 * sin(t * 1.7) * amp, hdY: 0.05 * sin(t * 1.3) * amp, spY: 0.03 * sin(t * 1.1) * amp };
};
