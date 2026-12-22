// The mountain: height data, procedural drifts/pillows/wind lips. CPU and GPU evaluate the same functions.
import * as T from '../vendor/three.module.min.js';
export const SIZE = 8192, RES = 2048, CELL = 4;
let H, S, K;                                   // height, snow depth, kickers
const M = RES - 1, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export const hash = (x, y) => {
  x = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801); x ^= x >>> 16; x = Math.imul(x, 0x9E3779B9); x ^= x >>> 15;
  return (x >>> 8) / 16777216;
};
export function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j;
  u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const out = [0, 0], w = [0, 0, 0, 0], z = [0, 0, 0, 0];
const bs = (f, o) => { const g = 1 - f; o[0] = g * g * g / 6; o[1] = (3 * f * f * f - 6 * f * f + 4) / 6; o[3] = f * f * f / 6; o[2] = 1 - o[0] - o[1] - o[3]; };
export function base(x, y) {                     // cubic B-spline over the 4 m grid
  x /= CELL; y /= CELL; const i = Math.floor(x), j = Math.floor(y); bs(x - i, w); bs(y - j, z);
  let h = 0, s = 0;
  for (let b = 0; b < 4; b++) { const r = ((j + b - 1) & M) * RES; for (let a = 0; a < 4; a++) { const k = r + ((i + a - 1) & M), q = w[a] * z[b]; h += H[k] * q; s += S[k] * q; } }
  out[0] = h; out[1] = s; return out;
}
function detail(x, y, snow) {
  const k = sm(.8, 3, snow); let h = 0;
  if (k > 0) {
    h = k * ((vnoise(x / 21, y / 21) - .5) * 1.1 + (vnoise(x / 6.3 + 7, y / 6.3 + 7) - .5) * .26);
    const i = Math.floor(x / 17), j = Math.floor(y / 17);
    if (vnoise(i / 9, j / 9) > .54 && hash(i + 91, j) < .75) {
      const dx = x - (i + .32 + .36 * hash(i, j + 37)) * 17, dy = y - (j + .32 + .36 * hash(i + 53, j)) * 17, r = 2.6 + 2.4 * hash(i + 5, j + 5);
      const t = (dx * dx + dy * dy) / (r * r); if (t < 1) h += k * (.8 + 1.3 * hash(i + 11, j + 3)) * (1 - t * t) * (1 - t * t);
    }
  }
  const c = Math.floor(x / 128), d = Math.floor(y / 128), q = ((d & 63) * 64 + (c & 63)) * 4, A = K[q + 3];
  if (A > 0) {
    const dx = x - c * 128 - K[q], dy = y - d * 128 - K[q + 1], ca = Math.cos(K[q + 2]), sa = Math.sin(K[q + 2]);
    const u = dx * ca + dy * sa, v = Math.abs(dy * ca - dx * sa);
    if (u > -14 && u < 2 && v < 6) h += A * (u < 0 ? Math.pow((u + 14) / 14, 2.2) : 1 - sm(0, 1.3, u)) * (1 - sm(2.9, 4.6, v));
  }
  return h;
}
export function height(x, y) { const b = base(x, y), h = b[0], s = b[1]; return h + detail(x, y, s); }
export const snowAt = (x, y) => base(x, y)[1];
export function normal(x, y, e, o) {
  const a = height(x - e, y) - height(x + e, y), b = height(x, y - e) - height(x, y + e); return o.set(a, 2 * e, b).normalize();
}
/** how much forest a place wants, 0 to about .6: closed woods low down, glades and islands up to the tree line near 1900 m */
export function forest(x, y, h) { if (h > 1900 || h < 76) return 0; const n = vnoise(x / 230, y / 230) * .62 + vnoise(x / 70, y / 70) * .30 + vnoise(x / 24, y / 24) * .14; return Math.max(0, n - .30 - Math.max(0, (h - 1000) / 900) * .24); }
export const kickers = () => K;
const wrapT = x => ((x % 8192) + 8192) % 8192;
export function setKicker(x, y, ang, h) { x = wrapT(x); y = wrapT(y); const i = Math.floor(x / 128), j = Math.floor(y / 128); K.set([x - i * 128, y - j * 128, ang, h], (j * 64 + i) * 4); }
/** where a point sits on a built kicker, or null */
export function onKicker(x, y) { x = wrapT(x); y = wrapT(y); const i = Math.floor(x / 128), j = Math.floor(y / 128), q = (j * 64 + i) * 4; if (!K[q + 3]) return null; const dx = x - i * 128 - K[q], dy = y - j * 128 - K[q + 1], c = Math.cos(K[q + 2]), s = Math.sin(K[q + 2]), u = dx * c + dy * s, v = dy * c - dx * s; return u > -14 && u < .2 && Math.abs(v) < 3.4 ? { u, v, plank: hash(i + 77, j) < .55 && u > -3.2 && Math.abs(v) < 2.1 } : null; }

export async function load(progress) {
  const r = await fetch('assets/terrain.png'), len = +r.headers.get('content-length') || 8e6, rd = r.body.getReader(), ch = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); got += value.length; progress(Math.min(1, got / len)); }
  const bmp = await createImageBitmap(new Blob(ch, { type: 'image/png' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const c = document.createElement('canvas'); c.width = c.height = RES; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(bmp, 0, 0); const d = g.getImageData(0, 0, RES, RES).data, n = RES * RES;
  H = new Float32Array(n); S = new Float32Array(n); const both = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { both[i * 2] = H[i] = (d[i * 4] * 256 + d[i * 4 + 1]) / 65535 * 3000; both[i * 2 + 1] = S[i] = d[i * 4 + 2] / 255 * 12; }
  K = new Float32Array(64 * 64 * 4);
  for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) for (let t = 0; t < 7; t++) { if (hash(i + 13, j + 57) > .45) break;
    const x = 20 + 88 * hash(i * 7 + t, j + 900), y = 20 + 88 * hash(i + 700, j * 7 + t), X = i * 128 + x, Y = j * 128 + y;
    const s = snowAt(X, Y), gx = (base(X + 10, Y)[0] - base(X - 10, Y)[0]) / 20, gy = (base(X, Y + 10)[0] - base(X, Y - 10)[0]) / 20, sl = Math.hypot(gx, gy);
    if (s < 2.6 || sl < .5 || sl > .98 || base(X, Y)[0] < 260) continue;
    const ux = -gx / sl, uy = -gy / sl, lap = base(X + ux * 16, Y + uy * 16)[0] + base(X - ux * 16, Y - uy * 16)[0] - 2 * base(X, Y)[0]; if (Math.abs(lap) > 4) continue;
    K.set([x, y, Math.atan2(uy, ux), 1.9 + 1.7 * hash(i, j + 31)], (j * 64 + i) * 4); break;
  }
  const tex = (a, w, f) => { const t = new T.DataTexture(a, w, w, f, T.FloatType); t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t; };
  return { hTex: tex(both, RES, T.RGFormat), kTex: tex(K, 64, T.RGBAFormat) };
}

export const GLSL_WORLD = /* glsl */`
uniform sampler2D uH; uniform sampler2D uK;
float hash(ivec2 p){uint x=uint(p.x)*1597334677u^uint(p.y)*3812015801u;x^=x>>16;x*=0x9E3779B9u;x^=x>>15;return float(x>>8)/16777216.;}
float vnoise(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=p-floor(p);f=f*f*f*(f*(f*6.-15.)+10.);
 float a=hash(i),b=hash(i+ivec2(1,0)),c=hash(i+ivec2(0,1)),d=hash(i+ivec2(1,1));return a+(b-a)*f.x+(c-a)*f.y+(a-b-c+d)*f.x*f.y;}
vec4 bsw(float f){float g=1.-f;vec4 o;o.x=g*g*g/6.;o.y=(3.*f*f*f-6.*f*f+4.)/6.;o.w=f*f*f/6.;o.z=1.-o.x-o.y-o.w;return o;}
vec2 baseH(vec2 p){p/=4.;ivec2 i=ivec2(floor(p));vec2 f=p-floor(p);vec4 a=bsw(f.x),b=bsw(f.y);vec2 s=vec2(0);
 for(int y=0;y<4;y++)for(int x=0;x<4;x++)s+=a[x]*b[y]*texelFetch(uH,(i+ivec2(x-1,y-1))&2047,0).xy;return s;}
float detailH(vec2 p,float snow){float k=smoothstep(.8,3.,snow),h=0.;
 if(k>0.){h=k*((vnoise(p/21.)-.5)*1.1+(vnoise(p/6.3+7.)-.5)*.26);
  ivec2 i=ivec2(floor(p/17.));if(vnoise(vec2(i)/9.)>.54&&hash(i+ivec2(91,0))<.75){
   vec2 d=p-(vec2(i)+.32+.36*vec2(hash(i+ivec2(0,37)),hash(i+ivec2(53,0))))*17.;float r=2.6+2.4*hash(i+5);
   float t=dot(d,d)/(r*r);if(t<1.)h+=k*(.8+1.3*hash(i+ivec2(11,3)))*(1.-t*t)*(1.-t*t);}}
 vec2 c=floor(p/128.);vec4 q=texelFetch(uK,ivec2(c)&63,0);
 if(q.w>0.){vec2 d=p-c*128.-q.xy;float ca=cos(q.z),sa=sin(q.z),u=dot(d,vec2(ca,sa)),v=abs(d.y*ca-d.x*sa);
  if(u>-14.&&u<2.&&v<6.)h+=q.w*(u<0.?pow((u+14.)/14.,2.2):1.-smoothstep(0.,1.3,u))*(1.-smoothstep(2.9,4.6,v));}
 return h;}
`;
