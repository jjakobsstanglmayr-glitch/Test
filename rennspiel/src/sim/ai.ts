import { clamp, clamp01, lerp, ringDelta, wrapAngle, type Rng } from '../core/math';
import type { Race } from './race';
import type { Vehicle } from './vehicle';
import { AGILITY, BOOST_COST } from './vehicle';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
export const DIFFICULTIES: { id: Difficulty; name: string; info: string }[] = [
  { id: 'easy', name: 'Leicht', info: 'Gegner fahren langsamer, bremsen früh und machen oft Fehler.' },
  { id: 'medium', name: 'Mittel', info: 'Solide Gegner, die ab und zu patzen.' },
  { id: 'hard', name: 'Schwer', info: 'Saubere Linie, Drifts, Abkürzungen und gezielte Items.' },
  { id: 'expert', name: 'Experte', info: 'Nahezu fehlerfrei am Limit, mit taktischem Item-Einsatz.' },
];

interface Skill {
  top: number; corner: number;
  line: number;     // 0 = Fahrbahnmitte, 1 = Ideallinie
  wobble: number;   // seitliches Pendeln in m
  mistake: number;  // mittlerer Abstand zwischen Fehlern in s
  drift: number; boost: number; iq: number; shortcut: number;
}
export const SKILLS: Record<Difficulty, Skill> = {
  easy:   { top: 0.84, corner: 0.7,  line: 0.3,  wobble: 1.5, mistake: 15,  drift: 0,    boost: 0.25, iq: 0.08, shortcut: 0 },
  medium: { top: 0.92, corner: 0.83, line: 0.7,  wobble: 0.8, mistake: 28,  drift: 0.35, boost: 0.6,  iq: 0.45, shortcut: 0.12 },
  hard:   { top: 0.975, corner: 0.95, line: 0.95, wobble: 0.3, mistake: 60, drift: 0.85, boost: 0.9,  iq: 0.8,  shortcut: 0.4 },
  expert: { top: 1.0,  corner: 1.04, line: 1,    wobble: 0.1, mistake: 170, drift: 1,    boost: 1,    iq: 1,    shortcut: 0.65 },
};

export class AiDriver {
  private skill: Skill;
  private side = 0;           // aktueller Versatz zur Linie
  private phase: number;
  private mistakeT: number; private mistake: 'late' | 'wide' | 'lift' | null = null; private mistakeLeft = 0;
  private useDelay = 1;
  private reverseT = 0; private stuck = 0;
  private route = 0;          // geplante Abkürzung (Pfadindex) oder 0
  private decided = -1;
  private speedMul: number;
  private driftHold = 0;
  private profile: Float32Array;

  constructor(readonly race: Race, readonly car: Vehicle, diff: Difficulty, private rng: Rng) {
    this.skill = SKILLS[diff];
    this.phase = rng() * 10;
    this.speedMul = this.skill.top * (0.985 + rng() * 0.03);
    this.mistakeT = this.skill.mistake * (0.4 + rng());
    this.profile = this.buildProfile();
  }

  /** Kurventempo aus Krümmung, rückwärts um den Bremsweg ergänzt. */
  private buildProfile() {
    const T = this.race.track, n = T.lineK.length, v = new Float32Array(n), g = this.car.spec.grip * this.skill.corner * 0.9 * 1.1;
    const loc = { ...this.car.loc, path: 0 };
    for (let i = 0; i < n; i++) {
      loc.s = i * T.lineStep;
      const k = lerp(Math.abs(T.main.at(T.main.curv, loc.s)), Math.abs(T.lineK[i]), this.skill.line);
      v[i] = Math.min(99, Math.sqrt((g * T.grip(loc)) / Math.max(k, 1e-4)));
    }
    const brake = lerp(15, 27, clamp01((this.skill.corner - 0.7) / 0.34));
    for (let pass = 0; pass < 2; pass++) for (let i = n - 1; i >= 0; i--) {
      v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % n] ** 2 + 2 * brake * T.lineStep));
    }
    return v;
  }

  think(dt: number) {
    const c = this.car, R = this.race, T = R.track, inp = c.input, sk = this.skill, L = T.length;
    inp.boost = false; inp.item = false;
    const v = Math.max(0, c.vf);

    // --- Aufholhilfe: höchstens ±4 % ---
    let mul = this.speedMul;
    if (R.opts.catchUp && R.player !== c && !c.finished) mul *= 1 + clamp((R.player.progress - c.progress) / 260, -1, 1) * 0.04;
    c.topMul = c.finished ? 0.75 : c.isPlayer ? 0.9 : mul;

    // --- Festgefahren: zurücksetzen und gegenlenken ---
    if (this.reverseT > 0) {
      this.reverseT -= dt;
      const t = T.paths[c.loc.path].tangent(c.loc.s), e = wrapAngle(Math.atan2(t.x, t.z) - c.yaw);
      inp.steer = clamp(e * 2, -1, 1); inp.brake = 1; inp.throttle = 0; inp.drift = false;
      return;
    }
    this.stuck = c.speed < 3 && c.spinT <= 0 && R.phase !== 'countdown' ? this.stuck + dt : 0;
    if (this.stuck > 1.1) { this.reverseT = 0.9; this.stuck = 0; return; }

    // --- Fehler ---
    this.mistakeT -= dt;
    if (this.mistakeT <= 0) {
      const q = this.rng();
      this.mistake = q < 0.4 ? 'late' : q < 0.8 ? 'wide' : 'lift';
      this.mistakeLeft = 0.8 + this.rng() * 1.1;
      this.mistakeT = sk.mistake * (0.5 + this.rng());
    }
    if (this.mistakeLeft > 0 && (this.mistakeLeft -= dt) <= 0) this.mistake = null;

    // --- Abkürzung einmal pro Runde entscheiden ---
    for (const sc of T.shortcuts) {
      const ahead = ringDelta(c.loc.main, sc.sA, L);
      const key = Math.floor((c.progress + ahead) / L) * 10 + sc.index;
      if (c.loc.path === 0 && ahead > 5 && ahead < 60 && this.decided !== key) {
        this.decided = key;
        const like = sk.shortcut * (sc.dirt ? 0.55 + 0.6 * c.spec.offroad : 1);
        this.route = this.rng() < like ? sc.index : 0;
      }
      if (c.loc.path === 0 && this.route === sc.index && (ahead < -70 || ahead > 80)) this.route = 0;
    }

    // --- Zielpunkt ---
    const look = 7 + v * 0.42;
    let tx: number, tz: number, target: number;
    const useSc = c.loc.path > 0 ? c.loc.path : this.route;
    const sc = useSc ? T.shortcuts[useSc - 1] : null;
    const aheadA = sc ? ringDelta(c.loc.main, sc.sA, L) : 999;
    this.phase += dt;
    if (sc && (c.loc.path > 0 || aheadA < look)) {
      let s = c.loc.path > 0 ? c.loc.s + look * 0.75 : Math.max(0, look - aheadA);
      if (c.loc.path === 0 && aheadA < 0) s = Math.max(s, sc.path.project(c.x, c.z, 30, 32, { i: 0, s: 0, d: 0 }).s + look * 0.75);
      const over = s - sc.path.length;
      const p = over > 0 ? T.main.point(sc.sA + sc.span + over, 0) : sc.path.point(s, 0);
      tx = p.x; tz = p.z;
      let k = 0;
      for (let q = 0; q < 34; q += 4) k = Math.max(k, Math.abs(sc.path.at(sc.path.curv, c.loc.path > 0 ? c.loc.s + q : q)));
      target = Math.min(c.spec.top, Math.sqrt((c.spec.grip * sk.corner * 0.72) / Math.max(k, 1e-3)));
      this.side *= 0.95;
    } else {
      const s = c.loc.main;
      this.side += clamp(this.pickOffset(s, v) - this.side, -9 * dt, 9 * dt);
      const max = T.def.hw - 1.3;
      const base = T.lineAt(T.lineD, s + look) * sk.line + Math.sin(this.phase * 0.7) * sk.wobble;
      let d = clamp(base + this.side, -max, max);
      if (this.mistake === 'wide') d = clamp(d - Math.sign(T.main.at(T.main.curv, s + look)) * 5, -max - 1.5, max + 1.5);
      const p = T.main.point(s + look, d);
      tx = p.x; tz = p.z;
      target = T.lineAt(this.profile, s + v * 0.12);
      if (this.mistake === 'late') target *= 1.22;
      if (this.mistake === 'lift') target *= 0.72;
      if (sc && aheadA < 70) target = Math.min(target, 40);
    }

    // --- Lenkung (Pure Pursuit) ---
    // Bewegungsrichtung plus kurze Vorhersage der Gierbewegung – verhindert Pendeln
    const err = wrapAngle(Math.atan2(tx - c.x, tz - c.z) - Math.atan2(c.vx + Math.sin(c.yaw) * 3, c.vz + Math.cos(c.yaw) * 3)
      - clamp(c.yawRate, -1.5, 1.5) * (c.drifting ? 0.2 : 0.11));
    const surf = T.grip(c.loc);
    const need = (2 * Math.max(v, 6) * Math.sin(clamp(err, -1.5, 1.5))) / look;
    const have = Math.min(2.5, (c.spec.grip * AGILITY * surf) / Math.max(v, 9));
    let steer = clamp((-need / have) * 1.3, -1, 1);
    if (Math.abs(err) > 1.5) steer = -Math.sign(err);

    // --- Drift nur, wenn die Kurve ihn wirklich verlangt ---
    this.driftHold -= dt;
    const load = (ds: number) => (T.lineAt(T.lineK, c.loc.main + ds) * v * v) / (c.spec.grip * AGILITY * surf);
    if (c.drifting) {
      const dir = c.drifting;
      steer = clamp((((-need / have) * 1.3 * dir) / 1.22 - 0.6) / 0.62, -1, 1) * dir;
      inp.drift = c.loc.path === 0 && (this.driftHold > 0 || load(v * 0.3) * dir > 0.5);
    } else {
      const l = load(4), l2 = load(v * 0.45);
      inp.drift = sk.drift > 0 && c.loc.path === 0 && v > 19 && surf > 0.6 && Math.abs(err) < 0.6
        && Math.abs(l) > 1.12 - 0.27 * sk.drift && l * l2 > 0 && Math.abs(l2) > 0.7 && l * steer > 0.3 * Math.abs(l);
      if (inp.drift) this.driftHold = 0.4;
    }
    inp.steer = steer;

    // --- Tempo ---
    if (c.finished) target = Math.min(target, 30);
    if (Math.abs(err) > 0.7) target = Math.min(target, 16);
    const dv = target - v;
    inp.throttle = dv > -1 ? 1 : 0;
    inp.brake = dv < -2.5 ? clamp(-dv / 9, 0.25, 1) : 0;

    // --- Boost auf freien Geraden ---
    if (!c.finished && c.meter >= BOOST_COST && !c.boosting && c.grounded && c.loc.path === 0) {
      const room = T.lineAt(this.profile, c.loc.main + 45), room2 = T.lineAt(this.profile, c.loc.main + 85);
      if (Math.min(room, room2) > c.spec.top * 0.93 && this.rng() < sk.boost * dt * 2.5) inp.boost = true;
    }
    if (!c.finished) this.items(dt);
  }

  /** Ausweichen, Überholen, Itemboxen und Boostpads ansteuern. */
  private pickOffset(s: number, v: number): number {
    const c = this.car, R = this.race, T = R.track, L = T.length, sk = this.skill, max = T.def.hw - 1.4;
    const lineD = T.lineAt(T.lineD, s + 12) * sk.line;
    let want = 0;
    const seek = (ds: number, d: number, range: number) => { if (ds > 6 && ds < range) want = d - lineD; };
    if (R.opts.weapons && !c.item) {
      for (let k = 0; k < T.rows.length; k++) {
        const ds = ringDelta(s, T.rows[k][0].s, L);
        if (ds < 6 || ds > 55) continue;
        let bd = 1e9, d = 0;
        for (let q = 0; q < 5; q++) {
          const b = R.items.boxes[k * 5 + q], e = Math.abs(b.d - c.loc.d);
          if (b.timer <= 0 && e < bd) { bd = e; d = b.d; }
        }
        if (bd < 1e9) seek(ds, d, 55);
      }
    }
    if (sk.iq > 0.3) for (const p of T.pads) if (p.path === 0 && Math.abs(p.d - lineD) < 7) seek(ringDelta(s, p.s, L), p.d, 45);

    const block = (ds: number, d: number, half: number, range: number) => {
      if (ds < 0.5 || ds > range) return;
      const mine = lineD + want;
      if (Math.abs(mine - d) >= half) return;
      const l = d - half, r = d + half;
      const pick = l < -max ? r : r > max ? l : Math.abs(l - c.loc.d) < Math.abs(r - c.loc.d) ? l : r;
      want = pick - lineD;
    };
    for (const o of R.cars) {
      if (o === c || o.loc.path !== c.loc.path) continue;
      const ds = ringDelta(s, o.loc.main, L), closing = v - o.vf;
      if (closing > -1 || ds < 7) block(ds, o.loc.d, 2.7, 9 + Math.max(0, closing) * 1.3);
    }
    for (const o of T.obstacles) block(ringDelta(s, o.s, L), o.d, o.r + 1.7, 50);
    const see = 12 + 40 * sk.iq;
    for (const o of R.items.oils) if (o.path === 0) block(ringDelta(s, o.s, L), o.d, 3.6, see);
    for (const b of R.items.bombs) if (b.owner !== c) block(ringDelta(s, b.loc.main, L), b.loc.d, 4, see);
    return want;
  }

  private items(dt: number) {
    const c = this.car, R = this.race, sk = this.skill, L = R.track.length;
    if (!c.item || c.rouletteT > 0) { this.useDelay = 0.5 + this.rng() * lerp(4, 0.8, sk.iq); return; }
    if ((this.useDelay -= dt) > 0) return;
    // Unerfahrene Fahrer drücken einfach irgendwann
    if (this.rng() > sk.iq) { if (this.rng() < dt * 0.8) c.input.item = true; return; }
    let ahead = Infinity, behind = Infinity, near = 0;
    for (const o of R.cars) {
      if (o === c || o.finished) continue;
      const ds = ringDelta(c.loc.main, o.loc.main, L);
      if (ds > 0) ahead = Math.min(ahead, ds); else behind = Math.min(behind, -ds);
      if (Math.hypot(o.x - c.x, o.z - c.z) < 17 && o.safeT <= 0) near++;
    }
    const s = c.loc.main, curvy = Math.abs(R.track.lineAt(R.track.lineK, s + 20)) > 0.012;
    let go = false;
    switch (c.item) {
      case 'rocket': go = ahead > 8 && ahead < 130 && !c.drifting; break;
      case 'bomb': go = ahead > 12 && ahead < 40 && !curvy; break;
      case 'oil': go = behind > 5 && behind < 30; break;
      case 'shield': go = R.incoming(c) || (behind < 14 && this.rng() < dt * 0.6); break;
      case 'turbo': go = !curvy && R.track.lineAt(this.profile, s + 60) > c.spec.top * 0.9; break;
      case 'shock': go = near >= (sk.iq > 0.9 && c.rank > 3 ? 2 : 1); break;
    }
    if (go) c.input.item = true;
    // nichts ewig aufheben (Schild darf warten)
    else if (c.item !== 'shield' && this.rng() < dt * 0.07) c.input.item = true;
  }
}
