// Clipmap terrain, snow and rock shading, and the carved-track simulation.
import * as T from '../vendor/three.module.min.js';
import { G, mat, FSQ, pass, rt } from './light.js';
import { hash } from './world.js';

const ph = (i, j, p, s) => hash(((i % p) + p) % p + s * 131, ((j % p) + p) % p + s * 57);
function pn(x, y, p, s) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = ph(i, j, p, s), b = ph(i + 1, j, p, s), c = ph(i, j + 1, p, s), d = ph(i + 1, j + 1, p, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function normalTex(n, f, k, aniso) {
  const h = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = f(x / n, y / n);
  const d = new Uint8Array(n * n * 4), m = n - 1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = (h[y * n + ((x + 1) & m)] - h[y * n + ((x - 1) & m)]) * k, b = (h[((y + 1) & m) * n + x] - h[((y - 1) & m) * n + x]) * k, i = (y * n + x) * 4;
    d[i] = Math.max(0, Math.min(255, 127.5 - a * 127)); d[i + 1] = Math.max(0, Math.min(255, 127.5 - b * 127)); d[i + 2] = Math.max(0, Math.min(255, h[y * n + x] * 255)); d[i + 3] = 255;
  }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
export function makeTextures(an) {
  // wind-worked snow: soft lumps, asymmetrical ripples, grain
  // settled powder: soft billows, small hollows, felted grain
  G.uMicro.value = normalTex(512, (x, y) => {
    const wx = x + .05 * pn(x * 4, y * 4, 4, 1), wy = y + .05 * pn(x * 4, y * 4, 4, 2), bl = (f, s) => 1 - Math.abs(2 * pn(wx * f, wy * f, 1e5, s) - 1);
    const P = (f, s) => pn(x * f, y * f, f, s);
    return .30 * P(5, 3) + .22 * P(11, 4) ** 1.4 + .17 * P(23, 5) + .13 * P(47, 6) + .10 * P(96, 7) + .08 * P(200, 8);
  }, 7, an);
  G.uRock.value = normalTex(512, (x, y) => {
    const wx = x + .06 * pn(x * 4, y * 4, 4, 11), wy = y + .06 * pn(x * 4, y * 4, 4, 12); let v = 0;
    for (const [f, a] of [[5, .5], [13, .3]]) { const X = wx * f, Y = wy * f * 1; let d1 = 9, d2 = 9, id = 0; const i = Math.floor(X), j = Math.floor(Y); for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const q = ph(i + c, j + b, f, 13), e = (Math.hypot(i + c + .15 + .7 * q - X, j + b + .15 + .7 * ph(i + c, j + b, f, 14) - Y)); if (e < d1) { d2 = d1; d1 = e; id = q; } else if (e < d2) d2 = e; } v += a * (Math.min(1, (d2 - d1) * 5) * .5 + .5 * id); }
    return v * .75 + .16 * pn(x * 40, y * 40, 40, 15) + .1 * pn(x * 128, y * 128, 128, 16);
  }, 5, an);
}
/* ---------- tracks: two wrapping height maps that follow the rider ---------- */
const STAMP = /* glsl */`in vec2 uv;uniform sampler2D uPrev;uniform vec2 uC,uCp;uniform float uSz;uniform vec4 uSeg[6];uniform vec4 uPar[6];uniform int uNS;
void main(){vec2 w=uC+(fract(uv-uC/uSz+.5)-.5)*uSz;vec2 a=abs(w-uCp);vec4 v=max(a.x,a.y)>uSz*.5?vec4(0):texelFetch(uPrev,ivec2(gl_FragCoord.xy),0);
 for(int i=0;i<uNS;i++){vec2 p=uSeg[i].xy,q=uSeg[i].zw-p;float t=clamp(dot(w-p,q)/max(dot(q,q),1e-6),0.,1.),d=length(w-p-q*t),r=uPar[i].x;
  if(d>r*3.5)continue;float n=vnoise(w*4.5)*.55+vnoise(w*10.)*.45;float x=d/r*(.82+.36*n);
  float c=uPar[i].y*(1.-smoothstep(.45,1.25,x));float s=dot(w-p,vec2(-q.y,q.x))*uPar[i].w;float b=uPar[i].z*exp(-pow((x-1.75)/.62,2.))*(.35+1.3*n)*(s>0.?1.5:.6);
  v.r=max(v.r*(1.-.0*b),c);v.g=max(v.g*(1.-smoothstep(1.2,.6,x)),b);v.b=max(v.b,smoothstep(2.6,.4,x));}
 O=v;}`;
export class Tracks {
  constructor(r, size, res) {
    const o = { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping }; this.r = r; this.size = size; this.a = rt(res, res, o); this.b = rt(res, res, o); this.seg = [];
    this.m = mat(FSQ, STAMP, { uPrev: { value: null }, uC: { value: new T.Vector2() }, uCp: { value: new T.Vector2(1e6, 0) }, uSz: { value: size }, uNS: { value: 0 }, uSeg: { value: Array.from({ length: 6 }, () => new T.Vector4()) }, uPar: { value: Array.from({ length: 6 }, () => new T.Vector4()) } }, { world: true, light: false });
    this.tex = { value: this.a.texture }; this.par = { value: new T.Vector4(0, 0, size, 0) }; this.last = new T.Vector2(1e6, 1e6);
  }
  add(x0, y0, x1, y1, r, depth, berm, side) { if (this.seg.length < 6) this.seg.push([x0, y0, x1, y1, r, depth, berm, side]); }
  update(x, y) {
    if (!this.seg.length && this.last.distanceTo({ x, y }) < this.size * .02) return;
    const u = this.m.uniforms; u.uPrev.value = this.a.texture; u.uC.value.set(x, y); u.uCp.value.copy(this.last); u.uNS.value = this.seg.length;
    this.seg.forEach((s, i) => { u.uSeg.value[i].set(s[0], s[1], s[2], s[3]); u.uPar.value[i].set(s[4], s[5], s[6], s[7]); });
    pass(this.r, this.m, this.b);[this.a, this.b] = [this.b, this.a]; this.tex.value = this.a.texture; this.par.value.set(x, y, this.size, 1); this.last.set(x, y); this.seg.length = 0;
  }
}
/* ---------- clipmap ---------- */
const TRK = /* glsl */`uniform sampler2D uTr;uniform vec4 uTrP;uniform sampler2D uTf;uniform vec4 uTfP;
float trackFade(vec2 p,vec4 q){vec2 a=abs(p-q.xy)/q.z;return q.w*(1.-smoothstep(.42,.49,max(a.x,a.y)));}
// cubic lookup, so grooves have round walls instead of steps
vec4 trk(vec2 p){float n=float(textureSize(uTr,0).x);vec2 q=p/uTrP.z*n-.5,i=floor(q),f=q-i,g=1.-f;vec2 w0=g*g*g/6.,w1=(3.*f*f*f-6.*f*f+4.)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3,a=w0+w1,b=w2+w3,A=(i-.5+w1/a)/n,B=(i+1.5+w3/b)/n;
 return a.y*(a.x*textureLod(uTr,A,0.)+b.x*textureLod(uTr,vec2(B.x,A.y),0.))+b.y*(a.x*textureLod(uTr,vec2(A.x,B.y),0.)+b.x*textureLod(uTr,B,0.));}
float trackH(vec2 p){float f=trackFade(p,uTrP);if(f<=0.)return 0.;vec4 t=trk(p);return f*(t.g-t.r);}`;
const VS = /* glsl */`in vec2 position;uniform vec3 uL;uniform float uN2;out vec3 P;out vec2 X;${TRK}
void main(){vec2 w=uL.xy+position*uL.z;vec2 a=abs(w-uCam.xz)/(uN2*uL.z);float k=clamp((max(a.x,a.y)-.68)/.22,0.,1.);
 w-=mod(position,2.)*uL.z*k;vec2 b=baseH(w);float d=length(vec3(w.x,b.x,w.y)-uCam),h=b.x;
 if(d<620.)h+=detailH(w,b.y)*(1.-smoothstep(380.,600.,d));if(uL.z<.7)h+=trackH(w)*(1.-smoothstep(.3,.7,uL.z));
 P=vec3(w.x,h,w.y);X=w;gl_Position=projectionMatrix*viewMatrix*vec4(P,1);}`;
const FS = /* glsl */`in vec3 P;in vec2 X;uniform sampler2D uMicro,uRock;${TRK}
vec3 rnm(vec2 a){return vec3(a.x,0.,a.y);}
vec2 mic(vec2 p){return texture(uMicro,p).xy*2.-1.;}
float glint(vec2 p,vec3 n,vec3 h,float px){float o=0.;float l=max(0.,log2(px*95.)),fl=floor(l);
 for(int k=0;k<2;k++){float s=95./exp2(fl+float(k));vec2 q=p*s;ivec2 c=ivec2(floor(q));vec2 f=q-floor(q);
  float a=hash(c),b=hash(c+ivec2(311,17)),e=hash(c+ivec2(7,933));vec3 m=normalize(n+vec3(a-.5,(e-.5)*.5,b-.5)*1.5);
  float r=length(f-.25-.5*vec2(b,e));float g=pow(max(dot(m,h),0.),1400.)*smoothstep(.34,.08,r);o+=g*(k==0?1.-(l-fl):l-fl);}return o;}
// little snowballs and crumbs that rolled out of the surface; xy = slope, z = occlusion
vec3 crumbs(vec2 p,float s,float den){vec2 q=p*s;ivec2 c=ivec2(floor(q));float h=hash(c+ivec2(41,7));if(h>den)return vec3(0);float b=hash(c+ivec2(5,83)),r=.12+.26*b*b;vec2 o=.4+.2*vec2(hash(c+ivec2(9,2)),b),d=q-vec2(c)-o;d*=1.+.35*(vec2(h/den,b)-.5);float l=length(d)/r;
 return l<1.?vec3(d/r*1.5/sqrt(max(.12,1.-l*l*.9)),0.):vec3(0,0,.55*exp(-(l-1.)*5.));}
// sastrugi: wind-cut ridges with a steep lee side, in patches
float ridge(vec2 p){vec2 q=vec2(.80*p.x+.60*p.y,-.60*p.x+.80*p.y);float x=q.x*.85+1.9*vnoise(q*vec2(.55,.16))+.5*vnoise(q*vec2(1.7,.6)),f=fract(x);return (f<.78?f/.78:(1.-f)/.22)*(.4+.6*vnoise(q*vec2(.9,.22)+5.));}
void main(){vec3 V=uCam-P;float D=length(V);V/=D;vec4 nt=texture(uN,(X/4.+.5)/2048.);
 vec3 N=normalize(vec3(nt.x,sqrt(max(.02,1.-dot(nt.xy,nt.xy))),nt.y));vec3 N0=N;float snow=nt.z,ao=nt.w;
 vec2 g=-N.xz/N.y;float px=D*.0011/max(.12,abs(dot(V,N)));
 if(D<600.){float e=.14+D*.004,c=detailH(X,snow),f=1.-smoothstep(380.,600.,D);g+=f*vec2(detailH(X+vec2(e,0),snow)-c,detailH(X+vec2(0,e),snow)-c)/e;}
 float churn=0.,carve=0.,berm=0.;float tf=trackFade(X,uTrP);
 if(tf>0.){float e=uTrP.z/float(textureSize(uTr,0).x);e=max(e,px*.7);vec4 t=trk(X);
  g+=vec2(trackH(X+vec2(e,0))-trackH(X-vec2(e,0)),trackH(X+vec2(0,e))-trackH(X-vec2(0,e)))/(2.*e);churn=t.b*tf;carve=t.r*tf;berm=t.g*tf;}
 float ff=trackFade(X,uTfP)*(1.-tf);if(ff>0.)carve=max(carve,.75*ff*texture(uTf,X/uTfP.z).r);
 vec3 Ng=normalize(vec3(-g.x,1.,-g.y));
 // rock appears where the pack is thin and the face is steep
 float rn=vnoise(X/9.)*.5+vnoise(X/2.7)*.3+vnoise(X/31.)*.35;float steep=N0.y;
 float alt=smoothstep(700.,2100.,P.y),big=vnoise(X/85.)*.6+vnoise(X/33.)*.4,horz=abs(N0.x)>abs(N0.z)?X.y:X.x;
 float strat=vnoise(vec2(P.y*.045+rn*1.2,horz*.006));float rk=smoothstep(1.35,.55,snow+(rn-.55)*2.2)*smoothstep(.90,.76,steep);rk=max(rk,(1.-smoothstep(2.2,5.,snow+(rn-.575)*2.)*smoothstep(.52,.60,steep))*smoothstep(.672,.612,steep+(rn-.575)*.16+(big-.5)*.26+(strat-.5)*.16-.03*alt));
 rk*=1.-smoothstep(300.,120.,D)*.0;
 vec3 L=uSun,H=normalize(L+V);float vis=sunVis(P,Ng),occ=ao;vec3 col;
 // snow
 vec2 m=vec2(0);float f0=exp(-px*90.),f1=exp(-px*30.),f2=exp(-px*5.),f3=exp(-px*.7);
 mat2 r1=mat2(.80,.60,-.60,.80),r2=mat2(.28,.96,-.96,.28);vec3 t0=texture(uMicro,X*2.9).xyz,t1=texture(uMicro,r1*X*.83).xyz,t2=texture(uMicro,r2*X*.19).xyz,t3=texture(uMicro,r1*X*.037+.3).xyz;
 m+=(t0.xy*2.-1.)*f0*.30+(t1.xy*2.-1.)*f1*.40*r1+(t2.xy*2.-1.)*f2*.46*r2+(t3.xy*2.-1.)*f3*.44*r1+mic(r2*X*.009)*.36*r2;
 float cav=1.-f1*.13*smoothstep(.62,.34,t1.z)-f2*.10*smoothstep(.62,.36,t2.z)-f3*.06*smoothstep(.62,.36,t3.z)-f0*.08*smoothstep(.62,.36,t0.z);
 float wind=smoothstep(.50,.74,vnoise(X/37.)*.65+vnoise(X/11.)*.35)*(1.-carve*4.)*step(D,260.);if(wind>.01){float e=.05+px,c=ridge(X);vec2 gr=vec2(ridge(X+vec2(e,0))-c,ridge(X+vec2(0,e))-c)/e;m-=gr*.12*wind*exp(-px*2.2);cav-=.05*wind*(1.-c)*f2;}
 if(D<32.){float den=.004+.05*smoothstep(.62,.85,vnoise(X/7.))+.50*churn,k=1.-smoothstep(18.,32.,D);vec3 a=crumbs(X,5.3,den*.5)*exp(-px*20.),b=crumbs(r1*X,9.,den)*exp(-px*70.),c=crumbs(r2*X,27.,den*1.3)*exp(-px*300.);m+=k*(a.xy+b.xy*r1+c.xy*r2);cav*=1.-k*min(.4,.6*(a.z+b.z+c.z));}
 m+=churn*f1*(texture(uRock,X*2.3).xy*2.-1.)*1.0;
 // snow flutes running down the steepest faces
 {float fs=smoothstep(.80,.66,steep)*exp(-px*.22);if(fs>.01){float ww=abs(N0.x)/(abs(N0.x)+abs(N0.z)+1e-4);vec2 fq=vec2(P.y*.012,0.);float ax=X.x+3.*vnoise(X/17.),az=X.y+3.*vnoise(X/17.+9.);float e=.6+px;float gx=(vnoise(vec2(ax+e,P.y*.10)*vec2(.16,.1))-vnoise(vec2(ax-e,P.y*.10)*vec2(.16,.1)))/e,gz=(vnoise(vec2(az+e,P.y*.10)*vec2(.16,.1))-vnoise(vec2(az-e,P.y*.10)*vec2(.16,.1)))/e;m-=vec2(gx*(1.-ww),gz*ww)*fs*3.4;}}
 vec3 n=normalize(Ng+rnm(m)*.62);
 float nl=dot(n,L),wl=max(0.,(nl+.08)/1.08);
 vec3 alb=vec3(.93,.955,.98)*(1.-.10*carve/(.1+carve));
 cav*=1.-.55*smoothstep(0.,.3,carve)*(1.-.5*churn);
 vec3 E=uSunC*vis/PI;
 if(D<420.){vec2 kc=floor(X/128.);vec4 kq=texelFetch(uK,ivec2(kc)&63,0);if(kq.w>0.){vec2 d=X-kc*128.-kq.xy;float c=cos(kq.z),s=sin(kq.z),u=dot(d,vec2(c,s)),v=abs(d.y*c-d.x*s),w=.05+px*1.2;
  if(u>-15.&&u<2.5&&v<5.){float ln=smoothstep(w+.05,w*.3,abs(v-2.55))*step(-12.5,u)*step(u,0.)*step(.18,fract(u*.42));ln=max(ln,smoothstep(w+.07,w*.3,abs(u+.10))*step(v,2.6));ln*=.55+.6*vnoise(X*13.);
   alb=mix(alb,vec3(.05,.22,.72),clamp(ln,0.,1.)*.8);float side=smoothstep(.75,.45,Ng.y)*smoothstep(.0,.3,max(u,v-2.9));cav*=1.-.22*side*step(.5,fract((P.y+vnoise(X)*.1)*2.6));}}}  // dye lines and shovelled blocks
 vec3 cv=pow(vec3(clamp(cav,.05,1.)),vec3(1.12,1.,.72));col=alb*(E*wl*mix(vec3(1),cv,.6)+ambient(n,occ)*cv);
 col+=alb*vec3(.45,.75,1.)*E*.10*smoothstep(-.35,.15,nl)*smoothstep(.5,.0,nl);                       // light leaking through crystals
 float nv=max(dot(n,V),.02),nh=max(dot(n,H),0.),fr=.028+.97*pow(1.-max(dot(H,V),0.),5.);
 float sp=(ggx(nh,.34)*.55+ggx(nh,.62)*.45)*fr*max(nl,0.)/(4.*max(nv,.12)*max(nl,.12)*1.);
 col+=uSunC*vis*min(sp,1.6)*.8;
 float fw=pow(max(dot(-V,L),0.),6.);col+=E*fw*.35*pow(1.-nv,3.)*max(nl,0.);
 if(D<90.)col+=uSunC*vis*glint(X,n,H,px)*(3.4+15.*fw)*(1.-smoothstep(45.,90.,D))*step(0.,nl);
 // rock
 if(rk>.004){vec3 a=pow(abs(N0),vec3(4));a/=a.x+a.y+a.z;vec3 q=P*.085;float lodk=exp(-px*.6);
  vec3 t1=texture(uRock,q.zy).xyz,t2=texture(uRock,q.xz).xyz,t3=texture(uRock,q.xy).xyz;vec3 u1=texture(uRock,q.zy*6.1).xyz,u3=texture(uRock,q.xy*6.1).xyz;
  vec3 rx=(t1*a.x+t2*a.y+t3*a.z),ry=u1*a.x+u3*(1.-a.x);vec2 b1=(t1.xy*2.-1.)*a.x,b3=(t3.xy*2.-1.)*a.z,b2=(t2.xy*2.-1.)*a.y;vec2 s1=(ry.xy*2.-1.)*lodk;
  vec3 pn=vec3(b3.x+b2.x,b1.y+b3.y,b1.x+b2.y)*1.5+vec3(s1.x,s1.y,s1.x)*.8;pn+=.7*vec3(mic(P.zy*.004).x,mic(P.xy*.006).y,mic(P.xy*.004).x);
  vec3 r=normalize(N+pn);float st=vnoise(vec2(P.y*.22+rn*5.,(P.x+P.z)*.012));float hh=rx.z*.6+ry.z*.4;
  vec3 ra=mix(vec3(.050,.053,.061),vec3(.185,.180,.178),st*.5+hh*.55)*(.32+1.15*hh);ra=mix(ra,ra*vec3(1.20,1.0,.82),smoothstep(.52,.78,vnoise(vec2(P.y*.013+rn,horz*.0035)))*.75);ra*=.72+.5*smoothstep(.2,.8,vnoise(vec2(horz*.30,P.y*.035)));ra=mix(ra,vec3(.13,.115,.10),.22*smoothstep(.55,.8,vnoise(P.xz/60.)));
  float rl=max(dot(r,L),0.),rv=max(dot(r,V),.05);vec3 rc=ra*(uSunC*vis*rl/PI*1.15+ambient(r,occ*(.35+.75*hh)))+uSunC*vis*rl*ggx(max(dot(r,H),0.),.5)*.045/(4.*max(rv*max(rl,.1),.05));
  float dust=smoothstep(.50,.78,r.y*.85+(1.-hh)*.22+(vnoise(vec2(P.y*.09,horz*.02))-.5)*.30);rk*=1.-dust*.88;rk=smoothstep(.12,.72,rk+(hh-.5)*.35);
  col=mix(col,rc,rk);}
 // frozen lakes on the valley floor
 float lk=smoothstep(64.,58.,P.y+(rn-.5)*5.)*smoothstep(.985,.996,steep);if(lk>.01){vec3 in0=normalize(vec3(mic(X*.02)*.03,1.).xzy);vec3 R=reflect(-V,in0);float fr0=.03+.97*pow(1.-max(dot(V,in0),0.),5.);float ck=smoothstep(.06,.0,abs(vnoise(X/7.)-.5))*.5+smoothstep(.03,.0,abs(vnoise(X/2.3+4.)-.5))*.3;vec3 ic=mix(vec3(.05,.14,.19),vec3(.45,.60,.66),ck)*(uSunC*sunVis(P,vec3(0,1,0))/PI*max(uSun.y,0.)+uZen)+pano(normalize(vec3(R.x,abs(R.y)+.01,R.z)))*fr0;float cov=smoothstep(.45,.62,vnoise(X/19.)*.6+vnoise(X/5.)*.4);col=mix(col,ic,lk*(1.-cov));}
 O=vec4(atmos(col,P),1);}`;
export class Terrain {
  constructor(scene, N, tr, tf, levels = 11, cell = .16) {
    this.N = N; this.rings = []; this.cell = cell; this.levels = levels;
    const pos = new Float32Array((N + 1) ** 2 * 2); for (let y = 0, i = 0; y <= N; y++) for (let x = 0; x <= N; x++) { pos[i++] = x; pos[i++] = y; }
    const pb = new T.BufferAttribute(pos, 2), geo = (hx, hy) => {
      const ix = [], q = N / 4; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (hx >= 0 && x >= q + hx && x < 3 * q + hx && y >= q + hy && y < 3 * q + hy) continue; const a = y * (N + 1) + x, b = a + 1, c = a + N + 1, d = c + 1;
        (x + y) & 1 ? ix.push(a, c, b, b, c, d) : ix.push(a, c, d, a, d, b);
      } const g = new T.BufferGeometry(); g.setAttribute('position', pb); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1)); return g;
    };
    const full = geo(-1, 0), G4 = [geo(0, 0), geo(1, 0), geo(0, 1), geo(1, 1)]; this.G4 = G4; this.m = [];
    for (let l = 0; l < levels; l++) {
      const m = mat(VS, FS, { uL: { value: new T.Vector3() }, uN2: { value: N / 2 }, uTr: tr.tex, uTrP: tr.par, uTf: tf.tex, uTfP: tf.par, uQ: { value: 1 } }, { world: true });
      const k = new T.Mesh(l ? G4[0] : full, m); k.frustumCulled = false; k.renderOrder = l; scene.add(k); this.rings.push(k);
    }
  }
  update(cx, cy) {
    let px, py; for (let l = 0; l < this.levels; l++) {
      const s = this.cell * 2 ** l, x = Math.floor(cx / (2 * s)) * 2 * s, y = Math.floor(cy / (2 * s)) * 2 * s, k = this.rings[l];
      k.material.uniforms.uL.value.set(x - s * this.N / 2, y - s * this.N / 2, s);
      if (l) k.geometry = this.G4[(px - x > s / 2 ? 1 : 0) + (py - y > s / 2 ? 2 : 0)]; px = x; py = y;
    }
  }
}
