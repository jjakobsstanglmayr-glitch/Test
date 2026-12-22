// Chooses the drawing resolution from measured frame times: drops only when it stays slow, and always recovers.
export class Pace {
  constructor() { this.scale = 1; this.slow = 0; this.good = 0; this.raised = -99; this.hold = 0; this.acc = 0; this.n = 0; }
  /** feed one frame (seconds) at time t; true when the scale changed */
  frame(dt, t) {
    if (dt >= .25 || t < 2.5) return false; this.acc += dt; this.n++; if (this.acc <= 1.5) return false;
    const ms = this.acc / this.n * 1000, o = this.scale; this.acc = this.n = 0; this.slow = ms > 22 ? this.slow + 1 : 0; this.good = ms < 18.4 ? this.good + 1 : 0;
    if (this.slow > 1 && this.scale > .62) { if (t < this.raised + 6) this.hold = t + 45; this.scale = Math.max(.62, this.scale * .87); this.slow = 0; } // raising it was too much: wait before trying again
    else if (this.good > 2 && this.scale < 1 && t > this.hold) { this.scale = Math.min(1, this.scale * 1.12); this.good = 0; this.raised = t; }
    return this.scale !== o;
  }
}
