import type { CarInput } from '../sim/vehicle';
import { clamp } from './math';
import { settings } from './settings';

type Key = 'gas' | 'brake' | 'drift' | 'boost' | 'item' | 'left' | 'right';
interface Btn { k: Key; el: HTMLElement; x: number; y: number; r: number }

/** Multi-Touch, Neigung und Tastatur zu einer gemeinsamen Eingabe zusammenführen. */
export class Input {
  onPause: () => void = () => {}; onReset: () => void = () => {};
  private keys = new Set<string>(); private ptrs = new Map<number, { x: number; y: number; stick: boolean; ox: number; oy: number }>();
  private btns: Btn[] = []; private down = new Set<Key>(); private edge = { boost: false, item: false };
  private steer = 0; private gasGrace = 0; private tilt = 0; private tiltZero = 0; private tiltOn = false; private tiltSeen = false;
  active = false;
  private stick: HTMLElement | null = null; private knob: HTMLElement | null = null;

  constructor(private pad: HTMLElement) {
    addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'Escape' || e.code === 'KeyP') this.onPause();
      if (e.code === 'KeyR') this.onReset();
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.edge.boost = true;
      if (e.code === 'KeyE' || e.code === 'Enter') this.edge.item = true;
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.clear());
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault(); const half = innerWidth / 2, side = settings.leftHanded ? e.clientX > half : e.clientX < half;
      const free = !this.btns.some((b) => Math.hypot(b.x - e.clientX, b.y - e.clientY) < b.r * 1.15);
      this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, stick: settings.control === 'joystick' && side && free, ox: e.clientX, oy: e.clientY }); this.eval();
    });
    pad.addEventListener('pointermove', (e) => { const p = this.ptrs.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY; this.eval(); });
    const up = (e: PointerEvent) => { this.ptrs.delete(e.pointerId); this.eval(); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    addEventListener('resize', () => setTimeout(() => this.layout(), 60));
  }

  clear() { this.keys.clear(); this.ptrs.clear(); this.edge.boost = this.edge.item = false; this.steer = 0; this.eval(); }

  /** Nach jedem Aufbau der Bedienelemente aufrufen. */
  layout() {
    this.btns = [...this.pad.querySelectorAll<HTMLElement>('[data-k]')].filter((e) => e.offsetParent !== null).map((el) => { const r = el.getBoundingClientRect(); return { k: el.dataset.k as Key, el, x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; });
    this.stick = this.pad.querySelector('.stick'); this.knob = this.pad.querySelector('.knob');
  }

  private eval() {
    const now = new Set<Key>(); let stick = false;
    for (const p of this.ptrs.values()) {
      if (p.stick) {
        stick = true; const R = 62 / settings.sensitivity ** 0.5, dx = p.x - p.ox; if (Math.abs(dx) > R) p.ox = p.x - Math.sign(dx) * R; // Mittelpunkt wandert mit
        if (this.stick && this.knob) { this.stick.style.transform = `translate(${p.ox}px,${p.oy}px)`; this.knob.style.transform = `translate(${clamp(p.x - p.ox, -R, R)}px,0)`; }
        this.joy = clamp((p.x - p.ox) / R, -1, 1); continue;
      }
      // Ein Daumen darf zwei benachbarte Tasten zugleich drücken (z. B. Gas + Drift)
      let near: Btn | null = null, nd = Infinity;
      for (const b of this.btns) { const d = Math.hypot(b.x - p.x, b.y - p.y) / b.r; if (d < 1.22 && !(b.k === 'left' || b.k === 'right')) now.add(b.k); if (d < nd) { nd = d; near = b; } }
      if (near && nd < 1.5) {
        if (near.k === 'left' || near.k === 'right') now.add(near.k); else if (nd < 1.3) now.add(near.k);
      }
    }
    if (!stick) this.joy = 0; this.stick?.classList.toggle('on', stick);
    if (now.has('boost') && !this.down.has('boost')) this.edge.boost = true; if (now.has('item') && !this.down.has('item')) this.edge.item = true;
    for (const b of this.btns) b.el.classList.toggle('on', now.has(b.k));
    this.down = now;
  }
  private joy = 0;

  /** iOS verlangt die Freigabe innerhalb einer Berührung. */
  async enableTilt(): Promise<'ok' | 'denied' | 'unsupported' | 'insecure'> {
    if (!window.isSecureContext) return 'insecure';
    if (typeof DeviceOrientationEvent === 'undefined') return 'unsupported';
    const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (D.requestPermission) { try { if ((await D.requestPermission()) !== 'granted') return 'denied'; } catch { return 'denied'; } }
    if (!this.tiltOn) { this.tiltOn = true; addEventListener('deviceorientation', (e) => this.onTilt(e)); }
    // Manche Seiten/Geräte erlauben den Sensor scheinbar, liefern aber nie Werte
    for (let i = 0; i < 20 && !this.tiltSeen; i++) await new Promise((r) => setTimeout(r, 50));
    return this.tiltSeen ? 'ok' : 'unsupported';
  }
  private onTilt(e: DeviceOrientationEvent) {
    if (e.beta === null || e.gamma === null) return; this.tiltSeen = true;
    const b = (e.beta * Math.PI) / 180, g = (e.gamma * Math.PI) / 180, a = ((screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0) * Math.PI) / 180;
    // „Oben" im Gerätesystem, auf die rechte Bildschirmkante projiziert → Lenkradwinkel
    const ux = -Math.cos(b) * Math.sin(g), uy = Math.sin(b);
    this.tilt = Math.asin(clamp(-(ux * Math.cos(a) - uy * Math.sin(a)), -1, 1));
  }
  calibrate() { this.tiltZero = clamp(this.tilt, -0.35, 0.35); }

  read(dt: number, out: CarInput) {
    const K = this.keys, D = this.down, l = K.has('ArrowLeft') || K.has('KeyA') || D.has('left'), r = K.has('ArrowRight') || K.has('KeyD') || D.has('right');
    const digital = (r ? 1 : 0) - (l ? 1 : 0), s = settings.sensitivity;
    if (settings.control === 'joystick' && this.joy) this.steer = Math.sign(this.joy) * Math.abs(this.joy) ** 1.25;
    else if (settings.control === 'tilt' && this.tiltOn && !digital) { const q = clamp((this.tilt - this.tiltZero) / (0.42 / s), -1, 1) * (settings.tiltInvert ? -1 : 1); this.steer = Math.abs(q) < 0.05 ? 0 : Math.sign(q) * ((Math.abs(q) - 0.05) / 0.95) ** 1.15; }
    else { const rate = digital === 0 ? 14 : Math.sign(digital) !== Math.sign(this.steer) ? 18 : 8.5 * s; this.steer += clamp(digital - this.steer, -rate * dt, rate * dt); }
    out.steer = this.steer;
    const drift = K.has('Space') || D.has('drift'), brake = K.has('ArrowDown') || K.has('KeyS') || D.has('brake'), gas = K.has('ArrowUp') || K.has('KeyW') || D.has('gas');
    this.gasGrace = gas ? 0.5 : Math.max(0, this.gasGrace - dt);
    // Rutscht der Daumen vom Gas auf Drift/Boost/Item, bleibt das Gas kurz stehen
    out.throttle = brake ? 0 : gas || settings.autoGas || drift || (this.gasGrace > 0 && (D.has('boost') || D.has('item'))) ? 1 : 0;
    out.brake = brake ? 1 : 0; out.drift = drift;
    out.boost = this.edge.boost; out.item = this.edge.item; this.edge.boost = this.edge.item = false;
  }
}

/** Browsergesten auf dem Tablet unterbinden. */
export function lockGestures() {
  const stop = (e: Event) => e.preventDefault();
  for (const t of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(t, stop, { passive: false });
  document.addEventListener('touchmove', (e) => { if (!(e.target as HTMLElement).closest?.('.scroll')) e.preventDefault(); }, { passive: false });
  let last = 0; document.addEventListener('touchend', (e) => { const n = Date.now(); if (n - last < 320 && !(e.target as HTMLElement).closest?.('button,input,label,a')) e.preventDefault(); last = n; }, { passive: false });
}
