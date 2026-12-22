// Backcountry features: fallen logs, timber beams and bent trees to slide, plus hand-built kickers with plank lips.
import * as T from '../vendor/three.module.min.js';
import { mat } from './light.js';
import { base, height, hash, setKicker, kickers } from './world.js';
const TILE = 8192, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), mod = x => ((x % TILE) + TILE) % TILE;
const VS = /* glsl */`in vec3 position;in vec4 aA,aB,aC;out vec3 P,Nn;out vec3 Q;flat out vec4 K;
void main(){float u=position.x,a=position.y,cap=position.z;vec3 A=aA.xyz,B=aB.xyz,D=B-A;float L=length(D);vec3 T0=D/L;float s=3.14159*u;vec3 T=normalize(D+vec3(0,aC.x*3.14159*cos(s),0));
 vec3 S=normalize(abs(T.y)>.97?cross(vec3(1,0,0),T):cross(vec3(0,1,0),T)),N=cross(T,S);float r=aA.w*mix(1.,aB.w,u);vec2 c=vec2(cos(a),sin(a));
 float w=aC.z>1.5?1.:1.+.10*sin(a*3.+aC.w*40.+u*L*.7)+.07*sin(a*2.-u*L*1.9);vec2 e=vec2(c.x,c.y*aC.y);P=A+D*u+vec3(0,aC.x*sin(s),0)+(S*e.x+N*e.y)*r*w*cap;
 Nn=cap<.5||abs(u-.5)>.4999&&cap<.99?T*sign(u-.5):normalize(S*c.x*aC.y+N*c.y);Q=vec3(u*L,a,r);K=aC;gl_Position=projectionMatrix*viewMatrix*vec4(P,1);}`;
const FS = /* glsl */`in vec3 P,Nn,Q;flat in vec4 K;
void main(){vec3 n=normalize(Nn);vec3 V=normalize(uCam-P);float D=length(uCam-P),dt=exp(-D*.05);vec2 q=vec2(Q.x,Q.y*Q.z);float sd=K.w*91.;
 float g1=vnoise(q*vec2(3.,34.)+sd),g2=vnoise(q*vec2(9.,90.)+sd),g3=vnoise(q*vec2(1.3,7.)+sd);vec3 a;float h;
 if(K.z<.5){h=smoothstep(.25,.7,g1*.6+vnoise(q*vec2(7.,22.)+sd)*.5);a=mix(vec3(.045,.034,.028),vec3(.17,.135,.105),h*(.6+.4*g3));}        // bark
 else if(K.z<1.5){h=g1*.5+g2*.5;a=mix(vec3(.16,.13,.10),vec3(.40,.35,.29),h);a*=1.-.65*smoothstep(.90,.97,vnoise(q*vec2(.8,3.)+sd));}      // weathered, debarked
 else if(K.z<2.5){h=g1*.4+g2*.6;a=mix(vec3(.20,.13,.08),vec3(.46,.33,.21),h);}                                                               // sawn plank
 else{h=.5;float s=step(.5,fract(Q.x*1.6));a=mix(vec3(.75,.05,.02),vec3(.9),s*step(K.z,3.5));}                                                // marker wand
 float e=.012;vec3 b=vec3(vnoise(q*vec2(3.,34.)+sd+vec2(0,.4))-g1,g2-.5,vnoise(q*vec2(9.,90.)+sd+vec2(.4,0))-g2);n=normalize(n+b*.55*dt);
 float sn=smoothstep(.70,.90,n.y+(vnoise(q*vec2(.9,2.)+sd)-.62)*1.5+(vnoise(P.xz*11.)-.5)*.35)*(K.z>1.5?.0:.9);a=mix(a,vec3(.90,.93,.97),sn);
 float v=sunVis(P,n),nl=dot(n,uSun);vec3 H=normalize(uSun+V);float sp=ggx(max(dot(n,H),0.),.35)*.05*(1.-sn);
 O=vec4(atmos(a*(uSunC*v/PI*max(0.,(nl+.12*sn)/(1.+.12*sn))+ambient(n,.55+.45*h))+uSunC*v*max(nl,0.)*sp,P),1);}`;
export class Park {
  constructor(scene, shadow, drops) {
    this.cells = new Map(); this.rails = []; this.bits = new Map(); this.near = []; this.ramps = 0;
    for (const d of drops) this.line(d);
    for (let j = 0; j < 38; j++) for (let i = 0; i < 38; i++) if (hash(i + 400, j + 12) < .6) { const c = TILE / 38; this.rail((i + .15 + .7 * hash(i, j + 640)) * c, (j + .15 + .7 * hash(i + 640, j)) * c, null, i * 41 + j); }
    this.dressRamps();
    const N = 26, M = 10, p = [], ix = []; for (let i = 0; i <= N; i++) for (let k = 0; k <= M; k++) p.push(i / N, k / M * Math.PI * 2, 1); for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = i * (M + 1) + k, b = a + M + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    for (const u of [0, 1]) { const c = p.length / 3; p.push(u, 0, 0); for (let k = 0; k <= M; k++) p.push(u, k / M * Math.PI * 2, .985); for (let k = 0; k < M; k++) u ? ix.push(c, c + 1 + k, c + 2 + k) : ix.push(c, c + 2 + k, c + 1 + k); }
    const g = this.g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); this.cap = 1500; for (const k of ['aA', 'aB', 'aC']) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4).setUsage(T.DynamicDrawUsage)); g.instanceCount = 0;
    for (const [s, m] of [[scene, mat(VS, FS, {}, { world: true, side: T.DoubleSide })], [shadow, mat(VS, 'void main(){O=vec4(1);}', {}, { light: false, side: T.DoubleSide })]]) { const k = new T.Mesh(g, m); k.frustumCulled = false; s.add(k); }
    this.lx = 1e9; this.lz = 1e9;
  }
  key(x, z) { return (Math.floor(mod(z) / 64) & 127) * 128 + (Math.floor(mod(x) / 64) & 127); }
  // one instanced stick: ends, radius, taper, arc, flatness, material 0 bark 1 timber 2 plank 3 wand
  stick(a, b, r, taper = 1, arc = 0, flat = 1, m = 0) { const k = this.key(a.x, a.z); let c = this.bits.get(k); if (!c) this.bits.set(k, c = []); c.push([a.x, a.y, a.z, r, b.x, b.y, b.z, taper, arc, flat, m, hash(c.length * 7 + k, 3)]); }
  path(d) { const o = []; let X = d.x, Y = d.z, vx = d.dx, vy = d.dz; for (let i = 0; i < 520; i++) { const e = 22, gx = (base(X - e, Y)[0] - base(X + e, Y)[0]) / 2 / e, gy = (base(X, Y - e)[0] - base(X, Y + e)[0]) / 2 / e; vx = vx * .93 + gx * .35; vy = vy * .93 + gy * .35; const l = Math.hypot(vx, vy) || 1; X += vx / l * 5; Y += vy / l * 5; o.push([X, Y, vx / l, vy / l, Math.hypot(gx, gy)]); } return o; }
  line(d) { // alternate a kicker and something to slide all the way down each main descent
    const p = this.path(d); let last = 16, k = 0; for (let i = 20; i < p.length - 8; i++) { if (i - last < 15) continue; const [x, z, a, b, s] = p[i]; if (s < .32) continue; const ok = k % 2 ? this.rail(x, z, [a, b], i * 13 + k, true) : this.ramp(x, z, a, b, i); if (ok) { last = i + (k % 2 ? 5 : 2); k++; } }
  }
  ramp(x, z, dx, dz, seed) { const lx = mod(x) % 128, lz = mod(z) % 128; if (Math.min(lx, lz) < 17 || Math.max(lx, lz) > 111) return false; if (base(x, z)[1] < 1.6) return false; setKicker(x, z, Math.atan2(dz, dx), 2.1 + 1.1 * hash(seed, 9)); this.ramps++; return true; }
  rail(x, z, dir, seed, main) {
    const b0 = base(x, z), h0 = b0[0]; if (b0[1] < 1.3 || h0 < 110) return false; let dx, dz; const gx = (base(x - 14, z)[0] - base(x + 14, z)[0]) / 28, gz = (base(x, z - 14)[0] - base(x, z + 14)[0]) / 28, s = Math.hypot(gx, gz); if (s < .22 || s > 1.05) return false; if (dir) [dx, dz] = dir; else { dx = gx / s; dz = gz / s; }
    const type = hash(seed, 21) < .42 ? 0 : hash(seed, 22) < .55 ? 1 : 2, L = (type === 2 ? 15 : 17) + 13 * hash(seed, 23), r = type === 1 ? .15 : .19 + .07 * hash(seed, 24), arc = type === 2 ? 1.1 + .7 * hash(seed, 25) : 0;
    const A = V(x, height(x, z) + .16, z), B = V(x + dx * L, height(x + dx * L, z + dz * L) + (type === 2 ? .25 : .85), z + dz * L); // lift until the trunk clears the snow
    let need = 0; for (let i = 2; i < 10; i++) { const u = i / 10, px = A.x + dx * L * u, pz = A.z + dz * L * u, y = A.y + (B.y - A.y) * u + arc * Math.sin(Math.PI * u); need = Math.max(need, height(px, pz) + .30 - y); } if (need > .9) return false; A.y += need * .55; B.y += need * 1.1;
    let top = 0; for (let i = 0; i <= 10; i++) { const u = i / 10; top = Math.max(top, A.y + (B.y - A.y) * u + arc * Math.sin(Math.PI * u) - height(A.x + dx * L * u, A.z + dz * L * u)); } if (top > 3.4) return false;
    const R = { a: A, b: B, L: A.distanceTo(B), arc, r, dx, dz, type, id: this.rails.length }; this.rails.push(R); for (let i = 0; i <= 4; i++) { const k = this.key(A.x + (B.x - A.x) * i / 4, A.z + (B.z - A.z) * i / 4); let c = this.cells.get(k); if (!c) this.cells.set(k, c = []); if (!c.includes(R)) c.push(R); }
    this.stick(V(A.x - dx * 1.2, A.y - .5, A.z - dz * 1.2).lerp(A, .2), B, r, type === 1 ? 1 : .72, arc, 1, type === 0 ? 0 : 1);
    const P = u => this.at(R, u * R.L), sx = -dz, sz = dx; const leg = (u, w) => { const p = P(u), y = height(p.x, p.z) - .5, t = p.y - r * .4; if (t - y < .75) return; for (const q of [-1, 1]) this.stick(V(p.x + sx * q * w, y, p.z + sz * q * w), V(p.x - sx * q * .28, t + .34, p.z - sz * q * .28), .065, .8, 0, 1, 0); };
    if (type !== 2) for (const u of L > 22 ? [.14, .5, .93] : [.16, .92]) leg(u, .55); else { leg(.93, .5); }
    if (type === 0) for (let i = 0; i < 7; i++) { const p = P(.12 + .8 * hash(seed + i, 31)), a = hash(seed + i, 32) < .5 ? -1 : 1, l = .25 + .55 * hash(seed + i, 33) ** 2; this.stick(V(p.x, p.y - r * 1.1, p.z), V(p.x + sx * a * (r + l), p.y - r - .12 + .1 * hash(seed + i, 34), p.z + sz * a * (r + l)), .035, .5, 0, 1, 0); }
    return true;
  }
  dressRamps() { // plank lips on some, bamboo wands on all built kickers
    const K = kickers(); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const q = (j * 64 + i) * 4, H = K[q + 3]; if (!H) continue; const x = i * 128 + K[q], z = j * 128 + K[q + 1], c = Math.cos(K[q + 2]), s = Math.sin(K[q + 2]), at = (u, v, o = 0) => { const X = x + c * u - s * v, Z = z + s * u + c * v; return V(X, height(X, Z) + o, Z); };
      for (const v of [-2.9, 2.9]) { const p = at(-.4, v, -.3); this.stick(p, V(p.x + .12, p.y + 1.9, p.z + .1), .028, .4, 0, 1, 0); this.stick(V(p.x + .05, p.y + 1.1, p.z + .05), V(p.x + .42, p.y + 1.75, p.z - .1), .016, .4, 0, 1, 0); }
      if (hash(i + 77, j) < .55) { for (let k = 0; k < 13; k++) { const u = -.16 - k * .235, w = 2.05 + .16 * (hash(i + k, j + 5) - .5), a = at(u, -w, .015), b = at(u, w, .015), m = at(u, 0, .035); a.y = b.y = Math.max(m.y, (a.y + b.y) / 2); this.stick(a, b, .108, 1, 0, .17, 2); } for (const v of [-1.5, 0, 1.5]) this.stick(at(.12, v, -.10), V(...at(1.5, v, 0).toArray()).setY(at(-.1, v).y - H * .9), .075, 1, 0, 1, 0); this.stick(at(-.02, -2.25, -.09), at(-.02, 2.25, -.09), .085, .9, 0, 1, 0); } }
  }
  at(R, m, o = V()) { const u = m / R.L; o.lerpVectors(R.a, R.b, u); o.y += R.arc * Math.sin(Math.PI * u) + R.r * (1 - .28 * u * (R.type === 1 ? 0 : 1)); return o; }
  tan(R, m, o = V()) { o.subVectors(R.b, R.a); o.y += R.arc * Math.PI * Math.cos(Math.PI * m / R.L); return o.normalize(); }
  /** nearest rail to a point: { R, m along, side offset, dy above its top, ox, oz tile offset } */
  find(p, reach) {
    const ox = Math.floor(p.x / TILE) * TILE, oz = Math.floor(p.z / TILE) * TILE, x = p.x - ox, z = p.z - oz, c = this.cells.get(this.key(x, z)); if (!c) return null; let best = null;
    for (const R of c) { const ex = R.b.x - R.a.x, ez = R.b.z - R.a.z, l2 = ex * ex + ez * ez, u = ((x - R.a.x) * ex + (z - R.a.z) * ez) / l2; if (u < -.12 || u > 1) continue; const uu = Math.max(0, u), sx = x - R.a.x - ex * uu, sz = z - R.a.z - ez * uu, d = Math.hypot(sx, sz); if (d < reach && (!best || d < best.d)) best = { R, m: uu * R.L, u, d, sx, sz, ox, oz, dy: p.y - this.at(R, uu * R.L).y }; } return best;
  }
  update(x, z) {
    if (Math.hypot(x - this.lx, z - this.lz) < 20) return; this.lx = x; this.lz = z; let n = 0; const A = this.g.attributes, L = []; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const X = x + i * 64, Z = z + j * 64, c = this.bits.get(this.key(X, Z)); if (c) L.push([i * i + j * j, c, Math.floor(X / TILE) * TILE, Math.floor(Z / TILE) * TILE]); } L.sort((a, b) => a[0] - b[0]);
    for (const [, c, ox, oz] of L) for (const s of c) { if (n >= this.cap) break; A.aA.setXYZW(n, s[0] + ox, s[1], s[2] + oz, s[3]); A.aB.setXYZW(n, s[4] + ox, s[5], s[6] + oz, s[7]); A.aC.setXYZW(n++, s[8], s[9], s[10], s[11]); } this.g.instanceCount = n; for (const k of ['aA', 'aB', 'aC']) A[k].needsUpdate = true;
  }
}
