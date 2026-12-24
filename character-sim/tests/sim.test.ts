import { describe, expect, it } from 'vitest';
import { ACTIONS, applyAction, parseAction, type Action } from '../shared/actions.ts';
import { weightKg } from '../shared/body.ts';
import { interpret } from '../shared/offline.ts';
import { advance } from '../shared/simulation.ts';
import { bodyOf, migrate, newCharacter } from '../shared/state.ts';
import { statePrompt, systemPrompt } from '../shared/prompt.ts';

const names = (t: string) => interpret(t).map((a) => a.name);
describe('Simulation', () => {
  it('30 Tage Fast Food → Zunahme, danach Diät + Sport → Abnahme', () => {
    const c = newCharacter(), w0 = weightKg(c); applyAction(c, { name: 'pass_time', input: { days: 30, kcal_per_day: 4600, training_minutes_per_day: 0 } }); const w1 = weightKg(c);
    applyAction(c, { name: 'pass_time', input: { days: 30, kcal_per_day: 1300, training_minutes_per_day: 75 } }); const w2 = weightKg(c); console.log('Gewicht', w0, w1, w2);
    expect(w1).toBeGreaterThan(w0 + 5); expect(w2).toBeLessThan(w1 - 5); expect(c.log.some((l) => l.kind === 'gewicht')).toBe(true);
  });
  it('mit Stoffwechsel 1× ist die Rechnung realistisch und bei normaler Ernährung stabil', () => {
    const c = newCharacter(); c.settings.metabolism = 1; const w0 = weightKg(c); applyAction(c, { name: 'pass_time', input: { days: 30, kcal_per_day: 4000, training_minutes_per_day: 0 } }); expect(weightKg(c) - w0).toBeGreaterThan(4); expect(weightKg(c) - w0).toBeLessThan(11);
    const n = newCharacter(); applyAction(n, { name: 'pass_time', input: { days: 30, kcal_per_day: 1850, training_minutes_per_day: 0 } }); expect(Math.abs(weightKg(n) - 59)).toBeLessThan(4);
  });
  it('Alkohol: angetrunken → bewusstlos → wieder nüchtern', () => {
    const c = newCharacter(), shot: Action = { name: 'drink', input: { drink: 'Cocktail', ml: 300, kcal: 240, alcohol_grams: 25, look: 'glass', color: '#ffffff' } };
    applyAction(c, shot); applyAction(c, shot); advance(c, 30); expect(c.vitals.bac).toBeGreaterThan(0.5); expect(c.condition).toBe('awake');
    for (let i = 0; i < 5; i++) applyAction(c, shot); advance(c, 60); expect(c.condition).toBe('unconscious'); expect(applyAction(c, shot).ok).toBe(false);
    advance(c, 60 * 40); expect(c.vitals.bac).toBe(0); expect(c.condition).toBe('awake');
  });
  it('Eingriffe wirken dauerhaft, kumulativ und ohne Obergrenze; Schwellung klingt ab', () => {
    const c = newCharacter(), op: Action = { name: 'procedure', input: { name: 'Brustvergrößerung', area: 'brust', changes: [{ param: 'breastSize', delta: 2 }], remove_fat_kg: 0 } }, b = c.shape.breastSize;
    for (let i = 0; i < 4; i++) { c.vitals.health = 90; expect(applyAction(c, op).ok).toBe(true); } expect(c.shape.breastSize).toBeCloseTo(b + 8);
    expect(bodyOf(c).shape.breastSize).toBeGreaterThan(b + 8); advance(c, 60 * 200); expect(bodyOf(c).shape.breastSize).toBeCloseTo(b + 8);
  });
  it('lange Zeitsprünge rechnen wie viele kleine', () => { const a = newCharacter(), b = newCharacter(); advance(a, 600); for (let i = 0; i < 600; i++) advance(b, 1); expect(Math.abs(weightKg(a) - weightKg(b))).toBeLessThan(0.05); expect(Math.abs(a.vitals.energy - b.vitals.energy)).toBeLessThan(1); });
  it('Speichern/Laden ist verlustfrei, defekte Stände werden abgewiesen, Alter bleibt ≥ 18', () => {
    const c = newCharacter(); applyAction(c, { name: 'style', input: { hairColor: '#112233' } }); expect(migrate(JSON.parse(JSON.stringify(c)))).toEqual(JSON.parse(JSON.stringify(c)));
    expect(migrate({ name: 'x' })).toBeNull(); expect(migrate(null)).toBeNull(); expect(migrate({ ...c, ageYears: 12 })!.ageYears).toBe(18); expect(newCharacter({ ageYears: 5 }).ageYears).toBe(18);
  });
  it('weist ungültige KI-Aktionen ab', () => { expect(parseAction('eat', { food: 'x' })).toHaveProperty('error'); expect(parseAction('constructor', {})).toHaveProperty('error'); expect(parseAction('procedure', { name: 'x', area: 'brust', changes: [{ param: 'gibtsnicht', delta: 1 }], remove_fat_kg: 0 })).toHaveProperty('error'); expect(Object.keys(ACTIONS).length).toBeGreaterThan(8); });
  it('Prompt enthält den echten Körperzustand', () => { const c = newCharacter(); applyAction(c, { name: 'pass_time', input: { days: 40, kcal_per_day: 5000, training_minutes_per_day: 0 } }); const s = statePrompt(c); expect(s).toContain('zugenommen'); expect(s).toContain(weightKg(c).toFixed(1)); expect(systemPrompt(c)).toContain(c.name); });
});
describe('Offline-Parser: Beispiele aus dem Auftrag', () => {
  it.each([['Iss diese Pizza.', ['eat']], ['Lass uns Fast Food bestellen.', ['eat']], ['Du hast in letzter Zeit zugenommen.', []], ['Geh ins Fitnessstudio.', ['exercise']], ['Lass dir die Brüste vergrößern.', ['procedure']], ['Lass deine Nase operieren.', ['procedure']], ['Trink noch einen Cocktail.', ['drink']], ['Geh schlafen.', ['rest']], ['Was hältst du von Pizza?', []], ['Iss zwei Burger und trink eine Cola', ['eat', 'drink']], ['Iss drei Wochen lang viel Fast Food', ['pass_time']], ['Färb dir die Haare blond', ['style']], ['Zieh ein rotes Kleid an', ['style']], ['Lass dir die Lippen aufspritzen', ['procedure']], ['Lass dir den Po vergrößern', ['procedure']], ['Lass dir 5 kg Fett absaugen', ['procedure']]])('%s', (t, want) => { expect(names(t)).toEqual(want); for (const a of interpret(t)) expect(parseAction(a.name, a.input)).not.toHaveProperty('error'); });
});
