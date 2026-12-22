import { FUNDORTE, GEGENSTAENDE } from '../daten/gegenstaende';
import { quest, QUESTS, type Quest, type Schritt } from '../daten/quests';
import type { Stand } from '../kern/stand';

export interface Fund { schluessel: string; ding: string; x: number; z: number; quest?: string; nr: number }

/** Verfolgt Aufgaben im Spielstand. Kennt weder Bild noch Fenster. */
export class Questbuch {
  constructor(private stand: () => Stand) {}

  aktive(): Quest[] {
    const q = this.stand().quests;
    return QUESTS.filter((x) => q[x.id] && !q[x.id].fertig);
  }

  schritt(id: string): Schritt | undefined {
    const s = this.stand().quests[id];
    return s && !s.fertig ? quest(id).schritte[s.schritt] : undefined;
  }

  /** Aufgaben, die eine Figur gerade anbietet. */
  angebote(npc: string): Quest[] {
    const s = this.stand();
    return QUESTS.filter((q) => q.start?.npc === npc && !s.quests[q.id] && (!q.start.nach || s.quests[q.start.nach]?.fertig));
  }

  beginne(id: string): void {
    this.stand().quests[id] = { schritt: 0, genommen: [], fertig: false };
    if (id === 'brief') this.nimmAuf('brief');
  }

  /** Aufgabenschritte, bei denen man mit dieser Figur reden soll. */
  gespraeche(npc: string): { quest: Quest; schritt: Extract<Schritt, { art: 'rede' }> }[] {
    return this.aktive().flatMap((q) => {
      const s = this.schritt(q.id);
      return s?.art === 'rede' && s.npc === npc && (!s.nimm || (this.stand().tasche[s.nimm[0]] ?? 0) >= s.nimm[1]) ? [{ quest: q, schritt: s }] : [];
    });
  }

  passende<A extends Schritt['art']>(art: A, pruefe: (s: Extract<Schritt, { art: A }>) => boolean): { quest: Quest; schritt: Extract<Schritt, { art: A }> } | undefined {
    for (const q of this.aktive()) {
      const s = this.schritt(q.id);
      if (s?.art === art && pruefe(s as Extract<Schritt, { art: A }>)) return { quest: q, schritt: s as Extract<Schritt, { art: A }> };
    }
    return undefined;
  }

  /** Einen Schritt weiter. Liefert wahr, wenn die Aufgabe damit fertig ist. */
  weiter(id: string): boolean {
    const st = this.stand();
    const s = st.quests[id];
    const q = quest(id);
    const alt = q.schritte[s.schritt];
    if (alt?.art === 'rede' && alt.nimm) st.tasche[alt.nimm[0]] = Math.max(0, (st.tasche[alt.nimm[0]] ?? 0) - alt.nimm[1]);
    s.schritt++;
    s.genommen = [];
    if (s.schritt < q.schritte.length) return false;
    s.fertig = true;
    st.punkte += q.lohn.punkte;
    st.muenzen += q.lohn.muenzen;
    if (q.lohn.ding) this.nimmAuf(q.lohn.ding);
    if (q.lohn.freund) st.freundschaft[q.lohn.freund] = Math.min(100, (st.freundschaft[q.lohn.freund] ?? 0) + 18);
    st.merker[`quest_${id}`] = st.tag;
    return true;
  }

  nimmAuf(ding: string): void {
    const t = this.stand().tasche;
    t[ding] = (t[ding] ?? 0) + 1;
  }

  /** Alles, was gerade in der Welt liegt: Questdinge und tägliche Funde. */
  funde(): Fund[] {
    const st = this.stand();
    const liste: Fund[] = [];
    for (const q of this.aktive()) {
      const s = this.schritt(q.id);
      if (s?.art !== 'sammle') continue;
      s.orte.forEach(([x, z], nr) => {
        if (!st.quests[q.id].genommen.includes(nr)) liste.push({ schluessel: `${q.id}:${nr}`, ding: s.ding, x, z, quest: q.id, nr });
      });
    }
    for (const f of FUNDORTE) {
      f.orte.forEach(([x, z], nr) => {
        const schluessel = `${f.ding}:${nr}`;
        if (!st.heute.gesammelt.includes(schluessel)) liste.push({ schluessel, ding: f.ding, x, z, nr });
      });
    }
    return liste;
  }

  sammle(f: Fund): { name: string; schrittFertig?: string } {
    const st = this.stand();
    this.nimmAuf(f.ding);
    const name = GEGENSTAENDE[f.ding].name;
    if (!f.quest) {
      st.heute.gesammelt.push(f.schluessel);
      return { name };
    }
    const s = st.quests[f.quest];
    s.genommen.push(f.nr);
    const schritt = this.schritt(f.quest) as Extract<Schritt, { art: 'sammle' }>;
    if (s.genommen.length >= schritt.anzahl) return { name, schrittFertig: f.quest };
    return { name: `${name} (${s.genommen.length} von ${schritt.anzahl})` };
  }
}
