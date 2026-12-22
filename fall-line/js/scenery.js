// Wild country: a few snowed-in trapper cabins, summit cairns, choughs, rock towers.
import * as T from '../vendor/three.module.min.js';
import { mat } from './light.js';
import { base, height, hash } from './world.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), TILE = 8192;
// one merged mesh with colour, snow-taking and glow per vertex
class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; }
  add(g, m, col, kind = 0) { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, a = V(), nm = new T.Matrix3().getNormalMatrix(m); for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).applyMatrix4(m); this.p.push(a.x, a.y, a.z); a.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.n.push(a.x, a.y, a.z); this.c.push(...col); this.k.push(kind); } return this; }
  box(w, h, d, x, y, z, col, kind = 0, base0 = new T.Matrix4(), rot) { const m = new T.Matrix4().makeTranslation(x, y, z); if (rot) m.multiply(rot); return this.add(new T.BoxGeometry(w, h, d), base0.clone().multiply(m), col, kind); }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('col', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('kd', new T.Float32BufferAttribute(this.k, 1)); g.boundingSphere = new T.Sphere(V(), 1e5); return g; }
}
const PV = /* glsl */`in vec3 position,normal,col;in float kd;
#ifdef INST
in vec4 aP;
#endif
out vec3 P,Nn,C;out float K;void main(){vec3 q=position,n=normal;
#ifdef INST
 float c=cos(aP.w),s=sin(aP.w);q=vec3(c*q.x+s*q.z,q.y,-s*q.x+c*q.z)+aP.xyz;n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);
#endif
 P=q;Nn=n;C=col;K=kd;if(kd>2.5)P.xz+=normal.xz*0.+.16*sin(uT*6.+position.x*4.+position.z*3.)*vec2(.6,.8);gl_Position=projectionMatrix*viewMatrix*vec4(P,1);}`;
const PF = /* glsl */`in vec3 P,Nn,C;in float K;void main(){vec3 n=normalize(Nn);if(!gl_FrontFacing)n=-n;vec3 V=normalize(uCam-P);vec2 q=abs(n.y)>.6?P.xz:vec2(P.x+P.z,P.y*4.);float g=vnoise(q*vec2(1.6,6.));vec3 a=C*(K<.5?.65+.6*g:1.);
 float sn=K<.5?smoothstep(.45,.75,n.y+(g-.5)*.3):K<1.5?1.:0.;a=mix(a,vec3(.92,.95,.98),sn*(K<.5?.85:1.));float v=sunVis(P,n),nl=dot(n,uSun);vec3 c=a*(uSunC*v/PI*max(0.,(nl+.12*sn)/(1.+.12*sn))+ambient(n,.9));
 if(K>1.5&&K<2.5){vec3 R=reflect(-V,n);c=mix(c*.3+pano(normalize(vec3(R.x,abs(R.y)+.02,R.z)))*.35,vec3(2.6,1.35,.45)*(.10+.9*smoothstep(3.2,.6,uSunC.r)),.55);}O=vec4(atmos(c,P),1);}`;
const BIRD = [/* glsl */`in vec3 position;in vec4 aP;out vec3 P;void main(){float s=aP.w,t=uT*(.32+.1*fract(s*7.))+s*20.;float R=16.+26.*fract(s*13.);vec3 c=aP.xyz+vec3(cos(t)*R,6.*sin(t*.7+s*9.)+18.*fract(s*5.),sin(t*1.07)*R),f=normalize(vec3(-sin(t)*R,2.*cos(t*.7+s*9.),cos(t*1.07)*R)),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
 float fl=sin(uT*(7.+3.*fract(s*3.))+s*40.)*smoothstep(-.3,.4,sin(uT*.8+s*30.));vec3 q=position*.42;q.y+=abs(position.x)*(.12+.42*fl)*.42;P=c+r*q.x+u*q.y+f*q.z;gl_Position=projectionMatrix*viewMatrix*vec4(P,1);}`, /* glsl */`in vec3 P;void main(){O=vec4(atmos(vec3(.012)*(uSunC*.25+uHor*2.),P),1);}`];
const TV = /* glsl */`in vec3 position,normal;in vec4 aP;in vec4 aR;out vec3 P,Nn,Q;void main(){vec2 d=aP.xz-uCam.xz;vec2 o=8192.*round(d/8192.);float c=cos(aR.x),s=sin(aR.x);vec3 q=position*aP.w*vec3(aR.y,aR.z,aR.y),n=normal/vec3(aR.y,aR.z,aR.y);q.xz+=q.y*vec2(.12,.05)*(aR.w-.5)*2.;q=vec3(c*q.x-s*q.z,q.y,s*q.x+c*q.z);Nn=normalize(vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z));P=q+vec3(aP.x-o.x,aP.y,aP.z-o.y);Q=q+aP.xyz*.37;gl_Position=projectionMatrix*viewMatrix*vec4(P,1);}`;
export class Scenery {
  constructor(scene, shadow, drops, forest, rockFS) {
    this.solids = []; const add = (g, m, sh) => { const k = new T.Mesh(g, m); k.frustumCulled = false; if (!g.boundingSphere) g.boundingSphere = new T.Sphere(V(), 1e5); scene.add(k); if (sh) { const s = new T.Mesh(g, sh); s.frustumCulled = false; s.userData.wide = true; shadow.add(s); } return k; };
    const pm = (d = {}) => mat(PV, PF, {}, { world: true, side: T.DoubleSide, defines: d }), sm = (d = {}) => mat(PV, 'void main(){O=vec4(1);}', {}, { light: false, side: T.DoubleSide, defines: d });
    const B = new Build(), wood = [.20, .125, .075], dark = [.075, .05, .035], stone = [.22, .21, .20], red = [.55, .05, .03], steel = [.30, .32, .34];
    // ---- huts: the flattest shelves near each descent ----
    const hut = (x, z, a, s) => {
      let hi = -1e9, lo = 1e9; for (let i = 0; i < 9; i++) { const q = base(x + (i % 3 - 1) * 4 * s, z + ((i / 3 | 0) - 1) * 3 * s)[0]; hi = Math.max(hi, q); lo = Math.min(lo, q); } const y = lo + (hi - lo) * .42; const M = new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationY(a)).multiply(new T.Matrix4().makeScale(s, s, s)), b = (...q) => B.box(...q.slice(0, 8), M, q[8]);
      b(8.4, 6, 6.2, 0, -2.8, 0, stone, 0); for (let i = 0; i < 9; i++) { const Y = .35 + i * .33; for (const e of [-1, 1]) { b(8.5, .30, .30, 0, Y, e * 2.8, i % 2 ? wood : [.24, .155, .095], 0); b(.30, .30, 6.2, e * 3.95, Y, 0, i % 2 ? [.24, .155, .095] : wood, 0); } } b(7.8, 3, 5.4, 0, 1.6, 0, dark, 0);
      for (const e of [-1, 1]) { const r = new T.Matrix4().makeRotationX(e * .62); b(9.8, .16, 4.5, 0, 4.42, e * 1.72, dark, 0, r); b(9.9, .52, 4.45, 0, 4.76, e * 1.74, [1, 1, 1], 1, r); for (let i = -4; i <= 4; i++) b(.16, .16, 4.6, i * 1.12, 4.28, e * 1.72, dark, 0, r); }
      for (const e of [-1, 1]) for (let i = 0; i < 6; i++) b(.18, .32, 5.0 - i * .85, e * 3.95, 3.25 + i * .31, 0, wood, 0); // gables
      for (const [X, w] of [[-2.3, 1.15], [2.3, 1.15]]) { b(w + .25, 1.35, .10, X, 1.9, 2.98, [.75, .72, .66], 0); b(w, 1.1, .12, X, 1.9, 3.0, [1, .8, .5], 2); b(.07, 1.1, .16, X, 1.9, 3.0, dark, 0);  } b(1.1, 2.1, .14, 0, 1.25, 2.99, dark, 0); b(.9, .9, .12, 4.12, 1.9, 0, [1, .8, .5], 2, new T.Matrix4().makeRotationY(Math.PI / 2));
      b(.85, 2.6, .85, 2.2, 5.5, -1.3, stone, 0); b(.95, .25, .95, 2.2, 6.9, -1.3, [1, 1, 1], 1); b(4.6, .14, 1.7, 0, .18, 3.9, wood, 0); for (let i = 0; i < 26; i++) B.add(new T.CylinderGeometry(.13, .13, .9, 7), M.clone().multiply(new T.Matrix4().makeTranslation(-4.6 - (i % 2) * .02, .35 + (i / 7 | 0) * .25, -2.2 + (i % 7) * .27 + ((i / 7 | 0) % 2) * .13).multiply(new T.Matrix4().makeRotationZ(Math.PI / 2))), [.30, .20, .12], 0);
      this.solids.push([x, y, z, 4.6 * s, 6 * s, 'h']); this.huts.push(V(x, y, z));
    }; this.huts = [];
    const path = d => { const o = []; let X = d.x, Y = d.z, vx = d.dx, vy = d.dz; for (let i = 0; i < 420; i++) { const e = 22, gx = (base(X - e, Y)[0] - base(X + e, Y)[0]) / 44, gy = (base(X, Y - e)[0] - base(X, Y + e)[0]) / 44; vx = vx * .93 + gx * .35; vy = vy * .93 + gy * .35; const l = Math.hypot(vx, vy) || 1; X += vx / l * 5; Y += vy / l * 5; o.push([X, Y, vx / l, vy / l]); } return o; };
    drops.forEach((d, di) => { const p = path(d); for (const [f, t] of [[90, 330]]) { let b = null; for (let i = f; i < t; i += 2) for (const e of [-1, 1]) for (const w of [34, 52, 74]) { const [X, Z, a, c] = p[i], x = X - c * e * w, z = Z + a * e * w, s = Math.hypot(base(x + 6, z)[0] - base(x - 6, z)[0], base(x, z + 6)[0] - base(x, z - 6)[0]) / 12, h = base(x, z); if (h[1] < 1 || h[0] < 130) continue; if (!b || s < b[0]) b = [s, x, z, Math.atan2(X - x, Z - z)]; } if (b && b[0] < .60) hut(b[1], b[2], b[3], .62 + .12 * hash(di, f)); } });
    // ---- summit crosses and flag lines ----
    for (const d of drops) { let bx = d.x0, bz = d.z0, bh = 0; for (let i = -24; i <= 24; i += 3) for (let j = -24; j <= 24; j += 3) { const h = base(d.x0 + i, d.z0 + j)[0]; if (h > bh) { bh = h; bx = d.x0 + i; bz = d.z0 + j; } } const y = height(bx, bz); for (let i = 0; i < 9; i++) B.add(new T.IcosahedronGeometry(.62 - i * .055, 0), new T.Matrix4().makeTranslation(bx + .12 * Math.sin(i * 2.4), y + .15 + i * .42, bz + .12 * Math.cos(i * 2.4)).multiply(new T.Matrix4().makeRotationY(i * 1.3)).multiply(new T.Matrix4().makeScale(1.25, .62, 1)), stone); 
}
    add(B.geo(), pm(), sm());
    // ---- choughs ----
    const bg = new T.InstancedBufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute([0, 0, .55, .16, 0, .1, -.16, 0, .1, .1, 0, .28, 1.05, 0, .02, .1, 0, -.12, -.1, 0, .28, -.1, 0, -.12, -1.05, 0, .02, .12, 0, .1, .2, 0, -.55, -.2, 0, -.55, -.12, 0, .1, .12, 0, .1, -.2, 0, -.55], 3)); const bp = []; const flock = (x, z, k) => { for (let i = 0; i < 11; i++) bp.push(x, base(x, z)[0] + 14 + 10 * hash(k, 3), z, hash(i + k * 17, 8)); }; let fk = 0; for (const d of drops) { const p = path(d); for (const i of [8, 90, 210, 340]) flock(p[i][0], p[i][1], ++fk); } bg.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(bp), 4)); bg.instanceCount = bp.length / 4; add(bg, mat(BIRD[0], BIRD[1], {}, { side: T.DoubleSide }));
    // ---- rock towers along the crests ----
    const ico = new T.IcosahedronGeometry(1, 3), pa = ico.attributes.position, v = V(); for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); let k = 1.25; for (let c = 0; c < 13; c++) { const a = c * 2.399, y = -.5 + 1.25 * hash(c, 61), r = Math.sqrt(Math.max(.05, 1 - y * y)), q = v.x * Math.cos(a) * r + v.z * Math.sin(a) * r + v.y * y, o = .55 + .28 * hash(c, 62); if (q > .01) k = Math.min(k, o / q); } v.multiplyScalar(k); pa.setXYZ(i, v.x, v.y, v.z); } ico.computeVertexNormals(); const N = ico.attributes.normal; for (let i = 0; i < N.count; i++) { v.fromBufferAttribute(pa, i).normalize(); N.setXYZ(i, N.getX(i) * .8 + v.x * .2, N.getY(i) * .8 + v.y * .2, N.getZ(i) * .8 + v.z * .2); }
    const tg = new T.InstancedBufferGeometry(), a1 = [], a2 = []; tg.setAttribute('position', pa); tg.setAttribute('normal', N); const G = 260; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const c = TILE / G, x = (i + hash(i, j + 311)) * c, z = (j + hash(i + 311, j)) * c, h = base(x, z)[0]; if (h < 700) continue; const e = 34, crest = 4 * h - base(x + e, z)[0] - base(x - e, z)[0] - base(x, z + e)[0] - base(x, z - e)[0], sn = base(x, z)[1]; if (crest < 34 || sn > 4.5 || hash(i + 9, j + 77) > .42) continue; if (drops.some(d => Math.hypot(d.x - x, d.z - z) < 45 || Math.hypot(d.x0 - x, d.z0 - z) < 30)) continue; const s = 2.6 + 6.5 * hash(i + 5, j + 3) ** 2; if (forest.open(x, z, s * 1.1 + 3)) continue; const tall = 1.1 + 1.5 * hash(i, j + 99); a1.push(x, h - s * .25, z, s); a2.push(hash(j, i + 2) * 6.28, .75 + .5 * hash(i, j + 8), tall, hash(i + 1, j + 41)); forest.solid(x, h, z, s * .72, s * tall * .7); }
    tg.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(a1), 4)); tg.setAttribute('aR', new T.InstancedBufferAttribute(new Float32Array(a2), 4)); tg.instanceCount = this.towers = a1.length / 4; add(tg, mat(TV, rockFS, {}, { world: true }), mat(TV.replace('void main(){vec2 d=aP.xz-uCam.xz;', 'void main(){vec2 d=aP.xz-uCam.xz;{vec2 z=d-8192.*round(d/8192.);if(dot(z,z)>62500.){gl_Position=vec4(2,2,2,1);return;}}'), 'void main(){O=vec4(1);}', {}, { light: false }));
    for (const s of this.solids) forest.solid(...s.slice(0, 5));
  }
}
