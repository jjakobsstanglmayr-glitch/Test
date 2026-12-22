import { el, knopf } from './dom';

export interface Fensteroptionen { titel?: string; klasse?: string; schliessbar?: boolean; beiZu?: () => void }

/** Zeigt immer höchstens ein Fenster über dem Spiel. */
export class Fenster {
  private huelle = el('div', 'fenster');
  private zu?: () => void;
  private schliessbar = true;
  /** Meldet Öffnen und Schließen ans Spiel */
  beiWechsel: (offen: boolean) => void = () => {};

  constructor(wurzel: HTMLElement) {
    this.huelle.hidden = true;
    wurzel.append(this.huelle);
    addEventListener('keydown', (e) => {
      if (this.huelle.hidden) return;
      if (e.code === 'Escape' && this.schliessbar) {
        e.preventDefault();
        this.schliesse();
        return;
      }
      const wahl = [...this.huelle.querySelectorAll<HTMLButtonElement>('button[data-wahl]')];
      const nr = /^(Digit|Numpad)([1-9])$/.exec(e.code)?.[2];
      if (nr) wahl[Number(nr) - 1]?.click();
      else if (e.code === 'KeyE' && !e.repeat && wahl.length === 1 && !(e.target as HTMLElement).matches?.('input')) wahl[0].click();
    });
  }

  get offen(): boolean {
    return !this.huelle.hidden;
  }

  zeige(inhalt: HTMLElement, o: Fensteroptionen = {}): void {
    const vorher = this.zu;
    this.zu = undefined;
    vorher?.();
    const kasten = el('div', `kasten ${o.klasse ?? ''}`);
    kasten.setAttribute('role', 'dialog');
    if (o.titel) kasten.setAttribute('aria-label', o.titel);
    this.schliessbar = o.schliessbar ?? true;
    if (o.titel) {
      const kopf = el('header');
      kopf.append(el('h2', '', o.titel));
      if (this.schliessbar) {
        const x = knopf('✕', () => this.schliesse(), 'zu');
        x.setAttribute('aria-label', 'Schließen');
        kopf.append(x);
      }
      kasten.append(kopf);
    }
    kasten.append(inhalt);
    this.huelle.replaceChildren(kasten);
    this.huelle.className = `fenster ${o.klasse ? `f-${o.klasse}` : ''}`;
    this.zu = o.beiZu;
    const neu = this.huelle.hidden;
    this.huelle.hidden = false;
    if (neu) this.beiWechsel(true);
    kasten.querySelector<HTMLElement>('[autofocus]')?.focus({ preventScroll: true });
  }

  schliesse(): void {
    if (this.huelle.hidden) return;
    this.huelle.hidden = true;
    this.huelle.replaceChildren();
    const zu = this.zu;
    this.zu = undefined;
    this.beiWechsel(false);
    zu?.();
  }

  /** Text mit Auswahlknöpfen. Liefert die Nummer der Wahl. */
  frage(name: string, text: string, wahl: string[], unter = ''): Promise<number> {
    return new Promise((fertig) => {
      const k = el('div', 'rede');
      const kopf = el('div', 'wer');
      kopf.append(el('b', '', name), el('span', '', unter));
      const liste = el('div', 'wahl');
      wahl.forEach((w, i) => {
        const b = knopf('', () => fertig(i));
        b.dataset.wahl = String(i);
        if (wahl.length > 1) b.append(el('kbd', '', String(i + 1)));
        b.append(el('span', '', w));
        liste.append(b);
      });
      k.append(kopf, el('p', '', text), liste);
      this.zeige(k, { klasse: 'dialog', schliessbar: false });
    });
  }
}
