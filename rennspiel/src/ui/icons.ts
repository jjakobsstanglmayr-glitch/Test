import type { ItemId } from '../sim/vehicle';
const s = (b: string) => `<svg viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
export const ITEM_ICON: Record<ItemId, string> = {
  rocket: s('<path d="M30 6c8 0 12 4 12 12L25 35 13 23z" fill="#f4f4f2"/><path d="M30 6c8 0 12 4 12 12l-6 6-12-12z" fill="#e23428"/><circle cx="28" cy="20" r="3.6" fill="#2b80d8"/><path d="m13 23-7 3 8 1zM25 35l-3 7-1-8z" fill="#e23428"/><path d="m15 33-9 9M12 29l-5 5M19 36l-5 5" stroke="#ffb02e" stroke-width="3"/>'),
  oil: s('<path d="M6 34c0-5 8-5 9-9S11 15 19 13s8 5 14 5 9 4 7 9 4 6 3 10-9 6-19 6S6 40 6 34z" fill="#2a1f3d" stroke="#8a6cff" stroke-width="2"/><path d="M17 31c3-3 8-2 11-5" stroke="#5fe0ff" stroke-width="3"/><path d="M34 4c4 5 5 7 2 9s-6-1-2-9z" fill="#8a6cff"/>'),
  bomb: s('<circle cx="21" cy="28" r="15" fill="#1c2028" stroke="#aeb6c4" stroke-width="2"/><path d="M12 24c1-5 4-7 8-8" stroke="#fff" stroke-width="3"/><path d="m31 16 5-6c3-3 6 0 5 3" stroke="#d8b48a" stroke-width="3"/><path d="m42 6 1 4 4 1-4 2-1 4-2-4-4-1 4-2z" fill="#ffb02e"/>'),
  shield: s('<path d="M24 4 41 10v13c0 11-7 17-17 21C14 40 7 34 7 23V10z" fill="#1b7fd0" stroke="#9be4ff" stroke-width="3"/><path d="M24 10v28c-7-4-11-8-11-15v-9z" fill="#fff" opacity=".35"/>'),
  turbo: s('<path d="M27 3 9 27h12l-4 18 22-27H26z" fill="#ffd21c" stroke="#ff8a1c" stroke-width="2.5"/>'),
  shock: s('<circle cx="24" cy="24" r="6" fill="#fff"/><circle cx="24" cy="24" r="12" stroke="#d29bff" stroke-width="4"/><circle cx="24" cy="24" r="20" stroke="#8a4bff" stroke-width="3" stroke-dasharray="9 6"/>'),
};
export const ICON = {
  left: s('<path d="M31 8 13 24l18 16" stroke="currentColor" stroke-width="7"/>'), right: s('<path d="m17 8 18 16-18 16" stroke="currentColor" stroke-width="7"/>'),
  gas: s('<rect x="15" y="5" width="18" height="36" rx="5" fill="currentColor"/><path d="M19 13h10M19 20h10M19 27h10M19 34h10" stroke="#0f1218" stroke-width="2.6"/>'),
  brake: s('<rect x="8" y="13" width="32" height="20" rx="5" fill="currentColor"/><path d="M15 18v10M21 18v10M27 18v10M33 18v10" stroke="#0f1218" stroke-width="2.6"/>'),
  drift: s('<path d="M8 40c1-15 8-23 23-25" stroke="currentColor" stroke-width="4"/><path d="M19 42c1-10 5-15 15-17" stroke="currentColor" stroke-width="4"/><path d="m28 6 12 9-11 9" stroke="currentColor" stroke-width="4"/>'),
  boost: s('<path d="m8 36 16-13 16 13M8 24l16-13 16 13" stroke="currentColor" stroke-width="6"/>'),
  pause: s('<path d="M17 11v26M31 11v26" stroke="currentColor" stroke-width="6"/>'), back: s('<path d="M29 10 15 24l14 14" stroke="currentColor" stroke-width="5"/>'),
  gear: s('<circle cx="24" cy="24" r="7" stroke="currentColor" stroke-width="4"/><path d="M24 5v7M24 36v7M5 24h7M36 24h7M10.500 10.500l5 5M32.500 32.500l5 5M37.500 10.500l-5 5M15.500 32.500l-5 5" stroke="currentColor" stroke-width="5"/>'),
  full: s('<path d="M8 18V8h10M30 8h10v10M40 30v10H30M18 40H8V30" stroke="currentColor" stroke-width="4"/>'),
};
