import type { Optionen } from '../daten/optionen';
import { STEUERUNGSHILFE, TOUCHHILFE } from '../daten/steuerung';
import { TITEL } from '../daten/texte';
import './stil.css';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, klasse = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (text) e.textContent = text;
  return e;
}

/** Reagiert schon beim Aufsetzen, auch wenn ein anderer Finger gerade den Stick hält. */
export function beiDruck(e: HTMLElement, tu: () => void): void {
  e.addEventListener('touchstart', (t) => t.preventDefault(), { passive: false });
  e.addEventListener('pointerdown', tu);
}

/** Alle Anzeigen über dem Spielbild: Ort, Hinweise, Texte, Menü. */
export class Oberflaeche {
  beiStart: () => void = () => {};
  beiOption: (o: Optionen) => void = () => {};
  beiTafelZu: () => void = () => {};
  beiHandeln: () => void = () => {};

  private ort = el('div', 'ort');
  private ortName = el('b');
  private ortUnter = el('span');
  private hinweis = el('div', 'hinweis');
  private hinweisTaste = el('kbd');
  private hinweisText = el('span');
  private tafel = el('div', 'tafel');
  private tafelName = el('h2');
  private tafelText = el('p');
  private tafelTaste = el('kbd');
  private tafelWeiter = el('span', '', 'Weiter');
  private meldung = el('div', 'meldung');
  private zustand = el('div', 'zustand', 'Du schleichst');
  private leistung = el('pre', 'leistung');
  private blende = el('div', 'blende');
  private menue = el('div', 'menue');
  private kopf = el('h1');
  private unter = el('p', 'unter', TITEL.untertitel);
  private start = el('button', '', 'Spiel beginnen');
  private leistungsHaken?: HTMLInputElement;
  private uhren: Record<string, ReturnType<typeof setTimeout>> = {};

  constructor(private wurzel: HTMLElement, private optionen: Optionen) {
    this.ort.append(this.ortName, this.ortUnter);
    this.ort.setAttribute('aria-live', 'polite');
    this.hinweis.append(this.hinweisTaste, this.hinweisText);
    const weiter = el('small');
    weiter.append(this.tafelTaste, this.tafelWeiter);
    this.tafel.append(this.tafelName, this.tafelText, weiter);
    this.tafel.setAttribute('role', 'status');
    beiDruck(this.tafel, () => this.beiTafelZu());
    beiDruck(this.hinweis, () => this.beiHandeln());
    this.hinweis.hidden = this.tafel.hidden = this.zustand.hidden = true;
    this.leistung.hidden = !optionen.leistungsanzeige;
    this.baueMenue();
    wurzel.append(this.blende, this.ort, this.zustand, this.hinweis, this.tafel, this.meldung, this.leistung, this.menue);
  }

  private baueMenue(): void {
    const kasten = el('div');
    this.kopf.append(el('small', '', TITEL.vorzeile), TITEL.name);
    const knoepfe = el('div', 'knoepfe');
    this.start.addEventListener('click', () => this.beiStart());
    const voll = el('button', 'zart', 'Vollbild');
    voll.addEventListener('click', () => {
      if (document.fullscreenElement) void document.exitFullscreen();
      else document.documentElement.requestFullscreen?.().catch(() => {});
    });
    voll.hidden = !document.fullscreenEnabled;
    knoepfe.append(this.start, voll);

    const hilfe = el('details');
    hilfe.open = true;
    const tabelle = el('table', 'nur-tasten');
    const kopfzeile = el('tr');
    kopfzeile.append(el('th', '', 'Tastatur'), el('th', '', 'Gamepad'), el('th', '', ''));
    tabelle.append(kopfzeile);
    for (const zeile of STEUERUNGSHILFE) {
      const tr = el('tr');
      tr.append(...zeile.map((t) => el('td', '', t)));
      tabelle.append(tr);
    }
    const gesten = el('table', 'nur-touch');
    for (const zeile of TOUCHHILFE) {
      const tr = el('tr');
      tr.append(...zeile.map((t) => el('td', '', t)));
      gesten.append(tr);
    }
    hilfe.append(el('summary', '', 'Steuerung'), tabelle, gesten);

    const o = el('details');
    o.append(el('summary', '', 'Optionen'));
    const zeile = (text: string, feld: HTMLElement) => {
      const l = el('label', 'option');
      l.append(el('span', '', text), feld);
      o.append(l);
    };
    const aendere = (neu: Partial<Optionen>) => {
      Object.assign(this.optionen, neu);
      this.beiOption(this.optionen);
    };
    const tempo = el('input');
    Object.assign(tempo, { type: 'range', min: '0.2', max: '2.5', step: '0.1', value: String(this.optionen.mausTempo) });
    tempo.addEventListener('input', () => aendere({ mausTempo: Number(tempo.value) }));
    zeile('Kameratempo', tempo);
    const haken = (text: string, k: 'mausUmkehren' | 'schatten' | 'leistungsanzeige') => {
      const f = el('input');
      f.type = 'checkbox';
      f.checked = this.optionen[k];
      f.addEventListener('change', () => aendere({ [k]: f.checked }));
      zeile(text, f);
      return f;
    };
    haken('Oben und unten umkehren', 'mausUmkehren');
    haken('Schatten', 'schatten');
    const wahl = el('select');
    for (const [wert, text] of [['automatisch', 'Automatisch'], ['hoch', 'Hoch'], ['niedrig', 'Niedrig']]) wahl.add(new Option(text, wert));
    wahl.value = this.optionen.aufloesung;
    wahl.addEventListener('change', () => aendere({ aufloesung: wahl.value as Optionen['aufloesung'] }));
    zeile('Auflösung', wahl);
    this.leistungsHaken = haken('Bildrate anzeigen (F3)', 'leistungsanzeige');

    kasten.append(this.kopf, this.unter, knoepfe, hilfe, o, el('div', 'stand', TITEL.stand));
    this.menue.append(kasten);
  }

  /** Schaltet Größen, Hinweise und Hilfe auf Finger oder Tasten um. */
  setzeTouch(an: boolean): void {
    this.wurzel.classList.toggle('touch', an);
    this.tafelWeiter.textContent = an ? 'Antippen zum Schließen' : 'Weiter';
  }

  zeigeMenue(offen: boolean, pause = false): void {
    this.menue.hidden = !offen;
    if (!offen) return;
    this.start.textContent = pause ? 'Weiterspielen' : 'Spiel beginnen';
    this.unter.textContent = pause ? 'Pause. Die Wellen warten auf dich.' : TITEL.untertitel;
    this.start.focus({ preventScroll: true });
  }

  zeigeOrt(name: string, untertitel: string): void {
    this.ortName.textContent = name;
    this.ortUnter.textContent = untertitel;
    this.aufblenden('ort', this.ort, 4200);
  }

  zeigeMeldung(text: string): void {
    this.meldung.textContent = text;
    this.aufblenden('meldung', this.meldung, 3800);
  }

  private aufblenden(name: string, e: HTMLElement, dauer: number): void {
    e.classList.add('da');
    clearTimeout(this.uhren[name]);
    this.uhren[name] = setTimeout(() => e.classList.remove('da'), dauer);
  }

  blendeKurz(): void {
    this.aufblenden('blende', this.blende, 250);
  }

  zeigeHinweis(text: string | undefined, taste: string): void {
    this.hinweis.hidden = !text;
    if (!text) return;
    if (this.hinweisText.textContent !== text) this.hinweisText.textContent = text;
    if (this.hinweisTaste.textContent !== taste) this.hinweisTaste.textContent = taste;
  }

  zeigeTafel(inhalt: { name: string; text: string } | undefined, taste = 'E'): void {
    this.tafel.hidden = !inhalt;
    if (!inhalt) return;
    this.tafelName.textContent = inhalt.name;
    this.tafelText.textContent = inhalt.text;
    this.tafelTaste.textContent = taste;
  }

  zeigeSchleichen(an: boolean): void {
    this.zustand.hidden = !an;
  }

  zeigeLeistung(text: string | undefined): void {
    this.leistung.hidden = text === undefined;
    if (text !== undefined) this.leistung.textContent = text;
  }

  setzeLeistungsHaken(an: boolean): void {
    if (this.leistungsHaken) this.leistungsHaken.checked = an;
  }
}
