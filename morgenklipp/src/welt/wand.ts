import * as THREE from 'three';
import { FARBE } from '../daten/farben';
import type { Baukasten } from './baukasten';
import type { Bauplatz } from './bauplatz';

export interface Oeffnung {
  mitte: number; breite: number; unten: number; oben: number;
  art: 'fenster' | 'tuer';
  /** Oberer Abschluss als Halbkreis */
  bogen?: boolean;
}

export interface Wandplan {
  achse: 'x' | 'z';
  /** Lage der Wandmitte quer zur Achse */
  fest: number;
  von: number; bis: number; unten: number; oben: number; dicke: number;
  oeffnungen?: Oeffnung[];
  /** Auf welcher Seite der Innenraum liegt. Ohne Angabe ist es eine freie Mauer. */
  innenSeite?: 1 | -1;
  farbeAussen?: number; farbeInnen?: number;
  sockel?: number;
}

const GLASFARBEN = [0x9fd0cf, 0xffd58a, 0x7fb3c9, 0xe8f0dc];

/** Gerade Wand mit Fenstern, Türöffnungen, Bögen, Sockel und Kollision. */
export function wand(p: Bauplatz, w: Wandplan): void {
  const oeffnungen = [...(w.oeffnungen ?? [])].sort((a, b) => a.mitte - b.mitte);
  const innen = w.innenSeite ?? 0;
  const schichten: { b: Baukasten; mitte: number; dicke: number; farbe: number; vorn: number }[] = innen
    ? [
        { b: p.aussen, mitte: w.fest - (innen * w.dicke) / 4, dicke: w.dicke / 2, farbe: w.farbeAussen ?? FARBE.kalk, vorn: -innen },
        { b: p.innen, mitte: w.fest + (innen * w.dicke) / 4, dicke: w.dicke / 2, farbe: w.farbeInnen ?? FARBE.putzInnen, vorn: innen },
      ]
    : [{ b: p.aussen, mitte: w.fest, dicke: w.dicke, farbe: w.farbeAussen ?? FARBE.kalk, vorn: 0 }];

  const kasten = (b: Baukasten, s0: number, s1: number, y0: number, y1: number, quer: number, dicke: number, farbe: number) => {
    if (s1 - s0 < 0.001 || y1 - y0 < 0.001) return;
    const s = (s0 + s1) / 2;
    const y = (y0 + y1) / 2;
    if (w.achse === 'x') b.quader(s, y, quer, s1 - s0, y1 - y0, dicke, farbe);
    else b.quader(quer, y, s, dicke, y1 - y0, s1 - s0, farbe);
  };
  const fest = (s0: number, s1: number, y0: number, y1: number) => {
    if (s1 - s0 < 0.001 || y1 - y0 < 0.001) return;
    const s = (s0 + s1) / 2;
    const y = (y0 + y1) / 2;
    if (w.achse === 'x') p.physik.quader(s, y, w.fest, s1 - s0, y1 - y0, w.dicke);
    else p.physik.quader(w.fest, y, s, w.dicke, y1 - y0, s1 - s0);
  };
  const mauer = (s0: number, s1: number, y0: number, y1: number) => {
    for (const l of schichten) kasten(l.b, s0, s1, y0, y1, l.mitte, l.dicke, l.farbe);
    fest(s0, s1, y0, y1);
  };
  const sockel = (s0: number, s1: number) => {
    if (!w.sockel || !innen) return;
    const quer = w.fest + innen * (w.dicke / 2 + 0.03);
    kasten(p.innen, s0, s1, w.unten, w.unten + w.sockel, quer, 0.06, FARBE.taefer);
    kasten(p.innen, s0, s1, w.unten + w.sockel, w.unten + w.sockel + 0.07, quer, 0.12, FARBE.holzDunkel);
    for (let s = s0 + 0.4; s < s1 - 0.2; s += 0.8) kasten(p.innen, s - 0.03, s + 0.03, w.unten, w.unten + w.sockel, quer, 0.09, FARBE.gruenspanDunkel);
  };

  let s = w.von;
  let sockelStart = w.von;
  for (const o of oeffnungen) {
    const l = o.mitte - o.breite / 2;
    const r = o.mitte + o.breite / 2;
    mauer(s, l, w.unten, w.oben);
    mauer(l, r, w.unten, o.unten);
    mauer(l, r, o.oben, w.oben);
    if (o.art === 'tuer') {
      sockel(sockelStart, l);
      sockelStart = r;
    }
    if (o.bogen) {
      const radius = o.breite / 2;
      const sh = new THREE.Shape();
      sh.moveTo(-radius, 0); sh.lineTo(-radius, radius); sh.lineTo(radius, radius); sh.lineTo(radius, 0);
      sh.absarc(0, 0, radius, 0, Math.PI, false);
      for (const e of schichten) {
        if (w.achse === 'x') e.b.form(sh, e.dicke, o.mitte, o.oben - radius, e.mitte - e.dicke / 2, e.farbe);
        else e.b.form(sh, e.dicke, e.mitte - e.dicke / 2, o.oben - radius, o.mitte, e.farbe, { ry: Math.PI / 2 });
      }
    }
    if (o.art === 'fenster') fenster(p, w, o, kasten, fest);
    // Steinrahmen
    for (const e of schichten) {
      if (!e.vorn && w.dicke > 1) continue;
      const seiten = e.vorn ? [e.vorn] : [-1, 1];
      for (const v of seiten) {
        const quer = w.fest + v * (w.dicke / 2 + 0.03);
        const oben = o.bogen ? o.oben - o.breite / 2 : o.oben;
        kasten(e.b, l - 0.16, l, o.unten, oben, quer, 0.1, FARBE.sandstein);
        kasten(e.b, r, r + 0.16, o.unten, oben, quer, 0.1, FARBE.sandstein);
        if (o.art === 'fenster') kasten(e.b, l - 0.24, r + 0.24, o.unten - 0.14, o.unten, quer + v * 0.04, 0.22, FARBE.sandstein);
        if (o.bogen) {
          const radius = o.breite / 2;
          const sh = new THREE.Shape();
          sh.absarc(0, 0, radius + 0.17, 0, Math.PI, false);
          sh.absarc(0, 0, radius, Math.PI, 0, true);
          if (w.achse === 'x') e.b.form(sh, 0.1, o.mitte, oben, quer - 0.05, FARBE.sandstein);
          else e.b.form(sh, 0.1, quer - 0.05, oben, o.mitte, FARBE.sandstein, { ry: Math.PI / 2 });
        } else kasten(e.b, l - 0.16, r + 0.16, o.oben, o.oben + 0.18, quer, 0.12, FARBE.sandstein);
      }
    }
    s = r;
  }
  mauer(s, w.bis, w.unten, w.oben);
  sockel(sockelStart, w.bis);
}

function fenster(
  p: Bauplatz, w: Wandplan, o: Oeffnung,
  kasten: (b: Baukasten, s0: number, s1: number, y0: number, y1: number, quer: number, dicke: number, farbe: number) => void,
  fest: (s0: number, s1: number, y0: number, y1: number) => void,
): void {
  const l = o.mitte - o.breite / 2;
  const spalten = Math.max(2, Math.round(o.breite / 0.55));
  const reihen = Math.max(2, Math.round((o.oben - o.unten) / 0.6));
  const b = o.breite / spalten;
  const h = (o.oben - o.unten) / reihen;
  for (let i = 0; i < spalten; i++) {
    for (let k = 0; k < reihen; k++) {
      const farbe = GLASFARBEN[(i * 7 + k * 3 + i * k) % GLASFARBEN.length];
      kasten(p.glas, l + i * b, l + (i + 1) * b, o.unten + k * h, o.unten + (k + 1) * h, w.fest, 0.02, farbe);
    }
  }
  const hoeheBei = (s: number) => {
    const r = o.breite / 2;
    return o.bogen ? o.oben - r + Math.sqrt(Math.max(0, r * r - (s - o.mitte) ** 2)) : o.oben;
  };
  for (let i = 1; i < spalten; i++) kasten(p.innen, l + i * b - 0.025, l + i * b + 0.025, o.unten, hoeheBei(l + i * b), w.fest, 0.07, FARBE.holzDunkel);
  for (let k = 1; k < reihen; k++) {
    const y = o.unten + k * h;
    const ueber = o.bogen ? Math.max(0, y - (o.oben - o.breite / 2)) : 0;
    const halb = Math.sqrt(Math.max(0, (o.breite / 2) ** 2 - ueber ** 2));
    kasten(p.innen, o.mitte - halb, o.mitte + halb, y - 0.02, y + 0.02, w.fest, 0.06, FARBE.holzDunkel);
  }
  fest(l, l + o.breite, o.unten, o.oben);
}
