import { FUNDORTE } from '../src/daten/gegenstaende';
import { QUESTS } from '../src/daten/quests';
import { beforeAll, describe, expect, it } from 'vitest';
import { KLIPPENWEG, ORTE, ortBei, START } from '../src/daten/orte';
import { Spieler } from '../src/figur/spieler';
import { baueFigur } from '../src/figur/modell';
import { STANDARDAUSSEHEN } from '../src/figur/aussehen';
import { VERBINDUNGEN, RAEUME } from '../src/daten/raeume';
import { ankunft } from '../src/welt/raeume';
import { MEERESHOEHE } from '../src/welt/gelaende';
import { Welt } from '../src/welt/welt';

let welt: Welt;
beforeAll(() => {
  welt = new Welt();
});

/** Läuft vom Start aus alle Felder ab, die man ohne Springen erreicht. */
function erreichbar(w: Welt, vonAussen = false): { orte: Set<string>; punkte: [number, number, number][] } {
  const S = 0.5;
  const orte = new Set<string>();
  const punkte: [number, number, number][] = [];
  const gesehen = new Set<number>();
  const offen: [number, number, number][] = [[START.x, w.physik.boden(START.x, START.z, 1).y, START.z]];
  // Räume betritt man durch ihre Türen.
  if (!vonAussen) for (const v of VERBINDUNGEN) for (const e of [v.a, v.b]) { const a = ankunft(e); offen.push([a.x, a.y, a.z]); }
  while (offen.length) {
    const [x, y, z] = offen.pop()!;
    const k = ((Math.round(x / S) + 1000) * 4000 + Math.round(z / S) + 1000) * 100 + Math.round(y / 2) + 50;
    if (gesehen.has(k)) continue;
    gesehen.add(k);
    orte.add(ortBei(x, y, z).id);
    punkte.push([x, y, z]);
    for (const [dx, dz] of [[S, 0], [-S, 0], [0, S], [0, -S]]) {
      const p = { x, z };
      let h = y;
      for (let i = 0; i < 2; i++) {
        p.x += dx / 2;
        p.z += dz / 2;
        w.physik.schiebeHeraus(p, h, 0.3, 1.75);
        const b = w.physik.boden(p.x, p.z, h).y;
        if (b < h - 0.45 || b < MEERESHOEHE) { h = NaN; break; }
        h = b;
      }
      if (!Number.isNaN(h) && Math.hypot(p.x - x - dx, p.z - z - dz) < 0.2) offen.push([p.x, h, p.z]);
    }
  }
  return { orte, punkte };
}

const laufe = (s: Spieler, sekunden: number, x: number, z: number, rennen = false, springen = false) => {
  let angespuelt = false;
  for (let i = 0; i < sekunden * 60; i++) angespuelt = s.aktualisiere(1 / 60, { x, z, rennen, springen: springen && i === 0 }) || angespuelt;
  return angespuelt;
};

// Die Wegesuche läuft über die ganze Insel und braucht auf langsamen Rechnern Zeit.
describe('Welt', { timeout: 30000 }, () => {
  it('hat bei geschlossenen Türen keinen Zugang nach innen', () => {
    const { orte } = erreichbar(welt, true);
    expect(orte.has('speisesaal')).toBe(false);
    expect(orte.has('runengang')).toBe(false);
  });

  it('macht mit offenen Türen alle Orte zu Fuß erreichbar', () => {
    for (const t of welt.tueren) if (!t.verschlossen) t.benutze(t.x + 1, t.z + 1);
    const { orte, punkte } = erreichbar(welt);
    for (const o of [...ORTE, ...RAEUME]) expect(orte, o.name).toContain(o.id);
    // Jede Interaktion muss von einem erreichbaren Punkt aus gehen.
    const fehlt: string[] = [];
    for (const i of welt.interaktionen) {
      const nah = punkte.some(([x, y, z]) => Math.hypot(x - i.x, z - i.z) <= i.reichweite && Math.abs(i.y - y - 1) <= 1.6);
      if (!nah) fehlt.push(`${i.beschriftung()} bei ${i.x.toFixed(1)}/${i.z.toFixed(1)} (${ortBei(i.x, i.y, i.z).name})`);
    }
    for (const q of QUESTS) for (const s of q.schritte) if (s.art === 'sammle') for (const [x, z] of s.orte) if (!punkte.some((p) => Math.hypot(p[0] - x, p[2] - z) < 1.4)) fehlt.push(`${s.ding} bei ${x}/${z}`);
    for (const f of FUNDORTE) for (const [x, z] of f.orte) if (!punkte.some((p) => Math.hypot(p[0] - x, p[2] - z) < 1.4)) fehlt.push(`${f.ding} bei ${x}/${z}`);
    expect(fehlt).toEqual([]);
  });

  it('lässt von jedem Sitzplatz wieder aufstehen', () => {
    const s = new Spieler(welt, START.x, START.z, 0);
    let plaetze = 0;
    for (const i of welt.interaktionen) {
      if (i.handlung.art !== 'sitzen') continue;
      plaetze++;
      s.setze(START.x, START.z);
      s.setzeHin(i.handlung.platz);
      laufe(s, 0.05, 1, 0);
      expect(s.haltung).toBe('boden');
      expect(Math.hypot(s.ort.x - i.x, s.ort.z - i.z)).toBeLessThan(1.8);
      expect(Math.abs(s.ort.y - (i.handlung.platz.y - 0.49))).toBeLessThan(0.3);
    }
    expect(plaetze).toBeGreaterThan(40);
  });
});

describe('Spieler', () => {
  it('geht, rennt und schleicht verschieden schnell', () => {
    const weit = (rennen: boolean, schleicht: boolean) => {
      const s = new Spieler(welt, 0, 10, 0);
      s.schleicht = schleicht;
      laufe(s, 1, 0, 1, rennen);
      return s.ort.z - 10;
    };
    expect(weit(false, true)).toBeLessThan(weit(false, false));
    expect(weit(false, false)).toBeLessThan(weit(true, false));
  });

  it('springt und landet wieder', () => {
    const s = new Spieler(welt, 0, 10, 0);
    const y = s.ort.y;
    laufe(s, 0.2, 0, 0, false, true);
    expect(s.ort.y).toBeGreaterThan(y + 0.5);
    laufe(s, 1.5, 0, 0);
    expect(s.ort.y).toBeCloseTo(y);
    expect(s.haltung).toBe('boden');
  });

  it('kommt nicht durch Mauern, auch nicht rennend mit wenig Bildern', () => {
    const s = new Spieler(welt, 10, -15.5, 0);
    for (let i = 0; i < 40; i++) s.aktualisiere(0.1, { x: 0, z: -1, rennen: true, springen: i % 5 === 0 });
    expect(s.ort.z).toBeGreaterThan(-17.7);
  });

  it('führt der Klippenweg trocken bis zum Strand', () => {
    for (const [x, z] of KLIPPENWEG) expect(welt.gelaende.hoehe(x, z), `${x}/${z}`).toBeGreaterThan(MEERESHOEHE + 0.8);
  });

  it('wird nach einem Sturz ins Meer wieder an Land gesetzt', () => {
    const s = new Spieler(welt, 44.5, 20, 0);
    const angespuelt = laufe(s, 25, 1, 0, true);
    expect(angespuelt).toBe(true);
    expect(s.ort.y).toBeGreaterThan(MEERESHOEHE);
  });
});

describe('Figur', () => {
  it('ist ein Netz mit gültigen Gewichten', () => {
    const { netz } = baueFigur(STANDARDAUSSEHEN);
    const g = netz.geometry.getAttribute('skinWeight');
    for (let i = 0; i < g.count; i++) expect(g.getX(i) + g.getY(i)).toBeCloseTo(1);
    netz.geometry.computeBoundingBox();
    expect(netz.geometry.boundingBox!.min.y).toBeCloseTo(0);
    expect(netz.geometry.boundingBox!.max.y).toBeGreaterThan(1.7);
  });
});
