// Shared lighting: physically scattered sky, sun transmittance, baked mountain shadows and sky occlusion, near shadow maps, haze.
import * as T from '../vendor/three.module.min.js';
import { GLSL_WORLD, SIZE } from './world.js';
export const G = {                                // uniforms shared by every material
  uT: { value: 0 }, uFr: { value: 0 }, uSea: { value: 1 }, uCl: { value: null }, uNz: { value: null }, uEye: { value: new T.Vector4(0, -1e5, 0, 0) }, uCam: { value: new T.Vector3() }, uSun: { value: new T.Vector3(0, 1, 0) }, uSunC: { value: new T.Vector3() },
  uZen: { value: new T.Vector3() }, uHor: { value: new T.Vector3() }, uGnd: { value: new T.Vector3() }, uHaze: { value: 1 }, uFog: { value: 1 }, uOver: { value: 0 },
  uH: { value: null }, uK: { value: null }, uN: { value: null }, uTS: { value: null }, uPano: { value: null }, uMicro: { value: null }, uRock: { value: null },
  uSM0: { value: null }, uSM1: { value: null }, uM0: { value: new T.Matrix4() }, uM1: { value: new T.Matrix4() }, uWind: { value: new T.Vector2(3, 1.5) },
};
const HEAD = `precision highp float;precision highp int;precision highp sampler2D;
#define PI 3.14159265
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 uEye;uniform float uFr,uSea;uniform float uT,uHaze,uFog,uOver;uniform vec3 uCam,uSun,uSunC,uZen,uHor,uGnd;uniform vec2 uWind;\n`;
export const LIGHT = /* glsl */`
uniform sampler2D uN,uTS,uPano,uSM0,uSM1,uNz;
float tn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uNz,(i+f+.5)/256.,0.).r;}uniform mat4 uM0,uM1;
float ign(vec2 p){p+=5.588238*uFr;return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float smap(sampler2D s,vec3 c,float r,float bias){float a=ign(gl_FragCoord.xy)*6.283,o=0.;
 for(int i=0;i<8;i++){float q=sqrt((float(i)+.5)/8.)*r,t=a+float(i)*2.39996;o+=step(c.z-bias,textureLod(s,c.xy+q*vec2(cos(t),sin(t)),0.).r);}return o/8.;}
float sunVis(vec3 p,vec3 n){float s=textureLod(uTS,(p.xz/4.+.5)/2048.,0.).r;if(s<.01)return 0.;
 vec3 c=(uM0*vec4(p+n*.02,1)).xyz;vec3 a=abs(c-.5);
 if(max(a.x,a.y)<.48&&a.z<.5)s*=smap(uSM0,c,.0022,.0006);
 c=(uM1*vec4(p+n*.25,1)).xyz;a=abs(c-.5);float e=max(a.x,a.y);
 if(e<.49&&a.z<.5)s*=mix(smap(uSM1,c,.0016,.0012),1.,smoothstep(.4,.49,e));return s;}
vec3 ambient(vec3 n,float ao){float u=n.y*.5+.5;return ao*(mix(uHor,uZen,u*u)*mix(.45,1.,u)+uGnd*(1.-u)*(1.-u));}
vec3 pano(vec3 d){return textureLod(uPano,vec2(atan(d.z,d.x)/(2.*PI)+.5,.5+.5*sign(d.y)*sqrt(abs(asin(clamp(d.y,-1.,1.))/(PI*.5)))),0.).rgb;}
float ggx(float nh,float a){a*=a;float d=nh*nh*(a-1.)+1.;return a/(PI*d*d);}
#define sn2 tn
vec3 atmos(vec3 c,vec3 p){vec3 d=p-uCam;float L=length(d);vec3 v=d/max(L,1e-3);
 float my=exp(-max(0.,.5*(p.y+uCam.y))/3800.);
 vec3 b=(vec3(5.8,13.5,33.1)*1.5e-6+1.3e-5)*uHaze*my;vec3 Tr=exp(-b*L);
 vec3 sk=pano(normalize(vec3(v.x,max(v.y,.03)+.04,v.z)));
 sk=mix(vec3(dot(sk,vec3(.3,.5,.2))),sk,.72);c=c*Tr+sk*(1.-Tr)*.9;
 {float mu=max(dot(v,uSun),0.);c+=uSunC*(1.-uOver)*(.040*pow(mu,5.)+.055*pow(mu,28.))*(1.-exp(-L*.00055))*my;}  
 float h=150.,k=d.y/h,y0=uCam.y/h,f=abs(k)>1e-3?(exp(-y0)-exp(-y0-k))/k:exp(-y0);
 float fg=1.-exp(-max(f,0.)*L*.0011*uFog);
 c=mix(c,mix(uHor,uZen,.4)*.75+uSunC*.09+sk*.25,fg);
 // a sea of cloud lying in the valleys; it opens as you ride down into it
 if(uSea>0.&&p.y<560.){vec2 w=p.xz*.0011+uT*.0035*uWind*.4;float n=sn2(w)*.55+sn2(w*2.7+5.)*.28+sn2(w*7.1)*.17,top=250.+(n-.5)*300.,dp=top-p.y,op=1.-exp(-max(dp,0.)/46.);op*=smoothstep(150.,900.,L)*smoothstep(180.,620.,uCam.y)*uSea;
  float n2=sn2(w+uSun.xz*.09)*.55+sn2(w*2.7+5.+uSun.xz*.2)*.28+.085,lit=clamp(.62+(n-n2)*3.2,.18,1.15);vec3 cs=vec3(.96,.97,1.)*(uSunC/PI*lit*(.35+.65*smoothstep(.02,.35,uSun.y))+uZen*.55+uHor*.25);float mu=pow(max(dot(v,uSun),0.),6.);cs+=uSunC*.10*mu;cs=cs*Tr+sk*(1.-Tr)*.9;c=mix(c,cs,op);}
 return c;}
`;
export const mat = (vs, fs, uniforms = {}, o = {}) => new T.RawShaderMaterial({
  glslVersion: T.GLSL3, uniforms: { ...G, ...uniforms }, vertexShader: HEAD + (o.world ? GLSL_WORLD : '') + (o.vlight ? LIGHT.replace(/gl_FragCoord/g, 'gl_Position') : '') + vs,
  fragmentShader: HEAD + (o.world ? GLSL_WORLD : '') + (o.light === false ? '' : LIGHT) + (o.raw ? '' : 'out vec4 O;\n') + fs, side: o.side ?? T.FrontSide, defines: o.defines || {}, ...(o.mat || {}),
});
const quadScene = new T.Scene(), quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); quad.frustumCulled = false; quadScene.add(quad);
export const FSQ = `in vec3 position;out vec2 uv;void main(){uv=position.xy*.5+.5;gl_Position=vec4(position.xy,0,1);}`;
export function pass(r, m, target) { quad.material = m; r.setRenderTarget(target); r.render(quadScene, quadCam); }
export const rt = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o });

const SCAT = /* glsl */`in vec2 uv;
const vec3 bR=vec3(5.8,13.5,33.1)*1e-6;const vec3 bO=vec3(.65,1.88,.085)*1e-6;const float bM=4e-6,Rg=6.36e6,Ra=6.46e6;
float sph(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,q=b*b-c;return q<0.?-1.:-b+sqrt(q);}
vec3 dens(float h){return vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25000.)/15000.));}
vec3 ext(vec3 o){return bR*o.x+bM*1.1*o.y+bO*o.z;}
void main(){float a=(uv.x-.5)*2.*PI,q=uv.y*2.-1.,e=max(.004,sign(q)*q*q*PI*.5);vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));
 vec3 o=vec3(0,Rg+1900.,0);float L=sph(o,d,Ra),mu=dot(d,uSun);vec3 od=vec3(0),R=vec3(0),Ms=vec3(0);float M=0.;vec3 Mi=vec3(0);float pt=0.;
 for(int i=0;i<28;i++){float t1=pow(float(i+1)/28.,2.)*L,ds=t1-pt;vec3 p=o+d*(pt+ds*.5);pt=t1;float h=length(p)-Rg;vec3 r=dens(h);od+=r*ds;
  float l=sph(p,uSun,Ra);vec3 ol=vec3(0);for(int j=0;j<8;j++){vec3 s=p+uSun*l*(float(j)+.5)/8.;ol+=dens(max(0.,length(s)-Rg))*l/8.;}
  vec3 A=exp(-ext(od+ol));R+=A*r.x*ds;Mi+=A*r.y*ds;Ms+=exp(-ext(od)*.45-ext(ol)*.35)*r.x*ds;}
 float g=.78,pr=3./(16.*PI)*(1.+mu*mu),pm=3./(8.*PI)*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
 vec3 c=18.*(R*bR*pr+Mi*bM*pm+Ms*bR*vec3(1.1,.93,1.)*.05);
 float gr=dot(c,vec3(.3,.5,.2));c=mix(c,vec3(.93,.97,1.05)*(gr*.6+.25),uOver);
 O=vec4(c,1);}`;
const BAKE = /* glsl */`in vec2 uv;
float hh(ivec2 i){return texelFetch(uH,i&2047,0).x;}
void main(){ivec2 i=ivec2(floor(uv*2048.));float a=0.,b=0.;
 for(int k=-1;k<=1;k++){float w=k==0?.6667:.16667;a+=w*(hh(i+ivec2(1,k))-hh(i+ivec2(-1,k)));b+=w*(hh(i+ivec2(k,1))-hh(i+ivec2(k,-1)));}
 vec3 n=normalize(vec3(-a,8.,-b));float h0=hh(i)+1.,o=0.;
 for(int d=0;d<8;d++){float t=float(d)*PI/4.+.3,m=0.;vec2 v=vec2(cos(t),sin(t));float s=2.;for(int k=0;k<8;k++){m=max(m,(hh(i+ivec2(round(v*s)))-h0)/(s*4.));s*=1.75;}
  float si=m/sqrt(1.+m*m);o+=1.-si*si;}
 O=vec4(n.x,n.z,texelFetch(uH,i,0).y,o/8.);}`;
const TSH = /* glsl */`in vec2 uv;
float hb(vec2 p){p-=.5;ivec2 i=ivec2(floor(p));vec2 f=p-floor(p);return mix(mix(texelFetch(uH,i&2047,0).x,texelFetch(uH,(i+ivec2(1,0))&2047,0).x,f.x),mix(texelFetch(uH,(i+ivec2(0,1))&2047,0).x,texelFetch(uH,(i+1)&2047,0).x,f.x),f.y);}
void main(){vec2 p=uv*2048.;float h=hb(p)+.6,s=1.;float t=5.;vec2 d=uSun.xz/4.;
 for(int i=0;i<64;i++){float y=h+uSun.y*t-hb(p+d*t);s=min(s,.5+.5*y/(t*.012+.8));if(s<=0.||h+uSun.y*t>2800.)break;t+=max(4.,min(y*.55,t*.12+6.));}
 s=clamp(s,0.,1.);O=vec4(s*s*(3.-2.*s));}`;
const CLOUD = /* glsl */`in vec2 uv;uniform vec2 uCov;
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}
float den(vec3 p,int o){float h=(p.y-3.4)/2.3;if(h<0.||h>1.)return 0.;vec3 q=p*.34;float b=n3(q+7.)*.62+n3(q*2.1+3.)*.38;float s=0.,a=.5;vec3 r=p*1.5;for(int i=0;i<o;i++){s+=a*n3(r);r=r*2.13+1.7;a*=.5;}
 float c=smoothstep(uCov.x,uCov.x+.26,b)*smoothstep(0.,.10,h)*smoothstep(1.,.35,h);return max(0.,c-(1.-s*1.08)*.62)*2.6;}
void main(){float a=(uv.x-.5)*2.*PI,e=uv.y*uv.y*PI*.5;vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));float Re=900.;vec3 o=vec3(0,1.9,0);
 float b=d.y*(Re+1.9),t0=-b+sqrt(b*b+2.*Re*1.5+1.5*1.5),t1=-b+sqrt(b*b+2.*Re*3.8+3.8*3.8);t1=min(t1,t0+26.);if(t0>95.){O=vec4(0,0,0,1);return;}
 float T=1.,st=(t1-t0)/60.,far=smoothstep(49.,20.,t0),jt=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*.7;vec3 L=vec3(0);float mu=dot(d,uSun),ph=mix(.75,1.,.5)+1.9*pow(max(mu,0.),14.)+.55*pow(max(mu,0.),3.);
 for(int i=0;i<60;i++){float t=t0+(float(i)+.15+jt)*st;vec3 p=o+d*t;p.y+=dot(p.xz,p.xz)/(2.*Re);float k=den(p,4)*far;if(k>.002){float od=0.;for(int j=0;j<5;j++){vec3 q=p+uSun*(.10+.22*float(j)*float(j+1)*.5);od+=den(q,2)*(.18+.14*float(j));}
   float li=exp(-od*1.9)*.8+exp(-od*.45)*.24,h=(p.y-3.4)/2.3;vec3 c=uSunC/PI*li*ph*1.15+mix(uGnd*.55,uZen*1.05,clamp(h*1.3,0.,1.))*.8;float x=exp(-k*st*2.1);L+=T*(1.-x)*c;T*=x;if(T<.02)break;}}
 float f=exp(-t0*.012);vec3 hz=pano(normalize(vec3(d.x,max(d.y,.03),d.z)));L=mix(hz*(1.-T),L,f);O=vec4(L*far,mix(1.,T,far));}`;
let mS, mT, pano, ts, clouds, mC;
export function initLight(r, q) {
  { const d = new Uint8Array(65536), R = i => { i = Math.imul(i ^ i >>> 15, 0x2c1b3c6d); i = Math.imul(i ^ i >>> 12, 0x297a2d39); return (i ^ i >>> 15) >>> 24; }; for (let i = 0; i < 65536; i++) d[i] = R(i + 1); const t = new T.DataTexture(d, 256, 256, T.RedFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; G.uNz.value = t; }
  const wrap = { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping };
  const n = rt(q.bake, q.bake, { ...wrap, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 8 }); G.uN.value = n.texture;
  pass(r, mat(FSQ, BAKE, {}, { world: true, light: false }), n);
  ts = rt(q.bake, q.bake, { ...wrap, type: T.UnsignedByteType }); G.uTS.value = ts.texture;
  pano = rt(256, 128, { wrapS: T.RepeatWrapping }); G.uPano.value = pano.texture;
  clouds = rt(q.cloud, q.cloud >> 2, { wrapS: T.RepeatWrapping }); G.uCl.value = clouds.texture; mC = mat(FSQ, CLOUD, { uCov: { value: new T.Vector2(.5, 0) } });
  mS = mat(FSQ, SCAT, {}, { light: false }); mT = mat(FSQ, TSH, {}, { world: true, light: false });
}
export let exposure = 1; export const wb = new T.Vector3(1, 1, 1);
export function setSun(r, az, el, over = 0, cover = .5) {
  G.uSun.value.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)); G.uOver.value = over;
  pass(r, mS, pano); pass(r, mT, ts);
  const buf = new Uint16Array(256 * 128 * 4); r.readRenderTargetPixels(pano, 0, 0, 256, 128, buf); r.setRenderTarget(null);
  const z = [0, 0, 0], h = [0, 0, 0]; let zw = 0, hw = 0, f = T.DataUtils.fromHalfFloat;
  for (let y = 65; y < 128; y += 3) { const q = (y + .5) / 64 - 1, e = q * q * Math.PI / 2, jac = 2 * q * Math.cos(e); for (let x = 0; x < 256; x += 8) { const i = (y * 256 + x) * 4, a = jac * Math.sin(e), b = jac * Math.max(0, Math.cos(e)) ** 3; zw += a; hw += b; for (let k = 0; k < 3; k++) { const v = Math.min(f(buf[i + k]), 4); z[k] += v * a; h[k] += v * b; } } }
  // sun through the air column
  const am = 1 / (Math.sin(el) + .15 * Math.pow(el * 57.3 + 3.885, -1.253)), sun = [5.8, 13.5, 33.1].map((b, k) => 5.2 * Math.exp(-(b * .0063 + .008 + [.0065, .0188, .0008][k] * 1.1) * am) * (1 - .93 * over));
  G.uSunC.value.set(...sun); const soft = (a, w, m, q) => { const c = a.map(v => v / w), l = c[0] * .3 + c[1] * .5 + c[2] * .2; return c.map((v, k) => (v + (l * [1.02, .98, 1.12][k] - v) * q) * m); }; // snow scatters skylight between slopes, which greys it
  G.uZen.value.set(...soft(z, zw, .90, .24)); G.uHor.value.set(...soft(h, hw, .72, .18));
  const gn = k => .62 * (sun[k] / Math.PI * Math.min(1, Math.sin(el) * 1.3 + .12) + z[k] / zw); G.uGnd.value.set(gn(0), gn(1), gn(2));
  const wl = sun[0] * .3 + sun[1] * .55 + sun[2] * .15, wk = el < .25 ? .10 : .48; wb.set(...sun.map(v => Math.pow(wl / v, over ? 0 : wk))); // the eye adapts to warm light, less so at golden hour
  const lum = a => a[0] * .25 + a[1] * .6 + a[2] * .15; exposure = .90 / (lum(sun) / Math.PI * Math.min(.85, Math.sin(el) + .3) + lum(z) / zw * .75);
  mC.uniforms.uCov.value.x = over ? .30 : cover; pass(r, mC, clouds); r.setRenderTarget(null);
}
