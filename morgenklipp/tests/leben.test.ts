import { beforeAll, describe, expect, it } from 'vitest';
import { GEGENSTAENDE } from '../src/daten/gegenstaende';
import { NPCS } from '../src/daten/npcs';
import { QUESTS, WANDLUNGEN } from '../src/daten/quests';
import { TAGESBEDARF } from '../src/daten/speisen';
import { FAECHER, faecherAm, FACHLISTE, istNachtruhe, phaseUm, ZEITPLAN } from '../src/daten/zeitplan';
import { ZAUBER } from '../src/daten/zauber';
import { STANDARDAUSSEHEN } from '../src/figur/aussehen';
import { Questbuch } from '../src/ablauf/quests';
import { FUELLE_MAX, FUELLE_MIN, naechsteFuelle, neuerStand, pruefeStand } from '../src/kern/stand';
import { Bewohner } from '../src/npc/bewohner';
import { PATROUILLEN, planVon } from '../src/npc/plan';
import { Welt } from '../src/welt/welt';
import * as THREE from 'three';

let welt: Welt;
let bewohner: Bewohner;
beforeAll(() => {
  welt = new Welt();
  bewohner = new Bewohner(welt);
});
const unsichtbar = { schleicht: false, rennt: false, leuchtet: false, erlaubt: true };

describe('Figuren', () => {
  it('sind mindestens 15, Studierende volljährig, Lehrkräfte nicht datebar', () => {
    expect(NPCS.length).toBeGreaterThanOrEqual(15);
    for (const n of NPCS) {
      expect(n.alter, n.name).toBeGreaterThanOrEqual(18);
      if (n.rolle !== 'studium') expect(n.dating, n.name).toBeUndefined();
      for (const g of [...n.mag, ...n.magNicht]) expect(GEGENSTAENDE[g], `${n.name}: ${g}`).toBeDefined();
    }
    expect(NPCS.filter((n) => n.dating && !n.dating.nie).length).toBeGreaterThanOrEqual(4);
  });

  it('haben zu jeder Zeit einen erreichbaren, eigenen Platz', () => {
    const start = { x: 0, z: 9.5 };
    const fehler = new Set<string>();
    for (let tag = 1; tag <= 10; tag++) {
      for (let m = 0; m < 1440; m += 45) {
        const belegt = new Map<string, string>();
        for (const n of NPCS) {
          if (istNachtruhe(m) && PATROUILLEN[n.id]) continue;
          const id = planVon(n, tag, m);
          const p = bewohner.platzVon(id);
          if (!bewohner.netz.weg(start, p).length) fehler.add(`kein Weg: ${id}`);
          const k = `${p.x.toFixed(1)}|${p.z.toFixed(1)}`;
          if (belegt.has(k)) fehler.add(`doppelt: ${id} (${n.id}, ${belegt.get(k)}) um ${Math.floor(m / 60)} Uhr`);
          belegt.set(k, n.id);
        }
      }
    }
    expect([...fehler]).toEqual([]);
  });

  it('laufen auf Wegen, die nicht durch Wände führen', () => {
    const fehler: string[] = [];
    for (const t of welt.tueren) if (!t.verschlossen && !t.offen) t.benutze(t.x + 1, t.z + 1);
    for (const k of bewohner.netz.knoten.values()) {
      if (k.raum !== 'insel') continue;
      for (const e of k.kanten) {
        if (e.portal || e.zu.id < k.id) continue;
        const n = Math.ceil(e.laenge / 0.4);
        let y = welt.physik.boden(k.x, k.z, welt.gelaende.hoehe(k.x, k.z) + 0.3).y;
        for (let i = 1; i < n; i++) {
          const p = { x: k.x + ((e.zu.x - k.x) * i) / n, z: k.z + ((e.zu.z - k.z) * i) / n };
          y = welt.physik.boden(p.x, p.z, y + 0.35).y;
          const q = { ...p };
          welt.physik.schiebeHeraus(q, y, 0.2, 1.6);
          if (Math.hypot(q.x - p.x, q.z - p.z) > 0.35) {
            fehler.push(`${k.id} -> ${e.zu.id} bei ${p.x.toFixed(1)}/${p.z.toFixed(1)}`);
            break;
          }
        }
      }
    }
    expect(fehler).toEqual([]);
  });

  it('kommen im echten Tageslauf rechtzeitig an', () => {
    const wo = new THREE.Vector3(500, 0, 500);
    bewohner.ordne(1, 6 * 60 + 40, true);
    let zeit = 0;
    for (let m = 6 * 60 + 40; m < 8 * 60 + 20; m += 1.2 / 10) {
      zeit += 0.1;
      bewohner.aktualisiere(0.1, zeit, 1, m, wo, unsichtbar);
    }
    const saal = bewohner.alle.filter((n) => n.haltung === 'sitzen' && n.raum === 'insel').map((n) => n.daten.id);
    expect(saal.length, saal.join()).toBeGreaterThanOrEqual(10);
  });
});

describe('Aufsicht', () => {
  const stelle = (x: number, z: number) => {
    const k = bewohner.npc('knarr');
    bewohner.ordne(1, 23 * 60, true);
    Object.assign(k, { x: 0, z: -21, y: 0.2, blick: Math.PI / 2, raum: 'insel', angekommen: false });
    k.schautZu = { x: 10, z: -21 };
    let ergebnis: string | undefined;
    for (let i = 0; i < 30 && !ergebnis; i++) ergebnis = bewohner.aktualisiere(0.1, i / 10, 1, 23 * 60, new THREE.Vector3(x, 0.2, z), { ...unsichtbar, erlaubt: false });
    k.schautZu = undefined;
    bewohner.verdacht = 0;
    return ergebnis;
  };
  it('erwischt, wer im Sichtkegel steht', () => expect(stelle(5, -21)).toBe('erwischt'));
  it('übersieht, wer dahinter steht', () => expect(stelle(-5, -21)).toBeUndefined());
  it('sieht nicht durch Wände', () => expect(stelle(6, -15.5)).toBeUndefined());
  it('hat gültige Routen', () => {
    for (const r of Object.values(PATROUILLEN)) for (const id of r) expect(bewohner.netz.knoten.has(id), id).toBe(true);
  });
});

describe('Aufgaben', () => {
  it('verweisen nur auf Dinge, die es gibt', () => {
    const stationen = new Set(welt.interaktionen.flatMap((i) => (i.handlung.art === 'station' ? [i.handlung.id] : [])));
    for (const f of FACHLISTE) expect(stationen).toContain(`fach:${f}`);
    for (const q of QUESTS) {
      if (q.start) expect(NPCS.some((n) => n.id === q.start!.npc)).toBe(true);
      expect(WANDLUNGEN[q.wandelraum!]).toBeDefined();
      for (const s of q.schritte) {
        if (s.art === 'rede') expect(NPCS.some((n) => n.id === s.npc), s.npc).toBe(true);
        if (s.art === 'sammle') expect(GEGENSTAENDE[s.ding], s.ding).toBeDefined();
        if (s.art === 'station' || s.art === 'raetsel' || s.art === 'finale') expect(stationen, s.id).toContain(s.id);
        if (s.art === 'zauber') expect(ZAUBER[s.zauber]).toBeDefined();
      }
    }
  });

  it('lassen sich alle bis zum Ende spielen', () => {
    const st = neuerStand('Test', 'glut', STANDARDAUSSEHEN);
    const b = new Questbuch(() => st);
    for (const q of QUESTS) {
      if (q.start) {
        expect(b.angebote(q.start.npc).map((x) => x.id)).toContain(q.id);
        b.beginne(q.id);
      }
      for (let i = 0; i < q.schritte.length; i++) {
        const s = b.schritt(q.id)!;
        if (s.art === 'sammle') {
          let fertig: string | undefined;
          for (const f of b.funde().filter((x) => x.quest === q.id)) fertig = b.sammle(f).schrittFertig ?? fertig;
          expect(fertig).toBe(q.id);
        }
        if (s.art === 'rede') expect(b.gespraeche(s.npc).map((g) => g.quest.id), `${q.id} ${i}`).toContain(q.id);
        expect(b.weiter(q.id)).toBe(i === q.schritte.length - 1);
      }
      if (q.id !== 'grundton') expect(st.quests[q.id].fertig).toBe(true);
    }
    expect(st.tasche.leuchtpilz).toBe(0);
  });
});

describe('Tag und Körper', () => {
  it('kennt zu jeder Minute eine Phase', () => {
    expect(ZEITPLAN[0].ab).toBe(0);
    expect(phaseUm(7 * 60).phase).toBe('fruehstueck');
    expect(istNachtruhe(22 * 60)).toBe(true);
    expect(istNachtruhe(5 * 60)).toBe(true);
    expect(istNachtruhe(12 * 60)).toBe(false);
    for (let t = 1; t < 12; t++) expect(new Set(faecherAm(t)).size).toBe(2);
    for (const f of FACHLISTE) expect(NPCS.some((n) => n.id === FAECHER[f].lehrkraft)).toBe(true);
  });

  it('verändert die Körperform langsam und in Grenzen', () => {
    expect(naechsteFuelle(0, TAGESBEDARF, 0, TAGESBEDARF)).toBeCloseTo(0);
    expect(naechsteFuelle(0, 20, 0, TAGESBEDARF)).toBeGreaterThan(0.2);
    expect(naechsteFuelle(0, 20, 4000, TAGESBEDARF)).toBeLessThan(naechsteFuelle(0, 20, 0, TAGESBEDARF));
    let v = 0;
    for (let i = 0; i < 50; i++) v = naechsteFuelle(v, 40, 0, TAGESBEDARF);
    expect(v).toBe(FUELLE_MAX);
    for (let i = 0; i < 50; i++) v = naechsteFuelle(v, 0, 5000, TAGESBEDARF);
    expect(v).toBe(FUELLE_MIN);
  });

  it('lädt Spielstände und verwirft kaputte', () => {
    const s = neuerStand('Mia', 'wurzel', STANDARDAUSSEHEN);
    s.merker.x = 3;
    expect(pruefeStand(JSON.parse(JSON.stringify(s)))).toEqual(s);
    const alt = JSON.parse(JSON.stringify(s));
    delete alt.dates;
    alt.minute = null;
    expect(pruefeStand(alt)).toMatchObject({ dates: {}, minute: s.minute });
    expect(pruefeStand({ version: 1 })).toBeUndefined();
    expect(pruefeStand(null)).toBeUndefined();
  });
});
