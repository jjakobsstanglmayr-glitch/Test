import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-600-italic.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import './style.css';
import { lockGestures } from './core/input';
import { Game } from './game';

lockGestures();
// Schriften müssen geladen sein, bevor Texturen mit Text gezeichnet werden
const fonts = ['600 20px', '700 20px', 'italic 600 20px', 'italic 800 20px'].map((f) => document.fonts.load(`${f} "Barlow Condensed"`).catch(() => []));
void Promise.race([Promise.all(fonts), new Promise((r) => setTimeout(r, 2500))]).then(() => {
  const ui = document.getElementById('ui')!;
  try {
    const game = new Game(document.getElementById('gl') as HTMLCanvasElement, ui);
    if (new URLSearchParams(location.search).has('debug')) (window as unknown as { game: Game }).game = game;
    requestAnimationFrame(game.loop);
  } catch (e) {
    console.error(e); ui.innerHTML = '<div class="fatal"><h2>3D-Grafik nicht verfügbar</h2><p>Dieser Browser stellt kein WebGL 2 bereit. Aktualisiere iPadOS, Safari oder Chrome und lade die Seite neu.</p></div>';
  }
});
