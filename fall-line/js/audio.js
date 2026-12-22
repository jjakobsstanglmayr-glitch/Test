// All sound is synthesised: wind, snow under the base, fabric, impacts.
export class Audio {
  start() {
    if (this.c) { this.c.resume(); return; } let C; try { C = this.c = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const b = C.createBuffer(2, C.sampleRate * 4, C.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = l * .97 + w * .03; d[i] = w * .5 + l * 3; } }
    this.m = C.createGain(); this.m.gain.value = .55; const cp = C.createDynamicsCompressor(); this.m.connect(cp).connect(C.destination); this.b = b;
    const ch = (type, f, q) => { const s = C.createBufferSource(); s.buffer = b; s.loop = true; const F = C.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const g = C.createGain(); g.gain.value = 0; s.connect(F).connect(g).connect(this.m); s.start(0, Math.random() * 3); return { F, g, s }; };
    this.wind = ch('bandpass', 400, .6); this.low = ch('lowpass', 140, .4); this.snow = ch('bandpass', 1500, .5); this.hiss = ch('highpass', 4200, .3); this.flap = ch('bandpass', 260, 1.4); this.lfo = C.createOscillator(); this.lg = C.createGain(); this.lg.gain.value = 0; this.lfo.frequency.value = 27; this.lfo.connect(this.lg).connect(this.flap.g.gain); this.lfo.start();
  }
  set(sp, slip, ground, wing, t) {
    if (!this.c) return; const n = this.c.currentTime, S = (p, v) => p.setTargetAtTime(v, n, .06), k = Math.min(1.6, sp / 32), gu = 1 + .18 * Math.sin(t * .9) + .1 * Math.sin(t * 2.3);
    S(this.wind.g.gain, (.02 + .30 * k * k) * gu); S(this.wind.F.frequency, 260 + 720 * k * gu); S(this.low.g.gain, .05 + .45 * k * k); S(this.snow.g.gain, ground ? Math.min(.5, .05 * Math.min(1, sp / 6) + .34 * slip * Math.min(1, sp / 9)) : 0); S(this.snow.F.frequency, 650 + 900 * slip + sp * 22); S(this.hiss.g.gain, ground ? Math.min(.14, .012 * Math.min(1, sp / 6) + .07 * slip * Math.min(1, sp / 12)) : 0); S(this.flap.g.gain, wing ? .16 * k : 0); S(this.lg.gain, wing ? .12 * k : 0);
  }
  hit(f, v, d, type = 'lowpass') { if (!this.c) return; const C = this.c, s = C.createBufferSource(); s.buffer = this.b; const F = C.createBiquadFilter(); F.type = type; F.frequency.setValueAtTime(f, C.currentTime); F.frequency.exponentialRampToValueAtTime(f * .25, C.currentTime + d); const g = C.createGain(); g.gain.setValueAtTime(v, C.currentTime); g.gain.exponentialRampToValueAtTime(.001, C.currentTime + d); s.connect(F).connect(g).connect(this.m); s.start(0, Math.random() * 3, d); }
  tone(f, v = .05) { if (!this.c) return; const C = this.c, o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(v, C.currentTime); g.gain.exponentialRampToValueAtTime(.0005, C.currentTime + .5); o.connect(g).connect(this.m); o.start(); o.stop(C.currentTime + .5); }
}
