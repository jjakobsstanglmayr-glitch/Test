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
  { id: 'westklippe', name: 'Westterrasse', untertitel: 'Hier zeigen sich zuerst die Sterne', innen: false, flaeche: [-52, -26, -24, 26] },
  { id: 'suedstrand', name: 'Südstrand', untertitel: 'Angespültes und Verlorenes', innen: false, flaeche: [-150, 128, 150, 240], bisHoehe: -19.5 },
  { id: 'wald', name: 'Harfenwald', untertitel: 'Die Bäume singen, wenn niemand hinsieht', innen: false, flaeche: [-170, 26, -28, 140] },
  { id: 'klippenweg', name: 'Klippenweg', untertitel: 'Hinab zum Meer', innen: false, flaeche: [-28, 18, 90, 160] },
];

export const WILDNIS: Ort = {
  id: 'insel', name: 'Klippeninsel', untertitel: 'Zwischen Sternen und See', innen: false, flaeche: [-999, -999, 999, 999],
};

export function ortBei(x: number, y: number, z: number): Ort {
  return ORTE.find((o) => {
    const [x0, z0, x1, z1] = o.flaeche;
    return x >= x0 && x <= x1 && z >= z0 && z <= z1 &&
      (o.abHoehe === undefined || y >= o.abHoehe) && (o.bisHoehe === undefined || y <= o.bisHoehe);
  }) ?? WILDNIS;
}

export const START = { x: 0, z: 11, blick: Math.PI };
/** Der Weg vom Tor hinunter zum Meer. */
export const KLIPPENWEG: [number, number][] = [
  [0, 17], [1, 30], [7, 45], [2, 62], [-10, 78], [-8, 97], [10, 112], [32, 122], [50, 138], [56, 156],
];
