import { migrate, type Character } from '../shared/state.ts';
import { download, hosted } from './platform.ts';

/** Zwei wechselnde Speicherplätze mit Prüfsumme: bricht ein Schreibvorgang ab, bleibt der vorige Stand gültig. */
const SLOTS = ['charsim.a', 'charsim.b'];
const sum = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
interface Box { seq: number; sum: number; data: string }
const read = (k: string): Box | null => { try { const b = JSON.parse(localStorage.getItem(k) ?? 'null') as Box | null; return b && sum(b.data) === b.sum ? b : null; } catch { return null; } };
let seq = -1;

export function load(): Character | null {
  const boxes = SLOTS.map(read).filter((b): b is Box => !!b).sort((a, b) => b.seq - a.seq); seq = boxes[0]?.seq ?? 0;
  for (const b of boxes) { try { const c = migrate(JSON.parse(b.data)); if (c) return c; } catch { /* nächster Platz */ } } return null;
}
export function save(c: Character): boolean {
  if (seq < 0) load(); const put = () => { const data = JSON.stringify(c); localStorage.setItem(SLOTS[(seq + 1) % 2], JSON.stringify({ seq: seq + 1, sum: sum(data), data } satisfies Box)); seq++; };
  try { put(); return true; } catch {
    // Speicher voll: ältesten, bereits zusammengefassten Chat kürzen und erneut versuchen
    const cut = Math.min(c.chat.length - 60, Math.max(0, Math.floor(c.chat.length / 2))); if (cut > 0) { c.chat.splice(0, cut); c.summarizedUpTo = Math.max(0, c.summarizedUpTo - cut); try { put(); return true; } catch { /* unten */ } } return false;
  }
}
export function wipe() { for (const k of SLOTS) localStorage.removeItem(k); seq = 0; }
export function exportFile(c: Character) { if (hosted) { void download(`${c.name.replace(/[^\p{L}\d-]+/gu, '_') || 'charakter'}.json`, JSON.stringify(c)).catch(() => {}); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(c)], { type: 'application/json' })); a.download = `${c.name.replace(/[^\p{L}\d-]+/gu, '_') || 'charakter'}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
export async function importFile(f: File) { try { return migrate(JSON.parse(await f.text())); } catch { return null; } }
