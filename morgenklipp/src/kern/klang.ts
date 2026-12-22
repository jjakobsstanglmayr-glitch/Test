/** Klänge und Musik entstehen vollständig im Browser, es gibt keine Tondateien. */
type Stimmung = 'burg' | 'raum' | 'wald' | 'nacht' | 'hoehle' | 'dorf';
const LEITERN: Record<Stimmung, { grund: number; stufen: number[]; dichte: number; tempo: number }> = {
  burg: { grund: 62, stufen: [0, 2, 4, 6, 7, 9, 11], dichte: 0.55, tempo: 0.32 },
  raum: { grund: 60, stufen: [0, 2, 4, 7, 9], dichte: 0.42, tempo: 0.38 },
  wald: { grund: 57, stufen: [0, 2, 3, 5, 7, 9, 10], dichte: 0.4, tempo: 0.36 },
  nacht: { grund: 57, stufen: [0, 3, 5, 7, 10], dichte: 0.22, tempo: 0.46 },
  hoehle: { grund: 50, stufen: [0, 2, 3, 7, 8], dichte: 0.25, tempo: 0.5 },
  dorf: { grund: 65, stufen: [0, 2, 4, 5, 7, 9], dichte: 0.5, tempo: 0.3 },
};
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

export class Klang {
  private ctx?: AudioContext;
  private musik!: GainNode;
  private effekte!: GainNode;
  private hall!: ConvolverNode;
  private naechster = 0;
  private schlag = 0;
  private stufe = 3;
  private akkord = 0;
  private stimmung: Stimmung = 'burg';
  musikLaut = 0.5;
  effektLaut = 0.7;
  /** Solange ein Minispiel eigene Töne spielt */
  leise = false;

  /** Muss aus einem Klick oder Tastendruck gerufen werden. */
  starte(): void {
    try {
      if (this.ctx) {
        void this.ctx.resume();
        return;
      }
      const c = (this.ctx = new AudioContext());
      const aus = c.createDynamicsCompressor();
      aus.connect(c.destination);
      this.hall = c.createConvolver();
      const n = Math.floor(c.sampleRate * 2.4);
      const puffer = c.createBuffer(2, n, c.sampleRate);
      for (let k = 0; k < 2; k++) {
        const d = puffer.getChannelData(k);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
      }
      this.hall.buffer = puffer;
      const nass = c.createGain();
      nass.gain.value = 0.35;
      this.hall.connect(nass).connect(aus);
      this.musik = c.createGain();
      this.effekte = c.createGain();
      for (const g of [this.musik, this.effekte]) {
        g.connect(aus);
        g.connect(this.hall);
      }
      this.setzeLautstaerke(this.musikLaut, this.effektLaut);
      setInterval(() => this.komponiere(), 120);
    } catch {
      this.ctx = undefined;
    }
  }

  pausiere(an: boolean): void {
    if (this.ctx) void (an ? this.ctx.suspend() : this.ctx.resume());
  }

  setzeLautstaerke(musik: number, effekt: number): void {
    this.musikLaut = musik;
    this.effektLaut = effekt;
    if (!this.ctx) return;
    this.musik.gain.setTargetAtTime(musik * 0.5, this.ctx.currentTime, 0.2);
    this.effekte.gain.setTargetAtTime(effekt, this.ctx.currentTime, 0.05);
  }

  setzeStimmung(s: Stimmung): void {
    this.stimmung = s;
  }

  private ton(ziel: AudioNode, frequenz: number, ab: number, dauer: number, laut: number, form: OscillatorType = 'triangle', anstieg = 0.005): void {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = form;
    o.frequency.value = frequenz;
    g.gain.setValueAtTime(0, ab);
    g.gain.linearRampToValueAtTime(laut, ab + anstieg);
    g.gain.exponentialRampToValueAtTime(0.0001, ab + dauer);
    o.connect(g).connect(ziel);
    o.start(ab);
    o.stop(ab + dauer + 0.05);
  }

  /** Harfe über ruhigen Flächen, nie zweimal gleich. */
  private komponiere(): void {
    const c = this.ctx;
    if (!c || c.state !== 'running' || this.leise || this.musikLaut <= 0) return;
    const l = LEITERN[this.stimmung];
    if (this.naechster < c.currentTime) this.naechster = c.currentTime + 0.1;
    const note = (s: number) => l.grund + 12 * Math.floor(s / l.stufen.length) + l.stufen[((s % l.stufen.length) + l.stufen.length) % l.stufen.length];
    while (this.naechster < c.currentTime + 0.5) {
      if (this.schlag % 16 === 0) {
        this.akkord = [0, 3, 1, 4, 2][Math.floor(Math.random() * 5)];
        for (const s of [0, 2, 4]) {
          for (const v of [-2, 2]) this.ton(this.musik, hz(note(this.akkord + s) - 12) * (1 + v / 1200), this.naechster, l.tempo * 19, 0.05, 'sine', 1.6);
        }
        this.ton(this.musik, hz(note(this.akkord) - 24), this.naechster, l.tempo * 15, 0.1, 'sine', 0.4);
      }
      if (Math.random() < l.dichte * (this.schlag % 4 === 0 ? 1.5 : 0.8)) {
        this.stufe += Math.floor(Math.random() * 5) - 2;
        if (this.stufe < 0 || this.stufe > 10) this.stufe = this.akkord + 4;
        const n = note(Math.random() < 0.4 ? this.akkord + [0, 2, 4, 7][Math.floor(Math.random() * 4)] : this.stufe) + 12;
        this.ton(this.musik, hz(n), this.naechster, 1.9, 0.1);
        this.ton(this.musik, hz(n) * 2, this.naechster, 0.8, 0.025, 'sine');
      }
      this.schlag++;
      this.naechster += l.tempo;
    }
  }

  /** Einzelner klarer Ton, für Zauber und Minispiele. */
  note(midi: number, laut = 0.22, dauer = 1.4): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.ton(this.effekte, hz(midi), t, dauer, laut, 'sine');
    this.ton(this.effekte, hz(midi) * 2.76, t, dauer * 0.4, laut * 0.2, 'sine');
    this.ton(this.effekte, hz(midi) * 2, t, dauer * 0.7, laut * 0.25, 'triangle');
  }

  folge(noten: number[], abstand = 0.11, laut = 0.2): void {
    noten.forEach((n, i) => setTimeout(() => this.note(n, laut), i * abstand * 1000));
  }

  private rauschen(dauer: number, frequenz: number, laut: number, guete = 1): void {
    const c = this.ctx;
    if (!c) return;
    const n = Math.floor(c.sampleRate * dauer);
    const p = c.createBuffer(1, n, c.sampleRate);
    const d = p.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const q = c.createBufferSource();
    q.buffer = p;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = frequenz;
    f.Q.value = guete;
    const g = c.createGain();
    g.gain.value = laut;
    q.connect(f).connect(g).connect(this.effekte);
    q.start();
  }

  schritt(innen: boolean, leise: boolean): void {
    this.rauschen(0.09, (innen ? 900 : 380) * (0.9 + Math.random() * 0.2), (innen ? 0.22 : 0.3) * (leise ? 0.25 : 1));
  }
  tuer(): void {
    this.rauschen(0.3, 240, 0.7);
    this.note(43, 0.1, 0.4);
  }
  klick(): void { this.note(84, 0.05, 0.2); }
  gut(): void { this.folge([72, 76, 79, 84], 0.09); }
  schlecht(): void { this.folge([55, 54], 0.14); }
  fund(): void { this.folge([79, 83, 88], 0.07); }
}
