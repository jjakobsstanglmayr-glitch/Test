import { GEGENSTAENDE } from '../daten/gegenstaende';
import { npcDaten, REAKTIONEN } from '../daten/npcs';
import { TREFFPUNKTE } from '../daten/verabredungen';
import { ZAUBER, type Zauberart } from '../daten/zauber';
import type { Npc } from '../npc/npc';
import type { Spiel } from '../spiel';

/** Was eine Figur über frühere Verzauberungen sagt. */
const ERINNERT_ZAUBER: Record<string, string> = {
  schwebeklang: 'Übrigens: Beim nächsten Mal warnst du mich, bevor ich an der Decke hänge.',
  tanzklang: 'Meine Füße zucken immer noch im Takt. Das warst du, oder?',
  farbklang: 'Ich finde immer noch bunte Haare auf meinem Kissen. Ich weiß genau, wer das war.',
  schrumpfklang: 'Weißt du eigentlich, wie groß Ameisen aus der Nähe sind? Ich jetzt schon.',
};

export const stufe = (wert: number) => (wert >= 80 ? 'engste Vertraute' : wert >= 45 ? 'gute Freunde' : wert >= 15 ? 'bekannt' : wert < 0 ? 'verstimmt' : 'flüchtig bekannt');

/** Führt ein ganzes Gespräch mit einer Figur, bis man sich verabschiedet. */
export async function fuehreGespraech(sp: Spiel, n: Npc): Promise<void> {
  const d = n.daten;
  const st = sp.stand;
  const wert = () => st.freundschaft[d.id] ?? 0;
  const mag = (punkte: number) => { st.freundschaft[d.id] = Math.max(-20, Math.min(100, wert() + punkte)); };
  const unter = () => (st.partner === d.id ? `${d.titel}, ihr seid ein Paar` : `${d.titel}, ${stufe(wert())}`);
  const sage = (text: string, wahl: string[] = ['Weiter']) => sp.fenster.frage(d.name, text.replaceAll('{name}', st.name), wahl, unter());

  // Begrüßung: Neues und Erinnerungen gehen vor.
  let gruss = d.gruss[wert() >= 45 ? 2 : wert() >= 12 ? 1 : 0];
  const kennt = !!st.merker[`kennt_${d.id}`];
  if (!st.heute.gesprochen.includes(d.id)) {
    st.heute.gesprochen.push(d.id);
    mag(kennt ? 2 : 3);
    const zauber = (Object.keys(ERINNERT_ZAUBER) as Zauberart[]).find((z) => st.merker[`verzaubert_${d.id}_${z}`] && st.merker[`verzaubert_${d.id}_${z}`] < st.tag && !st.merker[`erwaehnt_${d.id}_${z}`]);
    const merker = Object.keys(d.erinnert ?? {}).find((m) => st.merker[m] && st.merker[m] < st.tag && !st.merker[`erwaehnt_${m}`]);
    if (zauber) {
      gruss = ERINNERT_ZAUBER[zauber];
      st.merker[`erwaehnt_${d.id}_${zauber}`] = st.tag;
    } else if (merker) {
      gruss = d.erinnert![merker];
      st.merker[`erwaehnt_${merker}`] = st.tag;
    } else if (st.merker.quest_grundton && !st.merker[`ende_${d.id}`]) {
      gruss = st.merker.insel_gegruesst ? 'Hast du es heute Nacht gespürt? Die Insel hat im Schlaf gelächelt. Ich weiß nicht, wie ich darauf komme.' : 'Hast du gemerkt, wie ruhig es geworden ist? Ich habe seit Monaten nicht so gut geschlafen.';
      st.merker[`ende_${d.id}`] = st.tag;
    } else if (kennt && wert() >= 12) gruss = `${st.name}! ${gruss}`;
  }
  st.merker[`kennt_${d.id}`] ??= st.tag;

  for (let text = gruss; ; ) {
    const wahl: { text: string; tu: () => Promise<string | undefined> }[] = [];
    for (const { quest: q, schritt } of sp.quests.gespraeche(d.id)) {
      wahl.push({ text: `✦ ${q.name}`, tu: async () => {
        for (const [i, s] of schritt.saetze.entries()) {
          if (i === schritt.saetze.length - 1 && schritt.antworten) {
            const a = schritt.antworten[await sage(s, schritt.antworten.map((x) => x.text))];
            if (a.merke) st.merker[a.merke] = st.tag;
            await sage(a.folge);
          } else await sage(s);
        }
        sp.questWeiter(q.id);
        return 'Kann ich sonst noch etwas für dich tun?';
      } });
    }
    for (const q of sp.quests.angebote(d.id)) {
      wahl.push({ text: '✦ Brauchst du Hilfe?', tu: async () => {
        if ((await sage(q.start!.angebot, ['Ich helfe dir gern.', 'Gerade passt es nicht.'])) === 1) return 'Schade. Das Angebot steht.';
        sp.quests.beginne(q.id);
        sp.meldeAufgabe(q.id, true);
        mag(3);
        return q.start!.annahme;
      } });
    }
    for (const t of d.themen) {
      const schluessel = `thema_${d.id}_${d.themen.indexOf(t)}`;
      if (wert() < (t.ab ?? 0) || (st.merker[schluessel] && t.antworten)) continue;
      wahl.push({ text: t.frage, tu: async () => {
        if (!st.merker[schluessel]) mag(1);
        st.merker[schluessel] = st.tag;
        if (!t.antworten) return t.text;
        const a = t.antworten[await sage(t.text, t.antworten.map((x) => x.text))];
        mag(a.punkte);
        if (a.merke) st.merker[a.merke] = st.tag;
        return a.folge;
      } });
    }
    const geschenke = Object.keys(st.tasche).filter((g) => st.tasche[g] > 0 && GEGENSTAENDE[g]?.geschenk);
    if (geschenke.length && !st.heute.geschenkt.includes(d.id)) {
      wahl.push({ text: 'Etwas schenken', tu: async () => {
        const i = await sage('Für mich?', [...geschenke.map((g) => `${GEGENSTAENDE[g].name} (${st.tasche[g]})`), 'Doch nicht']);
        const g = geschenke[i];
        if (!g) return 'Schon gut. Der Gedanke zählt. Fast.';
        st.tasche[g]--;
        st.heute.geschenkt.push(d.id);
        st.merker[`geschenk_${d.id}_${g}`] = st.tag;
        sp.klang.fund();
        if (d.mag.includes(g)) {
          mag(10);
          return `${GEGENSTAENDE[g].name}! Woher wusstest du das? Das ist genau das Richtige. Danke!`;
        }
        if (d.magNicht.includes(g)) {
          mag(-2);
          return `Oh. ${GEGENSTAENDE[g].name}. Das ist ... wirklich ... eins davon. Danke.`;
        }
        mag(4);
        return 'Wie lieb von dir, danke!';
      } });
    }
    if (d.dating && wert() >= 15) {
      const zusammen = st.partner === d.id;
      if (!zusammen || (st.dates[d.id] ?? 0) >= 0) {
        wahl.push({ text: zusammen ? '♥ Lass uns etwas unternehmen.' : `♥ ${d.dating.frage}`, tu: async () => {
          if (d.dating!.nie) return d.dating!.nein;
          if (st.partner && !zusammen) return `Du bist doch mit ${npcDaten(st.partner).name.split(' ')[0]} zusammen. Klär das zuerst, das ist nur fair.`;
          if (wert() < d.dating!.ab) return d.dating!.nein;
          if (st.heute.date) return 'Heute hattest du doch schon eine Verabredung. Morgen vielleicht?';
          if (st.minute < 13 * 60 || st.minute > 21 * 60) return 'Gern! Frag mich nachmittags noch einmal, dann machen wir uns einen schönen Abend.';
          if (!zusammen) await sage(d.dating!.ja);
          const i = await sage('Wohin wollen wir gehen?', [...TREFFPUNKTE.map((t) => t.name), 'Lieber ein andermal']);
          if (!TREFFPUNKTE[i]) return 'Kein Problem, es läuft uns nichts weg.';
          await sp.verabredung(n, TREFFPUNKTE[i]);
          return undefined;
        } });
      }
      if (!zusammen && !st.partner && (st.dates[d.id] ?? 0) >= 2 && wert() >= 70) {
        wahl.push({ text: '♥ Möchtest du mit mir zusammen sein?', tu: async () => {
          st.partner = d.id;
          mag(10);
          sp.klang.gut();
          return `Ja, {name}. Das möchte ich schon eine ganze Weile. Ich habe nur auf den richtigen Ton gewartet.`;
        } });
      }
      if (zusammen) {
        wahl.push({ text: 'Ich möchte, dass wir nur Freunde sind.', tu: async () => {
          if ((await sage('Bist du sicher?', ['Ja, ganz sicher.', 'Nein, bleib bei mir.'])) === 1) return 'Gut. Erschreck mich nicht so.';
          st.partner = undefined;
          st.freundschaft[d.id] = Math.min(wert(), 50);
          return d.dating!.abschied;
        } });
      }
    }
    if (sp.ki.bereit) wahl.push({ text: 'Frei sprechen …', tu: async () => { await sp.freiesGespraech(n); return 'Schön, mit dir zu reden.'; } });
    wahl.push({ text: 'Bis später!', tu: async () => undefined });

    const antwort = await wahl[await sage(text, wahl.map((w) => w.text))].tu();
    if (antwort === undefined) return;
    text = antwort;
  }
}

/** Folgen, wenn man eine Figur verzaubert. */
export function nachVerzauberung(sp: Spiel, n: Npc, art: Zauberart): void {
  const st = sp.stand;
  const d = n.daten;
  const punkte = REAKTIONEN[d.charakter].punkte + (d.magNicht.includes(art) ? -2 : 0);
  st.freundschaft[d.id] = Math.max(-20, Math.min(100, (st.freundschaft[d.id] ?? 0) + (d.rolle === 'lehre' ? Math.min(-3, punkte) : punkte)));
  st.merker[`verzaubert_${d.id}_${art}`] = st.tag;
  const zeuge = d.rolle === 'lehre' ? n : sp.bewohner.alle.find((z) => z !== n && (z.daten.rolle === 'lehre' || z.daten.id === 'knarr') && z.raum === n.raum && z.haltung !== 'liegen' && Math.hypot(z.x - n.x, z.z - n.z) < 11);
  if (!zeuge) return;
  const abzug = zeuge === n ? 8 : 4;
  st.punkte -= abzug;
  setTimeout(() => {
    if (zeuge !== n) zeuge.sagt(`Das habe ich gesehen! ${ZAUBER[art].name} auf ${n.vorname}? Punktabzug!`, sp.zeit);
    sp.melde(`${zeuge.daten.name} zieht dir ${abzug} Punkte ab.`);
  }, 900);
}
