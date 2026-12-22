// Spielt mit echten Mehrfinger-Gesten auf nachgestellten Geräten.
// Aufruf: node werkzeuge/touchlauf.mjs <zielordner> [adresse]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const ordner = process.argv[2] ?? 'touchlauf';
const adresse = process.argv[3] ?? 'http://localhost:5173';
mkdirSync(ordner, { recursive: true });
let fehler = 0;

async function geraet(name, vorlage) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const { defaultBrowserType, ...einstellung } = devices[vorlage];
  const k = await browser.newContext(einstellung);
  const s = await k.newPage();
  const pruefe = (was, ok, wert = '') => {
    if (!ok) fehler++;
    console.log(`${ok ? 'ok    ' : 'FEHLER'} ${name}: ${was} ${wert}`);
  };
  const meldungen = [];
  s.on('pageerror', (e) => meldungen.push(e.message));
  s.on('console', (m) => m.type() === 'error' && meldungen.push(m.text()));
  try {
    const cdp = await k.newCDPSession(s);
    const finger = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([id, x, y]) => ({ id, x, y })) });
    const lies = () => s.evaluate(() => {
      const { spieler, kamera, zustand } = window.spiel;
      return { x: spieler.ort.x, z: spieler.ort.z, tempo: spieler.tempo, gier: kamera.gier, wunsch: kamera.wunsch, schleicht: spieler.schleicht, zustand };
    });
    const { width: b, height: h } = s.viewportSize();
    await s.addInitScript(() => localStorage.setItem('morgenklipp.stand', JSON.stringify({ version: 2, name: 'Test', wg: 'glut', tag: 1, minute: 440 })));
    await s.goto(adresse);
    await s.waitForFunction(() => window.spiel);
    await s.waitForTimeout(500);
    await s.screenshot({ path: `${ordner}/${name}-titel.png` });
    await s.getByRole('button', { name: 'Fortsetzen' }).tap();
    await s.waitForFunction(() => window.spiel.zustand === 'spiel');
    await s.evaluate(() => { const g = window.spiel; g.spieler.setze(0, 14, Math.PI); g.kamera.gier = Math.PI; g.wechsleRaum(); });
    await s.waitForTimeout(500);

    // Gehen und dabei mit dem zweiten Finger umsehen
    const a = await lies();
    const [sx, sy] = [b * 0.2, h * 0.75];
    const [rx, ry] = [b * 0.75, h * 0.45];
    await finger('touchStart', [1, sx, sy]);
    await finger('touchMove', [1, sx, sy - 45]);
    await s.waitForTimeout(900);
    const c = await lies();
    pruefe('gehen', c.z < a.z - 0.3, `${a.z.toFixed(1)} -> ${c.z.toFixed(1)}`);
    await finger('touchStart', [1, sx, sy - 45], [2, rx, ry]);
    await finger('touchMove', [1, sx, sy - 90], [2, rx - 60, ry]);
    await s.waitForTimeout(900);
    await s.screenshot({ path: `${ordner}/${name}-rennen.png` });
    const d = await lies();
    pruefe('gleichzeitig umsehen', Math.abs(d.gier - c.gier) > 0.2);
    pruefe('rennen', d.tempo > 3.5, d.tempo.toFixed(1));
    await finger('touchEnd');
    await s.waitForTimeout(900);
    pruefe('anhalten', (await lies()).tempo < 0.3);

    // Zoomen mit zwei Fingern
    await finger('touchStart', [1, b * 0.6, ry], [2, b * 0.8, ry]);
    await finger('touchMove', [1, b * 0.55, ry], [2, b * 0.9, ry]);
    await finger('touchEnd');
    await s.waitForTimeout(400);
    pruefe('zoomen', (await lies()).wunsch < d.wunsch);

    await s.getByRole('button', { name: 'Schleichen' }).tap();
    await s.waitForTimeout(400);
    pruefe('schleichen', (await lies()).schleicht);
    await s.getByRole('button', { name: 'Schleichen' }).tap();
    await s.getByRole('button', { name: 'Springen' }).tap();
    pruefe('springen', await s.waitForFunction(() => window.spiel.spieler.haltung === 'luft', null, { timeout: 4000 }).then(() => true, () => false));

    await s.getByRole('button', { name: 'Zaubern', exact: true }).tap();
    await s.waitForTimeout(300);
    pruefe('zaubern', await s.evaluate(() => window.spiel.welt.magie.leuchtet));

    // Ansehen: Hinweis antippen, Tafel lesen, schließen
    await s.evaluate(() => {
      const { spieler, kamera } = window.spiel;
      spieler.setze(35.4, -20.9, Math.PI);
      kamera.gier = Math.PI + 0.3;
      window.spiel.wechsleRaum();
    });
    await s.getByText('Essen aussuchen').waitFor();
    await s.screenshot({ path: `${ordner}/${name}-hinweis.png` });
    await s.getByText('Essen aussuchen').tap();
    await s.waitForTimeout(500);
    pruefe('Tafel öffnet und bleibt offen', await s.getByText('Honigbrot').isVisible());
    await s.screenshot({ path: `${ordner}/${name}-tafel.png` });
    await s.getByRole('button', { name: 'Schließen' }).tap();
    await s.waitForTimeout(400);
    pruefe('Tafel schließt', !(await s.getByText('Honigbrot').isVisible()));

    await s.getByRole('button', { name: 'Pause' }).tap();
    await s.waitForTimeout(400);
    pruefe('Pause', (await lies()).zustand === 'pause');
    // Drehen des Geräts
    await s.setViewportSize({ width: h, height: b });
    await s.getByRole('button', { name: 'Weiterspielen' }).tap();
    await s.waitForTimeout(700);
    pruefe('nach dem Drehen weiterspielen', (await lies()).zustand === 'spiel');
    await s.screenshot({ path: `${ordner}/${name}-gedreht.png` });
  } catch (e) {
    pruefe('Ablauf', false, e.message.split('\n')[0]);
  }
  pruefe('keine Fehlermeldungen', !meldungen.length, meldungen.join(' | '));
  await browser.close();
}
await Promise.all([geraet('handy-hoch', 'Pixel 7'), geraet('handy-quer', 'iPhone 13 landscape'), geraet('tablet', 'iPad Mini landscape')]);
process.exit(fehler ? 1 : 0);
