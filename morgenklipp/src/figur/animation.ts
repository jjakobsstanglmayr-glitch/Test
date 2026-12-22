import { klemme, naehere } from '../kern/zufall';
import { GELENKNAMEN, type Figur, type Gelenk } from './modell';

export type Haltung = 'boden' | 'luft' | 'sitzen' | 'liegen';
export interface Bewegungszustand { tempo: number; schleichen: boolean; haltung: Haltung; steigt: number; zaubert?: boolean; tanzt?: boolean; isst?: boolean; /** Zusätzliche Kopfdrehung */ kopf?: number }

type Pose = Partial<Record<Gelenk, [x: number, y?: number, z?: number]>>;
const { sin, cos, max, PI } = Math;

/** Rechnet Gehen, Rennen, Schleichen, Springen und Sitzen aus dem Tempo aus und blendet dazwischen. */
export class Animation {
  private phase = 0;
  private zeit = Math.random() * 10;
  private anteil = { gehen: 0, rennen: 0, schleichen: 0, luft: 0, sitzen: 0, zaubern: 0, liegen: 0, tanzen: 0, essen: 0 };
  private ziel = new Float32Array(GELENKNAMEN.length * 3);
  private senkung = 0;

  constructor(private figur: Figur) {}

  aktualisiere(dt: number, z: Bewegungszustand): void {
    this.zeit += dt;
    const a = this.anteil;
    const boden = z.haltung === 'boden' ? 1 : 0;
    const lauf = klemme((z.tempo - 3.3) / 2.2, 0, 1);
    a.gehen = naehere(a.gehen, boden * klemme(z.tempo / 1.4, 0, 1) * (1 - lauf), 11, dt);
    a.rennen = naehere(a.rennen, boden * lauf, 9, dt);
    a.schleichen = naehere(a.schleichen, z.schleichen && z.haltung !== 'sitzen' ? 1 : 0, 9, dt);
    a.luft = naehere(a.luft, z.haltung === 'luft' ? 1 : 0, 12, dt);
    a.sitzen = naehere(a.sitzen, z.haltung === 'sitzen' ? 1 : 0, 8, dt);

    a.liegen = naehere(a.liegen, z.haltung === 'liegen' ? 1 : 0, 8, dt);
    a.tanzen = naehere(a.tanzen, z.tanzt ? 1 : 0, 7, dt);
    a.essen = naehere(a.essen, z.isst ? 1 : 0, 6, dt);
    a.zaubern = naehere(a.zaubern, z.zaubert ? 1 : 0, 12, dt);
    this.figur.gabel.visible = a.zaubern > 0.1;

    // Schrittlänge wächst mit dem Tempo, sonst rutschen die Füße.
    const schrittlaenge = z.schleichen ? 1.05 : 1.25 + klemme(z.tempo, 0, 6.5) * 0.23;
    this.phase = (this.phase + (z.tempo / schrittlaenge) * PI * dt) % (PI * 2);
    const p = this.phase;
    this.ziel.fill(0);
    this.senkung = 0;

    const atem = sin(this.zeit * 1.7);
    const ruhe = 1 - max(a.sitzen, a.luft, a.liegen);
    this.mische({
      brust: [0.01 + atem * 0.012], kopf: [-atem * 0.01, sin(this.zeit * 0.43) * 0.09 * (1 - a.gehen - a.rennen)],
      armL: [0.02, 0, 0.05 + atem * 0.01], armR: [0.02, 0, -0.05 - atem * 0.01], ellbogenL: [-0.16], ellbogenR: [-0.16],
    }, ruhe);

    const schritt = (hub: number, knie: number, arm: number, ell: number, lehne: number): Pose => {
      const bein = (w: number): [number, number] => [-sin(w) * hub - knie * 0.12, max(0, cos(w + 0.35)) * knie + 0.06];
      const [l, kl] = bein(p);
      const [r, kr] = bein(p + PI);
      return {
        huefte: [0, sin(p) * 0.08, 0], brust: [lehne, -sin(p) * 0.15], kopf: [-lehne * 0.8, sin(p) * 0.06],
        beinL: [l], knieL: [kl], fussL: [-(l + kl) * 0.55],
        beinR: [r], knieR: [kr], fussR: [-(r + kr) * 0.55],
        armL: [sin(p) * arm, 0, 0.03], armR: [-sin(p) * arm, 0, -0.03],
        ellbogenL: [-ell + sin(p) * arm * 0.3], ellbogenR: [-ell - sin(p) * arm * 0.3],
      };
    };
    this.mische(schritt(0.46, 0.75, 0.42, 0.12, 0.03), a.gehen);
    this.mische(schritt(0.82, 1.5, 0.85, 1.25, 0.2), a.rennen);
    this.senkung += (0.5 - 0.5 * cos(p * 2)) * (0.025 * a.gehen + 0.05 * a.rennen) + 0.03 * a.rennen;

    const s = a.schleichen * (1 - a.luft);
    this.mische({
      huefte: [0.12], brust: [0.34], kopf: [-0.36], beinL: [-0.72], knieL: [1.12], fussL: [-0.5], beinR: [-0.6], knieR: [1.12], fussR: [-0.6],
      armL: [-0.35, 0, 0.1], armR: [-0.35, 0, -0.1], ellbogenL: [-0.7], ellbogenR: [-0.7],
    }, s);
    this.senkung += 0.135 * s;

    const wehen = sin(this.zeit * 9) * 0.05;
    this.mische({ umhang: [0.03 + atem * 0.02] }, ruhe);
    this.mische({ umhang: [0.2 + sin(p * 2) * 0.05, sin(p) * 0.06] }, a.gehen);
    this.mische({ umhang: [0.55 + wehen, sin(p) * 0.08] }, a.rennen);
    this.mische({ umhang: [0.12] }, a.schleichen);
    this.mische({ umhang: [klemme(-z.steigt * 0.14, 0, 0.9)] }, a.luft);
    this.mische({ umhang: [0.3] }, a.sitzen);
    // Der Schal weht dem Tempo hinterher.
    this.mische({ schal: [0.95 + sin(this.zeit * 15) * 0.16, 0, sin(this.zeit * 11) * 0.12] }, a.rennen);
    this.mische({ schal: [0.16 + sin(p * 2) * 0.05] }, a.gehen);
    this.mische({ schal: [klemme(-z.steigt * 0.25, 0, 1.6)] }, a.luft);

    const hoch = klemme(z.steigt / 4, -1, 1);
    this.mische({
      brust: [0.08], beinL: [-0.5 - hoch * 0.3], knieL: [0.75 + hoch * 0.4], beinR: [0.12], knieR: [0.45], fussL: [0.3], fussR: [0.45],
      armL: [-0.35, 0, 0.75 - hoch * 0.3], armR: [-0.35, 0, -0.75 + hoch * 0.3], ellbogenL: [-0.5], ellbogenR: [-0.5],
    }, a.luft);

    this.mische({
      brust: [0.05 + atem * 0.012], kopf: [0.02, sin(this.zeit * 0.5) * 0.16], beinL: [-1.45, 0, 0.1], beinR: [-1.45, 0, -0.1], knieL: [1.4], knieR: [1.4],
      armL: [-0.45, 0, 0.06], armR: [-0.45, 0, -0.06], ellbogenL: [-0.95], ellbogenR: [-0.95],
    }, a.sitzen);

    if (a.tanzen > 0.001) {
      const t = this.zeit * 7;
      this.mische({
        huefte: [0, sin(t * 0.5) * 0.5, sin(t) * 0.12], brust: [0.05, -sin(t * 0.5) * 0.3, -sin(t) * 0.14], kopf: [sin(t) * 0.12, 0, sin(t * 0.5) * 0.2],
        armL: [-0.6 + sin(t) * 0.7, 0, 1.3 + sin(t * 0.5) * 0.5], armR: [-0.6 - sin(t) * 0.7, 0, -1.3 + sin(t * 0.5) * 0.5], ellbogenL: [-1.1], ellbogenR: [-1.1],
        beinL: [-max(0, sin(t)) * 0.8], knieL: [max(0, sin(t)) * 1.2], beinR: [-max(0, -sin(t)) * 0.8], knieR: [max(0, -sin(t)) * 1.2], umhang: [0.3, sin(t * 0.5) * 0.3],
      }, a.tanzen);
      this.senkung -= Math.abs(sin(t)) * 0.05 * a.tanzen;
    }
    if (a.essen > 0.001) {
      const h = 0.5 - 0.5 * cos(this.zeit * 3.4);
      this.mische({ armR: [-0.35 * h, 0, 0.35 * h], ellbogenR: [-1.05 * h], brust: [0.12], kopf: [0.1 + sin(this.zeit * 9) * 0.03 * (1 - h)] }, a.essen);
    }
    if (z.kopf) this.mische({ kopf: [0, klemme(z.kopf, -1.1, 1.1)] }, 1);
    // Liegen: Der ganze Körper kippt nach hinten auf die Matratze.
    this.mische({ huefte: [-PI / 2], armL: [0.05, 0, 0.12], armR: [0.05, 0, -0.12], brust: [atem * 0.015] }, a.liegen);

    if (a.zaubern > 0.001) {
      // Der rechte Arm hebt die Stimmgabel, ganz gleich, was der Körper gerade tut.
      const setze = (n: Gelenk, x: number, zz: number) => {
        const i = GELENKNAMEN.indexOf(n) * 3;
        this.ziel[i] += (x - this.ziel[i]) * a.zaubern;
        this.ziel[i + 2] += (zz - this.ziel[i + 2]) * a.zaubern;
      };
      setze('armR', -2.35, -0.25);
      setze('ellbogenR', -0.45, 0);
    }
    GELENKNAMEN.forEach((n, i) => this.figur.gelenke[n].rotation.set(this.ziel[i * 3], this.ziel[i * 3 + 1], this.ziel[i * 3 + 2]));
    // Im Sitzen liegt das Becken auf der Sitzfläche, die Wurzel steht dann dort.
    this.figur.gelenke.huefte.position.y = 0.95 - this.senkung - 0.85 * a.sitzen - 0.8 * a.liegen;
  }

  private mische(pose: Pose, anteil: number): void {
    if (anteil < 0.001) return;
    GELENKNAMEN.forEach((n, i) => {
      const w = pose[n];
      if (!w) return;
      for (let k = 0; k < 3; k++) this.ziel[i * 3 + k] += (w[k] ?? 0) * anteil;
    });
  }
}
