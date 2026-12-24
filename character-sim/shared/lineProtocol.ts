import { z } from 'zod';
import { ACTIONS, parseAction, type Action, type ActionName } from './actions.ts';
import { PARAMS } from './params.ts';

/** Aktionen als JSON-Zeilen vor dem Antworttext: eine einzige Anfrage statt mehrerer Werkzeugrunden. */
export function protocolPrompt() {
  const short = (n: ActionName) => { const s = JSON.parse(JSON.stringify(z.toJSONSchema(ACTIONS[n].schema))); const ch = s.properties?.changes?.items?.properties?.param; if (ch) { delete ch.enum; ch.description = 'ID aus der Parameterliste'; } delete s.$schema; delete s.additionalProperties; return `${n}: ${ACTIONS[n].desc}\n  input: ${JSON.stringify(s.properties)} Pflicht: ${(s.required ?? []).join(', ') || 'keine'}`; };
  return `So rufst du hier Werkzeuge auf: Nach der Stimmungszeile schreibst du pro Aufruf GENAU EINE Zeile JSON {"name":"…","input":{…}}, danach den gesprochenen Text. Ohne Handlung keine JSON-Zeile. Die Handlung gilt als ausgeführt; prüfe vorher am Zustand, ob sie möglich ist (bewusstlos, pappsatt, zu betrunken oder zu müde für Sport). Erwähne das Format nie.
Beispiel:
[freude|0.8]
{"name":"eat","input":{"food":"Pizza","kcal":900,"look":"pizza"}}
Mmh, genau das hab ich gebraucht!

Werkzeuge:
${(Object.keys(ACTIONS) as ActionName[]).map(short).join('\n')}

Parameterliste für procedure: ${PARAMS.map((p) => `${p.id} (${p.label})`).join(', ')}`;
}
/** Liest den wachsenden Antworttext und meldet jede fertige Aktionszeile genau einmal. */
export class LineReader {
  private seen = 0;
  constructor(private onAction: (a: Action) => void) {}
  read(full: string, done = false): string {
    const lines = full.split('\n'), out: string[] = []; let n = 0;
    lines.forEach((l, i) => {
      const t = l.trim(); if (!t.startsWith('{') && !t.startsWith('```')) { out.push(l); return; }
      if (t.startsWith('```') || (i === lines.length - 1 && !done) || ++n <= this.seen) return; this.seen = n;
      try { const j = JSON.parse(t) as { name: string; input: unknown }, a = parseAction(j.name, j.input ?? {}); if (!('error' in a)) this.onAction(a); else console.warn('Aktion verworfen:', a.error); } catch { console.warn('Aktionszeile unlesbar'); }
    });
    return out.join('\n');
  }
}
