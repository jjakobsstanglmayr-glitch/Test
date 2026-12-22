import { raumBei } from '../welt/raeume';
import type { Raumplan } from './raeume';

const raumorte = new Map<string, Ort>();
function raumort(r: Raumplan): Ort {
  let o = raumorte.get(r.id);
  if (!o) raumorte.set(r.id, (o = { id: r.id, name: r.name, untertitel: r.untertitel, innen: true, flaeche: [0, 0, 0, 0] }));
  return o;
}

/** Orte als Rechtecke auf der Karte. Der erste Treffer gilt. */
export interface Ort {
  id: string;
  name: string;
  untertitel: string;
  innen: boolean;
  /** x von, z von, x bis, z bis */
  flaeche: [number, number, number, number];
  /** Nur gültig oberhalb bzw. unterhalb dieser Höhe. */
  abHoehe?: number;
  bisHoehe?: number;
}

export const ORTE: Ort[] = [
  { id: 'empore', name: 'Empore', untertitel: 'Über dem Klangsaal', innen: true, flaeche: [24.5, 9.5, 42.5, 17], abHoehe: 3 },
  { id: 'speisesaal', name: 'Klangsaal', untertitel: 'Der Große Speisesaal', innen: true, flaeche: [24.5, -25.4, 42.5, 17.4] },
  { id: 'runengang', name: 'Runengang', untertitel: 'Die Zeichen am Boden summen leise', innen: true, flaeche: [-24, -24, 24.5, -18] },
  { id: 'innenhof', name: 'Innenhof', untertitel: 'Akademie Morgenklipp', innen: false, flaeche: [-24, -18, 24.5, 18] },
  { id: 'gewaechshaeuser', name: 'Gewächshäuser', untertitel: 'Es wächst, was gesungen wird', innen: false, flaeche: [20, 18, 50, 46] },
  { id: 'gehege', name: 'Wesengehege', untertitel: 'Bitte nicht zurückknurren', innen: false, flaeche: [-78, 34, -44, 66] },
  { id: 'hafendorf', name: 'Hafendorf Leiseruh', untertitel: 'Hier flüstern sogar die Möwen', innen: false, flaeche: [66, 124, 104, 182] },
  { id: 'westklippe', name: 'Westterrasse', untertitel: 'Hier zeigen sich zuerst die Sterne', innen: false, flaeche: [-52, -26, -24, 26] },
  { id: 'suedstrand', name: 'Südstrand', untertitel: 'Angespültes und Verlorenes', innen: false, flaeche: [-150, 128, 150, 240], bisHoehe: -19.5 },
  { id: 'wald', name: 'Harfenwald', untertitel: 'Die Bäume singen, wenn niemand hinsieht', innen: false, flaeche: [-170, 26, -28, 140] },
  { id: 'klippenweg', name: 'Klippenweg', untertitel: 'Hinab zum Meer', innen: false, flaeche: [-28, 18, 90, 160] },
];

export const WILDNIS: Ort = {
  id: 'insel', name: 'Klippeninsel', untertitel: 'Zwischen Sternen und See', innen: false, flaeche: [-999, -999, 999, 999],
};

export function ortBei(x: number, y: number, z: number): Ort {
  const raum = raumBei(x, z);
  if (raum) return raumort(raum);
  return ORTE.find((o) => {
    const [x0, z0, x1, z1] = o.flaeche;
    return x >= x0 && x <= x1 && z >= z0 && z <= z1 &&
      (o.abHoehe === undefined || y >= o.abHoehe) && (o.bisHoehe === undefined || y <= o.bisHoehe);
  }) ?? WILDNIS;
}

export const START = { x: 0, z: 11, blick: Math.PI };
/** Der Weg vom Tor hinunter zum Meer. */
export const KLIPPENWEG: [number, number][] = [
  [0, 17], [1, 30], [7, 45], [2, 62], [-10, 78], [-8, 97], [10, 112], [32, 122], [50, 134], [58, 141], [70, 142.5],
];
export const WEGE: [number, number][][] = [
  KLIPPENWEG,
  [[1, 26], [14, 25.5], [30, 26.5], [41, 27.5]],
  [[2, 34], [-16, 38], [-34, 41], [-46, 42], [-50, 49], [-57, 54]],
  [[10, 112], [2, 128], [-10, 146], [-20, 160], [-26, 162]],
];
