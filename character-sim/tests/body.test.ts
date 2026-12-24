import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { BodyModel, NV } from '../src/three/BodyModel.ts';
import { HumanData } from '../src/three/HumanData.ts';
import { PARAMS } from '../shared/params.ts';
import { computeWeights, type BodyInput } from '../shared/body.ts';

let data: HumanData, model: BodyModel;
export const body = (fatKg: number, leanKg = 44, shape = {}, heightCm = 168): BodyInput =>
  ({ ageYears: 26, heritage: { european: 1, asian: 0, african: 0 }, heightCm, leanKg, fatKg, shape });
beforeAll(() => {
  const b = readFileSync('public/assets/human.bin');
  data = new HumanData(JSON.parse(readFileSync('public/assets/human.json', 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  model = new BodyModel(data);
});

describe('Body-Morphing', () => {
  it('jeder Regler verweist auf vorhandene Targets, keine Kinder-Targets im Paket', () => {
    for (const p of PARAMS) for (const t of [...p.neg, ...p.pos]) expect(data.manifest.targets, t).toHaveProperty([t]);
    expect(Object.keys(data.manifest.targets).filter((t) => /child|baby|genital|nipple/.test(t))).toEqual([]);
  });
  it('Mesh-Volumen trifft das Körpergewicht von 42 bis 400 kg', () => {
    let last = -9; const rows: string[] = [];
    for (const [fat, lean] of [[7, 38], [16, 44], [30, 47], [60, 55], [110, 65], [200, 80], [310, 90]]) {
      const b = body(fat, lean), t = model.solveFatness(b), v = model.litres(b, t), goal = fat / 0.9 + lean / 1.1;
      rows.push(`${fat + lean}kg t=${t.toFixed(2)} V=${v.toFixed(1)}/${goal.toFixed(1)}`);
      expect(t).toBeGreaterThan(last); last = t;
      if (t > -1.19) expect(Math.abs(v - goal) / goal).toBeLessThan(0.01);
    }
    console.log(rows.join('\n'));
  });
  it('Körpergröße ist exakt, auch außerhalb des Target-Bereichs', () => {
    for (const h of [135, 168, 200, 240]) {
      model.setTarget(body(16, 44, {}, h), true);
      expect(BodyModel.height(model.rest) * model.scale * 100).toBeCloseTo(h, 2);
    }
  });
  it('mehrere gleichzeitige Veränderungen überlagern sich unabhängig', () => {
    const diff = (shape: object, fat = 16) => { model.setTarget(body(fat, 44, shape), true); return Float32Array.from(model.rest); };
    const n = diff({}), a = diff({ hipWidth: 2 }), c = diff({ noseWidth: -1.5 }), both = diff({ hipWidth: 2, noseWidth: -1.5 });
    let err = 0, mag = 0;
    for (let i = 0; i < NV * 3; i++) { err = Math.max(err, Math.abs(both[i] - (a[i] + c[i] - n[i]))); mag = Math.max(mag, Math.abs(both[i] - n[i])); }
    expect(mag).toBeGreaterThan(0.1); expect(err).toBeLessThan(1e-3);
  });
  it('kein Regler ist gedeckelt und alles bleibt endlich', () => {
    for (const p of PARAMS) {
      const big = [...computeWeights(body(16, 44, { [p.id]: 12 }), 0.2)];
      expect(big.every(([, v]) => Number.isFinite(v)), p.id).toBe(true);
      if (p.group === 'Fettverteilung' || p.id === 'breastFirmness') continue; // Verhältniswerte, keine Maße
      const mid = new Map(computeWeights(body(16, 44, { [p.id]: 6 }), 0.2));
      expect(big.some(([k, v]) => Math.abs(v - (mid.get(k) ?? 0)) > 0.5), p.id).toBe(true);
    }
  });
  it('weiche Übergänge enden exakt im Zielzustand', () => {
    model.setTarget(body(16), true); model.setTarget(body(60, 50, { breastSize: 1.5 }));
    let n = 0; while (model.step(1 / 60)) n++;
    const got = Float32Array.from(model.rest); model.setTarget(body(60, 50, { breastSize: 1.5 }), true);
    expect(n).toBeGreaterThan(60); expect(Math.max(...got.map((v, i) => Math.abs(v - model.rest[i])))).toBe(0);
  });
});
