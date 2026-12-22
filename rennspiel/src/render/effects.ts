import * as THREE from 'three';
import { clamp01, lerp } from '../core/math';
import * as T from './textures';
import { REFLECT_LAYER } from './world';

interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; s0: number; s1: number; r: number; g: number; b: number; a: number; rot: number; vr: number; grav: number; drag: number }

/** Partikel als instanzierte, zur Kamera gedrehte Quads. */
export class Particles {
  readonly mesh: THREE.Mesh;
  private list: P[] = [];
  private pos: THREE.InstancedBufferAttribute; private col: THREE.InstancedBufferAttribute; private extra: THREE.InstancedBufferAttribute;
  private geo = new THREE.InstancedBufferGeometry();
  constructor(readonly max: number, additive: boolean, fog: THREE.Color, near: number, far: number) {
    const q = new THREE.PlaneGeometry(1, 1);
    this.geo.index = q.index; this.geo.setAttribute('position', q.attributes.position); this.geo.setAttribute('uv', q.attributes.uv);
    const mk = (n: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    this.pos = mk(3); this.col = mk(4); this.extra = mk(2);
    this.geo.setAttribute('ipos', this.pos); this.geo.setAttribute('icol', this.col); this.geo.setAttribute('iex', this.extra);
    this.geo.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { map: { value: additive ? T.softDot() : T.smokePuff() }, fogC: { value: fog }, fogR: { value: new THREE.Vector2(near, far) } },
      vertexShader: `attribute vec3 ipos; attribute vec4 icol; attribute vec2 iex; varying vec2 vUv; varying vec4 vC; varying float vF; uniform vec2 fogR;
        void main(){ vUv=uv; vC=icol; float c=cos(iex.y),s=sin(iex.y); vec4 mv=modelViewMatrix*vec4(ipos,1.); mv.xy+=mat2(c,s,-s,c)*position.xy*iex.x; vF=smoothstep(fogR.x,fogR.y,-mv.z); vC.a*=smoothstep(.4,2.2,-mv.z); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 fogC; varying vec2 vUv; varying vec4 vC; varying float vF;
        void main(){ vec4 t=texture2D(map,vUv); ${additive ? 'gl_FragColor=vec4(vC.rgb*(1.-vF), t.a*vC.a);' : 'gl_FragColor=vec4(mix(vC.rgb*t.rgb,fogC,vF), t.a*vC.a);'}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 11 : 10;
    if (additive) this.mesh.layers.enable(REFLECT_LAYER);
  }
  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, s0: number, s1: number, c: THREE.Color, a: number, grav = 0, drag = 1) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({ x, y, z, vx, vy, vz, life, max: life, s0, s1, r: c.r, g: c.g, b: c.b, a, rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 2, grav, drag });
  }
  update(dt: number) {
    let n = 0;
    for (const p of this.list) {
      p.life -= dt; if (p.life <= 0) continue;
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k - p.grav * dt; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt;
      const t = 1 - p.life / p.max; this.list[n] = p;
      this.pos.setXYZ(n, p.x, p.y, p.z); this.col.setXYZW(n, p.r, p.g, p.b, p.a * (1 - t) * Math.min(1, t * 12 + 0.3)); this.extra.setXY(n, lerp(p.s0, p.s1, Math.sqrt(t)), p.rot); n++;
    }
    this.list.length = n; this.geo.instanceCount = n;
    this.pos.needsUpdate = this.col.needsUpdate = this.extra.needsUpdate = true;
  }
}

/** Reifenspuren als Ringpuffer aus Quads. */
export class Skids {
  readonly mesh: THREE.Mesh;
  private n = 0; private pos: THREE.BufferAttribute; private al: THREE.BufferAttribute; private last = new Map<string, THREE.Vector3[]>();
  constructor(private max: number, color: number) {
    const g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(max * 12), 3); this.al = new THREE.BufferAttribute(new Float32Array(max * 4), 1);
    this.pos.setUsage(THREE.DynamicDrawUsage); this.al.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.pos); g.setAttribute('al', this.al);
    const ix: number[] = []; for (let i = 0; i < max; i++) { const a = i * 4; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8, uniforms: { c: { value: new THREE.Color(color) } },
      vertexShader: 'attribute float al; varying float vA; void main(){ vA=al; vec4 mv=modelViewMatrix*vec4(position,1.); vA*=1.-smoothstep(60.,140.,-mv.z); gl_Position=projectionMatrix*mv; }', fragmentShader: 'uniform vec3 c; varying float vA; void main(){ gl_FragColor=vec4(c,vA); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  /** Rechter Vektor (rx,rz); a = Stärke 0..1, 0 beendet die Spur. */
  track(key: string, x: number, y: number, z: number, rx: number, rz: number, a: number, w = 0.13) {
    if (a <= 0.02) { this.last.delete(key); return; }
    const l = new THREE.Vector3(x - rx * w, y + 0.03, z - rz * w), r = new THREE.Vector3(x + rx * w, y + 0.03, z + rz * w), p = this.last.get(key);
    if (p && p[0].distanceToSquared(l) < 0.2) return;
    if (p && p[0].distanceToSquared(l) < 30) {
      const i = this.n++ % this.max, o = i * 4; [p[0], p[1], l, r].forEach((v, k) => this.pos.setXYZ(o + k, v.x, v.y, v.z)); this.al.array.fill(a * 0.6, o, o + 4);
      this.pos.addUpdateRange(o * 3, 12); this.al.addUpdateRange(o, 4); this.pos.needsUpdate = this.al.needsUpdate = true;
    }
    this.last.set(key, [l, r]);
  }
  flushed() { this.pos.clearUpdateRanges(); this.al.clearUpdateRanges(); }
}

/** Schnee, Regen oder Staub in einem mitlaufenden Volumen – komplett auf der GPU. */
export function weather(kind: 'snow' | 'rain' | 'dust', count: number) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), s = new Float32Array(count * 3);
  for (let i = 0; i < s.length; i++) s[i] = Math.random();
  g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 3)); g.instanceCount = count;
  const u = { t: { value: 0 }, cam: { value: new THREE.Vector3() }, vel: { value: new THREE.Vector3() }, map: { value: T.softDot() } }, rain = kind === 'rain';
  const box = rain ? '50.,26.,50.' : '64.,30.,64.', fall = rain ? 34 : kind === 'snow' ? 3.2 : -0.3;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u, blending: kind === 'snow' ? THREE.NormalBlending : THREE.AdditiveBlending,
    vertexShader: `attribute vec3 seed; varying vec2 vUv; varying float vA; uniform float t; uniform vec3 cam, vel;
      void main(){ vUv=uv; vec3 B=vec3(${box}); vec3 p=seed*B; p.y-=t*${fall.toFixed(2)}*(.8+seed.x*.4); p.x+=${rain ? 't*3.' : 'sin(t*.7+seed.z*40.)*1.6+t*1.2'}; p.z+=${rain ? '0.' : 'cos(t*.5+seed.x*40.)*1.4'};
      p=mod(p-cam+B*.5,B)-B*.5+cam; vec4 mv=viewMatrix*vec4(p,1.); float d=-mv.z; vA=smoothstep(.6,3.,d)*(1.-smoothstep(18.,${rain ? '25.' : '32.'},d));
      ${rain ? 'vec3 dir=normalize((viewMatrix*vec4(vec3(3.,-34.,0.)-vel*.75,0.)).xyz); vec2 a=normalize(dir.xy+1e-4); mv.xyz+=dir*position.y*1.1; mv.xy+=vec2(-a.y,a.x)*position.x*.018;'
        : `mv.xy+=position.xy*${kind === 'snow' ? '(.07+seed.y*.07)' : '(.03+seed.y*.05)'};`}
      gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vA; void main(){ float a=${rain ? '(1.-abs(vUv.x-.5)*2.)*smoothstep(0.,.3,vUv.y)*.28' : 'texture2D(map,vUv).a'}; gl_FragColor=vec4(${rain ? 'vec3(.62,.72,1.)' : kind === 'snow' ? 'vec3(1.)' : 'vec3(1.,.72,.45)*.5'},a*vA*${kind === 'snow' ? '.9' : '.8'}); }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 12;
  return { mesh, update: (t: number, cam: THREE.Vector3, vel: THREE.Vector3) => { u.t.value = t % 1000; u.cam.value.copy(cam); u.vel.value.copy(vel); } };
}

/** Expandierende Leuchtringe (Explosion, Schockwelle). */
export class Rings {
  readonly group = new THREE.Group(); private free: THREE.Mesh[] = []; private live: { m: THREE.Mesh; t: number; d: number; r: number }[] = [];
  private geo = new THREE.RingGeometry(0.8, 1, 56).rotateX(-Math.PI / 2);
  spawn(x: number, y: number, z: number, r: number, d: number, c: THREE.Color) {
    const m = this.free.pop() ?? new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    (m.material as THREE.MeshBasicMaterial).color.copy(c); m.position.set(x, y + 0.5, z); m.visible = true; m.layers.enable(REFLECT_LAYER); this.group.add(m); this.live.push({ m, t: 0, d, r }); return m;
  }
  update(dt: number) { this.live = this.live.filter((q) => { q.t += dt; const k = clamp01(q.t / q.d); q.m.scale.setScalar(1 + (q.r - 1) * (1 - (1 - k) ** 2)); (q.m.material as THREE.MeshBasicMaterial).opacity = 1 - k; if (k >= 1) { q.m.visible = false; this.free.push(q.m); return false; } return true; }); }
}
