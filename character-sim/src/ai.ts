import type { Action } from '../shared/actions.ts';
import { parseAction } from '../shared/actions.ts';
import { LineReader, protocolPrompt } from '../shared/lineProtocol.ts';
import { statePrompt, systemPrompt } from '../shared/prompt.ts';
import type { Character, ChatMsg } from '../shared/state.ts';
import { getSample, hosted, type SampleErr } from './platform.ts';

export interface Turn { kind: 'user' | 'event' | 'proactive'; text: string }
export class AiError extends Error { constructor(readonly code: string, m: string) { super(m); } }
export const status = async (): Promise<{ ai: boolean; model: string }> => { if (hosted) return { ai: !!(await getSample()), model: 'Claude (über dein Konto)' }; try { const r = await fetch('/api/status'); return r.ok ? await r.json() : { ai: false, model: '' }; } catch { return { ai: false, model: '' }; } };
/** So viele Nachrichten gehen wörtlich an die KI, Älteres steckt in der Zusammenfassung */
const windowed = (c: Character): ChatMsg[] => c.chat.slice(c.summarizedUpTo);

export async function converse(c: Character, turn: Turn, on: { action: (a: Action) => void; text: (full: string) => void }) {
  // Die aktuelle Nachricht steckt in `turn` und darf nicht doppelt im Verlauf stehen
  const chat = windowed(c); if (chat.at(-1)?.text === turn.text && chat.at(-1)?.role !== 'char') chat.pop();
  if (hosted) return viaHost(c, chat, turn, on);
  const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ character: { ...c, chat }, turn }) }).catch(() => null);
  if (!r?.ok || !r.body) throw new AiError('network', 'Spielserver nicht erreichbar.');
  const rd = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = '', full = '', done = false, stop: string | null = null;
  for (;;) {
    const x = await rd.read(); if (x.done) break; buf += x.value; let i;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const line = buf.slice(0, i).replace(/^data: /, ''); buf = buf.slice(i + 2); const e = JSON.parse(line);
      if (e.type === 'text') { full += e.delta; on.text(full); } else if (e.type === 'reset') { full = ''; on.text(''); }
      else if (e.type === 'action') { const a = parseAction(e.action.name, e.action.input); if (!('error' in a)) on.action(a); }
      else if (e.type === 'error') throw new AiError(e.code, e.message); else if (e.type === 'done') { done = true; stop = e.stop; }
    }
  }
  if (!done) throw new AiError('network', 'Verbindung unterbrochen.'); return { full, stop };
}
const said = (t: Turn) => (t.kind === 'user' ? t.text : `(Im Spiel passiert: ${t.text} Reagiere kurz darauf, ohne die Handlung noch einmal auszulösen.)`);
/** Läuft auf dem Claude-Konto der Person, die spielt; Aktionen kommen als JSON-Zeilen */
async function viaHost(c: Character, chat: ChatMsg[], turn: Turn, on: { action: (a: Action) => void; text: (full: string) => void }) {
  const sample = await getSample(); if (!sample) throw new AiError('auth', 'Claude ist in dieser Ansicht nicht verfügbar.');
  const past = chat.slice(-70).filter((m) => m.text.trim()).map((m) => (m.role === 'char' ? { role: 'assistant' as const, content: `[${m.emo ?? 'neutral|0.5'}]\n${m.text}` } : { role: 'user' as const, content: m.role === 'event' ? `(Im Spiel passiert: ${m.text})` : m.text }));
  const lines = new LineReader(on.action);
  try {
    const r = await sample([{ role: 'user', content: `${systemPrompt(c)}\n\n${protocolPrompt()}` }, ...past, { role: 'user', content: `${statePrompt(c)}\n\n${said(turn)}` }], { cache: false, onText: ({ text }) => on.text(lines.read(text)) });
    return { full: lines.read(r.text, true), stop: 'end_turn' as string | null };
  } catch (e) {
    const x = e as SampleErr; if (x.code === 'refused') return { full: '', stop: 'refusal' };
    if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(x.code)) throw new AiError('auth', 'Claude ist für dieses Spiel nicht freigegeben.');
    throw new AiError(x.code === 'rate_limited' ? 'rate' : 'network', x.code === 'rate_limited' ? 'Dein Claude-Limit ist gerade erreicht.' : x.code === 'session_expired' ? 'Bitte melde dich neu bei Claude an.' : 'Claude antwortet gerade nicht.');
  }
}
async function summarizeViaHost(c: Character, msgs: { role: string; text: string }[]) {
  const s = await getSample(); if (!s) return ''; return (await s([{ role: 'user', content: `Fasse diesen Chat zwischen dem Spieler und der Spielfigur ${c.name} als Gedächtnisstütze zusammen (max. 250 Wörter, Deutsch, dritte Person, nur der Text). Behalte Fakten über den Spieler, Erlebnisse, Versprechen, offene Themen.\n\nBisher:\n${c.summary || '(nichts)'}\n\nNeu:\n${msgs.map((m) => `${m.role === 'char' ? c.name : m.role === 'user' ? 'Spieler' : 'Ereignis'}: ${m.text}`).join('\n').slice(-60000)}` }], { cache: false })).text.trim();
}
export async function compact(c: Character, keep = 40, limit = 90) {
  if (c.chat.length - c.summarizedUpTo <= limit) return false; const to = c.chat.length - keep, msgs = c.chat.slice(c.summarizedUpTo, to).map(({ role, text }) => ({ role, text }));
  if (hosted) { const t = await summarizeViaHost(c, msgs); if (!t) return false; c.summary = t; c.summarizedUpTo = to; return true; }
  const r = await fetch('/api/summarize', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: c.name, summary: c.summary, messages: msgs }) }); if (!r.ok) return false;
  const { summary } = await r.json(); if (!summary) return false; c.summary = summary; c.summarizedUpTo = to; return true;
}
/** Trennt die Stimmungszeile vom gesprochenen Text; verträgt halb gestreamte Zeilen */
export function splitMood(full: string): { emotion?: string; intensity: number; tag?: string; text: string } {
  const s = full.trimStart(), m = s.match(/^\[([a-zäöüß]+)\s*(?:\|\s*([\d.,]+))?\]\s*/i); if (m) return { emotion: m[1].toLowerCase(), intensity: Math.min(1, Math.max(0.2, parseFloat((m[2] ?? '0.7').replace(',', '.')) || 0.7)), tag: `${m[1].toLowerCase()}|${m[2] ?? '0.7'}`, text: s.slice(m[0].length) };
  return { intensity: 0.7, text: s.startsWith('[') && s.length < 40 ? '' : s };
}
