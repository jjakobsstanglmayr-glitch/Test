import type { Eingabe } from '../kern/eingabe';
import type { Aktion } from '../daten/steuerung';
import { beiDruck } from './dom';

const WEITE = 52;
/** So weit über den Rand gezogen wird gerannt. */
const RENNEN_AB = 1.3;

const SYMBOLE: Record<string, string> = {
  springen: '<path d="M12 19V6M6 12l6-6 6 6"/>',
  schleichen: '<path d="M12 4v9M7 9l5 5 5-5M5 19h14"/>',
  zaubern: '<path d="M12 3l2.4 6.6L21 12l-6.600 2.400L12 21l-2.400-6.600L3 12l6.600-2.400z"/>',
  tagebuch: '<path d="M12 6c-2-1.600-5-2-8-1.600v13c3-.4 6 0 8 1.600 2-1.600 5-2 8-1.600v-13c-3-.4-6 0-8 1.600zM12 6v13"/>',
  zauberVor: '<path d="M4 9h13l-3-3M20 15H7l3 3"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
};

interface Finger { rolle: 'stick' | 'blick'; x: number; y: number }

/** Daumenstick links, Umsehen rechts, dazu Tasten für Springen, Schleichen und Pause. */
export class TouchSteuerung {
  private feld = document.createElement('div');
  private stick = document.createElement('div');
  private knauf = document.createElement('div');
  private schleichen: HTMLButtonElement;
  private finger = new Map<number, Finger>();

  constructor(private flaeche: HTMLElement, wurzel: HTMLElement, private eingabe: Eingabe) {
    this.feld.className = 'finger nur-touch';
    this.feld.hidden = true;
    this.stick.className = 'stick';
    this.knauf.className = 'knauf';
    this.stick.append(this.knauf);
    this.feld.append(this.stick);
    this.taste('springen', 'Springen');
    this.taste('zaubern', 'Zaubern');
    this.taste('zauberVor', 'Zauber wechseln');
    this.taste('tagebuch', 'Tagebuch');
    this.schleichen = this.taste('schleichen', 'Schleichen');
    this.taste('pause', 'Pause');
    wurzel.prepend(this.feld);

    // Verhindert nachgeahmte Mausereignisse und das Zoomen der Seite
    flaeche.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    flaeche.addEventListener('pointerdown', (e) => this.beginne(e));
    flaeche.addEventListener('pointermove', (e) => this.bewege(e));
    for (const art of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      flaeche.addEventListener(art, (e) => this.beende(e.pointerId));
    }
  }

  private taste(aktion: Aktion, name: string): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = `rund ${aktion}`;
    b.setAttribute('aria-label', name);
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SYMBOLE[aktion]}</svg>`;
    beiDruck(b, () => this.eingabe.druecke(aktion));
    this.feld.append(b);
    return b;
  }

  zeige(an: boolean): void {
    this.feld.hidden = !an;
    if (an) return;
    this.finger.clear();
    this.ruhe();
  }

  zeigeSchleichen(an: boolean): void {
    this.schleichen.classList.toggle('an', an);
    this.schleichen.setAttribute('aria-pressed', String(an));
  }

  private beginne(e: PointerEvent): void {
    if (e.pointerType !== 'touch' || this.feld.hidden) return;
    const stickFrei = ![...this.finger.values()].some((f) => f.rolle === 'stick');
    const rolle = stickFrei && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.25 ? 'stick' : 'blick';
    this.finger.set(e.pointerId, { rolle, x: e.clientX, y: e.clientY });
    this.flaeche.setPointerCapture(e.pointerId);
    if (rolle === 'stick') {
      // Der Stick springt unter den Daumen.
      this.stick.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;bottom:auto;translate:-50% -50%`;
      this.stick.classList.add('aktiv');
    }
  }

  private bewege(e: PointerEvent): void {
    const f = this.finger.get(e.pointerId);
    if (!f) return;
    const t = this.eingabe.touch;
    if (f.rolle === 'stick') {
      const dx = (e.clientX - f.x) / WEITE;
      const dy = (e.clientY - f.y) / WEITE;
      const l = Math.hypot(dx, dy);
      const k = Math.min(1, l) / Math.max(l, 1e-6);
      const ruhig = l < 0.15 ? 0 : 1;
      t.x = dx * k * ruhig;
      t.y = -dy * k * ruhig;
      t.rennen = l > RENNEN_AB;
      this.stick.classList.toggle('rennt', t.rennen);
      this.knauf.style.translate = `${dx * k * WEITE}px ${dy * k * WEITE}px`;
      return;
    }
    const andere = [...this.finger.entries()].find(([id, a]) => id !== e.pointerId && a.rolle === 'blick')?.[1];
    if (andere) {
      t.zoom += (Math.hypot(f.x - andere.x, f.y - andere.y) - Math.hypot(e.clientX - andere.x, e.clientY - andere.y)) / 30;
    } else {
      t.blickX += e.clientX - f.x;
      t.blickY += e.clientY - f.y;
    }
    f.x = e.clientX;
    f.y = e.clientY;
  }

  private beende(id: number): void {
    const f = this.finger.get(id);
    this.finger.delete(id);
    if (f?.rolle === 'stick') this.ruhe();
  }

  private ruhe(): void {
    Object.assign(this.eingabe.touch, { x: 0, y: 0, rennen: false, blickX: 0, blickY: 0, zoom: 0 });
    this.stick.style.cssText = '';
    this.stick.classList.remove('aktiv', 'rennt');
    this.knauf.style.translate = '';
  }
}
