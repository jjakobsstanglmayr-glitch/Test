/** Lässt KI-Autos jede Strecke in jeder Schwierigkeit zu Ende fahren. */
import { TRACKS } from '../src/track/defs';
import { Track } from '../src/track/track';
import { Race, DT } from '../src/sim/race';
import { CARS } from '../src/sim/specs';
import type { Difficulty } from '../src/sim/ai';

import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Ohne Streckenangabe: pro Strecke ein eigener Prozess, damit es schnell geht.
const seeds = Number(process.argv[2] ?? 3), only = process.argv[3];
if (!only) {
  const codes = await Promise.all(TRACKS.map((t) => new Promise<number>((done) => {
    fork(fileURLToPath(import.meta.url), [String(seeds), t.id], { execArgv: process.execArgv }).on('exit', (c) => done(c ?? 1));
  })));
  process.exit(codes.some(Boolean) ? 1 : 0);
}
let failed = 0;
const out: string[] = [];
const wins: Record<string, number> = {}, bestLap: Record<string, number[]> = {};
for (const def of TRACKS.filter((t) => t.id === only)) {
  const t0 = performance.now(), track = new Track(def);
  out.push(`\n${def.name}: ${track.length.toFixed(0)} m, Aufbau ${(performance.now() - t0).toFixed(0)} ms`);
  for (const diff of ['easy', 'medium', 'hard', 'expert'] as Difficulty[]) {
    let fin = 0, total = 0, resets = 0, hits = 0, air = 0, drift = 0, short = 0, walls = 0, use = 0, maxAir = 0;
    const times: number[] = [], laps: number[] = [];
    for (let seed = 1; seed <= seeds; seed++) {
      const car = CARS[(seed * 3) % CARS.length];
      const r = new Race(track, { car: car.id, paint: car.colors[0], opponents: 7, difficulty: diff, weapons: seed % 2 === 1, catchUp: false, laps: 3, seed: seed * 77 }, true);
      for (let i = 0; i < 400 / DT && r.phase !== 'done'; i++) {
        r.step();
        for (const c of r.cars) { if (!c.grounded) { air += DT; maxAir = Math.max(maxAir, c.airTime); } if (c.drifting) drift += DT; if (c.loc.path) short += DT;
          if (!Number.isFinite(c.x + c.y + c.vx)) throw new Error('NaN'); }
        for (const e of r.events) { if (e.type === 'reset') resets++; if (e.type === 'hit') hits++; if (e.type === 'use') use++; if (e.type === 'car' && e.what === 'wall' && e.v > 6) walls++; }
        r.events.length = 0;
      }
      for (const c of r.cars) { total++; if (c.finished) { fin++; times.push(c.finishTime); laps.push(...c.lapTimes.slice(1)); (bestLap[c.spec.id] ??= []).push(Math.min(...c.lapTimes)); } else out.push(`   nicht im Ziel: ${c.name} ${c.spec.id} ${c.progress.toFixed(0)} ${JSON.stringify(c.loc)}`); }
      const w = r.order[0].spec.id; wins[w] = (wins[w] ?? 0) + 1;
    }
    if (fin < total) failed++;
    const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
    out.push(`  ${diff.padEnd(7)} Ziel ${fin}/${total}  Zeit Ø ${avg(times).toFixed(1)}  Runde Ø ${avg(laps).toFixed(1)} min ${Math.min(...laps).toFixed(1)}  Resets ${resets}  Wand ${walls}  Treffer ${hits}/${use}  Luft ${(air / total).toFixed(1)} (max ${maxAir.toFixed(2)})  Drift ${(drift / total).toFixed(1)}  Abk. ${(short / total).toFixed(1)}`);
  }
}
out.push('  Siege: ' + JSON.stringify(wins));
out.push('  Beste Runde Ø: ' + Object.entries(bestLap).map(([k, v]) => `${k} ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)}`).join('  '));
out.push(failed ? `  FEHLER: ${failed} Kombination(en) nicht beendet` : '  OK: alle Autos im Ziel');
console.log(out.join('\n'));
process.exit(failed ? 1 : 0);
