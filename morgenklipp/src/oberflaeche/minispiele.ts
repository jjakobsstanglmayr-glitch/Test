import { FAECHER, type Fach } from '../daten/zeitplan';
import type { Klang } from '../kern/klang';
import { beiDruck, el, knopf, sterne } from './dom';
import type { Fenster } from './fenster';

type Ergebnis = 0 | 1 | 2 | 3;
const note = (anteil: number): Ergebnis => (anteil >= 0.88 ? 3 : anteil >= 0.65 ? 2 : anteil >= 0.4 ? 1 : 0);
const mischen = <T,>(l: T[]): T[] => l.map((w) => [Math.random(), w] as const).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
const FARBEN = ['#ffcf7a', '#8ff0dc', '#c79bff', '#ff9ecb'];

/** Jedes Minispiel füllt eine Fläche und meldet einen Anteil von 0 bis 1. `ende` räumt auf. */
type Minispiel = (flaeche: HTMLElement, status: HTMLElement, fertig: (anteil: number) => void, klang: Klang) => () => void;

export function spieleFach(f: Fenster, fach: Fach, klang: Klang, titel?: string): Promise<Ergebnis | undefined> {
  return new Promise((loese) => {
    const d = FAECHER[fach];
    const k = el('div', 'minispiel');
    const status = el('div', 'status');
    const flaeche = el('div', `flaeche ${fach}`);
    const start = el('div', 'start');
    let ende = () => {};
    let ergebnis: Ergebnis | undefined;
    start.append(el('p', '', d.erklaerung), knopf('Beginnen', () => {
      klang.leise = true;
      flaeche.replaceChildren();
      ende = SPIELE[fach](flaeche, status, (anteil) => {
        ende();
        ende = () => {};
        ergebnis = note(anteil);
        klang.leise = false;
        if (ergebnis) klang.gut();
        else klang.schlecht();
        const e = el('div', 'start');
        const s = el('div', 'grossesterne', sterne(ergebnis));
        s.setAttribute('aria-label', `${ergebnis} von 3 Sternen`);
        e.append(s, el('p', '', ['Das wird noch. Jeder fängt mal an.', 'Ein solider Anfang!', 'Sehr gut gemacht!', 'Meisterhaft! Die Klasse applaudiert.'][ergebnis]), knopf('Weiter', () => f.schliesse()));
        flaeche.replaceChildren(e);
      }, klang);
    }));
    flaeche.append(start);
    k.append(status, flaeche);
    f.zeige(k, { titel: titel ?? d.name, klasse: 'spiel', beiZu: () => {
      ende();
      klang.leise = false;
      loese(ergebnis);
    } });
  });
}

/** Klanglehre: fallende Töne auf vier Bahnen, Tasten D F J K oder tippen. */
const rhythmus: Minispiel = (flaeche, status, fertig, klang) => {
  const c = el('canvas');
  flaeche.append(c);
  const leiter = [60, 64, 67, 72];
  const tasten = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
  const noten: { bahn: number; zeit: number; weg?: 'gut' | 'verpasst' }[] = [];
  let t = 1.8;
  for (let i = 0; i < 34; i++) {
    const bahn = Math.floor(Math.random() * 4);
    noten.push({ bahn, zeit: t });
    if (i > 14 && i % 7 === 0) noten.push({ bahn: (bahn + 2) % 4, zeit: t });
    t += i % 4 === 3 ? 0.36 : i > 20 ? 0.46 : 0.58;
  }
  const beginn = performance.now();
  const blitz = [0, 0, 0, 0];
  let punkte = 0;
  let serie = 0;
  let lauf = 0;
  const jetzt = () => (performance.now() - beginn) / 1000;
  const schlage = (bahn: number) => {
    klang.note(leiter[bahn], 0.2, 0.8);
    blitz[bahn] = 1;
    const z = jetzt();
    const n = noten.filter((x) => !x.weg && x.bahn === bahn && Math.abs(x.zeit - z) < 0.2).sort((a, b) => Math.abs(a.zeit - z) - Math.abs(b.zeit - z))[0];
    if (n) {
      n.weg = 'gut';
      punkte += Math.abs(n.zeit - z) < 0.1 ? 1 : 0.7;
      serie++;
    } else {
      punkte = Math.max(0, punkte - 0.3);
      serie = 0;
    }
  };
  const taste = (e: KeyboardEvent) => {
    const i = tasten.indexOf(e.code);
    if (i >= 0 && !e.repeat) schlage(i);
  };
  addEventListener('keydown', taste);
  c.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  c.addEventListener('pointerdown', (e) => {
    const r = c.getBoundingClientRect();
    schlage(Math.min(3, Math.floor(((e.clientX - r.left) / r.width) * 4)));
  });
  const male = () => {
    const w = (c.width = c.clientWidth * devicePixelRatio);
    const h = (c.height = c.clientHeight * devicePixelRatio);
    const g = c.getContext('2d')!;
    const z = jetzt();
    const linie = h * 0.82;
    const b = w / 4;
    for (let i = 0; i < 4; i++) {
      g.fillStyle = `rgba(255,255,255,${0.04 + blitz[i] * 0.16})`;
      g.fillRect(i * b + 2, 0, b - 4, h);
      blitz[i] *= 0.88;
      g.fillStyle = FARBEN[i];
      g.globalAlpha = 0.9;
      g.fillRect(i * b + 6, linie - 3, b - 12, 6);
      g.globalAlpha = 0.7;
      g.font = `600 ${h * 0.045}px sans-serif`;
      g.textAlign = 'center';
      g.fillText('DFJK'[i], (i + 0.5) * b, h * 0.95);
      g.globalAlpha = 1;
    }
    for (const n of noten) {
      if (!n.weg && z - n.zeit > 0.2) {
        n.weg = 'verpasst';
        serie = 0;
      }
      const y = linie - ((n.zeit - z) / 1.6) * linie;
      if (n.weg === 'gut' || y < -30 || y > h) continue;
      g.fillStyle = n.weg ? 'rgba(160,150,170,.4)' : FARBEN[n.bahn];
      const r = Math.min(b * 0.3, h * 0.045);
      g.beginPath();
      g.moveTo((n.bahn + 0.5) * b, y - r * 1.4);
      g.lineTo((n.bahn + 0.5) * b + r, y);
      g.lineTo((n.bahn + 0.5) * b, y + r * 1.4);
      g.lineTo((n.bahn + 0.5) * b - r, y);
      g.fill();
    }
    status.textContent = `Treffer ${noten.filter((n) => n.weg === 'gut').length} von ${noten.length}${serie > 4 ? `, Serie ${serie}` : ''}`;
    if (z > t + 0.8) {
      fertig(punkte / noten.length);
      return;
    }
    lauf = requestAnimationFrame(male);
  };
  lauf = requestAnimationFrame(male);
  return () => {
    cancelAnimationFrame(lauf);
    removeEventListener('keydown', taste);
  };
};

/** Trankkunst: Rezept in Reihenfolge, dabei die Hitze halten. */
const traenke: Minispiel = (flaeche, status, fertig, klang) => {
  const zutaten = [['Mondbeere', '#a77bff'], ['Silberminze', '#bfe8d8'], ['Glutpfeffer', '#ff7a4a'], ['Nebelmilch', '#e8eef8'], ['Goldstaub', '#ffcf7a'], ['Algengeist', '#5fae8a']];
  const rezept: number[] = [];
  while (rezept.length < 9) {
    const n = Math.floor(Math.random() * 7);
    if (n !== rezept.at(-1)) rezept.push(n);
  }
  const wort = (i: number) => (i === 6 ? 'Umrühren' : zutaten[i][0]);
  let dran = 0;
  let fehler = 0;
  let hitze = 0.5;
  let heizt = false;
  let gutzeit = 0;
  let zeit = 0;
  const kessel = el('div', 'kessel');
  const fluessig = el('div', 'fluessig');
  kessel.append(fluessig);
  const zettel = el('ol', 'rezept');
  rezept.forEach((r) => zettel.append(el('li', '', wort(r))));
  const skala = el('div', 'hitze');
  const zeiger = el('i');
  skala.append(el('span'), zeiger);
  const blasebalg = knopf('Blasebalg halten', () => {}, 'zart');
  beiDruck(blasebalg, () => { heizt = true; });
  const los = () => { heizt = false; };
  addEventListener('pointerup', los);
  addEventListener('pointercancel', los);
  const leer = (e: KeyboardEvent) => {
    if (e.code !== 'Space') return;
    e.preventDefault();
    heizt = e.type === 'keydown';
  };
  addEventListener('keydown', leer);
  addEventListener('keyup', leer);
  const reihe = el('div', 'zutaten');
  for (const i of mischen([0, 1, 2, 3, 4, 5, 6])) {
    const b = knopf(wort(i), () => {
      if (i === rezept[dran]) {
        zettel.children[dran].className = 'da';
        dran++;
        klang.note(60 + dran * 2, 0.2, 0.6);
        if (i < 6) fluessig.style.background = zutaten[i][1];
        kessel.classList.remove('puff');
        void kessel.offsetWidth;
        kessel.classList.add('puff');
      } else {
        fehler++;
        klang.schlecht();
      }
      if (dran === rezept.length) fertig(Math.max(0, (1 - fehler * 0.14) * (0.45 + 0.55 * (gutzeit / Math.max(zeit, 0.1))) - Math.max(0, zeit - 40) * 0.01));
    });
    if (i < 6) b.style.borderColor = zutaten[i][1];
    reihe.append(b);
  }
  flaeche.append(zettel, kessel, skala, blasebalg, reihe);
  let zuletzt = performance.now();
  const uhr = setInterval(() => {
    const dt = (performance.now() - zuletzt) / 1000;
    zuletzt = performance.now();
    zeit += dt;
    hitze = Math.max(0, Math.min(1, hitze + (heizt ? 0.32 : -0.13) * dt));
    const gut = hitze > 0.4 && hitze < 0.75;
    if (gut) gutzeit += dt;
    zeiger.style.left = `${hitze * 100}%`;
    skala.classList.toggle('schlecht', !gut);
    status.textContent = `Schritt ${Math.min(dran + 1, rezept.length)} von ${rezept.length}, Fehler ${fehler}${gut ? '' : hitze <= 0.4 ? ', zu kalt!' : ', zu heiß!'}`;
  }, 50);
  return () => {
    clearInterval(uhr);
    removeEventListener('pointerup', los);
    removeEventListener('pointercancel', los);
    removeEventListener('keydown', leer);
    removeEventListener('keyup', leer);
  };
};

/** Runenkunde: Folge anhören und wiederholen. */
const runen: Minispiel = (flaeche, status, fertig, klang) => {
  const zeichen = ['M20 4V36M20 12L32 6M20 20L32 14', 'M8 34L20 6L32 34M13 24H27', 'M20 4L34 20L20 36L6 20Z', 'M10 5V35M10 5L30 20L10 35', 'M6 8L34 32M34 8L6 32M20 4V36', 'M8 6H32M20 6V34M12 34H28'];
  const toene = [60, 62, 64, 67, 69, 72];
  const folge: number[] = [];
  let runde = 0;
  let stelle = 0;
  let leben = 2;
  let sperre = true;
  let tot = false;
  const uhren: ReturnType<typeof setTimeout>[] = [];
  const warte = (tu: () => void, ms: number) => uhren.push(setTimeout(() => !tot && tu(), ms));
  const knoepfe = zeichen.map((z, i) => {
    const b = knopf('', () => {
      if (sperre) return;
      leuchte(i);
      if (folge[stelle] === i) {
        stelle++;
        if (stelle === folge.length) {
          runde++;
          sperre = true;
          if (runde === 6) warte(() => fertig(1), 500);
          else warte(zeige, 800);
        }
      } else {
        leben--;
        klang.schlecht();
        sperre = true;
        if (leben < 0) warte(() => fertig(runde / 6), 500);
        else warte(() => spieleVor(), 900);
      }
      melde();
    });
    b.setAttribute('aria-label', `Rune ${i + 1}`);
    b.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${z}"/></svg>`;
    b.style.setProperty('--f', FARBEN[i % 4]);
    flaeche.append(b);
    return b;
  });
  const leuchte = (i: number) => {
    klang.note(toene[i], 0.22, 0.9);
    knoepfe[i].classList.add('an');
    warte(() => knoepfe[i].classList.remove('an'), 330);
  };
  const melde = () => { status.textContent = `Runde ${Math.min(runde + 1, 6)} von 6, ${sperre ? 'zuhören' : 'jetzt du'}, ${Math.max(0, leben)} Patzer frei`; };
  const spieleVor = () => {
    stelle = 0;
    sperre = true;
    melde();
    folge.forEach((r, i) => warte(() => leuchte(r), 350 + i * 560));
    warte(() => {
      sperre = false;
      melde();
    }, 350 + folge.length * 560);
  };
  const zeige = () => {
    while (folge.length < runde + 3) folge.push(Math.floor(Math.random() * 6));
    spieleVor();
  };
  zeige();
  return () => {
    tot = true;
    uhren.forEach(clearTimeout);
  };
};

/** Sternkunde: gezeigtes Sternbild aus dem Gedächtnis verbinden. */
const sternbilder: Minispiel = (flaeche, status, fertig, klang) => {
  const bilder: [string, [number, number][]][] = [
    ['Die Stimmgabel', [[50, 90], [50, 58], [30, 45], [30, 14], [50, 58], [70, 45], [70, 14]]],
    ['Die Offene Tür', [[24, 88], [24, 16], [58, 10], [58, 82], [24, 88], [80, 70], [80, 22], [58, 10]]],
    ['Das Nebelkalb', [[14, 80], [22, 50], [56, 46], [62, 80], [56, 46], [76, 24], [90, 32]]],
    ['Der Schlafende Wal', [[8, 52], [26, 30], [58, 26], [82, 48], [94, 26], [82, 48], [60, 68], [28, 66], [8, 52]]],
    ['Der Kessel', [[16, 34], [84, 34], [76, 74], [50, 86], [24, 74], [16, 34], [50, 14], [84, 34]]],
  ];
  const auswahl = mischen(bilder).slice(0, 3);
  let runde = 0;
  let stelle = 0;
  let fehler = 0;
  let gesamt = 0;
  let zeigt = true;
  let uhr: ReturnType<typeof setTimeout>;
  let lauf = 0;
  let falsch = 0;
  const c = el('canvas');
  flaeche.append(c);
  let stoer: [number, number][] = [];
  const beginne = () => {
    zeigt = true;
    stelle = 0;
    stoer = Array.from({ length: 9 }, (): [number, number] => [5 + Math.random() * 90, 5 + Math.random() * 90]).filter(([x, y]) => auswahl[runde][1].every(([a, b]) => Math.hypot(a - x, b - y) > 13));
    uhr = setTimeout(() => { zeigt = false; }, 3800);
  };
  const ort = (p: [number, number], w: number, h: number): [number, number] => {
    const g = Math.min(w, h);
    return [(w - g) / 2 + (p[0] / 100) * g, (h - g) / 2 + (p[1] / 100) * g];
  };
  c.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  c.addEventListener('pointerdown', (e) => {
    if (zeigt) return;
    const r = c.getBoundingClientRect();
    const [x, y] = [e.clientX - r.left, e.clientY - r.top];
    const punkte = auswahl[runde][1];
    const treffer = [...punkte, ...stoer].map((p) => ({ p, d: Math.hypot(ort(p, r.width, r.height)[0] - x, ort(p, r.width, r.height)[1] - y) })).sort((a, b) => a.d - b.d)[0];
    if (treffer.d > 34) return;
    const soll = punkte[stelle];
    if (treffer.p[0] === soll[0] && treffer.p[1] === soll[1]) {
      stelle++;
      klang.note(64 + stelle * 2, 0.18, 1);
      if (stelle === punkte.length) {
        gesamt += punkte.length;
        zeigt = true;
        uhr = setTimeout(() => {
          runde++;
          if (runde === 3) fertig(Math.max(0, 1 - fehler / (gesamt * 0.55)));
          else beginne();
        }, 1100);
      }
    } else {
      fehler++;
      falsch = 1;
      klang.schlecht();
    }
  });
  const male = () => {
    lauf = requestAnimationFrame(male);
    if (runde > 2) return;
    const w = c.clientWidth;
    const h = c.clientHeight;
    c.width = w * devicePixelRatio;
    c.height = h * devicePixelRatio;
    const g = c.getContext('2d')!;
    g.scale(devicePixelRatio, devicePixelRatio);
    const [name, punkte] = auswahl[runde];
    const bis = zeigt ? punkte.length : stelle;
    g.strokeStyle = zeigt ? 'rgba(143,240,220,.8)' : '#ffcf7a';
    g.lineWidth = 2.5;
    g.beginPath();
    punkte.slice(0, bis).forEach((p, i) => (i ? g.lineTo(...ort(p, w, h)) : g.moveTo(...ort(p, w, h))));
    g.stroke();
    falsch *= 0.92;
    for (const p of [...stoer, ...punkte]) {
      const [x, y] = ort(p, w, h);
      const echt = punkte.includes(p);
      g.fillStyle = falsch > 0.1 ? '#ff9a8a' : echt && punkte.indexOf(p) < bis ? '#ffcf7a' : '#e6e8ff';
      g.beginPath();
      g.arc(x, y, 6 + Math.sin(performance.now() / 400 + p[0]) * 1.2, 0, 7);
      g.fill();
    }
    if (zeigt) {
      g.fillStyle = '#ffcf7a';
      g.font = '600 15px sans-serif';
      punkte.forEach((p, i) => {
        const [x, y] = ort(p, w, h);
        if (punkte.findIndex((q) => q[0] === p[0] && q[1] === p[1]) === i) g.fillText(String(i + 1), x + 10, y - 8);
      });
    }
    status.textContent = `${name} (${runde + 1} von 3): ${zeigt ? 'einprägen' : `Stern ${stelle + 1} von ${punkte.length}`}, Fehler ${fehler}`;
  };
  beginne();
  male();
  return () => {
    clearTimeout(uhr);
    cancelAnimationFrame(lauf);
  };
};

/** Pflanzenkunde: Bedürfnisse erkennen und rechtzeitig erfüllen. */
const pflanzen: Minispiel = (flaeche, status, fertig, klang) => {
  const mittel = [['Wasser', '#6fb8ff'], ['Licht', '#ffcf7a'], ['Gesang', '#ff9ecb']];
  let gewaehlt = 0;
  let zeit = 40;
  const werkzeug = el('div', 'werkzeug');
  const wk = mittel.map(([n, f], i) => {
    const b = knopf(`${i + 1} ${n}`, () => waehle(i));
    b.style.setProperty('--f', f);
    werkzeug.append(b);
    return b;
  });
  const waehle = (i: number) => {
    gewaehlt = i;
    wk.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  };
  waehle(0);
  const beet = el('div', 'topfreihe');
  const toepfe = Array.from({ length: 6 }, (_, i) => {
    const b = knopf('', () => pflege(i), 'topf');
    const wunsch = el('span', 'wunsch');
    const pflanze = el('span', 'spross');
    const balken = el('span', 'balken');
    balken.append(el('i'));
    b.append(wunsch, pflanze, balken);
    beet.append(b);
    return { b, wunsch, pflanze, balken: balken.firstElementChild as HTMLElement, braucht: -1, rest: 1, kraft: 0.6, warte: 0.5 + i * 0.9 };
  });
  const pflege = (i: number) => {
    const t = toepfe[i];
    if (t.braucht < 0) {
      t.kraft = Math.max(0, t.kraft - 0.06);
      return;
    }
    if (t.braucht === gewaehlt) {
      t.kraft = Math.min(1, t.kraft + 0.17);
      klang.note(67 + i * 2, 0.18, 0.7);
      t.braucht = -1;
      t.warte = 1 + Math.random() * 2.2;
    } else {
      t.kraft = Math.max(0, t.kraft - 0.14);
      klang.schlecht();
    }
  };
  const taste = (e: KeyboardEvent) => {
    const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
    if (n >= 0) waehle(n);
  };
  addEventListener('keydown', taste);
  flaeche.append(beet, werkzeug);
  let zuletzt = performance.now();
  const uhr = setInterval(() => {
    const dt = (performance.now() - zuletzt) / 1000;
    zuletzt = performance.now();
    zeit -= dt;
    toepfe.forEach((t, i) => {
      if (t.braucht < 0) {
        t.warte -= dt;
        if (t.warte < 0) {
          t.braucht = Math.floor(Math.random() * 3);
          t.rest = 1;
        }
      } else {
        t.rest -= dt / (zeit > 20 ? 5.5 : 4);
        if (t.rest <= 0) {
          t.kraft = Math.max(0, t.kraft - 0.18);
          t.braucht = -1;
          t.warte = 1;
        }
      }
      const da = t.braucht >= 0;
      t.wunsch.textContent = da ? mittel[t.braucht][0] : '';
      t.wunsch.style.background = da ? mittel[t.braucht][1] : 'transparent';
      t.balken.style.width = `${da ? t.rest * 100 : 0}%`;
      t.pflanze.style.setProperty('--k', String(0.35 + t.kraft * 0.75));
      t.pflanze.style.setProperty('--f', t.kraft > 0.3 ? FARBEN[i % 4] : '#8a7a66');
      t.b.setAttribute('aria-label', `Topf ${i + 1}${da ? `, braucht ${mittel[t.braucht][0]}` : ''}`);
    });
    const mitte = toepfe.reduce((s, t) => s + t.kraft, 0) / 6;
    status.textContent = `Noch ${Math.max(0, Math.ceil(zeit))} Sekunden, Beetgesundheit ${Math.round(mitte * 100)} %`;
    if (zeit <= 0) fertig(mitte);
  }, 60);
  return () => {
    clearInterval(uhr);
    removeEventListener('keydown', taste);
  };
};

const SPIELE: Record<Fach, Minispiel> = { klang: rhythmus, traenke, runen, sterne: sternbilder, pflanzen };
