import * as THREE from 'three';

const cache = new Map<string, THREE.Texture>();
export function tex(name: string, srgb = true) {
  let t = cache.get(name);
  if (!t) {
    // über fetch + blob:, damit Bilder auch in eingebetteten Ansichten (fremder Ursprung) als WebGL-Textur erlaubt sind
    const o = (t = new THREE.Texture());
    void fetch(`${import.meta.env.BASE_URL}assets/tex/${name}.webp`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); }).then((b) => new THREE.ImageLoader().loadAsync(URL.createObjectURL(b))).then((im) => { o.image = im; o.needsUpdate = true; URL.revokeObjectURL(im.src); }).catch((e) => console.error('Textur fehlt:', name, e));
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    cache.set(name, t);
  }
  return t;
}
const col = (c: string) => new THREE.Color(c);

// ---------------------------------------------------------------- Haut
export function skinMaterial() {
  const u = {
    uLightB: { value: tex('skin_light_young') }, uDarkA: { value: tex('skin_dark_young') }, uDarkB: { value: tex('skin_dark_young') },
    uNormalOld: { value: tex('skin_normal_old', false) }, uMask: { value: tex('mask_makeup', false) },
    uAge: { value: 0 }, uOld: { value: 0 }, uTone: { value: 0.1 }, uTint: { value: col('#fff') },
    uLip: { value: col('#b4434f') }, uLipA: { value: 0 }, uLid: { value: col('#6a4a55') }, uLidA: { value: 0 }, uNail: { value: col('#c04050') }, uNailA: { value: 0 },
    uFlush: { value: 0 }, uTired: { value: 0 }, uPale: { value: 0 }, uSweat: { value: 0 },
  };
  const m = new THREE.MeshPhysicalMaterial({ map: tex('skin_light_young'), normalMap: tex('skin_normal_young', false), normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.52, specularIntensity: 0.55, sheen: 0.25, sheenRoughness: 0.55, sheenColor: col('#ffd9c8') });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aZone; varying vec2 vZone;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZone = aZone;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vZone; uniform sampler2D uLightB, uDarkA, uDarkB, uNormalOld, uMask;
        uniform float uAge, uOld, uTone, uLipA, uLidA, uNailA, uFlush, uTired, uPale, uSweat; uniform vec3 uTint, uLip, uLid, uNail; vec3 gMask;`)
      .replace('#include <map_fragment>', `
        vec3 light = mix(texture2D(map, vMapUv).rgb, texture2D(uLightB, vMapUv).rgb, uAge);
        vec3 dark = mix(texture2D(uDarkA, vMapUv).rgb, texture2D(uDarkB, vMapUv).rgb, uAge);
        vec3 skin = exp(mix(log(light + .004), log(dark + .004), uTone)) * uTint;
        gMask = texture2D(uMask, vMapUv).rgb;
        float lum = dot(skin, vec3(.3, .59, .11));
        skin = mix(skin, uLip * (.45 + lum * 1.3), gMask.r * uLipA);
        skin = mix(skin, uLid * (.4 + lum), gMask.g * uLidA);
        skin = mix(skin, uNail * (.75 + lum * .6), step(.4, gMask.b) * uNailA);
        skin *= mix(vec3(1.), vec3(1.12, .72, .7), clamp(vZone.x * uFlush, 0., 1.));
        skin *= mix(vec3(1.), vec3(.66, .58, .68), clamp(vZone.y * uTired, 0., 1.));
        skin = mix(skin, vec3(dot(skin, vec3(.33))) * vec3(1.05, 1.06, 1.), uPale * .55);
        diffuseColor.rgb *= skin;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness;
        roughnessFactor = mix(roughnessFactor, .28, gMask.r * (.55 + uLipA * .3));
        roughnessFactor = mix(roughnessFactor, .2, step(.4, gMask.b));
        roughnessFactor -= vZone.x * .06 + uSweat * .22;`)
      .replace('#include <normal_fragment_maps>', `
        vec3 mapN = mix(texture2D(normalMap, vNormalMapUv).xyz, texture2D(uNormalOld, vNormalMapUv).xyz, uOld) * 2. - 1.;
        mapN.xy *= normalScale; normal = normalize(tbn * mapN);`)
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', `
        vec3 irradiance = dotNL * directLight.color;
        { vec3 w = vec3(.28, .12, .08); // günstige Näherung für Lichtstreuung unter der Haut
          vec3 wrapped = max(vec3(0.), (dot(geometryNormal, directLight.direction) + w) / (1. + w));
          reflectedLight.directDiffuse += max(vec3(0.), wrapped - dotNL) * directLight.color * BRDF_Lambert(material.diffuseColor); }`));
  };
  return { material: m, u };
}

// ---------------------------------------------------------------- Haare
export function hairMaterials() {
  const u = { uCol: { value: col('#4a2c1a') }, uTipCol: { value: col('#6b4326') }, uTip: { value: 0 }, uCut: { value: -99 }, uYTop: { value: 8 }, uYLow: { value: 3 }, uSway: { value: new THREE.Vector3() }, uGrey: { value: 0 } };
  const patch = (m: THREE.MeshPhysicalMaterial) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY; uniform vec3 uSway; uniform float uYTop;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = position.y; { float k = max(0., uYTop - .9 - position.y); transformed += uSway * k * k * .1; }');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vY; uniform vec3 uCol, uTipCol; uniform float uTip, uCut, uYTop, uYLow, uGrey;\nfloat h1(float n){return fract(sin(n*127.1)*43758.5);}')
        .replace('#include <map_fragment>', `vec4 t = texture2D(map, vMapUv);
          float strand = h1(floor(vMapUv.x * 420.));
          if (vY < uCut + strand * .22) discard;
          float tip = smoothstep(uYTop - .6, min(uYLow, uYTop - 1.2), vY) * uTip;
          vec3 hc = mix(uCol, uTipCol, tip);
          hc = mix(hc, vec3(.55, .54, .53), clamp(uGrey * (.55 + strand * .5 + t.r * .4), 0., .95));
          float l = t.r; diffuseColor.rgb = hc * (.22 + .95 * l * l + .45 * l);
          diffuseColor.a = t.a;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness + (.5 - t.r) * .25, .1, 1.);');
    };
    return m;
  };
  const base = { map: new THREE.Texture(), side: THREE.DoubleSide, roughness: 0.55, anisotropy: 0.7, anisotropyRotation: Math.PI / 2, specularIntensity: 0.38 };
  return {
    u,
    solid: patch(new THREE.MeshPhysicalMaterial({ ...base, alphaTest: 0.55 })),
    soft: patch(new THREE.MeshPhysicalMaterial({ ...base, transparent: true, depthWrite: false, alphaTest: 0.03 })),
  };
}
/** Brauen/Wimpern: nur Alphatextur, einfarbig */
export function cardMaterial(color: string) {
  const m = new THREE.MeshStandardMaterial({ color, transparent: true, depthWrite: false, alphaMap: new THREE.Texture(), side: THREE.DoubleSide, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', 'diffuseColor.a *= texture2D(alphaMap, vAlphaMapUv).r;'); };
  return m;
}

// ---------------------------------------------------------------- Augen
export function eyeMaterial() {
  const u = { uIris: { value: col('#5b7f95') }, uRed: { value: 0 }, uPupil: { value: 1 } };
  const m = new THREE.MeshPhysicalMaterial({ map: tex('eye'), alphaTest: 0.5, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.9 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uIris; uniform float uRed, uPupil;')
      .replace('#include <map_fragment>', `
        vec2 cA = vec2(.7035, .7045), cB = vec2(.2915, .299);
        vec2 c = distance(vMapUv, cA) < distance(vMapUv, cB) ? cA : cB;
        vec2 dv = vMapUv - c; float r = length(dv);
        float rr = r < .113 ? mix(r, .113 * pow(r / .113, 1. / uPupil), 1.) : r;
        vec4 e = texture2D(map, c + dv * (r > 1e-4 ? rr / r : 1.));
        diffuseColor.a = texture2D(map, vMapUv).a;
        float iris = 1. - smoothstep(.103, .116, r); float l = dot(e.rgb, vec3(.33));
        vec3 ic = uIris * (l * 2.1 + .05); ic += uIris * .5 * smoothstep(.075, .03, r) * smoothstep(.02, .06, l);
        vec3 scl = e.rgb * mix(vec3(.94, .92, .9), vec3(1.0, .68, .64), uRed);
        scl *= 1. - .55 * smoothstep(.13, .27, r);
        diffuseColor.rgb = mix(scl, ic, iris);`);
  };
  return { material: m, u };
}

// ---------------------------------------------------------------- Stoffe
let knit: THREE.Texture | null = null;
function knitNormal() {
  if (knit) return knit;
  const n = 128, h = (x: number, y: number) => { const a = (x / n) * Math.PI * 16, b = (y / n) * Math.PI * 16; return Math.sin(a + (Math.floor(y / 8) % 2) * Math.PI) * 0.5 + Math.sin(b) * 0.5; };
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = new THREE.Vector3(h(x - 1, y) - h(x + 1, y), h(x, y - 1) - h(x, y + 1), 1.6).normalize(), o = (y * n + x) * 4;
    d[o] = (v.x * 0.5 + 0.5) * 255; d[o + 1] = (v.y * 0.5 + 0.5) * 255; d[o + 2] = (v.z * 0.5 + 0.5) * 255; d[o + 3] = 255;
  }
  knit = new THREE.DataTexture(d, n, n); knit.wrapS = knit.wrapT = THREE.RepeatWrapping; knit.repeat.set(26, 26);
  knit.generateMipmaps = true; knit.minFilter = THREE.LinearMipmapLinearFilter; knit.magFilter = THREE.LinearFilter; knit.anisotropy = 8; knit.needsUpdate = true;
  return knit;
}
export function clothMaterial(name: string, proc: boolean, hasNormal: boolean, neck?: [number, number, number] | null) {
  if (proc) {
    const m = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, normalMap: knitNormal(), normalScale: new THREE.Vector2(0.12, 0.12), roughness: 0.88, sheen: 0.3, sheenRoughness: 0.6, sheenColor: col('#77777f') });
    m.onBeforeCompile = (s) => { s.uniforms.uNeck = { value: new THREE.Vector3(...(neck ?? [0, 0, 0])) }; // Säume pixelgenau schneiden und mit Naht versehen
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aCut, aBase; varying vec3 vCut, vBase;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = aCut; vBase = aBase;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCut, vBase; uniform vec3 uNeck;')
        .replace('#include <map_fragment>', `vec3 cut = vCut;
          if (uNeck.x > 0.) { float ry = .8 + (uNeck.y - .8) * clamp((vBase.z + .1) / .7, 0., 1.); cut.x = length(vec2(vBase.x / uNeck.x, min(vBase.y - uNeck.z, 0.) / ry)) - 1.; }
          if (min(cut.x, min(cut.y, cut.z)) < 0.) discard;
          { vec3 w = vec3(.07, .06, .13); vec3 h = smoothstep(w * .75, w, cut) - smoothstep(w, w * 1.3, cut); diffuseColor.rgb *= 1. - .28 * max(h.x, max(h.y, h.z)); }
          if (!gl_FrontFacing) diffuseColor.rgb *= .6;`);
    };
    return m;
  }
  const u = { uTint: { value: col('#fff') }, uTintA: { value: 0 } };
  const m = new THREE.MeshPhysicalMaterial({ map: tex(name), normalMap: hasNormal ? tex(name + '_n', false) : null, side: THREE.DoubleSide, roughness: name.startsWith('shoes') ? 0.55 : 0.85, sheen: 0.25, sheenRoughness: 0.7 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint; uniform float uTintA;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(.3,.59,.11)); diffuseColor.rgb = mix(diffuseColor.rgb, uTint * pow(l, .6) * 1.9, uTintA); }');
  };
  m.userData.tint = u;
  return m;
}
