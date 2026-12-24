import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { newCharacter } from '../shared/state.ts';
import type { BrainEvent } from '../server/brain.ts';
import { mockApi, requests, type Script } from './mock-api.ts';

let script: Script = () => ({ text: '[freude|0.8]\nHi!' }), srv: ReturnType<typeof mockApi>, brain: typeof import('../server/brain.ts');
beforeAll(async () => { srv = mockApi(0, (b) => script(b)); await new Promise((r) => srv.once('listening', r)); process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`; process.env.ANTHROPIC_API_KEY = 'test'; brain = await import('../server/brain.ts'); });
afterAll(() => srv.close()); beforeEach(() => { requests.length = 0; });
const run = async (c = newCharacter(), text = 'Iss diese Pizza') => { const ev: BrainEvent[] = []; const r = await brain.respond(c, { kind: 'user', text }, (e) => ev.push(e), new AbortController().signal); return { ev, r, c }; };

it('führt Werkzeuge aus, meldet Aktionen und liefert danach die Antwort', async () => {
  script = (b) => (b.messages.some((m: any) => Array.isArray(m.content) && m.content.some((x: any) => x.type === 'tool_result')) ? { text: '[freude|0.8]\nMmh, lecker!' } : { tools: [{ name: 'eat', input: { food: 'Pizza', kcal: 900, look: 'pizza' } }, { name: 'procedure', input: { name: 'x', area: 'brust', changes: [{ param: 'quatsch', delta: 1 }], remove_fat_kg: 0 } }] });
  const { ev, r, c } = await run(); const acts = ev.filter((e) => e.type === 'action'); expect(acts).toHaveLength(1); expect(c.vitals.kcalPending).toBeGreaterThan(900);
  expect(ev.map((e) => (e.type === 'text' ? e.delta : '')).join('')).toBe('[freude|0.8]\nMmh, lecker!'); expect(r.stop).toBe('end_turn');
  const res = requests[1].messages.flatMap((m: any) => (Array.isArray(m.content) ? m.content : [])).filter((x: any) => x.type === 'tool_result'); expect(res).toHaveLength(2);
});
it('Anfrage: Zustand als System-Nachricht am Ende, Verlauf stabil davor, keine abgelehnten Parameter', async () => {
  script = () => ({ text: 'ok' }); const c = newCharacter(); c.chat = [{ id: '1', role: 'char', text: 'Start', t: 0, real: 0 }, { id: '2', role: 'user', text: 'Ich heiße Alex', t: 0, real: 0 }, { id: '3', role: 'char', text: 'Hi Alex', t: 0, real: 0, emo: 'freude|0.7' }];
  await run(c, 'Du hast in letzter Zeit ziemlich zugenommen'); const b = requests[0]; expect(b.messages[0].role).toBe('user'); expect(b.messages.at(-1).role).toBe('system'); expect(JSON.stringify(b.messages.at(-1))).toContain('59.0 kg'); expect(b.messages.at(-2).content).toContain('zugenommen');
  expect(b).not.toHaveProperty('temperature'); expect(b).not.toHaveProperty('thinking'); expect(b.tool_choice).toBeUndefined(); expect(b.tools.length).toBeGreaterThan(8);
});
it('Zugangsfehler wird als „auth" erkannt', async () => { script = () => ({ status: 401 }); const e = await run().catch((x) => x); expect(brain.describeError(e).code).toBe('auth'); });
