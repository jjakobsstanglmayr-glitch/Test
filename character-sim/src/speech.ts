import type { Face } from './three/Face.ts';

/** Sprachausgabe über die Stimme des Browsers; ohne Ton bewegt sich der Mund trotzdem im Lesetempo */
export function speak(face: Face, text: string, opt: { voice: boolean; drunk: number; tired: number; warmth: number }) {
  const clean = text.replace(/[\p{Extended_Pictographic}*_#]/gu, '').trim(); if (!clean) return; const rate = 1.02 - opt.drunk * 0.32 - opt.tired * 0.12, cps = 14.5 * rate; face.speak(clean, cps);
  if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); if (!opt.voice) return;
  const u = new SpeechSynthesisUtterance(clean), all = speechSynthesis.getVoices(), de = all.filter((v) => v.lang.startsWith('de')); u.lang = 'de-DE'; u.voice = de.find((v) => /female|weiblich|anna|petra|katja|helena|marlene|vicki|google/i.test(v.name)) ?? de[0] ?? null;
  u.rate = rate; u.pitch = 1.12 - opt.drunk * 0.2; u.onboundary = (e) => face.syncTo(e.charIndex); u.onend = u.onerror = () => face.stop(); speechSynthesis.speak(u);
}
export const hush = () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); };
