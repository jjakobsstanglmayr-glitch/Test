import { clamp, clamp01, lerp, makeRng } from './math';
import { settings } from './settings';

type Sfx = 'count' | 'go' | 'boost' | 'pad' | 'pickup' | 'ready' | 'rocket' | 'oil' | 'bomb' | 'shield' | 'turbo' | 'shock' | 'explosion' | 'hit' | 'block' | 'crash' | 'bump' | 'land' | 'lap' | 'finish' | 'click' | 'reset' | 'warn';
interface Song { bpm: number; root: number; chords: number[][]; bass: number[]; lead: (number | null)[]; wave: OscillatorType; kick: number[]; hat: number; swing?: number }

const MIN = [0, 3, 7, 10], MAJ = [0, 4, 7, 11], SUS = [0, 5, 7, 10];
const ch = (o: number, c: number[]) => c.map((x) => x + o), N = null;
const SONGS: Record<string, Song> = {
  menu: { bpm: 96, root: 45, chords: [ch(0, MIN), ch(-4, MAJ), ch(3, MAJ), ch(-2, SUS)], bass: [0, N as never, 0, 7], lead: [12, N, 15, N, 19, N, N, 17, N, 15, N, 12, N, N, 10, N], wave: 'triangle', kick: [0, 8], hat: 4 },
  '0': { bpm: 132, root: 40, chords: [ch(0, SUS), ch(3, MAJ), ch(5, MAJ), ch(-2, MAJ)], bass: [0, 0, 7, 0, 10, 0, 7, 5], lead: [12, N, 15, 17, N, 19, N, 17, 15, N, 12, N, 10, N, 12, N], wave: 'sawtooth', kick: [0, 6, 8, 14], hat: 2 },
  '1': { bpm: 126, root: 43, chords: [ch(0, MAJ), ch(9, MIN), ch(5, MAJ), ch(7, SUS)], bass: [0, 7, 12, 7, 0, 7, 12, 14], lead: [16, N, N, 19, N, 16, 14, N, 12, N, 14, 16, N, N, 7, N], wave: 'square', kick: [0, 4, 8, 12], hat: 2 },
  '2': { bpm: 120, root: 42, chords: [ch(0, MIN), ch(8, MAJ), ch(3, MAJ), ch(10, MAJ)], bass: [0, 0, 12, 0, 7, 0, 12, 7], lead: [19, N, N, N, 15, N, 14, N, 12, N, N, N, 14, N, 15, N], wave: 'triangle', kick: [0, 8, 10], hat: 2 },
  '3': { bpm: 138, root: 41, chords: [ch(0, MIN), ch(0, MIN), ch(8, MAJ), ch(10, MAJ)], bass: [0, 12, 0, 12, 0, 12, 0, 10], lead: [12, 15, 19, 24, 19, 15, 12, N, 14, 15, 19, N, 22, N, 19, 15], wave: 'sawtooth', kick: [0, 4, 8, 12], hat: 2 },
};

/** Sämtliche Klänge werden synthetisiert, es gibt keine Audiodateien. */
export class Audio {
  private ctx: AudioContext | null = null; private master!: GainNode; private musicG!: GainNode; private sfxG!: GainNode; private noise!: AudioBuffer;
  private eng: { o: OscillatorNode[]; f: BiquadFilterNode; g: GainNode; nf: BiquadFilterNode; ng: GainNode } | null = null;
  private opp: { o: OscillatorNode; f: BiquadFilterNode; g: GainNode; p: StereoPannerNode } | null = null;
  private skid: { f: BiquadFilterNode; g: GainNode } | null = null; private wind: GainNode | null = null;
  private song: Song | null = null; private step = 0; private next = 0; private timer = 0; private gear = 1; private rpm = 0.2; private rng = makeRng(4); private last = new Map<Sfx, number>();

  /** Erst nach einer Berührung erlaubt (iOS). */
  unlock() {
    if (!this.ctx) {
      const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!A) return;
      const c = (this.ctx = new A({ latencyHint: 'interactive' })), comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(c.destination);
      this.master = c.createGain(); this.master.connect(comp); this.musicG = c.createGain(); this.musicG.connect(this.master); this.sfxG = c.createGain(); this.sfxG.connect(this.master);
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.volumes(); if (this.song) this.next = c.currentTime + 0.1; this.timer = window.setInterval(() => this.sequence(), 60); void this.timer;
    }
    if (this.ctx.state !== 'running') void this.ctx.resume();
  }
  volumes() { if (!this.ctx) return; const t = this.ctx.currentTime; this.master.gain.setTargetAtTime(settings.master, t, 0.03); this.musicG.gain.setTargetAtTime(settings.music * 0.5, t, 0.03); this.sfxG.gain.setTargetAtTime(settings.sfx, t, 0.03); }
  suspend(on: boolean) { if (!this.ctx) return; if (on) void this.ctx.suspend(); else void this.ctx.resume(); }

  // ---------- Motor ----------
  startEngine(tone: number) {
    this.stopEngine(); const c = this.ctx; if (!c) return;
    const g = c.createGain(); g.gain.value = 0; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.4; const sh = c.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh(((i - 128) / 128) * 2.6); sh.curve = cv; sh.connect(f); f.connect(g); g.connect(this.sfxG);
    const o = [1, 0.5, 2.01].map((_, i) => { const q = c.createOscillator(), a = c.createGain(); q.type = i === 1 ? 'square' : 'sawtooth'; a.gain.value = [0.5, 0.42, 0.14][i]; q.connect(a); a.connect(sh); q.start(); return q; });
    const nf = c.createBiquadFilter(), ng = c.createGain(); nf.type = 'bandpass'; nf.Q.value = 0.8; ng.gain.value = 0; this.loop().connect(nf); nf.connect(ng); ng.connect(g);
    this.eng = { o, f, g, nf, ng }; this.tone = tone;
    const oo = c.createOscillator(), of = c.createBiquadFilter(), og = c.createGain(), op = c.createStereoPanner(); oo.type = 'sawtooth'; of.type = 'lowpass'; og.gain.value = 0; oo.connect(of); of.connect(og); og.connect(op); op.connect(this.sfxG); oo.start(); this.opp = { o: oo, f: of, g: og, p: op };
    const sf = c.createBiquadFilter(), sg = c.createGain(); sf.type = 'bandpass'; sf.Q.value = 5; sg.gain.value = 0; this.loop().connect(sf); sf.connect(sg); sg.connect(this.sfxG); this.skid = { f: sf, g: sg };
    const wf = c.createBiquadFilter(), wg = c.createGain(); wf.type = 'lowpass'; wf.frequency.value = 700; wg.gain.value = 0; this.loop().connect(wf); wf.connect(wg); wg.connect(this.sfxG); this.wind = wg;
  }
  private tone = 1; private loops: AudioBufferSourceNode[] = [];
  private loop() { const s = this.ctx!.createBufferSource(); s.buffer = this.noise; s.loop = true; s.start(0, Math.random()); this.loops.push(s); return s; }
  stopEngine() { if (!this.eng || !this.ctx) return; const t = this.ctx.currentTime; for (const g of [this.eng.g, this.opp!.g, this.skid!.g, this.wind!]) g.gain.setTargetAtTime(0, t, 0.08); for (const o of [...this.eng.o, this.opp!.o]) o.stop(t + 0.5); for (const l of this.loops) l.stop(t + 0.5); this.loops = []; this.eng = null; this.opp = null; this.skid = null; this.wind = null; }

  engine(p: { v: number; top: number; gas: boolean; boost: boolean; air: boolean; slip: number; off: number; ice: boolean; near: { d: number; pan: number; v: number; rel: number } | null }) {
    if (!this.eng || !this.ctx) return; const t = this.ctx.currentTime, r = clamp01(p.v / p.top), G = [0, 0.2, 0.38, 0.57, 0.77, 1.02];
    // Gedachte Gangwechsel: Drehzahl fällt beim Hochschalten
    if (r > G[this.gear] && this.gear < 5) this.gear++; else if (this.gear > 1 && r < G[this.gear - 1] - 0.05) this.gear--;
    let target = 0.32 + 0.68 * clamp01((r - G[this.gear - 1] * 0.62) / (G[this.gear] - G[this.gear - 1] * 0.62)); if (p.v < 3) target = p.gas ? 0.75 : 0.2; if (p.air && p.gas) target = 1.12; if (p.boost) target *= 1.13;
    this.rpm = lerp(this.rpm, target, 0.16); const f = (42 + 128 * this.rpm) * this.tone, S = (a: AudioParam, v: number, k = 0.03) => a.setTargetAtTime(v, t, k);
    this.eng.o.forEach((o, i) => S(o.frequency, f * [1, 0.5, 2.01][i])); S(this.eng.f.frequency, 260 + this.rpm * (p.gas ? 2100 : 800) + (p.boost ? 1300 : 0)); S(this.eng.g.gain, (p.gas ? 0.2 : 0.11) + (p.boost ? 0.05 : 0), 0.06); S(this.eng.nf.frequency, 500 + this.rpm * 1900); S(this.eng.ng.gain, p.boost ? 1.1 : p.gas ? 0.35 : 0.12);
    const sl = p.air ? 0 : clamp01((Math.abs(p.slip) - 0.09) / 0.3) * clamp01(p.v / 14); S(this.skid!.f.frequency, p.off > 0.3 || p.ice ? 420 : 1050 + p.v * 9 + Math.sin(t * 31) * 60); S(this.skid!.g.gain, Math.max(sl * (p.ice ? 0.35 : 0.55), p.off * clamp01(p.v / 30) * 0.5), 0.05); S(this.wind!.gain, r * r * 0.2, 0.1);
    const n = p.near; S(this.opp!.g.gain, n ? clamp01(1 - n.d / 48) ** 2 * 0.17 : 0, 0.06); if (n) { S(this.opp!.o.frequency, (48 + 95 * clamp01(n.v / 65)) * (1 + clamp(n.rel, -40, 40) / 300)); S(this.opp!.f.frequency, 500 + 1300 * clamp01(1 - n.d / 45)); S(this.opp!.p.pan, clamp(n.pan, -1, 1)); }
  }

  // ---------- Effekte ----------
  play(s: Sfx, vol = 1, pan = 0) {
    const c = this.ctx; if (!c || c.state !== 'running' || vol < 0.03) return; const t = c.currentTime; if (t - (this.last.get(s) ?? -9) < 0.045) return; this.last.set(s, t);
    const out = c.createGain(), pn = c.createStereoPanner(); out.gain.value = vol; pn.pan.value = clamp(pan, -1, 1); out.connect(pn); pn.connect(this.sfxG);
    const tone = (ty: OscillatorType, f0: number, f1: number, d: number, g: number, at = 0) => { const o = c.createOscillator(), a = c.createGain(); o.type = ty; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + at + d); a.gain.setValueAtTime(0, t + at); a.gain.linearRampToValueAtTime(g, t + at + 0.008); a.gain.exponentialRampToValueAtTime(0.001, t + at + d); o.connect(a); a.connect(out); o.start(t + at); o.stop(t + at + d + 0.02); };
    const nz = (ty: BiquadFilterType, f0: number, f1: number, d: number, g: number, q = 0.8, at = 0) => { const b = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); b.buffer = this.noise; f.type = ty; f.Q.value = q; f.frequency.setValueAtTime(f0, t + at); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + at + d); a.gain.setValueAtTime(g, t + at); a.gain.exponentialRampToValueAtTime(0.001, t + at + d); b.connect(f); f.connect(a); a.connect(out); b.start(t + at, Math.random()); b.stop(t + at + d + 0.02); };
    switch (s) {
      case 'count': tone('square', 440, 438, 0.24, 0.22); tone('sine', 880, 878, 0.3, 0.2); break;
      case 'go': tone('square', 880, 878, 0.6, 0.24); tone('sine', 1760, 1750, 0.7, 0.2); tone('sawtooth', 440, 440, 0.5, 0.12); break;
      case 'boost': nz('bandpass', 400, 3200, 0.8, 0.8, 1.2); tone('sawtooth', 90, 380, 0.5, 0.2); break;
      case 'pad': nz('bandpass', 700, 2600, 0.45, 0.5, 1.5); tone('triangle', 330, 990, 0.3, 0.25); break;
      case 'pickup': [660, 880, 1320].forEach((f, i) => tone('triangle', f, f, 0.16, 0.26, i * 0.055)); break;
      case 'ready': tone('sine', 1047, 1047, 0.12, 0.25); tone('sine', 1568, 1568, 0.22, 0.25, 0.08); break;
      case 'rocket': nz('bandpass', 2600, 500, 0.9, 0.7, 1); tone('sawtooth', 700, 120, 0.5, 0.16); break;
      case 'oil': tone('sine', 420, 90, 0.35, 0.4); nz('lowpass', 900, 200, 0.3, 0.35); break;
      case 'bomb': tone('triangle', 260, 620, 0.3, 0.35); break;
      case 'shield': tone('sine', 420, 1260, 0.45, 0.25); tone('sine', 632, 1890, 0.5, 0.14); break;
      case 'turbo': nz('bandpass', 300, 4600, 1.2, 0.9, 1.1); tone('sawtooth', 110, 620, 0.8, 0.2); break;
      case 'shock': tone('sine', 190, 32, 0.8, 0.8); nz('lowpass', 2600, 120, 0.7, 0.6); break;
      case 'explosion': tone('sine', 130, 28, 0.7, 0.9); nz('lowpass', 3200, 90, 0.95, 1); break;
      case 'hit': tone('sawtooth', 640, 110, 0.6, 0.22); nz('bandpass', 1500, 500, 0.7, 0.5, 4); break;
      case 'block': tone('sine', 1500, 420, 0.4, 0.3); nz('highpass', 4000, 6500, 0.35, 0.3); break;
      case 'crash': tone('triangle', 150, 45, 0.25, 0.6); nz('lowpass', 2700, 260, 0.35, 0.8); nz('bandpass', 3400, 1800, 0.2, 0.3, 6); break;
      case 'bump': tone('triangle', 120, 60, 0.13, 0.5); nz('lowpass', 1500, 300, 0.13, 0.4); break;
      case 'land': tone('sine', 95, 38, 0.24, 0.8); nz('lowpass', 750, 150, 0.2, 0.5); break;
      case 'lap': [784, 988, 1175].forEach((f, i) => tone('triangle', f, f, 0.2, 0.22, i * 0.08)); break;
      case 'finish': [523, 659, 784, 1047, 1319].forEach((f, i) => { tone('square', f, f, 0.34, 0.12, i * 0.12); tone('triangle', f, f, 0.5, 0.22, i * 0.12); }); break;
      case 'click': tone('triangle', 900, 620, 0.06, 0.24); break;
      case 'reset': tone('sine', 300, 900, 0.3, 0.25); break;
      case 'warn': tone('square', 1250, 1250, 0.07, 0.13); break;
    }
  }

  // ---------- Musik ----------
  music(id: string | null) { this.song = id ? SONGS[id] : null; this.step = 0; if (this.ctx) this.next = this.ctx.currentTime + 0.12; }
  private sequence() {
    const c = this.ctx, s = this.song; if (!c || !s || c.state !== 'running') return; if (this.next < c.currentTime - 0.4) this.next = c.currentTime + 0.05;
    const d16 = 60 / s.bpm / 4;
    while (this.next < c.currentTime + 0.2) {
      const t = this.next, i = this.step % 16, bar = Math.floor(this.step / 16), chord = s.chords[bar % s.chords.length], full = bar % 16 >= 4, hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
      const v = (ty: OscillatorType, n: number, d: number, g: number, cut: number, det = 0) => { const o = c.createOscillator(), a = c.createGain(), f = c.createBiquadFilter(); o.type = ty; o.frequency.value = hz(n); o.detune.value = det; f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.006); a.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(f); f.connect(a); a.connect(this.musicG); o.start(t); o.stop(t + d + 0.02); };
      const nz = (hp: number, d: number, g: number) => { const b = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); b.buffer = this.noise; f.type = 'highpass'; f.frequency.value = hp; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + d); b.connect(f); f.connect(a); a.connect(this.musicG); b.start(t, this.rng()); b.stop(t + d + 0.02); };
      if (s.kick.includes(i)) { const o = c.createOscillator(), a = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13); a.gain.setValueAtTime(0.85, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.24); o.connect(a); a.connect(this.musicG); o.start(t); o.stop(t + 0.26); }
      if (full && (i === 4 || i === 12)) { nz(1500, 0.17, 0.42); v('triangle', 57, 0.1, 0.25, 1400); } if (i % s.hat === 0) nz(7500, i % 4 === 2 ? 0.09 : 0.035, 0.15); if (bar % 8 === 7 && i > 11) nz(1800, 0.09, 0.3);
      if (i % 2 === 0) { const b = s.bass[(i / 2) % s.bass.length]; if (b !== null && b !== undefined) v('sawtooth', s.root + chord[0] + b - (b > 11 ? 0 : 0), d16 * 1.9, 0.34, 620); }
      if (i % 8 === 0 || (full && i % 8 === 6)) for (const n of chord) v('sawtooth', s.root + 24 + n, d16 * (i % 8 ? 1.6 : 5), 0.055, 1700, (this.rng() - 0.5) * 14);
      if (full) { const l = s.lead[(i + (bar % 2 ? 8 : 0)) % 16]; if (l !== null && !(bar % 4 === 3 && i > 9)) { v(s.wave, s.root + 24 + l, d16 * 2.4, 0.13, 2600); v(s.wave, s.root + 24 + l, d16 * 2, 0.05, 1500, 9); } }
      this.step++; this.next += d16;
    }
  }
}
