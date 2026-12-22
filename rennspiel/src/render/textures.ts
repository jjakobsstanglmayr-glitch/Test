import * as THREE from 'three';
import { clamp01, fbm, lerp, makeRng, mod, noise2 } from '../core/math';

/** Alle Texturen werden zur Laufzeit gezeichnet – keine externen Bilddateien. */
export const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const cache = new Map<string, THREE.Texture>();
const once = <T extends THREE.Texture>(key: string, f: () => T): T => { let t = cache.get(key) as T | undefined; if (!t) { t = f(); cache.set(key, t); } return t; };

export let anisotropy = 4;
export const setAnisotropy = (a: number) => { anisotropy = a; cache.forEach((t) => { t.anisotropy = a; }); };

function finish(c: HTMLCanvasElement, srgb = true, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = anisotropy;
  return t;
}
type RGB = [number, number, number];
const hex = (h: number): RGB => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

function pixels(w: number, h: number, f: (x: number, y: number) => RGB) {
  const [c, g] = canvas(w, h), d = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = f(x, y), i = (y * w + x) * 4; d.data[i] = p[0]; d.data[i + 1] = p[1]; d.data[i + 2] = p[2]; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
  return [c, g] as const;
}
function normalFrom(size: number, height: (x: number, y: number) => number, strength: number) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x, y);
  const at = (x: number, y: number) => h[mod(y, size) * size + mod(x, size)];
  const [c] = pixels(size, size, (x, y) => {
    const nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y + 1) - at(x, y - 1)) * strength, l = Math.hypot(nx, ny, 1);
    return [(nx / l * 0.5 + 0.5) * 255, (ny / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255];
  });
  return finish(c, false);
}

export type RoadLook = 'desert' | 'city' | 'snow' | 'neon' | 'dirt' | 'alley' | 'snowdirt';
export const roadTexture = (look: RoadLook) => once('road-' + look, () => {
  const S = 1024, rnd = makeRng(5), dirt = look === 'dirt' || look === 'snowdirt';
  const base = { desert: hex(0x6e625a), city: hex(0x5d6066), snow: hex(0x5b646e), neon: hex(0x2b2e36), dirt: hex(0xb06a40), alley: hex(0xa8957c), snowdirt: hex(0xc3ccd6) }[look];
  const grain = new Float32Array(256 * 256).map(() => rnd());
  const [c, g] = pixels(S, S, (x, y) => {
    const u = x / S, v = y / S, n = fbm(u * 8, v * 8, 4, 8), gr = grain[(y & 255) * 256 + (x & 255)];
    let k = 0.8 + n * 0.34 + (gr - 0.5) * (dirt ? 0.16 : 0.24);
    // eingefahrene Spuren
    const lane = Math.exp(-(((u - 0.32) / 0.07) ** 2)) + Math.exp(-(((u - 0.68) / 0.07) ** 2));
    k *= 1 - lane * (dirt ? 0.16 : 0.13);
    let col: RGB = [base[0] * k, base[1] * k, base[2] * k];
    const edge = Math.max(0, Math.abs(u - 0.5) * 2 - 0.86 + (n - 0.5) * 0.35) * 5;
    if (look === 'desert') col = mix(col, hex(0xb9784d), clamp01(edge) * 0.75);
    if (look === 'snow') col = mix(col, hex(0xe9eff6), clamp01(edge * 1.3 + Math.max(0, n - 0.58) * 3.2));
    if (look === 'alley') { // Kopfsteinpflaster
      const row = Math.floor(y / 32), bx = (x + (row % 2) * 24) % 48, by = y % 32, joint = bx < 4 || by < 4;
      const id = noise2(Math.floor((x + (row % 2) * 24) / 48) + 0.5, row + 0.5) * 0.3 + 0.8; col = joint ? [70, 62, 54] : [base[0] * id * k, base[1] * id * k, base[2] * id * k];
    }
    return col;
  });
  if (!dirt && look !== 'alley') {
    g.globalAlpha = 0.35; g.strokeStyle = '#15161a'; g.lineWidth = 1.6; // Risse und Flicken
    for (let i = 0; i < 9; i++) { let x = rnd() * S, y = rnd() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) g.lineTo((x += (rnd() - 0.5) * 50), (y += rnd() * 26)); g.stroke(); }
    g.globalAlpha = 0.16; for (let i = 0; i < 5; i++) { g.fillStyle = rnd() > 0.5 ? '#111' : '#999'; g.fillRect(rnd() * S, rnd() * S, 60 + rnd() * 130, 80 + rnd() * 160); }
    const paint = { desert: '#f2dcae', city: '#ffffff', snow: '#f3c944', neon: '#dfe8ff' }[look as 'city'];
    g.globalAlpha = 0.85; g.fillStyle = paint;
    g.fillRect(S * 0.045, 0, 15, S); g.fillRect(S * 0.955 - 15, 0, 15, S);
    for (const y of [40, 552]) g.fillRect(S / 2 - 6, y, 12, 230);
    g.globalCompositeOperation = 'destination-over'; g.globalAlpha = 1; g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over';
    // Abrieb über den Linien
    g.globalAlpha = 0.5; g.fillStyle = `rgb(${base.join(',')})`; for (let i = 0; i < 420; i++) g.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 5, 2 + rnd() * 7);
    g.globalAlpha = 1;
  }
  return finish(c);
});
export const asphaltNormal = () => once('asphalt-n', () => { const r = makeRng(9), n = new Float32Array(65536).map(() => r()); return normalFrom(256, (x, y) => n[y * 256 + x] * 0.55 + fbm(x / 16, y / 16, 3, 16) * 1.2, 0.9); });
/** Pfützen: niedriger Wert = nass und glatt. */
export const wetRoughness = () => once('wet-r', () => {
  const [c] = pixels(512, 512, (x, y) => { const n = fbm(x / 64, y / 64, 4, 8), p = clamp01((n - 0.42) * 5), g = lerp(18, 105, p); return [255, g, 0]; });
  return finish(c, false);
});
export const iceTexture = () => once('ice', () => {
  const [c, g] = pixels(512, 512, (x, y) => { const n = fbm(x / 64, y / 64, 5, 8), m = fbm(x / 21.33 + 4, y / 21.33, 3, 24); return mix(hex(0x8fc4e0), hex(0xeef8ff), clamp01(n * 0.9 + (m - 0.5) * 0.7)); });
  const r = makeRng(3); g.strokeStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 16; i++) { let x = r() * 512, y = r() * 512; g.lineWidth = 0.6 + r() * 1.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo((x += (r() - 0.5) * 90), (y += (r() - 0.5) * 90)); g.stroke(); }
  return finish(c);
});

export type Ground = 'sand' | 'grass' | 'snow' | 'concrete' | 'beach';
export const groundTexture = (k: Ground) => once('g-' + k, () => {
  const r = makeRng(11), gr = new Float32Array(65536).map(() => r());
  const pal: Record<Ground, [number, number, number]> = { sand: [0xa85b32, 0xd08a55, 0x7c3f24], grass: [0x4d7a2c, 0x86a544, 0x3a5a22], snow: [0xdfe8f2, 0xffffff, 0xb9cbe0], concrete: [0x3a3e48, 0x4a4f5a, 0x262a33], beach: [0xdcc08c, 0xf2dfb2, 0xb99c68] };
  const [a, b, d] = pal[k].map(hex);
  const [c, g] = pixels(512, 512, (x, y) => {
    const n = fbm(x / 64, y / 64, 5, 8), q = gr[(y & 255) * 256 + (x & 255)], m = noise2(x / 5, y / 9);
    let col = mix(mix(a, b, clamp01(n * 1.3 - 0.1)), d, clamp01((0.42 - n) * 2.4));
    if (k === 'grass') col = mix(col, m > 0.5 ? b : d, Math.abs(m - 0.5) * 0.7);
    const s = 1 + (q - 0.5) * (k === 'snow' ? 0.05 : 0.24);
    return [Math.min(255, col[0] * s), Math.min(255, col[1] * s), Math.min(255, col[2] * s)];
  });
  if (k === 'sand') for (let i = 0; i < 240; i++) { g.fillStyle = r() > 0.5 ? 'rgba(80,38,20,.5)' : 'rgba(235,175,125,.45)'; g.beginPath(); g.ellipse(r() * 512, r() * 512, 1 + r() * 3.4, 1 + r() * 2.2, r() * 3, 0, 7); g.fill(); }
  if (k === 'concrete') { g.strokeStyle = 'rgba(10,12,16,.55)'; g.lineWidth = 3; for (let i = 0; i <= 512; i += 128) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); } }
  return finish(c);
});
export const cliffTexture = (k: 'canyon' | 'rock' | 'snowrock') => once('cliff-' + k, () => {
  const [a, b, d] = (k === 'canyon' ? [0x9c4a26, 0xd98a52, 0x6a2c18] : k === 'rock' ? [0x8d8474, 0xb8ad98, 0x5f584c] : [0x5d6673, 0x8b95a3, 0x3c434e]).map(hex);
  const [c] = pixels(512, 512, (x, y) => {
    const w = fbm(x / 128, y / 128, 3, 4) * 26, band = fbm(0.5, (y + w) / 21.33, 3, 24), fine = noise2(1.5, (y + w) / 4), crack = Math.abs(fbm(x / 32, y / 128, 4, 16) - 0.5);
    let col = mix(mix(d, a, clamp01(band * 1.7 - 0.2)), b, clamp01((band - 0.52) * 4) * 0.8);
    col = mix(col, d, clamp01(0.045 - crack) * 13); const s = 0.86 + fine * 0.26;
    return [col[0] * s, col[1] * s, col[2] * s];
  });
  return finish(c);
});

// ---------- Fassaden ----------
/** 4×4 Fenster pro Kachel, Farbton kommt über Vertexfarben. */
export const facadeDay = () => once('fac-day', () => {
  const S = 1024, W = 256, r = makeRng(21), gr = new Float32Array(65536).map(() => r());
  const [c, g] = pixels(S, S, (x, y) => { const n = 224 + fbm(x / 64, y / 64, 4, 16) * 30 + (gr[(y & 255) * 256 + (x & 255)] - 0.5) * 10; return [n, n, n]; });
  const shutters = ['#3f7f86', '#38628c', '#7a4a32', '#5b7d4a'];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * W + 78, y = j * W + 56, w = 100, h = 150, sh = shutters[j];
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x - 8, y - 6, w + 26, h + 24);
    g.fillStyle = '#fbf7ee'; g.fillRect(x - 12, y - 12, w + 24, h + 24);
    const gl = g.createLinearGradient(x, y, x + w, y + h); gl.addColorStop(0, '#6d97b4'); gl.addColorStop(0.5, '#27455c'); gl.addColorStop(1, '#16293a'); g.fillStyle = gl; g.fillRect(x, y, w, h);
    if (r() > 0.45) { g.fillStyle = 'rgba(250,240,220,.6)'; g.fillRect(x, y, w * 0.24, h); g.fillRect(x + w * 0.76, y, w * 0.24, h); }
    g.fillStyle = '#fbf7ee'; g.fillRect(x + w / 2 - 4, y, 8, h); g.fillRect(x, y + h * 0.36, w, 6);
    if (r() > 0.25) for (const q of [-52, w + 12]) { g.fillStyle = sh; g.fillRect(x + q, y - 8, 40, h + 16); g.fillStyle = 'rgba(0,0,0,.2)'; for (let k = 0; k < 14; k++) g.fillRect(x + q + 5, y + k * 11, 30, 4); }
    g.fillStyle = '#e4dccb'; g.fillRect(x - 20, y + h + 10, w + 40, 12); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x - 20, y + h + 22, w + 40, 6);
    if (r() > 0.6) for (let k = 0; k < 16; k++) { g.fillStyle = ['#d83a52', '#e8748a', '#4b8a3a', '#5fa046'][k % 4]; g.beginPath(); g.arc(x - 4 + k * 7.2, y + h + 2 + r() * 8, 7, 0, 7); g.fill(); }
  }
  return finish(c);
});
export const facadeDayRough = () => once('fac-day-r', () => { const [c, g] = canvas(256, 256); g.fillStyle = 'rgb(0,225,0)'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgb(0,30,120)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(i * 64 + 19, j * 64 + 14, 25, 37); return finish(c, false); });
export const facadeNight = () => once('fac-night', () => {
  const [c, g] = canvas(512, 512); g.fillStyle = '#1a1e2a'; g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 16; j++) { g.fillStyle = '#272c3b'; g.fillRect(0, j * 32, 512, 5); } for (let i = 0; i < 8; i++) { g.fillStyle = '#10131c'; g.fillRect(i * 64, 0, 4, 512); }
  return finish(c);
});
export const facadeNightGlow = () => once('fac-night-e', () => {
  const [c, g] = canvas(512, 512), r = makeRng(77); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
  const cols = ['#ffd9a0', '#ffc070', '#bfe4ff', '#7fc8ff', '#ff9ad8', '#fff2d6'];
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    if (r() > (j % 5 === 0 ? 0.62 : 0.34)) continue;
    g.globalAlpha = 0.25 + r() * 0.75; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(i * 32 + 5, j * 32 + 9, 23, 17);
    if (r() > 0.6) { g.globalAlpha = 0.6; g.fillStyle = '#000'; g.fillRect(i * 32 + 5 + r() * 14, j * 32 + 13, 6, 13); }
  }
  return finish(c);
});

// ---------- Schilder (frei erfundene Marken) ----------
export interface Sign { t: string; c: string; bg: string }
export const SIGNS: Sign[] = [
  { t: 'ZOOMIX', c: '#fff', bg: '#c8102e' }, { t: 'TURBOLA', c: '#ffe14a', bg: '#0b3aa0' }, { t: 'GRIPPO REIFEN', c: '#111', bg: '#ffc400' }, { t: 'OKTAN 9', c: '#fff', bg: '#0c7f46' },
  { t: 'BLITZÖL', c: '#ffea00', bg: '#1a1a1e' }, { t: 'FUNKE', c: '#fff', bg: '#e2521a' }, { t: 'KURVENKÖNIG', c: '#fff', bg: '#6a1b9a' }, { t: 'RASANT TV', c: '#0a1a2a', bg: '#7fe0ff' },
];
export const signAtlas = () => once('signs', () => {
  const [c, g] = canvas(1024, 1024); // 2×8 Felder je 512×128
  SIGNS.forEach((_, i) => { for (let k = 0; k < 2; k++) {
    const x = k * 512, y = i * 128, q = SIGNS[(i + k * 3) % 8]; g.fillStyle = q.bg; g.fillRect(x, y, 512, 128);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(x + 330, y); g.lineTo(x + 512, y); g.lineTo(x + 512, y + 128); g.lineTo(x + 250, y + 128); g.fill();
    g.fillStyle = q.c; g.font = 'italic 800 104px "Barlow Condensed", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.t, x + 256, y + 70, 470);
  } });
  return finish(c, true, false);
});
export const NEON = ['NOVA BAR', 'PIXEL', 'ORBIT', 'RAMEN 24', 'ARKADIA', 'HOTEL LUX', 'SYNTH', 'KAFFEE+'];
export const NEON_COL = ['#ff2d8a', '#19e6ff', '#ffb300', '#ff4433', '#a45bff', '#33ff9c', '#ff5ae0', '#58a6ff'];
export const neonAtlas = () => once('neon', () => {
  const [c, g] = canvas(1024, 1024); g.fillStyle = '#04050a'; g.fillRect(0, 0, 1024, 1024);
  NEON.forEach((t, i) => { const x = (i % 2) * 512, y = Math.floor(i / 2) * 256, col = NEON_COL[i];
    g.save(); g.beginPath(); g.rect(x, y, 512, 256); g.clip(); g.strokeStyle = col; g.lineWidth = 9; g.shadowColor = col; g.shadowBlur = 26; g.beginPath(); g.roundRect(x + 26, y + 30, 460, 196, 26); g.stroke();
    g.font = 'italic 700 142px "Barlow Condensed", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, x + 256, y + 136, 400); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.75)'; g.font = 'italic 600 138px "Barlow Condensed", Impact, sans-serif'; g.fillText(t, x + 256, y + 136, 396); g.restore(); });
  return finish(c, true, false);
});

export const curbTexture = (a: string, b: string) => once('curb' + a + b, () => { const [c, g] = canvas(64, 256); g.fillStyle = a; g.fillRect(0, 0, 64, 128); g.fillStyle = b; g.fillRect(0, 128, 64, 128); const r = makeRng(2); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.2})`; g.fillRect(r() * 64, r() * 256, 4, 12); } return finish(c); });
export type WallLook = 'rail' | 'tires' | 'snowbank' | 'led' | 'rock';
export const wallTexture = (k: WallLook) => once('wall-' + k, () => {
  const [c, g] = canvas(1024, 256), r = makeRng(8);
  const noise = (n: number, a: number) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 240 : 0},${r() > 0.5 ? 230 : 0},${r() * a})`; g.fillRect(r() * 1024, r() * 256, 2 + r() * 14, 2 + r() * 5); } };
  if (k === 'rail') { g.fillStyle = '#b9a99a'; g.fillRect(0, 0, 1024, 256); const l = g.createLinearGradient(0, 0, 0, 256); [['0', '#8f857d'], ['.2', '#e6d9cc'], ['.42', '#7c6f66'], ['.55', '#5f544c'], ['.75', '#d9cabb'], ['1', '#6b5f57']].forEach(([o, q]) => l.addColorStop(+o, q)); g.fillStyle = l; g.fillRect(0, 0, 1024, 256); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(40,30,25,.7)'; g.fillRect(i * 256, 0, 4, 256); g.fillStyle = '#d8452a'; g.fillRect(i * 256 + 120, 92, 26, 40); } noise(500, 0.16); }
  else if (k === 'tires') { // Werbebande
    SIGNS.slice(0, 4).forEach((s, i) => { const x = i * 256; g.fillStyle = s.bg; g.fillRect(x, 0, 256, 256); g.fillStyle = s.c; g.font = 'italic 800 104px "Barlow Condensed", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.t, x + 128, 136, 226); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x, 0, 256, 18); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 226, 256, 30); g.fillRect(x, 0, 3, 256); }); noise(200, 0.08); }
  else if (k === 'snowbank') { for (let y = 0; y < 256; y++) { g.fillStyle = `hsl(210,${20 + y * 0.09}%,${97 - y * 0.09}%)`; g.fillRect(0, y, 1024, 1); } noise(400, 0.05); }
  else if (k === 'led') { g.fillStyle = '#20242e'; g.fillRect(0, 0, 1024, 256); noise(600, 0.07); for (let i = 0; i < 8; i++) { g.fillStyle = '#0c0e14'; g.fillRect(i * 128, 0, 5, 256); } }
  else { g.fillStyle = '#9a5a38'; g.fillRect(0, 0, 1024, 256); noise(900, 0.2); }
  return finish(c);
});

export const softDot = () => once('dot', () => { const [c, g] = canvas(128, 128), l = g.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(0.35, 'rgba(255,255,255,.6)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); return finish(c, false, false); });
export const smokePuff = () => once('puff', () => { const [c, g] = canvas(128, 128), d = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const q = Math.hypot(x - 64, y - 64) / 64, n = fbm(x / 22, y / 22, 4), i = (y * 128 + x) * 4, s = 200 + n * 55; d.data[i] = d.data[i + 1] = d.data[i + 2] = s; d.data[i + 3] = 255 * clamp01((1 - q) * 1.9 - (1 - n) * 0.85); } g.putImageData(d, 0, 0); return finish(c, false, false); });
export const blobShadow = () => once('blob', () => {
  const [c, g] = canvas(64, 128), d = g.createImageData(64, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const q = Math.max(0, Math.abs(x - 31.5) - 12), w = Math.max(0, Math.abs(y - 63.5) - 40), k = clamp01(1 - Math.hypot(q, w) / 19); d.data[(y * 64 + x) * 4 + 3] = 255 * k * k * (3 - 2 * k); }
  g.putImageData(d, 0, 0); return finish(c, false, false);
});
export const waterNormal = () => once('water-n', () => normalFrom(256, (x, y) => fbm(x / 32, y / 32, 4, 8) * 3 + Math.abs(fbm(x / 21.33 + 5, y / 21.33, 3, 12) - 0.5) * 2.5, 1.6));
export const padTexture = () => once('pad', () => { const [c, g] = canvas(256, 256); g.fillStyle = '#062a3a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#7df9ff'; g.lineWidth = 26; g.lineJoin = 'miter'; for (const y of [48, 133, 218]) { g.beginPath(); g.moveTo(34, y + 40); g.lineTo(128, y - 28); g.lineTo(222, y + 40); g.stroke(); } const t = finish(c); return t; });
export const chevronTexture = () => once('chev', () => { const [c, g] = canvas(256, 128); g.fillStyle = '#d3121a'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; for (const x of [10, 138]) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 42, 8); g.lineTo(x + 92, 64); g.lineTo(x + 42, 120); g.lineTo(x, 120); g.lineTo(x + 50, 64); g.fill(); } return finish(c); });
export const checkerTexture = () => once('check', () => { const [c, g] = canvas(256, 64); for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#f4f4f4' : '#111'; g.fillRect(i * 16, j * 16, 16, 16); } return finish(c); });
export const leafTexture = () => once('palm', () => { const [c, g] = canvas(256, 64); g.lineWidth = 3; for (let i = 0; i < 38; i++) { const x = i * 6.7; g.strokeStyle = `hsl(${88 + (i % 5) * 6},55%,${22 + (i % 7) * 3}%)`; const l = 31 * Math.sin(Math.min(1, (x + 30) / 120) * 1.57) * (1 - Math.max(0, x - 190) / 90); g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 20, 32 - l); g.moveTo(x, 32); g.lineTo(x + 20, 32 + l); g.stroke(); } g.strokeStyle = '#8a9a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 32); g.lineTo(250, 32); g.stroke(); return finish(c, true, false); });
