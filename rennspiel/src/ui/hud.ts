import { ITEM_IDS } from '../sim/items';
import type { Race } from '../sim/race';
import { BOOST_COST, type ItemId } from '../sim/vehicle';
import { fmt, settings } from '../core/settings';
import type { Track } from '../track/track';
import { ICON, ITEM_ICON } from './icons';

export class Hud {
  readonly el = document.createElement('div');
  private q = <T extends Element = HTMLElement>(s: string) => this.el.querySelector(s) as unknown as T;
  private map!: CanvasRenderingContext2D; private bg!: HTMLCanvasElement; private bounds = { x: 0, z: 0, k: 1, ox: 0, oy: 0 }; private frame = 0; private cache: Record<string, string> = {}; private msgT = 0;
  constructor(readonly pad: HTMLElement) { this.el.className = 'hud'; }

  build(track: Track) {
    this.cache = {}; const c = settings.control, touch = `
      ${c === 'buttons' ? `<div class="tb steer l" data-k="left">${ICON.left}</div><div class="tb steer r" data-k="right">${ICON.right}</div>` : ''}
      ${c === 'joystick' ? '<div class="stick"><i class="knob"></i></div><div class="stickhint">Daumen hier auflegen und ziehen</div>' : ''}
      <div class="tb gas" data-k="gas">${ICON.gas}<span>Gas</span></div><div class="tb brake" data-k="brake">${ICON.brake}<span>Bremse</span></div>
      <div class="tb drift" data-k="drift">${ICON.drift}<span>Drift</span></div><div class="tb boost" data-k="boost"><svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45"/><circle class="v" cx="50" cy="50" r="45" pathLength="100"/></svg>${ICON.boost}<span>Boost</span></div>
      <div class="tb item" data-k="item"><b class="slot"></b><span>Item</span></div>`;
    this.pad.className = `pad ${settings.leftHanded ? 'lefty' : ''} ${settings.autoGas ? 'auto' : ''} ${settings.weapons ? '' : 'noitem'}`; this.pad.innerHTML = touch;
    this.el.innerHTML = `<div class="pos"><b class="rank">1</b><i class="of"></i></div><div class="lapbox"><span class="lab">Runde</span><b class="lap"></b></div>
      <div class="times"><b class="cur">0:00,00</b><span class="last"></span></div><canvas class="map"></canvas><button class="pausebtn" aria-label="Pause">${ICON.pause}</button>
      <div class="dash"><div class="speed"><b>0</b><i>km/h</i></div><div class="meter"><i></i><i></i><i></i></div></div>
      <div class="msg"></div><div class="count"></div><div class="warn wrong">Falsche Richtung!</div><div class="warn missile">Rakete im Anflug!</div><div class="fps"></div>`;
    this.drawMap(track);
  }
  private drawMap(t: Track) {
    const S = Math.round(Math.min(innerHeight * 0.27, 210)), dpr = Math.min(2, devicePixelRatio || 1), cv = this.q<HTMLCanvasElement>('.map'); cv.width = cv.height = S * dpr; cv.style.width = cv.style.height = S + 'px'; this.map = cv.getContext('2d')!;
    const p = t.main; let ax = 1e9, az = 1e9, bx = -1e9, bz = -1e9; for (const q of t.paths) for (let i = 0; i < q.n; i++) { ax = Math.min(ax, q.px[i]); bx = Math.max(bx, q.px[i]); az = Math.min(az, q.pz[i]); bz = Math.max(bz, q.pz[i]); }
    const k = ((S - 26) / Math.max(bx - ax, bz - az)) * dpr; this.bounds = { x: (ax + bx) / 2, z: (az + bz) / 2, k, ox: cv.width / 2, oy: cv.width / 2 };
    const c = (this.bg = document.createElement('canvas')); c.width = c.height = cv.width; const g = c.getContext('2d')!; g.lineJoin = g.lineCap = 'round';
    const line = (q: typeof p, w: number, col: string, dash: number[] = []) => { g.setLineDash(dash); g.beginPath(); for (let i = 0; i < q.n; i += 4) { const [x, y] = this.xy(q.px[i], q.pz[i]); if (i) g.lineTo(x, y); else g.moveTo(x, y); } if (q.closed) g.closePath(); g.lineWidth = w * dpr; g.strokeStyle = col; g.stroke(); };
    line(p, 11, 'rgba(8,10,16,.8)'); t.shortcuts.forEach((s) => line(s.path, 4, 'rgba(255,255,255,.55)', [5 * dpr, 6 * dpr])); line(p, 6.5, '#f3f4f6');
    const a = p.point(0, -p.hw * 1.7), b = p.point(0, p.hw * 1.7); g.setLineDash([]); g.beginPath(); g.moveTo(...this.xy(a.x, a.z)); g.lineTo(...this.xy(b.x, b.z)); g.lineWidth = 4 * dpr; g.strokeStyle = '#e2261c'; g.stroke();
  }
  // Norden (−z) oben; x gespiegelt wäre falsch herum, daher direkte Abbildung
  private xy(x: number, z: number): [number, number] { const b = this.bounds; return [b.ox + (x - b.x) * b.k, b.oy + (z - b.z) * b.k]; }
  private set(k: string, sel: string, v: string) { if (this.cache[k] !== v) { this.cache[k] = v; this.q(sel).textContent = v; } }
  private cls(k: string, root: HTMLElement, sel: string, c: string, on: boolean) { const v = on ? '1' : '0'; if (this.cache[k] !== v) { this.cache[k] = v; root.querySelector(sel)?.classList.toggle(c, on); } }

  message(t: string, kind = '') { const m = this.q('.msg'); m.textContent = t; m.className = 'msg'; void m.offsetWidth; m.className = 'msg on ' + kind; this.msgT = 1.9; }
  count(t: string) { const m = this.q('.count'); m.textContent = t; m.className = 'count'; void m.offsetWidth; m.className = 'count on' + (t.length > 1 ? ' go' : ''); }

  update(r: Race, dt: number, fps: string) {
    const v = r.player; if (this.msgT > 0 && (this.msgT -= dt) <= 0) this.q('.msg').className = 'msg'; this.frame++;
    this.set('rank', '.rank', String(v.rank)); this.set('of', '.of', `/${r.cars.length}`); this.set('lap', '.lap', `${Math.min(r.opts.laps, v.lapsDone + 1)}/${r.opts.laps}`);
    this.set('cur', '.cur', fmt(v.finished ? v.finishTime : r.time)); this.set('last', '.last', v.lapTimes.length ? `Letzte ${fmt(v.lapTimes[v.lapTimes.length - 1])}  ·  Beste ${fmt(Math.min(...v.lapTimes))}` : 'Runde 1 läuft');
    this.set('spd', '.speed b', String(Math.round(Math.max(0, Math.abs(v.vf)) * 4.1)));
    const seg = v.meter / BOOST_COST; this.q('.meter').querySelectorAll<HTMLElement>('i').forEach((e, i) => { const k = Math.max(0, Math.min(1, seg - i)); e.style.setProperty('--f', k.toFixed(2)); e.classList.toggle('full', k > 0.99); });
    this.cls('bst', this.pad, '.boost', 'ready', v.meter >= BOOST_COST - 0.01); const ring = this.pad.querySelector<SVGElement>('.ring .v'); if (ring) ring.style.strokeDasharray = `${v.meter} 100`;
    const it: ItemId | null = v.rouletteT > 0 ? ITEM_IDS[Math.floor(this.frame / 4) % ITEM_IDS.length] : v.item, key = it ?? ''; if (this.cache.item !== key) { this.cache.item = key; const s = this.pad.querySelector('.slot'); if (s) s.innerHTML = it ? ITEM_ICON[it] : ''; }
    this.cls('itr', this.pad, '.item', 'ready', !!v.item && v.rouletteT <= 0); this.cls('wr', this.el, '.wrong', 'on', v.wrongT > 0.7 && !v.finished); this.cls('mi', this.el, '.missile', 'on', r.incoming(v));
    this.set('fps', '.fps', fps);
    if (this.frame % 2 === 0) this.drawDots(r);
  }
  private drawDots(r: Race) {
    const g = this.map, d = Math.min(2, devicePixelRatio || 1); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.drawImage(this.bg, 0, 0);
    for (const b of r.items.rockets) { const [x, y] = this.xy(b.x, b.z); g.fillStyle = '#ff5a1c'; g.fillRect(x - 2 * d, y - 2 * d, 4 * d, 4 * d); }
    for (const c of [...r.order].reverse()) { if (c.isPlayer) continue; const [x, y] = this.xy(c.x, c.z); g.beginPath(); g.arc(x, y, 5.5 * d, 0, 7); g.fillStyle = '#' + c.paint.toString(16).padStart(6, '0'); g.fill(); g.lineWidth = 1.8 * d; g.strokeStyle = '#0a0c12'; g.stroke(); g.lineWidth = 0.9 * d; g.strokeStyle = '#fff'; g.stroke(); }
    const p = r.player, [x, y] = this.xy(p.x, p.z); g.save(); g.translate(x, y); g.rotate(Math.PI - p.yaw); g.beginPath(); g.moveTo(0, -10 * d); g.lineTo(7.5 * d, 8 * d); g.lineTo(0, 4 * d); g.lineTo(-7.5 * d, 8 * d); g.closePath(); g.fillStyle = '#ffd21c'; g.fill(); g.lineWidth = 2 * d; g.strokeStyle = '#0a0c12'; g.stroke(); g.restore();
  }
}
