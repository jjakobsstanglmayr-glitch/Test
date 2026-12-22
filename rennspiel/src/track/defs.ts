import type { Corner } from './path';

export type ThemeId = 'canyon' | 'coast' | 'snow' | 'neon';
type Near = [x: number, z: number];

export interface ShortcutDef { corners: Corner[]; hw: number; wall: number; dirt: boolean; ramp?: { at: number; len: number; h: number } }
export interface TrackDef {
  id: ThemeId;
  name: string;
  subtitle: string;
  blurb: string;
  /** Erster Punkt = Start/Ziel auf einer Geraden. */
  corners: Corner[];
  hw: number;
  wall: number;
  grip: number;
  shortcuts: ShortcutDef[];
  ramps: { at: Near; len: number; h: number }[];
  pads: { at: Near; d: number }[];
  itemRows: Near[];
  ice: [Near, Near][];
  /** Abschnitte mit Begrenzung; überall sonst darf man ins Gelände. */
  walled: [Near, Near][];
  obstacles: { at: Near; d: number; r: number }[];
  music: number;
}

export const TRACKS: TrackDef[] = [
  {
    id: 'canyon', name: 'Rotfels-Canyon', subtitle: 'Wüste bei Sonnenuntergang',
    blurb: 'Weite Kurven, große Sprünge, freie Wüste.',
    corners: [
      [-110, -165, 0, 0], [250, -165, 110, 4], [390, 60, 100, 14], [250, 215, 95, 18], [30, 70, 100, 12], [-180, 220, 95, 16], [-345, 90, 95, 8], [-310, -165, 95, 0],
    ],
    hw: 9.5, wall: 13.5, grip: 1,
    shortcuts: [{ corners: [[185, 172, 0, 0], [30, 198, 90, 20], [-125, 182, 0, 0]], hw: 5, wall: 7, dirt: true, ramp: { at: 0.5, len: 16, h: 1.8 } }],
    ramps: [{ at: [-30, -165], len: 20, h: 2.0 }, { at: [-38, 119], len: 18, h: 1.7 }, { at: [-337, 34], len: 18, h: 1.7 }],
    pads: [{ at: [-75, -165], d: -4 }, { at: [-75, -165], d: 4 }, { at: [330, -36], d: 0 }, { at: [130, 136], d: 3 }, { at: [-275, 145], d: 0 }],
    itemRows: [[110, -165], [310, -68], [160, 157], [-90, 156], [-250, 165], [-322, -78]],
    ice: [], walled: [[[-190, -165], [-40, -165]]],
    obstacles: [{ at: [140, 143], d: -7.5, r: 1.6 }, { at: [320, 138], d: 7.5, r: 1.5 }, { at: [-240, -165], d: 7.8, r: 1.5 }],
    music: 0,
  },
  {
    id: 'coast', name: 'Porto Azzuro', subtitle: 'Küstenstadt am Mittag',
    blurb: 'Uferpromenade, Altstadt und Wege quer durch die Gärten.',
    corners: [
      [-90, -150, 0, 2], [230, -150, 55, 2], [285, 60, 65, 9], [160, 175, 60, 17], [40, 60, 60, 11], [-110, 165, 60, 15], [-265, 60, 60, 6], [-265, -150, 55, 2],
    ],
    hw: 8, wall: 10.5, grip: 1,
    shortcuts: [{ corners: [[112, 129, 0, 0], [70, 146, 26, 15], [-15, 144, 26, 14], [-58, 129, 0, 0]], hw: 4.5, wall: 6, dirt: true }],
    ramps: [{ at: [10, -150], len: 16, h: 1.2 }],
    pads: [{ at: [-30, -150], d: -3.5 }, { at: [-30, -150], d: 3.5 }, { at: [258, -44], d: 0 }, { at: [-190, 111], d: 0 }, { at: [-265, -20], d: 3 }],
    itemRows: [[-190, -150], [130, -150], [262, -27], [215, 124], [-35, 113], [-265, -60]],
    ice: [], walled: [[[-215, -150], [185, -150]]],
    obstacles: [{ at: [100, 118], d: -6.6, r: 1.1 }, { at: [-180, 118], d: 6.6, r: 1.1 }],
    music: 1,
  },
  {
    id: 'snow', name: 'Frostkamm-Pass', subtitle: 'Verschneiter Bergpass am Morgen',
    blurb: 'Höhenmeter, glattes Eis und Tiefschnee.',
    corners: [
      [-140, -185, 0, 0], [170, -185, 95, 3], [340, -40, 95, 15], [270, 140, 85, 27], [80, 70, 90, 32], [-60, 235, 85, 35], [-270, 190, 85, 22], [-340, 0, 100, 9], [-310, -185, 80, 0],
    ],
    hw: 8.5, wall: 11.5, grip: 0.92,
    shortcuts: [{ corners: [[180, 107, 0, 0], [82, 160, 70, 33], [-22, 190, 0, 0]], hw: 5, wall: 6.6, dirt: true }],
    ramps: [{ at: [-60, -185], len: 18, h: 1.6 }, { at: [-292, 131], len: 14, h: 1.1 }],
    pads: [{ at: [-100, -185], d: 0 }, { at: [235, -130], d: 3 }, { at: [180, 107], d: 0 }, { at: [15, 146], d: -3 }, { at: [-335, -30], d: 3 }],
    itemRows: [[80, -185], [262, -106], [305, 50], [150, 96], [-150, 216], [-330, -62]],
    ice: [[[310, -66], [330, -14]], [[-190, 207], [-262, 191]]], walled: [[[-210, -185], [-70, -185]]],
    obstacles: [{ at: [250, -117], d: -6.8, r: 1.4 }, { at: [-130, 220], d: 6.8, r: 1.4 }],
    music: 2,
  },
  {
    id: 'neon', name: 'Volt City', subtitle: 'Neonstadt bei Regen und Nacht',
    blurb: 'Vollgas-Geraden über spiegelnden Asphalt.',
    corners: [
      [-80, -175, 0, 0], [260, -175, 85, 0], [330, 20, 90, 6], [230, 200, 85, 13], [60, 110, 90, 10], [-110, 215, 90, 6], [-335, 150, 85, 2], [-335, -175, 90, 0],
    ],
    hw: 9.5, wall: 12, grip: 0.96,
    shortcuts: [{ corners: [[170, 168, 0, 0], [60, 190, 70, 11], [-40, 172, 0, 0]], hw: 5, wall: 6.4, dirt: false }],
    ramps: [{ at: [0, -175], len: 18, h: 1.7 }, { at: [-335, 72], len: 20, h: 1.9 }],
    pads: [{ at: [-45, -175], d: -4.5 }, { at: [-45, -175], d: 4.5 }, { at: [298, -70], d: 0 }, { at: [140, 152], d: 0 }, { at: [-230, 180], d: 0 }, { at: [-335, -50], d: 0 }],
    itemRows: [[-190, -175], [150, -175], [304, -52], [285, 101], [-30, 166], [-210, 186], [-335, -20]],
    ice: [], walled: [[[-215, -175], [-10, -175]]],
    obstacles: [{ at: [120, 142], d: 8, r: 1.1 }, { at: [-190, 192], d: -8, r: 1.1 }],
    music: 3,
  },
];
