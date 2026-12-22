import type { Optionen } from '../daten/optionen';
import { STEUERUNGSHILFE, TOUCHHILFE } from '../daten/steuerung';
import { TITEL } from '../daten/texte';
import { beiDruck, el, farbe } from './dom';
import './stil.css';
import './spiel.css';

/** Alle Anzeigen über dem Spielbild: Ort, Hinweise, Texte, Menü. */
export class Oberflaeche {
  beiStart: () => void = () => {};
  beiNeu: () => void = () => {};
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
  private uhr = el('div', 'uhr');
  private aufgabe = el('div', 'aufgabe');
  private pfeil = el('i', 'pfeil');
  private aufgabentext = el('span');
  private zauber = el('div', 'zauber');
  private auge = el('div', 'auge');
  private augenbalken = el('i');
  private blasen = el('div');
  private blasenliste = new Map<string, HTMLElement>();
  private neu = el('button', 'zart', 'Neues Spiel');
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
    this.pfeil.textContent = '➤';
    this.aufgabe.append(this.pfeil, this.aufgabentext);
    this.auge.append(el('span', '', 'Aufsicht!'), this.augenbalken);
    this.auge.hidden = this.aufgabe.hidden = this.uhr.hidden = this.zauber.hidden = true;
    wurzel.append(this.blasen, this.blende, this.uhr, this.aufgabe, this.zauber, this.auge, this.ort, this.zustand, this.hinweis, this.tafel, this.meldung, this.leistung, this.menue);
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
    this.neu.addEventListener('click', () => this.beiNeu());
    knoepfe.append(this.start, this.neu, voll);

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
    const regler = (text: string, k: 'mausTempo' | 'musik' | 'effekte', min: number, max: number) => {
      const f = el('input');
      Object.assign(f, { type: 'range', min: String(min), max: String(max), step: '0.05', value: String(this.optionen[k]) });
      f.addEventListener('input', () => aendere({ [k]: Number(f.value) }));
      zeile(text, f);
    };
    regler('Musik', 'musik', 0, 1);
    regler('Geräusche', 'effekte', 0, 1);
    regler('Kameratempo', 'mausTempo', 0.2, 2.5);
    const tag = el('select');
    for (const m of [10, 20, 30, 45, 60]) tag.add(new Option(`${m} Minuten`, String(m)));
    tag.value = String(this.optionen.tageslaenge);
    tag.addEventListener('change', () => aendere({ tageslaenge: Number(tag.value) }));
    zeile('Ein Spieltag dauert', tag);
    const haken = (text: string, k: 'mausUmkehren' | 'schatten' | 'leistungsanzeige' | 'koerperform' | 'ki') => {
      const f = el('input');
      f.type = 'checkbox';
      f.checked = this.optionen[k];
      f.addEventListener('change', () => aendere({ [k]: f.checked }));
      zeile(text, f);
      return f;
    };
    haken('Oben und unten umkehren', 'mausUmkehren');
    haken('Körperform ändert sich durch Essen', 'koerperform');
    haken('Freie Gespräche über KI (lokaler Server)', 'ki');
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

  zeigeMenue(offen: boolean, pause = false, hatStand = false): void {
    this.menue.hidden = !offen;
    if (!offen) return;
    this.start.textContent = pause ? 'Weiterspielen' : hatStand ? 'Fortsetzen' : 'Spiel beginnen';
    this.neu.hidden = pause || !hatStand;
    this.unter.textContent = pause ? 'Pause. Der Turm summt leise weiter.' : TITEL.untertitel;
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

  zeigeSpielanzeige(an: boolean): void {
    this.uhr.hidden = this.zauber.hidden = !an;
    if (!an) this.aufgabe.hidden = this.auge.hidden = true;
  }

  zeigeUhr(zeit: string, phase: string, rest: string): void {
    const text = `${zeit}|${phase}|${rest}`;
    if (this.uhr.dataset.text === text) return;
    this.uhr.dataset.text = text;
    this.uhr.replaceChildren(el('b', '', zeit), el('span', '', phase), el('small', '', rest));
  }

  zeigeAufgabe(text: string | undefined, winkel?: number, abstand?: number): void {
    this.aufgabe.hidden = !text;
    if (!text) return;
    const voll = abstand === undefined ? text : `${text} (${abstand < 4 ? 'hier' : `${Math.round(abstand)} m`})`;
    if (this.aufgabentext.textContent !== voll) this.aufgabentext.textContent = voll;
    this.pfeil.hidden = winkel === undefined;
    if (winkel !== undefined) this.pfeil.style.rotate = `${winkel - Math.PI / 2}rad`;
  }

  zeigeZauber(name: string, f: number): void {
    this.zauber.replaceChildren(el('kbd', '', 'Q'), el('span', '', name));
    this.wurzel.style.setProperty('--zauber', farbe(f));
  }

  zeigeVerdacht(wert: number): void {
    this.auge.hidden = wert <= 0;
    this.augenbalken.style.width = `${wert * 100}%`;
  }

  /** Sprechblasen über Köpfen, Lage in Bildpunkten. */
  zeigeBlasen(liste: { id: string; text: string; x: number; y: number }[]): void {
    for (const [id, e] of this.blasenliste) {
      if (!liste.some((b) => b.id === id)) {
        e.remove();
        this.blasenliste.delete(id);
      }
    }
    for (const b of liste) {
      let e = this.blasenliste.get(b.id);
      if (!e) {
        e = el('div', 'blase');
        this.blasenliste.set(b.id, e);
        this.blasen.append(e);
      }
      if (e.textContent !== b.text) e.textContent = b.text;
      e.style.transform = `translate(-50%, -100%) translate(${b.x}px, ${b.y}px)`;
    }
  }

  /** Dunkelt ab, tut etwas und hellt wieder auf. */
  async ueberblende(tu: () => void, text = ''): Promise<void> {
    this.blende.textContent = text;
    this.blende.classList.add('dunkel');
    await new Promise((f) => setTimeout(f, 380));
    tu();
    await new Promise((f) => setTimeout(f, text ? 1500 : 260));
    this.blende.classList.remove('dunkel');
  }
}
