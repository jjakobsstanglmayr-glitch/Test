/** Aussehen, das nichts mit der Körperform zu tun hat. */
export interface Look {
  skinTone: number; skinWarmth: number;
  hair: string; hairLength: number; hairColor: string; hairTipColor: string; hairTips: number;
  eyeColor: string; brow: string; lashes: string; browColor: string;
  lipstick: number; lipColor: string; eyeshadow: number; eyeshadowColor: string; nails: number; nailColor: string;
  outfit: string; topColor: string; bottomColor: string; recolor: boolean; shoes: string;
}
export const HAIR_STYLES: Record<string, string> = {
  long01: 'Lang & glatt', bob02: 'Bob', bob01: 'Bob asymmetrisch', ponytail01: 'Pferdeschwanz', braid01: 'Seitlicher Zopf',
  short03: 'Pixie', short02: 'Kurz strukturiert', short01: 'Sehr kurz', short04: 'Kurz zurückgekämmt', afro01: 'Afro', none: 'Glatze',
};
export const OUTFITS: Record<string, { label: string; parts: string[]; colors: 'top+bottom' | 'one' | 'recolor' }> = {
  casual: { label: 'T-Shirt & Jeans', parts: ['female_casualsuit01'], colors: 'recolor' },
  summer: { label: 'T-Shirt & Jeansshorts', parts: ['female_casualsuit02'], colors: 'recolor' },
  elegant: { label: 'Bluse & Rock', parts: ['female_elegantsuit01'], colors: 'recolor' },
  sport: { label: 'Sportset', parts: ['female_sportsuit01'], colors: 'recolor' },
  basic: { label: 'Shirt & Leggings', parts: ['leggings', 'tshirt'], colors: 'top+bottom' },
  sweater: { label: 'Pullover & Leggings', parts: ['leggings', 'longsleeve'], colors: 'top+bottom' },
  gym: { label: 'Tanktop & Shorts', parts: ['shorts', 'tanktop'], colors: 'top+bottom' },
  skirt: { label: 'Shirt & Rock', parts: ['tshirt', 'skirt'], colors: 'top+bottom' },
  dress: { label: 'Sommerkleid', parts: ['tanktop', 'skirt'], colors: 'one' },
  longdress: { label: 'Langes Kleid', parts: ['tanktop', 'longskirt'], colors: 'one' },
};
export const SHOES: Record<string, string> = { shoes06: 'Sneaker blau', shoes05: 'Sneaker weiß', shoes02: 'Trekking', shoes03: 'Halbschuhe schwarz', none: 'Barfuß' };
export const BROWS = Array.from({ length: 12 }, (_, i) => `eyebrow${String(i + 1).padStart(3, '0')}`);
export const LASHES: Record<string, string> = { eyelashes01: 'Natürlich', eyelashes02: 'Voll', eyelashes03: 'Lang', eyelashes04: 'Dezent' };

export const DEFAULT_LOOK: Look = {
  skinTone: 0.08, skinWarmth: 0, hair: 'long01', hairLength: 1, hairColor: '#5a3621', hairTipColor: '#a9764a', hairTips: 0,
  eyeColor: '#5f8aa3', brow: 'eyebrow008', lashes: 'eyelashes01', browColor: '#3a2517',
  lipstick: 0.25, lipColor: '#b8525c', eyeshadow: 0.05, eyeshadowColor: '#7a5560', nails: 0.6, nailColor: '#b8525c',
  outfit: 'basic', topColor: '#c9b8a8', bottomColor: '#2d3340', recolor: false, shoes: 'shoes05',
};
