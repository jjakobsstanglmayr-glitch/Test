import { expect, it } from 'vitest';
import type { Action } from '../shared/actions.ts';
import { LineReader, protocolPrompt } from '../shared/lineProtocol.ts';
it('führt gestreamte Aktionszeilen genau einmal aus und zeigt nur den Text', () => {
  const full = '[freude|0.8]\n{"name":"eat","input":{"food":"Pizza","kcal":900,"look":"pizza"}}\n{"name":"eat","input":{"food":"kaputt"}}\n{"name":"rest","input":{"kind":"duschen","hours":0.2}}\nMmh!\nLecker.', got: Action[] = [], r = new LineReader((a) => got.push(a)); let t = '';
  for (let i = 1; i <= full.length; i += 3) { t = r.read(full.slice(0, i)); expect(t).not.toContain('{'); } t = r.read(full, true);
  expect(got.map((a) => a.name)).toEqual(['eat', 'rest']); expect(t).toBe('[freude|0.8]\nMmh!\nLecker.');
});
it('Aktion ohne nachfolgenden Text wird am Ende ausgeführt; Prompt bleibt handlich', () => { const got: Action[] = []; new LineReader((a) => got.push(a)).read('[freude|1]\n{"name":"emote","input":{"gesture":"wave"}}', true); expect(got).toHaveLength(1); expect(protocolPrompt().length).toBeLessThan(16000); expect(protocolPrompt()).toContain('breastSize'); });
