// Nur für Entwicklung/Bildtests: /lab.html
import { DEFAULT_LOOK } from '../shared/look.ts';
import { HumanData } from './three/HumanData.ts';
import { Stage } from './three/Stage.ts';
const host = document.getElementById('host')!;
const data = await HumanData.load('/assets');
const stage = new Stage(host, data, 'low');
const body = { ageYears: 26, heritage: { european: 1, asian: 0, african: 0 }, heightCm: 168, leanKg: 45, fatKg: 17, shape: {} };
stage.setLook(DEFAULT_LOOK, 26); stage.setBody(body, true); stage.setView('full', true);
const clip = (n: string, t = 1, spot?: any, prop?: string, tint?: string) => { stage.perform([{ clip: n, spot, prop, tint, seconds: 99 }]); (stage as any).arrived = true; if (spot) (stage as any).goTo(spot); (window as any).N = Math.round(t * 30); };
Object.assign(window, { clip, stage, body, look: DEFAULT_LOOK, ready: true });
