import * as THREE from 'three';
import { NPCS } from '../daten/npcs';
import { istNachtruhe } from '../daten/zeitplan';
import { klemme, naehere } from '../kern/zufall';
import type { Tuer } from '../welt/tuer';
import type { Welt } from '../welt/welt';
import { Npc } from './npc';
import { PATROUILLEN, planVon } from './plan';
import { platz, Wegenetz, type Platz } from './wege';

const SICHTWEITE = 9;
const SICHTWINKEL = 0.6;

export interface Beobachtung { schleicht: boolean; rennt: boolean; leuchtet: boolean; erlaubt: boolean }

/** Alle Figuren der Insel samt Tagesplan, Türen und nächtlicher Aufsicht. */
export class Bewohner {
  readonly alle: Npc[];
  readonly netz = new Wegenetz();
  readonly gruppe = new THREE.Group();
  /** 0 unbemerkt bis 1 erwischt */
  verdacht = 0;
  private saalplaetze: Platz[];
  private planzeit = 99;
  private kegel = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>();
  private runde: Record<string, number> = {};
  private automatisch = new Map<Tuer, number>();

  constructor(private welt: Welt) {
    this.saalplaetze = welt.sitze.filter((s) => s.y < 1 && s.x > 26 && s.x < 41 && s.z < 6 && s.z > -20).map((s) => ({ x: s.x, z: s.z, blick: s.blick, raum: 'insel' }));
    this.alle = NPCS.map((d) => new Npc(d, welt, this.netz, this.gruppe));
    for (const id of Object.keys(PATROUILLEN)) {
      const n = 14;
      const p: number[] = [];
      for (let i = 0; i < n; i++) {
        const a = -SICHTWINKEL + (i / n) * SICHTWINKEL * 2;
        const b = -SICHTWINKEL + ((i + 1) / n) * SICHTWINKEL * 2;
        p.push(0, 0, 0, Math.sin(a) * SICHTWEITE, 0, Math.cos(a) * SICHTWEITE, Math.sin(b) * SICHTWEITE, 0, Math.cos(b) * SICHTWEITE);
      }
      const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffd070, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
      m.visible = false;
      this.kegel.set(id, m);
      this.gruppe.add(m);
    }
  }

  npc(id: string): Npc {
    return this.alle.find((n) => n.daten.id === id)!;
  }

  platzVon(id: string): Platz {
    return platz(id, this.saalplaetze);
  }

  freierSaalplatz(x: number, z: number): Platz | undefined {
    return this.saalplaetze.filter((p) => !this.besetzt(p.x, p.z)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  }

  besetzt(x: number, z: number): boolean {
    return this.alle.some((n) => n.haltung !== 'boden' && Math.hypot(n.x - x, n.z - z) < 0.5);
  }

  /** Verteilt alle sofort auf ihre Plätze, etwa nach dem Schlafen. */
  ordne(tag: number, minute: number, sofort: boolean): void {
    for (const n of this.alle) {
      if (istNachtruhe(minute) && PATROUILLEN[n.daten.id]) {
        if (sofort) {
          this.runde[n.daten.id] = 0;
          n.geheZu(this.runden(n), true);
        }
        continue;
      }
      n.geheZu(this.platzVon(planVon(n.daten, tag, minute)), sofort);
    }
  }

  private runden(n: Npc): Platz {
    const route = PATROUILLEN[n.daten.id];
    const k = this.netz.knoten.get(route[(this.runde[n.daten.id] ?? 0) % route.length])!;
    return { x: k.x, z: k.z, blick: n.blick, raum: k.raum };
  }

  naechster(x: number, y: number, z: number, raum: string, reichweite: number, blick: { x: number; z: number }): Npc | undefined {
    let best: Npc | undefined;
    let wert = Infinity;
    for (const n of this.alle) {
      if (n.raum !== raum || Math.abs(n.y - y) > 3) continue;
      const dx = n.x - x;
      const dz = n.z - z;
      const d = Math.hypot(dx, dz);
      if (d > reichweite) continue;
      const richtung = (dx * blick.x + dz * blick.z) / Math.max(d, 0.1);
      if (d > 1.2 && richtung < 0.25) continue;
      const w = d * (1.6 - richtung);
      if (w < wert) {
        wert = w;
        best = n;
      }
    }
    return best;
  }

  aktualisiere(dt: number, zeit: number, tag: number, minute: number, spieler: THREE.Vector3, b: Beobachtung): 'erwischt' | undefined {
    this.planzeit += dt;
    if (this.planzeit > 1.5) {
      this.planzeit = 0;
      this.ordne(tag, minute, false);
    }
    const nacht = istNachtruhe(minute);
    for (const n of this.alle) {
      if (nacht && PATROUILLEN[n.daten.id] && (n.angekommen || !n.ziel)) {
        this.runde[n.daten.id] = (this.runde[n.daten.id] ?? 0) + 1;
        n.geheZu(this.runden(n), false);
      }
      n.aktualisiere(dt, zeit, this.welt.raum, spieler);
    }
    this.bedieneTueren(dt, spieler);
    return this.wache(dt, zeit, nacht, spieler, b);
  }

  private bedieneTueren(dt: number, spieler: THREE.Vector3): void {
    for (const t of this.welt.tueren) {
      if (t.verschlossen) continue;
      const jemand = this.alle.find((n) => n.raum === 'insel' && !n.angekommen && Math.hypot(n.x - t.x, n.z - t.z) < 2);
      const alt = this.automatisch.get(t);
      if (jemand) {
        if (!t.offen) t.benutze(jemand.x, jemand.z);
        else if (alt === undefined) continue;
        this.automatisch.set(t, 1.2);
      } else if (alt !== undefined) {
        if (alt > 0) this.automatisch.set(t, alt - dt);
        else if (Math.hypot(spieler.x - t.x, spieler.z - t.z) > 1.8) {
          if (t.offen) t.benutze(spieler.x, spieler.z);
          this.automatisch.delete(t);
        }
      }
    }
  }

  private wache(dt: number, zeit: number, nacht: boolean, spieler: THREE.Vector3, b: Beobachtung): 'erwischt' | undefined {
    let gesehen = 0;
    for (const [id, m] of this.kegel) {
      const n = this.npc(id);
      // Wer gerade schwebt oder tanzt, passt nicht auf.
      const gebannt = (n.wirkung.schwebeklang ?? 0) > zeit || (n.wirkung.tanzklang ?? 0) > zeit;
      m.visible = nacht && n.raum === this.welt.raum && !gebannt;
      if (!m.visible) continue;
      m.position.set(n.x, n.sichtHoehe + 0.07, n.z);
      m.rotation.y = n.blick;
      m.material.color.setHex(this.verdacht > 0.05 ? 0xff6a50 : 0xffd070);
      if (b.erlaubt) continue;
      const dx = spieler.x - n.x;
      const dz = spieler.z - n.z;
      const d = Math.hypot(dx, dz);
      const weite = (b.schleicht ? 6 : SICHTWEITE) + (b.leuchtet ? 3 : 0);
      const winkel = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - n.blick), Math.cos(Math.atan2(dx, dz) - n.blick)));
      if (d > weite || Math.abs(spieler.y - n.y) > 2.4) continue;
      const hoert = b.rennt && d < 7;
      if (winkel > SICHTWINKEL && !hoert && d > 1.3) continue;
      const frei = this.welt.physik.freieStrecke(n.x, n.y + 1.5, n.z, dx / d, 0, dz / d, d, 0) >= d - 0.1;
      if (frei) gesehen = Math.max(gesehen, hoert && winkel > SICHTWINKEL ? 0.7 : 1.8 - d / weite);
    }
    this.verdacht = gesehen ? klemme(this.verdacht + gesehen * dt * 1.1, 0, 1) : naehere(this.verdacht, 0, 1.2, dt);
    if (this.verdacht < 0.01) this.verdacht = 0;
    if (this.verdacht >= 1) {
      this.verdacht = 0;
      return 'erwischt';
    }
    return undefined;
  }
}
