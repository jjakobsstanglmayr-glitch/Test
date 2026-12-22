import { describe, expect, it } from 'vitest';
import { Physikwelt } from '../src/physik/kollision';

const eben = { hoehe: () => 0 };

describe('Physikwelt', () => {
  it('schiebt die Figur aus einer Wand', () => {
    const w = new Physikwelt(eben);
    w.quader(0, 1, 0, 4, 2, 0.5);
    const p = { x: 0.3, z: 0.4 };
    w.schiebeHeraus(p, 0, 0.3, 1.75);
    expect(p.x).toBeCloseTo(0.3);
    expect(p.z).toBeCloseTo(0.55);
  });

  it('schiebt auch aus gedrehten Quadern und Zylindern', () => {
    const w = new Physikwelt(eben);
    w.quader(0, 1, 0, 4, 2, 0.5, Math.PI / 2);
    const p = { x: 0.4, z: 1.5 };
    w.schiebeHeraus(p, 0, 0.3, 1.75);
    expect(p.x).toBeCloseTo(0.55);
    expect(p.z).toBeCloseTo(1.5);
    w.zylinder(10, 0, 10, 1, 2);
    const q = { x: 10.5, z: 10 };
    w.schiebeHeraus(q, 0, 0.3, 1.75);
    expect(q.x).toBeCloseTo(11.3);
  });

  it('steigt auf Stufen, aber nicht auf Mauern', () => {
    const w = new Physikwelt(eben);
    w.quader(0, 0.15, 0, 2, 0.3, 2);
    w.quader(5, 0.5, 0, 2, 1, 2);
    expect(w.boden(0, 0, 0).y).toBeCloseTo(0.3);
    expect(w.boden(5, 0, 0).y).toBe(0);
    expect(w.boden(5, 0, 1).y).toBe(1);
  });

  it('hält den Kamerastrahl vor Wand und Säule an', () => {
    const w = new Physikwelt(eben);
    w.quader(0, 1, 3, 4, 2, 0.5);
    expect(w.freieStrecke(0, 1, 0, 0, 0, 1, 6, 0.2)).toBeCloseTo(2.55);
    expect(w.freieStrecke(0, 1, 0, 0, 0, -1, 6, 0.2)).toBe(6);
    expect(w.freieStrecke(0, 5, 0, 0, 0, 1, 6, 0.2)).toBe(6);
    w.zylinder(4, 0, 0, 1, 2, true);
    expect(w.freieStrecke(0, 1, 0, 1, 0, 0, 6, 0)).toBeCloseTo(3);
  });

  it('beachtet abgeschaltete Körper nicht', () => {
    const w = new Physikwelt(eben);
    w.quader(0, 1, 0, 4, 2, 0.5).aktiv = false;
    const p = { x: 0, z: 0 };
    w.schiebeHeraus(p, 0, 0.3, 1.75);
    expect(p).toEqual({ x: 0, z: 0 });
  });
});
