import * as THREE from 'three';
import { fuehreGespraech, nachVerzauberung } from './ablauf/dialog';
import { Ki, type Kinachricht } from './ablauf/ki';
import { Questbuch } from './ablauf/quests';
import { nutzeStation } from './ablauf/stationen';
import { WOHNGEMEINSCHAFTEN } from './daten/farben';
import { GEGENSTAENDE } from './daten/gegenstaende';
import type { Optionen } from './daten/optionen';
import { ortBei, START, type Ort } from './daten/orte';
import { quest } from './daten/quests';
import { TAGESBEDARF, type Speise } from './daten/speisen';
import { MELDUNGEN } from './daten/texte';
import type { Treffpunkt } from './daten/verabredungen';
import { VORLAGEN } from './daten/vorlagen';
import { AUFSTEHZEIT, faecherAm, istNachtruhe, phaseUm, uhrzeit, WOCHENTAGE } from './daten/zeitplan';
import { ZAUBER, type Zauberart } from './daten/zauber';
import { Animation } from './figur/animation';
import { mitWohngemeinschaft } from './figur/aussehen';
import { baueFigur, entsorge, setzeFuelle } from './figur/modell';
import { Spieler } from './figur/spieler';
import { Verfolgerkamera } from './kamera';
import { Eingabe } from './kern/eingabe';
import { Klang } from './kern/klang';
import { ladeOptionen, speichereOptionen } from './kern/speicher';
import { ladeStand, naechsteFuelle, neuerStand, neuerTag, speichereStand, type Stand } from './kern/stand';
import { klemme, naehere } from './kern/zufall';
import { Bewohner } from './npc/bewohner';
import type { Npc } from './npc/npc';
import { el, knopf } from './oberflaeche/dom';
import { baueEditor, type Entwurf } from './oberflaeche/editor';
import { Fenster } from './oberflaeche/fenster';
import { Oberflaeche } from './oberflaeche/oberflaeche';
import { oeffneTagebuch } from './oberflaeche/tagebuch';
import { TouchSteuerung } from './oberflaeche/touch';
import type { Interaktion } from './welt/bauplatz';
import { Fundstuecke } from './welt/fundstuecke';
import { Himmel } from './welt/himmel';
import { INNENLICHT } from './welt/material';
import { raumBei, raummitte, type Ankunft } from './welt/raeume';
import { Welt } from './welt/welt';

type Zustand = 'titel' | 'editor' | 'spiel' | 'pause' | 'fenster' | 'blende';
type Wegziel = { npc: string } | { ort: string };
interface Angebot { text: string; tu: () => void }

export class Spiel {
  zustand: Zustand = 'titel';
  stand: Stand;
  readonly welt = new Welt();
  readonly spieler = new Spieler(this.welt, START.x, START.z, START.blick);
  readonly kamera = new Verfolgerkamera(this.welt, START.blick);
  readonly bewohner = new Bewohner(this.welt);
  readonly quests = new Questbuch(() => this.stand);
  readonly klang = new Klang();
  readonly ki = new Ki();
  readonly fenster: Fenster;
  readonly oberflaeche: Oberflaeche;
  readonly bild: THREE.WebGLRenderer;
  /** Spielzeit in Sekunden, steht in Fenstern still */
  zeit = 0;
  verfolgt = 'grundton';
  private wegziel?: Wegziel;
  private szene = new THREE.Scene();
  private himmel = new Himmel(this.szene);
  private funde = new Fundstuecke(this.welt);
  private figur: ReturnType<typeof baueFigur>;
  private animation: Animation;
  private eingabe: Eingabe;
  private touch: TouchSteuerung;
  private touchZuletzt?: boolean;
  private optionen: Optionen = ladeOptionen();
  private ort?: Ort;
  private hatStand = false;
  private kiAn = false;
  private bildnummer = 0;
  private zaubert = 0;
  private isst = 0;
  private letzte = 0;
  private titelwinkel = 0;
  private aufloesung = 1;
  private schrittweg = 0;
  private wegtakt = 0;
  private wegpunkt?: { x: number; z: number; ziel: { x: number; z: number; raum: string } };
  private gewarnt = false;
  private messung = { bilder: 0, seit: 0, langsam: 0, davor: 0, senkt: true };

  constructor(flaeche: HTMLCanvasElement, wurzel: HTMLElement) {
    const alt = ladeStand();
    this.hatStand = !!alt;
    this.stand = alt ?? neuerStand('', 'gezeiten', mitWohngemeinschaft({ ...VORLAGEN[0].aussehen }, 'gezeiten'));
    this.figur = baueFigur(this.stand.aussehen);
    this.animation = new Animation(this.figur);

    this.bild = new THREE.WebGLRenderer({ canvas: flaeche, antialias: true, powerPreference: 'high-performance' });
    this.bild.toneMapping = THREE.ACESFilmicToneMapping;
    this.bild.toneMappingExposure = 0.95;
    this.bild.shadowMap.type = THREE.PCFShadowMap;
    this.eingabe = new Eingabe(flaeche);
    this.oberflaeche = new Oberflaeche(wurzel, this.optionen);
    this.touch = new TouchSteuerung(flaeche, wurzel, this.eingabe);
    this.fenster = new Fenster(wurzel);
    this.szene.add(this.himmel.gruppe, this.welt.gruppe, this.figur.wurzel, this.bewohner.gruppe, this.funde.gruppe);

    this.fenster.beiWechsel = (offen) => this.wechsleFenster(offen);
    this.eingabe.beiFreigabe = () => this.pausiere();
    this.oberflaeche.beiHandeln = () => this.eingabe.druecke('handeln');
    this.oberflaeche.beiStart = () => {
      this.klang.starte();
      if (this.zustand === 'pause') this.setzeFort();
      else if (this.hatStand) this.beginne(false);
      else this.oeffneEditor();
    };
    this.oberflaeche.beiNeu = () => {
      this.klang.starte();
      void this.fenster.frage('Neues Spiel', `Dein bisheriger Spielstand (${this.stand.name}, Tag ${this.stand.tag}) wird beim ersten Speichern ersetzt.`, ['Neu anfangen', 'Lieber nicht']).then((i) => {
        this.fenster.schliesse();
        if (i === 0) this.oeffneEditor();
      });
    };
    this.oberflaeche.beiOption = (o) => {
      speichereOptionen(o);
      this.wendeOptionenAn();
    };
    addEventListener('resize', () => this.passeGroesseAn());
    document.addEventListener('visibilitychange', () => {
      this.klang.pausiere(document.hidden);
      if (document.hidden) this.pausiere();
    });
    this.wendeOptionenAn();
    this.oberflaeche.zeigeMenue(true, false, this.hatStand);
    this.bewohner.ordne(this.stand.tag, this.hatStand ? this.stand.minute : 18 * 60 + 30, true);
    this.bild.setAnimationLoop((t) => this.schleife(t));
  }

  // ---------- Ablauf ----------

  private oeffneEditor(): void {
    this.zustand = 'editor';
    this.oberflaeche.zeigeMenue(false);
    const v = VORLAGEN[0];
    const e: Entwurf = { name: '', wg: 'gezeiten', aussehen: mitWohngemeinschaft({ ...v.aussehen }, 'gezeiten') };
    this.spieler.setze(0, 8.6, 0);
    this.wechsleRaum();
    this.kleideAn(e.aussehen);
    this.fenster.zeige(baueEditor(e, () => this.kleideAn(e.aussehen), () => {
      this.fenster.schliesse();
      this.stand = neuerStand(e.name, e.wg, e.aussehen);
      this.beginne(true);
    }), { titel: 'Wer bist du?', klasse: 'editor', schliessbar: false });
  }

  private kleideAn(a: Stand['aussehen']): void {
    entsorge(this.figur);
    this.figur = baueFigur(a);
    this.animation = new Animation(this.figur);
    this.szene.add(this.figur.wurzel);
    setzeFuelle(this.figur, this.optionen.koerperform ? this.stand.fuelle : 0);
  }

  private beginne(neu: boolean): void {
    const s = this.stand;
    this.hatStand = true;
    this.kleideAn(s.aussehen);
    if (neu) this.spieler.setze(START.x, START.z, START.blick);
    else this.setzeInWohnung();
    this.wechsleRaum();
    this.kamera.gier = this.spieler.blick;
    this.kamera.nick = 0.16;
    this.bewohner.ordne(s.tag, s.minute, true);
    this.funde.setze(this.quests.funde());
    this.verfolgt = this.quests.aktive()[0]?.id ?? '';
    this.waehleZauber(s.gewaehlt);
    this.ort = undefined;
    this.oberflaeche.zeigeSpielanzeige(true);
    this.setzeFort();
    this.folge(0, true);
    if (neu) {
      this.speichere();
      void this.fenster.frage('Akademie Morgenklipp', `Willkommen, ${s.name}! Dein erster Tag an der Hochschule für Klangmagie beginnt. Im Klangsaal gibt es Frühstück, und Rektorin Sonnwacht möchte dich kennenlernen.\n\nDer Pfeil oben links zeigt dir den Weg. Im Tagebuch findest du Aufgaben, Zauber und alle, die du triffst.`, ['Los geht’s!']).then(() => this.fenster.schliesse());
    }
  }

  private setzeFort(): void {
    this.zustand = 'spiel';
    this.eingabe.loslassen();
    this.touch.zeige(true);
    this.oberflaeche.zeigeSpielanzeige(true);
    this.oberflaeche.zeigeMenue(false);
    (document.activeElement as HTMLElement | null)?.blur();
    this.eingabe.fangeMaus();
  }

  pausiere(): void {
    if (this.zustand !== 'spiel') return;
    this.zustand = 'pause';
    this.speichere();
    this.eingabe.gibMausFrei();
    this.eingabe.loslassen();
    this.touch.zeige(false);
    this.oberflaeche.zeigeHinweis(undefined, '');
    this.oberflaeche.zeigeMenue(true, true);
  }

  private wechsleFenster(offen: boolean): void {
    if (offen) {
      if (this.zustand !== 'spiel') return;
      this.zustand = 'fenster';
      this.eingabe.gibMausFrei();
      this.eingabe.loslassen();
      this.touch.zeige(false);
      this.oberflaeche.zeigeSpielanzeige(false);
      this.oberflaeche.zeigeHinweis(undefined, '');
    } else if (this.zustand === 'fenster') this.setzeFort();
  }

  speichere(): void {
    if (this.hatStand && this.stand.name) speichereStand(this.stand);
  }

  melde(text: string): void {
    this.oberflaeche.zeigeMeldung(text);
  }

  // ---------- Zeit und Schlaf ----------

  /** Lässt Spielminuten vergehen, alle Figuren stehen danach an ihrem Platz. */
  vergeheZeit(minuten: number): void {
    this.rueckeUhr(minuten);
    this.bewohner.ordne(this.stand.tag, this.stand.minute, true);
  }

  private rueckeUhr(minuten: number): void {
    const s = this.stand;
    const vorher = s.minute;
    s.minute += minuten;
    if (vorher < 360 && s.minute >= 360) this.neuerMorgen(0);
    if (s.minute >= 1440) s.minute -= 1440;
  }

  private neuerMorgen(stunden: number): void {
    const s = this.stand;
    s.tag++;
    s.muede = klemme((7 - stunden) / 6, 0, 1);
    s.fuelleZiel = naechsteFuelle(s.fuelleZiel, s.gegessen, s.gelaufen, TAGESBEDARF);
    s.gegessen = 0;
    s.gelaufen = 0;
    s.heute = neuerTag();
    this.gewarnt = false;
    this.funde.setze(this.quests.funde());
  }

  async schlafe(): Promise<void> {
    const s = this.stand;
    const ins = s.minute > 720 ? s.minute - 1440 : s.minute;
    const stunden = (AUFSTEHZEIT - ins) / 60;
    this.zustand = 'blende';
    await this.oberflaeche.ueberblende(() => {
      this.neuerMorgen(stunden);
      s.minute = AUFSTEHZEIT;
      this.setzeInWohnung();
      this.wechsleRaum();
      this.bewohner.ordne(s.tag, s.minute, true);
      this.folge(0, true);
      this.speichere();
    }, `Tag ${s.tag + 1}\n${WOCHENTAGE[s.tag % 7]}`);
    this.setzeFort();
    this.melde(s.muede > 0.35 ? 'Gespeichert. Das war wenig Schlaf, heute bist du langsamer.' : 'Gespeichert. Guten Morgen!');
  }

  private setzeInWohnung(): void {
    const m = raummitte(`gem_${this.stand.wg}`);
    this.spieler.setze(m.x + 1.8, m.z, -Math.PI / 2, 0.3);
    this.kamera.gier = this.spieler.blick;
  }

  private async erwischt(): Promise<void> {
    const s = this.stand;
    s.punkte -= 10;
    s.merker.erwischt = s.tag;
    this.klang.schlecht();
    this.zustand = 'blende';
    await this.oberflaeche.ueberblende(() => {
      this.setzeInWohnung();
      this.wechsleRaum();
      this.folge(0, true);
    }, 'Erwischt!');
    this.setzeFort();
    this.melde('Minus 10 Punkte. „Ab ins Bett, und zwar leise!“');
  }

  // ---------- Orte ----------

  private wechsleRaum(): void {
    const o = this.spieler.ort;
    const id = raumBei(o.x, o.z)?.id ?? 'insel';
    if (id !== this.welt.raum) this.welt.zeigeRaum(id);
    if (id === 'wandelraum') this.welt.wandle(this.wandlung());
  }

  /** In was sich der Wandelraum gerade verwandelt */
  wandlung(): string {
    return (this.stand.quests[this.verfolgt] && !this.stand.quests[this.verfolgt].fertig ? quest(this.verfolgt).wandelraum : undefined) ?? 'ruhe';
  }

  private async geheDurch(ziel: Ankunft): Promise<void> {
    this.zustand = 'blende';
    this.klang.tuer();
    await this.oberflaeche.ueberblende(() => {
      this.spieler.setze(ziel.x, ziel.z, ziel.blick, ziel.y + 0.3);
      this.kamera.gier = ziel.blick;
      this.kamera.nick = 0.16;
      this.wechsleRaum();
      this.folge(0, true);
    });
    if ((this.zustand as Zustand) === 'blende') this.zustand = 'spiel';
  }

  // ---------- Aufgaben ----------

  questWeiter(id: string): void {
    const q = quest(id);
    const alt = q.schritte[this.stand.quests[id].schritt];
    if (alt.art === 'zauber' && alt.merke) this.stand.merker[alt.merke] = this.stand.tag;
    const fertig = this.quests.weiter(id);
    this.funde.setze(this.quests.funde());
    if (fertig) {
      this.klang.gut();
      this.melde(`„${q.name}“ geschafft! ${q.lohn.punkte} Punkte, ${q.lohn.muenzen} Münzen${q.lohn.ding ? `, ${GEGENSTAENDE[q.lohn.ding].name}` : ''}`);
      if (this.verfolgt === id) this.verfolge(this.quests.aktive()[0]?.id ?? '');
    } else this.meldeAufgabe(id, false);
    this.pruefeFachschritte();
    this.speichere();
  }

  meldeAufgabe(id: string, neu: boolean): void {
    this.klang.fund();
    this.funde.setze(this.quests.funde());
    if (neu) this.verfolge(id);
    const s = this.quests.schritt(id);
    if (s) this.melde(`${neu ? 'Neue Aufgabe: ' : ''}${s.text}`);
  }

  verfolge(id: string): void {
    this.verfolgt = id;
    this.wegziel = undefined;
    this.wegtakt = 0;
  }

  pruefeFachschritte(): void {
    const best = Math.max(0, ...Object.values(this.stand.faecher));
    const f = this.quests.passende('fach', (s) => best >= s.sterne);
    if (f) this.questWeiter(f.quest.id);
  }

  zeigeWegZu(z: Wegziel): void {
    this.wegziel = z;
    this.wegtakt = 0;
  }

  private zielort(): { x: number; z: number; name?: string } | undefined {
    const w = this.wegziel;
    if (w && 'npc' in w) {
      const n = this.bewohner.npc(w.npc);
      return { x: n.x, z: n.z, name: n.vorname };
    }
    if (w) {
      if (w.ort === 'saal') return { x: 35.4, z: -21, name: 'Klangsaal' };
      if (w.ort === 'gehege') return { x: -56, z: 54, name: 'Gehege' };
      const id = w.ort === 'wohnung' ? `gem_${this.stand.wg}` : w.ort;
      const m = raummitte(id);
      return { ...m, name: ortBei(m.x, 0, m.z).name };
    }
    const s = this.quests.schritt(this.verfolgt);
    if (!s) return undefined;
    const station = (id: string) => this.welt.interaktionen.find((i) => i.handlung.art === 'station' && i.handlung.id === id);
    switch (s.art) {
      case 'rede': return this.bewohner.npc(s.npc);
      case 'sammle': {
        const o = this.spieler.ort;
        return this.funde.liste.filter((f) => f.quest === this.verfolgt).sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0];
      }
      case 'zauber': {
        if (s.ort.raum?.startsWith('npc:')) return this.bewohner.npc(s.ort.raum.slice(4));
        const m = s.ort.raum ? raummitte(s.ort.raum) : { x: 0, z: 0 };
        return { x: m.x + s.ort.x, z: m.z + s.ort.z };
      }
      case 'fach': return station(`fach:${faecherAm(this.stand.tag)[this.stand.minute < 11 * 60 ? 0 : 1]}`);
      default: return station(s.id);
    }
  }

  private weise(dt: number): void {
    this.wegtakt -= dt;
    const o = this.spieler.ort;
    const ziel = this.zielort();
    if (this.wegtakt <= 0) {
      this.wegtakt = 0.5;
      this.wegpunkt = undefined;
      if (ziel) {
        const raum = raumBei(ziel.x, ziel.z)?.id ?? 'insel';
        const offen = new Set(this.stand.merker.wandbild_offen ? ['wandelraum', 'hoehlengang'] : []);
        const weg = this.bewohner.netz.weg(o, ziel, offen);
        const wechsel = weg.findIndex((k) => k.raum !== this.welt.raum);
        const p = raum === this.welt.raum ? ziel : weg[Math.max(0, wechsel - 1)];
        if (p) this.wegpunkt = { x: p.x, z: p.z, ziel: { x: ziel.x, z: ziel.z, raum } };
      }
    }
    if (this.wegziel && ziel && (raumBei(ziel.x, ziel.z)?.id ?? 'insel') === this.welt.raum && Math.hypot(ziel.x - o.x, ziel.z - o.z) < 4.5) this.wegziel = undefined;
    const text = this.wegziel ? `Weg: ${ziel?.name ?? ''}` : this.quests.schritt(this.verfolgt)?.text;
    const w = this.wegpunkt;
    if (!w) {
      this.oberflaeche.zeigeAufgabe(text);
      return;
    }
    const v = this.kamera.vorn;
    const dx = w.x - o.x;
    const dz = w.z - o.z;
    const vor = dx * v.x + dz * v.z;
    const rechts = -dx * v.z + dz * v.x;
    this.oberflaeche.zeigeAufgabe(text, Math.atan2(rechts, vor), Math.hypot(dx, dz));
  }

  // ---------- Zaubern ----------

  waehleZauber(z: Zauberart): void {
    this.stand.gewaehlt = z;
    this.oberflaeche.zeigeZauber(ZAUBER[z].name, ZAUBER[z].farbe);
  }

  private wechsleZauber(d: number): void {
    const l = this.stand.zauber;
    this.waehleZauber(l[(l.indexOf(this.stand.gewaehlt) + d + l.length) % l.length]);
    this.klang.klick();
  }

  private zaubere(): void {
    const art = this.stand.gewaehlt;
    const z = ZAUBER[art];
    const o = this.spieler.ort;
    this.zaubert = 0.9;
    this.klang.folge(z.toene, 0.13);
    this.welt.magie.wirke(o, z.farbe);
    let opfer: Npc | undefined;
    if (z.anFigur) {
      const n = this.bewohner.naechster(o.x, o.y, o.z, this.welt.raum, 9, this.kamera.vorn);
      if (!n) this.melde('Niemand in Reichweite. Schau jemanden an und versuche es noch einmal.');
      else if (n.haltung === 'liegen') this.melde(`${n.vorname} schläft. Das wäre nicht nett.`);
      else {
        opfer = n;
        n.verzaubere(art, z.dauer, this.zeit);
        this.welt.magie.wirke(new THREE.Vector3(n.x, n.y, n.z), z.farbe);
        nachVerzauberung(this, n, art);
      }
    } else if (art === 'lichtklang') {
      this.welt.magie.schalteLicht(o);
    } else if (art === 'wuchsklang') {
      this.welt.magie.lasseWachsen(o);
    } else {
      const f = this.welt.raum === 'insel' ? this.funde.liste.map((x) => ({ x, d: Math.hypot(x.x - o.x, x.z - o.z) })).sort((a, b) => a.d - b.d)[0] : undefined;
      const geheim = this.welt.interaktionen.find((i) => i.handlung.art === 'portal' && /Kaminstein|Regal|Wandteppich|Wandbild/.test(i.beschriftung()) && Math.hypot(i.x - o.x, i.z - o.z) < 14 && Math.abs(i.y - o.y - 1) < 4);
      if (geheim) this.melde('Etwas Verborgenes antwortet, ganz in der Nähe. Such die Wände ab!');
      else if (f && f.d < 90) this.melde(`Es antwortet: ${GEGENSTAENDE[f.x.ding].name}, etwa ${Math.round(f.d)} Meter entfernt.`);
      else this.melde('Nur dein eigenes Echo antwortet.');
    }
    const q = this.quests.passende('zauber', (s) => {
      if (s.zauber !== art) return false;
      if (s.ort.raum?.startsWith('npc:')) return opfer?.daten.id === s.ort.raum.slice(4);
      const m = s.ort.raum ? raummitte(s.ort.raum) : { x: 0, z: 0 };
      return (s.ort.raum ?? 'insel') === this.welt.raum && Math.hypot(m.x + s.ort.x - o.x, m.z + s.ort.z - o.z) < s.ort.radius;
    });
    if (q) {
      setTimeout(async () => {
        for (const t of q.schritt.saetze) await this.fenster.frage(q.quest.name, t, ['Weiter']);
        this.fenster.schliesse();
        this.questWeiter(q.quest.id);
      }, 1300);
    }
  }

  // ---------- Essen, Gespräche, Verabredungen ----------

  async speise(teller: Speise[]): Promise<void> {
    const o = this.spieler.ort;
    const p = this.bewohner.freierSaalplatz(o.x, o.z);
    const s = this.stand;
    if (p) {
      this.zustand = 'blende';
      await this.oberflaeche.ueberblende(() => {
        const sitz = this.welt.sitze.find((x) => x.x === p.x && x.z === p.z)!;
        this.spieler.setzeHin(sitz);
        this.spieler.blick = sitz.blick;
        this.spieler.sichtHoehe = sitz.y;
        this.kamera.gier = sitz.blick + 2.5;
        this.kamera.nick = 0.22;
        this.folge(0, true);
      });
      this.setzeFort();
    }
    s.gegessen += teller.reduce((k, t) => k + t.kraft, 0);
    this.isst = Math.min(14, 4 + teller.length * 1.6);
    this.rueckeUhr(12);
    const nachbarn = this.bewohner.alle.filter((n) => n.raum === 'insel' && n.haltung === 'sitzen' && Math.hypot(n.x - o.x, n.z - o.z) < 3.6);
    for (const n of nachbarn) s.freundschaft[n.daten.id] = Math.min(100, (s.freundschaft[n.daten.id] ?? 0) + 1);
    this.melde(`Es gibt ${[...new Set(teller.map((t) => t.name))].join(', ')}. ${nachbarn.length ? `${nachbarn[0].vorname} rückt ein Stück zu dir.` : 'Lass es dir schmecken!'}`);
  }

  private async rede(n: Npc): Promise<void> {
    n.schautZu = this.spieler.ort;
    const o = this.spieler.ort;
    if (this.spieler.haltung === 'boden') this.spieler.blick = Math.atan2(n.x - o.x, n.z - o.z);
    try {
      await fuehreGespraech(this, n);
    } finally {
      n.schautZu = undefined;
      this.fenster.schliesse();
      this.speichere();
    }
  }

  async verabredung(n: Npc, t: Treffpunkt): Promise<void> {
    const s = this.stand;
    const d = n.daten;
    const m = t.platz.raum === 'insel' ? { x: 0, z: 0 } : raummitte(t.platz.raum);
    const grad = Math.PI / 180;
    const [ax, az, ab] = t.platz.a;
    const [bx, bz, bb] = t.platz.b;
    s.heute.date = true;
    await this.oberflaeche.ueberblende(() => {
      this.fenster.schliesse();
      this.zustand = 'fenster';
      this.touch.zeige(false);
      this.eingabe.gibMausFrei();
      if (s.minute < 20 * 60 + 20) this.vergeheZeit(20 * 60 + 20 - s.minute);
      const y = t.platz.raum === 'insel' ? this.welt.gelaende.hoehe(ax, az) + 0.5 : 0.3;
      this.spieler.setze(m.x + ax, m.z + az, ab * grad, y);
      this.wechsleRaum();
      n.geheZu({ x: m.x + bx, z: m.z + bz, blick: bb * grad, raum: t.platz.raum }, true);
      this.kamera.gier = ab * grad + 0.5;
      this.kamera.nick = 0.1;
      this.ort = ortBei(this.spieler.ort.x, this.spieler.ort.y, this.spieler.ort.z);
      this.folge(0, true);
    }, t.name);
    this.zustand = 'fenster';
    let summe = 0;
    const fuell = (x: string) => x.replaceAll('{name}', n.vorname);
    for (const sz of t.szenen) {
      const w = sz.wahl[await this.fenster.frage(t.name, fuell(sz.text), sz.wahl.map((x) => fuell(x.text)))];
      summe += w.punkte;
      this.klang.folge([72, 76], 0.1, 0.1);
      await this.fenster.frage(t.name, fuell(w.folge), ['Weiter']);
    }
    s.freundschaft[d.id] = Math.min(100, (s.freundschaft[d.id] ?? 0) + Math.round(summe * 0.55));
    s.dates[d.id] = (s.dates[d.id] ?? 0) + 1;
    s.merker[`date_${d.id}`] = s.tag;
    await this.fenster.frage(d.name, summe / t.szenen.length >= 7 ? 'Das war einer der schönsten Abende seit Langem. Machen wir das wieder?' : 'Das war schön. Danke für den Abend.', ['Gute Nacht!']);
    this.fenster.schliesse();
    this.zustand = 'blende';
    await this.oberflaeche.ueberblende(() => {
      if (s.minute < 21 * 60 + 35) s.minute = 21 * 60 + 35;
      this.setzeInWohnung();
      this.wechsleRaum();
      this.bewohner.ordne(s.tag, s.minute, true);
      this.folge(0, true);
    }, `${n.vorname} bringt dich bis zur Tür.`);
    this.setzeFort();
    this.speichere();
  }

  freiesGespraech(n: Npc): Promise<void> {
    return new Promise((fertig) => {
      const verlauf: Kinachricht[] = [];
      const s = this.stand;
      const umstaende = `Du sprichst mit ${s.name}, Wohngemeinschaft ${WOHNGEMEINSCHAFTEN[s.wg].name}. Freundschaft ${Math.round(s.freundschaft[n.daten.id] ?? 0)} von 100${s.partner === n.daten.id ? ', ihr seid ein Paar' : ''}. Es ist ${uhrzeit(s.minute)} Uhr, ${phaseUm(s.minute).name}. Ort: ${this.ort?.name}. ${Object.keys(s.merker).filter((m) => m.startsWith(`verzaubert_${n.daten.id}`)).length ? 'Die Person hat dich schon einmal harmlos verzaubert.' : ''}`;
      const k = el('div', 'rede');
      const text = el('p', '', 'Worüber möchtest du reden?');
      text.setAttribute('aria-live', 'polite');
      const f = el('form', 'freies');
      const feld = el('input');
      Object.assign(feld, { type: 'text', maxLength: 400, placeholder: 'Schreib etwas …', autocomplete: 'off', autofocus: true });
      feld.setAttribute('aria-label', 'Deine Worte');
      const senden = el('button', '', 'Sagen');
      f.append(feld, senden);
      const kopf = el('div', 'wer');
      kopf.append(el('b', '', n.daten.name), el('span', '', 'freies Gespräch'));
      const ende = knopf('Gespräch beenden', () => fertig(), 'zart');
      ende.style.marginTop = '10px';
      k.append(kopf, text, f, ende);
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const ich = feld.value.trim();
        if (!ich || senden.disabled) return;
        feld.value = '';
        senden.disabled = true;
        text.textContent = '…';
        verlauf.push({ rolle: 'ich', text: ich });
        try {
          const a = await this.ki.antworte(n.daten, umstaende, verlauf);
          verlauf.push({ rolle: 'figur', text: a });
          text.textContent = a;
        } catch {
          verlauf.pop();
          text.textContent = `${n.vorname} ist gerade in Gedanken. Versuch es gleich noch einmal.`;
        }
        senden.disabled = false;
        feld.focus();
      });
      this.fenster.zeige(k, { klasse: 'dialog', schliessbar: false });
    });
  }

  // ---------- Bildschleife ----------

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
    this.klang.setzeLautstaerke(o.musik, o.effekte);
    if (o.ki !== this.kiAn) {
      this.kiAn = o.ki;
      void this.ki.pruefe(o.ki).then((da) => o.ki && !da && this.melde('Kein KI-Server gefunden. Die normalen Dialoge funktionieren weiter, die Anleitung steht in der README.'));
    }
    setzeFuelle(this.figur, o.koerperform ? this.stand.fuelle : 0);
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
    const s = this.stand;
    const o = this.spieler.ort;
    let minute = s.minute;
    if (this.zustand === 'titel') {
      minute = 18.5 * 60;
      if (this.eingabe.nimm('springen') && this.eingabe.gamepadAktiv) this.oberflaeche.beiStart();
      this.titelbild(dt);
    } else if (this.zustand === 'editor') {
      minute = 18.2 * 60;
      this.editorbild(dt);
    } else if (this.zustand === 'pause') {
      if (this.eingabe.nimm('pause')) this.setzeFort();
    } else if (this.zustand === 'spiel') this.spiele(dt);
    else {
      // In Gesprächen lebt das Bild weiter, nur die Uhr steht.
      this.zeigeFigur(dt);
      this.folge(dt);
    }
    if (this.eingabe.nimm('leistung')) {
      this.optionen.leistungsanzeige = !this.optionen.leistungsanzeige;
      this.oberflaeche.setzeLeistungsHaken(this.optionen.leistungsanzeige);
      speichereOptionen(this.optionen);
      if (!this.optionen.leistungsanzeige) this.oberflaeche.zeigeLeistung(undefined);
    }
    this.eingabe.bildEnde();

    if (this.zustand !== 'pause') {
      const titel = this.zustand === 'titel';
      const k = this.kamera.objekt.position;
      this.himmel.setzeZeit(minute, this.welt.raum !== 'insel');
      this.himmel.aktualisiere(dt, titel ? TITELMITTE : o, k);
      this.welt.aktualisiere(dt, titel ? HOFMITTE : o, k);
      this.funde.aktualisiere(dt, this.zustand !== 'editor' && this.welt.raum === 'insel');
      if (this.zustand !== 'spiel') this.bewohnerbild(dt);
      this.zeigeBlasen();
    }
    // Vor dem Zeichnen, denn eine neue Auflösung leert das Bild.
    this.messe(echt);
    // Auf Handys genügt ein neuer Schatten in jedem zweiten Bild.
    if (this.bildnummer++ % 2 === 0) this.bild.shadowMap.needsUpdate = true;
    this.bild.render(this.szene, this.kamera.objekt);
  }

  /** Figuren bewegen sich auch, während ein Fenster offen ist, aber die Aufsicht schaut weg. */
  private bewohnerbild(dt: number): void {
    this.zeit += dt;
    this.bewohner.aktualisiere(dt, this.zeit, this.stand.tag, this.zustand === 'titel' || this.zustand === 'editor' ? 18.5 * 60 : this.stand.minute, this.zustand === 'titel' ? HOFMITTE : this.spieler.ort, { schleicht: false, rennt: false, leuchtet: false, erlaubt: true });
  }

  private zeigeBlasen(): void {
    const liste: { id: string; text: string; x: number; y: number }[] = [];
    const k = this.kamera.objekt;
    if (this.zustand === 'spiel') {
      for (const n of this.bewohner.alle) {
        if (!n.blase || n.blase.bis < this.zeit || n.raum !== this.welt.raum) continue;
        P.set(n.x, n.sichtHoehe + (n.haltung === 'sitzen' ? 1.25 : 2.05), n.z);
        if (P.distanceTo(k.position) > 26) continue;
        P.project(k);
        if (P.z > 1) continue;
        liste.push({ id: n.daten.id, text: n.blase.text, x: klemme((P.x * 0.5 + 0.5) * innerWidth, 125, innerWidth - 125), y: klemme((-P.y * 0.5 + 0.5) * innerHeight, 90, innerHeight - 40) });
      }
    }
    this.oberflaeche.zeigeBlasen(liste);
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

  private editorbild(dt: number): void {
    const o = this.spieler.ort;
    const k = this.kamera.objekt;
    const hoch = k.aspect < 1;
    const weit = hoch ? 3.6 : 3.3;
    k.position.set(o.x + 0.5, o.y + (hoch ? 1.2 : 1.35), o.z + weit);
    k.lookAt(o.x - (hoch ? 0 : 0.95), o.y + (hoch ? 0.2 : 0.98), o.z);
    this.figur.wurzel.visible = true;
    this.zeigeFigur(dt);
  }

  private spiele(dt: number): void {
    const e = this.eingabe;
    const s = this.stand;
    const sp = this.spieler;
    if (e.nimm('pause')) {
      this.pausiere();
      return;
    }
    if (e.nimm('tagebuch')) {
      oeffneTagebuch(this);
      return;
    }
    this.zeit += dt;
    this.rueckeUhr((dt * 1440) / (this.optionen.tageslaenge * 60));
    this.kamera.drehe(e.blick.x, e.blick.y, e.zoom);
    if (e.nimm('schleichen') && sp.haltung !== 'sitzen') sp.schleicht = !sp.schleicht;
    if (e.nimm('zauberVor')) this.wechsleZauber(1);
    if (e.nimm('zauberZurueck')) this.wechsleZauber(-1);

    const v = this.kamera.vorn;
    const rennt = e.rennen && !sp.schleicht;
    sp.tempoFaktor = 1 - 0.35 * s.muede;
    const vx = sp.ort.x;
    const vz = sp.ort.z;
    const angespuelt = sp.aktualisiere(dt, {
      x: v.x * e.bewegung.y - v.z * e.bewegung.x,
      z: v.z * e.bewegung.y + v.x * e.bewegung.x,
      rennen: rennt, springen: e.nimm('springen'),
    });
    if (angespuelt) {
      this.oberflaeche.blendeKurz();
      this.melde(MELDUNGEN.strandgut);
    }
    const weg = angespuelt ? 0 : Math.hypot(sp.ort.x - vx, sp.ort.z - vz);
    s.gelaufen += weg;
    if (sp.haltung === 'boden') this.schrittweg += weg;
    if (this.schrittweg > (rennt ? 1.9 : 1.15)) {
      this.schrittweg = 0;
      this.klang.schritt(this.ort?.innen ?? false, sp.schleicht);
    }

    this.zaubert = Math.max(0, this.zaubert - dt);
    this.isst = sp.haltung === 'sitzen' ? Math.max(0, this.isst - dt) : 0;
    if (e.nimm('zaubern') && !this.zaubert) this.zaubere();

    const taste = e.touchAktiv ? '' : e.gamepadAktiv ? 'X' : 'E';
    const angebot = this.naechstesAngebot();
    this.oberflaeche.zeigeHinweis(angebot?.text, taste);
    if (e.nimm('handeln')) angebot?.tu();
    this.oberflaeche.zeigeSchleichen(sp.schleicht);
    this.touch.zeigeSchleichen(sp.schleicht);

    const ort = ortBei(sp.ort.x, sp.ort.y, sp.ort.z);
    if (ort !== this.ort) {
      this.ort = ort;
      this.oberflaeche.zeigeOrt(ort.name, ort.untertitel);
      const nacht = istNachtruhe(s.minute);
      this.klang.setzeStimmung(ort.id === 'hoehle' ? 'hoehle' : nacht ? 'nacht' : ort.id === 'wald' || ort.id === 'gehege' ? 'wald' : ort.id === 'hafendorf' ? 'dorf' : ort.innen ? 'raum' : 'burg');
    }
    this.regleTag(dt, rennt);
    this.zeigeFigur(dt);
    this.folge(dt, angespuelt);
    if ((this.zustand as Zustand) === 'spiel') this.weise(dt);
  }

  private regleTag(dt: number, rennt: boolean): void {
    const s = this.stand;
    const [a, b] = faecherAm(s.tag);
    const { phase, name } = phaseUm(s.minute);
    const zusatz = phase === 'stunde1' || phase === 'stunde2' ? `: ${FACHNAME[a]} oder ${FACHNAME[b]}` : '';
    this.oberflaeche.zeigeUhr(uhrzeit(s.minute), name + zusatz, `Tag ${s.tag}, ${WOCHENTAGE[(s.tag - 1) % 7]}   ${s.punkte} Punkte   ${s.muenzen} Münzen${s.muede > 0.35 ? '   müde' : ''}`);
    if (!this.gewarnt && s.minute > 21.5 * 60 && s.minute < 22 * 60) {
      this.gewarnt = true;
      this.melde('In einer halben Stunde beginnt die Nachtruhe. Zeit, in die Wohngemeinschaft zu gehen!');
      if (!this.wohnt()) this.zeigeWegZu({ ort: 'wohnung' });
    }
    s.fuelle = naehere(s.fuelle, s.fuelleZiel, 0.05, dt);
    if (this.optionen.koerperform) setzeFuelle(this.figur, s.fuelle);
    const erwischt = this.bewohner.aktualisiere(dt, this.zeit, s.tag, s.minute, this.spieler.ort, {
      schleicht: this.spieler.schleicht, rennt: rennt && this.spieler.tempo > 3, leuchtet: this.welt.magie.leuchtet, erlaubt: this.wohnt(),
    });
    this.oberflaeche.zeigeVerdacht(this.bewohner.verdacht);
    if (erwischt) void this.erwischt();
  }

  private wohnt(): boolean {
    return this.welt.raum.startsWith('gem_');
  }

  private folge(dt: number, sofort = false): void {
    const s = this.spieler;
    const g = this.stand.aussehen.groesse;
    const augen = s.haltung === 'sitzen' ? 0.95 : (s.schleicht ? 1.2 : 1.55) * g;
    const abstand = this.kamera.aktualisiere(dt, s.ort.x, s.sichtHoehe, s.ort.z, augen, this.ort?.innen ?? false, sofort);
    this.figur.wurzel.visible = abstand > 0.75;
  }

  private zeigeFigur(dt: number): void {
    const s = this.spieler;
    this.figur.wurzel.position.set(s.ort.x, s.sichtHoehe, s.ort.z);
    this.figur.wurzel.rotation.y = s.blick;
    const steht = this.zustand !== 'spiel';
    this.animation.aktualisiere(dt, { tempo: steht ? 0 : s.tempo, schleichen: s.schleicht, haltung: s.haltung, steigt: s.steigt, zaubert: this.zaubert > 0, isst: this.isst > 0 });
    const licht = this.figur.material.umgebung;
    licht.value = naehere(licht.value, this.ort?.innen ? INNENLICHT * 1.2 : 1, 4, dt);
  }

  /** Bevorzugt Personen, dann was nah ist und worauf man schaut. */
  private naechstesAngebot(): Angebot | undefined {
    const s = this.spieler;
    const kamera = this.kamera.vorn;
    const n = this.bewohner.naechster(s.ort.x, s.ort.y, s.ort.z, this.welt.raum, s.haltung === 'sitzen' ? 3.4 : 2.5, kamera);
    if (n && n.haltung !== 'liegen' && s.haltung !== 'luft') {
      const wichtig = this.quests.gespraeche(n.daten.id).length || this.quests.angebote(n.daten.id).length;
      return { text: `Mit ${n.vorname} reden${wichtig ? ' ✦' : ''}`, tu: () => void this.rede(n) };
    }
    if (s.haltung !== 'boden') return undefined;
    if (this.welt.raum === 'insel') {
      const f = this.funde.liste.find((x) => Math.hypot(x.x - s.ort.x, x.z - s.ort.z) < 1.7 && Math.abs(x.y - s.ort.y) < 2);
      if (f) {
        return { text: `${GEGENSTAENDE[f.ding].name} nehmen`, tu: () => {
          const e = this.quests.sammle(f);
          this.klang.fund();
          this.melde(`${e.name} eingesteckt`);
          this.funde.setze(this.quests.funde());
          if (e.schrittFertig) this.questWeiter(e.schrittFertig);
        } };
      }
    }
    let best: Interaktion | undefined;
    let wert = Infinity;
    for (const i of this.welt.interaktionen) {
      const dx = i.x - s.ort.x;
      const dz = i.z - s.ort.z;
      const d = Math.hypot(dx, dz);
      if (d > i.reichweite || Math.abs(i.y - s.ort.y - 1) > 1.6) continue;
      if (i.braucht && !this.stand.merker[i.braucht]) continue;
      if (i.handlung.art === 'sitzen' && this.bewohner.besetzt(i.x, i.z)) continue;
      const m = Math.max(d, 0.2);
      const figurblick = (dx * Math.sin(s.blick) + dz * Math.cos(s.blick)) / m;
      const kamerablick = (dx * kamera.x + dz * kamera.z) / m;
      if (d > 0.9 && figurblick < 0.1 && kamerablick < 0.3) continue;
      const w = d - figurblick * 0.7 - kamerablick * 0.5;
      if (w < wert) {
        wert = w;
        best = i;
      }
    }
    return best && { text: best.beschriftung(), tu: () => this.fuehreAus(best) };
  }

  private fuehreAus(i: Interaktion): void {
    const h = i.handlung;
    if (h.art === 'sitzen') this.spieler.setzeHin(h.platz);
    else if (h.art === 'text') void this.fenster.frage(h.name, h.text, ['Weiter']).then(() => this.fenster.schliesse());
    else if (h.art === 'portal') void this.geheDurch(h.ziel);
    else if (h.art === 'station') void nutzeStation(this, h.id);
    else {
      this.klang.tuer();
      h.tuer.benutze(this.spieler.ort.x, this.spieler.ort.z);
    }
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
    if (this.optionen.aufloesung !== 'automatisch' || document.hidden || this.bildnummer < 90) return;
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
const HOFMITTE = new THREE.Vector3(0, 0, 0);
const P = new THREE.Vector3();
const FACHNAME = { klang: 'Klang', traenke: 'Tränke', runen: 'Runen', sterne: 'Sterne', pflanzen: 'Pflanzen' };
