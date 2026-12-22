export type Aktion = 'springen' | 'handeln' | 'schleichen' | 'pause' | 'leistung' | 'zaubern' | 'tagebuch' | 'zauberVor' | 'zauberZurueck';

/** Tasten nach ihrer Lage auf der Tastatur (KeyboardEvent.code). */
export const TASTEN = {
  vor: ['KeyW', 'ArrowUp'],
  zurueck: ['KeyS', 'ArrowDown'],
  links: ['KeyA', 'ArrowLeft'],
  rechts: ['KeyD', 'ArrowRight'],
  rennen: ['ShiftLeft', 'ShiftRight'],
} as const;

export const AKTIONSTASTEN: Record<string, Aktion> = {
  Space: 'springen',
  KeyE: 'handeln',
  KeyC: 'schleichen',
  KeyQ: 'zaubern',
  KeyR: 'zauberVor',
  Tab: 'tagebuch',
  KeyT: 'tagebuch',
  Escape: 'pause',
  F3: 'leistung',
};

/** Tastennummern der Standardbelegung (Gamepad API). */
export const GAMEPAD: Record<number, Aktion> = {
  0: 'springen',
  1: 'schleichen',
  2: 'handeln',
  3: 'zaubern',
  8: 'tagebuch',
  14: 'zauberZurueck',
  15: 'zauberVor',
  9: 'pause',
};
export const GAMEPAD_RENNEN = [7, 10];

export const TOUCHHILFE: [geste: string, wirkung: string][] = [
  ['Links ziehen', 'Gehen'],
  ['Links weit ziehen', 'Rennen'],
  ['Rechts wischen', 'Umsehen'],
  ['Rechts zwei Finger', 'Kamera näher oder weiter'],
  ['Stern antippen', 'Zaubern, daneben den Zauber wechseln'],
  ['Hinweis antippen', 'Reden, öffnen, hinsetzen'],
  ['Buch antippen', 'Tagebuch: Aufgaben, Zauber, Leute'],
];

export const STEUERUNGSHILFE: [taste: string, gamepad: string, wirkung: string][] = [
  ['W A S D', 'Linker Stick', 'Gehen'],
  ['Maus', 'Rechter Stick', 'Umsehen'],
  ['Mausrad', '', 'Kamera näher oder weiter'],
  ['Umschalt', 'RT', 'Rennen'],
  ['C', 'B', 'Schleichen ein/aus'],
  ['Leertaste', 'A', 'Springen'],
  ['Q', 'Y', 'Zaubern'],
  ['R', 'Steuerkreuz', 'Zauber wechseln'],
  ['Tab', 'Ansicht', 'Tagebuch'],
  ['E', 'X', 'Reden, öffnen, hinsetzen'],
  ['Esc', 'Start', 'Pause und Optionen'],
];
