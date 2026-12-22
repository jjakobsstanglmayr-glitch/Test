import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { QUALITY, REFLECT_LAYER, type Quality, type World } from './world';
import { setAnisotropy } from './textures';

const FinalShader = {
  uniforms: { tDiffuse: { value: null }, blur: { value: 0 }, vig: { value: 0.32 }, flash: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float blur,vig,flash; varying vec2 vUv;
    void main(){ vec2 c=vUv-vec2(.5,.46); vec3 col=texture2D(tDiffuse,vUv).rgb;
      if(blur>.002){ float w=smoothstep(.16,.75,length(c)); vec3 s=col; for(int i=1;i<6;i++) s+=texture2D(tDiffuse,vUv-c*blur*w*float(i)*.028).rgb; col=s/6.; }
      col*=1.-vig*smoothstep(.35,.95,length(c)*1.25); col+=flash;
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export class GameRenderer {
  readonly gl: THREE.WebGLRenderer;
  quality: Quality = QUALITY[1];
  dynamic = true;
  scale = 1;
  fps = 60;
  private composer: EffectComposer | null = null; private renderPass: RenderPass | null = null; private bloom: UnrealBloomPass | null = null; private final: ShaderPass | null = null;
  private refl: THREE.WebGLRenderTarget | null = null; private vcam = new THREE.PerspectiveCamera();
  private w = 1; private h = 1; private avg = 1 / 60; private cool = 0; private good = 0; private ceiling = 1;
  blur = 0; flash = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    this.gl.toneMapping = THREE.ACESFilmicToneMapping; this.gl.shadowMap.type = THREE.PCFShadowMap;
    // iPadOS verwirft Grafikspeicher im Hintergrund gelegentlich
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => location.reload());
    this.resize();
  }

  setQuality(q: Quality) {
    this.quality = q; this.scale = 1; this.ceiling = 1; this.gl.shadowMap.enabled = q.shadows > 0;
    setAnisotropy(Math.min([2, 4, 8][q.level], this.gl.capabilities.getMaxAnisotropy()));
    this.composer?.dispose(); this.bloom?.dispose(); this.refl?.dispose(); this.composer = null; this.refl = null; this.bloom = null;
    if (q.level > 0) {
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.samples });
      this.composer = new EffectComposer(this.gl, rt); this.renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera()); this.composer.addPass(this.renderPass);
      this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.4, 0.4, 1); this.composer.addPass(this.bloom);
      this.final = new ShaderPass(FinalShader); this.composer.addPass(this.final);
    }
    this.resize();
  }

  resize() {
    this.w = Math.max(1, innerWidth); this.h = Math.max(1, innerHeight);
    const pr = Math.min(devicePixelRatio || 1, this.quality.maxPixelRatio) * this.scale;
    this.gl.setPixelRatio(pr); this.gl.setSize(this.w, this.h, false);
    if (this.composer) { this.composer.setPixelRatio(pr); this.composer.setSize(this.w, this.h); const k = this.quality.level === 2 ? 0.5 : 0.35; this.bloom!.setSize(this.w * pr * k, this.h * pr * k); }
    if (this.quality.reflections) { const s = this.quality.reflections * pr; const rw = Math.max(64, Math.round(this.w * s)), rh = Math.max(64, Math.round(this.h * s)); if (this.refl) this.refl.setSize(rw, rh); else this.refl = new THREE.WebGLRenderTarget(rw, rh, { type: THREE.HalfFloatType }); }
  }

  /** Auflösung an die gemessene Bildzeit anpassen. */
  measure(dt: number) {
    if (dt > 0.25) return;
    this.avg += (dt - this.avg) * 0.05; this.fps = 1 / this.avg; this.cool -= dt;
    if (!this.dynamic || this.cool > 0) return;
    if (this.fps < 52 && this.scale > 0.5) {
      this.ceiling = Math.max(0.55, this.scale - 0.05); this.scale = Math.max(0.5, this.scale - (this.fps < 40 ? 0.2 : 0.1)); this.cool = 1.6; this.good = 0; this.resize();
    } else if (this.fps > 58.5) {
      this.good += dt;
      if (this.good > 9 && this.scale < this.ceiling - 0.04) { this.scale = Math.min(this.ceiling, this.scale + 0.05); this.good = 0; this.cool = 3; this.resize(); }
      if (this.good > 40) this.ceiling = Math.min(1, this.ceiling + 0.1);
    } else this.good = 0;
  }

  /** Spiegelbild der Szene an der Fahrbahnebene (Ursprung o, Normale n). */
  reflect(world: World, cam: THREE.PerspectiveCamera, o: THREE.Vector3, n: THREE.Vector3) {
    if (!this.refl || !world.theme.wet) { world.roadUniforms.reflOn.value = 0; return; }
    const v = this.vcam, view = o.clone().sub(cam.position);
    if (view.dot(n) > 0) return;
    v.position.copy(cam.position).sub(o).reflect(n).add(o);
    const look = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).add(cam.position), target = look.sub(o).reflect(n).add(o);
    v.up.set(0, 1, 0).applyQuaternion(cam.quaternion).reflect(n); v.lookAt(target); v.near = cam.near; v.far = Math.min(cam.far, 420); v.updateMatrixWorld(); v.projectionMatrix.copy(cam.projectionMatrix);
    // Reflect dreht die Händigkeit nicht im Bild: Projektion liefert Textur-Koordinaten direkt
    world.roadUniforms.reflMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // Schräge Nahebene schneidet alles unter der Fahrbahn ab
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, o).applyMatrix4(v.matrixWorldInverse), p = v.projectionMatrix.elements;
    const c = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant), q = new THREE.Vector4((Math.sign(c.x) + p[8]) / p[0], (Math.sign(c.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    c.multiplyScalar(2 / c.dot(q)); p[2] = c.x; p[6] = c.y; p[10] = c.z + 1 - 0.003; p[14] = c.w;
    v.projectionMatrixInverse.copy(v.projectionMatrix).invert(); v.layers.set(REFLECT_LAYER);
    const auto = this.gl.shadowMap.autoUpdate; this.gl.shadowMap.autoUpdate = false; world.roadUniforms.reflOn.value = 0; world.roadUniforms.reflTex.value = null;
    this.gl.setRenderTarget(this.refl); this.gl.clear(); this.gl.render(world.scene, v); this.gl.setRenderTarget(null); this.gl.shadowMap.autoUpdate = auto;
    world.roadUniforms.reflTex.value = this.refl.texture; world.roadUniforms.reflOn.value = 1;
  }

  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, look: { exposure: number; bloom: number; bloomThreshold: number }) {
    this.gl.toneMappingExposure = look.exposure;
    if (!this.composer) { this.gl.setRenderTarget(null); this.gl.render(scene, cam); return; }
    this.renderPass!.scene = scene; this.renderPass!.camera = cam; this.bloom!.strength = look.bloom; this.bloom!.threshold = look.bloomThreshold;
    this.final!.uniforms.blur.value = this.blur; this.final!.uniforms.flash.value = this.flash;
    this.composer.render();
  }
}
