// Snow-loaded spruces (mesh near, baked impostors far) and boulders. Also answers collision queries.
import * as T from '../vendor/three.module.min.js';
import { G, mat, rt } from './light.js';
import { base, hash, vnoise, height, forest as woods } from './world.js';
const TILE = 8192;
function treeGeo() {
  const p = [], n = [], u = [], ix = []; const R = i => hash(i, 77); let c = 0; const V = (x, y, z, a, b, d, s, t) => { p.push(x, y, z); n.push(a, b, d); u.push(s, t); return p.length / 3 - 1; };
  for (let j = 0; j < 7; j++) for (let i = 0; i <= 7; i++) { const a = i / 7 * 6.283, r = .2 * (1 - j / 6.3) + .012; V(Math.cos(a) * r, j * 1.62, Math.sin(a) * r, Math.cos(a), .1, Math.sin(a), i / 7 - 9, j * 1.62); if (j && i) { const k = p.length / 3 - 1; ix.push(k - 9, k - 1, k - 8, k - 8, k - 1, k); } }
  for (let l = 0; l < 25; l++) {
    const t = l / 24, y = .75 + 9.1 * Math.pow(t, .92), len = (2.15 * Math.pow(1 - t, .8) + .22), nb = Math.round(7 - 3 * t);
    for (let b = 0; b < nb; b++) {
      const a = (b + R(c++) * .7 + l * .47) / nb * 6.283, L = len * (.78 + .4 * R(c++)), dr = .30 + .26 * R(c++) - .5 * t, W = L * .36 + .08, ca = Math.cos(a), sa = Math.sin(a), rows = 4, st = p.length / 3;
      for (let i = 0; i <= rows; i++) {
        const s = i / rows, r = s * L, h = y - dr * L * s * s * 1.25 + .12 * s * L * t - .10 * L * s;
        for (let q = -1; q <= 1; q++) { const w = q * W * (.55 + .5 * Math.sin(s * 2.7)), dy = -Math.abs(q) * W * .42; const nx = ca * (.35 + dr * s) - sa * q * .55, nz = sa * (.35 + dr * s) + ca * q * .55, m = Math.hypot(nx, .85, nz); V(ca * r - sa * w, h + dy, sa * r + ca * w, nx / m, .85 / m, nz / m, q * .5 + .5, s); }
        if (i) for (let q = 0; q < 2; q++) { const k = st + (i - 1) * 3 + q; ix.push(k, k + 3, k + 1, k + 1, k + 3, k + 4); }
      }
    }
  }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
}
function needles() {
  const s = 256, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.lineCap = 'round'; let k = 0; const R = () => hash(k++, 5);
  const twig = (x, y, a, l, w) => { for (let i = 0; i < l; i += 2.2) { const X = x + Math.cos(a) * i, Y = y + Math.sin(a) * i; for (const sd of [-1, 1]) { const b = a + sd * (.65 + .4 * R()), q = (5 + 7 * R()) * w; const v = 40 + 90 * R() | 0; g.strokeStyle = `rgb(${v * .55 | 0},${v},${v * .6 | 0})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(b) * q, Y + Math.sin(b) * q); g.stroke(); } } g.strokeStyle = '#4a3a28'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); };
  for (let i = 0; i < 15; i++) { const y = s - 6 - i * 15.5, l = (105 * Math.sin((.18 + i / 15 * .8) * Math.PI) ** .7 + 14); for (const d of [-1, 1]) twig(s / 2, y, -Math.PI / 2 + d * (1.02 - i * .022), l * (.8 + .3 * R()), 1.05); }
  twig(s / 2, s, -Math.PI / 2, s - 14, 1.3); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}
const SHADE = /* glsl */`
vec3 treeLit(vec3 a,vec3 n,float sn,float ao,vec3 P,float dist){vec3 L=uSun;float v=sunVis(P,n);float nl=dot(n,L);vec3 V=normalize(uCam-P);
 float back=pow(max(dot(-V,L),0.),4.);vec3 alb=mix(a,vec3(.9,.93,.97),sn);float w=mix(max(nl,0.)+.12*max(0.,.3+nl),max(0.,(nl+.25)/1.25),sn);
 return alb*(uSunC*v/PI*(w+back*.35*(1.-sn*.5))*mix(.35,1.,ao)+ambient(n,ao));}`;
const VS_T = /* glsl */`in vec3 position,normal;in vec2 uv;in vec4 aP;in vec2 aR;out vec3 P,Nn;out vec2 U;out float vA,vY,vL;
void main(){float c=cos(aR.x),s=sin(aR.x);vec3 q=position*aP.w;q.xz*=aR.y>0.?aR.y:1.;vL=aP.y;float sw=position.y*position.y*.0009*sin(uT*1.3+aP.x+position.y*.3)*(1.+uFog*.3);q.x+=sw;q=vec3(c*q.x-s*q.z,q.y,s*q.x+c*q.z);P=q+aP.xyz;
 Nn=vec3(c*normal.x-s*normal.z,normal.y,s*normal.x+c*normal.z);U=uv;vY=position.y;vA=clamp(length(position.xz)/(.25+2.*pow(max(0.,1.-position.y/10.),.8)),0.,1.);gl_Position=projectionMatrix*viewMatrix*vec4(P,1);}`;
const FS_T = /* glsl */`in vec3 P,Nn;in vec2 U;in float vA,vY,vL;uniform sampler2D uTx;${SHADE}
#ifdef BAKE
layout(location=0) out vec4 O;layout(location=1) out vec4 O1;
#else
out vec4 O;
#endif
void main(){
#ifndef BAKE
 {vec3 e=uEye.xyz-uCam;float Lr=max(length(e),.01),t=dot(P-uCam,e/Lr),r=length(P-uCam-e/Lr*t),k=uEye.w>.5?max(smoothstep(1.0,2.6,r/max(.55,.4+t/Lr)),smoothstep(Lr-.5,Lr+.4,t)):1.;k*=smoothstep(1.4,3.8,length(P-uCam));if(k<.02+.96*ign(gl_FragCoord.xy))discard;} // branches never stand between the camera and the rider
#endif
 vec3 n=normalize(Nn);vec3 a;float al=1.,sn;float ns=vnoise(U*vec2(5.,7.)+floor(P.xz*.0)+vY*3.1);
 if(U.x<-1.){a=vec3(.07,.055,.045)*(.6+.8*vnoise(vec2(U.x*60.,U.y*9.)));sn=smoothstep(.6,.8,ns+n.x*.2)*.6;}
 else{vec4 t=texture(uTx,U);float fz=vnoise(U*vec2(38.,46.)+vY*7.),cov=smoothstep(.78,.18,abs(U.x-.5)*2.*(.6+.5*ns+.5*fz))*smoothstep(1.02,.74,U.y+ns*.12+fz*.16);
  float ld=smoothstep(850.,1750.,vL)*.30+.10;sn=smoothstep(.26-ld*.6,.50-ld*.6,cov*(.40+.62*ns+.28*fz)+ld*smoothstep(.95,.2,abs(U.x-.5)*2.));al=max(t.a,sn);a=t.rgb/max(t.a,.3);a=a*a*.42;a=mix(vec3(dot(a,vec3(.33))),a,.55)*vec3(.86,1.,.84);
  n=normalize(n+vec3(ns-.5,.2*sn,vnoise(U*9.+vY)-.5)*.9);if(!gl_FrontFacing){sn*=.35;n=-n;}}
 al=clamp((al-.42)/max(fwidth(al),1e-3)+.5,0.,1.);
#ifdef BAKE
 if(al<.5)discard;O=vec4(sqrt(mix(a,vec3(.9,.93,.97),sn)),1);O1=vec4(n*.5+.5,mix(.25,1.,vA));
#else
 if(al<.04)discard;O=vec4(atmos(treeLit(a,n,sn,mix(.3+.4*sn,1.,vA),P,0.),P),al);
#endif
}`;
const VS_I = /* glsl */`in vec2 position;in vec4 aP;in vec2 aR;out vec3 P;out vec2 U;out float F;out vec2 R;
void main(){vec2 d=aP.xz-uCam.xz;d-=8192.*round(d/8192.);float l=length(vec3(d.x,aP.y-uCam.y,d.y));F=l;R=aR;
 if(l<uNear||l>5200.){gl_Position=vec4(2,2,2,1);return;}
 vec2 e=normalize(d);float s=aP.w;vec3 q=vec3(uCam.x+d.x,aP.y,uCam.z+d.y)+vec3(-e.y,0,e.x)*position.x*s*2.9*(aR.y>0.?aR.y:1.)*sign(aR.x-3.14)+vec3(0,1,0)*(position.y*10.6-.1)*s;
 P=q;U=vec2(position.x*.5+.5,position.y);gl_Position=projectionMatrix*viewMatrix*vec4(q,1);}`;
const FS_I = /* glsl */`in vec3 P;in vec2 U;in float F;in vec2 R;uniform sampler2D uA,uB;${SHADE}
void main(){vec4 a=texture(uA,U);if(a.a<.02)discard;vec4 b=texture(uB,U);vec3 n=b.xyz/max(b.w>0.?1.:1.,.001)*2.-1.;vec3 v=normalize(vec3(P.x-uCam.x,0,P.z-uCam.z)),r=vec3(-v.z,0,v.x)*sign(R.x-3.14);
 vec3 N=normalize(r*n.x+vec3(0,1,0)*max(n.y,.05)-v*max(n.z,.0)-v*.15);float al=clamp((a.a-.3)*2.5,0.,1.)*smoothstep(uNear,uNear+18.,F);vec3 al0=a.rgb/a.a;al0*=al0;float sn=smoothstep(.25,.7,al0.g);float ld=smoothstep(850.,1750.,P.y)*.62+.12;al0=mix(al0,vec3(.86,.90,.95),ld*smoothstep(.08,.5,N.y+n.x*.2));sn=max(sn,ld);
 O=vec4(atmos(treeLit(al0,N,sn,mix(b.w,1.,.2),P,1.),P),al);}`;
const VS_R = /* glsl */`in vec3 position,normal;in vec4 aP;in vec2 aR;out vec3 P,Nn,Q;
void main(){float c=cos(aR.x),s=sin(aR.x);vec3 q=position*vec3(1.+aR.y*.5,1.-aR.y*.25,1.),n=normal;q=vec3(c*q.x-s*q.z,q.y,s*q.x+c*q.z)*aP.w;Nn=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z);P=q+aP.xyz;Q=position*aP.w+aP.xyz*.37;gl_Position=projectionMatrix*viewMatrix*vec4(P,1);}`;
export const FS_R = /* glsl */`in vec3 P,Nn,Q;uniform sampler2D uRock;
void main(){vec3 n=normalize(Nn),a=pow(abs(n),vec3(4));a/=a.x+a.y+a.z;vec3 q=Q*.3;vec3 t=texture(uRock,q.zy).xyz*a.x+texture(uRock,q.xz).xyz*a.y+texture(uRock,q.xy).xyz*a.z;
 vec3 r=normalize(n+(t.xyx*2.-1.)*.8);float sn=smoothstep(.42,.62,n.y+(t.z-.5)*.35+(vnoise(Q.xz*1.7)-.5)*.3);r=normalize(mix(r,n,sn));vec3 al=mix(mix(vec3(.08),vec3(.22,.195,.175),t.z),vec3(.92,.95,.98),sn);
 float v=sunVis(P,r),nl=dot(r,uSun);O=vec4(atmos(al*(uSunC*v/PI*max(0.,(nl+.15*sn)/(1.+.15*sn))+ambient(r,mix(.4+.5*t.z,1.,sn))),P),1);}`;
export class Forest {
  constructor(r, scene, shadow, q, lines = []) {
    const open = new Set(), oc = (x, z) => (Math.floor(((z % TILE) + TILE) % TILE / 4) * 2048 + Math.floor(((x % TILE) + TILE) % TILE / 4)); for (const l of lines) l.forEach((p, i) => { const w = l.length > 9 ? 5.4 + 4 * vnoise(i / 14, 3) : 4; for (let a = -w; a <= w; a += 3) for (let b = -w; b <= w; b += 3) if (a * a + b * b <= w * w) open.add(oc(p[0] + a, p[1] + b)); }); this.open = (x, z, r) => { for (let a = -r; a <= r; a += 3) for (let b = -r; b <= r; b += 3) if (open.has(oc(x + a, z + b))) return true; return false; }; // glades along the lines
    this.range = q.trees; const cells = this.cells = new Map(), far = [], st = 11.5, n = Math.floor(TILE / st);
    this.key = (i, j) => (((j % 64) + 64) % 64) * 64 + ((i % 64) + 64) % 64;
    const put = (kind, x, y, z, s, a, b) => { const k = this.key(Math.floor(x / 128), Math.floor(z / 128)); let c = cells.get(k); if (!c) cells.set(k, c = { t: [], r: [] }); c[kind].push([x, y, z, s, a, b]); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i + .1 + .8 * hash(i, j + 5000)) * st, z = (j + .1 + .8 * hash(i + 5000, j)) * st, b = base(x, z), h = b[0], sn = b[1]; if (h > 1900) continue;
      const den = woods(x, z, h); if (den < .02 + .20 * hash(i, j) || open.has(oc(x, z))) continue;
      const g = Math.hypot(base(x + 5, z)[0] - base(x - 5, z)[0], base(x, z + 5)[0] - base(x, z - 5)[0]) / 10; if (g > .98 || sn < .7) continue;
      const kid = hash(i + 40, j + 9) < .2 ? .38 : 1, s = (.8 + .85 * hash(i + 9, j + 9) ** 1.4) * (1 - .38 * Math.max(0, (h - 900) / 1000)) * 1.35 * kid, a = hash(i, j + 71) * 6.283; const slim = .55 + .5 * hash(i + 3, j + 60); far.push([x, h - .2, z, s, a, slim]); put('t', x, h - .25, z, s, a, slim);
    }
    for (let j = 0; j < 220; j++) for (let i = 0; i < 220; i++) {
      if (hash(i + 31, j + 77) > .34) continue; const c = TILE / 220, x = (i + hash(i, j + 1)) * c, z = (j + hash(i + 1, j)) * c, b = base(x, z); if (b[1] < 1.2 || b[0] < 120 || this.open(x, z, 3)) continue;
      const s = .8 + 2.6 * hash(i + 3, j + 8) ** 2; put('r', x, height(x, z) + s * .05, z, s, hash(j, i) * 6.283, hash(i, j + 44));
    }
    this.count = far.length;
    const inst = (g, cap) => { g.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('aR', new T.InstancedBufferAttribute(new Float32Array(cap * 2), 2).setUsage(T.DynamicDrawUsage)); g.instanceCount = 0; return g; };
    this.tg = inst(treeGeo(), 1100); const tx = { value: needles() };
    // impostor: bake albedo+normal of the real tree
    const mrt = new T.WebGLRenderTarget(256, 512, { count: 2, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 }), bm = mat(VS_T, FS_T, { uTx: tx }, { side: T.DoubleSide, raw: true, defines: { BAKE: 1 }, world: true });
    const bs = new T.Scene(), bmesh = new T.Mesh(this.tg, bm); bmesh.frustumCulled = false; bs.add(bmesh); this.tg.attributes.aP.setXYZW(0, 0, 0, 0, 1); this.tg.instanceCount = 1;
    const cam = new T.OrthographicCamera(-2.9, 2.9, 10.5, -.1, .1, 40); cam.position.set(0, 0, 20); cam.updateMatrixWorld(); r.setRenderTarget(mrt); r.setClearColor(0, 0); r.clear(); r.render(bs, cam); r.setRenderTarget(null);
    const opt = { side: T.DoubleSide, world: true, mat: { alphaToCoverage: true } };
    this.trees = new T.Mesh(this.tg, mat(VS_T, FS_T, { uTx: tx }, { ...opt, raw: true })); this.trees.frustumCulled = false; scene.add(this.trees);
    const ig = new T.InstancedBufferGeometry(); ig.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 1, 0, -1, 1, 1, 1], 2)); ig.setIndex([0, 1, 2, 2, 1, 3]);
    const A = new Float32Array(far.length * 4), B = new Float32Array(far.length * 2); far.forEach((t, i) => { A.set(t.slice(0, 4), i * 4); B[i * 2] = t[4]; B[i * 2 + 1] = t[5]; }); ig.setAttribute('aP', new T.InstancedBufferAttribute(A, 4)); ig.setAttribute('aR', new T.InstancedBufferAttribute(B, 2)); ig.instanceCount = far.length;
    const im = mat('uniform float uNear;' + VS_I, 'uniform float uNear;' + FS_I, { uA: { value: mrt.textures[0] }, uB: { value: mrt.textures[1] }, uNear: { value: this.range - 24 } }, { side: T.DoubleSide, mat: { alphaToCoverage: true } });
    const imp = new T.Mesh(ig, im); imp.frustumCulled = false; scene.add(imp);
    // boulders
    let ico = new T.IcosahedronGeometry(1, 9); const pa = ico.attributes.position; const v = new T.Vector3();
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); let k = 1; for (let c = 0; c < 9; c++) { const d = new T.Vector3(hash(c, 1) - .5, hash(c, 2) - .5, hash(c, 3) - .5).normalize(), o = .62 + .3 * hash(c, 4), q = v.dot(d); if (q > o) k = Math.min(k, o / q); } v.multiplyScalar(k * (.985 + .03 * vnoise(v.x * 4 + 9, v.y * 4 + v.z * 3))); pa.setXYZ(i, v.x, v.y * .85, v.z); }
    ico.deleteAttribute('uv'); ico.computeVertexNormals(); { const N = ico.attributes.normal; for (let i = 0; i < N.count; i++) { const q = v.fromBufferAttribute(pa, i).normalize(), a = .4; N.setXYZ(i, N.getX(i) * (1 - a) + q.x * a, N.getY(i) * (1 - a) + q.y * a, N.getZ(i) * (1 - a) + q.z * a); } } // facet normals suit fractured rock
    const rg = new T.InstancedBufferGeometry(); rg.setAttribute('position', pa); rg.setAttribute('normal', ico.attributes.normal); this.rg = inst(rg, 400);
    this.rocks = new T.Mesh(this.rg, mat(VS_R, FS_R, {}, { world: true })); this.rocks.frustumCulled = false; scene.add(this.rocks);
    const dt = mat(VS_T, `in vec2 U;in float vY;uniform sampler2D uTx;void main(){if(U.x>-1.&&texture(uTx,U).a<.35&&abs(U.x-.5)>.22)discard;O=vec4(1);}`, { uTx: tx }, { side: T.DoubleSide, light: false }), dr = mat(VS_R, `void main(){O=vec4(1);}`, {}, { light: false });
    for (const [g, m] of [[this.tg, dt], [this.rg, dr]]) { const k = new T.Mesh(g, m); k.frustumCulled = false; k.userData.wide = true; shadow.add(k); }
    this.lx = 1e9; this.lz = 1e9; this.near = [];
  }
  update(x, z) {
    if (Math.hypot(x - this.lx, z - this.lz) < 6) return; this.lx = x; this.lz = z; let a = 0, b = 0; const R = this.range, tp = this.tg.attributes, rp = this.rg.attributes; this.near.length = 0;
    const c0 = Math.floor((x - 260) / 128), c1 = Math.floor((x + 260) / 128), d0 = Math.floor((z - 260) / 128), d1 = Math.floor((z + 260) / 128);
    for (let j = d0; j <= d1; j++) for (let i = c0; i <= c1; i++) {
      const c = this.cells.get(this.key(i, j)); if (!c) continue; const ox = Math.floor(i / 64) * TILE, oz = Math.floor(j / 64) * TILE;
      for (const t of c.t) { const X = t[0] + ox, Z = t[2] + oz, d = Math.hypot(X - x, Z - z); if (d < R && a < 1100) { tp.aP.setXYZW(a, X, t[1], Z, t[3]); tp.aR.setXY(a++, t[4], t[5]); if (d < 30) this.near.push([X, t[1], Z, .28 * t[3], 9.5 * t[3], 't']); } }
      for (const t of c.s || []) { const X = t[0] + ox, Z = t[2] + oz; if (Math.hypot(X - x, Z - z) < 40) this.near.push([X, t[1], Z, t[3], t[4], 's']); }
      for (const t of c.r) { const X = t[0] + ox, Z = t[2] + oz, d = Math.hypot(X - x, Z - z); if (d < 250 && b < 400) { rp.aP.setXYZW(b, X, t[1], Z, t[3]); rp.aR.setXY(b++, t[4], t[5]); if (d < 30) this.near.push([X, t[1], Z, .85 * t[3], .7 * t[3], 'r']); } }
    }
    this.tg.instanceCount = a; this.rg.instanceCount = b; for (const p of [tp, rp]) { p.aP.needsUpdate = p.aR.needsUpdate = true; }
  }
  solid(x, y, z, r, h) { x = ((x % TILE) + TILE) % TILE; z = ((z % TILE) + TILE) % TILE; const k = this.key(Math.floor(x / 128), Math.floor(z / 128)); let c = this.cells.get(k); if (!c) this.cells.set(k, c = { t: [], r: [] }); (c.s ||= []).push([x, y, z, r, h]); }
  hit(p) { for (const o of this.near) if (Math.hypot(p.x - o[0], p.z - o[2]) < o[3] + .25 && p.y < o[1] + o[4] && p.y > o[1] - 2) return o; return null; }
}
