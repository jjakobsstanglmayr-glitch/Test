// ---------- Fußball elf gegen elf: alle Stellwerte an einem Ort ----------
// Einheiten: Meter, Sekunden, Bogenmaß. Spielerwerte laufen von 0 bis 1.
// Im Spiel änderbar: Pause, Entwickler. Dort auch speichern, laden und als Text kopieren.
const ELF_STANDARD = {
  spieler: {
    trab: 5.5, trabPlus: .9,          // Lauftempo ohne Sprint, Grundwert und Anteil durch den Wert Tempo
    sprint: 7.6, sprintPlus: 2.0,     // Sprinttempo
    beschl: 14, beschlPlus: 5,        // Antritt
    bremsen: 21,                      // Stehenbleiben
    wenden: 30,                       // Querbeschleunigung: bestimmt den Wendekreis (Radius = v² / wenden)
    kehrt: 2.05,                      // ab diesem Winkel wird erst gebremst, dann gedreht
    ballTempo: .93,                   // Tempo mit Ball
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
    reichweite: 1.0, reichweiteSprint: 1.45,
    takt: .34, taktSprint: .56, taktEng: .2,       // Zeit zwischen zwei Ballkontakten
    vor: .5, vorSprint: .74, vorEng: .38, bremse: 13, // so weit liegt der Ball beim nächsten Kontakt vor dem Spieler
    verloren: 3.4, verlorenVorlage: 9,
    vorlage: 5.2, eng: .62, sofort: .1              // sofort: kürzester Abstand zweier Kontakte bei Richtungswechsel
  },
  annahme: { reichweite: .82, hilfe: .28, fehler: .85, brust: 1.45, kopf: 2.55 },
  pass: {
    ankunft: 11, scharf: 15, steil: 6.8, ausholen: .07, ausholenHoch: .13,
    winkel: 2.5, weg: .8, gedeckt: .22, abseits: 1.1,  // Zielwahl: Gewicht von Stickrichtung, freiem Weg, Bewachung, Abseits
    streuung: .062, druck: .5, hilfe: 1                 // hilfe 0 bis 1: 0 spielt genau in Stickrichtung
  },
  schuss: {
    tempo: 17.5, tempoPlus: 11, ausholen: .12, ladezeit: .8,
    schlenzerTempo: .84, schlenzerDrall: .62, heberTempo: .62,
    powerAusholen: .52, powerTempo: 35,
    streuung: .1, ueberladen: 1.7, druck: .45, schwach: 1.4, balance: .5
  },
  zweikampf: {
    fuss: .64, passiv: .1, stehReich: 1.3, stehDauer: .3, stehPause: .34, stehErfolg: .42,
    hartReich: 1.8, hartDauer: .44, hartPause: .72, hartFoul: .5,
    graetschTempo: 9.6, graetschDauer: .62, graetschPause: .85, graetschReich: 1.35, graetschFoul: .62,
    wertGewicht: .55, taumeln: .42, trickErfolg: .72
  },
  torwart: {
    reaktion: .3, reaktionPlus: .15, sprungTempo: 4.5, sprungPlus: 1.25, sprungBeschl: 15,
    arm: .98, koerper: .4, fangen: 19, patzer: .035, raus: 13, lesen: .55
  },
  ki: {
    reaktion: .46, reaktionPlus: .33, passReaktion: .8,   // Verzögerung, mit der Verteidiger den Ballführenden sehen
    denken: .52, denkenPlus: .27,       // Pause zwischen zwei Entscheidungen am Ball
    rauschen: .5, rauschenPlus: .4,     // Zufall in den Entscheidungen
    pressen: 1.35, sichern: 5.2, ketteTiefe: .58, breite: 1, laeufe: 2, laufPause: 2.4, schussLust: 1.65
  },
  eingabe: {
    puffer: .2, pufferAnnahme: .75,     // Befehl vor der Ballannahme; länger, wenn der Ball schon zu dir unterwegs ist
    totzone: .14, stickWeg: 46, wischWeg: 24, halten: .24, doppelt: .3, passLaden: .55
  },
  kamera: { hoehe: 17.5, abstand: 30, blick: 27, vor: 5.5, folgen: 3.4, tornah: .16, wackeln: 1 },
  regeln: { halbzeit: 180, warten: 8, foul: 1, gelb: .32, abseits: 1 }
};
/** Gespeicherte Änderungen über die Standardwerte legen. Unbekannte Namen werden ignoriert */
function elfTuneMisch(ziel, von) { for (const g in ziel) for (const k in ziel[g]) { const v = von?.[g]?.[k]; if (typeof v === 'number' && isFinite(v)) ziel[g][k] = v } return ziel }
const elfTuneNeu = von => elfTuneMisch(JSON.parse(JSON.stringify(ELF_STANDARD)), von);
const ELF_TUNE = elfTuneNeu((() => { try { return JSON.parse(localStorage.getItem('elf11-werte')) } catch { return null } })());
if (typeof module !== 'undefined') module.exports = { ELF_STANDARD, ELF_TUNE, elfTuneNeu, elfTuneMisch };
