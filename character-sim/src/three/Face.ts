/** Mimik: Emotion + Lippenbewegung + Blinzeln + Blick, ausgegeben als ARKit-Blendshapes */
export const EMOTIONS = ['neutral', 'freude', 'lachen', 'traurig', 'wütend', 'überrascht', 'verlegen', 'genervt', 'zuneigung', 'ängstlich', 'angeekelt', 'nachdenklich', 'stolz'] as const;
export type Emotion = (typeof EMOTIONS)[number];
type W = Record<string, number>;
const lr = (o: W): W => Object.fromEntries(Object.entries(o).flatMap(([k, v]) => (k.endsWith('*') ? [[k.slice(0, -1) + 'Left', v], [k.slice(0, -1) + 'Right', v]] : [[k, v]])));
const PRESET: Record<Emotion, W> = {
  neutral: lr({ 'mouthSmile*': 0.16, browInnerUp: 0.12, 'browOuterUp*': 0.12, 'eyeSquint*': 0.05 }),
  freude: lr({ 'mouthSmile*': 0.62, 'cheekSquint*': 0.4, 'eyeSquint*': 0.22, browInnerUp: 0.12, 'mouthDimple*': 0.15 }),
  lachen: lr({ 'mouthSmile*': 0.85, 'cheekSquint*': 0.7, 'eyeSquint*': 0.5, jawOpen: 0.26, 'mouthUpperUp*': 0.25, browInnerUp: 0.2 }),
  traurig: lr({ 'mouthFrown*': 0.55, browInnerUp: 0.75, mouthShrugLower: 0.3, 'eyeSquint*': 0.15, 'eyeLookDown*': 0.15 }),
  wütend: lr({ 'browDown*': 0.85, 'noseSneer*': 0.35, 'mouthPress*': 0.45, 'eyeSquint*': 0.35, 'mouthFrown*': 0.25 }),
  überrascht: lr({ browInnerUp: 0.8, 'browOuterUp*': 0.75, 'eyeWide*': 0.7, jawOpen: 0.25, mouthFunnel: 0.15 }),
  verlegen: lr({ 'mouthSmile*': 0.32, 'mouthPress*': 0.3, browInnerUp: 0.4, 'eyeLookDown*': 0.25, 'cheekSquint*': 0.2, mouthRollLower: 0.15 }),
  genervt: lr({ 'browDown*': 0.4, browOuterUpLeft: 0.3, 'mouthFrown*': 0.2, mouthLeft: 0.25, 'eyeSquint*': 0.35, mouthPressRight: 0.3 }),
  zuneigung: lr({ 'mouthSmile*': 0.42, 'eyeSquint*': 0.2, browInnerUp: 0.28, 'cheekSquint*': 0.22 }),
  ängstlich: lr({ browInnerUp: 0.9, 'eyeWide*': 0.5, 'mouthStretch*': 0.4, jawOpen: 0.08, 'mouthFrown*': 0.15 }),
  angeekelt: lr({ 'noseSneer*': 0.8, 'mouthUpperUp*': 0.4, 'browDown*': 0.4, 'eyeSquint*': 0.4, 'mouthFrown*': 0.3 }),
  nachdenklich: lr({ browOuterUpRight: 0.45, browDownLeft: 0.3, mouthRight: 0.2, 'mouthPress*': 0.25, mouthPucker: 0.12 }),
  stolz: lr({ 'mouthSmile*': 0.4, 'browOuterUp*': 0.2, 'eyeSquint*': 0.25, mouthClose: 0, 'mouthDimple*': 0.3 }),
};
const VIS: Record<string, W> = {
  sil: {}, A: { jawOpen: 0.5, mouthLowerDownLeft: 0.25, mouthLowerDownRight: 0.25 }, E: lr({ jawOpen: 0.24, 'mouthStretch*': 0.35, 'mouthSmile*': 0.15 }), I: lr({ jawOpen: 0.13, 'mouthStretch*': 0.42, 'mouthSmile*': 0.25 }),
  O: { jawOpen: 0.32, mouthFunnel: 0.6 }, U: { jawOpen: 0.14, mouthPucker: 0.75 }, M: { mouthPressLeft: 0.35, mouthPressRight: 0.35, mouthRollLower: 0.2, mouthRollUpper: 0.2 },
  F: { mouthRollLower: 0.45, jawOpen: 0.06, mouthUpperUpLeft: 0.15, mouthUpperUpRight: 0.15 }, L: { jawOpen: 0.2, tongueOut: 0.12 }, S: lr({ jawOpen: 0.07, 'mouthStretch*': 0.25 }), R: { jawOpen: 0.16, mouthFunnel: 0.25 },
};
const LETTER: Record<string, string> = { a: 'A', ä: 'E', e: 'E', i: 'I', y: 'I', j: 'I', o: 'O', ö: 'O', u: 'U', ü: 'U', w: 'F', f: 'F', v: 'F', m: 'M', b: 'M', p: 'M', l: 'L', n: 'L', d: 'L', t: 'S', s: 'S', z: 'S', c: 'S', ß: 'S', r: 'R', g: 'R', k: 'R', h: 'A', q: 'U', x: 'S' };

export class Face {
  emotion: Emotion = 'neutral'; intensity = 1;
  drunk = 0; tired = 0; asleep = false; pain = 0;
  gazeYaw = 0; gazePitch = 0; chewing = false;
  private cur: W = {}; private T = 0; private nextBlink = 1.5; private blink = -1; private sac = { x: 0, y: 0, t: 0 };
  private speech: { text: string; t: number; cps: number } | null = null;
  get speaking() { return !!this.speech; }

  speak(text: string, cps = 14) { this.speech = { text: text.toLowerCase(), t: 0, cps }; }
  /** Sprachausgabe meldet Wortgrenzen – damit bleibt der Mund synchron */
  syncTo(charIndex: number) { if (this.speech) this.speech.t = charIndex / this.speech.cps; }
  stop() { this.speech = null; }

  update(dt: number, out: W) {
    this.T += dt; const T = this.T, g: W = {}, add = (o: W, k: number) => { for (const n in o) g[n] = (g[n] ?? 0) + o[n] * k; };
    const talk = this.speech ? 1 : 0;
    if (!this.asleep) {
      const e = PRESET[this.emotion], damp = this.intensity * (1 - this.drunk * 0.25);
      for (const n in e) g[n] = e[n] * damp * (talk && /jawOpen|mouthPress|mouthRoll|mouthFunnel|mouthPucker/.test(n) ? 0.3 : talk && n.startsWith('mouth') ? 0.65 : 1);
      add({ browInnerUp: 0.05 * Math.sin(T * 0.7), mouthLeft: 0.03 * Math.sin(T * 0.43) }, 1);
    }
    if (this.speech) {
      const s = this.speech; s.t += dt; const p = s.t * s.cps, i = Math.floor(p), f = p - i;
      if (i >= s.text.length) this.speech = null;
      else {
        const a = VIS[LETTER[s.text[i]] ?? 'sil'], b = VIS[LETTER[s.text[i + 1]] ?? 'sil'], amp = 0.95 - this.drunk * 0.25;
        add(a, (1 - f) * amp); add(b, f * amp);
        add({ browOuterUpLeft: 0.12, browOuterUpRight: 0.12 }, Math.max(0, Math.sin(T * 1.9)));
      }
    }
    if (this.chewing) add({ jawOpen: 0.12 + 0.12 * Math.sin(T * 8), mouthClose: 0.12, mouthPressLeft: 0.2, mouthPressRight: 0.2, cheekPuff: 0.12, jawLeft: 0.12 * Math.sin(T * 4) }, 1);
    if (this.pain) add(lr({ 'browDown*': 0.5, 'eyeSquint*': 0.6, 'mouthStretch*': 0.4 }), this.pain);
    // Augen
    let lid = this.tired * 0.32 + this.drunk * 0.38;
    this.nextBlink -= dt; if (this.nextBlink < 0) { this.blink = 0; this.nextBlink = 1.6 + Math.random() * 4 - this.tired; }
    if (this.blink >= 0) { this.blink += dt / (0.17 + (this.drunk + this.tired) * 0.2); if (this.blink > 1) this.blink = -1; else lid = Math.max(lid, Math.sin(this.blink * Math.PI) ** 0.6); }
    if (this.asleep) lid = 1;
    const wide = Math.max(g.eyeWideLeft ?? 0, 0); g.eyeWideLeft = g.eyeWideRight = wide * (1 - lid);
    this.sac.t -= dt; if (this.sac.t < 0) this.sac = { x: (Math.random() - 0.5) * 0.1, y: (Math.random() - 0.5) * 0.06, t: 0.5 + Math.random() * 2.2 };
    const drift = this.drunk * 0.16, gx = this.gazeYaw + this.sac.x + Math.sin(T * 1.3) * drift, gy = this.gazePitch + this.sac.y + Math.sin(T * 0.9) * drift * 0.5;
    // Blickrichtung: +x = linke Seite der Figur
    const h = 1 / 0.6, v = 1 / 0.45, cross = this.drunk * 0.06;
    const eye = (side: 'Left' | 'Right', yaw: number) => { const o = side === 'Left' ? yaw : -yaw; g[`eyeLookOut${side}`] = Math.max(0, o) * h; g[`eyeLookIn${side}`] = Math.max(0, -o) * h; g[`eyeLookDown${side}`] = (g[`eyeLookDown${side}`] ?? 0) + Math.max(0, gy) * v; g[`eyeLookUp${side}`] = Math.max(0, -gy) * v; };
    eye('Left', gx - cross); eye('Right', gx + cross);
    if (this.asleep) g.jawOpen = 0.05 + 0.02 * Math.sin(T * 1.3);
    const fastLid = 1 - Math.exp(-dt * 40), fast = 1 - Math.exp(-dt * 22), slow = 1 - Math.exp(-dt * 6);
    g.eyeBlinkLeft = Math.min(1, lid); g.eyeBlinkRight = Math.min(1, lid + this.drunk * 0.06 * (lid < 0.9 ? 1 : 0));
    for (const n of new Set([...Object.keys(this.cur), ...Object.keys(g)])) {
      const k = n.startsWith('eyeBlink') ? fastLid : n.startsWith('eyeLook') ? 1 - Math.exp(-dt * 30) : /jaw|mouth|tongue/.test(n) && talk ? fast : slow;
      this.cur[n] = (this.cur[n] ?? 0) + ((g[n] ?? 0) - (this.cur[n] ?? 0)) * k;
    }
    // Lidschluss und starkes Zusammenkneifen nicht addieren
    Object.assign(out, this.cur); out.eyeSquintLeft = (this.cur.eyeSquintLeft ?? 0) * (1 - lid * 0.8); out.eyeSquintRight = (this.cur.eyeSquintRight ?? 0) * (1 - lid * 0.8);
  }
}
