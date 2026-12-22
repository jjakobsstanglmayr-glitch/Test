// Packt den fertigen Build in eine einzige HTML-Datei, die ohne Server läuft.
import { readFileSync, writeFileSync } from 'node:fs';
const dist = new URL('../dist/', import.meta.url);
const lies = (pfad) => readFileSync(new URL(pfad, dist), 'utf8');
let html = lies('index.html');
let skript = '';
html = html
  .replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_, p) => `<style>${lies(p)}</style>`)
  .replace(/\s*<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g, (_, p) => {
    skript += lies(p);
    return '';
  })
  .replace('</title>', '</title>\n    <meta name="claude:search" content="Akademie Morgenklipp, ein 3D-Erkundungsspiel im Browser auf Deutsch. Man läuft in Third-Person-Ansicht durch eine Low-Poly-Hochschule für Klangmagie: Leuchtturm, Speisesaal, Flur, Innenhof, Wald und Strand. Steuerung mit Tastatur und Maus, Gamepad oder Touch auf Handy und Tablet.">');
if (!skript || /src="\.\//.test(html)) throw new Error('Build hat eine unerwartete Form');
html = html.replace('</body>', () => `<script type="module">${skript.replaceAll('</script', '<\\/script')}</script>\n  </body>`);
writeFileSync(new URL('morgenklipp.html', dist), html);
console.log(`dist/morgenklipp.html, ${(html.length / 1024).toFixed(0)} KB`);
