import { GEGENSTAENDE } from '../daten/gegenstaende';
import { NPCS } from '../daten/npcs';
import { quest } from '../daten/quests';
import { FAECHER, faecherAm, FACHLISTE, uhrzeit, ZEITPLAN } from '../daten/zeitplan';
import { ZAUBER, ZAUBERLISTE } from '../daten/zauber';
import { stufe } from '../ablauf/dialog';
import type { Spiel } from '../spiel';
import { el, farbe, knopf, sterne } from './dom';

export type Seite = 'aufgaben' | 'zauber' | 'leute' | 'tasche' | 'karte' | 'zeitplan';
const SEITEN: Record<Seite, string> = { aufgaben: 'Aufgaben', zauber: 'Zauber', leute: 'Leute', tasche: 'Tasche', karte: 'Wegweiser', zeitplan: 'Tagesplan' };
/** Ziele für den Wegweiser: Name, x, z oder Raum */
const ZIELE: [string, string][] = [
  ['Klangsaal (Essen)', 'saal'], ['Turmhalle', 'turmhalle'], ['Kollegium', 'kollegium'], ['Bibliothek', 'bibliothek'], ['Krankenstation', 'kranken'],
  ['Klanglehre', 'klang'], ['Trankkunst', 'traenke'], ['Runenkunde', 'runen'], ['Sternwarte', 'sterne'], ['Gewächshaus', 'pflanzen'],
  ['Meine Wohngemeinschaft', 'wohnung'], ['Hütte und Gehege', 'gehege'], ['Hafendorf und Laden', 'laden'], ['Südstrand und Höhle', 'hoehle'],
];

export function oeffneTagebuch(sp: Spiel, seite: Seite = 'aufgaben'): void {
  const st = sp.stand;
  const k = el('div', 'tagebuch');
  const reiter = el('nav');
  const inhalt = el('div', 'inhalt');
  (Object.keys(SEITEN) as Seite[]).forEach((s) => {
    const b = knopf(SEITEN[s], () => {
      oeffneTagebuch(sp, s);
    });
    b.setAttribute('aria-current', s === seite ? 'page' : 'false');
    reiter.append(b);
  });
  const eintrag = (titel: string, text: string, rechts?: HTMLElement | string, tupfer?: number) => {
    const e = el('div', 'eintrag');
    if (tupfer !== undefined) {
      const t = el('i', 'tupfer');
      t.style.background = farbe(tupfer);
      e.append(t);
    }
    const m = el('div');
    m.append(el('b', '', titel), el('span', '', text));
    e.append(m);
    if (rechts) e.append(typeof rechts === 'string' ? el('em', '', rechts) : rechts);
    inhalt.append(e);
    return e;
  };

  if (seite === 'aufgaben') {
    const aktive = sp.quests.aktive();
    for (const q of aktive) {
      const verfolgt = sp.verfolgt === q.id;
      eintrag(`${q.haupt ? '✦ ' : ''}${q.name}`, sp.quests.schritt(q.id)!.text, knopf(verfolgt ? 'Wird gezeigt' : 'Zeigen', () => {
        sp.verfolge(q.id);
        sp.fenster.schliesse();
      }, verfolgt ? 'zart' : ''));
    }
    if (!aktive.length) inhalt.append(el('p', 'leer', 'Keine offenen Aufgaben. Sprich mit den Leuten auf der Insel, irgendjemand braucht immer Hilfe.'));
    const fertig = Object.keys(st.quests).filter((id) => st.quests[id].fertig);
    if (fertig.length) inhalt.append(el('h3', '', 'Geschafft'), el('p', 'leer', fertig.map((id) => quest(id).name).join(', ')));
  } else if (seite === 'zauber') {
    ZAUBERLISTE.forEach((z, i) => {
      const kann = st.zauber.includes(z);
      eintrag(ZAUBER[z].name, kann ? ZAUBER[z].text : `Noch unbekannt. ${ZAUBER[z].woher}`, kann ? knopf(st.gewaehlt === z ? 'Gewählt' : 'Wählen', () => {
        sp.waehleZauber(z);
        sp.fenster.schliesse();
      }, st.gewaehlt === z ? 'zart' : '') : undefined, kann ? ZAUBER[z].farbe : 0x55506a).dataset.nr = String(i + 1);
    });
    inhalt.append(el('h3', '', 'Fächer'));
    for (const f of FACHLISTE) eintrag(FAECHER[f].name, `Lehrkraft: ${NPCS.find((n) => n.id === FAECHER[f].lehrkraft)!.name}`, sterne(st.faecher[f] ?? 0));
  } else if (seite === 'leute') {
    const kennt = NPCS.filter((n) => st.merker[`kennt_${n.id}`]);
    for (const n of kennt.sort((a, b) => (st.freundschaft[b.id] ?? 0) - (st.freundschaft[a.id] ?? 0))) {
      const wert = Math.round(st.freundschaft[n.id] ?? 0);
      const r = el('div', 'rechts');
      const m = el('meter');
      Object.assign(m, { min: 0, max: 100, value: Math.max(0, wert) });
      m.setAttribute('aria-label', `Freundschaft ${wert} von 100`);
      r.append(m, knopf('Finden', () => {
        sp.zeigeWegZu({ npc: n.id });
        sp.fenster.schliesse();
      }, 'zart'));
      const mochte = n.mag.filter((g) => st.merker[`geschenk_${n.id}_${g}`]).map((g) => GEGENSTAENDE[g].name);
      eintrag(n.name, `${n.titel}, ${st.partner === n.id ? 'ihr seid ein Paar' : stufe(wert)}${mochte.length ? `. Mag: ${mochte.join(', ')}` : ''}`, r, n.aussehen.schal);
    }
    if (!kennt.length) inhalt.append(el('p', 'leer', 'Du kennst noch niemanden. Geh auf jemanden zu und sag Hallo!'));
  } else if (seite === 'tasche') {
    const dinge = Object.keys(st.tasche).filter((d) => st.tasche[d] > 0);
    for (const d of dinge) eintrag(GEGENSTAENDE[d].name, GEGENSTAENDE[d].text, `${st.tasche[d]} Stück`, GEGENSTAENDE[d].farbe);
    if (!dinge.length) inhalt.append(el('p', 'leer', 'Deine Tasche ist leer. Draußen wachsen Mondbeeren und Glockenblumen, am Strand liegen Flüstermuscheln.'));
  } else if (seite === 'karte') {
    inhalt.append(el('p', 'leer', 'Wohin möchtest du? Der Pfeil oben zeigt dir den Weg.'));
    const g = el('div', 'ziele');
    for (const [name, id] of ZIELE) {
      g.append(knopf(name, () => {
        sp.zeigeWegZu({ ort: id });
        sp.fenster.schliesse();
      }, 'zart'));
    }
    inhalt.append(g);
  } else {
    const [a, b] = faecherAm(st.tag);
    for (const z of ZEITPLAN.slice(1)) {
      const text = z.phase === 'stunde1' || z.phase === 'stunde2' ? `${FAECHER[a].name} oder ${FAECHER[b].name}` : { fruehstueck: 'Im Klangsaal', abendessen: 'Im Klangsaal', nacht: 'Ab jetzt nur noch in den Wohngemeinschaften', freizeit: 'Mach, was du willst', abend: 'Gemeinschaftsraum, Sterne, Verabredungen' }[z.phase as string] ?? '';
      eintrag(z.name, text, `${uhrzeit(z.ab)} Uhr`);
    }
    const e = eintrag('', '');
    e.replaceChildren(el('p', 'leer', 'Du wählst selbst, welche der beiden Stunden du besuchst. Üben geht jederzeit, Punkte gibt es nur im Unterricht.'));
  }
  k.append(reiter, inhalt);
  sp.fenster.zeige(k, { titel: 'Tagebuch', klasse: 'buch' });
}
