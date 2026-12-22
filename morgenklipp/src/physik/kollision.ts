/**
 * Kleine Physik für eine aufrechte Figur: feste Quader (um y drehbar) und
 * stehende Zylinder in einem Suchgitter, dazu das Höhenfeld des Geländes.
 */
export interface Koerper {
  x: number;
  z: number;
  unten: number;
  oben: number;
  /** Halbe Breite und Tiefe beim Quader, beim Zylinder ist hx der Radius. */
  hx: number;
  hz: number;
  rund: boolean;
  cos: number;
  sin: number;
  aktiv: boolean;
  /** Ob die Kamera davor stehen bleibt. Dünnes wie Geländer lässt sie durch. */
  haeltKamera: boolean;
}

export interface Gelaendehoehe {
  hoehe(x: number, z: number): number;
}

export const STUFE = 0.42;
const ZELLE = 4;
const schluessel = (i: number, k: number) => (i + 2048) * 4096 + (k + 2048);

export class Physikwelt {
  readonly koerper: Koerper[] = [];
  private gitter = new Map<number, Koerper[]>();
  private treffer: Koerper[] = [];

  constructor(readonly gelaende: Gelaendehoehe) {}

  quader(x: number, y: number, z: number, breite: number, hoehe: number, tiefe: number, winkel = 0, haeltKamera = true): Koerper {
    return this.fuegeHinzu({
      x, z, unten: y - hoehe / 2, oben: y + hoehe / 2, hx: breite / 2, hz: tiefe / 2,
      rund: false, cos: Math.cos(winkel), sin: Math.sin(winkel), aktiv: true, haeltKamera,
    });
  }

  zylinder(x: number, unten: number, z: number, radius: number, hoehe: number, haeltKamera = false): Koerper {
    return this.fuegeHinzu({
      x, z, unten, oben: unten + hoehe, hx: radius, hz: radius,
      rund: true, cos: 1, sin: 0, aktiv: true, haeltKamera,
    });
  }

  private fuegeHinzu(k: Koerper): Koerper {
    const ax = Math.abs(k.cos) * k.hx + Math.abs(k.sin) * k.hz;
    const az = Math.abs(k.sin) * k.hx + Math.abs(k.cos) * k.hz;
    for (let i = Math.floor((k.x - ax) / ZELLE); i <= Math.floor((k.x + ax) / ZELLE); i++) {
      for (let j = Math.floor((k.z - az) / ZELLE); j <= Math.floor((k.z + az) / ZELLE); j++) {
        const s = schluessel(i, j);
        const liste = this.gitter.get(s);
        if (liste) liste.push(k);
        else this.gitter.set(s, [k]);
      }
    }
    this.koerper.push(k);
    return k;
  }

  /** Alle aktiven Körper, deren Gitterzellen den Bereich berühren. Das Ergebnis gilt bis zur nächsten Suche. */
  private suche(x0: number, z0: number, x1: number, z1: number): Koerper[] {
    const t = this.treffer;
    t.length = 0;
    for (let i = Math.floor(x0 / ZELLE); i <= Math.floor(x1 / ZELLE); i++) {
      for (let j = Math.floor(z0 / ZELLE); j <= Math.floor(z1 / ZELLE); j++) {
        const liste = this.gitter.get(schluessel(i, j));
        if (liste) for (const k of liste) if (k.aktiv && !t.includes(k)) t.push(k);
      }
    }
    return t;
  }

  private static abstand(k: Koerper, x: number, z: number): number {
    const dx = x - k.x;
    const dz = z - k.z;
    if (k.rund) return Math.hypot(dx, dz) - k.hx;
    const lx = Math.abs(dx * k.cos - dz * k.sin) - k.hx;
    const lz = Math.abs(dx * k.sin + dz * k.cos) - k.hz;
    return lx > 0 && lz > 0 ? Math.hypot(lx, lz) : Math.max(lx, lz);
  }

  /** Höchste Fläche unter den Füßen, auf die man noch steigen kann. */
  boden(x: number, z: number, fuss: number, radius = 0.12): { y: number; gelaende: boolean } {
    let y = this.gelaende.hoehe(x, z);
    let gelaende = true;
    for (const k of this.suche(x - radius, z - radius, x + radius, z + radius)) {
      if (k.oben > y && k.oben <= fuss + STUFE && Physikwelt.abstand(k, x, z) < radius) {
        y = k.oben;
        gelaende = false;
      }
    }
    return { y, gelaende };
  }

  /** Unterkante des nächsten Hindernisses über dem Kopf. */
  decke(x: number, z: number, kopf: number, radius = 0.12): number {
    let y = Infinity;
    for (const k of this.suche(x - radius, z - radius, x + radius, z + radius)) {
      if (k.unten >= kopf - 0.25 && k.unten < y && Physikwelt.abstand(k, x, z) < radius) y = k.unten;
    }
    return y;
  }

  /** Schiebt einen stehenden Zylinder aus allen Hindernissen heraus. */
  schiebeHeraus(p: { x: number; z: number }, fuss: number, radius: number, hoehe: number): void {
    for (let runde = 0; runde < 3; runde++) {
      let bewegt = false;
      for (const k of this.suche(p.x - radius, p.z - radius, p.x + radius, p.z + radius)) {
        if (k.oben <= fuss + STUFE || k.unten >= fuss + hoehe) continue;
        const dx = p.x - k.x;
        const dz = p.z - k.z;
        if (k.rund) {
          const d = Math.hypot(dx, dz);
          const fehlt = radius + k.hx - d;
          if (fehlt <= 1e-6) continue;
          p.x += d > 1e-6 ? (dx / d) * fehlt : fehlt;
          p.z += d > 1e-6 ? (dz / d) * fehlt : 0;
          bewegt = true;
          continue;
        }
        const lx = dx * k.cos - dz * k.sin;
        const lz = dx * k.sin + dz * k.cos;
        const nx = Math.min(k.hx, Math.max(-k.hx, lx));
        const nz = Math.min(k.hz, Math.max(-k.hz, lz));
        let ax = lx - nx;
        let az = lz - nz;
        const d = Math.hypot(ax, az);
        if (d >= radius - 1e-6) continue;
        if (d > 1e-6) {
          ax *= (radius - d) / d;
          az *= (radius - d) / d;
        } else if (k.hx - Math.abs(lx) < k.hz - Math.abs(lz)) {
          ax = (k.hx - Math.abs(lx) + radius) * (lx < 0 ? -1 : 1);
          az = 0;
        } else {
          ax = 0;
          az = (k.hz - Math.abs(lz) + radius) * (lz < 0 ? -1 : 1);
        }
        p.x += ax * k.cos + az * k.sin;
        p.z += -ax * k.sin + az * k.cos;
        bewegt = true;
      }
      if (!bewegt) return;
    }
  }

  /** Freie Strecke entlang eines Strahls (Richtung normiert), Hindernisse um `rand` vergrößert. */
  freieStrecke(ox: number, oy: number, oz: number, rx: number, ry: number, rz: number, laenge: number, rand: number): number {
    let frei = laenge;
    const ex = ox + rx * laenge;
    const ez = oz + rz * laenge;
    for (const k of this.suche(Math.min(ox, ex) - rand, Math.min(oz, ez) - rand, Math.max(ox, ex) + rand, Math.max(oz, ez) + rand)) {
      if (!k.haeltKamera) continue;
      const dx = ox - k.x;
      const dz = oz - k.z;
      let ein = 0;
      let aus = frei;
      const schneide = (o: number, r: number, min: number, max: number) => {
        if (Math.abs(r) < 1e-9) {
          if (o < min || o > max) aus = -1;
          return;
        }
        const a = (min - o) / r;
        const b = (max - o) / r;
        ein = Math.max(ein, Math.min(a, b));
        aus = Math.min(aus, Math.max(a, b));
      };
      schneide(oy, ry, k.unten - rand, k.oben + rand);
      if (k.rund) {
        const a = rx * rx + rz * rz;
        const b = dx * rx + dz * rz;
        const c = dx * dx + dz * dz - (k.hx + rand) ** 2;
        const w = b * b - a * c;
        if (a < 1e-9 ? c > 0 : w < 0) continue;
        if (a >= 1e-9) {
          ein = Math.max(ein, (-b - Math.sqrt(w)) / a);
          aus = Math.min(aus, (-b + Math.sqrt(w)) / a);
        }
      } else {
        schneide(dx * k.cos - dz * k.sin, rx * k.cos - rz * k.sin, -k.hx - rand, k.hx + rand);
        schneide(dx * k.sin + dz * k.cos, rx * k.sin + rz * k.cos, -k.hz - rand, k.hz + rand);
      }
      if (ein <= aus && ein < frei) frei = ein;
    }
    return frei;
  }
}
