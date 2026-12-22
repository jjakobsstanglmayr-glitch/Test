export type CarId = 'stock' | 'muscle' | 'rally' | 'super' | 'pickup' | 'retro' | 'compact' | 'proto';

export interface CarSpec {
  id: CarId; name: string; kind: string;
  top: number;    // m/s
  accel: number;  // m/s²
  grip: number;   // Querbeschleunigung m/s²
  weight: number;
  offroad: number; // 0 = verliert viel, 1 = kaum
  number: string;
  colors: number[]; // Standardfarbe zuerst
}

export const PAINTS: { name: string; hex: number }[] = [
  { name: 'Signalrot', hex: 0xc4120e }, { name: 'Ozeanblau', hex: 0x0b48c9 }, { name: 'Sonnengelb', hex: 0xf2a900 },
  { name: 'Giftgrün', hex: 0x2fa51c }, { name: 'Kupfer', hex: 0xb8501a }, { name: 'Violett', hex: 0x5a1fae },
  { name: 'Türkis', hex: 0x0598a0 }, { name: 'Perlweiß', hex: 0xe6e8ea }, { name: 'Nachtschwarz', hex: 0x14161c },
];

export const CARS: CarSpec[] = [
  { id: 'stock', name: 'Donnerkeil 88', kind: 'Stock Car', top: 67, accel: 20, grip: 31.1, weight: 1.25, offroad: 0.1, number: '88', colors: [0xc4120e] },
  { id: 'muscle', name: 'Brutus V8', kind: 'Muscle Car', top: 67.5, accel: 22, grip: 30.3, weight: 1.2, offroad: 0.2, number: '07', colors: [0xb8501a] },
  { id: 'rally', name: 'Kiesfuchs RX', kind: 'Rallyeauto', top: 64.5, accel: 22.5, grip: 31.5, weight: 0.95, offroad: 0.9, number: '23', colors: [0x0b48c9] },
  { id: 'super', name: 'Velora GT', kind: 'Supersportler', top: 69, accel: 20.5, grip: 31.1, weight: 0.9, offroad: 0, number: '5', colors: [0xf2a900] },
  { id: 'pickup', name: 'Bison XR', kind: 'Pick-up', top: 65.5, accel: 21.5, grip: 31.2, weight: 1.55, offroad: 1, number: '66', colors: [0x2fa51c] },
  { id: 'retro', name: 'Stella 61', kind: 'Retro-Racer', top: 65.5, accel: 21.5, grip: 31.3, weight: 0.72, offroad: 0.3, number: '61', colors: [0x0598a0] },
  { id: 'compact', name: 'Pfiff RS', kind: 'Kompaktsportler', top: 63.8, accel: 24, grip: 31.7, weight: 0.8, offroad: 0.5, number: '12', colors: [0xe6e8ea] },
  { id: 'proto', name: 'Aether LM', kind: 'Langstrecken-Prototyp', top: 70, accel: 18.5, grip: 31.2, weight: 0.85, offroad: 0, number: '1', colors: [0x5a1fae] },
];
export const carById = (id: CarId) => CARS.find((c) => c.id === id)!;

const norm = (v: number, lo: number, hi: number) => 0.3 + 0.7 * Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
export const statBars = (c: CarSpec) => [
  { label: 'Tempo', v: norm(c.top, 63, 70) }, { label: 'Antritt', v: norm(c.accel, 18, 24) },
  { label: 'Handling', v: norm(c.grip, 30, 31.7) }, { label: 'Gewicht', v: norm(c.weight, 0.7, 1.55) },
  { label: 'Gelände', v: norm(c.offroad, 0, 1) },
];

export const DRIVERS = ['Mira Volt', 'Jonte Krall', 'Bo Fender', 'Lupa Reyes', 'Kasimir Zoom', 'Ayla Sturm', 'Pip Nitro'];
