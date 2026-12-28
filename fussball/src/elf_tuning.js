// ---------- Fußball elf gegen elf: alle Stellwerte an einem Ort ----------
// Einheiten: Meter, Sekunden, Bogenmaß. Spielerwerte laufen von 0 bis 1.
// Im Spiel änderbar: Pause, Entwickler. Dort auch speichern, laden und als Text kopieren.
const ELF_STANDARD = {
  spieler: {
    trab: 5.05, trabPlus: .5,          // Lauftempo ohne Sprint, Grundwert und Anteil durch den Wert Tempo
    sprint: 6.5, sprintPlus: 1.3,     // Sprinttempo
    beschl: 13, beschlPlus: 3,        // Antritt aus dem Stand
    antrittAbfall: .9, antrittKurve: 1.1, // zum Höchsttempo hin wird er schwächer (gemessen in FC Mobile)
    locker: .55,                      // Antritt der KI ohne Eile
    bremsen: 17,                      // Stehenbleiben
    wenden: 30,                       // Querbeschleunigung: bestimmt den Wendekreis (Radius = v² / wenden)
    kehrt: 2.05,                      // ab diesem Winkel wird erst gebremst, dann gedreht
    ballTempo: .95,                   // Tempo mit Ball
    ballWenden: .9,
    muedeTempo: .1,                   // so viel Tempo fehlt mit leerer Ausdauer
    sprintKosten: .0125, erholung: .0045, // Ausdauer je Sekunde (bei 3 Minuten je Halbzeit)
    radius: .36
  },
  ball: {
    radius: .11, schwerkraft: 9.81, luft: .0125, magnus: .4, drallVerlust: .35,
    rollFest: .8, rollTempo: .3,      // Bremsen am Boden: fest + Anteil am Tempo
    sprung: .58, sprungBremse: .84, pfosten: .68
  },
  dribbling: {
    reichweite: 1.25, verloren: 5, verlorenVorlage: 11,
    takt: .36, taktSprint: .5, taktEng: .24,        // Zeit zwischen zwei Ballkontakten
    vor: .48, vorSprint: .62, vorEng: .38,          // so weit liegt der Ball beim Kontakt vor dem Spieler
    hub: .24, hubSprint: .58,                       // so weit rollt er dazwischen zusätzlich voraus
    drehen: 15, drehenSprint: 9.5, fest: 26,        // wie schnell der Ball mit dem Stick herumkommt; fest: Führung am Fuß
    vorlage: 5.2, eng: .66
  },
  annahme: { reichweite: .82, hilfe: .28, fehler: .55, brust: 1.45, kopf: 2.55 },
  pass: {
    ankunft: 12, scharf: 16, steil: 9, ausholen: .07, ausholenHoch: .13,
    winkel: 2.5, weg: .8, gedeckt: .22, abseits: 1.1,  // Zielwahl: Gewicht von Stickrichtung, freiem Weg, Bewachung, Abseits
    streuung: .062, druck: .5, hilfe: 1                 // hilfe 0 bis 1: 0 spielt genau in Stickrichtung
  },
  schuss: {
    tempo: 18, tempoPlus: 10.5, ausholen: .12, ladezeit: .8,
    schlenzerTempo: .9, schlenzerDrall: 1.15, heberTempo: .62,
    powerAusholen: .42, powerTempo: 34,
    streuung: .1, ueberladen: 1.7, druck: .45, schwach: 1.4, balance: .5
  },
  zweikampf: {
    fuss: .64, passiv: .07, stehReich: 1.3, stehDauer: .3, stehPause: .34, stehErfolg: .5,
    hartReich: 1.8, hartDauer: .44, hartPause: .72, hartFoul: .5,
    graetschTempo: 9, graetschDauer: .62, graetschPause: .85, graetschReich: 1.35, graetschFoul: .62,
    gerangel: .38, wertGewicht: .55, taumeln: .42, trickErfolg: .72
  },
  torwart: {
    reaktion: .42, reaktionPlus: .15, schritt: 2.4, kurve: .35, sprungTempo: 3.5, sprungPlus: 1.0, sprungBeschl: 12,
    arm: .92, koerper: .4, fangen: 19, patzer: .035, raus: 13, lesen: .55
  },
  ki: {
    reaktion: .46, reaktionPlus: .33, passReaktion: 1,   // Verzögerung, mit der Verteidiger den Ballführenden sehen
    denken: .62, denkenPlus: .27,       // Pause zwischen zwei Entscheidungen am Ball
    rauschen: .5, rauschenPlus: .4,     // Zufall in den Entscheidungen
    pressen: 1.6, pressLinie: 52, pressLiniePlus: 10, pressTiefe: 30, pressPause: 48, gegenpress: 1.8, abstandWeit: 10.5, // ab wo, wie oft und wie nah angegriffen wird
    gemuetlich: .8, // Lauftempo ohne Ball und ohne Not; in FIFA gemessen 3,4 bis 3,9 m/s
    sichern: 5.2, blockAngriff: [[6, 9, 50], [30, 23, 60], [52, 40, 75], [70, 46, 88], [85, 41, 96], [99, 42, 99]], blockAbwehr: [[8, 5, 38], [21, 11, 48], [53, 31, 64], [75, 42, 78], [99, 55, 98]], // Ball, letzte Reihe, vorderste Reihe
    breite: 1.12, platzLassen: 10.5, breiteAbwehr: .82, laeufe: 1, laufPause: 6, kurz: 3, kurzDu: 4, laeufeDu: 2, laufPauseDu: 1.5, schussLust: 1.65
  },
  eingabe: {
    puffer: .2, pufferAnnahme: .75,     // Befehl vor der Ballannahme; länger, wenn der Ball schon zu dir unterwegs ist
    totzone: .14, voll: .42, stickWeg: 46, wischWeg: 24, halten: .24, doppelt: .3, passLaden: .55
  },
  kamera: { hoehe: 23.5, abstand: 97, blick: 11.6, schwenk: .66, mitQuer: .07, vor: 2.5, // gemessen in einem ganzen Spiel, REFERENZ.md
    folgen: 3, tornah: 0, wackeln: 1 },
  regeln: { halbzeit: 180, warten: 8, foul: 1, gelb: .32, abseits: 1 }
};
/** Gespeicherte Änderungen über die Standardwerte legen. Unbekannte Namen werden ignoriert */
function elfTuneMisch(ziel, von) { for (const g in ziel) for (const k in ziel[g]) { const v = von?.[g]?.[k]; if (typeof v === 'number' && isFinite(v)) ziel[g][k] = v } return ziel }
const elfTuneNeu = von => elfTuneMisch(JSON.parse(JSON.stringify(ELF_STANDARD)), von);
const ELF_TUNE = elfTuneNeu((() => { try { return JSON.parse(localStorage.getItem('elf11-werte2')) } catch { return null } })());
if (typeof module !== 'undefined') module.exports = { ELF_STANDARD, ELF_TUNE, elfTuneNeu, elfTuneMisch };
