import * as THREE from 'three';

export interface FlachMaterial extends THREE.MeshLambertMaterial {
  /** Anteil des Himmelslichts, das hier ankommt: 1 im Freien, weniger in Räumen. */
  umgebung: { value: number };
}

/** Kantiges Material mit Vertexfarben und einstellbarem Umgebungslicht. */
export function flachMaterial(umgebung = 1, optionen: THREE.MeshLambertMaterialParameters = {}): FlachMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...optionen }) as FlachMaterial;
  m.umgebung = { value: umgebung };
  m.onBeforeCompile = (s) => {
    s.uniforms.uUmgebung = m.umgebung;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uUmgebung;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= uUmgebung;');
  };
  m.customProgramCacheKey = () => 'flach';
  return m;
}

export const INNENLICHT = 0.78;

export const MATERIAL = {
  aussen: flachMaterial(1),
  innen: flachMaterial(INNENLICHT),
  leuchtend: new THREE.MeshBasicMaterial({ vertexColors: true }),
  glas: new THREE.MeshLambertMaterial({
    vertexColors: true, transparent: true, opacity: 0.34, depthWrite: false,
    side: THREE.DoubleSide, emissive: 0x2a3a3c,
  }),
};
