// Post pipeline: HDR scene -> ambient occlusion -> depth of field -> bloom -> filmic grade.
import * as THREE from 'three';
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vUv;' + fs, uniforms: u, depthTest: false, depthWrite: false });
const U = v => ({ value: v }), HF = { type: THREE.HalfFloatType, depthBuffer: false };
export class FX {
  constructor(r, q) {
    this.r = r; this.q = q; this.tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))); this.tri.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.tri); this.c = new THREE.Camera(); this.focus = 6; this.dof = 0; this.flash = 0; this.time = 0;
    const LZ = 'uniform vec2 nf;float lz(float d){float z=d*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}';
    this.mAO = mat(`uniform sampler2D tD;uniform vec2 px,pr;uniform float uT;${LZ}vec3 vp(vec2 u){float z=lz(texture2D(tD,u).r);return vec3((u*2.-1.)*pr*z,z);}
      float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      void main(){vec3 p=vp(vUv);if(p.z>40.){gl_FragColor=vec4(1.);return;}vec3 dx=dFdx(p),dy=dFdy(p);vec3 n=normalize(cross(dy,dx));if(n.z>0.)n=-n;float o=0.;float a=h(gl_FragCoord.xy)*6.283;float R=.34/p.z/pr.y*.5;for(int i=0;i<14;i++){float t=(float(i)+.5)/14.;float an=a+float(i)*2.399;vec2 of=vec2(cos(an),sin(an))*R*sqrt(t)*vec2(pr.y/pr.x,1.);vec3 q=vp(vUv+of)-p;float d=length(q)+1e-4;o+=max(0.,dot(q/d,n)-.12)*smoothstep(.6,.1,d);}gl_FragColor=vec4(clamp(1.-o/14.*2.3,0.,1.));}`, { tD: U(), px: U(new THREE.Vector2()), pr: U(new THREE.Vector2()), nf: U(new THREE.Vector2()), uT: U(0) });
    this.mBl = mat(`uniform sampler2D t,tD;uniform vec2 d;${LZ}void main(){float z=lz(texture2D(tD,vUv).r),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 u=vUv+d*float(i);float k=exp(-abs(lz(texture2D(tD,u).r)-z)*6.)*exp(-float(i*i)*.12);s+=texture2D(t,u).r*k;w+=k;}gl_FragColor=vec4(s/w);}`, { t: U(), tD: U(), d: U(new THREE.Vector2()), nf: this.mAO.uniforms.nf });
    // depth of field is gathered at half size and only blended in where a pixel is out of focus, so the subject keeps every pixel
    const COC = 'uniform float fo,ap;float coc(float z){return clamp((abs(z-fo)/z-.03)*ap,0.,1.);}';
    this.mHalf = mat(`uniform sampler2D t,tD;uniform vec2 px;${LZ}${COC}void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*px;c+=min(texture2D(t,vUv+o).rgb,vec3(10.));}gl_FragColor=vec4(c*.25,coc(lz(texture2D(tD,vUv).r)));}`, { t: U(), tD: U(), px: U(new THREE.Vector2()), fo: U(6), ap: U(0), nf: this.mAO.uniforms.nf });
    this.mBok = mat(`uniform sampler2D t;uniform vec2 px;void main(){vec4 c=texture2D(t,vUv);vec3 s=c.rgb*(c.a+.02);float w=c.a+.02,rad=max(c.a,.08);for(int i=1;i<TAPS;i++){float q=sqrt(float(i)/float(TAPS)),an=float(i)*2.39996;vec4 v=texture2D(t,vUv+vec2(cos(an),sin(an))*q*px*rad);float k=smoothstep(q*rad-.22,q*rad+.08,v.a)+.0005;s+=v.rgb*k;w+=k;}gl_FragColor=vec4(s/w,c.a);}`, { t: U(), px: U(new THREE.Vector2()) });
    this.mMix = mat(`uniform sampler2D t,tA,tD,tBk;uniform float ao;${LZ}${COC}void main(){vec3 c=texture2D(t,vUv).rgb;if(ap>.001){float k=smoothstep(.03,.16,coc(lz(texture2D(tD,vUv).r)));if(k>0.)c=mix(c,texture2D(tBk,vUv).rgb,k);}gl_FragColor=vec4(c*mix(1.,texture2D(tA,vUv).r,ao),1.);}`, { t: U(), tA: U(), tD: U(), tBk: U(), fo: U(6), ap: U(0), ao: U(1), nf: this.mAO.uniforms.nf });
    this.mBok.defines = { TAPS: q.taps || 34 }; this.mDn = mat(`uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=texture2D(t,vUv).rgb*4.;for(int x=-1;x<=1;x+=2)for(int y=-1;y<=1;y+=2)c+=texture2D(t,vUv+px*vec2(x,y)).rgb;c/=8.;if(th>0.){c=min(c,vec3(20.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.7,th*2.2,l);}gl_FragColor=vec4(c,1.);}`, { t: U(), px: U(new THREE.Vector2()), th: U(0) });
    this.mUp = mat(`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)c+=texture2D(t,vUv+px*vec2(x,y)).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(texture2D(b,vUv).rgb+c/16.*.92,1.);}`, { t: U(), b: U(), px: U(new THREE.Vector2()) });
    this.mOut = mat(`uniform sampler2D t,tB;uniform vec2 px;uniform float uT,ex,fl,lbx,vig,sh;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
      vec3 T(vec2 u){vec3 c=texture2D(t,u).rgb;return c/(1.+max(c.r,max(c.g,c.b)));}
      void main(){vec2 d=vUv-.5;float r2=dot(d,d);
      vec3 c=T(vUv),n=T(vUv+vec2(0.,px.y)),s=T(vUv-vec2(0.,px.y)),e=T(vUv+vec2(px.x,0.)),w=T(vUv-vec2(px.x,0.));vec3 lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));c=clamp(c+(c*4.-n-s-e-w)*sh,lo*.92,hi*1.04);c=c/max(1.-max(c.r,max(c.g,c.b)),.02);
      c+=texture2D(tB,vUv).rgb*vec3(.040,.043,.050);c*=ex;c+=fl;c=aces(c);
      float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.16);
      c=mix(c*vec3(.80,.98,1.20),c*vec3(1.07,1.,.90),smoothstep(.02,.45,l)); // teal shadows, warm highlights
      c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.30);c*=1.-vig*smoothstep(.10,.60,r2);c+=(h(vUv*vec2(1920.,1080.)+fract(uT)*61.)-.5)*.012;if(abs(d.y)>.5-lbx)c=vec3(0.);gl_FragColor=vec4(c,1.);}`, { t: U(), tB: U(), px: U(new THREE.Vector2()), uT: U(0), ex: U(1), fl: U(0), lbx: U(0), vig: U(.62), sh: U(.22) });
    this.exposure = 1; this.lbx = 0; this.size(4, 4);
  }
  size(w, h) { if (this.w === w && this.h === h) return; this.w = w; this.h = h; for (const t of [this.rt, this.ao, this.ao2, this.mix, this.rf, this.dh, this.db, ...(this.bl || [])]) t?.dispose(); const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.q.msaa, depthTexture: dt }); const hw = w >> 1, hh = h >> 1; this.ao = new THREE.WebGLRenderTarget(hw, hh, HF); this.ao2 = new THREE.WebGLRenderTarget(hw, hh, HF); this.mix = new THREE.WebGLRenderTarget(w, h, HF); this.dh = new THREE.WebGLRenderTarget(hw, hh, HF); this.db = new THREE.WebGLRenderTarget(hw, hh, HF); this.rf = new THREE.WebGLRenderTarget(Math.max(4, hw), Math.max(4, hh), { type: THREE.HalfFloatType }); this.bl = []; let a = hw, b = hh; for (let i = 0; i < 6; i++) { this.bl.push(new THREE.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), HF)); this.bl.push(new THREE.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), HF)); a >>= 1; b >>= 1; } }
  pass(m, rt) { this.tri.material = m; this.r.setRenderTarget(rt); this.r.render(this.s, this.c); }
  render(scene, cam, arena, dt) {
    const { r, q } = this; this.time += dt; r.shadowMap.needsUpdate = true; if (q.reflect && arena) arena.reflect(r, scene, cam, this.rf); r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam);
    const D = this.rt.depthTexture, th = Math.tan(cam.fov * Math.PI / 360); this.mAO.uniforms.nf.value.set(cam.near, cam.far); this.mAO.uniforms.pr.value.set(th * cam.aspect, th); if (q.ao) { this.mAO.uniforms.tD.value = D; this.pass(this.mAO, this.ao); const b = this.mBl.uniforms; b.tD.value = D; b.t.value = this.ao.texture; b.d.value.set(1.4 / this.ao.width, 0); this.pass(this.mBl, this.ao2); b.t.value = this.ao2.texture; b.d.value.set(0, 1.4 / this.ao.height); this.pass(this.mBl, this.ao); }
    const m = this.mMix.uniforms, ap = q.dof ? this.dof * 1.5 : 0; if (ap > .001) { const hu = this.mHalf.uniforms; hu.t.value = this.rt.texture; hu.tD.value = D; hu.px.value.set(1 / this.w, 1 / this.h); hu.fo.value = this.focus; hu.ap.value = ap; this.pass(this.mHalf, this.dh); this.mBok.uniforms.t.value = this.dh.texture; this.mBok.uniforms.px.value.set(this.h / this.w * .021, .021); this.pass(this.mBok, this.db); }
    m.t.value = this.rt.texture; m.tA.value = this.ao.texture; m.tD.value = D; m.tBk.value = this.db.texture; m.ao.value = q.ao ? .9 : 0; m.fo.value = this.focus; m.ap.value = ap; this.pass(this.mMix, this.mix);
    let src = this.mix; for (let i = 0; i < 6; i++) { const t = this.bl[i * 2]; this.mDn.uniforms.t.value = src.texture; this.mDn.uniforms.px.value.set(1 / src.width, 1 / src.height); this.mDn.uniforms.th.value = i ? 0 : 1.15; this.pass(this.mDn, t); src = t; } for (let i = 4; i >= 0; i--) { const t = this.bl[i * 2 + 1]; const u = this.mUp.uniforms; u.t.value = src.texture; u.b.value = this.bl[i * 2].texture; u.px.value.set(1 / src.width, 1 / src.height); this.pass(this.mUp, t); src = t; }
    const o = this.mOut.uniforms; o.t.value = this.mix.texture; o.px.value.set(1 / this.w, 1 / this.h); o.tB.value = src.texture; o.uT.value = this.time; o.ex.value = this.exposure; o.fl.value = this.flash; o.lbx.value = this.lbx; this.pass(this.mOut, null);
  }
}
// px: device-pixel ratio cap, mp: megapixel budget, min: lowest dynamic resolution allowed
export const QUALITY = {
  low: { label: 'Low', px: 1, mp: 1.1, min: .8, msaa: 0, ao: false, dof: false, reflect: false, shadow: 1024, shadow2: 0, crowd: .5 },
  medium: { label: 'Medium', px: 1.5, mp: 2.4, min: .8, taps: 16, msaa: 4, ao: true, dof: true, reflect: true, shadow: 2048, shadow2: 0, crowd: .8 },
  high: { label: 'High', px: 2, mp: 3.8, min: .85, taps: 24, msaa: 4, ao: true, dof: true, reflect: true, shadow: 2048, shadow2: 2048, crowd: .92 },
  ultra: { label: 'Ultra', px: 2, mp: 8.5, min: 1, taps: 36, msaa: 4, ao: true, dof: true, reflect: true, shadow: 4096, shadow2: 2048, crowd: .96 },
};
