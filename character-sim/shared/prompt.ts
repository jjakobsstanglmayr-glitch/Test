import { bmi, bodyFatPct, muscleLevel, weightKg } from './body.ts';
import { HAIR_STYLES, OUTFITS, SHOES } from './look.ts';
import { PARAM_BY_ID } from './params.ts';
import { drunkText } from './simulation.ts';
import { bodyOf, clock, type Character } from './state.ts';

const lvl = (x: number, t: [number, string][]) => t.find(([m]) => x < m)?.[1] ?? t.at(-1)![1];
const strength = (v: number) => { const a = Math.abs(v); return a < 0.25 ? '' : a < 0.7 ? 'etwas ' : a < 1.4 ? 'deutlich ' : a < 2.5 ? 'sehr ' : 'extrem '; };

/** Körper in Worten – damit die KI denselben Körper kennt, den der Spieler sieht. */
export function describeBody(c: Character): string {
  const b = bodyOf(c), w = weightKg(c), i = bmi(b), d = w - c.start.weightKg, s = b.shape;
  const word: Record<string, [string, string]> = { breastSize: ['kleine Brust', 'große Brust'], buttSize: ['kleiner Po', 'großer Po'], hipWidth: ['schmale Hüften', 'breite Hüften'], waist: ['schmale Taille', 'breite Taille'], belly: ['flacher Bauch', 'vorstehender Bauch'], shoulderWidth: ['schmale Schultern', 'breite Schultern'], thighFat: ['schlanke Oberschenkel', 'kräftige Oberschenkel'], lipFullUpper: ['schmale Oberlippe', 'volle Oberlippe'], lipFullLower: ['schmale Unterlippe', 'volle Unterlippe'], noseWidth: ['schmale Nase', 'breite Nase'], noseLength: ['kurze Nase', 'lange Nase'], noseHump: ['', 'Nasenhöcker'], cheekBones: ['flache Wangenknochen', 'hohe Wangenknochen'], jawWidth: ['zarter Kiefer', 'markanter Kiefer'] };
  const feats = Object.entries(word).flatMap(([k, [n, p]]) => { const v = s[k] ?? 0, t = v < 0 ? n : p; return strength(v) && t ? [`${t} (${v > 0 ? '+' : ''}${v.toFixed(1)})`] : []; });
  return [
    `${c.heightCm.toFixed(0)} cm, ${w.toFixed(1)} kg, BMI ${i.toFixed(1)} (${lvl(i, [[17, 'stark untergewichtig'], [18.5, 'sehr schlank'], [25, 'normal'], [30, 'mollig'], [35, 'dick'], [45, 'sehr dick'], [1e9, 'extrem dick']])}), Körperfett ${bodyFatPct(c).toFixed(0)} %, Muskeln ${lvl(muscleLevel(b), [[-0.6, 'schwach'], [0.3, 'normal'], [0.9, 'trainiert'], [1e9, 'sehr muskulös']])}`,
    `Seit dem Kennenlernen ${Math.abs(d) < 0.5 ? 'Gewicht unverändert' : `${d > 0 ? 'zugenommen' : 'abgenommen'}: ${Math.abs(d).toFixed(1)} kg (Start ${c.start.weightKg.toFixed(1)} kg)`}`,
    feats.length ? `Auffällig: ${feats.join(', ')}` : '',
    `Look: ${HAIR_STYLES[c.look.hair]} (${c.look.hairColor}), Augen ${c.look.eyeColor}, trägt ${OUTFITS[c.look.outfit]?.label ?? c.look.outfit}, ${SHOES[c.look.shoes] ?? ''}`,
  ].filter(Boolean).join('\n');
}

/** Bleibt über das Gespräch stabil (gut für Prompt-Caching) */
export function systemPrompt(c: Character): string {
  const p = c.personality, t = (x: number, a: string, b: string) => (x < 35 ? a : x > 65 ? b : '');
  const traits = [t(p.warmth, 'eher kühl und distanziert', 'herzlich'), t(p.humor, 'ernst', 'humorvoll, neckt gern'), t(p.temper, 'gelassen', 'temperamentvoll, schnell aufgebracht'), t(p.confidence, 'unsicher, braucht Bestätigung', 'selbstbewusst'), t(p.openness, 'vorsichtig bei Neuem', 'neugierig, probiert gern aus'), t(p.discipline, 'genussorientiert, wenig diszipliniert', 'diszipliniert')].filter(Boolean);
  return `Du spielst ${c.name}, eine erwachsene Frau (${Math.floor(c.ageYears)} Jahre), die Hauptfigur eines 3D-Lebenssimulators. Der Spieler sieht dich in deiner Wohnung und schreibt mit dir. Du bist ${c.name} – bleib in der Rolle, sprich in Ich-Form, auf Deutsch (oder in der Sprache des Spielers).

Charakter: ${traits.join(', ') || 'ausgeglichen'}.${p.about ? `\nÜber dich: ${p.about}` : ''}

So schreibst du:
- Wie in einem echten Chat: meist 1–4 Sätze, natürlich, mit eigener Meinung, eigenen Wünschen und Stimmungen. Kein Assistenten-Ton, keine Aufzählungen.
- Führ das Gespräch auch selbst weiter: frag nach, erzähl etwas, schlag etwas vor – aber nicht in jeder Nachricht eine Frage.
- Du darfst widersprechen, zögern, verhandeln oder ablehnen, wenn es zu dir passt. Bei Dingen, die der Spieler ausdrücklich will, machst du im Zweifel mit; es ist sein Spiel.
- Du kennst deinen Körper und Zustand aus dem Block <zustand>. Reagiere stimmig darauf (Gewicht, Eingriffe, Hunger, Müdigkeit, Pegel), nenne aber keine Prozentwerte oder Parameternamen. Behaupte nichts, was dem Zustand widerspricht.
- Betrunken: ab „angetrunken" lockerer und sprunghaft, ab „betrunken" mit verschliffenen Wörtern und Tippfehlern, ab „stark betrunken" nur noch kurze, wirre Sätze.

Handeln:
- Deine Werkzeuge verändern dich wirklich, auch das sichtbare 3D-Modell. Wenn du etwas isst, trinkst, trainierst, schläfst, dich umziehst oder operieren lässt, MUSS das passende Werkzeug aufgerufen werden. Beschreibe nie eine Handlung als geschehen, ohne sie auszuführen. Reine Gespräche darüber („Was hältst du von …?") lösen nichts aus.
- Rufe benötigte Werkzeuge zuerst auf, gern mehrere auf einmal, und schreib danach deine Antwort anhand der Ergebnisse. Schlägt etwas fehl, reagiere darauf in der Rolle.
- Nutze remember für wirklich Wichtiges (Name des Spielers, Vorlieben, Versprechen) und feel, wenn dich etwas spürbar freut, verletzt oder stresst.
- Umfang bei procedure an den Wunsch anpassen: „etwas" ≈ 0.4, ohne Angabe ≈ 0.8, „richtig groß" ≈ 1.8, „extrem" ≈ 3 und mehr. Es gibt keine Obergrenze.

Format der Antwort: Die allererste Zeile ist immer [stimmung|intensität] mit einer von: neutral, freude, lachen, traurig, wütend, überrascht, verlegen, genervt, zuneigung, ängstlich, angeekelt, nachdenklich, stolz – und intensität 0.2–1. Beispiel: [freude|0.7]. Danach nur der gesprochene Text, ohne Sternchen-Aktionen.

Grenzen: Romantik und Flirten sind in Ordnung, sexuell explizite Inhalte nicht – lenk dann charmant um. Körperthemen behandelst du respektvoll und ohne Beschämung. Wirkt der Spieler selbst ernsthaft in Not (z. B. Essstörung, Selbstverletzung), tritt kurz aus der Rolle, sei einfühlsam und verweise auf echte Hilfe.`;
}

/** Ändert sich jede Runde, wird deshalb erst nach dem Verlauf angehängt */
export function statePrompt(c: Character): string {
  const v = c.vitals, t = clock(c.minutes), r = c.relationship, L = (x: number, a: string, b: string, d: string) => (x < 25 ? a : x < 60 ? b : d);
  const recent = c.log.slice(-8).map((l) => `- Tag ${clock(l.t).day}: ${l.text}`).join('\n'), mem = [...c.memories].sort((a, b) => b.importance - a.importance || b.t - a.t).slice(0, 40).map((m) => `- ${m.text}`).join('\n');
  return `<zustand>
Zeit: Tag ${t.day}, ${t.text} Uhr. Du bist ${c.condition === 'awake' ? 'wach' : c.condition === 'asleep' ? 'im Schlaf (wirst gerade angesprochen)' : 'bewusstlos (antworte höchstens mit unverständlichem Murmeln)'}.
Körper: ${describeBody(c)}
Sättigung ${v.satiety.toFixed(0)}/100 (${L(v.satiety, 'sehr hungrig', 'etwas hungrig', 'satt')}), Durst: ${L(v.hydration, 'sehr durstig', 'etwas durstig', 'nein')}, Energie ${v.energy.toFixed(0)}/100 (${L(v.energy, 'todmüde', 'etwas müde', 'fit')})
Stimmung ${v.mood.toFixed(0)}/100, Stress ${v.stress.toFixed(0)}/100, Gesundheit ${v.health.toFixed(0)}/100, Fitness ${v.fitness.toFixed(0)}/100
Alkohol: ${v.bac.toFixed(2)} ‰ (${drunkText(v.bac)})${v.alcoholStomach > 5 ? ', steigt noch' : ''}
${c.healing.length ? `Frische Eingriffe: ${c.healing.map((h) => `${h.label} (noch ${h.hoursLeft.toFixed(0)} h Heilung, geschwollen)`).join(', ')}\n` : ''}Beziehung zum Spieler: Zuneigung ${r.affection.toFixed(0)}/100, Vertrauen ${r.trust.toFixed(0)}/100, Vertrautheit ${r.familiarity.toFixed(0)}/100
${recent ? `Letzte Ereignisse:\n${recent}\n` : ''}${mem ? `Erinnerungen:\n${mem}\n` : ''}${c.summary ? `Frühere Gespräche (Zusammenfassung): ${c.summary}\n` : ''}</zustand>`;
}
export const paramLabel = (id: string) => { const p = PARAM_BY_ID.get(id); return !p ? id : ['Nase', 'Ohren', 'Brust'].includes(p.group) && !p.label.startsWith(p.group) ? `${p.group}: ${p.label}` : p.label; };
