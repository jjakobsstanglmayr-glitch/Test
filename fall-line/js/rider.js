// The athlete: 16-bone body solved by IK from a pose of vectors, so every stance flows into every other.
import * as T from '../vendor/three.module.min.js';
import { G, mat } from './light.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), t1 = V(), t2 = V(), t3 = V(), t4 = V();
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
function basis(m, up, fwd, pos) { const y = t1.copy(up).normalize(), z = t2.copy(fwd).addScaledVector(y, -fwd.dot(y)).normalize(), x = t3.crossVectors(y, z); m.makeBasis(x, y, z); if (pos) m.setPosition(pos); return m; }
/* ---- tricks: [name, hand(s), target, tweak] ; targets are gear-local ---- */
export const GRABS = {
  ski: {
    L: { n: ['Safety', 'L', { ski: 'L', p: [.07, .02, -.02] }, {}], u: ['Mute', 'L', { ski: 'R', p: [-.05, .02, .22] }, { cross: .5 }], d: ['Japan', 'L', { ski: 'R', p: [.04, .02, -.30] }, { tuck: .5, twist: .5 }], s: ['Nose', 'L', { ski: 'L', p: [0, .05, .46] }, { up: 1 }] },
    R: { n: ['Stale', 'R', { ski: 'R', p: [-.07, .02, -.02] }, {}], u: ['Lead Mute', 'R', { ski: 'L', p: [.05, .02, .22] }, { cross: -.5 }], d: ['Tail', 'R', { ski: 'R', p: [-.03, .02, -.60] }, { back: 1 }], s: ['Critical', 'R', { ski: 'L', p: [0, .05, .42] }, { up: 1, cross: -.35 }] },
    B: { n: ['Truck Driver', 'LR', { ski: 'LR', p: [0, .05, .42] }, { up: 1 }], u: ['Spread Eagle', '', null, { eagle: 1 }], d: ['Screamin’ Seaman', 'R', { ski: 'L', p: [0, .02, -.35] }, { scis: 1 }], s: ['Daffy', '', null, { daffy: 1 }] },
    X: { n: ['Iron Cross', '', null, { iron: 1 }], u: ['Backscratcher', '', null, { scratch: 1 }], d: ['Superman', '', null, { superman: 1 }], s: ['Scissor Kicks', '', null, { scissor: 1 }] }
  },
  board: {
    L: { n: ['Melon', 'L', { p: [.13, .02, .02] }, { bone: .5 }], u: ['Nose', 'L', { p: [0, .06, .62] }, { up: .7 }], d: ['Method', 'L', { p: [.13, .02, .16] }, { method: 1 }], s: ['Mute', 'L', { p: [-.13, .02, .08] }, { shift: .4 }] },
    R: { n: ['Indy', 'R', { p: [-.13, .02, -.02] }, { bone: -.5 }], u: ['Stalefish', 'R', { p: [.13, .02, -.08] }, { shift: -.5 }], d: ['Tail', 'R', { p: [0, .06, -.62] }, { up: -.7 }], s: ['Crail', 'R', { p: [-.04, .06, .54] }, { up: .8 }] },
    B: { n: ['Rocket Air', 'LR', { p: [0, .06, .58] }, { up: 1 }], u: ['Squirrel', 'LR', { p: [.12, .02, .06], q: [-.12, .02, -.06] }, {}], d: ['Japan', 'L', { p: [-.13, .02, .14] }, { method: 1, shift: .5 }], s: ['Suitcase', 'LR', { p: [-.13, .02, .10], q: [-.13, .02, -.10] }, {}] },
    X: { n: ['Shifty', '', null, { shifty: 1 }], u: ['Stiffy', 'R', { p: [-.13, .02, -.02] }, { stiffy: 1 }], d: ['Christ Air', '', null, { christ: 1 }], s: ['Varial 360', '', null, { varial: 1 }] }
  }
};
const MATV = /* glsl */`in vec3 position,normal;in vec4 bi,bw;in vec2 am;uniform mat4 uB[16];uniform float uHide,uSpd;out vec3 P,Nn,Q;out vec2 AM;
void main(){Q=am.y>.5&&am.y<1.5||am.y>2.5&&am.y<3.5?position:vec3(0,.95,0)+(position-vec3(0,.95,0))/.925;AM=am;mat4 m=uB[int(bi.x)]*bw.x+uB[int(bi.y)]*bw.y+uB[int(bi.z)]*bw.z+uB[int(bi.w)]*bw.w;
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
 float cov=uSnow*(.03+.20*up+.30*low+.20*fold)*(m==2?1.25:m==4?.55:m==9?.8:m==3?.75:1.)*(.55+.9*big);
 float body=big*.34+mid*.34+fine*.22+grit*.10,cake=smoothstep(1.02-cov,1.20-cov,body+.38),frost=clamp(cov*1.1,0.,1.)*smoothstep(.42,.72,fine*.5+grit*.5)*.55;
 float sn=max(cake,frost);if(sn>.01){vec3 e=vec3(.004,0,0);float c0=h3(Q*67.+9.);vec3 gb=vec3(h3((Q+e.xyy)*67.+9.)-c0,h3((Q+e.yxy)*67.+9.)-c0,h3((Q+e.yyx)*67.+9.)-c0);n=normalize(n-gb*1.5*cake+(vec3(grit,fine,mid)-.5)*.55*sn);a=mix(a,vec3(.90,.93,.96)*(.86+.14*mid),sn);r=mix(r,.62,sn);sh=mix(sh,.15,sn);ao=mix(ao,min(1.,ao*1.25),cake);}
 O=vec4(atmos(surf(a,n,P,r,f,ao,sh),P),uMe);}`;
const GV = /* glsl */`in vec3 position,normal;uniform mat4 uM;uniform float uBend;out vec3 P,Nn,Q;void main(){Q=position;vec3 q=position;q.y+=uBend*q.z*q.z;vec4 w=uM*vec4(q,1);P=w.xyz;Nn=normalize(mat3(uM)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const GF = /* glsl */`in vec3 P,Nn,Q;uniform int uKind;uniform vec3 cJ,cJ2;uniform float uL;${FAB}
void main(){veil(P);vec3 n=normalize(Nn);vec3 a=vec3(.03);float r=.35,f=.05;
 if(uKind<2){float z=Q.z/uL,w=fwidth(Q.x)+fwidth(Q.z);bool top=Q.y>.004&&uKind<2;
  if(top){float s=sin(z*7.+Q.x*(uKind==1?9.:16.)+1.3*sin(z*5.));a=mix(vec3(.80,.79,.75),cJ,smoothstep(-w*6.,w*6.,s-.15));a=mix(a,vec3(.03),smoothstep(-w*6.,w*6.,s-.72));a=mix(a,cJ2,smoothstep(w*6.,-w*6.,s+.80));}
  else{a=mix(vec3(.04),cJ,smoothstep(.0,.02,sin(z*11.)*.5));r=.25;}
  float k=vnoise(Q.xz*vec2(30.,9.))*.45+vnoise(Q.xz*110.)*.3+vnoise(Q.xz*420.)*.25,edge=smoothstep(.55,1.,abs(Q.x)/(uKind==1?.13:.055));float sn=smoothstep(.72,.90,k+.12*abs(z)+.10*edge)*step(.0,n.y);a=mix(a,vec3(.9,.93,.96),sn*.92);n=normalize(n+vec3(vnoise(Q.xz*110.)-.5,0,vnoise(Q.zx*110.)-.5)*.5*sn);r=mix(r,.65,sn);}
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
    this.J = data.bones.map(b => [V(...b[0]), V(...b[1])]); { const l = i => this.J[i][0].distanceTo(this.J[i][1]); this.arm = [l(4), l(5)]; this.leg = [l(10), l(11)]; } this.B = Array.from({ length: 16 }, () => new T.Matrix4());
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
      const e = s.e, ae = Math.abs(e), tk = s.tuck, a = s.air ? 1 : 0, lead = e * .09, w = .150 + .012 * a - .02 * ae, br = Math.sin(t * 1.3) * .010;
      // hips over the boots, back long, knees doing the work
      set('P', e * .06, lerp(.965, .585, c) + jit(.005, 11) - tk * .14 + br * (1 - c), -.035 - .17 * c - tk * .10); set('U', -e * .12, 1, .08 + .30 * c + tk * .50); set('F', -e * .14, 0, 1);
      set('CU', -e * .46, 1, .20 + .40 * c + tk * 1.35); set('CF', -e * .26, 0, 1); set('HF', e * .42 + s.look * .4, -.10 - .10 * a, 1);
      set('fL', w, .145 + Math.max(0, e) * .055 + a * .15 * c, .015 + lead + .04 * a); set('fR', -w, .145 + Math.max(0, -e) * .055 + a * .15 * c, .015 - lead + .04 * a); set('fdL', .035, .015 + a * .05, 1); set('fdR', -.035, .015 + a * .05, 1); set('fuL', 0, 1, 0); set('fuR', 0, 1, 0);
      // hands low and quiet; the outside one floats forward in a turn, the inside one brushes the snow
      const sway = .035 * Math.sin(t * 1.05), hy = .86 - .16 * c; set('hL', .40 + .05 * Math.max(0, -e), hy + sway - .16 * Math.max(0, e) + .05 * Math.max(0, -e), .25 - .10 * Math.max(0, e) + .10 * Math.max(0, -e)); set('hR', -.40 - .05 * Math.max(0, e), hy - sway - .16 * Math.max(0, -e) + .05 * Math.max(0, e), .25 - .10 * Math.max(0, -e) + .10 * Math.max(0, e));
      if (tk > .05) { g.hL.lerp(V(.13, .74, .52), tk); g.hR.lerp(V(-.13, .74, .52), tk); }
      set('kL', .16, .05, 1); set('kR', -.16, .05, 1); set('eL', .62, -.55, -.50); set('eR', -.62, -.55, -.50);
      if (s.brake > .05) { const k = s.brake; g.CF.x -= .3 * k * (s.bs || 1); g.P.y -= .08 * k; g.hL.y += .10 * k; g.hR.y += .10 * k; }
    } else if (s.mode === 'board') {
      const e = s.e, a = s.air ? 1 : 0, heel = Math.max(0, e), toe = Math.max(0, -e), sway = .035 * Math.sin(t * 1.05), br = Math.sin(t * 1.3) * .010;                    // chest faces -x, left foot leads
      set('P', .035 + .09 * c + .10 * heel - .07 * toe, lerp(.945, .585, c) + jit(.005, 11) + br * (1 - c), -.005); set('U', -.10 - .26 * c - .10 * heel + .06 * toe, 1, .02); set('F', -1, 0, .30);
      set('CU', -.16 - .34 * c - .20 * heel + .10 * toe, 1, .03); set('CF', -.78, 0, .62); set('HF', -.22, -.12 - .10 * a, 1);
      set('fL', .045, .145 + a * .15 * c, .245); set('fR', .045, .145 + a * .15 * c, -.245); set('fdL', -1, 0, .26); set('fdR', -1, 0, -.16); set('fuL', 0, 1, 0); set('fuR', 0, 1, 0);
      set('hL', -.16 + .10 * heel - .16 * toe, .86 - .14 * c + sway - .14 * toe, .46); set('hR', .02 - .14 * heel, .88 - .14 * c - sway - .10 * heel, -.46);
      set('kL', -1, .05, .42); set('kR', -1, .05, -.30); set('eL', .55, -.60, .30); set('eR', .55, -.60, -.40);
    } else {
      const f = s.flare || 0, r = s.roll || 0, k = s.tuckW || 0, w = Math.sin(t * 9) * .008 * sp;         // prone, belly down, arms and legs spread
      set('P', 0, .90, -.05); set('U', 0, .06 + f * .12, 1); set('F', 0, -1, .06); set('CU', 0, .10 - f * .10, 1); set('CF', 0, -1, .10); set('HF', r * .25, -.25 + f * .3, 1);
      const sx = lerp(.70, .24, k); set('hL', sx, .92 + w + f * .06 - r * .05, lerp(.13, -.28, k)); set('hR', -sx, .92 - w + f * .06 + r * .05, lerp(.13, -.28, k));
      const lx = lerp(.36, .11, k); set('fL', lx, .95 - f * .10 + w, -.93); set('fR', -lx, .95 - f * .10 - w, -.93); set('fdL', .25, -.35, -1); set('fdR', -.25, -.35, -1); set('fuL', 0, 1, -.35); set('fuR', 0, 1, -.35); set('kL', .1, -1, .1); set('kR', -.1, -1, .1); set('eL', .1, .5, -.6); set('eR', -.1, .5, -.6);
    }
    if (s.mode !== 'wing' && !s.air) { const k = (s.steep || 0) * (1 - .6 * s.tuck), b = s.mode === 'board' ? .6 : 1; g.CU.z -= 1.02 * k * b; g.U.z -= .52 * k * b; g.HF.y += .34 * k; g.P.z -= .13 * k * b; g.hL.z -= .20 * k * b; g.hR.z -= .20 * k * b; } // stay stacked over the feet on steep ground
    if (s.fp && s.mode !== 'wing') { if (s.mode === 'ski') { if (!s.air) for (const [h, d] of [[g.hL, 1], [g.hR, -1]]) { h.y = Math.min(h.y + .24, 1.10); h.z += .30 + .20 * (s.steep || 0); h.x -= d * .05; } } else { g.hL.y = Math.min(g.hL.y, .92); g.hL.x -= .22; g.hL.z += .06; } } // keep the arms at the edge of the goggles
    const G0 = s.grab; this.reach = null;
    if (G0 && s.mode !== 'wing') {
      const q = G0[3], k = s.tweak, B = s.mode === 'board'; g.fL.y += .13; g.fR.y += .13; const nose = (q.up || 0) - (q.back || 0);
      const tilt = (d, a) => { d.y += Math.sin(a); };
      if (!B) {
        if (q.up) { tilt(g.fdL, .62 * k * q.up + .42); tilt(g.fdR, .62 * k * q.up + .42); g.fL.z += .10; g.fR.z += .10; g.fL.y += .06; g.fR.y += .06; }
        if (q.back) { tilt(g.fdR, -.5 - .3 * k); g.fR.y += .16; g.fR.z -= .22; tilt(g.fdL, -.2); }
        if (q.cross) this.crossed(g, Math.min(1, s.gT / .35) * (.62 + .22 * k), q.cross > 0 ? 1 : -1);
        if (q.tuck) { g.fL.z -= .24; g.fR.z -= .24; g.fL.y += .10; g.fR.y += .10; tilt(g.fdL, -.5); tilt(g.fdR, -.5); g.U.z -= .2; }
        if (q.twist) { g.fdL.x += .35 * k; g.fdR.x += .35 * k; }
        if (q.eagle) { g.fL.x += .42 * k; g.fR.x -= .42 * k; g.fL.y -= .25; g.fR.y -= .25; g.fdL.x += .15; g.fdR.x -= .15; set('hL', .62, 1.16, -.04); set('hR', -.62, 1.08, .06); g.CU.set(.06, 1, .04); g.P.y += .14; }
        if (q.daffy) { g.fL.z += .52 * k; g.fR.z -= .48 * k; g.fL.y -= .10; g.fR.y -= .08; tilt(g.fdL, 1.2 * k); tilt(g.fdR, -1.3 * k); set('hR', -.36, 1.02, .42); set('hL', .50, 1.00, -.24); g.CU.set(0, 1, .05); g.P.y += .12; }
        if (q.iron) { const u = Math.min(1, s.gT / .42), x = (u < 1 ? u * u * (3 - 2 * u) : 1) * (.80 + .20 * k + .07 * Math.sin(s.gT * 2.6)); this.crossed(g, x, 1); g.fL.z -= .14 * x; g.fR.z -= .20 * x; g.fdL.y -= .30 * x; g.fdR.y -= .30 * x; g.P.z += .05 * x; const o = Math.sin(s.gT * 2.1); set('hL', .56, 1.02 + .10 * x + .05 * o, -.06 - .10 * x); set('hR', -.56, .98 + .04 * x - .05 * o, .04 - .04 * x); g.CU.set(.10 * o, 1, .10 - .10 * x); g.CF.x += .16 * o; g.HF.x -= .10 * o; g.P.y += .08; }
        if (q.scratch) { for (const f of [g.fL, g.fR]) { f.z -= .34 * k; f.y += .10 * k; } tilt(g.fdL, -1.75 * k); tilt(g.fdR, -1.75 * k); g.fdL.x -= .10; g.fdR.x += .10; g.U.z -= .30 * k; g.CU.set(0, 1, -.18 * k); g.P.z += .12; g.P.y += .12; set('hL', .50, 1.34, .22); set('hR', -.50, 1.24, .26); }
        if (q.superman) { for (const f of [g.fL, g.fR]) { f.z -= .74 * k; f.y += .36 * k; } g.fdL.set(-.42 * k, -.75 * k, 1); g.fdR.set(.42 * k, -.75 * k, 1); g.fL.y += .07 * k; g.U.z += .95 * k; g.CU.set(0, 1, 1.25 * k); g.HF.y += .5; g.P.y += .10; set('hL', .30, 1.20, .66); set('hR', -.42, 1.02, .44); }
        if (q.scissor) { const h = s.gT * 5.6, o = Math.sin(h), x = Math.pow(Math.abs(o), .75) * Math.min(1, k + .3); this.crossed(g, x * .92, o > 0 ? 1 : -1); const w = o * .17; g.fL.z += w - .06; g.fR.z -= w + .06; g.fdL.y -= .10; g.fdR.y -= .10; set('hL', .48, .96 - .08 * o, .06 - .24 * o); set('hR', -.48, .96 + .08 * o, .06 + .24 * o); g.CF.x -= .30 * o; g.HF.x += .22 * o; g.CU.set(.06 * o, 1, .10); g.P.y += .08 + .025 * Math.cos(2 * h); }
        if (q.scis) { g.fdL.x -= .55 * k; tilt(g.fdL, -.35); g.fL.z -= .2; g.fL.y += .12; tilt(g.fdR, .35 * k); g.fR.z += .1; }
      } else {
        const yaw = (q.shift || 0) * (.4 + .6 * k), ti = (q.up || 0) * (.50 + .42 * k), L = g.fL, R = g.fR; if (q.up) { L.y += Math.sin(ti) * .26; R.y -= Math.sin(ti) * .26; L.z -= .03; R.z += .0; }
        if (q.bone) { const b = q.bone * k; L.z += .10 * Math.max(0, b); L.y -= .12 * Math.max(0, b); R.z -= .10 * Math.max(0, -b); R.y -= .12 * Math.max(0, -b); }
        if (q.method) { const m = .35 + .65 * k; for (const f of [L, R]) { f.x += .36 * m; f.y += .22 * m; } g.U.x += .50 * m; g.CU.x += .62 * m; g.CF.z += .35 * m; g.HF.y += .22 * m; L.z -= .05 * m; R.z -= .10 * m; g.fuL.set(-.75 * m, 1, 0); g.fuR.set(-.75 * m, 1, 0); g.kL.y -= .9 * m; g.kR.y -= .9 * m; }
        L.x += yaw * .25; R.x -= yaw * .25;
        if (q.shifty) { const o = k * (.8 + .2 * Math.sin(t * 5)); L.x += .24 * o; R.x -= .24 * o; L.z -= .11 * o; R.z += .11 * o; g.fdL.z += .9 * o; g.fdR.z += .9 * o; g.kL.z += .8 * o; g.kR.z += .8 * o; g.CF.z -= .5 * o; set('hL', -.40, .98, .34); set('hR', .20, 1.02, -.44); g.P.y += .06; }
        if (q.stiffy) { for (const f of [L, R]) { f.x -= .42 * k; f.y += .24 * k; } g.fuL.set(.75 * k, 1, 0); g.fuR.set(.75 * k, 1, 0); g.U.x += .10; g.CU.x -= .35 * k; g.P.x += .12; }
        if (q.christ) { for (const f of [L, R]) { f.x += .30 * k; f.y += .08 * k; } g.fuL.set(-.55 * k, 1, 0); g.fuR.set(-.55 * k, 1, 0); g.kL.y -= .7 * k; g.kR.y -= .7 * k; g.U.x += .35 * k; g.CU.set(.22 * k, 1, 0); set('hL', -.02, 1.22, .66); set('hR', .06, 1.12, -.66); g.HF.y += .4; g.P.y += .08; }
        if (q.varial) { L.y += .10; R.y += .10; L.z -= .08; R.z += .08; set('hL', -.22, 1.12, .56); set('hR', -.10, 1.08, -.56); if (this.vT === undefined) this.vT = 0; }
      }
      if (G0[2]) this.reach = G0;
    }
    if (s.fp && s.mode === 'board') { g.hL.y = Math.min(g.hL.y, 1.02); }
    this.steez(s, t, g, set); if (this.reach) { this.fold(g); if (!s.grab[3].method) { const K = s.mode === 'ski'; g.kL.y += K ? .40 : .35; g.kR.y += K ? .40 : .35; if (K && !s.grab[3].cross) { g.kL.x += .38; g.kR.x -= .38; } } } /* knees to the chest, never through the gear */
    if (s.crash) { const n = (a, b) => Math.sin(t * a + b) * s.crash; for (const [k, m] of [['hL', .45], ['hR', .45], ['fL', .22], ['fR', .22], ['CU', .5], ['HF', .4]]) { g[k].x += m * n(7.1, k.charCodeAt(1)); g[k].y += m * n(5.7, k.charCodeAt(1) * 2) + (k[0] === 'f' ? .15 : 0); g[k].z += m * n(6.3, k.charCodeAt(1) * 3); } }
  }
  /** skis in an X: toes and knees turn in together, boots stay side by side, `top` ski rides over the other */
  crossed(g, x, top) {
    g.fdL.x -= .66 * x; g.fdR.x += .66 * x; g.fL.x = .150 - .015 * x; g.fR.x = -.150 + .015 * x; g[top > 0 ? 'fL' : 'fR'].y += .085 * x; g[top > 0 ? 'fL' : 'fR'].z += .05 * x;
    g.kL.set(.10 - .26 * x, .10, 1); g.kR.set(-.10 + .26 * x, .10, 1);
  }
  // body language: loose, low hands, late looks, held poses
  steez(s, t, g, set) {
    if (s.mode === 'wing' || s.crash) return; const B = s.mode === 'board', G0 = s.grab, k = s.tweak, sw = Math.sin(t * 1.15), sd = this.side ||= 1; if (!s.air) this.side = Math.sin(t * .37) > 0 ? 1 : -1;
    const lerpTo = (v, x, y, z, a) => { v.x += (x - v.x) * a; v.y += (y - v.y) * a; v.z += (z - v.z) * a; };
    if (s.rail) { // hips over the log, shoulders open to where it ends
      const a = -s.railA, c = Math.cos(a), q = Math.sin(a), rot = (v, m) => { const cc = Math.cos(a * m), ss = Math.sin(a * m), x = v.x * cc + v.z * ss, z = v.z * cc - v.x * ss; v.x = x; v.z = z; }; rot(g.CF, .55); rot(g.HF, .92); g.HF.y -= .25; const bal = .10 * Math.sin(t * 5.5);
      if (B) { lerpTo(g.hL, -.22, 1.04 + bal, .74, .85); lerpTo(g.hR, -.02, 1.10 - bal, -.74, .85); } else { lerpTo(g.hL, .72, 1.02 + bal, .10, .85); lerpTo(g.hR, -.72, 1.12 - bal, -.02, .85); g.fL.x += .03; g.fR.x -= .03; } g.P.y -= .05; g.P.z += .16 * s.press; g.CU.z -= .30 * s.press; return;
    }
    // winding up against the coming spin while loading, then letting it go
    this.wind = (this.wind || 0) + (((!s.air && s.charge > .08 ? -s.aim * s.charge : 0) - (this.wind || 0)) * .14); if (Math.abs(this.wind) > .02) { const q = this.wind; g.CF.x += q * .62; g.HF.x -= q * .20; if (B) { g.hL.x += q * .22; g.hR.x += q * .22; } else { g.hL.z -= q * .26; g.hR.z += q * .26; } }
    if (!s.air) {
      const f = s.fp ? .25 : 1, a = s.after * Math.min(1, (1 - s.after) * 4) * f, ch = Math.min(1, s.cheer * 3) * Math.min(1, (1 - s.cheer) * 6) * f, L = sd > 0; g.CU.x += .045 * sw; g.HF.x += .08 * Math.sin(t * .6); g.HF.y += .03 * Math.sin(t * .8);
      if (a > 0) { // ride-out: stand tall, let one hand trail through the snow, look back at it
        g.P.y += .03 * a; if (B) { lerpTo(g.hL, -.24, .80, .52, a * .8); lerpTo(g.hR, .26, .70, -.50, a * .9); g.CF.z -= .20 * a; } else { const h = L ? g.hL : g.hR, o = L ? g.hR : g.hL; lerpTo(h, sd * .50, .62, -.22, a * .9); lerpTo(o, -sd * .42, .84, .16, a * .7); g.CF.x += .24 * a * sd; g.CU.x += .10 * a * sd; } g.HF.x += .40 * a * sd; g.HF.y -= .10 * a * Math.max(0, Math.sin(t * 7)); }
      if (ch > 0) { const p = .05 * Math.sin(t * 8); if (B) lerpTo(g.hL, -.12, 1.42 + p, .30, ch); else lerpTo(L ? g.hR : g.hL, -sd * .34, 1.42 + p, .20, ch); g.CU.z -= .08 * ch; }
      return;
    }
    const up = Math.max(0, 1 - s.airT / .34), land = s.t2g < .5 ? 1 - s.t2g / .5 : 0, turn = Math.max(-1, Math.min(1, s.spin)), as = Math.abs(turn), fl = Math.min(1, Math.abs(s.flip) / 3), drift = Math.sin(t * 1.6);
    if (!G0) { // floating: shoulders heavy, hands at the hips, skis a touch off axis
      if (B) { lerpTo(g.hL, -.20, .86 + .03 * drift, .46, .9); lerpTo(g.hR, .12, .90 - .03 * drift, -.46, .9); const o = .11 * sd * (1 - as); g.fL.x += o; g.fR.x -= o; g.CF.z -= .10 * sd; }
      else { lerpTo(g.hL, .46, .84 + .04 * drift, sd > 0 ? -.10 : .12, .9); lerpTo(g.hR, -.46, .84 - .04 * drift, sd > 0 ? .12 : -.10, .9); const o = .20 * sd * (1 - as); g.fdL.x += o; g.fdR.x += o; g.CF.x -= o * .9; g.HF.x -= o * .6; g.fL.z += .06 * sd; g.fR.z -= .06 * sd; }
      if (as > .12) { const l = turn > 0, lead = l ? (B ? g.hL : g.hR) : (B ? g.hR : g.hL), tr = l ? (B ? g.hR : g.hL) : (B ? g.hL : g.hR); // leading arm falls across the hip, the other trails; the head goes first
        if (B) { lerpTo(lead, -.26, .80, l ? .16 : -.16, as * .85); lerpTo(tr, .20, .84, l ? -.44 : .44, as * .85); g.CF.x += .22 * turn; g.CF.z += .20 * turn; } else { lerpTo(lead, (l ? -1 : 1) * .12, .78, .26, as * .85); lerpTo(tr, (l ? 1 : -1) * .42, .80, -.24, as * .85); g.CF.x += .42 * turn; } g.HF.x += turn * (B ? .9 : 1.15); g.CU.x += turn * .10; g.HF.y -= .08 * as; }
      if (fl > .3) { const a = fl * (1 - land); if (B) { lerpTo(g.hL, -.26, .62, .30, a); lerpTo(g.hR, -.26, .62, -.30, a); g.CU.x -= .16 * a; } else { lerpTo(g.hL, .24, .60, .26, a); lerpTo(g.hR, -.24, .60, .26, a); g.CU.z += .22 * a; } g.HF.y += (s.flip < 0 ? .75 : -.35) * a; } // tucked, hands on the shins, eyes hunting for the horizon
    } else {
      const q = G0[3], hs = G0[1], one = hs === 'L' ? 1 : hs === 'R' ? -1 : 0, br = Math.max(0, s.gT - .45), po = .5 + .5 * Math.sin(br * 3.2 - 1.2); g.HF.y -= .10 * k; if (as > .12) { g.HF.x += turn * .7; g.CF.x += turn * .15; }
      if (one) { const o = one > 0 ? g.hR : g.hL; // the free arm just hangs out: soft elbow, a little behind
        if (B) { lerpTo(o, one > 0 ? .16 : -.12, .98 + .05 * drift, -one * .50, .95); g.CU.z += .20 * one * k; } else { lerpTo(o, -one * .62, .80 + .05 * drift, -.10, .95); const tw = .30 * k * one; g.fdL.x += tw; g.fdR.x += tw; g.CF.x -= .26 * k * one; g.HF.x -= .34 * k * one; g.CU.x += .16 * k * one; } }
      if (br > 0) { if (B) { g.fL.z += .04 * po; g.fR.z -= .04 * po; g.CF.z -= .10 * po * (one || 1); } else { g.fdL.y += .08 * po; g.fdR.y -= .05 * po; } }
    }
    if (up > 0) { const a = up * .8; g.hL.y += .16 * a; g.hR.y += .16 * a; g.CU.z -= .12 * a; g.P.y += .03 * a; } // stretch off the lip
    if (land > 0 && !G0) { const a = land * .8; if (B) { lerpTo(g.hL, -.20, .90, .54, a); lerpTo(g.hR, .02, .94, -.54, a); } else { lerpTo(g.hL, .54, .90, .20, a); lerpTo(g.hR, -.54, .90, .20, a); } g.HF.y -= .26 * a; }
  }
  /** weight and rhythm on top of the pose: legs swallow bumps, arms lag behind, turns breathe */
  live(s, root, dt, t) {
    const g = this.g, m = root.elements, L = this.lf ||= { p: V(), v: V(), a: V(), lo: V(), d: 0, e: 0, ed: 0, pp: 9, sd: 1, n: 0 }; if (!(dt > 0)) return;
    const np = V(m[12], m[13], m[14]), nv = V().subVectors(np, L.p).divideScalar(dt); if (np.distanceTo(L.p) > 4 || !L.n) { L.p.copy(np); L.v.set(0, 0, 0); L.a.set(0, 0, 0); L.lo.set(0, 0, 0); L.n = 1; L.e = s.e; return; } if (L.n < 3) { L.n++; L.p.copy(np); L.v.copy(nv); return; }
    const ac = V().subVectors(nv, L.v).divideScalar(dt); if (ac.length() > 32) ac.setLength(32); L.p.copy(np); L.v.copy(nv); L.a.lerp(ac, 1 - Math.exp(-16 * dt)); L.lo.lerp(L.a, 1 - Math.exp(-1.6 * dt)); L.d += s.speed * dt;
    const rate = (s.e - L.e) / dt; L.e = s.e; L.ed += (rate - L.ed) * (1 - Math.exp(-9 * dt)); if (s.crash || s.mode === 'wing') return;
    const B = s.mode === 'board', f = s.fp ? .3 : 1, h = V().subVectors(L.a, L.lo), ax = (o) => clamp((h.x * m[o] + h.y * m[o + 1] + h.z * m[o + 2]) * f, -22, 22), X = ax(0), Y = ax(4), Z = ax(8);
    // what the root does, the loose parts do later
    for (const k of ['hL', 'hR']) { const o = this.reach && this.reach[1].includes(k[1]) ? 0 : 1; g[k].x -= X * .0085 * o; g[k].y -= Y * .0095 * o; g[k].z -= Z * .0085 * o; } g.CU.x -= X * .013; g.CU.z -= Z * .013 - Math.max(0, Y) * .006; g.P.y -= Y * .0045; g.P.x -= X * .0022; g.HF.y -= Y * .010;
    if (s.rail) return;
    if (!s.air) {
      const v = Math.min(1, s.speed / 16) * f * (1 - .45 * s.tuck), d = L.d, w = (l, p) => Math.sin(d * 6.2832 / l + p), bl = .6 * w(11, 0) + .4 * w(6.3, 1.7), br = .6 * w(11, .9) + .4 * w(6.9, 3.1), sw = w(27, .4) + .6 * w(43, 2), ae = Math.abs(s.e), q = 1 - Math.min(1, ae * 1.6);
      // knees pump under a quiet head
      if (B) { g.fL.y += .016 * bl * v; g.fR.y += .016 * br * v; } else { g.fL.y += .020 * bl * v; g.fR.y += .020 * br * v; g.fL.z += (.045 * sw * q + .018 * bl) * v; g.fR.z -= (.045 * sw * q + .018 * br) * v; g.fdL.y += .02 * br * v; g.fdR.y += .02 * bl * v; }
      g.P.y += (-.028 * (w(11, .9) + .5 * w(17, 2.2)) - .018 * w(6.6, .5)) * v; g.CU.z += (.055 * w(11, 1.9) + .04 * w(29, 0)) * v; g.P.z += .018 * w(17, .3) * v;
      // weight wanders from foot to foot when nothing else is going on
      if (B) { g.P.z += .055 * sw * q * v; g.CF.z += .13 * sw * q * v; g.CU.z += .07 * sw * q * v; g.hL.y += .05 * w(19, 1) * v; g.hR.y -= .06 * w(23, 0) * v; g.hL.x -= .05 * sw * v; g.hR.x += .06 * sw * v; } else { g.P.x += .030 * sw * q * v; g.CU.x -= .085 * sw * q * v; g.CF.x += .13 * w(27, 1.3) * q * v; g.hL.z += .06 * w(19, 1) * v; g.hR.z -= .06 * w(19, 1.8) * v; g.hL.y += .035 * w(13, .4) * v; g.hR.y += .035 * w(13, 2.6) * v; g.hL.x += .03 * sw * v; g.hR.x += .03 * sw * v; }
      // turns: come up between them, sink and angulate through them
      const un = Math.min(1, Math.abs(L.ed) / 3.2) * (1 - Math.min(1, ae)) * f; g.P.y += .085 * un - .035 * ae * f; g.HF.x += clamp(L.ed * .10, -.35, .35) * f; g.P.x += s.e * (B ? 0 : .055) * f; if (B) { g.CF.z += clamp(L.ed * .05, -.2, .2) * f; g.hL.x += clamp(L.ed * .035, -.12, .12) * f; g.hR.x -= clamp(L.ed * .045, -.16, .16) * f; }
      if (!B) { // pole touch into every new turn
        const sd = s.e > .16 ? 1 : s.e < -.16 ? -1 : 0; if (sd && sd !== L.sd) { L.sd = sd; if (L.pp > .7) L.pp = 0; } L.pp += dt; const u = L.pp / .55; if (u < 1 && s.tuck < .3) { const a = Math.sin(Math.PI * Math.pow(u, .7)) * f, hd = L.sd > 0 ? g.hL : g.hR, od = L.sd > 0 ? g.hR : g.hL; hd.z += .22 * a; hd.y += .10 * a * Math.cos(Math.PI * u); hd.x += .05 * L.sd * a; od.z -= .08 * a; g.CU.z += .07 * a; }
      }
    } else {
      // air: legs come up, hang, reach; arms ride the balance
      const T0 = s.airT + Math.max(.05, s.t2g), u = clamp(s.airT / T0, 0, 1), arc = Math.sin(Math.PI * u), G0 = s.grab, a = s.airT, fl = Math.min(1, Math.abs(s.flip) / 3), n = (G0 ? .4 : 1) * (1 - .6 * fl) * f, o1 = 1.7 * Math.sin(a * 3.7 + .4), o2 = 1.7 * Math.sin(a * 2.6 + 1.6), o3 = 1.5 * Math.sin(a * 4.9);
      if (!G0) { g.fL.y += .17 * arc * f; g.fR.y += .13 * arc * f; g.fL.z += .035 * arc; g.fR.z += .02 * arc; }
      if (B) { g.fL.y += .035 * o1 * n; g.fR.y -= .035 * o1 * n; g.CF.z += .16 * o2 * n; } else { g.fL.z += .055 * o1 * n; g.fR.z -= .055 * o1 * n; g.fL.y += .022 * o3 * n; g.fR.y -= .022 * o3 * n; g.fdL.y += .07 * o2 * n; g.fdR.y += .07 * o1 * n; g.CF.x += .12 * o2 * n; }
      g.CU.x += .07 * o2 * n; g.CU.z += .07 * o1 * n + .10 * arc * n; g.HF.x -= .10 * o2 * n; const hs = this.reach ? this.reach[1] : ''; if (!hs.includes('L')) { g.hL.y += (.10 * arc + .055 * o1) * f; g.hL.z += .075 * Math.cos(a * 3.3) * f; } if (!hs.includes('R')) { g.hR.y += (.08 * arc - .055 * o1) * f; g.hR.z -= .075 * Math.cos(a * 3.3) * f; }
      if (G0) { const p = Math.sin(s.gT * 2.4); g.P.z += .025 * p; g.CU.x += .06 * p; g.fL.y += .025 * p; g.fR.y += .025 * p; }
    }
  }
  /** knees and gear come up to the hand; the back only gives what is left */
  fold(g) {
    const J = this.J, len = this.arm[0] + this.arm[1], [, hs, tg] = this.reach, mk = () => new T.Matrix4(), at = (m, a, o) => V().subVectors(a, o).applyMatrix4(m); if (!tg) return;
    for (let n = 0; n < 7; n++) {
      const pel = basis(mk(), g.U, g.F, g.P), sU = g.U.clone().normalize().add(g.CU.clone().normalize()), sF = g.F.clone().normalize().add(g.CF.clone().normalize()), spi = basis(mk(), sU, sF, at(pel, J[1][0], J[0][0])), che = basis(mk(), g.CU, g.CF, at(spi, J[2][0], J[1][0])); let need = 0, dir = V();
      for (const k of hs) { const sh = at(che, J[k === 'L' ? 4 : 7][0], J[2][0]), q = this.grip(g, k, tg), d = V().subVectors(q, sh), o = d.length() - len * .95; if (o > need) { need = o; dir.copy(d).normalize(); } }
      if (need < .005) break; const up = Math.min(need * .62, Math.max(0, g.P.y - (this.mode === 'ski' ? .24 : .16) - Math.max(g.fL.y, g.fR.y))); g.fL.y += up; g.fR.y += up; if (this.mode === 'ski') { g.fL.z += up * .35; g.fR.z += up * .35; } const r = need - up * .8; g.CU.x += dir.x * r * 1.5; g.CU.z += dir.z * r * 1.5; if (up < .004) { g.CU.x += dir.x * r * 1.2; g.CU.z += dir.z * r * 1.2; g.P.y -= r * .25; } const l = Math.hypot(g.CU.x, g.CU.z); if (l > .85) { g.CU.x *= .85 / l; g.CU.z *= .85 / l; }
    }
  }
  /** where the palm closes on the gear, in rider space */
  grip(p, k, tg) {
    const q = V(...(k === 'R' && tg.q ? tg.q : tg.p)); if (tg.ski) { const f = (tg.ski === 'LR' ? k : tg.ski), z = p['fd' + f].clone().normalize(), y = p['fu' + f].clone(); y.addScaledVector(z, -y.dot(z)).normalize(); const x = V().crossVectors(y, z); return p['f' + f].clone().addScaledVector(y, q.y - .145 + .055).addScaledVector(x, q.x).addScaledVector(z, q.z); }
    const z = V().subVectors(p.fL, p.fR).normalize(), y = V().addVectors(p.fuL, p.fuR); y.addScaledVector(z, -y.dot(z)).normalize(); const x = V().crossVectors(y, z); return V().addVectors(p.fL, p.fR).multiplyScalar(.5).addScaledVector(y, q.y - .145 + .05).addScaledVector(x, q.x - .045).addScaledVector(z, q.z);
  }
  update(s, root, dt, t) {
    this.mode = s.mode; if (s.grab) { const q = s.grab[3], x = q.iron || q.scissor || q.cross || q.scis || q.daffy || q.eagle || q.superman || q.scratch; if (!s.air || s.t2g < (x ? .40 : .24)) s.grab = null; } /* let go and straighten out before touchdown */ this.pose(s, t); this.live(s, root, dt, t); const p = this.p, stiff = s.air ? 92 : s.after > 0 ? 70 : 150, d = 2 * Math.sqrt(stiff) * .80, n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
    for (const k of this.keys) { const a = p[k], b = this.g[k], v = this.v[k], lag = k[0] === 'h' ? .50 : k === 'HF' ? 1.2 : k[0] === 'C' ? .72 : k[0] === 'e' ? .5 : k === 'P' ? 1 : 1.35, st = stiff * lag, da = d * Math.sqrt(lag) * (k[0] === 'h' ? .66 : k[0] === 'C' ? .80 : 1); if (this.first || !isFinite(a.x)) { a.copy(b); v.set(0, 0, 0); continue; } for (let i = 0; i < n; i++) { v.x += ((b.x - a.x) * st - v.x * da) * h; v.y += ((b.y - a.y) * st - v.y * da) * h; v.z += ((b.z - a.z) * st - v.z * da) * h; a.addScaledVector(v, h); } } this.first = false;
    for (const k of ['ski', 'board', 'wing']) this.w[k] = clamp(this.w[k] + (s.mode === k ? dt * 5 : -dt * 6), 0, 1);
    this.hold = clamp(this.hold + (this.reach ? dt * 4.5 : -dt * 6), 0, 1); if (this.reach) this.lastReach = this.reach;
    const R = this.root.copy(root), B = this.B, J = this.J, loc = {}; const mk = () => new T.Matrix4();
    const pel = basis(mk(), p.U, p.F, p.P), sU = V().addVectors(p.U.clone().normalize(), p.CU.clone().normalize()), sF = V().addVectors(p.F.clone().normalize(), p.CF.clone().normalize());
    const at = (m, rest, o) => V().subVectors(rest, o).applyMatrix4(m), spi = basis(mk(), sU, sF, at(pel, J[1][0], J[0][0])), che = basis(mk(), p.CU, p.CF, at(spi, J[2][0], J[1][0]));
    const nk = at(che, J[3][0], J[2][0]), hu = p.CU.clone().normalize().lerp(V(0, 1, 0), s.mode === 'wing' ? 0 : .7); if (s.mode === 'wing') hu.set(0, 1, .25); const hd = basis(mk(), hu, p.HF, nk);
    [pel, spi, che, hd].forEach((m, i) => { loc[i] = m; });
    for (const [k, i] of [['L', 10], ['R', 13]]) { const h = at(pel, J[i][0], J[0][0]), d = V().subVectors(p['f' + k], h), l = d.length(); const mx = (this.leg[0] + this.leg[1]) * .985; if (l > mx) p['f' + k].copy(h).addScaledVector(d, mx / l); } // gear never leaves the boots
    // gear frames in rider space
    const foot = (k) => { const m = basis(mk(), p['fu' + k], p['fd' + k]); m.setPosition(p['f' + k]); return m; }; const fL = foot('L'), fR = foot('R'); const o = V(0, -.145, 0);
    // basis() keeps up exact; a pitched ski needs forward exact instead
    const fix = (m, k) => { const z = p['fd' + k].clone().normalize(), y = p['fu' + k].clone(); y.addScaledVector(z, -y.dot(z)).normalize(); m.makeBasis(V().crossVectors(y, z), y, z).setPosition(p['f' + k]); }; fix(fL, 'L'); fix(fR, 'R');
    const sk = m => m.clone().multiply(mk().makeTranslation(0, -.145, 0)), SL = sk(fL), SR = sk(fR);
    const bz = V().subVectors(p.fL, p.fR).normalize(), by = V().addVectors(p.fuL, p.fuR); const BD = mk(); by.addScaledVector(bz, -by.dot(bz)).normalize(); BD.makeBasis(V().crossVectors(by, bz), by, bz).setPosition(V().addVectors(p.fL, p.fR).multiplyScalar(.5).addScaledVector(by, -.145).addScaledVector(V().crossVectors(by, bz), -.045));
    if (this.vT !== undefined) { this.vT += dt; const u = clamp(this.vT / .8, 0, 1), e = u * u * (3 - 2 * u); BD.multiply(mk().makeTranslation(0, -.17 * Math.sin(Math.PI * u), 0)).multiply(mk().makeRotationY(e * 2 * Math.PI)); if (u >= 1 && !(s.grab && s.grab[3].varial)) this.vT = undefined; }
    const hand = { L: p.hL.clone(), R: p.hR.clone() };
    if (this.lastReach && this.hold > 0) { const [, hs, tg] = this.lastReach, e = this.hold * this.hold * (3 - 2 * this.hold); if (tg) for (const k of hs) hand[k].lerp(this.grip(p, k, tg), e); }
    const limb = (i, a, b, pole, l1, l2, ref) => { // two-bone IK
      const D = V().subVectors(b, a), L = clamp(D.length(), .12, (l1 + l2) * .995); D.normalize(); const q = pole.clone().addScaledVector(D, -pole.dot(D)).normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
      const m = a.clone().addScaledVector(D, x).addScaledVector(q, y), e = a.clone().addScaledVector(D, L), r = q.clone().multiplyScalar(ref); loc[i] = basis(mk(), V().subVectors(m, a), r, a); loc[i + 1] = basis(mk(), V().subVectors(e, m), r, m); return e;
    };
    for (const [k, i] of [['L', 4], ['R', 7]]) { const e = limb(i, at(che, J[i][0], J[2][0]), hand[k], p['e' + k], this.arm[0], this.arm[1], -1); const d = V().setFromMatrixColumn(loc[i + 1], 1), z = V().setFromMatrixColumn(loc[i + 1], 2); loc[i + 2] = basis(mk(), d, z, e); }
    for (const [k, i, f] of [['L', 10, fL], ['R', 13, fR]]) { const e = limb(i, at(pel, J[i][0], J[0][0]), p['f' + k], p['k' + k], this.leg[0], this.leg[1], 1); loc[i + 2] = f.clone().setPosition(e); }
    for (let i = 0; i < 16; i++) B[i].copy(R).multiply(loc[i]).multiply(this.inv[i]);
    this.head.copy(R).multiply(hd); this.handL = hand.L.clone().applyMatrix4(R); this.handR = hand.R.clone().applyMatrix4(R);
    const pack = (gr, m, w, bend = 0) => { gr.u.uM.value.copy(R).multiply(m).multiply(mk().makeScale(Math.max(.001, w), Math.max(.001, w), Math.max(.001, w))); gr.u.uBend.value = bend; gr.k.forEach(x => x.visible = w > .01); };
    const g = this.gear, W = this.w, bd = s.air ? -.012 + .02 * Math.max(0, .3 - (s.airT || 0)) : .006 + .035 * Math.abs(s.e) + .02 * s.c; pack(g.sL, SL, W.ski, bd); pack(g.sR, SR, W.ski, bd); pack(g.bL, SL, W.ski); pack(g.bR, SR, W.ski); pack(g.bd, BD, W.board, s.air ? 0 : .012 + .05 * Math.abs(s.e)); pack(g.bbd, BD, W.board);
    for (const [k, i] of [['L', 6], ['R', 9]]) { const pos = V(0, .075, .0).applyMatrix4(loc[i]), sw = s.air ? .9 : .75, hv = this.v['h' + k], dn = V((k === 'L' ? .18 : -.18) - clamp(hv.x * .22, -.4, .4), -1 - clamp(hv.y * .12, -.3, .3), -sw - s.tuck * 2.5 - s.speed * .008 - clamp(hv.z * .30, -.6, .6)); const m = basis(mk(), dn.negate(), V(0, 0, 1), pos); pack(g['p' + k], m, W.ski); }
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
