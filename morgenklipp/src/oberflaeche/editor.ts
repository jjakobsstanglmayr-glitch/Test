import { WOHNGEMEINSCHAFTEN, type Wohngemeinschaft } from '../daten/farben';
import { AUGENFARBEN, HAARFARBEN, HAUTTOENE, MANTELFARBEN, UMHANGFARBEN, VORLAGEN } from '../daten/vorlagen';
import { FRISUREN, mitWohngemeinschaft, type Aussehen, type Frisur } from '../figur/aussehen';
import { el, farbe, knopf } from './dom';

export interface Entwurf { name: string; wg: Wohngemeinschaft; aussehen: Aussehen }

const WG_TEXT: Record<Wohngemeinschaft, string> = {
  gezeiten: 'Zuhören, beweglich bleiben, wiederkommen.',
  glut: 'Anfangen, dranbleiben, andere wärmen.',
  wurzel: 'Geduld haben, wachsen, Halt geben.',
};

/** Charaktererstellung mit lebender Vorschau. `beiAenderung` baut die Figur im Spielbild neu. */
export function baueEditor(e: Entwurf, beiAenderung: (e: Entwurf) => void, beiFertig: (e: Entwurf) => void): HTMLElement {
  const k = el('div', 'editor');
  const melde = () => {
    e.aussehen = mitWohngemeinschaft(e.aussehen, e.wg);
    beiAenderung(e);
  };
  const gruppe = (titel: string, ...inhalt: HTMLElement[]) => {
    const f = el('fieldset');
    f.append(el('legend', '', titel), ...inhalt);
    k.append(f);
    return f;
  };
  const auswahl = <T,>(werte: { wert: T; text: string; farbe?: string }[], ist: () => T, setze: (w: T) => void, klasse: string) => {
    const reihe = el('div', klasse);
    const knoepfe = werte.map((w) => {
      const b = knopf(w.farbe ? '' : w.text, () => {
        setze(w.wert);
        markiere();
        melde();
      });
      if (w.farbe) {
        b.style.background = w.farbe;
        b.setAttribute('aria-label', w.text);
      }
      reihe.append(b);
      return b;
    });
    const markiere = () => knoepfe.forEach((b, i) => b.setAttribute('aria-pressed', String(werte[i].wert === ist())));
    markiere();
    alle.push(markiere);
    return reihe;
  };
  const alle: (() => void)[] = [];
  const farbreihe = (feld: 'haut' | 'haar' | 'augen' | 'mantel' | 'umhang', farben: number[], name: string) =>
    auswahl(farben.map((f, i) => ({ wert: f, text: `${name} ${i + 1}`, farbe: farbe(f) })), () => e.aussehen[feld], (f) => { e.aussehen[feld] = f; }, 'farben');

  const name = el('input');
  Object.assign(name, { type: 'text', maxLength: 18, value: e.name, placeholder: 'Dein Name', autocomplete: 'off' });
  name.setAttribute('aria-label', 'Name');
  name.addEventListener('input', () => { e.name = name.value.trim(); });
  gruppe('Name', name);
  let vorlage = VORLAGEN.findIndex((v) => v.aussehen.haar === e.aussehen.haar && v.aussehen.haut === e.aussehen.haut);
  for (const art of ['weiblich', 'männlich'] as const) {
    gruppe(`Vorlage, ${art}`, auswahl(VORLAGEN.map((v, i) => ({ v, i })).filter(({ v }) => v.art === art).map(({ v, i }) => ({ wert: i, text: v.name })), () => vorlage, (i) => {
      vorlage = i;
      e.aussehen = { ...VORLAGEN[i].aussehen };
      alle.forEach((m) => m());
      regler.forEach((r) => r());
    }, 'chips'));
  }
  gruppe('Wohngemeinschaft', auswahl((Object.keys(WOHNGEMEINSCHAFTEN) as Wohngemeinschaft[]).map((w) => ({ wert: w, text: WOHNGEMEINSCHAFTEN[w].name })), () => e.wg, (w) => {
    e.wg = w;
    wgText.textContent = WG_TEXT[w];
  }, 'chips'));
  const wgText = el('p', 'klein', WG_TEXT[e.wg]);
  k.lastElementChild!.append(wgText);
  gruppe('Hautton', farbreihe('haut', HAUTTOENE, 'Hautton'));
  gruppe('Frisur', auswahl((Object.keys(FRISUREN) as Frisur[]).map((f) => ({ wert: f, text: FRISUREN[f] })), () => e.aussehen.frisur, (f) => { e.aussehen.frisur = f; }, 'chips'));
  gruppe('Haarfarbe', farbreihe('haar', HAARFARBEN, 'Haarfarbe'));
  gruppe('Augen', farbreihe('augen', AUGENFARBEN, 'Augenfarbe'));
  gruppe('Mantel', farbreihe('mantel', MANTELFARBEN, 'Mantelfarbe'));
  gruppe('Umhang', farbreihe('umhang', UMHANGFARBEN, 'Umhangfarbe'));

  const regler: (() => void)[] = [];
  const schieber = (text: string, feld: 'groesse' | 'schulter' | 'taille' | 'becken', min: number, max: number) => {
    const l = el('label', 'option');
    const r = el('input');
    Object.assign(r, { type: 'range', min: String(min), max: String(max), step: '0.01', value: String(e.aussehen[feld]) });
    r.addEventListener('input', () => {
      e.aussehen[feld] = Number(r.value);
      melde();
    });
    regler.push(() => { r.value = String(e.aussehen[feld]); });
    l.append(el('span', '', text), r);
    return l;
  };
  gruppe('Körperbau', schieber('Größe', 'groesse', 0.9, 1.1), schieber('Schultern', 'schulter', 0.85, 1.2), schieber('Taille', 'taille', 0.85, 1.4), schieber('Hüfte', 'becken', 0.9, 1.35));
  const extras = el('div', 'chips');
  for (const [feld, text] of [['brille', 'Brille'], ['bart', 'Bart']] as const) {
    const b = knopf(text, () => {
      e.aussehen[feld] = !e.aussehen[feld];
      zeige();
      melde();
    });
    const zeige = () => b.setAttribute('aria-pressed', String(!!e.aussehen[feld]));
    zeige();
    alle.push(zeige);
    extras.append(b);
  }
  gruppe('Extras', extras);

  // Kein Formular: In abgeschotteten Rahmen sperrt der Browser das Absenden.
  const ab = () => {
    if (!e.name) {
      name.focus();
      name.classList.add('fehlt');
      name.placeholder = 'Bitte einen Namen eingeben';
      k.scrollTo({ top: 0 });
      return;
    }
    beiFertig(e);
  };
  k.append(knopf('Zur Akademie', ab, 'fertig'));
  name.addEventListener('keydown', (ev) => ev.key === 'Enter' && ab());
  return k;
}
