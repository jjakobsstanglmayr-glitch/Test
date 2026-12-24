import type { Character } from '../shared/state.ts';

/** Anbindung, wenn das Spiel als Claude-Artefakt läuft (ohne eigenen Server). Lokal ist `hosted` false. */
interface SampleErr { code: string; message: string; text?: string }
type Sample = (input: { role: 'user' | 'assistant'; content: string }[], o: { cache: false; onText?: (u: { text: string }) => void }) => Promise<{ text: string; truncated: boolean }>;
interface Snap { exists: boolean; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean } }
interface Doc { get(): Promise<Snap>; set(d: Record<string, unknown>): Promise<void> }
interface Host { use(n: 'sample'): Promise<Sample | null>; use(n: 'db'): Promise<{ doc(p: string): Doc } | null>; use(n: 'user'): Promise<{ id(): Promise<string | null> } | null>; use(n: 'downloads'): Promise<{ save(f: { filename: string; data: string }): Promise<unknown> } | null> }
const host = (window as unknown as { claude?: Host }).claude;
export const hosted = !!host?.use;
export type { SampleErr };
const limit = <T,>(p: Promise<T>, ms: number): Promise<T | null> => Promise.race([p.catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), ms))]);
export const getSample = () => (hosted ? limit(host!.use('sample'), 15000) : Promise.resolve(null));
export async function download(filename: string, data: string) { const d = hosted ? await limit(host!.use('downloads'), 15000) : null; if (!d) return false; await d.save({ filename, data }); return true; }

// ---- Spielstand im Konto: zwei Slots aus Textstücken, zuletzt der Verweis darauf ----
const PIECE = 60000;
const sum = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
let base = '', store: { doc(p: string): Doc } | null = null, slot = 0, ready = false, busy = false, next: string | null = null;
/** @returns gespeicherter Text oder null. Geschrieben wird erst, wenn das Lesen verlässlich geklappt hat. */
export async function cloudLoad(): Promise<string | null> {
  if (!hosted) return null;
  const run = async () => {
    const [db, user] = await Promise.all([host!.use('db'), host!.use('user')]), id = await user?.id(); if (!db || !id) return null; store = db; base = `data/users/${id}`;
    const m = await db.doc(`${base}/save`).get(); if (m.metadata.fromCache && !m.exists) return null; const d = m.data() as { slot: number; n: number; sum: number } | undefined; if (!m.exists || !d?.n) { ready = true; return null; }
    slot = d.slot; const parts = await Promise.all(Array.from({ length: d.n }, (_, i) => db.doc(`${base}/slot${d.slot}-${i}`).get())), text = parts.map((p) => String(p.data()?.t ?? '')).join('');
    ready = true; return sum(text) === d.sum ? text : null;
  };
  return limit(run(), 12000);
}
export function cloudSave(c: Character) { if (hosted && ready) { next = JSON.stringify(c); void flush(); } }
async function flush() {
  if (busy || !store) return; busy = true;
  try { while (next !== null) { const text = next; next = null; const s = 1 - slot, n = Math.ceil(text.length / PIECE); for (let i = 0; i < n; i++) await store.doc(`${base}/slot${s}-${i}`).set({ t: text.slice(i * PIECE, (i + 1) * PIECE) }); await store.doc(`${base}/save`).set({ slot: s, n, sum: sum(text) }); slot = s; } }
  catch (e) { console.warn('Speichern im Konto fehlgeschlagen', (e as SampleErr).code); } finally { busy = false; }
}
