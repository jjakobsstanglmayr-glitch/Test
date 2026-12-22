import { Spiel } from './spiel';

const flaeche = document.querySelector<HTMLCanvasElement>('#bild')!;
const wurzel = document.querySelector<HTMLElement>('#oberflaeche')!;

try {
  const spiel = new Spiel(flaeche, wurzel);
  // Zugriff für den Probelauf und zum Nachsehen in der Konsole
  if (import.meta.env.DEV) Object.assign(window, { spiel });
} catch (fehler) {
  console.error(fehler);
  wurzel.innerHTML =
    '<div class="tafel"><h2>Das Spiel konnte nicht starten</h2><p>Dein Browser braucht WebGL 2. Schalte die Hardwarebeschleunigung ein oder versuche es mit einem aktuellen Chrome, Edge oder Firefox.</p></div>';
}
