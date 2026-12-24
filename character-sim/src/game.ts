import { create } from 'zustand';
import { applyAction, type Action, type Outcome } from '../shared/actions.ts';
import { weightKg } from '../shared/body.ts';
import { interpret, offlineReply } from '../shared/offline.ts';
import { advance, drunkenness, log, type SimEvent } from '../shared/simulation.ts';
import { bodyOf, clock, migrate, newCharacter, type Character, type ChatMsg } from '../shared/state.ts';
import { AiError, compact, converse, splitMood, status, type Turn } from './ai.ts';
import { cloudLoad, cloudSave, hosted } from './platform.ts';
import { load, save, wipe } from './save.ts';
import { hush, speak } from './speech.ts';
import { EMOTIONS, type Emotion } from './three/Face.ts';
import type { Stage, Step } from './three/Stage.ts';

/** Verbindet Zustand, Simulation, KI und 3D-Bühne. Nur hier fließt alles zusammen. */
export type Screen = 'title' | 'create' | 'play' | 'edit';
interface UI { screen: Screen; tick: number; ai: boolean; model: string; busy: boolean; draft: string | null; notice: string | null; toasts: { id: number; text: string; bad?: boolean }[]; fade: string | null; chatOpen: boolean; saveOk: boolean; loaded: boolean; ask: { text: string; yes: string; run: () => void } | null }
export const useUI = create<UI>(() => ({ screen: 'title', tick: 0, ai: false, model: '', busy: false, draft: null, notice: null, toasts: [], fade: null, chatOpen: true, saveOk: true, loaded: !hosted, ask: null }));
const set = useUI.setState, bump = () => set((s) => ({ tick: s.tick + 1 }));
/** Rückfrage in der Seite (Browser-Dialoge sind in eingebetteten Ansichten gesperrt) */
export const ask = (text: string, yes: string, run: () => void) => set({ ask: { text, yes, run } });
let toastId = 0;
export function toast(text: string, bad = false) { const id = ++toastId; set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, bad }] })); setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 5200); }
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

class Game {
  c: Character = newCharacter(); hasSave = false; stage: Stage | null = null;
  private lastBody = ''; private lastSave = 0; private lastBump = 0; private lastTalk = performance.now(); private pokes = 0; private idleGoal = 90; private queue: { t: Turn; auto: boolean }[] = []; private gestureT = 6; private fadeRun = 0; private lastCheck = -1e9; private lastCloud = 0; private noAuth = false;

  init() {
    const s = load(); if (s) { this.c = s; this.hasSave = true; }
    if (hosted) void cloudLoad().then((t) => { if (t && useUI.getState().screen === 'title') { let x: Character | null = null; try { x = migrate(JSON.parse(t)); } catch { /* unlesbar */ } if (x && (x.savedAt ?? 0) > (this.hasSave ? this.c.savedAt ?? 0 : -1)) { this.c = x; this.hasSave = true; this.sync(true); this.pose(true); } } set({ loaded: true }); bump(); });
    void status().then((x) => set({ ai: x.ai, model: x.model }));
    addEventListener('pagehide', () => this.persist()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.persist(true); });
  }
  attach(stage: Stage) {
    this.stage = stage; stage.char.model.setTarget(bodyOf(this.c), true); this.lastBody = ''; this.sync(true); stage.onFrame = (dt) => this.frame(dt); stage.setView('full', true); this.pose(true);
  }
  // ---------------------------------------------------------------- Ablauf
  start() { const c = this.c; c.start = { weightKg: weightKg(c), minutes: c.minutes }; c.lastWeightLog = c.start.weightKg; this.hasSave = true; set({ screen: 'play' }); this.persist(); this.stage?.setView('full'); this.stage?.enqueue({ clip: 'wave' }); void this.turn({ kind: 'event', text: 'Ihr lernt euch gerade kennen. Begrüße den Spieler und stell dich vor.' }); }
  resume() { set({ screen: 'play' }); this.stage?.setView('full'); }
  create() { this.c = newCharacter(); set({ screen: 'create', draft: null, notice: null }); this.sync(true); this.pose(true); this.stage?.perform([]); }
  edit() { set({ screen: 'edit' }); this.editBefore = weightKg(this.c); }
  private editBefore = 0;
  doneEdit() { const w = weightKg(this.c); this.c.lastWeightLog = w; log(this.c, 'aussehen', `Im Editor bearbeitet${Math.abs(w - this.editBefore) > 0.1 ? ` (${this.editBefore.toFixed(1)} → ${w.toFixed(1)} kg)` : ''}`); set({ screen: 'play' }); this.stage?.setView('full'); this.persist(); }
  replace(c: Character) { this.c = c; this.hasSave = true; this.sync(true); this.pose(true); set({ screen: 'play' }); this.persist(); }
  reset() { wipe(); this.hasSave = false; hush(); this.create(); }
  /** Editor-Änderung sofort zeigen */
  touch(immediate = false) { this.sync(immediate); bump(); this.lastSave = 0; }
  persist(cloud = false) { const s = useUI.getState().screen; if (this.hasSave && (s === 'play' || s === 'edit')) { this.c.savedAt = Date.now(); const ok = save(this.c); const now = performance.now(); if (cloud || now - this.lastCloud > 45000) { this.lastCloud = now; cloudSave(this.c); } if (ok !== useUI.getState().saveOk) set({ saveOk: ok }); this.lastSave = performance.now(); } }

  private sync(immediate = false) {
    const st = this.stage; if (!st) return; const b = bodyOf(this.c), key = JSON.stringify([b.ageYears, b.heightCm, b.leanKg.toFixed(1), b.fatKg.toFixed(1), b.heritage, Object.entries(b.shape).map(([k, v]) => k + v.toFixed(2))]);
    st.setLook(this.c.look, this.c.ageYears); if (key !== this.lastBody) { this.lastBody = key; st.setBody(b, immediate); }
  }
  private pose(immediate = false) { const st = this.stage, k = this.c.condition; if (!st) return; if (k === 'asleep') st.setBase('sleep', 'bed', immediate); else if (k === 'unconscious') st.setBase('passout', undefined, immediate); else st.setBase('idle', 'center', immediate); }

  private frame(dt: number) {
    const c = this.c, v = c.vitals, st = this.stage!, now = performance.now(), play = useUI.getState().screen === 'play';
    if (play && !useUI.getState().fade) {
      // 1 echte Sekunde = timeScale Spielminuten; während langer KI-Antworten läuft das Leben weiter
      this.onEvents(advance(c, dt * c.settings.timeScale)); this.pose(); this.idleLife(dt, now);
      if (now - this.lastBump > 400) { this.lastBump = now; this.sync(); bump(); } if (now - this.lastSave > 8000) this.persist();
    }
    const n = (x: number) => Math.min(1, Math.max(0, x)), d = drunkenness(v.bac), U = st.char.skinU;
    Object.assign(st.anim.feel, { drunk: d, tired: n((38 - v.energy) / 38), sad: n((40 - v.mood) / 40), tense: n((v.stress - 55) / 45), energy: 0.35 + 0.65 * n(v.energy / 80) });
    U.uFlush.value = d * 1.5 + (/run|squat|jacks|curls|dance/.test(st.anim.clip) ? 0.9 : 0) + (st.face.emotion === 'verlegen' ? 0.6 : 0.12); U.uTired.value = n((45 - v.energy) / 45) * 0.9 + n((50 - v.health) / 50) * 0.5; U.uPale.value = n((55 - v.health) / 55) + n((v.bac - 2.2) / 1.5) * 0.6; U.uSweat.value = /run|squat|jacks|curls/.test(st.anim.clip) ? 1 : 0;
    st.char.eyeU.uRed.value = n((25 - v.energy) / 25) * 0.6 + d * 0.5; st.char.eyeU.uPupil.value = 1 + d * 0.25; st.hour = clock(c.minutes).hour;
  }
  private idleLife(dt: number, now: number) {
    const st = this.stage!, v = this.c.vitals, ui = useUI.getState(); if (this.c.condition !== 'awake') return;
    this.gestureT -= dt; if (this.gestureT < 0 && !st.busy && !st.face.speaking) { this.gestureT = 14 + Math.random() * 18; const o = v.energy < 30 ? ['stretch'] : v.bac > 0.8 ? ['laugh', 'dance'] : v.mood < 30 ? ['think'] : ['handOnHip', 'stretch', 'think', 'handOnHip']; st.enqueue({ clip: o[Math.floor(Math.random() * o.length)] }); if (!ui.busy) st.emote(v.mood > 65 ? 'freude' : v.mood < 30 ? 'traurig' : 'neutral', 0.5); }
    if (this.c.settings.proactive && !ui.busy && this.pokes < 1 && !document.hidden && (now - this.lastTalk) / 1000 > this.idleGoal) { this.pokes++; this.idleGoal = 90 + Math.random() * 90; void this.turn({ kind: 'proactive', text: v.satiety < 30 ? 'Du hast Hunger.' : v.energy < 25 ? 'Du bist müde.' : v.hydration < 30 ? 'Du hast Durst.' : '' }, true); }
  }
  private onEvents(ev: SimEvent[]) {
    const say: Partial<Record<SimEvent, string>> = { passedOut: 'Sie ist bewusstlos geworden.', wokeUp: 'Du bist gerade aufgewacht.', hungry: 'Du bekommst Hunger.', thirsty: 'Du bekommst Durst.', exhausted: 'Du bist völlig übermüdet.', sober: 'Du bist wieder nüchtern.' };
    for (const e of ev) {
      if (e === 'passedOut') { toast(`${this.c.name} ist bewusstlos.`, true); this.stage?.perform([]); hush(); } if (e === 'fellAsleep') toast(`${this.c.name} ist vor Müdigkeit eingeschlafen.`); if (e === 'healed') { toast('Eine Heilung ist abgeschlossen.'); this.sync(); } if (e === 'sober') toast(`${this.c.name} ist wieder nüchtern.`);
      if (this.c.settings.proactive && say[e] && e !== 'passedOut' && this.c.condition === 'awake' && this.pokes < 1) { this.pokes++; void this.turn({ kind: 'event', text: say[e]! }, true); }
    }
  }

  // ---------------------------------------------------------------- Aktionen
  act(a: Action): Outcome {
    const c = this.c, was = c.condition, r = applyAction(c, a), quiet = a.name === 'feel' || a.name === 'remember' || a.name === 'emote'; if (!quiet) toast(r.text, !r.ok);
    if (r.ok) this.animate(a, was); this.onEvents(r.events.filter((e) => e === 'passedOut' || e === 'healed')); this.sync(); this.persist(); bump(); return r;
  }
  private animate(a: Action, was: Character['condition']) {
    const st = this.stage; if (!st) return; const go = (...s: Step[]) => st.enqueue(...s);
    switch (a.name) {
      case 'eat': go({ clip: 'eat', prop: a.input.look, seconds: Math.min(18, 7.2 + a.input.kcal / 250), tint: a.input.look === 'apple' ? '#c23a2e' : a.input.look === 'icecream' ? '#f3d9c0' : a.input.look === 'bowl' ? '#8fbf5a' : '#d9729c' }); break;
      case 'drink': go({ clip: 'drink', prop: a.input.look, tint: a.input.color }); break;
      case 'exercise': { const k = a.input.kind, clip = { laufen: 'run', krafttraining: 'curls', kniebeugen: 'squat', hampelmann: 'jacks', yoga: 'yoga', tanzen: 'dance' }[k]; go({ clip, spot: k === 'tanzen' ? 'center' : 'mat', prop: k === 'krafttraining' ? 'dumbbell' : undefined, seconds: 11 }, { clip: 'stretch' }); break; }
      case 'rest': if (a.input.kind === 'schlafen') go({ clip: 'sleep', spot: 'bed', seconds: 5, done: () => a.input.hours > 0 && void this.fade(`${a.input.hours} Stunden später …`) }, ...(a.input.hours > 0 ? [{ clip: 'stretch' }] : [])); else if (a.input.kind === 'entspannen') go({ clip: 'sit', spot: 'sofa', seconds: 12 }); else if (a.input.kind === 'duschen') void this.fade('Dusche …'); else if (was !== 'awake') go({ clip: 'stretch' }); break;
      case 'procedure': void this.fade(`${a.input.name} …`, 'procedure'); break;
      case 'pass_time': void this.fade(a.input.days >= 1 ? `${Math.round(a.input.days)} Tage später …` : `${Math.round(a.input.days * 24)} Stunden später …`, 'time'); break;
      case 'style': go({ clip: 'turn', spin: true, seconds: 4 }); break;
      case 'emote': go(a.input.gesture === 'turn' ? { clip: 'turn', spin: true, seconds: 6 } : { clip: a.input.gesture }); break;
    }
  }
  private async fade(text: string, kind?: string) { const run = ++this.fadeRun; set({ fade: text }); this.stage?.perform([]); await wait(1900); if (run !== this.fadeRun) return; set({ fade: null }); this.sync(); if (kind) { this.stage?.setView('full'); this.stage?.enqueue({ clip: 'lookBody' }); } }
  /** Aktion über die Oberfläche: ausführen und die Figur darauf reagieren lassen */
  doAndReact(a: Action) { const r = this.act(a); this.pokes = 0; this.push('event', r.text); void this.turn({ kind: 'event', text: r.text }); }

  // ---------------------------------------------------------------- Gespräch
  private push(role: ChatMsg['role'], text: string, emo?: string) { const m: ChatMsg = { id: crypto.randomUUID?.() ?? String(Math.random()), role, text, t: this.c.minutes, real: Date.now(), emo }; this.c.chat.push(m); if (this.c.chat.length > 1500) { this.c.chat.splice(0, 200); this.c.summarizedUpTo = Math.max(0, this.c.summarizedUpTo - 200); } bump(); return m; }
  send(text: string) { text = text.trim().slice(0, 4000); if (!text) return; this.pokes = 0; this.push('user', text); const r = this.c.relationship; r.familiarity = Math.min(100, r.familiarity + 0.6); if (this.c.condition === 'asleep') this.c.condition = 'awake'; this.persist(); void this.turn({ kind: 'user', text }); }
  private async turn(t: Turn, auto = false) { // eingebettet: nur Antworten auf Eingaben kosten Claude-Kontingent, Selbstmeldungen nicht
    this.lastTalk = performance.now(); if (useUI.getState().busy) { this.queue.push({ t, auto }); return; } set({ busy: true, draft: '', notice: null });
    if (!useUI.getState().ai && performance.now() - this.lastCheck > 20000) { this.lastCheck = performance.now(); if (!this.noAuth) { const x = await status(); set({ ai: x.ai, model: x.model }); } }
    try { if (useUI.getState().ai && !(hosted && auto)) await this.aiTurn(t); else await this.offlineTurn(t); }
    finally { this.lastTalk = performance.now(); set({ busy: false, draft: null }); this.persist(true); const n = this.queue.shift(); if (n) void this.turn(n.t, n.auto); }
  }
  private async aiTurn(t: Turn) {
    let acted = false, shown = ''; const mood = (full: string) => { const m = splitMood(full); if (m.emotion && shown !== m.tag) { shown = m.tag!; this.emote(m.emotion, m.intensity); } return m; };
    try {
      const r = await converse(this.c, t, { action: (a) => { acted = true; this.act(a); }, text: (f) => set({ draft: mood(f).text }) }), m = mood(r.full);
      if (r.stop === 'refusal' && !m.text) { set({ notice: 'Darauf möchte die KI nicht eingehen. Versuch es mit einem anderen Thema.' }); return; }
      if (m.text) this.reply(m.text, m.tag); if (await compact(this.c).catch(() => false)) this.persist();
    } catch (e) {
      const err = e instanceof AiError ? e : new AiError('internal', 'Unerwarteter Fehler.'); set({ notice: `${err.message} ${err.code === 'auth' || !acted ? 'Vereinfachte Offline-Antwort.' : ''}` }); if (err.code === 'auth') { this.noAuth = true; set({ ai: false }); }
      if (!acted) await this.offlineTurn(t);
    }
  }
  private async offlineTurn(t: Turn) {
    await wait(500); const results = t.kind === 'user' ? interpret(t.text).map((a) => ({ name: a.name, ...this.act(a) })) : [], c = this.c;
    if (t.kind === 'event' && /kennen/.test(t.text)) { this.emote('freude', 0.8); this.reply(`Hi! Ich bin ${c.name}. Schön, dich kennenzulernen – wie heißt du?`, 'freude|0.8'); return; }
    const pseudo = t.kind === 'event' ? [{ name: /gegessen/.test(t.text) ? 'eat' : /getrunken/.test(t.text) ? 'drink' : /durchgeführt/.test(t.text) ? 'procedure' : /min .*Fitness/.test(t.text) ? 'exercise' : /geschlafen|entspannt|geduscht/.test(t.text) ? 'rest' : /Zeit vergangen/.test(t.text) ? 'pass_time' : /Geändert/.test(t.text) ? 'style' : 'emote', ok: true, text: t.text }] : results;
    const nm = t.kind === 'user' ? t.text.match(/\b(?:ich heiße|mein name ist|ich bin der|ich bin die) ([A-ZÄÖÜ][\p{L}-]+)/iu)?.[1] : undefined; if (nm) { this.act({ name: 'remember', input: { fact: `Der Spieler heißt ${nm}.`, importance: 5 } }); this.emote('freude', 0.7); this.reply(`${nm} – das merk ich mir! Freut mich.`, 'freude|0.7'); return; }
    const r = t.kind === 'proactive' ? offlineReply(c, 'wie geht', []) : offlineReply(c, t.text, pseudo); this.emote(r.emotion, r.intensity); this.reply(r.text, `${r.emotion}|${r.intensity}`);
  }
  private emote(e: string, k: number) { if ((EMOTIONS as readonly string[]).includes(e)) this.stage?.emote(e as Emotion, k); const g: Record<string, string> = { lachen: 'laugh', traurig: 'cry', verlegen: 'shy', wütend: 'angry', überrascht: 'surprised', nachdenklich: 'think' }; if (g[e] && k > 0.75 && this.stage && !this.stage.busy && this.c.condition === 'awake') this.stage.enqueue({ clip: g[e] }); }
  private reply(text: string, emo?: string) { this.push('char', text.trim(), emo); const v = this.c.vitals; if (this.stage && this.c.condition === 'awake') speak(this.stage.face, text, { voice: this.c.settings.voice, drunk: drunkenness(v.bac), tired: v.energy < 25 ? 1 : 0, warmth: this.c.personality.warmth }); }
}
export const game = new Game();

