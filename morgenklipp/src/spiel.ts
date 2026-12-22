import * as THREE from 'three';
import type { Optionen } from './daten/optionen';
import { ortBei, START, type Ort } from './daten/orte';
import { MELDUNGEN } from './daten/texte';
import { ZAUBER } from './daten/zauber';
import { Animation } from './figur/animation';
import { STANDARDAUSSEHEN } from './figur/aussehen';
import { baueFigur } from './figur/modell';
import { Spieler } from './figur/spieler';
import { Verfolgerkamera } from './kamera';
import { Eingabe } from './kern/eingabe';
import { ladeOptionen, speichereOptionen } from './kern/speicher';
import { naehere } from './kern/zufall';
import { Oberflaeche } from './oberflaeche/oberflaeche';
import { TouchSteuerung } from './oberflaeche/touch';
import type { Interaktion } from './welt/bauplatz';
import { Himmel } from './welt/himmel';
import { INNENLICHT } from './welt/material';
import { Welt } from './welt/welt';

type Zustand = 'titel' | 'spiel' | 'pause';

export class Spiel {
  zustand: Zustand = 'titel';
  readonly welt = new Welt();
  readonly spieler = new Spieler(this.welt, START.x, START.z, START.blick);
  readonly kamera = new Verfolgerkamera(this.welt, START.blick);
  readonly bild: THREE.WebGLRenderer;
  private szene = new THREE.Scene();
  private himmel = new Himmel(this.szene);
  private figur = baueFigur(STANDARDAUSSEHEN);
  private animation = new Animation(this.figur);
  private eingabe: Eingabe;
  private oberflaeche: Oberflaeche;
  private touch: TouchSteuerung;
  private touchZuletzt?: boolean;
  private bildnummer = 0;
  private optionen: Optionen = ladeOptionen();
  private ort?: Ort;
  private tafelOffen = false;
  private zeit = 0;
  private zaubert = 0;
  private letzte = 0;
  private titelwinkel = 0;
  private aufloesung = 1;
  private messung = { bilder: 0, seit: 0, langsam: 0, davor: 0, senkt: true };

  constructor(flaeche: HTMLCanvasElement, wurzel: HTMLElement) {
    this.bild = new THREE.WebGLRenderer({ canvas: flaeche, antialias: true, powerPreference: 'high-performance' });
    this.bild.toneMapping = THREE.ACESFilmicToneMapping;
    this.bild.toneMappingExposure = 0.92;
    this.bild.shadowMap.type = THREE.PCFShadowMap;
    this.eingabe = new Eingabe(flaeche);
    this.oberflaeche = new Oberflaeche(wurzel, this.optionen);
    this.touch = new TouchSteuerung(flaeche, wurzel, this.eingabe);
    this.oberflaeche.beiHandeln = () => this.eingabe.druecke('handeln');
    this.szene.add(this.himmel.gruppe, this.welt.gruppe, this.figur.wurzel);

    this.eingabe.beiFreigabe = () => this.pausiere();
    this.oberflaeche.beiStart = () => this.starte();
    this.oberflaeche.beiTafelZu = () => this.schliesseTafel();
    this.oberflaeche.beiOption = (o) => {
      speichereOptionen(o);
      this.wendeOptionenAn();
    };
    addEventListener('resize', () => this.passeGroesseAn());
    document.addEventListener('visibilitychange', () => document.hidden && this.pausiere());
    this.wendeOptionenAn();
    this.oberflaeche.zeigeMenue(true);
    this.bild.setAnimationLoop((t) => this.schleife(t));
  }

  starte(): void {
    if (this.zustand === 'spiel') return;
    const erstes = this.zustand === 'titel';
    this.zustand = 'spiel';
    this.eingabe.loslassen();
    this.touch.zeige(true);
    this.oberflaeche.zeigeMenue(false);
    (document.activeElement as HTMLElement | null)?.blur();
    this.eingabe.fangeMaus();
    if (erstes) {
      this.ort = undefined;
      this.folge(0, true);
    }
  }

  pausiere(): void {
    if (this.zustand !== 'spiel') return;
    this.zustand = 'pause';
    this.eingabe.gibMausFrei();
    this.eingabe.loslassen();
    this.touch.zeige(false);
    this.oberflaeche.zeigeHinweis(undefined, '');
    this.oberflaeche.zeigeMenue(true, true);
  }

  private wechsleGeraet(): void {
    const an = this.eingabe.touchAktiv;
    this.touchZuletzt = an;
    this.oberflaeche.setzeTouch(an);
    this.bild.shadowMap.autoUpdate = !an;
    this.himmel.setzeSchattenfeinheit(an ? 1024 : 2048);
    this.wendeOptionenAn();
  }

  private wendeOptionenAn(): void {
    const o = this.optionen;
    this.eingabe.mausTempo = o.mausTempo;
    this.eingabe.mausUmkehren = o.mausUmkehren;
    this.bild.shadowMap.enabled = o.schatten;
    this.himmel.sonne.castShadow = o.schatten;
    const dichte = Math.min(devicePixelRatio, 2);
    this.aufloesung = o.aufloesung === 'niedrig' ? 0.7 : o.aufloesung === 'hoch' ? dichte : Math.min(dichte, this.eingabe.touchAktiv ? 1.25 : 1.5);
    Object.assign(this.messung, { langsam: 0, davor: 0, senkt: true });
    if (!o.leistungsanzeige) this.oberflaeche.zeigeLeistung(undefined);
    this.passeGroesseAn();
  }

  private passeGroesseAn(): void {
    this.bild.setPixelRatio(this.aufloesung);
    this.bild.setSize(innerWidth, innerHeight, false);
    const k = this.kamera.objekt;
    k.aspect = innerWidth / Math.max(1, innerHeight);
    // Im Hochformat weiter öffnen, damit man seitlich genug sieht
    const seitlich = (Math.atan(Math.tan((42 * Math.PI) / 360) / k.aspect) * 360) / Math.PI;
    k.fov = Math.min(80, Math.max(60, seitlich));
    k.updateProjectionMatrix();
  }

  private schleife(jetzt: number): void {
    const echt = (jetzt - this.letzte) / 1000;
    const dt = Math.min(0.1, Math.max(0, echt));
    this.letzte = jetzt;
    this.eingabe.aktualisiere(dt);
    if (this.eingabe.touchAktiv !== this.touchZuletzt) this.wechsleGeraet();
    if (this.zustand === 'titel') {
      if (this.eingabe.nimm('springen') && this.eingabe.gamepadAktiv) this.starte();
      this.titelbild(dt);
    } else if (this.zustand === 'pause') {
      if (this.eingabe.nimm('pause')) this.starte();
    } else {
      this.spiele(dt);
    }
    if (this.eingabe.nimm('leistung')) {
      this.optionen.leistungsanzeige = !this.optionen.leistungsanzeige;
      this.oberflaeche.setzeLeistungsHaken(this.optionen.leistungsanzeige);
      speichereOptionen(this.optionen);
      if (!this.optionen.leistungsanzeige) this.oberflaeche.zeigeLeistung(undefined);
    }
    this.eingabe.bildEnde();

    if (this.zustand !== 'pause') {
      this.zeit += dt;
      const k = this.kamera.objekt.position;
      this.himmel.aktualisiere(dt, this.zustand === 'titel' ? TITELMITTE : this.spieler.ort, k);
      this.welt.aktualisiere(dt, this.spieler.ort, k);
    }
    // Vor dem Zeichnen, denn eine neue Auflösung leert das Bild.
    this.messe(echt);
    // Auf Handys genügt ein neuer Schatten in jedem zweiten Bild.
    if (this.bildnummer++ % 2 === 0) this.bild.shadowMap.needsUpdate = true;
    this.bild.render(this.szene, this.kamera.objekt);
  }

  private titelbild(dt: number): void {
    this.titelwinkel += dt * 0.012;
    const w = 0.98 + Math.sin(this.titelwinkel) * 0.12;
    const k = this.kamera.objekt;
    k.position.set(TITELMITTE.x + Math.cos(w) * 104, 34, TITELMITTE.z + Math.sin(w) * 104);
    // Blick neben die Akademie, damit sie rechts vom Menü steht
    const quer = Math.max(0, Math.min(1, k.aspect - 0.9)) * 30;
    k.lookAt(TITELMITTE.x - Math.sin(w) * quer, 24, TITELMITTE.z + Math.cos(w) * quer);
    this.zeigeFigur(dt);
  }

  private spiele(dt: number): void {
    const e = this.eingabe;
    if (e.nimm('pause')) {
      this.pausiere();
      return;
    }
    this.kamera.drehe(e.blick.x, e.blick.y, e.zoom);
    if (e.nimm('schleichen') && this.spieler.haltung !== 'sitzen') this.spieler.schleicht = !this.spieler.schleicht;

    const v = this.kamera.vorn;
    const frei = this.tafelOffen ? 0 : 1;
    const angespuelt = this.spieler.aktualisiere(dt, {
      x: (v.x * e.bewegung.y - v.z * e.bewegung.x) * frei,
      z: (v.z * e.bewegung.y + v.x * e.bewegung.x) * frei,
      rennen: e.rennen && !this.spieler.schleicht,
      springen: !this.tafelOffen && e.nimm('springen'),
    });
    if (angespuelt) {
      this.oberflaeche.blendeKurz();
      this.oberflaeche.zeigeMeldung(MELDUNGEN.strandgut);
    }

    this.zaubert = Math.max(0, this.zaubert - dt);
    if (e.nimm('zaubern') && !this.tafelOffen && !this.zaubert) {
      const z = ZAUBER.lichtklang;
      this.zaubert = z.dauer;
      this.welt.magie.wirkeLichtklang(this.spieler.ort);
      this.oberflaeche.zeigeMeldung(this.welt.magie.leuchtet ? z.an : z.aus);
    }

    const taste = e.touchAktiv ? '' : e.gamepadAktiv ? 'X' : 'E';
    const ziel = this.tafelOffen ? undefined : this.naechsteInteraktion();
    this.oberflaeche.zeigeHinweis(ziel?.beschriftung(), taste);
    if (e.nimm('handeln')) {
      if (this.tafelOffen) this.schliesseTafel();
      else if (ziel) this.fuehreAus(ziel, taste);
    }
    this.oberflaeche.zeigeSchleichen(this.spieler.schleicht);
    this.touch.zeigeSchleichen(this.spieler.schleicht);

    const o = this.spieler.ort;
    const ort = ortBei(o.x, o.y, o.z);
    if (ort !== this.ort) {
      this.ort = ort;
      this.oberflaeche.zeigeOrt(ort.name, ort.untertitel);
    }
    this.zeigeFigur(dt);
    this.folge(dt, angespuelt);
  }

  private folge(dt: number, sofort = false): void {
    const s = this.spieler;
    const augen = s.haltung === 'sitzen' ? 0.95 : s.schleicht ? 1.2 : 1.55;
    const abstand = this.kamera.aktualisiere(dt, s.ort.x, s.sichtHoehe, s.ort.z, augen, this.ort?.innen ?? false, sofort);
    this.figur.wurzel.visible = abstand > 0.75;
  }

  private zeigeFigur(dt: number): void {
    const s = this.spieler;
    this.figur.wurzel.position.set(s.ort.x, s.sichtHoehe, s.ort.z);
    this.figur.wurzel.rotation.y = s.blick;
    this.animation.aktualisiere(dt, { tempo: s.tempo, schleichen: s.schleicht, haltung: s.haltung, steigt: s.steigt, zaubert: this.zaubert > 0 });
    const licht = this.figur.material.umgebung;
    licht.value = naehere(licht.value, this.ort?.innen ? INNENLICHT * 1.25 : 1, 4, dt);
  }

  /** Bevorzugt, was nah ist und worauf man schaut. */
  private naechsteInteraktion(): Interaktion | undefined {
    const s = this.spieler;
    if (s.haltung !== 'boden') return undefined;
    const kamera = this.kamera.vorn;
    let best: Interaktion | undefined;
    let wert = Infinity;
    for (const i of this.welt.interaktionen) {
      const dx = i.x - s.ort.x;
      const dz = i.z - s.ort.z;
      const d = Math.hypot(dx, dz);
      if (d > i.reichweite || Math.abs(i.y - s.ort.y - 1) > 1.6) continue;
      const n = Math.max(d, 0.2);
      const figurblick = (dx * Math.sin(s.blick) + dz * Math.cos(s.blick)) / n;
      const kamerablick = (dx * kamera.x + dz * kamera.z) / n;
      if (d > 0.9 && figurblick < 0.1 && kamerablick < 0.3) continue;
      const w = d - figurblick * 0.7 - kamerablick * 0.5;
      if (w < wert) {
        wert = w;
        best = i;
      }
    }
    return best;
  }

  private fuehreAus(i: Interaktion, taste: string): void {
    const h = i.handlung;
    if (h.art === 'sitzen') this.spieler.setzeHin(h.platz);
    else if (h.art === 'text') this.oeffneTafel(h, taste);
    else {
      const text = h.tuer.benutze(this.spieler.ort.x, this.spieler.ort.z);
      if (text) this.oeffneTafel(text, taste);
    }
  }

  private oeffneTafel(inhalt: { name: string; text: string }, taste: string): void {
    this.tafelOffen = true;
    this.oberflaeche.zeigeTafel(inhalt, taste);
  }

  private schliesseTafel(): void {
    this.tafelOffen = false;
    this.oberflaeche.zeigeTafel(undefined);
  }

  /** Misst die Bildrate und senkt im Automatikmodus bei Bedarf die Auflösung. */
  private messe(dt: number): void {
    const m = this.messung;
    m.bilder++;
    m.seit += dt;
    if (m.seit < 0.5) return;
    const rate = m.bilder / m.seit;
    m.bilder = 0;
    m.seit = 0;
    if (this.optionen.leistungsanzeige) {
      const { calls, triangles } = this.bild.info.render;
      this.oberflaeche.zeigeLeistung(`${rate.toFixed(0)} Bilder/s\n${calls} Zeichenaufrufe\n${(triangles / 1000).toFixed(0)}k Dreiecke\nAuflösung ${this.aufloesung.toFixed(2)}`);
    }
    if (this.optionen.aufloesung !== 'automatisch' || document.hidden || this.zeit < 3) return;
    m.langsam = rate < 50 ? m.langsam + 1 : 0;
    if (m.langsam < 4 || !m.senkt) return;
    // Bringt weniger Auflösung nichts (etwa im Stromsparmodus mit 30 Bildern), bleibt es scharf.
    if (m.davor && rate < m.davor * 1.06) {
      m.senkt = false;
      this.aufloesung = Math.min(this.aufloesung + 0.15, Math.min(devicePixelRatio, 1.25));
      this.passeGroesseAn();
    } else if (this.aufloesung > 0.65) {
      m.davor = rate;
      this.aufloesung = Math.max(0.65, this.aufloesung - 0.15);
      m.langsam = 0;
      this.passeGroesseAn();
    }
  }
}

const TITELMITTE = new THREE.Vector3(4, 0, -8);
