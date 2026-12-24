import * as THREE from 'three';
import { ageFactor, type BodyInput } from '../../shared/body.ts';
import { OUTFITS, type Look } from '../../shared/look.ts';
import { accumulateNormals, BodyModel, computeNormals, N_BODY, normalize, NV } from './BodyModel.ts';
import type { HumanData, ProxyMeta } from './HumanData.ts';
import { cardMaterial, clothMaterial, eyeMaterial, hairMaterials, skinMaterial, tex } from './materials.ts';

type Vec3 = [number, number, number];

/** Ein an das Basemesh gebundenes Teil (Haare, Kleidung, Augen …), folgt jeder Körperform. */
class Proxy {
  readonly pos: Float32Array; readonly nrm: Float32Array;
  readonly geo = new THREE.BufferGeometry(); readonly meshes: THREE.SkinnedMesh[] = [];
  readonly meta: ProxyMeta; readonly del: Uint16Array | null;
  private ref; private wt; private off; private map; private raw; private outP; private outN; private outT: Float32Array | null = null; private cutF: Float32Array | null = null;
  constructor(data: HumanData, readonly name: string) {
    const k = `p.${name}.`; this.meta = data.manifest.proxies[name];
    this.ref = data.u16(k + 'ref'); this.wt = data.f32(k + 'wt'); this.off = data.f32(k + 'off');
    this.map = data.u16(k + 'map'); this.raw = data.u16(k + 'rawTri');
    this.del = this.meta.hides ? data.u16(k + 'del') : null;
    this.pos = new Float32Array(this.ref.length); this.nrm = new Float32Array(this.ref.length);
    const n = this.map.length, si = data.u8(k + 'si'), sw = data.f32(k + 'sw'), osi = new Uint8Array(n * 4), osw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { osi[i * 4 + j] = si[this.map[i] * 4 + j]; osw[i * 4 + j] = sw[this.map[i] * 4 + j]; }
    this.outP = new Float32Array(n * 3); this.outN = new Float32Array(n * 3);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.outP, 3)).setAttribute('normal', new THREE.BufferAttribute(this.outN, 3));
    this.geo.setAttribute('uv', new THREE.BufferAttribute(data.f32(k + 'uv'), 2)); this.geo.setAttribute('skinIndex', new THREE.BufferAttribute(osi, 4)).setAttribute('skinWeight', new THREE.BufferAttribute(osw, 4));
    this.geo.setIndex(new THREE.BufferAttribute(data.u16(k + 'tri'), 1));
    if (data.has(k + 'cut')) { const c = (this.cutF = data.f32(k + 'cut')), o = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = c[this.map[i] * 3 + j]; this.geo.setAttribute('aCut', new THREE.BufferAttribute(o, 3));
      const bs = data.f32(k + 'base'), q = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) q[i * 3 + j] = bs[this.map[i] * 3 + j]; this.geo.setAttribute('aBase', new THREE.BufferAttribute(q, 3)); }
    if (this.meta.kind === 'hair') { this.outT = new Float32Array(n * 4); this.geo.setAttribute('tangent', new THREE.BufferAttribute(this.outT, 4)); }
  }
  fit(src: Float32Array, srcN: Float32Array | null, deform?: (p: Float32Array) => void) {
    const s = [1, 1, 1];
    for (let a = 0; a < 3; a++) { const e = this.meta.scale[a]; if (e) s[a] = Math.abs(src[e[0] * 3 + a] - src[e[1] * 3 + a]) / e[2]; }
    const { ref, wt, off, pos } = this, infl = this.meta.inflate ?? 0;
    for (let i = 0; i < ref.length; i += 3) {
      const a = ref[i] * 3, b = ref[i + 1] * 3, c = ref[i + 2] * 3, x = wt[i], y = wt[i + 1], z = wt[i + 2];
      for (let k = 0; k < 3; k++) pos[i + k] = src[a + k] * x + src[b + k] * y + src[c + k] * z + off[i + k] * s[k];
      if (infl && srcN) for (let k = 0; k < 3; k++) pos[i + k] += srcN[a + k] * infl;
    }
    if (this.meta.relax && srcN) this.relax(src, srcN, this.meta.relax, infl);
    deform?.(pos);
    computeNormals(pos, this.raw, this.nrm);
    const { map, outP, outN, nrm } = this;
    for (let i = 0; i < map.length; i++) { const v = map[i] * 3, o = i * 3; for (let k = 0; k < 3; k++) { outP[o + k] = pos[v + k]; outN[o + k] = nrm[v + k]; } }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
    if (this.outT) this.tangents(this.outT);
  }
  private nb: { a: Uint32Array; inv: Float32Array } | null = null;
  /** Stoff spannt über Vertiefungen: Laplace-Glättung, die nie unter die Haut rutscht */
  private relax(src: Float32Array, srcN: Float32Array, steps: number, infl: number) {
    const { pos, raw, ref } = this, n = pos.length;
    if (!this.nb) {
      const e = new Map<number, number>(), N = n / 3; for (let i = 0; i < raw.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const x = raw[i + a], y = raw[i + b]; const h = Math.min(x, y) * N + Math.max(x, y); e.set(h, (e.get(h) ?? 0) + 1); }
      const a = new Uint32Array(e.size * 2), c = new Float32Array(N); let k = 0; const rim = new Uint8Array(N); for (const [v, m] of e) { const x = Math.floor(v / N), y = v % N; a[k++] = x * 3; a[k++] = y * 3; c[x]++; c[y]++; if (m === 1) rim[x] = rim[y] = 1; }
      this.nb = { a, inv: c.map((v, i) => (rim[i] ? 0 : 1 / Math.max(1, v))) };
    }
    const { a, inv } = this.nb, sum = new Float32Array(n), min = infl * 0.82;
    for (let s = 0; s < steps; s++) {
      sum.fill(0); for (let i = 0; i < a.length; i += 2) { const x = a[i], y = a[i + 1]; for (let k = 0; k < 3; k++) { sum[x + k] += pos[y + k]; sum[y + k] += pos[x + k]; } }
      for (let i = 0; i < n; i += 3) {
        const w = inv[i / 3], r = ref[i] * 3; if (!w) continue; /* Stoffrand bleibt stehen */ let d = 0; for (let k = 0; k < 3; k++) { pos[i + k] = pos[i + k] * 0.4 + sum[i + k] * w * 0.6; d += (pos[i + k] - src[r + k]) * srcN[r + k]; }
        if (d < min) for (let k = 0; k < 3; k++) pos[i + k] += srcN[r + k] * (min - d);
      }
    }
    // Säume liegen an der Haut an
    const cut = this.cutF; if (cut) for (let i = 0; i < n; i += 3) {
      const m = Math.min(cut[i], cut[i + 1] * 1.6), t = Math.min(1, Math.max(0, m / 0.55)), w = 1 - t * t * (3 - 2 * t); if (w <= 0) continue;
      const r = ref[i] * 3; for (let k = 0; k < 3; k++) pos[i + k] += (src[r + k] + srcN[r + k] * infl * 0.55 - pos[i + k]) * w;
    }
  }
  /** Geglättete Tangenten (quer zur Strähne) für das anisotrope Haarglanzlicht */
  private tangents(T: Float32Array) {
    const p = this.outP, n = this.outN, uv = this.geo.attributes.uv.array, ix = this.geo.index!.array; T.fill(0);
    for (let i = 0; i < ix.length; i += 3) {
      const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]], du1 = uv[b * 2] - uv[a * 2], dv1 = uv[b * 2 + 1] - uv[a * 2 + 1], du2 = uv[c * 2] - uv[a * 2], dv2 = uv[c * 2 + 1] - uv[a * 2 + 1], det = du1 * dv2 - du2 * dv1;
      if (Math.abs(det) < 1e-12) continue; const s = Math.sign(det);
      for (let k = 0; k < 3; k++) { const t = ((p[b * 3 + k] - p[a * 3 + k]) * dv2 - (p[c * 3 + k] - p[a * 3 + k]) * dv1) * s; T[a * 4 + k] += t; T[b * 4 + k] += t; T[c * 4 + k] += t; }
      T[a * 4 + 3] = T[b * 4 + 3] = T[c * 4 + 3] = s;
    }
    for (let i = 0; i < T.length / 4; i++) {
      const o = i * 4, q = i * 3, d = T[o] * n[q] + T[o + 1] * n[q + 1] + T[o + 2] * n[q + 2]; for (let k = 0; k < 3; k++) T[o + k] -= n[q + k] * d;
      const l = Math.hypot(T[o], T[o + 1], T[o + 2]) || 1; for (let k = 0; k < 3; k++) T[o + k] /= l;
    }
    this.geo.attributes.tangent.needsUpdate = true;
  }
}

export interface BodyMetrics { groundY: number; armClear: number; stance: number; softness: number; bust: number; bellyFront: number; eyeY: number; height: number; widthMax: number }

export class CharacterView {
  readonly group = new THREE.Group();
  readonly bones: Record<string, THREE.Bone> = {};
  readonly rest: Record<string, THREE.Vector3> = {};
  readonly model: BodyModel;
  metrics: BodyMetrics = { groundY: -8.2, armClear: 0.2, stance: 0, softness: 0.3, bust: 0.3, bellyFront: 1, eyeY: 7.3, height: 16.6, widthMax: 2 };
  /** ARKit-Blendshape-Gewichte, werden jedes Bild auf das Gesicht angewandt */
  readonly face: Record<string, number> = {};
  readonly hairU; readonly skinU; readonly eyeU;
  private skeleton: THREE.Skeleton;
  private pos = new Float32Array(NV * 3); private nrm = new Float32Array(NV * 3); private tightsN = new Float32Array(NV * 3); private clothN = new Float32Array(NV * 3);
  private bodyGeo = new THREE.BufferGeometry(); private bodyMap; private bodyTriAll; private outP; private outN;
  private faceIds: Uint16Array; private faceTri: Uint32Array; private faceRender: Uint32Array; private faceNrmIds: Uint16Array; private tightsTri: Uint32Array;
  private proxies = new Map<string, Proxy>(); private active: Proxy[] = []; private facial: Proxy[] = [];
  private skin; private eye; private hair = hairMaterials(); private brow = cardMaterial('#3a2517'); private lash = cardMaterial('#0c0807');
  private cloth = new Map<string, THREE.MeshPhysicalMaterial>(); private look!: Look; private key = '';
  private armMask: Float32Array;
  private onGeometry: (() => void)[] = [];

  constructor(readonly data: HumanData) {
    this.model = new BodyModel(data); this.skin = skinMaterial(); this.eye = eyeMaterial(); this.hairU = this.hair.u; this.skinU = this.skin.u; this.eyeU = this.eye.u;
    // --- Skelett: Bones ohne Grundrotation, dadurch lassen sich Posen direkt in Körperachsen beschreiben
    const list: THREE.Bone[] = [];
    for (const b of data.manifest.bones) {
      const o = new THREE.Bone(); o.name = b.name; list.push(o); this.bones[b.name] = o; this.rest[b.name] = new THREE.Vector3();
      if (b.parent) this.bones[b.parent].add(o); else this.group.add(o);
    }
    this.skeleton = new THREE.Skeleton(list, list.map(() => new THREE.Matrix4()));
    // --- Körper
    this.bodyMap = data.u16('body.map'); this.bodyTriAll = data.u16('body.tri');
    const n = this.bodyMap.length, si = data.u8('skinIndex'), sw = data.f32('skinWeight'), osi = new Uint8Array(n * 4), osw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { osi[i * 4 + j] = si[this.bodyMap[i] * 4 + j]; osw[i * 4 + j] = sw[this.bodyMap[i] * 4 + j]; }
    this.outP = new Float32Array(n * 3); this.outN = new Float32Array(n * 3);
    const g = this.bodyGeo;
    g.setAttribute('position', new THREE.BufferAttribute(this.outP, 3)).setAttribute('normal', new THREE.BufferAttribute(this.outN, 3)).setAttribute('uv', new THREE.BufferAttribute(data.f32('body.uv'), 2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(osi, 4)).setAttribute('skinWeight', new THREE.BufferAttribute(osw, 4));
    g.setAttribute('aZone', new THREE.BufferAttribute(this.zones(), 2)); g.setIndex(new THREE.BufferAttribute(this.bodyTriAll.slice(), 1));
    this.addMesh(g, this.skin.material);
    // --- Gesichtsregion vorberechnen
    const ids = new Set<number>(); for (const t of Object.keys(data.manifest.targets)) if (t.startsWith('face/')) for (const v of data.target(t).ids) ids.add(v);
    this.faceIds = Uint16Array.from(ids);
    const raw = this.model.bodyTri, ft: number[] = [], fn = new Set<number>();
    for (let i = 0; i < raw.length; i += 3) if (ids.has(raw[i]) || ids.has(raw[i + 1]) || ids.has(raw[i + 2])) for (let k = 0; k < 3; k++) if (ids.has(raw[i + k])) fn.add(raw[i + k]);
    for (let i = 0; i < raw.length; i += 3) if (fn.has(raw[i]) || fn.has(raw[i + 1]) || fn.has(raw[i + 2])) ft.push(raw[i], raw[i + 1], raw[i + 2]);
    this.faceTri = Uint32Array.from(ft); this.faceNrmIds = Uint16Array.from(fn);
    const fr: number[] = []; for (let i = 0; i < n; i++) if (ids.has(this.bodyMap[i])) fr.push(i);
    this.faceRender = Uint32Array.from(fr);
    // Normalen der Kleidungs-Hilfsgeometrie aus allen Eigenbau-Teilen
    const tt: number[] = []; for (const [name, m] of Object.entries(data.manifest.proxies)) if (m.proc && !m.relax) {
      const r = data.u16(`p.${name}.ref`), t = data.u16(`p.${name}.rawTri`); for (const v of t) tt.push(r[v * 3]);
    }
    this.tightsTri = Uint32Array.from(tt);
    const names = data.manifest.bones.map((b) => b.name); this.armMask = new Float32Array(N_BODY);
    for (let v = 0; v < N_BODY; v++) for (let j = 0; j < 4; j++) if (/upperarm|lowerarm|hand|thumb|index|middle|ring|pinky|clavicle/.test(names[si[v * 4 + j]])) this.armMask[v] += sw[v * 4 + j];
    this.group.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  }
  onGeometryChange(f: () => void) { this.onGeometry.push(f); }

  /** x: Rötungszonen (Wangen, Nase, Ohren), y: Augenringe – aus der Lage auf dem Basemesh */
  private zones() {
    const v = this.data.f32('base'), n = this.bodyMap.length, out = new Float32Array(n * 2);
    const g = (x: number, y: number, z: number, cx: number, cy: number, cz: number, r: number) => Math.exp(-((x - cx) ** 2 + ((y - cy) * 1.1) ** 2 + (z - cz) ** 2) / (r * r));
    for (let i = 0; i < n; i++) {
      const o = this.bodyMap[i] * 3, x = Math.abs(v[o]), y = v[o + 1], z = v[o + 2];
      out[i * 2] = g(x, y, z, 0.42, 6.93, 1.3, 0.27) + 0.7 * g(x, y, z, 0, 6.93, 1.68, 0.16) + 0.5 * g(x, y, z, 0.76, 7.05, 0.45, 0.28);
      out[i * 2 + 1] = z > 0.9 ? Math.exp(-(((x - 0.27) / 0.2) ** 2) - ((y - 7.13) / 0.075) ** 2) : 0;
    }
    return out;
  }
  private addMesh(g: THREE.BufferGeometry, m: THREE.Material, order = 0) {
    const s = new THREE.SkinnedMesh(g, m); s.frustumCulled = false; s.renderOrder = order; s.castShadow = s.receiveShadow = true;
    s.bind(this.skeleton, new THREE.Matrix4()); this.group.add(s); return s;
  }
  private proxy(name: string) {
    let p = this.proxies.get(name); if (p) return p;
    p = new Proxy(this.data, name); const k = p.meta.kind; this.proxies.set(name, p);
    if (k === 'hair') { p.meshes.push(this.addMesh(p.geo, this.hair.solid, 1), this.addMesh(p.geo, this.hair.soft, 2)); p.meshes[1].castShadow = false; }
    else if (k === 'brow' || k === 'lash') { const m = this.addMesh(p.geo, k === 'brow' ? this.brow : this.lash, 3); m.castShadow = false; p.meshes.push(m); }
    else if (k === 'eye') p.meshes.push(this.addMesh(p.geo, this.eye.material));
    else if (k === 'teeth' || k === 'tongue') p.meshes.push(this.addMesh(p.geo, new THREE.MeshPhysicalMaterial({ map: tex(k), roughness: 0.28, clearcoat: 0.5, clearcoatRoughness: 0.2, color: k === 'teeth' ? '#d8d2c8' : '#b98a8a', envMapIntensity: 0.35 })));
    else {
      const hasN = !p.meta.proc && ['female_casualsuit01', 'female_casualsuit02', 'female_elegantsuit01', 'female_sportsuit01'].includes(name);
      const m = clothMaterial(name, !!p.meta.proc, hasN, p.meta.neck); this.cloth.set(name, m); p.meshes.push(this.addMesh(p.geo, m));
    }
    return p;
  }

  setLook(look: Look, ageYears: number) {
    this.look = look; const old = ageFactor(ageYears), U = this.skin.u, m = this.skin.material;
    // Alter: jung → mittel → alt, jeweils zwei Texturen überblenden
    const a = old < 0.45 ? 'young' : 'mid', b = old < 0.45 ? 'mid' : 'old';
    m.map = tex(`skin_light_${a}`); U.uLightB.value = tex(`skin_light_${b}`); U.uDarkA.value = tex(`skin_dark_${a}`); U.uDarkB.value = tex(`skin_dark_${b}`);
    U.uAge.value = old < 0.45 ? old / 0.45 : Math.min(1, (old - 0.45) / 0.4); U.uOld.value = Math.min(1, old * 1.15); m.normalScale.setScalar(0.5 + old * 0.75);
    U.uTone.value = look.skinTone; U.uTint.value.setRGB(1 + look.skinWarmth * 0.07, 1, 1 - look.skinWarmth * 0.1);
    m.sheenColor.set('#ffd9c8').multiplyScalar(1 - look.skinTone * 0.8);
    U.uLip.value.set(look.lipColor); U.uLipA.value = look.lipstick; U.uLid.value.set(look.eyeshadowColor); U.uLidA.value = look.eyeshadow; U.uNail.value.set(look.nailColor); U.uNailA.value = look.nails;
    this.eye.u.uIris.value.set(look.eyeColor); this.brow.color.set(look.browColor);
    const H = this.hair.u; H.uCol.value.set(look.hairColor); H.uTipCol.value.set(look.hairTipColor); H.uTip.value = look.hairTips; H.uGrey.value = Math.max(0, old - 0.35) * 1.1;
    const outfit = OUTFITS[look.outfit] ?? OUTFITS.basic;
    const want = [...(look.hair !== 'none' ? [look.hair] : []), look.brow, look.lashes, 'eyes', 'teeth', 'tongue', ...outfit.parts, ...(look.shoes !== 'none' ? [look.shoes] : [])].filter((n) => n in this.data.manifest.proxies);
    const key = want.join() + look.hairLength;
    if (key !== this.key) {
      this.key = key; this.active = want.map((n) => this.proxy(n));
      for (const p of this.proxies.values()) for (const o of p.meshes) o.visible = this.active.includes(p);
      this.facial = this.active.filter((p) => ['brow', 'lash', 'eye', 'teeth', 'tongue'].includes(p.meta.kind));
      if (look.hair !== 'none') { const t = tex(`hair_${look.hair}`); this.hair.solid.map = this.hair.soft.map = t; }
      this.brow.alphaMap = tex(look.brow, false); this.lash.alphaMap = tex(look.lashes, false);
      this.updateHidden(); this.dirty = true;
    }
    for (const n of outfit.parts) {
      const c = this.cloth.get(n)!, lower = /leggings|shorts|skirt/.test(n), t = c.userData.tint;
      if (t) { t.uTint.value.set(look.topColor); t.uTintA.value = look.recolor ? 1 : 0; }
      else c.color.set(lower && outfit.colors !== 'one' ? look.bottomColor : look.topColor);
    }
  }
  private dirty = true;
  setBody(b: BodyInput, immediate = false) { this.model.setTarget(b, immediate); this.dirty = true; }

  /** Haut unter Kleidung wird nicht gezeichnet – so sticht auch bei extremen Formen nichts durch. */
  private updateHidden() {
    const hide = new Uint8Array(NV); for (const p of this.active) if (p.del) for (const v of p.del) hide[v] = 1;
    const t = this.bodyTriAll, m = this.bodyMap, idx = this.bodyGeo.index!, a = idx.array as Uint16Array; let n = 0;
    for (let i = 0; i < t.length; i += 3) if (!(hide[m[t[i]]] && hide[m[t[i + 1]]] && hide[m[t[i + 2]]])) { a[n++] = t[i]; a[n++] = t[i + 1]; a[n++] = t[i + 2]; }
    this.bodyGeo.setDrawRange(0, n); idx.needsUpdate = true;
  }

  private refit() {
    const r = this.model.rest; this.pos.set(r);
    computeNormals(r, this.model.bodyTri, this.nrm); this.tightsN.fill(0); accumulateNormals(r, this.tightsTri, this.tightsN); normalize(this.tightsN);
    this.clothN.set(this.tightsN); this.clothN.set(this.nrm.subarray(0, N_BODY * 3));
    for (let i = 0; i < this.bodyMap.length; i++) { const v = this.bodyMap[i] * 3, o = i * 3; for (let k = 0; k < 3; k++) { this.outP[o + k] = r[v + k]; this.outN[o + k] = this.nrm[v + k]; } }
    this.bodyGeo.attributes.position.needsUpdate = true; this.bodyGeo.attributes.normal.needsUpdate = true;
    // Gelenke wandern mit dem Körper mit
    this.data.manifest.bones.forEach((b, i) => {
      const j = this.model.joint(b.verts) as Vec3; this.rest[b.name].set(...j);
      const o = this.bones[b.name]; o.position.copy(this.rest[b.name]); if (b.parent) o.position.sub(this.rest[b.parent]);
      this.skeleton.boneInverses[i].makeTranslation(-j[0], -j[1], -j[2]);
    });
    for (const p of this.active) p.fit(r, p.meta.proc ? this.clothN : null, p.meta.kind === 'hair' ? this.hairDeform : undefined);
    this.measure(); this.group.scale.setScalar(this.model.scale);
    for (const f of this.onGeometry) f();
  }
  private hairDeform = (p: Float32Array) => {
    let lo = Infinity, hi = -Infinity; for (let i = 1; i < p.length; i += 3) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); }
    const L = this.look.hairLength, y0 = hi - 1.25, H = this.hair.u; H.uYTop.value = hi; H.uCut.value = -99;
    if (L < 1) H.uCut.value = lo + (Math.max(lo, y0 + 0.1) - lo) * (1 - L);
    else if (L > 1) for (let i = 1; i < p.length; i += 3) if (p[i] < y0) p[i] = y0 - (y0 - p[i]) * L;
    H.uYLow.value = L < 1 ? H.uCut.value : y0 - (y0 - lo) * L;
  };

  private measure() {
    const r = this.model.rest, R = this.rest; let lo = Infinity, belly = 0, wide = 0;
    for (let i = 0; i < N_BODY; i++) lo = Math.min(lo, r[i * 3 + 1]);
    for (const p of this.active) if (p.name.startsWith('shoes')) for (let i = 1; i < p.pos.length; i += 3) lo = Math.min(lo, p.pos[i]);
    // Wie weit müssen die Arme abstehen, damit sie Rumpf und Hüfte nicht durchdringen?
    const S = R.upperarm_l, E = R.lowerarm_l, W = R.hand_l, armLen = S.distanceTo(E) + E.distanceTo(W);
    let armR = 0; const ax = E.clone().sub(S).normalize(), q = new THREE.Vector3(); let nR = 0;
    let clear = 0.06, thigh = 0; const hipY = R.thigh_l.y, kneeY = R.calf_l.y;
    for (let i = 0; i < N_BODY; i++) {
      const x = r[i * 3], y = r[i * 3 + 1], z = r[i * 3 + 2]; if (x < 0) continue;
      if (this.armMask[i] > 0.9) { q.set(x, y, z).sub(E); const t = q.dot(ax); if (Math.abs(t) < 0.9) { armR += q.addScaledVector(ax, -t).length(); nR++; } }
    }
    armR = nR ? armR / nR : 0.4;
    for (let i = 0; i < N_BODY; i++) {
      const x = r[i * 3], y = r[i * 3 + 1], z = r[i * 3 + 2]; if (x < 0) continue;
      if (this.armMask[i] < 0.08) {
        const dy = S.y - y;
        if (dy > 1.3 && dy < armLen + 1.2 && Math.abs(z - S.z) < 1.6 + armR) clear = Math.max(clear, Math.atan2(x + armR * 0.8 - S.x, dy));
        if (y > hipY - 0.5 && y < R.spine_03.y) belly = Math.max(belly, z);
        wide = Math.max(wide, x);
      }
      if (y < hipY - 0.9 && y > kneeY + 1) thigh = Math.max(thigh, 2 * R.thigh_l.x - 2 * x < 0 ? x - R.thigh_l.x : 0);
    }
    const f = this.model.fatness;
    this.metrics = { groundY: lo, armClear: Math.min(0.95, clear), stance: Math.max(0, thigh - R.thigh_l.x * 0.95) * 0.75, softness: Math.min(1.6, 0.25 + Math.max(0, f) * 0.5), bust: 0.3 + Math.max(0, f) * 0.2, bellyFront: belly, eyeY: this.model.joint([14598, 14670])[1], height: BodyModel.height(r), widthMax: wide };
  }

  /** Pro Bild: Morph-Übergang + Mimik */
  update(dt: number) {
    if (this.model.step(dt) || this.dirty) { this.refit(); this.dirty = false; }
    const { rest } = this.model, { pos, faceIds, nrm } = this;
    for (const v of faceIds) { const o = v * 3; pos[o] = rest[o]; pos[o + 1] = rest[o + 1]; pos[o + 2] = rest[o + 2]; }
    for (const k in this.face) if (Math.abs(this.face[k]) > 1e-3) this.model.addTarget(pos, `face/${k}`, this.face[k]);
    for (const v of this.faceNrmIds) { const o = v * 3; nrm[o] = nrm[o + 1] = nrm[o + 2] = 0; }
    this.faceNormals();
    for (const i of this.faceRender) { const v = this.bodyMap[i] * 3, o = i * 3; for (let k = 0; k < 3; k++) { this.outP[o + k] = pos[v + k]; this.outN[o + k] = nrm[v + k]; } }
    this.bodyGeo.attributes.position.needsUpdate = true; this.bodyGeo.attributes.normal.needsUpdate = true;
    for (const p of this.facial) p.fit(pos, null);
  }
  private faceMask = new Uint8Array(NV); private maskReady = false;
  private faceNormals() {
    if (!this.maskReady) { for (const v of this.faceNrmIds) this.faceMask[v] = 1; this.maskReady = true; }
    const t = this.faceTri, p = this.pos, n = this.nrm, M = this.faceMask;
    for (let i = 0; i < t.length; i += 3) {
      const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (let k = 0; k < 3; k++) if (M[t[i + k]]) { const o = t[i + k] * 3; n[o] += x; n[o + 1] += y; n[o + 2] += z; }
    }
    for (const v of this.faceNrmIds) { const o = v * 3, l = Math.hypot(n[o], n[o + 1], n[o + 2]) || 1; n[o] /= l; n[o + 1] /= l; n[o + 2] /= l; }
  }
}
