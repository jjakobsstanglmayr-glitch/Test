import * as THREE from 'three';

/** Verhältnis von Höhe zu halber Breite bei Türen und Fenstern. */
export const SPITZE = 1.35;

/** Gotischer Spitzbogen aus zwei Kreisbögen. Die Höhe muss mindestens der halben Breite entsprechen. */
export function spitzbogen(halb: number, hoehe: number) {
  const c = Math.max(0, (hoehe * hoehe - halb * halb) / (2 * halb));
  const r = halb + c;
  const ende = Math.acos(c / r);
  /** t läuft von 0 (rechter Fuß) über 0.5 (Spitze) bis 1 (linker Fuß). */
  const punkt = (t: number): [number, number] => {
    const w = ende * Math.min(1, 2 * Math.min(t, 1 - t));
    const x = r * Math.cos(w) - c;
    return [t <= 0.5 ? x : -x, r * Math.sin(w)];
  };
  return {
    punkt,
    hoeheBei: (x: number) => Math.sqrt(Math.max(0, r * r - (Math.abs(x) + c) ** 2)),
    umriss: (teile = 14) => Array.from({ length: teile + 1 }, (_, i) => new THREE.Vector2(...punkt(i / teile))),
  };
}
