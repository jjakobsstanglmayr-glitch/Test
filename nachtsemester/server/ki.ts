import Anthropic from '@anthropic-ai/sdk'
import { auftrag, SYSTEM } from '../shared/auftrag.ts'
import { ANTWORT_SCHEMA, KI_ZEITLIMIT_MS, pruefeAntwort, type KiAnfrage, type KiAntwort } from '../shared/ki.ts'

let client: Anthropic | null = null
export const hatSchluessel = () => !!process.env.ANTHROPIC_API_KEY?.trim()

export async function frageKi(a: KiAnfrage): Promise<KiAntwort> {
  client ??= new Anthropic({ maxRetries: 0 })
  const model = process.env.KI_MODELL?.trim() || 'claude-opus-5-6'
  const { text, bekannt } = auftrag(a)
  // Haiku kennt keine serverseitige Ausweichlösung bei Ablehnungen
  const ausweichen = !model.includes('haiku')
  const antwort = await client.beta.messages.create({
    model,
    max_tokens: 3000,
    system: SYSTEM,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: ANTWORT_SCHEMA } },
    messages: [{ role: 'user', content: text }],
    ...(ausweichen ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
  }, { timeout: KI_ZEITLIMIT_MS - 500 })
  if (antwort.stop_reason !== 'end_turn') throw new Error(`Antwort unbrauchbar (${antwort.stop_reason})`)
  const block = antwort.content.filter((b) => b.type === 'text').at(-1)
  const geprueft = pruefeAntwort(JSON.parse(block?.text ?? 'null'), bekannt)
  if (!geprueft) throw new Error('Antwort entspricht nicht dem Format')
  return geprueft
}
