import Anthropic from '@anthropic-ai/sdk';
import { betaZodTool } from '@anthropic-ai/sdk/helpers/beta/zod';
import { ACTIONS, applyAction, parseAction, type Action, type ActionName } from '../shared/actions.ts';
import { statePrompt, systemPrompt } from '../shared/prompt.ts';
import type { Character, ChatMsg } from '../shared/state.ts';

export const MODEL = process.env.CHARACTER_MODEL || 'claude-opus-5-6';
const EFFORT = (process.env.CHARACTER_EFFORT || 'low') as 'low' | 'medium' | 'high';
/** Bei Ablehnung durch Sicherheitsfilter springt serverseitig ein Ersatzmodell ein (nicht für Haiku verfügbar) */
const FALLBACK = /(opus-5|sonnet-5-[56]|fable-5)/.test(MODEL) ? { betas: ['server-side-fallback-2026-07-01' as const], fallbacks: 'default' as const } : {};
let client: Anthropic | null = null;
const api = () => (client ??= new Anthropic({ maxRetries: 2, timeout: 90_000 }));

export type BrainEvent =
  | { type: 'action'; action: Action; ok: boolean; result: string }
  | { type: 'text'; delta: string }
  | { type: 'reset' };
export type Turn = { kind: 'user'; text: string } | { kind: 'event'; text: string } | { kind: 'proactive'; text: string };

const asUser = (m: ChatMsg) => (m.role === 'event' ? `(Im Spiel passiert: ${m.text})` : m.text);
function history(chat: ChatMsg[]): Anthropic.Beta.BetaMessageParam[] {
  const out: Anthropic.Beta.BetaMessageParam[] = [];
  for (const m of chat) { if (!m.text.trim()) continue; out.push(m.role === 'char' ? { role: 'assistant', content: `[${m.emo ?? 'neutral|0.5'}]\n${m.text}` } : { role: 'user', content: asUser(m) }); }
  while (out[0]?.role === 'assistant') out.shift();
  // Cache-Grenze hinter den bisherigen Verlauf; der wechselnde Zustand folgt erst danach
  const last = out.at(-1); if (last) last.content = [{ type: 'text', text: last.content as string, cache_control: { type: 'ephemeral' } }];
  return out;
}

/** Eine Gesprächsrunde. `c` ist eine Kopie: Der Client bleibt Eigentümer des Spielstands und wendet die gemeldeten Aktionen selbst an. */
export async function respond(c: Character, turn: Turn, emit: (e: BrainEvent) => void, signal: AbortSignal) {
  const tools = (Object.keys(ACTIONS) as ActionName[]).map((name) => betaZodTool({
    name, description: ACTIONS[name].desc, inputSchema: ACTIONS[name].schema, eager_input_streaming: true,
    run: async (input: unknown) => {
      const a = parseAction(name, input); if ('error' in a) return `Ungültige Eingabe: ${a.error}`;
      const r = applyAction(c, a); emit({ type: 'action', action: a, ok: r.ok, result: r.text }); return `${r.ok ? 'Erledigt' : 'Nicht möglich'}: ${r.text}`;
    },
  }));
  const said = turn.kind === 'user' ? turn.text : turn.kind === 'event' ? `(Im Spiel passiert: ${turn.text} Reagiere kurz darauf.)` : `(Der Spieler hat länger nichts geschrieben. ${turn.text} Melde dich von dir aus kurz und natürlich.)`;
  const runner = api().beta.messages.toolRunner({
    model: MODEL, max_tokens: 16000, max_iterations: 6, stream: true, tools, output_config: { effort: EFFORT }, ...FALLBACK,
    system: [{ type: 'text', text: systemPrompt(c), cache_control: { type: 'ephemeral' } }],
    messages: [...history(c.chat), { role: 'user', content: said }, { role: 'system', content: statePrompt(c) }],
  }, { signal });
  let wrote = false, stop: string | null = null;
  for await (const stream of runner) {
    if (wrote) { emit({ type: 'reset' }); wrote = false; } // Text vor einem Werkzeugaufruf ist noch nicht die Antwort
    for await (const ev of stream) if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') { wrote = true; emit({ type: 'text', delta: ev.delta.text }); }
    stop = (await stream.finalMessage()).stop_reason; if (stop === 'refusal') break;
  }
  return { stop, wrote };
}

export async function summarize(name: string, previous: string, msgs: ChatMsg[]) {
  const r = await api().messages.create({
    model: MODEL, max_tokens: 8000, output_config: { effort: 'low' },
    messages: [{ role: 'user', content: `Fasse diesen Chat zwischen dem Spieler und ${name} als Gedächtnisstütze für ${name} zusammen (max. 250 Wörter, Deutsch, dritte Person). Behalte Fakten über den Spieler, gemeinsame Erlebnisse, Versprechen, Konflikte, offene Themen.\n\nBisherige Zusammenfassung:\n${previous || '(keine)'}\n\nNeue Nachrichten:\n${msgs.map((m) => `${m.role === 'char' ? name : m.role === 'user' ? 'Spieler' : 'Ereignis'}: ${m.text}`).join('\n')}` }],
  });
  if (r.stop_reason !== 'end_turn') throw new Error(`Zusammenfassung abgebrochen: ${r.stop_reason}`);
  return r.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim();
}

export function describeError(e: unknown): { code: string; message: string } {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return { code: 'auth', message: 'API-Zugang fehlt oder ist ungültig.' };
  if (e instanceof Anthropic.RateLimitError) return { code: 'rate', message: 'Zu viele Anfragen – bitte kurz warten.' };
  if (e instanceof Anthropic.APIConnectionError) return { code: 'network', message: 'KI-Dienst nicht erreichbar.' };
  if (e instanceof Anthropic.APIError) return { code: 'api', message: `KI-Dienst meldet Fehler ${e.status ?? ''}.` };
  if (e instanceof Anthropic.AnthropicError && /authentication|api.?key|credential/i.test(e.message)) return { code: 'auth', message: 'Kein API-Schlüssel eingerichtet.' };
  return { code: 'internal', message: 'Interner Fehler beim KI-Aufruf.' };
}
