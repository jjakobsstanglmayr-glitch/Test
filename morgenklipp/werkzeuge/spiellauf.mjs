// Spielt die wichtigsten Abläufe wie ein Mensch durch: Editor, Reden, Zaubern, Essen, Unterricht, Schlafen, Aufsicht, Aufgaben.
// Aufruf: node werkzeuge/spiellauf.mjs <zielordner> [filter] [adresse]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const ordner = process.argv[2] ?? 'spiellauf';
const filter = new RegExp(process.argv[3] || '.');
const adresse = process.argv[4] ?? 'http://localhost:5173';
mkdirSync(ordner, { recursive: true });
let fehler = 0;
const pruefe = (was, ok, wert = '') => {
  if (!ok) fehler++;
  console.log(`${ok ? 'ok    ' : 'FEHLER'} ${was} ${wert}`);
};

async function sitzung(name, tu) {
  if (!filter.test(name)) return;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const s = await browser.newPage({ viewport: { width: 1100, height: 640 } });
  s.setDefaultTimeout(20000);
  const meldungen = [];
  s.on('pageerror', (e) => meldungen.push(e.message + (e.stack ?? '').split('\n')[1]));
  s.on('console', (m) => m.type() === 'error' && meldungen.push(m.text()));
  const h = {
    s,
    foto: async (n) => { await s.waitForTimeout(500); await s.screenshot({ path: `${ordner}/${n}.png` }); },
    waehle: (t) => s.locator('.fenster button', { hasText: t }).first().click(),
    zustand: () => s.evaluate(() => window.spiel.zustand),
    stand: (f) => s.evaluate(`(${f})(window.spiel.stand)`),
    weiter: async () => { while (await s.locator('.wahl button').count() === 1) { await s.locator('.wahl button').click(); await s.waitForTimeout(120); } },
    zu: (id) => s.evaluate((id) => {
      const g = window.spiel;
      const n = g.bewohner.npc(id);
      const w = n.blick;
      const r = n.haltung === 'sitzen' ? 1.5 : 1.2;
      const p = { x: n.x + Math.sin(w) * r, z: n.z + Math.cos(w) * r };
      g.spieler.setze(p.x, p.z, w + Math.PI, n.raum === 'insel' ? n.y + 0.4 : 0.3);
      g.wechsleRaum();
      g.kamera.gier = w + Math.PI;
      g.kamera.nick = 0.2;
    }, id),
    station: (id) => s.evaluate((id) => {
      const g = window.spiel;
      const i = g.welt.interaktionen.find((i) => i.handlung.art === 'station' && i.handlung.id === id);
      g.spieler.setze(i.x, i.z + 0.8, Math.PI, i.y - 0.7);
      g.wechsleRaum();
      g.kamera.gier = Math.PI;
      g.bewohner.alle.forEach((n) => { if (Math.hypot(n.x - i.x, n.z - i.z) < 4) { n.x += 40; } });
    }, id),
    handle: async (text) => { await s.getByText(text).first().waitFor(); await s.keyboard.press('KeyE'); },
    zeit: (m) => s.evaluate((m) => { const g = window.spiel; g.stand.minute = m; g.bewohner.ordne(g.stand.tag, m, true); }, m),
  };
  try {
    await s.goto(adresse);
    await s.waitForFunction(() => window.spiel);
    await s.getByRole('button', { name: 'Spiel beginnen' }).click();
    if (name === 'anfang') await h.foto('01-editor');
    await s.locator('.chips button', { hasText: 'Funkensammlerin' }).click();
    await s.locator('.chips button', { hasText: 'Glut' }).click();
    await s.locator('.editor input[type=text]').fill('Mia');
    if (name === 'anfang') await h.foto('02-editor-gewaehlt');
    await s.getByRole('button', { name: 'Zur Akademie' }).click();
    await s.getByText('Willkommen, Mia').waitFor();
    await h.waehle('Los geht');
    await s.waitForFunction(() => window.spiel.zustand === 'spiel');
    await tu(h);
  } catch (e) {
    pruefe(`${name} Ablauf`, false, e.message.split('\n').slice(0, 14).join(' '));
    await s.screenshot({ path: `${ordner}/${name}-FEHLER.png` }).catch(() => {});
  }
  pruefe(`${name} ohne Fehlermeldungen`, !meldungen.length, meldungen.join(' | '));
  await browser.close();
}

await Promise.all([
  sitzung('anfang', async ({ s, foto, waehle, stand, zu, handle }) => {
    await foto('03-start');
    await zu('milo');
    await handle('Mit Milo reden');
    await s.getByText('Passwort').waitFor();
    await foto('04-dialog');
    await waehle('Hast du einen Witz');
    await waehle('Der war großartig');
    await waehle('Bis später');
    pruefe('Freundschaft und Gedächtnis', await stand((x) => x.freundschaft.milo > 5 && x.merker.milo_witz === 1));
    await s.keyboard.press('KeyR');
    await s.keyboard.press('KeyQ');
    await s.locator('.blase').first().waitFor();
    await foto('05-schweben');
    pruefe('Verzaubert gemerkt', await stand((x) => x.merker.verzaubert_milo_schwebeklang === 1));
  }),
  sitzung('haupt', async ({ s, waehle, stand, weiter, zu, handle }) => {
    await zu('sonnwacht');
    await handle('Mit Aurelia reden');
    await waehle('Der Grundton');
    await weiter();
    await waehle('Ich habe es gehört');
    await weiter();
    await waehle('Bis später');
    pruefe('Hauptaufgabe weiter', await stand((x) => x.quests.grundton.schritt === 1));
  }),
  sitzung('buch', async ({ s, foto }) => {
    await s.keyboard.press('Tab');
    await s.getByRole('dialog', { name: 'Tagebuch' }).waitFor();
    await foto('06-tagebuch');
    await s.locator('nav button', { hasText: 'Leute' }).click();
    await foto('07-leute');
    await s.keyboard.press('Escape');
  }),
  sitzung('tag', async ({ s, foto, waehle, stand, station, handle, zeit }) => {
    await station('essen');
    await handle('Essen aussuchen');
    await s.getByRole('button', { name: 'Mehr Sternwaffeln' }).click({ clickCount: 3 });
    await foto('10-speisekarte');
    await waehle('Guten Appetit');
    await s.waitForFunction(() => window.spiel.zustand === 'spiel' && window.spiel.spieler.haltung === 'sitzen');
    await foto('11-essen');
    pruefe('gegessen', (await stand((x) => x.gegessen)) === 12);
    await zeit(9 * 60 + 5);
    await station('fach:klang');
    await s.waitForTimeout(700);
    await foto('12-klasse');
    await handle('Klangstab spielen');
    await waehle('Beginnen');
    await s.waitForTimeout(2600);
    await foto('13-rhythmus');
    await s.keyboard.press('Escape');
    await s.waitForFunction(() => window.spiel.zustand === 'spiel');
    // Schlafen
    await zeit(21 * 60);
    await s.evaluate(() => {
      const g = window.spiel;
      const i = g.welt.interaktionen.filter((i) => i.handlung.art === 'station' && i.handlung.id === 'schlafen')[5];
      g.spieler.setze(i.x - 0.4, i.z, Math.PI / 2, 0.3);
      g.kamera.gier = Math.PI / 2;
      g.wechsleRaum();
    });
    await foto('14-gemeinschaft');
    await handle('Schlafen');
    await waehle('Bis zum Morgen');
    await s.waitForFunction(() => window.spiel.stand.tag === 2 && window.spiel.zustand === 'spiel');
    pruefe('neuer Tag gespeichert', await s.evaluate(() => JSON.parse(localStorage.getItem('morgenklipp.stand')).tag === 2));
    pruefe('Körperform reagiert', await stand((x) => x.fuelleZiel > 0));
    await s.reload();
    await s.getByRole('button', { name: 'Fortsetzen' }).click();
    await s.waitForFunction(() => window.spiel.zustand === 'spiel');
    pruefe('Spielstand fortgesetzt', await stand((x) => x.tag === 2 && x.name === 'Mia'));
  }),
  sitzung('nacht', async ({ s, foto, waehle, stand, weiter, station, handle, zeit, zu }) => {
    await zeit(23 * 60);
    await s.evaluate(() => {
      const g = window.spiel;
      g.spieler.setze(9, -21, -Math.PI / 2);
      g.kamera.gier = -Math.PI / 2;
      const k = g.bewohner.npc('knarr');
      k.geheZu({ x: 0, z: -21, blick: Math.PI / 2, raum: 'insel' }, true);
      k.angekommen = false;
      k.schautZu = { x: 10, z: -21 };
    });
    await foto('20-aufsicht');
    await s.waitForFunction(() => window.spiel.stand.merker.erwischt, null, { timeout: 25000 });
    await s.waitForFunction(() => window.spiel.zustand === 'spiel');
    pruefe('erwischt und heimgeschickt', await s.evaluate(() => window.spiel.welt.raum === 'gem_glut' && window.spiel.stand.punkte === -10));
    // Verabredung
    await s.evaluate(() => { const g = window.spiel; g.stand.minute = 16 * 60; g.stand.freundschaft.juna = 60; g.stand.zauber.push('tanzklang'); g.bewohner.npc('knarr').schautZu = undefined; g.bewohner.ordne(1, 960, true); });
    await zu('juna');
    await handle('Mit Juna reden');
    await waehle('Sterne ansehen');
    await waehle('Weiter');
    await waehle('Westterrasse');
    await s.getByText('Die beiden Monde').waitFor();
    await foto('21-verabredung');
    for (let i = 0; i < 3; i++) { await s.locator('.wahl button').first().click(); await weiter(); }
    await s.waitForFunction(() => window.spiel.zustand === 'spiel' && window.spiel.welt.raum === 'gem_glut');
    pruefe('Verabredung gemerkt', await stand((x) => x.dates.juna === 1 && x.freundschaft.juna > 65));
    // Wandelraum und Finale
    await s.evaluate(() => { const g = window.spiel; g.stand.minute = 900; g.stand.merker.wandbild_offen = 1; g.stand.quests.grundton = { schritt: 7, genommen: [], fertig: false }; });
    await station('wandel');
    await foto('22-wandelraum');
    await handle('Den Raum befragen');
    await waehle('Ein Ton');
    await weiter();
    pruefe('Rätsel gelöst', await stand((x) => x.quests.grundton.schritt === 8));
    await station('grundton');
    await foto('23-hoehle');
    await handle('singenden Stein');
    await waehle('Weiter');
    await waehle('Beginnen');
    // Den Rhythmus wirklich spielen: Bahnen im Bild sind zufällig, deshalb alle Tasten im Takt
    for (let i = 0; i < 6; i++) { await s.waitForTimeout(400); await s.keyboard.press('KeyD'); }
    await s.waitForFunction(() => document.querySelector('.grossesterne'), null, { timeout: 40000 });
    pruefe('Minispiel endet mit Wertung', true);
  }),
]);
process.exit(fehler ? 1 : 0);
