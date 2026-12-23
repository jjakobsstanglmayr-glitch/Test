// The athlete: 16-bone body solved by IK from a pose of vectors, so every stance flows into every other.
import * as T from '../vendor/three.module.min.js';
import { G, mat } from './light.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), t1 = V(), t2 = V(), t3 = V(), t4 = V();
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
function basis(m, up, fwd, pos) { const y = t1.copy(up).normalize(), z = t2.copy(fwd).addScaledVector(y, -fwd.dot(y)).normalize(), x = t3.crossVectors(y, z); m.makeBasis(x, y, z); if (pos) m.setPosition(pos); return m; }
/* ---- tricks: [name, hand(s), target, tweak] ; targets are gear-local ---- */
export const GRABS = {
  ski: {
    L: { n: ['Safety', 'L', { ski: 'L', p: [.07, .02, -.02] }, {}], u: ['Mute', 'L', { ski: 'R', p: [-.05, .02, .22] }, { cross: .5 }], d: ['Japan', 'L', { ski: 'R', p: [.04, .02, -.30] }, { tuck: .5, twist: .5 }], s: ['Nose', 'L', { ski: 'L', p: [0, .05, .62] }, { up: 1 }] },
    R: { n: ['Stale', 'R', { ski: 'R', p: [-.07, .02, -.02] }, {}], u: ['Lead Mute', 'R', { ski: 'L', p: [.05, .02, .22] }, { cross: -.5 }], d: ['Tail', 'R', { ski: 'R', p: [-.03, .02, -.60] }, { back: 1 }], s: ['Critical', 'R', { ski: 'L', p: [0, .05, .55] }, { up: 1, cross: -.35 }] },
    B: { n: ['Truck Driver', 'LR', { ski: 'LR', p: [0, .05, .55] }, { up: 1 }], u: ['Spread Eagle', '', null, { eagle: 1 }], d: ['Screamin’ Seaman', 'R', { ski: 'L', p: [0, .02, -.35] }, { scis: 1 }], s: ['Daffy', '', null, { daffy: 1 }] },
    X: { n: ['Iron Cross', '', null, { iron: 1 }], u: ['Backscratcher', '', null, { scratch: 1 }], d: ['Superman', '', null, { superman: 1 }], s: ['Scissor Kicks', '', null, { scissor: 1 }] }
  },
  board: {
    L: { n: ['Melon', 'L', { p: [.13, .02, .02] }, { bone: .5 }], u: ['Nose', 'L', { p: [0, .06, .74] }, { up: .7 }], d: ['Method', 'L', { p: [.13, .02, .16] }, { method: 1 }], s: ['Mute', 'L', { p: [-.13, .02, .08] }, { shift: .4 }] },
    R: { n: ['Indy', 'R', { p: [-.13, .02, -.02] }, { bone: -.5 }], u: ['Stalefish', 'R', { p: [.13, .02, -.08] }, { shift: -.5 }], d: ['Tail', 'R', { p: [0, .06, -.74] }, { up: -.7 }], s: ['Crail', 'R', { p: [-.04, .06, .66] }, { up: .8 }] },
    B: { n: ['Rocket Air', 'LR', { p: [0, .06, .70] }, { up: 1 }], u: ['Squirrel', 'LR', { p: [.12, .02, .06], q: [-.12, .02, -.06] }, {}], d: ['Japan', 'L', { p: [-.13, .02, .14] }, { method: 1, shift: .5 }], s: ['Suitcase', 'LR', { p: [-.13, .02, .10], q: [-.13, .02, -.10] }, {}] },
    X: { n: ['Shifty', '', null, { shifty: 1 }], u: ['Stiffy', 'R', { p: [-.13, .02, -.02] }, { stiffy: 1 }], d: ['Christ Air', '', null, { christ: 1 }], s: ['Varial 360', '', null, { varial: 1 }] }
  }
};
const MATV = /* glsl */`in vec3 position,normal;in vec4 bi,bw;in vec2 am;uniform mat4 uB[16];uniform float uHide,uSpd;out vec3 P,Nn,Q;out vec2 AM;
void main(){Q=position;AM=am;mat4 m=uB[int(bi.x)]*bw.x+uB[int(bi.y)]*bw.y+uB[int(bi.z)]*bw.z+uB[int(bi.w)]*bw.w;
 vec3 q=position;if(am.y<1.5)q+=normal*uSpd*.0035*sin(position.y*46.+position.x*31.+uT*61.)*sin(position.z*37.-uT*47.);
 vec4 w=m*vec4(q,1);P=w.xyz;Nn=mat3(m)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FAB = /* glsl */`
uniform float uMe;
// the other rider thins out where they would stand between this view's camera and its own rider
void veil(vec3 P){if(uMe<.5)return;float dc=length(P-uCam),k=smoothstep(.8,1.9,dc);if(uEye.w>.5){vec3 e=uEye.xyz-uCam;float Lr=max(length(e),.01),t=dot(P-uCam,e/Lr),r=length(P-uCam-e/Lr*t);k=min(k,max(smoothstep(.45,1.1,r/max(.4,.3+t/Lr)),smoothstep(Lr-1.1,Lr-.35,t)));}if(k<.06+.92*ign(gl_FragCoord.xy))discard;}
vec3 surf(vec3 al,vec3 n,vec3 P,float rough,float f0,float ao,float sheen){vec3 V=normalize(uCam-P),L=uSun,H=normalize(L+V);float v=sunVis(P,n),nl=max(dot(n,L),0.),nv=max(dot(n,V),.03);
 float F=f0+(1.-f0)*pow(1.-max(dot(H,V),0.),5.);vec3 d=al*(uSunC*v*(nl*.92+.08*max(0.,.4+dot(n,L)))/PI+ambient(n,ao));
 float a=rough*rough;vec3 s=uSunC*v*nl*ggx(max(dot(n,H),0.),a)*F/(4.*max(nl*nv,.04));vec3 R=reflect(-V,n);float fe=f0+(max(1.-rough,f0)-f0)*pow(1.-nv,5.);
 s+=uSunC*v*pow(1.-nv,3.2)*pow(max(dot(-V,L),0.),1.5)*(.10+al*.55);
 vec3 env=R.y>0.?pano(normalize(R+vec3(0,.03,0))):uGnd;s+=env*fe*ao*(1.-rough*.6);d+=al*sheen*pow(1.-nv,3.)*(ambient(n,ao)+uSunC*v*.05);return d+s;}`;
const MATF = /* glsl */`in vec3 P,Nn,Q;in vec2 AM;uniform vec3 cJ,cJ2,cP;uniform float uSnow,uHide,uHat;uniform int uPat;uniform vec3 cA;${FAB}
float h3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);ivec2 a=ivec2(i.xy)+ivec2(i.z*57.,i.z*113.),z=ivec2(57,113);vec2 X=vec2(0,1);
 return mix(mix(mix(hash(a),hash(a+ivec2(1,0)),f.x),mix(hash(a+ivec2(0,1)),hash(a+1),f.x),f.y),mix(mix(hash(a+z),hash(a+z+ivec2(1,0)),f.x),mix(hash(a+z+ivec2(0,1)),hash(a+z+1),f.x),f.y),f.z);}
float box(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return max(d.x,d.y);}
void main(){veil(P);vec3 n=normalize(Nn);float ao=AM.x;int m=int(AM.y+.5);if((m==4&&uHat>.5)||(m==9&&uHat<.5)||(m==0&&Q.y<.843+.014*cos(Q.x*9.)&&abs(Q.x)<.3))discard; // open hem

 if(uHide>.5){if(m>=4||(uHide>1.5&&(m==0||m==2)&&Q.x*(2.5-uHide)>0.)||(m==0&&(abs(Q.x)<.235||length(P-uCam)<.20))||(m==1&&Q.y>.98))discard;if(uHide>4.5)discard;if(!gl_FrontFacing)n=normalize(uCam-P);}else if(!gl_FrontFacing)discard;vec3 a=vec3(.05);float r=.7,f=.04,sh=.3;float w=fwidth(Q.x)+fwidth(Q.y)+.0005;
 float wv=sin((Q.x+Q.y)*2600.)*sin((Q.y-Q.x+Q.z)*2600.)*exp(-w*900.);
 if(m==0){float ax=abs(Q.x);float yoke=smoothstep(-w,w,Q.y-1.375-.10*ax+.02*sin(ax*9.));a=mix(cJ,cJ2,yoke);float arm=smoothstep(.40,.40+w,ax);a=mix(a,cJ,arm);
  if(uPat==1){float d=Q.y+Q.x*.55*sign(Q.z+.02),e=w*1.5;a=mix(cJ,cJ2,smoothstep(1.17-e,1.17+e,d));a=mix(a,cA,smoothstep(1.34-e,1.34+e,d)*smoothstep(1.41+e,1.41-e,d));a=mix(a,cJ,smoothstep(.36,.36+w,ax)*smoothstep(.47+w,.47,ax));}
  else if(uPat==2){vec2 c=Q.xy-vec2(.06,1.24);float an=atan(c.y,c.x),rr=length(c)*24.+an*1.6+3.5*vnoise(Q.xy*9.)+2.*vnoise(Q.zy*16.);float s1=.5+.5*sin(rr*1.35),s2=vnoise(Q.xy*vec2(38.,30.)+Q.z*20.);a=mix(cJ,cJ2,smoothstep(.25,.75,s1*.75+s2*.3));a=mix(a,cA,smoothstep(.66,.95,sin(rr*.67+1.)*.6+s2*.5));}
  else if(uPat==3){a=cJ;yoke=0.;}
  else if(uPat==4){a=mix(cJ,cJ2,smoothstep(1.02-w,1.02+w,Q.y+.02*sin(Q.x*20.))*(1.-arm*.0));float qn=arm>.5||ax>.24?ax*1.0+(1.46-Q.y):Q.y;float f1=fract(qn*13.5);n=normalize(n+vec3(0,1,0)*(f1-.5)*1.1);a*=1.-.5*smoothstep(.10,.0,min(f1,1.-f1));}
  float cuff=smoothstep(.535,.535+w,ax);a=mix(a,vec3(.03),cuff);
  if(Q.z>0.){float z=smoothstep(.0055+w,.0055,ax);a=mix(a,vec3(.02),z);r=mix(r,.35,z);for(int i=0;i<2;i++){float b=abs(box(vec2(ax,Q.y),i==0?vec2(.10,1.07):vec2(.095,1.30),i==0?vec2(.052,.055):vec2(.004,.055)));a*=1.-.45*smoothstep(.0025+w,.0,b);}}
  float seam=min(abs(Q.y-1.375-.10*ax+.02*sin(ax*9.)),abs(ax-.40));a*=1.-.4*smoothstep(.002+w,0.,seam);a*=1.+.10*wv;r=.62;sh=.6;}
 else if(m==1){float ax=abs(Q.x);a=cP;if(uPat==3){float c1=vnoise(Q.xy*vec2(13.,9.)+Q.z*11.),c2=vnoise(Q.zy*vec2(17.,11.)+Q.x*13.+4.);a=mix(a,a*.38,smoothstep(.52,.54,c1));a=mix(a,a*vec3(1.9,1.7,1.4)+.02,smoothstep(.60,.62,c2));}a*=1.+.10*wv;float b=abs(box(vec2(Q.z,Q.y),vec2(.0,.72),vec2(.055,.07)));if(ax>.15)a*=1.-.45*smoothstep(.0025+w,0.,b);a=mix(a,vec3(.028),smoothstep(.30,.30-w,Q.y));float sd=smoothstep(.006+w,.004,abs(Q.z+.01))*step(.12,ax);a*=1.-.35*sd;r=.68;sh=.5;}
 else if(m==2){a=mix(vec3(.028),vec3(.05,.045,.04),step(.0,n.y));float t=smoothstep(1.075,1.08,Q.y);a=mix(a,cJ2*.8,t*.9);r=.62;}
 else if(m==3){a=vec3(.035);float t=step(.06,Q.y)*step(Q.y,.30)*step(.044,abs(abs(Q.x)-.14));a=mix(a,vec3(.42),t*.0);a=mix(a,cJ2,step(Q.y,.018));r=.38;f=.05;sh=0.;}
 else if(m==4){a=vec3(.72,.73,.72);float vent=smoothstep(.02,.016,abs(abs(Q.x)-.036))*step(1.74,Q.y);a=mix(a,vec3(.03),smoothstep(.55,.3,ao));if(abs(Q.y-1.652-.1*max(-Q.z,0.)*.3)<.022&&Q.z<.09){a=vec3(.03);r=.8;}else r=.32;f=.045;sh=0.;a=mix(a,cJ,smoothstep(.004+w,.004,abs(Q.x))*step(1.70,Q.y));}
 else if(m==5){vec3 V=normalize(uCam-P);float nv=max(dot(n,V),0.);a=vec3(.01);vec3 R=reflect(-V,n);vec3 irid=mix(vec3(1.,.36,.10),vec3(.95,.20,.42),smoothstep(-.06,.07,Q.x+.3*(Q.y-1.65)+(1.-nv)*.12));
  vec3 e=R.y>0.?pano(normalize(R+vec3(0,.02,0))):uGnd*1.15;e=mix(e,uGnd,smoothstep(.06,-.06,R.y+.05*(vnoise(R.xz*9.)-.5)));float F=.42+.5*pow(1.-nv,4.);vec3 H=normalize(uSun+V);
  O=vec4(atmos(e*irid*F+uSunC*sunVis(P,n)*irid*ggx(max(dot(n,H),0.),.02)*.05,P),uMe);return;}
 else if(m==6){a=vec3(.03);r=.45;}
 else if(m==7){a=vec3(.045,.05,.06);a=mix(a,cJ2*.6,smoothstep(.5,.6,sin(Q.y*130.+sin(Q.x*60.))*.5+.5)*.35*step(Q.y,1.6));r=.9;sh=.5;}
 else if(m==9){float rb=sin(atan(Q.x,Q.z+.02)*46.);a=cA*(.72+.28*rb);n=normalize(n+vec3(Q.z,0,-Q.x)*rb*2.);if(abs(Q.y-1.652-.1*max(-Q.z,0.)*.3)<.022&&Q.z<.09&&length(Q.xz)>.118){a=vec3(.03);}else if(Q.z>.05&&box(vec2(Q.x,Q.y),vec2(0.,1.712),vec2(.022,.013))<0.)a=vec3(.8);r=.95;sh=.8;}
 else{a=vec3(.055,.06,.065);a=mix(a,cJ*.9,step(1.40,Q.y)*step(Q.z,-.12));float s=abs(Q.y-1.40);if(Q.z<-.1)a*=1.-.5*smoothstep(.003+w,0.,s);a*=1.+.12*wv;r=.7;}
 vec3 nw=n;n=normalize(n+.05*wv*vec3(1,0,1));
 // powder caught by the cloth: grains first, then clumps, settling in folds, on upward faces and up the legs
 float up=smoothstep(-.1,.95,nw.y),low=smoothstep(1.05,.18,Q.y),fold=smoothstep(.95,.45,AM.x),px=w*.5;
 float big=h3(Q*21.),mid=h3(Q*67.+9.),fine=mix(.5,h3(Q*240.+3.),exp(-px*180.)),grit=mix(.5,h3(Q*720.),exp(-px*520.));
 float cov=uSnow*(.05+.26*up+.50*low+.26*fold)*(m==2?1.25:m==4?.55:m==9?.8:m==3?1.35:1.)*(.55+.9*big);
 float body=big*.34+mid*.34+fine*.22+grit*.10,cake=smoothstep(1.02-cov,1.20-cov,body+.38),frost=clamp(cov*1.1,0.,1.)*smoothstep(.42,.72,fine*.5+grit*.5)*.55;
 float sn=max(cake,frost);if(sn>.01){vec3 e=vec3(.004,0,0);float c0=h3(Q*67.+9.);vec3 gb=vec3(h3((Q+e.xyy)*67.+9.)-c0,h3((Q+e.yxy)*67.+9.)-c0,h3((Q+e.yyx)*67.+9.)-c0);n=normalize(n-gb*1.5*cake+(vec3(grit,fine,mid)-.5)*.55*sn);a=mix(a,vec3(.90,.93,.96)*(.86+.14*mid),sn);r=mix(r,.62,sn);sh=mix(sh,.15,sn);ao=mix(ao,min(1.,ao*1.25),cake);}
 O=vec4(atmos(surf(a,n,P,r,f,ao,sh),P),uMe);}`;
const GV = /* glsl */`in vec3 position,normal;uniform mat4 uM;uniform float uBend;out vec3 P,Nn,Q;void main(){Q=position;vec3 q=position;q.y+=uBend*q.z*q.z;vec4 w=uM*vec4(q,1);P=w.xyz;Nn=normalize(mat3(uM)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const GF = /* glsl */`in vec3 P,Nn,Q;uniform int uKind;uniform vec3 cJ,cJ2;uniform float uL;${FAB}
void main(){veil(P);vec3 n=normalize(Nn);vec3 a=vec3(.03);float r=.35,f=.05;
 if(uKind<2){float z=Q.z/uL,w=fwidth(Q.x)+fwidth(Q.z);bool top=Q.y>.004&&uKind<2;
  if(top){float s=sin(z*7.+Q.x*(uKind==1?9.:16.)+1.3*sin(z*5.));a=mix(vec3(.80,.79,.75),cJ,smoothstep(-w*6.,w*6.,s-.15));a=mix(a,vec3(.03),smoothstep(-w*6.,w*6.,s-.72));a=mix(a,cJ2,smoothstep(w*6.,-w*6.,s+.80));}
  else{a=mix(vec3(.04),cJ,smoothstep(.0,.02,sin(z*11.)*.5));r=.25;}
  float k=vnoise(Q.xz*vec2(30.,9.))*.45+vnoise(Q.xz*110.)*.3+vnoise(Q.xz*420.)*.25,edge=smoothstep(.55,1.,abs(Q.x)/(uKind==1?.13:.055));float sn=smoothstep(.56,.80,k+.14*abs(z)+.12*edge)*step(.0,n.y);a=mix(a,vec3(.9,.93,.96),sn*.92);n=normalize(n+vec3(vnoise(Q.xz*110.)-.5,0,vnoise(Q.zx*110.)-.5)*.5*sn);r=mix(r,.65,sn);}
 else if(uKind==2){a=vec3(.05);r=.4;if(Q.y>.055)a=mix(a,cJ,.0);}
 else{a=Q.y<-.0?vec3(.55,.56,.57):vec3(.03);r=.28;f=.3;}
 O=vec4(atmos(surf(a,n,P,r,f,1.,0.),P),uMe);}`;
const WV = /* glsl */`in vec3 position,normal;in vec2 uv;out vec3 P,Nn;out vec2 U;void main(){P=position;Nn=normal;U=uv;gl_Position=projectionMatrix*viewMatrix*vec4(P,1);}`;
const WF = /* glsl */`in vec3 P,Nn;in vec2 U;uniform vec3 cJ,cJ2;${FAB}
void main(){veil(P);vec3 n=normalize(Nn);if(!gl_FrontFacing)n=-n;float w=fwidth(U.x)+fwidth(U.y);float rib=abs(fract(U.y*6.)-.5);vec3 a=mix(cJ,vec3(.75,.74,.71),smoothstep(-w,w,U.x-.62+.25*U.y));a=mix(a,vec3(.03),smoothstep(-w,w,U.x-.95));a*=1.-.35*smoothstep(.03+w*3.,.0,.5-rib);
 n=normalize(n+vec3(0,.10*sin(U.y*37.7),0));vec3 V=normalize(uCam-P);vec3 c=surf(a,n,P,.5,.04,.9,.3);float tr=max(dot(-n,uSun),0.);c+=a*uSunC*tr*.10*sunVis(P,-n);O=vec4(atmos(c,P),uMe);}`;

function plank(L, wt, ww, tip, tail, th) {           // sidecut, rocker, rounded tips, solid edges
  const nz = 60, nx = 8, p = [], ix = []; const W = u => { const e = Math.abs(u) > .5 - .11 * (.5) ? 1 : 0; const a = Math.abs(u) * 2, side = lerp(ww, wt, a * a); const c = clamp((1 - a) / .13, 0, 1); return side * .5 * Math.sqrt(1 - (1 - c) ** 2); };
  for (let s = 0; s < 2; s++) for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) { const u = i / nz - .5, a = Math.abs(u) * 2, k = u > 0 ? tip : tail, y = k * Math.pow(Math.max(0, (a - .62) / .38), 2.1), v = j / nx * 2 - 1; p.push(v * Math.max(.002, W(u)), y + (s ? th * (1 - .55 * a * a) * (1 - .25 * v ** 6) : 0), u * L); }
  const n = (nz + 1) * (nx + 1), at = (s, i, j) => s * n + i * (nx + 1) + j;
  for (let s = 0; s < 2; s++) for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const a = at(s, i, j), b = at(s, i, j + 1), c = at(s, i + 1, j), d = at(s, i + 1, j + 1); s ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); }
  for (let i = 0; i < nz; i++) for (const j of [0, nx]) { const a = at(0, i, j), b = at(0, i + 1, j), c = at(1, i, j), d = at(1, i + 1, j); j ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals(); // smooth the broad faces
  const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (Math.abs(N.getY(i)) > .75) N.setXYZ(i, N.getX(i) * .3, Math.sign(N.getY(i)), N.getZ(i)); return g;
}
function merge(list) { const p = [], n = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return g; }
const bx = (w, h, d, x, y, z, rx = 0) => new T.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), cy = (r, R, h, x, y, z, rz = 0, rx = 0) => new T.CylinderGeometry(r, R, h, 14).rotateZ(rz).rotateX(rx).translate(x, y, z);

export class Rider {
  constructor(scene, shadow, data) {
    const dec = (s, C) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new C(u.buffer); };
    const n = data.count, ps = dec(data.pos, Int16Array), P = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) P[i] = ps[i] * data.scale;
    const ns = dec(data.nrm, Int8Array), N = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) N[i] = ns[i] / 127; const ao = dec(data.ao, Uint8Array), ma = dec(data.mat, Uint8Array), am = new Float32Array(n * 2); for (let i = 0; i < n; i++) { am[i * 2] = ao[i] / 255; am[i * 2 + 1] = ma[i]; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('am', new T.BufferAttribute(am, 2)); g.setAttribute('bi', new T.BufferAttribute(dec(data.bi, Uint8Array), 4)); g.setAttribute('bw', new T.BufferAttribute(dec(data.bw, Uint8Array), 4, true)); g.setIndex(new T.BufferAttribute(dec(data.idx, n > 65535 ? Uint32Array : Uint16Array), 1));
    this.J = data.bones.map(b => [V(...b[0]), V(...b[1])]); this.B = Array.from({ length: 16 }, () => new T.Matrix4());
    this.inv = this.J.map(([a, b], i) => { const m = new T.Matrix4(); return [0, 1, 2, 3, 12, 15].includes(i) ? m.makeTranslation(a.x, a.y, a.z).invert() : basis(m, t4.subVectors(b, a), V(0, 0, 1), a).invert(); });
    const c = this.col = { cJ: { value: new T.Color(.62, .055, .02) }, cJ2: { value: new T.Color(.80, .74, .62) }, uMe: { value: 0 }, cP: { value: new T.Color(.055, .075, .085) } };
    this.u = { uB: { value: this.B }, uHide: { value: 0 }, uSpd: { value: 0 }, uSnow: { value: .4 }, uHat: { value: 1 }, uPat: { value: 1 }, cA: { value: new T.Color(.85, .8, .7) }, ...c };
    const add = (geo, vs, fs, u, o = {}) => { const k = new T.Mesh(geo, mat(vs, fs, u, { world: true, ...o })); k.frustumCulled = false; scene.add(k); const s = new T.Mesh(geo, mat(vs, 'void main(){O=vec4(1);}', { ...u, uHide: { value: 0 } }, { light: false, side: T.DoubleSide })); s.frustumCulled = false; shadow.add(s); (this.parts ||= []).push(k, s); for (const q of [k, s]) q.geometry.boundingSphere = new T.Sphere(V(), 1); return [k, s]; };
    this.body = add(g, MATV, MATF, this.u, { side: T.DoubleSide });
    const gear = (geo, kind, L) => { const u = { uM: { value: new T.Matrix4() }, uBend: { value: 0 }, uKind: { value: kind }, uL: { value: L }, ...c }; return { k: add(geo, GV, GF, u, { side: T.DoubleSide }), u }; };
    const ski = plank(1.86, .142, .112, .20, .11, .016), brd = plank(1.60, .305, .255, .15, .15, .013);
    const bind = merge([bx(.075, .022, .10, 0, .026, .165), cy(.012, .012, .07, 0, .055, .19, Math.PI / 2), bx(.055, .045, .055, 0, .05, .20, -.4), bx(.075, .022, .10, 0, .026, -.11), bx(.05, .05, .045, 0, .052, -.125, .2), bx(.035, .014, .05, 0, .066, -.155, .35)]);
    const bb = []; for (const s of [1, -1]) { const m = new T.Matrix4().makeRotationY(-Math.PI / 2 - s * .20).setPosition(0, 0, s * .26); const q = [bx(.135, .02, .27, 0, .022, .03), bx(.012, .06, .24, .072, .045, .02), bx(.012, .06, .24, -.072, .045, .02), bx(.13, .20, .016, 0, .135, -.095, -.16), bx(.13, .035, .05, 0, .125, .075, .7), bx(.12, .028, .05, 0, .085, .165, .5)]; q.forEach(x => bb.push(x.applyMatrix4(m))); }
    const pole = merge([cy(.007, .005, 1.10, 0, -.52, 0), cy(.017, .015, .13, 0, .0, 0), cy(.045, .045, .008, 0, -1.0, 0)]);
    this.gear = { sL: gear(ski, 0, 1.86), sR: gear(ski, 0, 1.86), bL: gear(bind, 2, 1), bR: gear(bind, 2, 1), bd: gear(brd, 1, 1.6), bbd: gear(merge(bb), 2, 1), pL: gear(pole, 3, 1), pR: gear(pole, 3, 1) };
    // wingsuit membrane: three double-surfaced cells
    const nn = this.nn = 13, cnt = nn * nn * 2 * 3, wg = this.wg = new T.BufferGeometry(), uv = new Float32Array(cnt * 2), ix = []; let i = 0;
    for (let c = 0; c < 6; c++) for (let a = 0; a < nn; a++) for (let b = 0; b < nn; b++, i++) { uv[i * 2] = c > 3 ? .3 : a / (nn - 1); uv[i * 2 + 1] = b / (nn - 1); if (a && b) ix.push(i, i - 1, i - nn, i - nn, i - 1, i - nn - 1); }
    wg.setAttribute('position', new T.BufferAttribute(new Float32Array(cnt * 3), 3)); wg.setAttribute('normal', new T.BufferAttribute(new Float32Array(cnt * 3), 3)); wg.setAttribute('uv', new T.BufferAttribute(uv, 2)); wg.setIndex(ix); this.wing = add(wg, WV, WF, c, { side: T.DoubleSide });
    this.keys = ['P', 'U', 'F', 'CU', 'CF', 'HF', 'fL', 'fR', 'fdL', 'fdR', 'fuL', 'fuR', 'hL', 'hR', 'kL', 'kR', 'eL', 'eR']; this.p = {}; this.v = {}; this.g = {}; for (const k of this.keys) { this.p[k] = V(); this.v[k] = V(); this.g[k] = V(); }
    this.w = { ski: 1, board: 0, wing: 0 }; this.root = new T.Matrix4(); this.head = new T.Matrix4(); this.first = true; this.hold = 0;
  }
  show(on) { for (const p of this.parts) p.visible = on; }
  wear(o) { const c = (u, v) => u.value.setRGB(...v); c(this.col.cJ, o.j); c(this.col.cJ2, o.k); c(this.col.cP, o.p); c(this.u.cA, o.a); this.u.uHat.value = o.hat; this.u.uPat.value = o.pat; }
  /** s: mode, c crouch, e edge, air, spin, flip, grab, tweak, speed, switch, brake, crash, pitch, roll, look */
  pose(s, t) {
    const g = this.g, set = (k, x, y, z) => g[k].set(x, y, z), c = s.c, sp = clamp(s.speed / 30, 0, 1), jit = (a, f) => a * sp * Math.sin(t * f) * (s.air ? .35 : 1);
    if (s.mode === 'ski') {
      const e = s.e, tk = s.tuck, a = s.air ? 1 : 0, lead = e * .10, y = lerp(.90, .56, c) + jit(.012, 17);
      set('P', e * .05, y - tk * .20, -.06 - .22 * c - tk * .10); set('U', -e * .10, 1, .22 + .35 * c + tk * .55); set('F', -e * .15, 0, 1);
      set('CU', -e * .42, 1, .42 + .45 * c + tk * 1.5); set('CF', -e * .30 + s.spin * .5, 0, 1); set('HF', s.spin * .9 + e * .35 + s.look * .4, a ? -.28 : -.10, 1);
      const w = .13 + .03 * a; set('fL', w, .145 + Math.max(0, e) * .035 + a * .16 * c, .02 + lead + .05 * a); set('fR', -w, .145 + Math.max(0, -e) * .035 + a * .16 * c, .02 - lead + .05 * a); set('fdL', .02, a * .10, 1); set('fdR', -.02, a * .10, 1); set('fuL', 0, 1, 0); set('fuR', 0, 1, 0);
      set('hL', .43 + .10 * a - Math.max(0, e) * .03, 1.02 - .30 * c + Math.max(0, -e) * .14 - e * .10 + jit(.02, 13) - tk * .10, .40 - .1 * a + .05 * Math.sin(t * 1.7) + tk * .2); set('hR', -.43 - .10 * a - Math.min(0, e) * .03, 1.02 - .30 * c + Math.max(0, e) * .14 + e * .10 + jit(.02, 14.3) - tk * .10, .40 - .1 * a - .05 * Math.sin(t * 1.7) + tk * .2);
      if (tk > .05) { g.hL.x -= .24 * tk; g.hR.x += .24 * tk; }
      if (a) { g.hL.y += .10 * Math.sin(t * 3); g.hL.x += .10; g.hR.x -= .10; g.hR.y -= .10 * Math.sin(t * 3); if (s.spin) { g.hL.x -= .3 * Math.abs(s.spin); g.hR.x += .3 * Math.abs(s.spin); g.hL.y -= .08; } }
      set('kL', .12, .05, 1); set('kR', -.12, .05, 1); set('eL', .55, -.35, -.75); set('eR', -.55, -.35, -.75);
      if (s.brake > .05) { const k = s.brake; g.fdL.x += .0; g.CF.x -= .3 * k * (s.bs || 1); g.P.y -= .10 * k; }
    } else if (s.mode === 'board') {
      const e = s.e, a = s.air ? 1 : 0, y = lerp(.88, .52, c) + jit(.012, 15);                    // chest faces -x, left foot leads
      set('P', .03 + .05 * c + .10 * e, y, -.01); set('U', -.16 - .30 * c - e * .08, 1, .05); set('F', -1, 0, .28);
      set('CU', -.30 - .38 * c - e * .24, 1, .08 - .10 * a); set('CF', -.86, 0, .62 + s.spin * .5); set('HF', -.28 - 0, a ? -.30 : -.12, 1); if (s.spin) set('HF', s.spin > 0 ? .5 : -.95, -.2, .7);
      set('fL', .045, .145 + a * .20 * c, .26); set('fR', .045, .145 + a * .20 * c, -.26); set('fdL', -1, 0, .22); set('fdR', -1, 0, -.22); set('fuL', 0, 1, 0); set('fuR', 0, 1, 0);
      set('hL', -.24 + e * .22, 1.06 - .26 * c + jit(.03, 11) - Math.max(0, e) * .22, .60); set('hR', -.30 - e * .10, 1.06 - .20 * c + jit(.03, 12.1) + Math.max(0, -e) * .10, -.52);
      if (a) { g.hL.y += .10 + .06 * Math.sin(t * 3.1); g.hR.y += .12 - .06 * Math.sin(t * 2.7); if (s.spin) { g.hL.z -= .25 * Math.abs(s.spin); g.hR.z += .22 * Math.abs(s.spin); g.hL.x -= .15; } }
      set('kL', -1, .05, .45); set('kR', -1, .05, -.35); set('eL', .5, -.6, .35); set('eR', .5, -.6, -.35);
    } else {
      const f = s.flare || 0, r = s.roll || 0, k = s.tuckW || 0, w = Math.sin(t * 9) * .008 * sp;         // prone, belly down, arms and legs spread
      set('P', 0, .90, -.05); set('U', 0, .06 + f * .12, 1); set('F', 0, -1, .06); set('CU', 0, .10 - f * .10, 1); set('CF', 0, -1, .10); set('HF', r * .25, -.25 + f * .3, 1);
      const sx = lerp(.70, .24, k); set('hL', sx, .92 + w + f * .06 - r * .05, lerp(.13, -.28, k)); set('hR', -sx, .92 - w + f * .06 + r * .05, lerp(.13, -.28, k));
      const lx = lerp(.36, .11, k); set('fL', lx, .95 - f * .10 + w, -.93); set('fR', -lx, .95 - f * .10 - w, -.93); set('fdL', .25, -.35, -1); set('fdR', -.25, -.35, -1); set('fuL', 0, 1, -.35); set('fuR', 0, 1, -.35); set('kL', .1, -1, .1); set('kR', -.1, -1, .1); set('eL', .1, .5, -.6); set('eR', -.1, .5, -.6);
    }
    if (s.mode !== 'wing' && !s.air) { const k = (s.steep || 0) * (1 - .6 * s.tuck), b = s.mode === 'board' ? .6 : 1; g.CU.z -= .85 * k * b; g.U.z -= .38 * k * b; g.HF.y += .30 * k; g.P.z -= .05 * k; g.hL.z -= .10 * k; g.hR.z -= .10 * k; g.hL.y += .06 * k; g.hR.y += .06 * k; } // stay stacked over the feet on steep ground
    if (s.fp && s.mode !== 'wing') { if (s.mode === 'ski') { if (!s.air) for (const [h, d] of [[g.hL, 1], [g.hR, -1]]) { h.y = Math.min(h.y + .13, 1.04); h.z += .15; h.x -= d * .05; } } else { g.hL.y = Math.min(g.hL.y, .92); g.hL.x -= .22; g.hL.z += .06; } } // keep the arms at the edge of the goggles
    const G0 = s.grab; this.reach = null;
    if (G0 && s.mode !== 'wing') {
      const q = G0[3], k = s.tweak, B = s.mode === 'board'; g.fL.y += .13; g.fR.y += .13; const nose = (q.up || 0) - (q.back || 0);
      const tilt = (d, a) => { d.y += Math.sin(a); };
      if (!B) {
        if (q.up) { tilt(g.fdL, .55 * k * q.up + .25); tilt(g.fdR, .55 * k * q.up + .25); g.fL.z += .16; g.fR.z += .16; g.fL.y += .10; g.fR.y += .10; }
        if (q.back) { tilt(g.fdR, -.5 - .3 * k); g.fR.y += .16; g.fR.z -= .22; tilt(g.fdL, -.2); }
        if (q.cross) { const m = q.cross * (.6 + .5 * k); g.fdL.x -= Math.abs(m); g.fdR.x += Math.abs(m); g.fL.y += .035; }
        if (q.tuck) { g.fL.z -= .24; g.fR.z -= .24; g.fL.y += .10; g.fR.y += .10; tilt(g.fdL, -.5); tilt(g.fdR, -.5); g.U.z -= .2; }
        if (q.twist) { g.fdL.x += .35 * k; g.fdR.x += .35 * k; }
        if (q.eagle) { g.fL.x += .42 * k; g.fR.x -= .42 * k; g.fL.y -= .25; g.fR.y -= .25; g.fdL.x += .15; g.fdR.x -= .15; set('hL', .85, 1.35, .1); set('hR', -.85, 1.35, .1); g.CU.set(0, 1, .05); g.P.y += .12; }
        if (q.daffy) { g.fL.z += .52 * k; g.fR.z -= .48 * k; g.fL.y -= .10; g.fR.y -= .08; tilt(g.fdL, 1.2 * k); tilt(g.fdR, -1.3 * k); set('hR', -.45, 1.2, .55); set('hL', .55, 1.2, -.3); g.CU.set(0, 1, .05); g.P.y += .12; }
        if (q.iron) { g.fdL.set(-.85 * k, .10, 1); g.fdR.set(.85 * k, .10, 1); g.fL.x = .08; g.fR.x = -.08; g.fL.y += .075 * k; g.fL.z -= .06; g.fR.z -= .06; g.kL.set(.7, .1, 1); g.kR.set(-.7, .1, 1); set('hL', .80, 1.42, .10); set('hR', -.80, 1.42, .10); g.CU.set(0, 1, .12); g.P.y += .10; }
        if (q.scratch) { for (const f of [g.fL, g.fR]) { f.z -= .34 * k; f.y += .10 * k; } tilt(g.fdL, -1.75 * k); tilt(g.fdR, -1.75 * k); g.fdL.x -= .10; g.fdR.x += .10; g.U.z -= .30 * k; g.CU.set(0, 1, -.18 * k); g.P.z += .12; g.P.y += .12; set('hL', .55, 1.62, .30); set('hR', -.55, 1.62, .30); }
        if (q.superman) { for (const f of [g.fL, g.fR]) { f.z -= .74 * k; f.y += .36 * k; } g.fdL.set(-.42 * k, -.75 * k, 1); g.fdR.set(.42 * k, -.75 * k, 1); g.fL.y += .07 * k; g.U.z += .95 * k; g.CU.set(0, 1, 1.25 * k); g.HF.y += .5; g.P.y += .10; set('hL', .24, 1.30, .92); set('hR', -.24, 1.30, .92); }
        if (q.scissor) { const o = Math.sin(t * 7.5), c = Math.cos(t * 7.5); g.fdL.set(-.72 * o * k, .05, 1); g.fdR.set(.72 * o * k, .05, 1); g.fL.x = .13; g.fR.x = -.13; g.fL.y += .09 * Math.max(0, o) * (c > 0 ? 1 : .8); g.fR.y += .05 * Math.max(0, -o); g.fL.z += .16 * c * k; g.fR.z -= .16 * c * k; set('hL', .66, 1.28 + .12 * c, .20 - .2 * c); set('hR', -.66, 1.28 - .12 * c, .20 + .2 * c); g.CU.set(0, 1, .12); g.P.y += .10; }
        if (q.scis) { g.fdL.x -= .55 * k; tilt(g.fdL, -.35); g.fL.z -= .2; g.fL.y += .12; tilt(g.fdR, .35 * k); g.fR.z += .1; }
      } else {
        const yaw = (q.shift || 0) * (.4 + .6 * k), ti = (q.up || 0) * (.35 + .35 * k), L = g.fL, R = g.fR; if (q.up) { L.y += Math.sin(ti) * .26; R.y -= Math.sin(ti) * .26; L.z -= .03; R.z += .0; }
        if (q.bone) { const b = q.bone * k; L.z += .10 * Math.max(0, b); L.y -= .12 * Math.max(0, b); R.z -= .10 * Math.max(0, -b); R.y -= .12 * Math.max(0, -b); }
        if (q.method) { const m = .35 + .65 * k; for (const f of [L, R]) { f.x += .34 * m; f.y += .16 * m; } g.U.x += .55 * m; g.CU.x += .75 * m; g.fuL.set(-.75 * m, 1, 0); g.fuR.set(-.75 * m, 1, 0); g.kL.y -= .9 * m; g.kR.y -= .9 * m; set('hR', -.35, 1.45, -.55); }
        L.x += yaw * .25; R.x -= yaw * .25;
        if (q.shifty) { const o = k * (.8 + .2 * Math.sin(t * 5)); L.x += .24 * o; R.x -= .24 * o; L.z -= .11 * o; R.z += .11 * o; g.fdL.z += .9 * o; g.fdR.z += .9 * o; g.kL.z += .8 * o; g.kR.z += .8 * o; g.CF.z -= .5 * o; set('hL', -.62, 1.22, .42); set('hR', .25, 1.28, -.62); g.P.y += .06; }
        if (q.stiffy) { for (const f of [L, R]) { f.x -= .42 * k; f.y += .24 * k; } g.fuL.set(.75 * k, 1, 0); g.fuR.set(.75 * k, 1, 0); g.U.x += .10; g.CU.x -= .35 * k; g.P.x += .12; }
        if (q.christ) { for (const f of [L, R]) { f.x += .30 * k; f.y += .08 * k; } g.fuL.set(-.55 * k, 1, 0); g.fuR.set(-.55 * k, 1, 0); g.kL.y -= .7 * k; g.kR.y -= .7 * k; g.U.x += .35 * k; g.CU.set(.22 * k, 1, 0); set('hL', -.10, 1.46, .86); set('hR', -.10, 1.46, -.86); g.HF.y += .4; g.P.y += .08; }
        if (q.varial) { L.y += .10; R.y += .10; L.z -= .08; R.z += .08; set('hL', -.35, 1.36, .66); set('hR', -.35, 1.36, -.66); if (this.vT === undefined) this.vT = 0; }
      }
      g.CU.x *= .8; if (G0[1] && !q.method) { const B2 = G0[1] === 'L' ? 1 : G0[1] === 'R' ? -1 : 0; g.CU.z += B ? -.25 * B2 * -1 : .30; g.CU.x += B ? -.28 : B2 * .25; if (B2) { const o = B2 > 0 ? 'hR' : 'hL'; if (B) g[o].set(-.35, 1.30, -B2 * .72); else g[o].set(-B2 * .72, 1.30, -.05); } }
      if (G0[2]) this.reach = G0;
    }
    if (s.fp && s.mode === 'board') { g.hL.y = Math.min(g.hL.y, 1.02); }
    this.steez(s, t, g, set);
    if (s.crash) { const n = (a, b) => Math.sin(t * a + b) * s.crash; for (const [k, m] of [['hL', .45], ['hR', .45], ['fL', .22], ['fR', .22], ['CU', .5], ['HF', .4]]) { g[k].x += m * n(7.1, k.charCodeAt(1)); g[k].y += m * n(5.7, k.charCodeAt(1) * 2) + (k[0] === 'f' ? .15 : 0); g[k].z += m * n(6.3, k.charCodeAt(1) * 3); } }
  }
  // body language: loose, low hands, late looks, held poses
  steez(s, t, g, set) {
    if (s.mode === 'wing' || s.crash) return; const B = s.mode === 'board', G0 = s.grab, k = s.tweak, sw = Math.sin(t * 1.15), sd = this.side ||= 1; if (!s.air) this.side = Math.sin(t * .37) > 0 ? 1 : -1;
    const lerpTo = (v, x, y, z, a) => { v.x += (x - v.x) * a; v.y += (y - v.y) * a; v.z += (z - v.z) * a; };
    if (s.rail) { // hips over the log, shoulders open to where it ends
      const a = -s.railA, c = Math.cos(a), q = Math.sin(a), rot = (v, m) => { const cc = Math.cos(a * m), ss = Math.sin(a * m), x = v.x * cc + v.z * ss, z = v.z * cc - v.x * ss; v.x = x; v.z = z; }; rot(g.CF, .55); rot(g.HF, .92); g.HF.y -= .25; const bal = .10 * Math.sin(t * 5.5);
      if (B) { lerpTo(g.hL, -.22, 1.04 + bal, .74, .85); lerpTo(g.hR, -.02, 1.10 - bal, -.74, .85); } else { lerpTo(g.hL, .72, 1.02 + bal, .10, .85); lerpTo(g.hR, -.72, 1.12 - bal, -.02, .85); g.fL.x += .03; g.fR.x -= .03; } g.P.y -= .05; g.P.z += .16 * s.press; g.CU.z -= .30 * s.press; return;
    }
    // winding up against the coming spin while loading, then throwing it
    this.wind = (this.wind || 0) + (((!s.air && s.charge > .08 ? -s.aim * s.charge : 0) - (this.wind || 0)) * .16); if (Math.abs(this.wind) > .02) { const q = this.wind; g.CF.x += q * .75; g.HF.x -= q * .25; g.CU.x += q * .10; if (B) { g.hL.x += q * .30; g.hR.x += q * .30; } else { g.hL.z -= q * .34; g.hR.z += q * .34; g.hL.x += q * .16; g.hR.x += q * .16; } }
    if (!s.air) {
      const f = s.fp ? .25 : 1, cr = (1 - Math.min(1, s.tuck * 2)) * f; g.CU.x += .05 * sw; g.HF.x += .10 * Math.sin(t * .6);
      if (B) { lerpTo(g.hL, -.10, .86, .46, .55 * cr); lerpTo(g.hR, -.02, .84, -.52, .6 * cr); g.P.y -= .03; g.CU.z -= .06; } else { lerpTo(g.hL, .47, .84 - .1 * s.c, .16, .55 * cr); lerpTo(g.hR, -.47, .84 - .1 * s.c, .16, .55 * cr); g.P.z -= .04; }
      const a = s.after * Math.min(1, (1 - s.after) * 5) * f; if (a > 0) { // ride-out: one hand drags, shoulders drop, head nods
        const L = sd > 0; if (B) { lerpTo(g.hL, -.45, .50, .50, a * .9); lerpTo(g.hR, .22, .92, -.62, a * .9); g.CU.x -= .22 * a; } else { lerpTo(L ? g.hL : g.hR, sd * .66, .46, -.30, a * .9); lerpTo(L ? g.hR : g.hL, -sd * .56, .98, .16, a * .8); g.CU.x += .16 * a * sd; } g.HF.y -= .16 * a * Math.max(0, Math.sin(t * 9)); g.HF.x += .35 * a * sd; g.P.y -= .05 * a; }
      const ch = Math.min(1, s.cheer * 3) * Math.min(1, (1 - s.cheer) * 6) * f; if (ch > 0) { const p = .07 * Math.sin(t * 11); if (B) { lerpTo(g.hL, -.16, 1.78 + p, .30, ch); } else lerpTo(sd > 0 ? g.hR : g.hL, -sd * .30, 1.86 + p, .12, ch); g.CU.z -= .12 * ch; g.HF.y += .2 * ch; }
      return;
    }
    // take-off stretch: hands drive up; landing: legs reach, arms open, eyes on the snow
    const up = Math.max(0, 1 - s.airT / .32), land = s.t2g < .5 ? 1 - s.t2g / .5 : 0; if (up > 0) { const a = up * .75; g.hL.y += .34 * a; g.hR.y += .34 * a; g.CU.z -= .20 * a; g.P.y += .06 * a; g.HF.y += .12 * a; }
    if (land > 0) { const a = land * .85; if (B) { lerpTo(g.hL, -.26, 1.02, .70, a); lerpTo(g.hR, -.10, 1.10, -.72, a); } else { lerpTo(g.hL, .68, 1.00, .22, a); lerpTo(g.hR, -.68, 1.00, .22, a); g.fL.x += .03 * a; g.fR.x -= .03 * a; } g.HF.y -= .30 * a; g.CU.z += .10 * a; return; }
    const turn = Math.max(-1, Math.min(1, s.spin)), as = Math.abs(turn), fl = Math.min(1, Math.abs(s.flip) / 3);
    if (!G0) {
      if (B) { lerpTo(g.hL, -.30, .92 + .06 * sw, .50, .8); lerpTo(g.hR, .10, 1.02, -.62, .8); g.CU.x += .12; const o = .10 * sd * (1 - as); g.fL.x += o; g.fR.x -= o; } // small shifty hang
      else { lerpTo(g.hL, .52, sd > 0 ? .86 : 1.10, sd > 0 ? -.18 : .14, .85); lerpTo(g.hR, -.52, sd > 0 ? 1.10 : .86, sd > 0 ? .14 : -.18, .85); const o = .26 * sd * (1 - as); g.fdL.x += o; g.fdR.x += o; g.CF.x -= o * 1.1; g.HF.x -= o * .8; g.CU.x += .06 * sd; g.fL.z += .07 * sd; g.fR.z -= .07 * sd; }
      if (as > .15) { const L = turn > 0; // wrap the lead arm, let the other trail, look over the shoulder
        if (B) { lerpTo(L ? g.hL : g.hR, -.30, 1.02, L ? .12 : -.12, as * .8); lerpTo(L ? g.hR : g.hL, .16, .96, L ? -.56 : .56, as * .8); } else { lerpTo(L ? g.hR : g.hL, (L ? -1 : 1) * .02, 1.08, .34, as * .8); lerpTo(L ? g.hL : g.hR, (L ? 1 : -1) * .46, .84, -.30, as * .8); } g.HF.x += turn * .8; g.CU.x += turn * .14; }
      if (fl > .3) { const a = fl * .7; if (B) { lerpTo(g.hL, -.34, .82, .40, a); lerpTo(g.hR, -.34, .82, -.40, a); } else { lerpTo(g.hL, .40, .74, .16, a); lerpTo(g.hR, -.40, .74, .16, a); } }
    } else {
      const q = G0[3], hs = G0[1]; if (hs === 'L' || hs === 'R') { const z = hs === 'L' ? 1 : -1; if (B) { const o = z > 0 ? g.hR : g.hL; if (!q.method) lerpTo(o, .06, 1.34 + .10 * k, -z * .78, .8); g.CF.z -= .30 * k * z * .5; } else { const o = z > 0 ? g.hR : g.hL; lerpTo(o, -z * .74, 1.26 + .14 * k, -.30, .85); // free hand floats high behind
          const tw = .34 * k * z; g.fdL.x += tw; g.fdR.x += tw; g.CF.x -= .40 * k * z; g.HF.x -= .55 * k * z; g.CU.x += .12 * k * z; g.P.x -= .03 * z; } }
      g.HF.y -= .12 * k; if (as > .15) g.HF.x += turn * .4;
      // a held grab keeps breathing: poke, ease, poke again
      const br = Math.max(0, s.gT - .45), po = .5 + .5 * Math.sin(br * 4.2 - 1.2), z = hs === 'R' ? -1 : 1; if (br > 0) { if (B) { g.fL.z += .05 * po; g.fR.z -= .05 * po; g.CF.z -= .12 * po * z; } else { g.fdL.y += .10 * po; g.fdR.y -= .06 * po; g.CU.x += .06 * po * z; } g.HF.x += .10 * Math.sin(br * 2.1); }
    }
  }
  update(s, root, dt, t) {
    this.pose(s, t); const p = this.p, stiff = s.air ? 125 : s.after > 0 ? 95 : 190, d = 2 * Math.sqrt(stiff) * .80, n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
    for (const k of this.keys) { const a = p[k], b = this.g[k], v = this.v[k], lag = k[0] === 'h' ? .62 : k === 'HF' ? 1.35 : k[0] === 'C' ? 1.1 : k[0] === 'e' ? .6 : .92, st = stiff * lag, da = d * Math.sqrt(lag) * (k[0] === 'h' ? .86 : 1); if (this.first || !isFinite(a.x)) { a.copy(b); v.set(0, 0, 0); continue; } for (let i = 0; i < n; i++) { v.x += ((b.x - a.x) * st - v.x * da) * h; v.y += ((b.y - a.y) * st - v.y * da) * h; v.z += ((b.z - a.z) * st - v.z * da) * h; a.addScaledVector(v, h); } } this.first = false;
    for (const k of ['ski', 'board', 'wing']) this.w[k] = clamp(this.w[k] + (s.mode === k ? dt * 5 : -dt * 6), 0, 1);
    this.hold = clamp(this.hold + (this.reach ? dt * 4.5 : -dt * 6), 0, 1); if (this.reach) this.lastReach = this.reach;
    const R = this.root.copy(root), B = this.B, J = this.J, loc = {}; const mk = () => new T.Matrix4();
    const pel = basis(mk(), p.U, p.F, p.P), sU = V().addVectors(p.U.clone().normalize(), p.CU.clone().normalize()), sF = V().addVectors(p.F.clone().normalize(), p.CF.clone().normalize());
    const at = (m, rest, o) => V().subVectors(rest, o).applyMatrix4(m), spi = basis(mk(), sU, sF, at(pel, J[1][0], J[0][0])), che = basis(mk(), p.CU, p.CF, at(spi, J[2][0], J[1][0]));
    const nk = at(che, J[3][0], J[2][0]), hu = p.CU.clone().normalize().lerp(V(0, 1, 0), s.mode === 'wing' ? 0 : .7); if (s.mode === 'wing') hu.set(0, 1, .25); const hd = basis(mk(), hu, p.HF, nk);
    [pel, spi, che, hd].forEach((m, i) => { loc[i] = m; });
    for (const [k, i] of [['L', 10], ['R', 13]]) { const h = at(pel, J[i][0], J[0][0]), d = V().subVectors(p['f' + k], h), l = d.length(); if (l > .838) p['f' + k].copy(h).addScaledVector(d, .838 / l); } // gear never leaves the boots
    // gear frames in rider space
    const foot = (k) => { const m = basis(mk(), p['fu' + k], p['fd' + k]); m.setPosition(p['f' + k]); return m; }; const fL = foot('L'), fR = foot('R'); const o = V(0, -.145, 0);
    // basis() keeps up exact; a pitched ski needs forward exact instead
    const fix = (m, k) => { const z = p['fd' + k].clone().normalize(), y = p['fu' + k].clone(); y.addScaledVector(z, -y.dot(z)).normalize(); m.makeBasis(V().crossVectors(y, z), y, z).setPosition(p['f' + k]); }; fix(fL, 'L'); fix(fR, 'R');
    const sk = m => m.clone().multiply(mk().makeTranslation(0, -.145, 0)), SL = sk(fL), SR = sk(fR);
    const bz = V().subVectors(p.fL, p.fR).normalize(), by = V().addVectors(p.fuL, p.fuR); const BD = mk(); by.addScaledVector(bz, -by.dot(bz)).normalize(); BD.makeBasis(V().crossVectors(by, bz), by, bz).setPosition(V().addVectors(p.fL, p.fR).multiplyScalar(.5).addScaledVector(by, -.145).addScaledVector(V().crossVectors(by, bz), -.045));
    if (this.vT !== undefined) { this.vT += dt; const u = clamp(this.vT / .8, 0, 1), e = u * u * (3 - 2 * u); BD.multiply(mk().makeTranslation(0, -.17 * Math.sin(Math.PI * u), 0)).multiply(mk().makeRotationY(e * 2 * Math.PI)); if (u >= 1 && !(s.grab && s.grab[3].varial)) this.vT = undefined; }
    const hand = { L: p.hL.clone(), R: p.hR.clone() };
    if (this.lastReach && this.hold > 0) { const [, hs, tg] = this.lastReach, e = this.hold * this.hold * (3 - 2 * this.hold); if (tg) for (const k of hs) { const q = V(...(k === 'R' && tg.q ? tg.q : tg.p)), m = tg.ski ? ((tg.ski === 'LR' ? k : tg.ski) === 'L' ? SL : SR) : BD; hand[k].lerp(q.applyMatrix4(m), e); } }
    const limb = (i, a, b, pole, l1, l2, ref) => { // two-bone IK
      const D = V().subVectors(b, a), L = clamp(D.length(), .12, (l1 + l2) * .995); D.normalize(); const q = pole.clone().addScaledVector(D, -pole.dot(D)).normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
      const m = a.clone().addScaledVector(D, x).addScaledVector(q, y), e = a.clone().addScaledVector(D, L), r = q.clone().multiplyScalar(ref); loc[i] = basis(mk(), V().subVectors(m, a), r, a); loc[i + 1] = basis(mk(), V().subVectors(e, m), r, m); return e;
    };
    for (const [k, i] of [['L', 4], ['R', 7]]) { const e = limb(i, at(che, J[i][0], J[2][0]), hand[k], p['e' + k], .285, .26, -1); const d = V().setFromMatrixColumn(loc[i + 1], 1), z = V().setFromMatrixColumn(loc[i + 1], 2); loc[i + 2] = basis(mk(), d, z, e); }
    for (const [k, i, f] of [['L', 10, fL], ['R', 13, fR]]) { const e = limb(i, at(pel, J[i][0], J[0][0]), p['f' + k], p['k' + k], .421, .431, 1); loc[i + 2] = f.clone().setPosition(e); }
    for (let i = 0; i < 16; i++) B[i].copy(R).multiply(loc[i]).multiply(this.inv[i]);
    this.head.copy(R).multiply(hd); this.handL = hand.L.clone().applyMatrix4(R); this.handR = hand.R.clone().applyMatrix4(R);
    const pack = (gr, m, w, bend = 0) => { gr.u.uM.value.copy(R).multiply(m).multiply(mk().makeScale(Math.max(.001, w), Math.max(.001, w), Math.max(.001, w))); gr.u.uBend.value = bend; gr.k.forEach(x => x.visible = w > .01); };
    const g = this.gear, W = this.w, bd = s.air ? -.015 : .03 + .05 * Math.abs(s.e) + .04 * s.c; pack(g.sL, SL, W.ski, bd); pack(g.sR, SR, W.ski, bd); pack(g.bL, SL, W.ski); pack(g.bR, SR, W.ski); pack(g.bd, BD, W.board, s.air ? 0 : .04 + .08 * Math.abs(s.e)); pack(g.bbd, BD, W.board);
    for (const [k, i] of [['L', 6], ['R', 9]]) { const pos = V(0, .075, .0).applyMatrix4(loc[i]), sw = s.air ? .9 : .75, dn = V(k === 'L' ? .18 : -.18, -1, -sw - s.tuck * 2.5 - s.speed * .008); const m = basis(mk(), dn.negate(), V(0, 0, 1), pos); pack(g['p' + k], m, W.ski); }
    this.membrane(loc, R, W.wing, t, s); this.u.uSpd.value = clamp(s.speed / 40, 0, 1.4); this.SL = SL; this.SR = SR; this.BD = BD;
  }
  membrane(loc, R, w, t, s) {
    const on = w > .02; this.wing.forEach(m => m.visible = on); if (!on) return; const n = this.nn, P = this.wg.attributes.position.array, W = (i, x, y, z) => V(x, y, z).applyMatrix4(loc[i]); let o = 0; const e = w * w * (3 - 2 * w), q = V();
    const cell = (A0, A1, B0, B1, th, ph) => { const up = V().crossVectors(V().subVectors(B0, A0), V().subVectors(A1, A0)).normalize(); if (up.y < 0) up.negate(); for (const sd of [1, -1]) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++, o += 3) { const u = a / (n - 1), v = b / (n - 1); const l = A0.clone().lerp(A1, v), r = B0.clone().lerp(B1, v); q.copy(l).lerp(r, u); const rib = .75 + .25 * Math.abs(Math.sin(v * 18.85)), foil = Math.pow(Math.sin(Math.PI * Math.pow(v, .6)), .8); q.addScaledVector(up, th * rib * foil * (sd > 0 ? 1.1 : -.35) * Math.sin(Math.PI * clamp(u * .85 + .15, 0, 1)) + .03 * u * v * Math.sin(t * 34 + v * 9 + ph) * .35 + .06 * Math.sin(Math.PI * u) * v); q.applyMatrix4(R); P[o] = q.x; P[o + 1] = q.y; P[o + 2] = q.z; } };
    const hipL = W(0, .15, -.02, 0), hipR = W(0, -.15, -.02, 0);
    for (const [k, i, l, sx] of [['L', 4, 10, 1], ['R', 7, 13, -1]]) { const arm = W(2, sx * .17, .15, 0), wr = V(0, .27, 0).applyMatrix4(loc[i + 1]), kn = V(sx * .07, .30, 0).applyMatrix4(loc[l]); cell(arm, W(0, sx * .16, -.12, 0), arm.clone().lerp(wr, e), W(0, sx * .16, -.12, 0).lerp(kn, e).lerp(wr, .16 * e), .075, i); }
    const cr = W(0, 0, -.08, 0), aL = V(0, .38, 0).applyMatrix4(loc[11]), aR = V(0, .38, 0).applyMatrix4(loc[14]), kL = W(0, .1, -.1, 0), kR = W(0, -.1, -.1, 0); cell(kL, aL, kR, cr.clone().lerp(aR, 1).lerp(aL, 1 - e), .06, 3);
    this.wg.attributes.position.needsUpdate = true; this.wg.computeVertexNormals();
  }
}
export const FITS = {
  block: { n: 'Colour block', j: [.03, .20, .21], k: [.80, .19, .02], a: [.84, .78, .64], p: [.40, .31, .20], hat: 1, pat: 1 },
  dye: { n: 'Tie-dye', j: [.10, .16, .46], k: [.74, .30, .38], a: [.88, .74, .34], p: [.045, .048, .055], hat: 1, pat: 2 },
  camo: { n: 'Camo pants', j: [.66, .36, .03], k: [.66, .36, .03], a: [.05, .05, .05], p: [.16, .17, .09], hat: 1, pat: 3 },
  puffer: { n: 'Black puffer', j: [.022, .024, .028], k: [.03, .032, .036], a: [.70, .06, .03], p: [.46, .44, .40], hat: 1, pat: 4 },
  patrol: { n: 'Classic red', j: [.62, .055, .02], k: [.80, .74, .62], a: [.03, .03, .03], p: [.055, .075, .085], hat: 0, pat: 0 },
};
export { basis, clamp, lerp };
