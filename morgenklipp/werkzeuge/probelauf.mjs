// Spielt gegen den laufenden Dev-Server und speichert Bildschirmfotos.
// Aufruf: node werkzeuge/probelauf.mjs <zielordner> [namensfilter] [adresse]
// Jede Station ist unabhängig, drei Browser teilen sich die Liste.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const ordner = process.argv[2] ?? 'probelauf';
const filter = new RegExp(process.argv[3] || '.');
const adresse = process.argv[4] ?? 'http://localhost:5173';
mkdirSync(ordner, { recursive: true });
const P = Math.PI;

const stelle = (s, x, z, blick, gier, nick, y = 1) =>
  s.evaluate(([x, z, blick, gier, nick, y]) => {
    const { spieler, kamera } = window.spiel;
    spieler.setze(x, z, blick, y);
    spieler.schleicht = false;
    window.spiel.wechsleRaum();
    kamera.gier = gier;
    kamera.nick = nick;
  }, [x, z, blick, gier, nick, y]);
const wo = (s) => s.evaluate(() => {
  const { ort, haltung } = window.spiel.spieler;
  return [ort.x, ort.y, ort.z].map((v) => v.toFixed(1)).join(' / ') + ' ' + haltung;
});
const blickpunkt = (...werte) => (s) => stelle(s, ...werte);

/** Name, Vorbereitung, Aufräumen nach dem Foto */
const stationen = [
  ['titel', null],
  ['start', blickpunkt(0, 11, P, P, 0.16)],
  ['saaltuer', async (s) => {
    await stelle(s, 22.4, 6, P / 2, P / 2, 0.15);
    await s.getByText('Tür öffnen').waitFor();
    await s.keyboard.press('KeyE');
    await s.getByText('Tür schließen').waitFor();
    await s.keyboard.down('KeyW');
    await s.waitForFunction(() => window.spiel.spieler.ort.x > 25.6, null, { timeout: 30000 });
    await s.keyboard.up('KeyW');
    console.log('  durch die Tür gegangen:', await wo(s));
  }],
  ['saal-nord', blickpunkt(33.2, 7.5, P, P, 0.05)],
  ['saal-sued', blickpunkt(33.2, -18.5, 0, 0, 0)],
  ['kueche', async (s) => {
    await stelle(s, 35.4, -20.9, P, P + 0.3, 0.12);
    await s.getByText('Essen aussuchen').waitFor();
  }],
  ['empore', blickpunkt(30, 12, 0, P - 0.4, 0.35, 4.5)],
  ['sitzen', async (s) => {
    await s.evaluate(() => {
      const { welt, spieler, kamera } = window.spiel;
      const i = welt.interaktionen.find((i) => i.handlung.art === 'sitzen' && i.x > 26 && i.z < 0 && i.handlung.platz.blick < 0.5);
      spieler.setzeHin(i.handlung.platz);
      kamera.gier = i.handlung.platz.blick + 2.4;
      kamera.nick = 0.2;
    });
    await s.waitForTimeout(900);
  }],
  ['muschelgang', blickpunkt(-14, -20.6, P / 2, P / 2, 0.06)],
  ['banner', blickpunkt(-8.4, -21.5, P, P, 0.05)],
  ['hof-turm', blickpunkt(-8, 4, P * 0.8, P * 0.8, -0.12)],
  ['hof-saal', blickpunkt(-12, 0, P / 2, P / 2, 0.12)],
  ['westterrasse', blickpunkt(-34, 3, -P / 2, -P / 2 + 0.35, 0.08)],
  ['klippenweg', blickpunkt(6, 44, 0, 0, 0.1)],
  ['blick-zurueck', blickpunkt(20, 117, P, P + 0.2, -0.12, 0)],
  ['strand', blickpunkt(55, 157, 0, 0.3, 0.1, 0)],
  ['wald', blickpunkt(-80, 60, 2, 2.4, 0.1, 20)],
  ['dorf', blickpunkt(80, 151, P * 0.9, P * 0.92, 0.1, -20)],
  ['steg', blickpunkt(88, 158, 0, 0.3, 0.12, -20)],
  ['huette', blickpunkt(-42, 45, -P / 2, -P / 2 - 0.1, 0.1, 3)],
  ['gehege', blickpunkt(-55.5, 54, -P / 2, -P / 2, 0.18, 3)],
  ['glashaus', blickpunkt(26, 25, 0.4, 0.45, 0.05)],
  ['hoehleneingang', blickpunkt(-24, 167, P, P + 0.15, 0.02, -20)],
  ...['turmhalle', 'sterne', 'pflanzen', 'bibliothek', 'kranken', 'kollegium', 'wohnflur', 'traenke', 'laden', 'huetteninnen'].map((id) => [`raum-${id}`, (s) => s.evaluate((id) => {
    const g = window.spiel;
    const k = g.bewohner.netz.knoten.get(id === 'huetteninnen' ? 'huette' : id);
    g.spieler.setze(k.x, k.z + (id === 'wohnflur' ? 1 : 2), Math.PI, 0.3);
    g.kamera.gier = Math.PI;
    g.kamera.nick = 0.2;
    g.wechsleRaum();
  }, id)]),
  ['gesicht', async (s) => {
    await stelle(s, 2, 12, 0.35, P + 0.35, 0.08);
    await s.evaluate(() => window.spiel.kamera.drehe(0, 0, -5));
  }, (s) => s.evaluate(() => window.spiel.kamera.drehe(0, 0, 5))],
  ['rennen', async (s) => {
    await stelle(s, 15, 7, P / 2, 0, 0.1);
    await s.keyboard.down('ShiftLeft');
    await s.keyboard.down('KeyD');
    await s.waitForTimeout(700);
  }, async (s) => { await s.keyboard.up('ShiftLeft'); await s.keyboard.up('KeyD'); }],
  ['schleichen', async (s) => {
    await stelle(s, 15, 7, P / 2, 0, 0.1);
    await s.keyboard.press('KeyC');
    await s.keyboard.down('KeyD');
    await s.waitForTimeout(700);
  }, (s) => s.keyboard.up('KeyD')],
  ['zauber', async (s) => {
    await stelle(s, -8, -20.5, P / 2, P * 0.9, 0.12);
    await s.keyboard.press('KeyQ');
    await s.waitForTimeout(300);
  }, (s) => s.keyboard.press('KeyQ')],
  ['pause', async (s) => { await s.keyboard.press('Escape'); await s.getByText('Weiterspielen').waitFor(); },
    async (s) => { await s.keyboard.press('Escape'); await s.waitForFunction(() => window.spiel.zustand === 'spiel'); }],
].filter(([name]) => filter.test(name));

const meldungen = new Set();
async function arbeite() {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const s = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  s.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text()) && meldungen.add(m.text()));
  s.on('pageerror', (e) => meldungen.add('ABSTURZ ' + e.message));
  await s.addInitScript(() => localStorage.setItem('morgenklipp.stand', JSON.stringify({ version: 2, name: 'Test', wg: 'glut', tag: 1, minute: 440 })));
  await s.goto(adresse);
  await s.waitForFunction(() => window.spiel);
  let laeuft = false;
  while (stationen.length) {
    const [name, vorher, nachher] = stationen.shift();
    try {
      if (name !== 'titel' && !laeuft) {
        await s.getByRole('button', { name: 'Fortsetzen' }).click();
        await s.waitForFunction(() => window.spiel.zustand === 'spiel');
        laeuft = true;
      }
      await vorher?.(s);
      await s.waitForTimeout(600);
      await s.screenshot({ path: `${ordner}/${name}.png` });
      const i = await s.evaluate(() => ({ ...window.spiel.bild.info.render }));
      console.log(name.padEnd(14), `${i.calls} Aufrufe, ${Math.round(i.triangles / 1000)}k Dreiecke`);
      await nachher?.(s);
    } catch (e) {
      meldungen.add(`FEHLGESCHLAGEN ${name}: ${e.message.split('\n')[0]}`);
    }
  }
  await browser.close();
}
await Promise.all([arbeite(), arbeite(), arbeite()]);
console.log(meldungen.size ? `Meldungen:\n${[...meldungen].join('\n')}` : 'Keine Fehler oder Warnungen');
process.exit(meldungen.size ? 1 : 0);
