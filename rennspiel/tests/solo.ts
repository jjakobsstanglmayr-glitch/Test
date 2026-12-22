/** Balance-Werkzeug: jedes Auto allein auf jeder Strecke (Argumente: Schwierigkeit, optional Strecke für Details). */
import { TRACKS } from '../src/track/defs';
import { Track } from '../src/track/track';
import { Race, DT } from '../src/sim/race';
import { CARS } from '../src/sim/specs';
import type { Difficulty } from '../src/sim/ai';
const diff = (process.argv[2] ?? 'expert') as Difficulty, only = process.argv[3];
const sum: Record<string, number> = {};
for (const def of TRACKS.filter((t) => !only || t.id === only)) {
  const track = new Track(def), row: string[] = [], where: Record<number, number> = {};
  for (const car of CARS) {
    let tot = 0, walls = 0; const N = 3;
    for (let seed = 1; seed <= N; seed++) {
      const r = new Race(track, { car: car.id, paint: 0, opponents: 0, difficulty: diff, weapons: false, catchUp: false, laps: 3, seed }, true);
      for (let i = 0; i < 300 / DT && r.phase !== 'done'; i++) {
        r.step(); r.player.topMul = 1;
        for (const e of r.events) if (e.type === 'car' && e.what === 'wall' && e.v > 3) { walls++; const k = Math.round(r.player.loc.main / 25) * 25; where[k] = (where[k] ?? 0) + 1; }
        r.events.length = 0;
      }
      tot += r.player.finishTime / 3 / N;
    }
    row.push(`${car.id} ${tot.toFixed(1)} (${walls})`); sum[car.id] = (sum[car.id] ?? 0) + tot;
  }
  console.log(def.id, row.join('  '));
  if (only) console.log(Object.entries(where).filter(([, n]) => n > 2).map(([s, n]) => { const p = track.main.point(+s, 0); return `s${s}(${p.x.toFixed(0)},${p.z.toFixed(0)}):${n}`; }).join(' '));
}
console.log('Summe', Object.entries(sum).map(([k, v]) => `${k} ${v.toFixed(1)}`).join('  '));
