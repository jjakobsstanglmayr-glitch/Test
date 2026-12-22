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
  ['start', async (s) => {
    const vorher = await wo(s);
    await s.keyboard.down('KeyS');
    await s.waitForTimeout(1200);
    await s.keyboard.up('KeyS');
    console.log(`  gegangen: ${vorher} -> ${await wo(s)}, gier ${await s.evaluate(() => window.spiel.kamera.gier)}`);
  }],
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
    await s.getByText('Klangküche ansehen').waitFor();
    await s.keyboard.press('KeyE');
    await s.getByText('Mondbeerkuchen').waitFor();
  }, (s) => s.keyboard.press('KeyE')],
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
    await s.getByText('Ein Ton wird hell').waitFor();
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
  await s.goto(adresse);
  await s.waitForFunction(() => window.spiel);
  let laeuft = false;
  while (stationen.length) {
    const [name, vorher, nachher] = stationen.shift();
    try {
      if (name !== 'titel' && !laeuft) {
        await s.getByRole('button', { name: 'Spiel beginnen' }).click();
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
