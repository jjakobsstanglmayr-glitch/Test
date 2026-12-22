import * as THREE from 'three';
import type { Theme } from './themes';

const frag = /* glsl */ `
varying vec3 vDir;
uniform vec3 zenith, mid, horizon, ground, sunCol, sunDir, cloudCol; uniform float glow, clouds, stars, city;
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n3(p); p=p*2.03+7.; a*=.5; } return s; }
void main(){
  vec3 d=normalize(vDir); float y=d.y;
  vec3 c=mix(horizon,mid,smoothstep(0.,.22,y)); c=mix(c,zenith,smoothstep(.12,.75,y));
  float sd=max(0.,dot(d,normalize(sunDir)));
  c+=sunCol*glow*(pow(sd,6.)*.35+pow(sd,60.)*.7);
  if(glow>0.) c+=sunCol*smoothstep(.9992,.9997,sd)*14.;
  if(y>.0){
    if(stars>0.){ vec3 q=floor(d*190.); float s=h3(q); c+=vec3(.8,.85,1.)*step(.9975,s)*stars*smoothstep(.1,.4,y)*fract(s*7919.); }
    vec3 p=vec3(d.xz/(y+.16)*1.15,1.7);
    float n=fb(p*1.25), cov=smoothstep(1.-clouds*.72,1.-clouds*.72+.3,n);
    float lit=clamp((n-fb(p*1.25+vec3(normalize(sunDir).xz*.22,0.)))*3.+.55,0.,1.);
    vec3 cc=mix(cloudCol*.55+zenith*.15,cloudCol*1.12+sunCol*glow*pow(sd,8.)*.5,lit);
    c=mix(c,cc,cov*smoothstep(.02,.2,y)*.88);
  } else c=mix(horizon,ground,smoothstep(0.,-.1,y));
  if(city>0.){ // ferne Stadtlichter für Spiegelungen
    float a=atan(d.x,d.z), t=h3(vec3(floor(a*24.),3.,1.)); float hgt=.05+.24*t*t;
    if(y>-.02&&y<hgt){ vec3 w=vec3(.012,.012,.03); vec2 g=vec2(a*420.,y*190.); float on=step(.7,h3(vec3(floor(g),2.)))*step(.25,fract(g.x))*step(.35,fract(g.y));
      vec3 lc=mix(vec3(1.,.7,.35),mix(vec3(1.,.2,.6),vec3(.2,.8,1.),step(.5,t)),step(.55,h3(vec3(floor(g),9.)))); c=mix(w,lc*.9,on*.8); }
  }
  gl_FragColor=vec4(c,1.);
}`;

/** Himmel einmalig in eine Cubemap rendern; daraus auch die Umgebungsbeleuchtung. */
export function buildSky(r: THREE.WebGLRenderer, t: Theme, size: number) {
  const C = (h: number) => new THREE.Color(h);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    uniforms: { zenith: { value: C(t.zenith) }, mid: { value: C(t.mid) }, horizon: { value: C(t.horizon) }, ground: { value: C(t.ground) }, sunCol: { value: C(t.sun) },
      sunDir: { value: new THREE.Vector3(...t.sunDir) }, cloudCol: { value: C(t.cloudCol) }, glow: { value: t.sunGlow }, clouds: { value: t.clouds }, stars: { value: t.stars }, city: { value: t.night ? 1 : 0 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: frag,
  });
  const scene = new THREE.Scene(), box = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), mat);
  scene.add(box);
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cam = new THREE.CubeCamera(0.1, 50, rt);
  cam.update(r, scene);
  if (t.night) { // Leuchtflächen für kräftige Neonreflexe im Lack
    const cols = [0xff2d8a, 0x19e6ff, 0xa45bff, 0xffb300, 0x33ff9c, 0xff5ae0];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, m = new THREE.Mesh(new THREE.PlaneGeometry(0.5 + (i % 3) * 0.35, 1.2 + (i % 4) * 0.5), new THREE.MeshBasicMaterial({ color: C(cols[i % 6]).multiplyScalar(6), side: THREE.DoubleSide }));
      m.position.set(Math.sin(a) * 4, 0.6 + (i % 3) * 0.9, Math.cos(a) * 4); m.lookAt(0, 0.6, 0); scene.add(m);
    }
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 8), new THREE.MeshBasicMaterial({ color: C(0xbfd4ff).multiplyScalar(5) })); strip.position.y = 4; scene.add(strip);
  }
  const pm = new THREE.PMREMGenerator(r), env = pm.fromScene(scene, 0.01, 0.1, 50);
  pm.dispose();
  scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
  return { background: rt.texture as THREE.CubeTexture, env: env.texture, dispose: () => { rt.dispose(); env.dispose(); } };
}
