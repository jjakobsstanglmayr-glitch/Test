import { AKTIONSTASTEN, GAMEPAD, GAMEPAD_RENNEN, TASTEN, type Aktion } from '../daten/steuerung';

const TOTZONE = 0.18;
const stick = (v: number) => (Math.abs(v) < TOTZONE ? 0 : (v - Math.sign(v) * TOTZONE) / (1 - TOTZONE));

/** Fasst Tastatur, Maus und Gamepad zu einem Zustand je Bild zusammen. */
export class Eingabe {
  /** x nach rechts, y nach vorn, Länge höchstens 1 */
  readonly bewegung = { x: 0, y: 0 };
  /** Kameradrehung in diesem Bild (Bogenmaß) */
  readonly blick = { x: 0, y: 0 };
  zoom = 0;
  rennen = false;
  gamepadAktiv = false;
  /** Wahr, solange mit den Fingern gespielt wird. */
  touchAktiv = matchMedia('(hover: none) and (pointer: coarse)').matches;
  /** Wird von der Touch-Steuerung gefüllt: Daumenstick und gewischte Strecke. */
  readonly touch = { x: 0, y: 0, rennen: false, blickX: 0, blickY: 0, zoom: 0 };
  mausTempo = 1;
  mausUmkehren = false;
  /** Wird gerufen, wenn der Browser den Mauszeiger freigibt (Esc). */
  beiFreigabe: () => void = () => {};

  private gehalten = new Set<string>();
  private gedrueckt = new Set<Aktion>();
  private padVorher = new Set<number>();
  private maus = { x: 0, y: 0, rad: 0, zieht: false };
  private warGefangen = false;
  private willFangen = false;
  /** Kurz nach dem Fangen melden Browser den Sprung des Zeigers, nicht die Hand. */
  private gefangenSeit = 0;

  constructor(private flaeche: HTMLElement) {
    addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement).matches?.('input, select, textarea') && e.code !== 'Escape') return;
      const aktion = AKTIONSTASTEN[e.code];
      if (aktion && !e.repeat) this.gedrueckt.add(aktion);
      if (e.code === 'F3' || e.code === 'Tab' && !document.querySelector('.menue:not([hidden]), .fenster:not([hidden])') || (e.code === 'Space' && !(e.target as HTMLElement).matches?.('button'))) e.preventDefault();
      this.gehalten.add(e.code);
      this.gamepadAktiv = this.touchAktiv = false;
    });
    addEventListener('keyup', (e) => this.gehalten.delete(e.code));
    addEventListener('pointerdown', (e) => {
      this.touchAktiv = e.pointerType === 'touch';
      if (this.touchAktiv) this.gamepadAktiv = false;
    }, true);
    addEventListener('blur', () => this.loslassen());
    flaeche.addEventListener('mousedown', () => {
      this.maus.zieht = true;
      this.fangeMaus();
    });
    addEventListener('mouseup', () => (this.maus.zieht = false));
    addEventListener('mousemove', (e) => {
      if (!this.gefangen && !this.maus.zieht) return;
      if (this.gefangen && performance.now() - this.gefangenSeit < 200) return;
      // Manche Browser melden beim Fangen einzelne Riesensprünge.
      if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      this.maus.x += e.movementX;
      this.maus.y += e.movementY;
    });
    flaeche.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.maus.rad += Math.sign(e.deltaY);
    }, { passive: false });
    flaeche.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      // Der Browser fängt verzögert. Ist inzwischen ein Fenster offen, gleich wieder loslassen.
      if (this.gefangen && !this.willFangen) {
        document.exitPointerLock();
        return;
      }
      if (this.warGefangen && !this.gefangen) this.beiFreigabe();
      this.gefangenSeit = performance.now();
      this.warGefangen = this.gefangen;
    });
  }

  get gefangen(): boolean {
    return document.pointerLockElement === this.flaeche;
  }

  /** Wo das Fangen nicht erlaubt ist, dreht man die Kamera mit gedrückter Maustaste. */
  fangeMaus(): void {
    if (this.gefangen || this.touchAktiv) return;
    this.willFangen = true;
    try {
      Promise.resolve(this.flaeche.requestPointerLock?.() as unknown).catch(() => {});
    } catch {
      // Ziehen mit der Maus bleibt möglich.
    }
  }

  gibMausFrei(): void {
    this.willFangen = false;
    this.warGefangen = false;
    if (this.gefangen) document.exitPointerLock();
  }

  loslassen(): void {
    this.gehalten.clear();
    this.gedrueckt.clear();
    this.maus.zieht = false;
  }

  druecke(aktion: Aktion): void {
    this.gedrueckt.add(aktion);
  }

  /** Einmal je Tastendruck wahr. */
  nimm(aktion: Aktion): boolean {
    return this.gedrueckt.delete(aktion);
  }

  private haelt(tasten: readonly string[]): number {
    return tasten.some((t) => this.gehalten.has(t)) ? 1 : 0;
  }

  aktualisiere(dt: number): void {
    let x = this.haelt(TASTEN.rechts) - this.haelt(TASTEN.links);
    let y = this.haelt(TASTEN.vor) - this.haelt(TASTEN.zurueck);
    this.rennen = this.haelt(TASTEN.rennen) > 0;
    const tempo = 0.0023 * this.mausTempo;
    this.blick.x = this.maus.x * tempo;
    this.blick.y = this.maus.y * tempo * (this.mausUmkehren ? -1 : 1);
    const t = this.touch;
    x += t.x;
    y += t.y;
    this.rennen ||= t.rennen;
    this.blick.x += t.blickX * 0.0055 * this.mausTempo;
    this.blick.y += t.blickY * 0.0045 * this.mausTempo * (this.mausUmkehren ? -1 : 1);
    this.zoom = this.maus.rad + t.zoom;
    t.blickX = t.blickY = t.zoom = 0;
    this.maus.x = this.maus.y = this.maus.rad = 0;

    const pad = navigator.getGamepads?.().find((p) => p?.connected && p.mapping === 'standard');
    if (pad) {
      const px = stick(pad.axes[0]);
      const py = -stick(pad.axes[1]);
      const bx = stick(pad.axes[2]);
      const by = stick(pad.axes[3]);
      if (px || py || bx || by) {
        this.gamepadAktiv = true;
        this.touchAktiv = false;
      }
      x += px;
      y += py;
      this.blick.x += bx * Math.abs(bx) * 3.2 * dt * this.mausTempo;
      this.blick.y += by * Math.abs(by) * 2.2 * dt * this.mausTempo * (this.mausUmkehren ? -1 : 1);
      if (GAMEPAD_RENNEN.some((n) => pad.buttons[n]?.pressed)) this.rennen = true;
      for (const [n, aktion] of Object.entries(GAMEPAD)) {
        const nr = Number(n);
        if (!pad.buttons[nr]?.pressed) this.padVorher.delete(nr);
        else if (!this.padVorher.has(nr)) {
          this.padVorher.add(nr);
          this.gedrueckt.add(aktion);
          this.gamepadAktiv = true;
          this.touchAktiv = false;
        }
      }
    }
    const laenge = Math.max(1, Math.hypot(x, y));
    this.bewegung.x = x / laenge;
    this.bewegung.y = y / laenge;
  }

  /** Nicht abgeholte Tastendrücke verfallen am Ende des Bildes. */
  bildEnde(): void {
    this.gedrueckt.clear();
  }
}
