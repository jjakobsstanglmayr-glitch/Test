// Player avatar: skeleton, skinned body, kit, shoes, hair and their materials.
import * as THREE from 'three';

const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
export let CH = null; export const BI = {}; export let NB = 0;
let maskTex = null, scalpImg = null;
export async function loadCharacters() {
  CH = await (await fetch('assets/char.json')).json();
  NB = CH.bones.length; CH.bones.forEach((b, i) => BI[b[0]] = i);
  for (const b of CH.bodies) for (const k of ['skin', 'jersey', 'shorts', 'band']) b[k].geo = toGeo(b[k]);
  maskTex = await new THREE.TextureLoader().loadAsync('assets/skinmask.png'); maskTex.flipY = false; maskTex.anisotropy = 4;
  scalpImg = (await new THREE.TextureLoader().loadAsync('assets/scalp.png')).image;
}
function toGeo(o) {
  const g = new THREE.BufferGeometry(), p = dec(o.p, Int16Array), n = dec(o.nm, Int8Array), P = new Float32Array(p.length), N = new Float32Array(n.length);
  for (let i = 0; i < p.length; i++) { P[i] = p[i] / 10000; N[i] = n[i] / 127; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(dec(o.si, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(dec(o.sw, Uint8Array), 4, true));
  g.setIndex(new THREE.BufferAttribute(dec(o.ix, Uint16Array), 1));
  if (o.uv) g.setAttribute('uv', new THREE.BufferAttribute(dec(o.uv, Uint16Array), 2, true));
  if (o.ao) g.setAttribute('ao', new THREE.BufferAttribute(dec(o.ao, Uint8Array), 1, true));
  return g;
}

// ---------------------------------------------------------------- shader helpers
// 64^3 tiling value noise: rgb = gradient, a = value. One mip-mapped fetch replaces dozens of hash calls and does not shimmer.
const noiseTex = (() => {
  const L = 32, S = 64, r = new Float32Array(L ** 3), d = new Uint8Array(S ** 3 * 4); let s = 7; for (let i = 0; i < r.length; i++) { s = (s * 16807) % 2147483647; r[i] = s / 2147483647; } const at = (x, y, z) => r[(x & 31) + (y & 31) * L + (z & 31) * L * L];
  const v = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), w = f(y - j), q = f(z - k), m = (a, b, t) => a + (b - a) * t; return m(m(m(at(i, j, k), at(i + 1, j, k), u), m(at(i, j + 1, k), at(i + 1, j + 1, k), u), w), m(m(at(i, j, k + 1), at(i + 1, j, k + 1), u), m(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), u), w), q); };
  let o = 0; for (let z = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = (x + .5) / 2, Y = (y + .5) / 2, Z = (z + .5) / 2, c = v(X, Y, Z), e = .12, g = t => Math.max(0, Math.min(255, ((t - c) / e * .25 + .5) * 255)); d[o++] = g(v(X + e, Y, Z)); d[o++] = g(v(X, Y + e, Z)); d[o++] = g(v(X, Y, Z + e)); d[o++] = c * 255; }
  const t = new THREE.Data3DTexture(d, S, S, S); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();
const NOISE = /* glsl */`
uniform highp sampler3D tN;
float vn(vec3 p){return texture(tN,p*.03125).a;}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03+7.)*.25+vn(p*4.1+3.)*.125+vn(p*8.3)*.0625;}
vec4 vnd(vec3 p){vec4 t=texture(tN,p*.03125);return vec4((t.rgb-.5)*4.,t.a);}
vec3 tilt(vec3 N,vec3 g){vec3 v=vM*g;float f=gl_FrontFacing?1.:1.;return normalize(N-f*(v-N*dot(v,N)));}
float fade(float freq){return clamp(1.35-freq*length(fwidth(vRest))*.6,0.,1.);}
`;
/** patch a standard material: adds rest-position varying, baked AO, custom colour/normal/roughness code */
function patch(mat, { uniforms = {}, vert = '', vertPars = '', pars = '', color = '', normal = '', rough = '', wrap = null }) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms, { tN: { value: noiseTex } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float ao;varying float vAO;varying vec3 vRest;varying mat3 vM;${vertPars}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest=position;vAO=ao;${vert}`)
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>\n#ifdef USE_SKINNING\nvM=normalMatrix*mat3(bindMatrixInverse*skinMatrix*bindMatrix);\n#else\nvM=normalMatrix;\n#endif`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vAO;varying vec3 vRest;varying mat3 vM;${NOISE}\n${pars}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat aoK=1.;${color}\ndiffuseColor.rgb*=mix(.72,1.,vAO);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${normal}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=vAO*aoK;reflectedLight.indirectSpecular*=vAO*vAO*aoK;reflectedLight.directSpecular*=mix(.4,1.,vAO);`);
    if (wrap) f = f.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment
      .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
        `float nlr=dot(geometryNormal,directLight.direction);vec3 wr=vec3(${wrap.join(',')})*(1.-cloth);
         reflectedLight.directDiffuse += saturate((vec3(nlr)+wr)/(1.+wr))*directLight.color*BRDF_Lambert( material.diffuseColor );`));
    s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => color.length + '|' + normal.length + '|' + vert.length + '|' + rough.length + pars.length;
  return mat;
}
const col = c => new THREE.Color(c);

// ---------------------------------------------------------------- kit graphics
function kitTexture(kit) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = kit.main; g.fillRect(0, 0, 2048, 1024);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const font = (px, w = 900) => `${w} ${px}px "Barlow Condensed","Arial Narrow",Impact,sans-serif`;
  const text = (t, x, y, px, max) => { g.font = font(px); const w = g.measureText(t).width; g.save(); g.translate(x, y); if (max && w > max) g.scale(max / w, 1);
    g.lineJoin = 'round'; g.lineWidth = px * .13; g.strokeStyle = kit.trim; g.strokeText(t, 0, 0); g.fillStyle = kit.text; g.fillText(t, 0, 0); g.restore(); };
  // front (0..1024) and back (1024..2048); each spans .52 m x .60 m of the torso
  text(kit.team.toUpperCase(), 512, 445, 128, 520); text(String(kit.no), 512, 640, 290, 330);
  text(kit.name.toUpperCase(), 1536, 330, 92, 520); text(String(kit.no), 1536, 570, 390, 440);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------------------------------------------------------------- shoes
function shoeGeometry(lm, side) {
  // rings from the sole outline up to the collar, in foot space (ankle joint at the origin)
  const A = 40, P = [], U = [], I = [], B = [], y0 = -lm.ankle - .026, tip = lm.tip + .026, heel = -.082;
  const plan = a => { // a: 0 = toe, pi = heel, medial/lateral differ
    const s = Math.sin(a), c = Math.cos(a), z = c >= 0 ? .055 + c * (tip - .055) : .055 + c * (.055 - heel);
    const f = (z - heel) / (tip - heel), w = (.036 + .021 * Math.sin(Math.min(f * 1.25, 1) * Math.PI * .5)) * (1 - .10 * Math.exp(-Math.pow((f - .38) / .16, 2)));
    const e = Math.sign(s) * Math.pow(Math.abs(s), .72); return [e * w + side * -.006 * Math.sin(f * 3), z];
  };
  const collar = a => [Math.sin(a) * .047, Math.cos(a) * (Math.cos(a) > 0 ? .058 : .050) - .006];
  const rings = [[-.02, 0, .94], [0, .006, 1.02], [0, .022, 1.045], [0, .036, 1.03], [0, .038, .985], [.04, .058, 1.0], [.12, .078, 1], [.27, .094, 1], [.45, .110, 1], [.63, .127, 1], [.80, .146, 1], [.93, .163, 1], [1, .176, 1], [1, .178, .93], [1, .160, .88], [1, .12, .84]];
  rings.forEach(([t, h, k], r) => { for (let i = 0; i <= A; i++) {
    const a = i / A * Math.PI * 2, [px, pz] = plan(a), [cx, cz] = collar(a), front = Math.max(0, Math.cos(a));
    const tt = t <= 0 ? 0 : Math.pow(t, 1 + .15 * front); let x = px + (cx - px) * Math.pow(tt, .8), z = pz + (cz - pz) * tt;
    let y = h; if (t > .1) y += .026 * Math.pow(front, 1.5) * Math.sin(Math.PI * Math.min(1, t * 1.02)) - .006 * front * (1 - t) + .010 * (1 - front) * t * (Math.cos(a) < -.6 ? 1.2 : .1); if (t <= .02) y += .012 * Math.pow(Math.max(0, (pz - tip * .72) / (tip * .28)), 2);
    x *= k; z = .05 + (z - .05) * k; P.push(x, y0 + y, z); U.push(i / A, r / (rings.length - 1)); B.push(z);
  } });
  const nR = rings.length; for (let r = 0; r < nR - 1; r++) for (let i = 0; i < A; i++) { const a = r * (A + 1) + i, b = a + A + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
  const c0 = P.length / 3; P.push(0, y0, .05); U.push(.5, 0); B.push(.05); for (let i = 0; i < A; i++) I.push(c0, i + 1, i);
  // laces
  for (let k = 0; k < 6; k++) { const f = k / 5, z = .148 - f * .100, y = y0 + .1125 + f * .072 - .010 * f * f, w = .024 - f * .002, s0 = P.length / 3;
    for (let i = 0; i <= 6; i++) { const u = i / 3 - 1; for (let j = 0; j < 5; j++) { const a = j / 4 * Math.PI; P.push(u * w, y + .0065 * Math.sin(a) - u * u * .011, z + .0058 * Math.cos(a) + (k % 2 ? u : -u) * .003); U.push(.5, 2); B.push(z); } }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const a = s0 + i * 5 + j; I.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } }
  const g = new THREE.BufferGeometry(), n = P.length / 3, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), S = side > 0 ? 'L' : 'R';
  for (let i = 0; i < n; i++) { const w = THREE.MathUtils.smoothstep(B[i], lm.toeLen - .035, lm.toeLen + .025); si[i * 4] = BI[S + 'foot']; si[i * 4 + 1] = BI[S + 'toe']; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
  g.setIndex(I); g.computeVertexNormals();
  // weld the seam normals
  const N = g.attributes.normal; for (let r = 0; r < nR; r++) { const a = r * (A + 1), b = a + A, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  return g;
}

// ---------------------------------------------------------------- avatar
export const HAIR = ['Fade', 'Buzz cut', 'Short afro', 'High top', 'Big afro', 'Bald'];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
export class Avatar {
  constructor(look) { this.group = new THREE.Group(); this.build(look); }
  build(look) {
    this.look = look = { body: 1, skin: '#6b4430', hair: 0, hairColor: '#120d0b', beard: .6, band: 0, sleeve: 0, legSleeve: 0, shoe: '#f2f2f2', shoe2: '#e03a3e', scale: 1, ...look };
    this.group.clear();
    const B = CH.bodies[look.body], lm = B.lm; this.lm = lm; this.B = B; this.off = B.off;
    this.bones = CH.bones.map(([n, p], i) => { const b = new THREE.Bone(); b.name = n; b.position.fromArray(B.off[i]); return b; });
    CH.bones.forEach(([n, p], i) => { if (p >= 0) this.bones[p].add(this.bones[i]); });
    const inv = B.bind.map(r => new THREE.Matrix4().set(r[0], r[1], r[2], r[9], r[3], r[4], r[5], r[10], r[6], r[7], r[8], r[11], 0, 0, 0, 1).invert());
    this.skel = new THREE.Skeleton(this.bones, inv); this.group.add(this.bones[0]); this.group.scale.setScalar(look.scale);
    this.uni = { uLag: { value: new THREE.Vector3() }, uLagL: { value: new THREE.Vector3() }, uLagR: { value: new THREE.Vector3() }, uSweat: { value: .5 }, uFlap: { value: 0 } };
    this.meshes = []; const add = (geo, mat, cast = true) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(this.skel, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = true; this.group.add(m); this.meshes.push(m); return m; };
    this.skinMat = this.makeSkin(look, lm); add(B.skin.geo, this.skinMat);
    const [jm, sm] = this.makeKit(look, lm); add(B.jersey.geo, jm); add(B.shorts.geo, sm);
    // shoes live in canonical foot space, so they need their own inverses
    const canon = CH.bones.map(([n]) => { const m = new THREE.Matrix4(); if (n.endsWith('toe')) m.makeTranslation(0, -B.off[BI[n]][1], -B.off[BI[n]][2]); return m; }), sk2 = new THREE.Skeleton(this.bones, canon);
    const shoe = this.makeShoe(look);
    for (const s of [1, -1]) { const m = new THREE.SkinnedMesh(shoeGeometry(lm, s), shoe); m.bind(sk2, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.group.add(m); this.meshes.push(m); }
    if (look.band) { const g = B.band.geo; if (!g.attributes.ao) g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1));
      add(g, patch(new THREE.MeshStandardMaterial({ color: look.kit?.trim || '#fff', roughness: .95, side: 2 }), { normal: 'normal=tilt(normal,vnd(vRest*900.).xyz*.5*fade(900.));' }), false); }
    this.makeHair(look, B, add);
    // eyes
    const eg = new THREE.SphereGeometry(lm.eyeR * 1.0, 20, 16), em = new THREE.MeshPhysicalMaterial({ roughness: .08, clearcoat: 1 });
    em.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=normalize(position);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <color_fragment>', `float r=length(vO.xy);vec3 iris=mix(vec3(.12,.05,.02),vec3(.03,.012,.006),smoothstep(.2,.4,r));
      diffuseColor.rgb=vO.z<0.?vec3(.5):mix(mix(vec3(0.004),iris,smoothstep(.15,.19,r)),vec3(.30,.27,.25),smoothstep(.40,.45,r));diffuseColor.rgb*=smoothstep(.95,.2,abs(vO.y))*.85;`); };
    this.eyes = []; const hb = B.bind[BI.head]; for (const s of [1, -1]) { const e = new THREE.Mesh(eg, em); e.position.set(s * lm.eye[0] - hb[9], lm.eye[1] - hb[10], lm.eye[2] - hb[11] - .0005); this.bones[BI.head].add(e); this.eyes.push(e); }
    this.sole = lm.ankle + .026; this.hipH = -B.off[BI.Lthigh][1] - B.off[BI.Lshin][1] - B.off[BI.Lfoot][1] + this.sole; // pelvis height with straight legs
  }
  makeSkin(L, lm) {
    const acc = L.kit?.trim || '#ffffff', U = { ...this.uni, uSkin: { value: col(L.skin) }, uHair: { value: col(L.hairColor) }, uBeard: { value: L.beard }, uMask: { value: maskTex }, uAcc: { value: col(L.acc || '#f4f4f4') },
      uSock: { value: lm.knee * .56 }, uKnee: { value: lm.knee }, uSleeve: { value: new THREE.Vector2(L.sleeve & 1 ? 1 : 0, L.sleeve & 2 ? 1 : 0) }, uLeg: { value: new THREE.Vector2(L.legSleeve & 1 ? 1 : 0, L.legSleeve & 2 ? 1 : 0) }, uArm: { value: new THREE.Vector3(...lm.arm) } };
    return patch(new THREE.MeshPhysicalMaterial({ roughness: .5, specularIntensity: 1, sheen: .18, sheenRoughness: .5, sheenColor: col(L.skin).lerp(col('#ff9c70'), .4) }), {
      uniforms: U, wrap: ['.32', '.13', '.08'], vertPars: 'varying vec2 vMk;', vert: 'vMk=vec2(uv.x,1.-uv.y);',
      pars: `varying vec2 vMk;uniform vec3 uSkin,uHair,uAcc,uArm;uniform float uBeard,uSock,uKnee,uSweat;uniform sampler2D uMask;uniform vec2 uSleeve,uLeg;float cloth,ribs;vec4 mk;`,
      color: `
      mk=texture2D(uMask,vMk); float n1=fbm(vRest*vec3(22.)),n2=fbm(vRest*160.);
      vec3 c=uSkin*(.70+.26*n1)*(.94+.12*n2); float lumS=dot(uSkin,vec3(.33));
      c=mix(c,c*vec3(1.15,.86,.80),smoothstep(.45,.62,fbm(vRest*9.+4.))*.35);
      // paler palms, darker joints
      float lips=mk.r; c=mix(c,mix(c*vec3(.98,.66,.64),vec3(.32,.11,.10),.3),min(lips*2.,1.)*.75);c*=1.-.93*smoothstep(.55,.9,lips);
      float stub=mk.g*uBeard; float hairN=.55+.9*vn(vRest*1400.); c=mix(c,uHair,clamp(stub*hairN,0.,1.)*.93);
      float brow=mk.b*smoothstep(.15,.75,vn(vRest*vec3(700.,1500.,700.))+mk.b*.55); c=mix(c,uHair,brow*.92);
      cloth=0.;ribs=0.; float ax=abs(vRest.x); float sd=step(0.,vRest.x);
      if(vRest.y<uSock&&ax<.34){cloth=1.;ribs=sin(atan(vRest.x-sign(vRest.x)*.13,vRest.z)*70.);c=uAcc*(.86+.08*ribs);if(vRest.y>uSock-.022&&vRest.y<uSock-.012)c=uAcc*.35;}
      float lg=mix(uLeg.y,uLeg.x,sd); if(lg>.5&&vRest.y<uKnee+.16&&vRest.y>=uSock-.01&&ax<.34){cloth=1.;c=vec3(.018);}
      float sl=mix(uSleeve.y,uSleeve.x,sd); float al=dot(vRest-vec3(sign(vRest.x)*uArm.x,uArm.yz),normalize(vec3(sign(vRest.x)*.72,-.69,.05)));
      if(sl>.5&&al>.13&&al<.525&&ax>.24){cloth=1.;c=uAcc*.9;if(al<.145||al>.513)c*=.4;}
      diffuseColor.rgb=c*smoothstep(.05,.3,vAO);aoK=1.;`,
      rough: `float sw=fbm(vRest*vec3(30.))*uSweat;roughnessFactor=mix(mix(.52,.27,smoothstep(.12,.34,sw)),.92,cloth);roughnessFactor=mix(roughnessFactor,.40,min(lips*2.,1.));roughnessFactor=mix(roughnessFactor,.85,max(stub,brow)*.8);`,
      normal: `if(cloth<.5)normal=tilt(normal,vnd(vRest*430.).xyz*.13*fade(430.)+vnd(vRest*1100.).xyz*.10*fade(1100.)+vnd(vRest*60.).xyz*.03);else normal=tilt(normal,vnd(vRest*800.).xyz*.35*fade(800.)+vnd(vRest*vec3(14.,60.,14.)).xyz*.16);`,
    });
  }
  makeKit(L, lm) {
    const kit = { main: '#f4f4f2', trim: '#d0202e', text: '#111', alt: '#d0202e', team: 'Test', name: 'Player', no: 1, ...L.kit }; this.kitTex = kitTexture(kit);
    const U = { ...this.uni, uKit: { value: this.kitTex }, uMain: { value: col(kit.main) }, uTrim: { value: col(kit.trim) }, uAlt: { value: col(kit.alt) }, uW: { value: lm.waist }, uN: { value: lm.neck }, uS: { value: lm.sh }, uAx: { value: lm.arm[0] }, uHem: { value: lm.hem }, uHip: { value: lm.hip } };
    const pars = `uniform sampler2D uKit;uniform vec3 uMain,uTrim,uAlt;uniform float uW,uN,uS,uAx,uHem,uHip;`;
    const fold = `vec3 wp=vRest+.02*vec3(vn(vRest*18.),0.,vn(vRest*18.+9.));vec3 q1=vec3(24.,5.5,24.),q2=vec3(46.,13.,46.);
      vec3 gf=vnd(wp*q1+vec3(wp.y*9.,0.,0.)).xyz*vec3(1.,.35,1.)*.17+vnd(wp*q2+vec3(-wp.y*30.,0.,0.)).xyz*vec3(1.,.4,1.)*.15;`;
    const weave = `gf+=vec3(cos(vRest.x*2400.)*sin(vRest.y*2400.),sin(vRest.x*2400.)*cos(vRest.y*2400.),0.)*.22*fade(900.);normal=tilt(normal,gf);`;
    const M = () => new THREE.MeshPhysicalMaterial({ side: 2, roughness: .72, sheen: .5, sheenRoughness: .45, sheenColor: col(kit.main).lerp(col('#ffffff'), .35).multiplyScalar(.5), specularIntensity: .5 });
    const vp = 'uniform vec3 uLag,uLagL,uLagR;uniform float uW,uHem,uHip,uFlap,uS;';
    const jersey = patch(M(), { uniforms: U, pars, vertPars: vp,
      vert: `float dn=smoothstep(uS-.12,uW+.1,position.y)*smoothstep(uW+.01,uW+.12,position.y);transformed+=normal*dn*(.006*sin(uFlap*1.3+position.y*22.+position.x*9.))*min(length(uLag)*8.,1.);`,
      color: `float ax=abs(vRest.x),fr=step(0.,vRest.z-.012);
      // neckline and arm holes are cut analytically so the edges stay crisp
      vec2 nq=vec2(ax,(vRest.y-(uN+.035))); float nd=length(nq/vec2(.088,fr>.5?.150:.072))-1.; nd*=.085;
      float ty=clamp((uS+.09-vRest.y)/.26,0.,1.); float lim=mix(.142,uAx-.056,smoothstep(0.,.45,ty)); lim=mix(lim,uAx+.035,smoothstep(.5,1.,ty)); float ad=lim-ax;
      if(vRest.y<uS-.175)ad=.2; float e=min(nd,ad); if(e<0.)discard;
      vec2 kt=vec2(vRest.x*(fr>.5?1.:-1.)/.52+.5,(vRest.y-(uN-.53))/.60); vec3 c=texture2D(uKit,vec2((clamp(kt.x,0.02,.98)+(1.-fr))*.5,clamp(kt.y,0.02,.98))).rgb;
      float sideP=smoothstep(.052,.048,abs(vRest.z-.012+(uS-vRest.y)*.0)*1.)*step(.12,ax)*step(vRest.y,uS-.13); c=mix(c,uAlt,sideP); float pl=smoothstep(.0575,.0565,abs(vRest.z-.012))*step(.12,ax)*step(vRest.y,uS-.13); c=mix(c,uTrim,pl*(1.-sideP));
      if(e<.013)c=uTrim;if(e<.0045)c=uMain*.8; diffuseColor.rgb=c; if(!gl_FrontFacing)diffuseColor.rgb*=.35;`,
      normal: fold + weave });
    const shorts = patch(M(), { uniforms: U, pars, vertPars: vp,
      vert: `float hm=smoothstep(uHip-.02,uHem,position.y);vec3 lg=position.x>0.?uLagL:uLagR;transformed+=lg*hm*hm*.9;
       transformed+=normal*hm*.010*sin(uFlap*1.6+position.y*18.+atan(position.x-sign(position.x)*.12,position.z)*3.)*min(length(lg)*14.,1.);`,
      color: `float ax=abs(vRest.x);float hemL=uHem+.004; if(vRest.y<hemL||vRest.y>uW+.022)discard; vec3 c=uMain;
      float sw=.030+.055*smoothstep(uHip,uHem,vRest.y); float sz=abs(vRest.z-.0); float sp=step(.13,ax)*smoothstep(sw+.001,sw,sz); float sl=step(.13,ax)*smoothstep(sw+.009,sw+.008,sz);
      c=mix(c,uTrim,sl);c=mix(c,uAlt,sp); if(vRest.y>uW-.022)c=mix(uTrim,uMain,step(.5,fract((vRest.y-uW)*42.))); if(vRest.y<hemL+.014)c=uTrim;
      diffuseColor.rgb=c;if(!gl_FrontFacing)diffuseColor.rgb*=.3;`, normal: fold + weave });
    this.kitMats = [jersey, shorts]; return this.kitMats;
  }
  makeShoe(L) {
    const U = { uA: { value: col(L.shoe) }, uB: { value: col(L.shoe2) } };
    return patch(new THREE.MeshPhysicalMaterial({ roughness: .5, clearcoat: .15, clearcoatRoughness: .4, side: 2 }), { uniforms: U, vertPars: 'varying vec2 vMk;', vert: 'vMk=uv;', pars: 'uniform vec3 uA,uB;varying vec2 vMk;float knit;', 
      color: `float u=vMk.x,v=vMk.y;knit=0.;float s=min(abs(u-.25),abs(u-.75));float front=min(u,1.-u); vec3 c=uA; float r=v*15.;
      if(v>1.5)c=uA*.95; else if(r<1.2)c=uB*.55; else if(r<4.1){c=mix(uA,vec3(.9),.5);float w=(front-.25)*8.+ (r-2.6)*.8; if(w>0.&&w<1.4)c=uB;}
      else {knit=1.;c=uA; if(front<.075&&r>6.)c=uA*.55; float sw=(front-.13)*10.; float cu=5.2+sw*.95; if(sw>0.&&sw<3.2&&r>cu&&r<cu+1.7*(1.-sw*.22))c=uB; if(front>.41)c=uB; if(r>11.2)c=uB*.8; if(front<.06&&r<6.4)c=uB*.9; if(r<5.)c*=.7;}
      diffuseColor.rgb=c;`, normal: 'normal=tilt(normal,(knit*vnd(vRest*800.).xyz*.55*fade(800.)+(1.-knit)*vnd(vRest*vec3(90.,500.,90.)).xyz*.12));' });
  }
  makeHair(L, B, add) {
    const type = L.hair; if (type === 5) return; const src = B.skin.geo, lm = B.lm, P = src.attributes.position, N = src.attributes.normal, UV = src.attributes.uv, ix = src.index.array, eye = lm.eye, H = lm.top;
    const D = maskData(), hd = [0, 0, 0];
    const dens = i => { const x = Math.min(1023, UV.getX(i) * 1024 | 0), y = Math.min(1023, (1 - UV.getY(i)) * 1024 | 0); return D[(y * 1024 + x) * 4] / 255; };
    const map = new Map(), V = [], T = []; for (let t = 0; t < ix.length; t += 3) { const a = [ix[t], ix[t + 1], ix[t + 2]]; if (Math.min(P.getY(a[0]), P.getY(a[1]), P.getY(a[2])) < eye[1] - .09 || Math.max(...a.map(dens)) < .02) continue; for (const i of a) { if (!map.has(i)) { map.set(i, V.length); V.push(i); } T.push(map.get(i)); } }
    const cfg = [{ len: .016, side: .10, n: 12, s: 330 }, { len: .005, side: .8, n: 6, s: 520 }, { len: .032, side: .55, n: 16, s: 210 }, { len: .062, side: .06, n: 22, s: 210 }, { len: .085, side: .95, n: 26, s: 150 }][type], n = V.length, NL = cfg.n;
    const p = new Float32Array(n * NL * 3), nn = new Float32Array(n * NL * 3), h = new Float32Array(n * NL * 3), si = new Uint8Array(n * NL * 4), sw = new Float32Array(n * NL * 4), I = new Uint32Array(T.length * NL);
    for (let l = 0; l < NL; l++) { const f = (l + .3) / NL; for (let k = 0; k < n; k++) { const i = V[k], o = l * n + k, y = P.getY(i), up = THREE.MathUtils.smoothstep(y, eye[1] + .012, H - .035);
      let len = cfg.len * (cfg.side + (1 - cfg.side) * up), dx = N.getX(i), dy = N.getY(i), dz = N.getZ(i);
      if (type === 3 && up > .5) { const tgt = H + .045; len = Math.max(.012, (tgt - y)) * THREE.MathUtils.smoothstep(up, .55, .95); dx *= .25; dz *= .25; dy = 1; }
      const m = Math.hypot(dx, dy, dz) || 1; p[o * 3] = P.getX(i) + dx / m * len * f; p[o * 3 + 1] = y + dy / m * len * f; p[o * 3 + 2] = P.getZ(i) + dz / m * len * f;
      nn[o * 3] = N.getX(i); nn[o * 3 + 1] = N.getY(i); nn[o * 3 + 2] = N.getZ(i); h[o * 3] = f; h[o * 3 + 1] = dens(i); h[o * 3 + 2] = type === 0 ? .35 + .65 * up : 1; si[o * 4] = BI.head; sw[o * 4] = 1; }
      for (let k = 0; k < T.length; k++) I[l * T.length + k] = T[k] + l * n; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('hl', new THREE.BufferAttribute(h, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(n * NL).fill(1), 1)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const mat = patch(new THREE.MeshStandardMaterial({ color: L.hairColor, roughness: 1, envMapIntensity: .35 }), { uniforms: { uSc: { value: cfg.s } }, vertPars: 'attribute vec3 hl;varying vec3 vH;', vert: 'vH=hl;', pars: 'varying vec3 vH;uniform float uSc;',
      color: `float st=vn(vRest*uSc+vn(vRest*uSc*.4)*3.)*.62+vn(vRest*uSc*2.3)*.38; float edge=vH.y+ (st-.5)*.25; if(edge<.42||st<mix(.18,.66,vH.x)*mix(1.25,1.,vH.z))discard; diffuseColor.rgb*=mix(.30,1.5,vH.x)*(.7+.6*st);`, normal: `normal=tilt(normal,vnd(vRest*uSc)
.xyz*.5);` });
    add(g, mat, type > 1);
  }
  setMeter() {}
}
let _md; function maskData() { if (_md) return _md; const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(scalpImg, 0, 0); _md = g.getImageData(0, 0, 1024, 1024).data; return _md; }
