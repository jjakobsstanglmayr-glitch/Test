import type { ThemeId } from '../track/defs';
import type { Ground, RoadLook, WallLook } from './textures';

export interface Theme {
  sunDir: [number, number, number]; sun: number; sunI: number;
  hemiSky: number; hemiGround: number; hemiI: number; envI: number;
  zenith: number; mid: number; horizon: number; ground: number;
  sunGlow: number; clouds: number; cloudCol: number; stars: number;
  fog: number; fogNear: number; fogFar: number;
  exposure: number; bloom: number; bloomThreshold: number;
  road: RoadLook; shortcut: RoadLook; groundTex: Ground; cliff: 'canyon' | 'rock' | 'snowrock'; wall: WallLook;
  curb: [string, string]; dust: number; night: boolean; wet: boolean;
  weather: 'none' | 'snow' | 'rain' | 'dust';
}
export const THEMES: Record<ThemeId, Theme> = {
  canyon: {
    sunDir: [-0.72, 0.3, -0.5], sun: 0xffb070, sunI: 5.4, hemiSky: 0xffd9c0, hemiGround: 0xa86a4a, hemiI: 1.5, envI: 1.0,
    zenith: 0x2f4f92, mid: 0xc98a86, horizon: 0xffb469, ground: 0x7a4128, sunGlow: 1.3, clouds: 0.45, cloudCol: 0xffb58a, stars: 0,
    fog: 0xeba676, fogNear: 160, fogFar: 1150, exposure: 1.12, bloom: 0.3, bloomThreshold: 1.0,
    road: 'desert', shortcut: 'dirt', groundTex: 'sand', cliff: 'canyon', wall: 'rail', curb: ['#c9402a', '#f1e3cf'], dust: 0xc98a5c, night: false, wet: false, weather: 'dust',
  },
  coast: {
    sunDir: [0.45, 0.78, -0.42], sun: 0xfff3dc, sunI: 4.4, hemiSky: 0xbfe0ff, hemiGround: 0xa39678, hemiI: 0.75, envI: 0.85,
    zenith: 0x1d64c4, mid: 0x5fa8e8, horizon: 0xcfe8f7, ground: 0x8a8066, sunGlow: 0.5, clouds: 0.62, cloudCol: 0xffffff, stars: 0,
    fog: 0xc4def0, fogNear: 260, fogFar: 1500, exposure: 0.86, bloom: 0.22, bloomThreshold: 1.1,
    road: 'city', shortcut: 'alley', groundTex: 'grass', cliff: 'rock', wall: 'tires', curb: ['#d8232a', '#ffffff'], dust: 0xb8ad98, night: false, wet: false, weather: 'none',
  },
  snow: {
    sunDir: [0.62, 0.42, 0.5], sun: 0xffe3c0, sunI: 3.4, hemiSky: 0xbcd6ff, hemiGround: 0xaebfd6, hemiI: 0.85, envI: 0.8,
    zenith: 0x3f74b8, mid: 0x9cc0e4, horizon: 0xf6e2d2, ground: 0xb8c8dc, sunGlow: 0.8, clouds: 0.7, cloudCol: 0xfff2ea, stars: 0,
    fog: 0xd8e4f0, fogNear: 120, fogFar: 950, exposure: 0.82, bloom: 0.2, bloomThreshold: 1.15,
    road: 'snow', shortcut: 'snowdirt', groundTex: 'snow', cliff: 'snowrock', wall: 'snowbank', curb: ['#1f59b8', '#ffffff'], dust: 0xf2f7ff, night: false, wet: false, weather: 'snow',
  },
  neon: {
    sunDir: [-0.35, 0.8, 0.45], sun: 0x8fa8ff, sunI: 0.75, hemiSky: 0x6a4cc0, hemiGround: 0x2a1840, hemiI: 0.5, envI: 0.8,
    zenith: 0x05050f, mid: 0x150c30, horizon: 0x53207a, ground: 0x0a0914, sunGlow: 0, clouds: 0.55, cloudCol: 0x4a1f74, stars: 0.5,
    fog: 0x1d1038, fogNear: 90, fogFar: 900, exposure: 1.05, bloom: 0.34, bloomThreshold: 1.0,
    road: 'neon', shortcut: 'neon', groundTex: 'concrete', cliff: 'rock', wall: 'led', curb: ['#ff2d8a', '#19e6ff'], dust: 0x9fb0d8, night: true, wet: true, weather: 'rain',
  },
};
