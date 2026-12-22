export function el<K extends keyof HTMLElementTagNameMap>(tag: K, klasse = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (text) e.textContent = text;
  return e;
}

/** Reagiert schon beim Aufsetzen, auch wenn ein anderer Finger gerade den Stick hält. */
export function beiDruck(e: HTMLElement, tu: () => void): void {
  e.addEventListener('touchstart', (t) => t.preventDefault(), { passive: false });
  e.addEventListener('pointerdown', tu);
}

export function knopf(text: string, tu: () => void, klasse = ''): HTMLButtonElement {
  const b = el('button', klasse, text);
  b.type = 'button';
  b.addEventListener('click', tu);
  return b;
}

export const farbe = (f: number) => `#${f.toString(16).padStart(6, '0')}`;
export const sterne = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);
