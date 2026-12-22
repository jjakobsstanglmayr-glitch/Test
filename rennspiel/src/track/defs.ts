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
  open: [Near, Near][];
  obstacles: { at: Near; d: number; r: number }[];
  music: number;
}

export const TRACKS: TrackDef[] = [
  {
    id: 'canyon', name: 'Rotfels-Canyon', subtitle: 'Wüste bei Sonnenuntergang',
    blurb: 'Weite Kurven, große Sprünge, viel Staub.',
    corners: [
      [-110, -165, 0, 0], [70, -165, 75, 2], [175, -55, 60, 8], [325, -95, 60, 15], [385, 65, 60, 21], [240, 155, 55, 16],
      [130, 55, 48, 9], [5, 45, 48, 8], [-35, 185, 55, 14], [-205, 195, 55, 19], [-175, 65, 42, 11], [-335, 20, 50, 4], [-265, -165, 62, 0],
    ],
    hw: 9.5, wall: 13.5, grip: 1,
    shortcuts: [{ corners: [[270, 140, 0, 0], [205, 182, 45, 18], [90, 170, 60, 23], [15, 125, 45, 15], [-15, 115, 0, 0]], hw: 5, wall: 7, dirt: true, ramp: { at: 0.5, len: 18, h: 2.2 } }],
    ramps: [{ at: [20, -165], len: 20, h: 2.0 }, { at: [365, 10], len: 18, h: 1.8 }, { at: [-125, 191], len: 20, h: 2.2 }],
    pads: [{ at: [-20, -165], d: -4 }, { at: [-20, -165], d: 4 }, { at: [345, -45], d: 0 }, { at: [70, 50], d: 3 }, { at: [-90, 189], d: 0 }, { at: [-312, -45], d: -3 }],
    itemRows: [[125, -103], [255, -77], [185, 105], [-19, 130], [-255, 43], [-200, -165]],
    ice: [], open: [[[200, -62], [300, -88]], [[-300, 10], [-300, -80]]],
    obstacles: [{ at: [290, -86], d: 7.5, r: 1.6 }, { at: [70, 50], d: -7, r: 1.5 }, { at: [-190, 130], d: 6.8, r: 1.5 }, { at: [-240, 47], d: -7, r: 1.6 }],
    music: 0,
  },
  {
    id: 'coast', name: 'Porto Azzuro', subtitle: 'Küstenstadt am Mittag',
    blurb: 'Enge Altstadtgassen und harte Bremspunkte.',
    corners: [
      [-90, -150, 0, 2], [165, -150, 32, 2], [165, -55, 26, 3], [270, -55, 28, 5], [290, 95, 42, 13], [150, 155, 36, 19],
      [135, 35, 24, 14], [25, 30, 24, 12], [15, 150, 28, 18], [-120, 165, 32, 15], [-130, 45, 25, 9], [-260, 45, 34, 6], [-265, -150, 40, 2],
    ],
    hw: 8, wall: 10.5, grip: 1,
    shortcuts: [{ corners: [[21, 78, 0, 0], [2, 97, 16, 16], [-60, 101, 60, 15], [-108, 96, 18, 13], [-128, 78, 0, 0]], hw: 4.2, wall: 5.4, dirt: true }],
    ramps: [{ at: [285, 20], len: 14, h: 1.1 }],
    pads: [{ at: [60, -150], d: -3.5 }, { at: [60, -150], d: 3.5 }, { at: [277, -10], d: 0 }, { at: [-55, 158], d: 0 }, { at: [-263, -30], d: 3 }],
    itemRows: [[-190, -150], [215, -55], [215, 127], [80, 32], [-122, 130], [-190, 45]],
    ice: [], open: [],
    obstacles: [{ at: [20, 85], d: -6.6, r: 1.1 }, { at: [-60, 158], d: 6.6, r: 1.1 }, { at: [-210, 45], d: -6.6, r: 1.1 }, { at: [100, -150], d: 6.8, r: 1.1 }],
    music: 1,
  },
  {
    id: 'snow', name: 'Frostkamm-Pass', subtitle: 'Verschneiter Bergpass am Morgen',
    blurb: 'Kehren, Höhenmeter und glattes Eis.',
    corners: [
      [-140, -185, 0, 0], [45, -185, 55, 3], [125, -90, 40, 9], [270, -125, 48, 15], [335, 20, 48, 23], [205, 40, 32, 29],
      [190, 135, 32, 34], [320, 170, 36, 39], [270, 275, 46, 43], [60, 225, 48, 44], [50, 85, 38, 35], [-60, 15, 38, 27],
      [-100, 175, 42, 21], [-270, 165, 46, 13], [-215, 5, 38, 7], [-340, -55, 42, 3], [-330, -185, 50, 0],
    ],
    hw: 8.5, wall: 11.5, grip: 0.92,
    shortcuts: [{ corners: [[-205, 169, 0, 0], [-270, 178, 40, 15], [-322, 110, 50, 13], [-318, 10, 60, 8], [-345, -75, 40, 3], [-337, -105, 0, 0]], hw: 4.8, wall: 6.4, dirt: true, ramp: { at: 0.6, len: 14, h: 1.3 } }],
    ramps: [{ at: [165, 250], len: 16, h: 1.5 }],
    pads: [{ at: [-40, -185], d: 0 }, { at: [195, -107], d: 3 }, { at: [255, 153], d: 0 }, { at: [-5, 50], d: -3 }, { at: [-290, -31], d: 3 }],
    itemRows: [[-230, -185], [85, -138], [305, -47], [270, 30], [215, 262], [-80, 95], [-242, 85]],
    ice: [[[295, -70], [330, -10]], [[90, 232], [52, 150]], [[-88, 125], [-150, 172]], [[-230, 50], [-250, -12]]],
    open: [],
    obstacles: [{ at: [220, -113], d: -6.6, r: 1.4 }, { at: [150, 246], d: 6.8, r: 1.4 }, { at: [-75, 75], d: 6.6, r: 1.4 }],
    music: 2,
  },
  {
    id: 'neon', name: 'Volt City', subtitle: 'Neonstadt bei Regen und Nacht',
    blurb: 'Vollgas-Geraden über spiegelnden Asphalt.',
    corners: [
      [-80, -175, 0, 0], [225, -175, 48, 0], [245, -30, 34, 5], [105, -20, 32, 10], [95, 95, 34, 15], [295, 115, 44, 16],
      [285, 245, 48, 10], [-15, 235, 44, 6], [-40, 60, 38, 11], [-165, 40, 34, 13], [-175, 195, 48, 6], [-335, 165, 52, 2], [-325, -175, 62, 0],
    ],
    hw: 9.5, wall: 12, grip: 0.96,
    shortcuts: [{ corners: [[294, 128, 0, 0], [282, 158, 24, 15], [215, 195, 30, 12], [150, 229, 30, 9], [118, 240, 0, 0]], hw: 5, wall: 6.2, dirt: false }],
    ramps: [{ at: [195, 105], len: 18, h: 1.7 }, { at: [-331, 60], len: 20, h: 2.0 }],
    pads: [{ at: [-20, -175], d: -4.5 }, { at: [-20, -175], d: 4.5 }, { at: [100, 40], d: 0 }, { at: [60, 238], d: 0 }, { at: [-332, 100], d: 0 }, { at: [-215, -175], d: 0 }],
    itemRows: [[-150, -175], [130, -175], [175, -25], [150, 100], [180, 241], [-28, 145], [-255, 180], [-327, -60]],
    ice: [], open: [],
    obstacles: [{ at: [175, -25], d: 8, r: 1.1 }, { at: [0, 236], d: -8, r: 1.1 }, { at: [-250, 181], d: 8, r: 1.1 }],
    music: 3,
  },
];
