import type { NpcDaten } from '../daten/npcs';

export interface Kinachricht { rolle: 'ich' | 'figur'; text: string }

/** Verbindung zum lokalen KI-Server. Der Schlüssel liegt nur dort, nie hier. */
export class Ki {
  bereit = false;

  /** Fragt nur nach, wenn die Option eingeschaltet ist. */
  async pruefe(an: boolean): Promise<boolean> {
    this.bereit = false;
    if (!an) return false;
    try {
      const a = await fetch('/ki/status', { signal: AbortSignal.timeout(2500) });
      this.bereit = a.ok && (await a.json()).bereit === true;
    } catch {
      // Kein Server oder kein Schlüssel: die normalen Dialoge reichen.
    }
    return this.bereit;
  }

  async antworte(figur: NpcDaten, umstaende: string, verlauf: Kinachricht[]): Promise<string> {
    const a = await fetch('/ki/gespraech', {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(30000),
      body: JSON.stringify({ figur: figur.id, umstaende, verlauf }),
    });
    if (!a.ok) throw new Error(String(a.status));
    return String((await a.json()).text);
  }
}
