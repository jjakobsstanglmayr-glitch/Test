import { FIGUREN, LEHRENDE, figur, vorname } from '../inhalte/figuren'
import { AKTIONSTEXTE } from '../inhalte/aktionstexte'
import { FAECHER, JOBS, LADEN, WETTER, ZAUBER } from '../inhalte/welt'
import { WETTERFANG } from '../inhalte/aktionstexte'
import { ANZAHL_THEMEN, thema } from '../inhalte/chats'
import type { FachId, JobId, KiEreignis, LehrId, Phase, Spiel } from './typen'
import { datum, kurzDatum, PHASEN } from './kalender'
import { bekannte, bezug, einreihen, faecher, fuelle, gunst, lernen, lernenAlle, naehe, notiz, passt, romantik, schnappschuss, studierende, trainieren, trennen, uebung, unterschied, verwarnen, wert } from './kern'
import { mit, naechsterTag, oeffnen, zufallsEreignis } from './spiel'
import { aus, chance, wuerfel, zwischen } from './zufall'

export interface Wahl { id: string; name: string; info: string; gesperrt?: string }
export interface Aktion {
  id: string; name: string; bild: string
  gruppe: 'Studium' | 'Leute' | 'Draußen' | 'Geld & Stadt' | 'Ruhe'
  info: (s: Spiel) => string
  phasen: Phase[]
  wenn?: (s: Spiel) => boolean
  gesperrt?: (s: Spiel) => string | null
  wahl?: (s: Spiel) => Wahl[]
  frage?: string
  tags: (s: Spiel, w?: string) => string[]
  /** Gibt optional einen eigenen Text zurück, sonst wird aus AKTIONSTEXTE gewählt. */
  tue: (s: Spiel, w?: string) => string | void
  figur?: (w?: string) => string | undefined
}
const text = (schluessel: string) => aus(AKTIONSTEXTE[schluessel])
const nichtInFerien = (s: Spiel) => !datum(s.tag).ferien
const pleite = (n: number) => (s: Spiel) => (s.werte.geld < n ? `Kostet ${n} Tropfen` : null)
const personen = (s: Spiel, liste = bekannte(s)): Wahl[] => [...liste]
  .sort((a, b) => bezug(s, b.id).naehe - bezug(s, a.id).naehe)
  .map((f) => ({ id: f.id, name: f.name, info: `${f.wesen}` }))

export const EMPFEHLUNG_AB = 45
export const PRIVAT_AB = 55

/** Voraussetzungen für das nächste Kapitel mit Odile. */
export const ODILE_KAPITEL = [
  { jahr: 1, stunden: 1, magie: 0 }, { jahr: 2, stunden: 4, magie: 28 }, { jahr: 3, stunden: 8, magie: 38 },
  { jahr: 4, stunden: 12, magie: 47 }, { jahr: 5, stunden: 16, magie: 56 }, { jahr: 6, stunden: 20, magie: 64 }, { jahr: 7, stunden: 24, magie: 70 },
]

export const AKTIONEN: Aktion[] = [
  {
    id: 'vorlesung', name: 'Vorlesung besuchen', bild: 'buch', gruppe: 'Studium', phasen: [0, 1], frage: 'Welches Fach?',
    info: () => 'Lernstand und Wissen steigen', wenn: (s) => datum(s.tag).vorlesung,
    wahl: (s) => faecher(s).map((f) => ({ id: f, name: FAECHER[f].name, info: `${LEHRENDE[FAECHER[f].lehrend].name} · Lernstand ${Math.round(s.lernstand[f] ?? 0)}` })),
    tags: () => ['studium', 'lehrende'],
    tue: (s, w) => { const f = w as FachId; lernen(s, f, zwischen(3, 4.4)); uebung(s, 'wissen', 0.8); if (chance(0.3)) gunst(s, FAECHER[f].lehrend, 1); wert(s, 'laune', -0.8); return fuelle(text('vorlesung'), s, { fach: f }) },
  },
  {
    id: 'schwaenzen', name: 'Schwänzen', bild: 'bett', gruppe: 'Ruhe', phasen: [0, 1], info: () => 'Laune hoch, Lernstand runter',
    wenn: (s) => datum(s.tag).vorlesung, tags: () => ['schwaenzen'],
    tue: (s) => { wert(s, 'laune', 5); wert(s, 'gesundheit', 2); lernenAlle(s, -2); gunst(s, FAECHER[aus(faecher(s))].lehrend, -1.5); wert(s, 'ruf', -0.6); s.merker.geschwaenzt = (s.merker.geschwaenzt ?? 0) + 1 },
  },
  {
    id: 'bueffeln', name: 'In der Bibliothek büffeln', bild: 'buch', gruppe: 'Studium', phasen: [0, 1, 2], frage: 'Wofür lernst du?',
    info: () => 'Allein und gründlich', wenn: nichtInFerien,
    wahl: (s) => faecher(s).map((f) => ({ id: f, name: FAECHER[f].name, info: `Lernstand ${Math.round(s.lernstand[f] ?? 0)}` })),
    tags: () => ['studium', 'bibliothek'], tue: (s, w) => { lernen(s, w as FachId, zwischen(3.4, 4.6)); uebung(s, 'wissen', 1); wert(s, 'laune', -1.8) },
  },
  {
    id: 'lerngruppe', name: 'Lerngruppe treffen', bild: 'leute', gruppe: 'Studium', phasen: [1, 2], info: () => 'Alle Fächer ein wenig, dazu Gesellschaft', wenn: nichtInFerien,
    tags: () => ['studium', 'freunde'], tue: (s) => { const f = aus(studierende); lernenAlle(s, 1.4); naehe(s, f.id, 2); uebung(s, 'wissen', 0.5); wert(s, 'laune', 0.6); return fuelle(text('lerngruppe'), s, { figur: f.id }) },
  },
  {
    id: 'zaubern', name: 'Wetterzauber üben', bild: 'blitz', gruppe: 'Studium', phasen: [0, 1, 2],
    info: (s) => { const z = naechsterZauber(s); return z ? `Nächster Zauber: ${z.name} (${Math.floor(s.zauberFortschritt)} %)` : 'Alle Zauber dieses Jahrs gelernt, Magie steigt weiter' },
    tags: () => ['magie'],
    tue: (s) => {
      uebung(s, 'magie', 1.7); wert(s, 'gesundheit', -0.6)
      const z = naechsterZauber(s)
      if (z && s.werte.magie >= z.magie) {
        s.zauberFortschritt += zwischen(9, 14) * (s.wg === 'glashaus' ? 1.35 : 1)
        if (s.zauberFortschritt >= 100) { s.zauberFortschritt = 0; s.zauber.push(z.id); wert(s, 'laune', 5); wert(s, 'ruf', 1); notiz(s, `Neuer Zauber: ${z.name}`); return `Beim elften Versuch gehorcht dir das Wetter. Du beherrschst jetzt „${z.name}“. ${z.text}` }
      } else if (z) return `Für „${z.name}“ fehlt dir noch Kraft (Magie ${z.magie}). Also übst du die Grundlagen, bis dir die Fingerspitzen knistern.`
    },
  },
  {
    id: 'sprechstunde', name: 'Sprechstunde besuchen', bild: 'feder', gruppe: 'Studium', phasen: [1], frage: 'Wessen Tür?', info: () => 'Fachliche Gunst für Empfehlungen', wenn: nichtInFerien,
    wahl: (s) => (Object.keys(LEHRENDE) as LehrId[]).filter((l) => l !== 'odile' && (l !== 'brandvik' || datum(s.tag).jahr >= 5)).map((l) => ({ id: l, name: LEHRENDE[l].name, info: `${LEHRENDE[l].titel} · Gunst ${Math.round(s.gunst[l])}` })),
    tags: () => ['lehrende'],
    tue: (s, w) => {
      const l = w as LehrId
      gunst(s, l, zwischen(2, 4) * (0.6 + s.werte.wissen / 90)); uebung(s, 'wissen', 0.6)
      if (s.gunst[l] >= EMPFEHLUNG_AB && !s.merker['empf_' + l]) {
        s.merker['empf_' + l] = 1; s.merker.empfehlungen = (s.merker.empfehlungen ?? 0) + 1; wert(s, 'ruf', 4); notiz(s, `Empfehlung von ${LEHRENDE[l].name}`)
        return `${LEHRENDE[l].name} hört dir lange zu, zieht dann Briefpapier aus der Schublade und schreibt dir eine Empfehlung. „Machen Sie etwas Kluges damit.“`
      }
      return fuelle(text('sprechstunde'), s, {}).replace('{L}', LEHRENDE[l].name)
    },
  },
  {
    id: 'privat', name: 'Privatunterricht nehmen', bild: 'feder', gruppe: 'Studium', phasen: [1, 2], frage: 'Bei wem?', info: () => 'Kostet 6 Tropfen, bringt viel im Fach',
    wenn: (s) => nichtInFerien(s) && faecher(s).some((f) => s.gunst[FAECHER[f].lehrend] >= PRIVAT_AB), gesperrt: pleite(6),
    wahl: (s) => faecher(s).filter((f) => s.gunst[FAECHER[f].lehrend] >= PRIVAT_AB).map((f) => ({ id: f, name: LEHRENDE[FAECHER[f].lehrend].name, info: FAECHER[f].name })),
    tags: () => ['lehrende'], tue: (s, w) => { wert(s, 'geld', -6); lernen(s, w as FachId, 13); uebung(s, 'wissen', 2); uebung(s, 'magie', 1.5) },
  },
  {
    id: 'odile', name: 'Unterricht bei Odile Ferrant', bild: 'mond', gruppe: 'Studium', phasen: [2],
    info: (s) => (s.odile.offen ? `Stunde ${s.odile.stunden + 1} im Nordturm` : 'Braucht Ruf 30, Magie 25 und eine Empfehlung'),
    gesperrt: (s) => {
      if (s.odile.offen) return s.tag - (s.merker.odileTag ?? -99) < 6 ? 'Sie empfängt dich nur einmal pro Woche' : null
      if (s.tag - (s.merker.odileAbgelehnt ?? -99) < 28) return 'Sie hat dich weggeschickt. Versuch es nächsten Monat'
      return s.werte.ruf >= 30 && s.werte.magie >= 25 && hatEmpfehlung(s) ? null : 'Braucht Ruf 30, Magie 25 und eine Empfehlung'
    },
    tags: () => [],
    tue: (s) => {
      if (!s.odile.offen) { einreihen(s, 'odile-bitte'); return 'Du steigst die Wendeltreppe zum Nordturm hinauf. Vor der letzten Tür liegt Salz.' }
      s.odile.stunden++; s.merker.odileTag = s.tag
      gunst(s, 'odile', 2); uebung(s, 'magie', 4); uebung(s, 'wissen', 1.5); wert(s, 'gesundheit', -2)
      const n = ODILE_KAPITEL[s.odile.kapitel]
      if (n && datum(s.tag).jahr >= n.jahr && s.odile.stunden >= n.stunden && s.werte.magie >= n.magie) einreihen(s, `odile-${s.odile.kapitel + 1}`)
      else if (n) return text('odile') + (datum(s.tag).jahr < n.jahr ? ' Mehr über die Stimmen will sie dir erst nächstes Jahr zumuten.' : s.werte.magie < n.magie ? ` „Werden Sie erst kräftiger“, sagt sie. (Magie ${n.magie})` : '')
    },
  },
  {
    id: 'treffen', name: 'Zeit mit jemandem verbringen', bild: 'leute', gruppe: 'Leute', phasen: [1, 2], frage: 'Wen triffst du?', info: () => 'Freundschaften pflegen',
    wahl: (s) => personen(s), figur: (w) => w, tags: (s, w) => (s.partner === w ? ['freunde', 'dating'] : ['freunde']),
    tue: (s, w) => {
      const id = w!; const geschenk = s.dinge.geschenk
      naehe(s, id, zwischen(3, 6) * (1 - Math.max(0, bezug(s, id).naehe) / 130)); wert(s, 'laune', s.wg === 'dachboden' ? 5 : 3.5)
      if (s.partner === id) romantik(s, id, 4)
      if (geschenk) { s.dinge.geschenk--; naehe(s, id, 9); return fuelle('Du überreichst {F} das Glas mit Sommerregen. {Er} hält es ans Ohr, lauscht und lässt es den ganzen Abend nicht mehr los.', s, { figur: id }) }
      return fuelle(text(bezug(s, id).naehe < 0 ? 'treffen_kalt' : s.partner === id ? 'treffen_partner' : 'treffen'), s, { figur: id })
    },
  },
  {
    id: 'party', name: 'Auf eine Party gehen', bild: 'fest', gruppe: 'Leute', phasen: [2], info: () => 'Laune, Leute und ein schwerer Kopf', tags: () => ['party'],
    tue: (s) => { const f = aus(studierende); wert(s, 'laune', s.wg === 'dachboden' ? 9 : 6.5); uebung(s, 'ausstrahlung', 1.8); wert(s, 'gesundheit', -4); wert(s, 'geld', -3); naehe(s, f.id, 3); s.merker.partys = (s.merker.partys ?? 0) + 1; return fuelle(text('party'), s, { figur: f.id }) },
  },
  {
    id: 'date', name: 'Verabredung in Unterwind', bild: 'herz', gruppe: 'Leute', phasen: [1, 2], frage: 'Mit wem?',
    info: () => 'Mit Leuten aus Aufwind oder deiner Beziehung', wenn: (s) => dateListe(s).length > 0,
    wahl: (s) => dateListe(s).map((id) => ({ id, name: figur(id)!.name, info: s.partner === id ? 'Ihr seid zusammen' : figur(id)!.beruf ?? 'Sturmwarte' })),
    figur: (w) => w, tags: () => [], tue: (s, w) => { einreihen(s, 'date-wohin', { figur: w }); return fuelle('Du triffst {F} am Fuß der Klippentreppe.', s, { figur: w }) },
  },
  {
    id: 'streich', name: 'Einen Streich spielen', bild: 'maske', gruppe: 'Leute', phasen: [2], frage: 'Wen trifft es?', info: () => 'Lustig, solange du nicht erwischt wirst',
    wahl: (s) => personen(s, studierende).reverse(), figur: (w) => w, tags: () => [], tue: (s, w) => { einreihen(s, aus(['streich-1', 'streich-2', 'streich-3']), { figur: w }); return 'Du wartest, bis die Lampen im Gang erloschen sind.' },
  },
  {
    id: 'duell', name: 'Zum Wetterduell fordern', bild: 'blitz', gruppe: 'Leute', phasen: [1, 2], frage: 'Wen forderst du?', info: () => 'Nur mit Rivalen. Ruf zu gewinnen und zu verlieren',
    wenn: (s) => studierende.some((f) => bezug(s, f.id).naehe <= -8), gesperrt: (s) => (s.tag - (s.gesehen.duell ?? -99) < 7 ? 'Der Duellkreis ist diese Woche gesperrt' : null),
    wahl: (s) => personen(s, studierende.filter((f) => bezug(s, f.id).naehe <= -8)).reverse(), figur: (w) => w, tags: () => [], tue: (s, w) => { einreihen(s, 'duell', { figur: w }); return fuelle('Du wirfst {F} einen nassen Handschuh vor die Füße. So macht man das hier.', s, { figur: w }) },
  },
  {
    id: 'amt', name: 'Amtsgeschäfte führen', bild: 'feder', gruppe: 'Leute', phasen: [1, 2], info: (s) => `Pflicht, zuletzt vor ${s.tag - s.amtZuletzt} Tagen`, wenn: (s) => !!s.amt,
    tags: () => ['amt'], tue: (s) => { s.amtZuletzt = s.tag; uebung(s, 'ausstrahlung', 1.6); wert(s, 'ruf', 1.6); wert(s, 'laune', -1.5); s.merker.amtsarbeit = (s.merker.amtsarbeit ?? 0) + 1; return text(s.amt === 'rat' ? 'amt_rat' : 'amt_wg') },
  },
  {
    id: 'antrag', name: 'Amtsrecht nutzen', bild: 'feder', gruppe: 'Leute', phasen: [1], info: () => 'Einmal im Monat etwas durchsetzen', wenn: (s) => !!s.amt,
    gesperrt: (s) => (s.tag - (s.merker.antragTag ?? -99) < 28 ? 'Nur einmal im Monat' : null), tags: () => [], tue: (s) => { s.merker.antragTag = s.tag; s.amtZuletzt = s.tag; einreihen(s, s.amt === 'rat' ? 'antrag-rat' : 'antrag-wg'); return 'Du ziehst das Protokollbuch heran und spitzt den Bleistift.' },
  },
  {
    id: 'training', name: 'Blitzfang trainieren', bild: 'drachen', gruppe: 'Draußen', phasen: [0, 1], info: (s) => (s.blitz.kader ? `Training ${Math.round(s.blitz.training)}, ${s.blitz.stamm ? 'Stammplatz' : 'Ersatzbank'}` : 'Meldet dich fürs nächste Probespiel an'),
    tags: () => ['blitzfang'],
    tue: (s) => {
      const neu = !s.blitz.angemeldet; s.blitz.angemeldet = true
      trainieren(s, zwischen(2.6, 3.8) * (s.wetter === 'gewitter' ? 1.4 : 1)); wert(s, 'gesundheit', chance(0.12) ? -7 : 1.5); wert(s, 'laune', 1)
      if (neu) return 'Du trägst dich in die Liste am Dachaufgang ein: Probespiel für die Querschläger, 12. Nebelmond oder 10. Taumond. Dann drückt dir jemand eine Lenkleine in die Hand.'
    },
  },
  {
    id: 'wetterfang', name: 'Wetter einfangen', bild: 'glas', gruppe: 'Draußen', phasen: [0, 1, 2], info: (s) => `Heute: ${WETTER[s.wetter].name}. Bringt Magie und etwas Geld`, tags: () => ['klippe', 'magie'],
    tue: (s) => { const w = WETTERFANG[s.wetter]; uebung(s, 'magie', w.magie * (s.dinge.fernrohr ? 1.3 : 1)); wert(s, 'geld', (w.geld + wuerfel() * 3) * 0.4); wert(s, 'gesundheit', w.gesundheit); return w.text },
  },
  { id: 'spaziergang', name: 'Klippenweg laufen', bild: 'berg', gruppe: 'Draußen', phasen: [0, 1, 2], info: () => 'Gesundheit und ein klarer Kopf', tags: () => ['klippe'], tue: (s) => { wert(s, 'gesundheit', 4); wert(s, 'laune', s.dinge.boot ? 4.5 : 1.5); if (s.dinge.boot && chance(0.5)) return 'Heute nimmst du das Boot. Das rote Segel fängt den Abendwind, und eine Weile gehört dir die ganze Bucht.' } },
  { id: 'chor', name: 'Im Windchor singen', bild: 'note', gruppe: 'Draußen', phasen: [1, 2], info: () => 'Ausstrahlung steigt, Nachbarn leiden', tags: () => ['chor'], tue: (s) => { uebung(s, 'ausstrahlung', 2.4); wert(s, 'laune', 2) } },
  {
    id: 'job', name: 'Schicht arbeiten', bild: 'muenze', gruppe: 'Geld & Stadt', phasen: [1, 2], info: (s) => `${JOBS[s.job!].name}: rund ${lohn(s)} Tropfen`, wenn: (s) => !!s.job, 
    gesperrt: (s) => (s.job === 'schmuggel' && s.phase !== 2 ? 'Geschmuggelt wird nur nachts' : schichtenDieseWoche(s) >= 4 ? 'Vier Schichten pro Woche sind genug' : null),
    tags: (s) => ['job-' + s.job], tue: (s) => {
      const j = s.job!; const n = schichtenDieseWoche(s) + 1; s.merker.schichtWoche = Math.floor(s.tag / 7); s.merker.schichtZahl = n; wert(s, 'geld', lohn(s) + zwischen(-1, 2)); s.schichten[j]++; wert(s, 'laune', -1.5)
      if (j === 'schmuggel') { wert(s, 'gesundheit', -2); if (chance(0.07)) einreihen(s, 'razzia') }
      else if (j === 'drachen') { trainieren(s, 1); uebung(s, 'gesundheit', 1) } else uebung(s, JOBS[j].wert, 1)
      return text('job_' + j)
    },
  },
  {
    id: 'jobsuche', name: 'Job suchen oder wechseln', bild: 'muenze', gruppe: 'Geld & Stadt', phasen: [1], frage: 'Wo bewirbst du dich?', info: (s) => (s.job ? `Jetzt: ${JOBS[s.job].name}` : 'Vier Türen in Unterwind stehen offen'),
    wahl: (s) => [...(Object.keys(JOBS) as JobId[]).filter((j) => j !== s.job).map((j) => ({ id: j, name: JOBS[j].name, info: `${JOBS[j].ort}. ${JOBS[j].text}`, gesperrt: j === 'schmuggel' && s.werte.ausstrahlung < 20 ? 'Dort traut man dir noch nicht (Ausstrahlung 20)' : undefined })), ...(s.job ? [{ id: 'keiner', name: 'Kündigen', info: 'Mehr Zeit, weniger Tropfen' }] : [])],
    tags: () => ['stadt'], tue: (s, w) => { if (w === 'keiner') { s.job = null; return 'Du gibst deine Schürze zurück. Man klopft dir auf die Schulter, etwas zu erleichtert.' } s.job = w as JobId; notiz(s, `Neuer Job: ${JOBS[s.job].name}`); return `Probearbeiten, Handschlag, fertig. Ab jetzt kannst du nachmittags und nachts Schichten übernehmen: ${JOBS[s.job].name}, ${JOBS[s.job].ort}.` },
  },
  {
    id: 'laden', name: 'Läden in Unterwind', bild: 'haus', gruppe: 'Geld & Stadt', phasen: [1], frage: 'Was kaufst du?', info: () => 'Mäntel, Atlanten, Tonikum und Geschenke',
    wahl: (s) => ladenListe(s, false), tags: () => ['stadt'], tue: (s, w) => kaufe(s, w!),
  },
  {
    id: 'schwarzmarkt', name: 'Schwarzmarkt am dritten Steg', bild: 'maske', gruppe: 'Geld & Stadt', phasen: [2], frage: 'Was darf es sein?', info: () => 'Verbotenes in kleinen Mengen',
    wahl: (s) => ladenListe(s, true), tags: () => ['schwarzmarkt'], tue: (s, w) => kaufe(s, w!),
  },
  { id: 'cafe', name: 'Im Café Pegelstand sitzen', bild: 'tasse', gruppe: 'Geld & Stadt', phasen: [0, 1], info: () => 'Kostet 3 Tropfen, hebt die Laune', gesperrt: pleite(3), tags: () => ['stadt'], tue: (s) => { wert(s, 'geld', -3); wert(s, 'laune', 5); uebung(s, 'ausstrahlung', 0.6) } },
  { id: 'heimfahrt', name: 'Zuhause besuchen', bild: 'haus', gruppe: 'Ruhe', phasen: [0, 1], info: () => 'Nur in den Ferien', wenn: (s) => datum(s.tag).ferien, tags: () => ['ferien'], tue: (s) => { wert(s, 'laune', 4); wert(s, 'gesundheit', 3); return text('heim_' + s.herkunft) } },
  { id: 'schlafen', name: 'Früh schlafen gehen', bild: 'bett', gruppe: 'Ruhe', phasen: [2], info: () => 'Gesundheit und Laune erholen sich', tags: () => ['schlaf', 'wg'], tue: (s) => { wert(s, 'gesundheit', 6); wert(s, 'laune', 2.5) } },
  { id: 'wgabend', name: 'WG-Abend', bild: 'tasse', gruppe: 'Ruhe', phasen: [2], info: () => 'Kochen, spülen, streiten, lachen', tags: () => ['wg', 'freunde'], tue: (s) => { for (const f of studierende.filter((x) => x.wg === s.wg)) naehe(s, f.id, 1.4); wert(s, 'laune', 4); wert(s, 'gesundheit', 1); return text('wg_' + s.wg) } },
]

export const hatEmpfehlung = (s: Spiel) => (s.merker.empfehlungen ?? 0) > 0
export const naechsterZauber = (s: Spiel) => ZAUBER.find((z) => !s.zauber.includes(z.id) && z.jahr <= datum(s.tag).jahr)
const schichtenDieseWoche = (s: Spiel) => (s.merker.schichtWoche === Math.floor(s.tag / 7) ? s.merker.schichtZahl ?? 0 : 0)
export const lohn = (s: Spiel) => { const j = s.job!; return Math.round(JOBS[j].lohn * (1 + Math.min(0.8, s.schichten[j] / 120)) * (s.wg === 'kesselraum' ? 1.25 : 1)) }
export const dateListe = (s: Spiel) => [...new Set([...(s.partner ? [s.partner] : []), ...s.aufwind.matches])]
const ladenListe = (s: Spiel, markt: boolean): Wahl[] => LADEN.filter((l) => !!l.markt === markt).map((l) => ({
  id: l.id, name: `${l.name} · ${l.preis} Tropfen`, info: l.text, gesperrt: l.dauerhaft && s.dinge[l.id] ? 'Hast du schon' : s.werte.geld < l.preis ? 'Zu teuer für dich' : undefined,
}))
function kaufe(s: Spiel, id: string): string {
  const l = LADEN.find((x) => x.id === id)!
  wert(s, 'geld', -l.preis)
  switch (id) {
    case 'tonikum': wert(s, 'gesundheit', 14); return 'Du trinkst das Tonikum in einem Zug und siehst kurz deine Urgroßmutter. Sie nickt.'
    case 'wachwetter': uebung(s, 'magie', 6); wert(s, 'gesundheit', -8); if (chance(0.12)) verwarnen(s, 1); return 'Das Fläschchen knistert beim Öffnen. Zwei Stunden lang hörst du Farben und wirfst Funken bis zum anderen Steg.'
    case 'rufrauch': if (chance(0.78)) { wert(s, 'ruf', 8); return 'Am nächsten Tag erzählt man sich, du hättest einen Orkan niedergestarrt. Du widersprichst nicht.' } wert(s, 'ruf', -7); return 'Das Gerücht gerät schief. Nun heißt es, du hättest vor einem Orkan geweint.'
    case 'mantel': wert(s, 'ausstrahlung', 6); break
    case 'geschenk': break
  }
  s.dinge[id] = (s.dinge[id] ?? 0) + 1
  return `Du trägst deinen Einkauf in Zeitungspapier nach Hause: ${l.name}. ${l.text}`
}

export const verfuegbar = (s: Spiel, p: Phase) => AKTIONEN.filter((a) => a.phasen.includes(p) && (!a.wenn || a.wenn(s)))
export const sperre = (s: Spiel, a: Aktion) => a.gesperrt?.(s) ?? null

export interface KiWunsch { an: boolean }
/** Führt eine Aktion für die aktuelle Tageskarte aus. `still` = im Zeitraffer, ohne Zufallsereignis. */
export function fuehreAus(s: Spiel, id: string, w?: string, ki: KiWunsch = { an: false }, still = false): boolean {
  const a = AKTIONEN.find((x) => x.id === id)
  if (!a || s.phase === 3 || s.aktuell || s.ende || !a.phasen.includes(s.phase) || (a.wenn && !a.wenn(s)) || sperre(s, a)) return false
  if (a.wahl) { const o = a.wahl(s).find((x) => x.id === w); if (!o || o.gesperrt) return false }
  const p = s.phase
  const vorher = schnappschuss(s)
  const eigen = a.tue(s, w)
  if (p === 2 && id !== 'schlafen' && id !== 'wgabend') wert(s, 'gesundheit', -2)
  const wahlName = a.wahl && w && !['laden', 'schwarzmarkt', 'jobsuche'].includes(id) ? `: ${a.wahl(s).find((x) => x.id === w)?.name ?? vorname(w)}` : ''
  s.karten[p] = { titel: a.name + wahlName, text: eigen ?? text(id), aenderungen: unterschied(vorher, s) }
  s.phase = (p + 1) as Phase | 3
  if (still) return true
  if (!s.warteschlange.length && chance(0.42)) {
    const e = zufallsEreignis(s, a.tags(s, w))
    if (e) {
      const ersatz = { id: e.id, k: a.figur?.(w) && e.figur ? { figur: a.figur(w) } : {} }
      if (ki.an && chance(0.4)) s.aktuell = { art: 'kiLaedt', auftrag: { art: 'ereignis', taetigkeit: `${PHASEN[p]}: ${a.name}${wahlName}` }, ersatz, nr: ++s.kiNr }
      else einreihen(s, ersatz.id, ersatz.k)
    }
  }
  oeffnen(s)
  return true
}

/** "Etwas anderes tun": die KI deutet den Text, ohne KI folgt ein passendes festes Ereignis. */
export function freieAktion(s: Spiel, eingabe: string, kiAn: boolean) {
  if (s.phase === 3 || s.aktuell) return
  const p = s.phase
  const t = eingabe.toLowerCase()
  const tags = STICHWORTE.filter(([r]) => r.test(t)).flatMap(([, x]) => x)
  const e = zufallsEreignis(s, tags.length ? tags : ['klippe', 'wg', 'stadt', 'freunde']) ?? zufallsEreignis(s, ['klippe', 'wg', 'stadt', 'freunde', 'studium', 'magie'])
  s.karten[p] = { titel: 'Eigener Plan', text: `Du nimmst dir vor: „${eingabe}“`, aenderungen: [] }
  s.phase = (p + 1) as Phase | 3
  const ersatz = { id: e?.id ?? 'fundstueck', k: {} }
  if (kiAn) s.aktuell = { art: 'kiLaedt', auftrag: { art: 'frei', eingabe }, ersatz, nr: ++s.kiNr }
  else { einreihen(s, ersatz.id); oeffnen(s) }
}
const STICHWORTE: [RegExp, string[]][] = [
  [/lern|buch|bibliothek|vorlesung|studier|prüf/, ['studium', 'bibliothek']], [/zauber|magie|wetter|blitz|glas/, ['magie', 'klippe']],
  [/party|feier|trink|tanz/, ['party']], [/stadt|hafen|laden|unterwind|café|kauf/, ['stadt']], [/schmuggel|markt|klau|einbrech/, ['schwarzmarkt']],
  [/prof|odile|lehr|rektor/, ['lehrende']], [/freund|treff|rede|besuch/, ['freunde']], [/schlaf|koch|wg|putz|zimmer/, ['wg']], [/klippe|meer|wolke|spazier|dach|turm/, ['klippe']], [/drachen|training|sport/, ['blitzfang']], [/sing|chor|musik/, ['chor']],
]

export const ROUTINEN: Record<string, { name: string; info: string; plan: (s: Spiel) => string[] }> = {
  fleissig: { name: 'Fleißig', info: 'Vorlesung, büffeln, früh ins Bett', plan: (s) => [aus(['bueffeln', 'vorlesung', 'sprechstunde', 'lerngruppe']), s.phase === 2 ? 'schlafen' : 'zaubern'] },
  ausgewogen: { name: 'Ausgewogen', info: 'Von allem etwas', plan: (s) => (s.phase === 2 ? [aus(['schlafen', 'schlafen', 'wgabend', 'zaubern', 'treffen'])] : [aus(['treffen', 'zaubern', 'wetterfang', 'spaziergang', 'chor', 'bueffeln', ...(s.blitz.kader ? ['training', 'training'] : [])])]) },
  gesellig: { name: 'Gesellig', info: 'Freunde, Partys, wenig Bücher', plan: (s) => (s.phase === 2 ? [aus(['party', 'wgabend', 'treffen', 'schlafen'])] : [aus(['treffen', 'cafe', 'chor'])]) },
  arbeit: { name: 'Arbeitsam', info: 'Schichten schieben oder Wetter verkaufen', plan: (s) => (s.phase === 2 && s.job !== 'schmuggel' ? ['schlafen'] : [s.job && (s.phase === 2) === (s.job === 'schmuggel') && schichtenDieseWoche(s) < 4 ? 'job' : 'wetterfang']) },
  training: { name: 'Blitzfang', info: 'Jeden Nachmittag aufs Dach', plan: (s) => (s.phase === 2 ? ['schlafen'] : ['training']) },
}

/** Mehrere Tage nach einer Routine ablaufen lassen. Hält an, sobald etwas Wichtiges ansteht. */
export function ueberspringe(s: Spiel, tage: number, routine: string) {
  if (s.aktuell || s.ende) return
  const vorher = schnappschuss(s)
  const fachJetzt = datum(s.tag).semester
  const von = s.tag
  const zauberVorher = s.zauber.length
  let grund = 'Die Zeit ist um.'
  for (let i = 0; i < tage; i++) {
    while (s.phase !== 3) {
      const d = datum(s.tag)
      let plan = s.phase === 0 && d.vorlesung ? ['vorlesung'] : ROUTINEN[routine].plan(s)
      if (s.werte.gesundheit < 32) plan = [s.phase === 2 ? 'schlafen' : 'spaziergang']
      else if (s.werte.laune < 25) plan = [s.phase === 2 ? 'wgabend' : 'treffen']
      if (s.amt && s.phase === 1 && !d.ferien && s.tag - s.amtZuletzt > 11) plan = ['amt']
      const getan = [...plan, 'spaziergang'].some((id) => {
        const a = AKTIONEN.find((x) => x.id === id)!
        const wahl = a.wahl?.(s).filter((x) => !x.gesperrt)
        const w = !wahl ? undefined : id === 'vorlesung' || id === 'bueffeln' ? [...faecher(s)].sort((x, y) => (s.lernstand[x] ?? 0) - (s.lernstand[y] ?? 0))[0] : id === 'treffen' ? (s.partner && chance(0.5) ? s.partner : aus(wahl.slice(0, 6)).id) : wahl.length ? aus(wahl).id : undefined
        return fuehreAus(s, id, w, undefined, true)
      })
      if (!getan) s.phase = 3
    }
    if (!s.warteschlange.length && chance(0.045)) { const e = zufallsEreignis(s, ['wg', 'freunde', 'studium', 'klippe', 'stadt', ...(s.partner ? ['dating'] : [])]); if (e) einreihen(s, e.id) }
    if (s.warteschlange.length) { grund = 'Es ist etwas passiert.'; break }
    naechsterTag(s)
    if (s.aktuell) { grund = `Halt am ${kurzDatum(s.tag)}: Es steht etwas an.`; break }
  }
  const n = s.tag - von
  // Beim Semesterwechsel ist ein Vergleich des Lernstands sinnlos
  const aend = unterschied(vorher, s).filter((a) => a.name !== 'Lernstand' || datum(s.tag).semester === fachJetzt).slice(0, 12)
  const gelernt = s.zauber.slice(zauberVorher).map((z) => ZAUBER.find((x) => x.id === z)!.name)
  const wartend = s.aktuell as Spiel['aktuell']
  if (wartend?.art === 'ereignis') s.warteschlange.unshift({ id: wartend.id, k: wartend.k })
  s.aktuell = { art: 'zeitraffer', tage: n, grund, aenderungen: aend, text: [n === 0 ? 'Der Tag vergeht wie von selbst.' : `${n} ${n === 1 ? 'Tag ist' : 'Tage sind'} vergangen, Routine „${ROUTINEN[routine].name}“.`, ...(gelernt.length ? [`Neu gelernt: ${gelernt.join(', ')}.`] : [])] }
}

// ---------- Aufwind ----------
export const WISCHE_PRO_TAG = 6
export const profile = (s: Spiel) => FIGUREN.filter((f) => !s.aufwind.angesehen.includes(f.id) && !s.aufwind.matches.includes(f.id) && f.id !== s.partner && (s.orientierung === 'niemand' ? true : passt(s, f)))
export function wische(s: Spiel, id: string, ja: boolean): 'match' | 'nein' | 'weg' {
  if (s.aufwind.wischTag !== s.tag) { s.aufwind.wischTag = s.tag; s.aufwind.wische = 0 }
  if (s.aufwind.wische >= WISCHE_PRO_TAG) return 'nein'
  s.aufwind.wische++
  s.aufwind.angesehen.push(id)
  if (!ja) return 'weg'
  const p = 0.32 + s.werte.ausstrahlung / 170 + Math.max(-0.25, bezug(s, id).naehe / 160)
  if (!chance(p)) return 'nein'
  s.aufwind.matches.push(id)
  naehe(s, id, 4); romantik(s, id, 8)
  notiz(s, `Aufwind-Treffer mit ${vorname(id)}`)
  return 'match'
}
/** Beziehungsfrage, Trennung: kostet keine Tageskarte. */
export function beziehungsfrage(s: Spiel, id: string) { if (!s.aktuell) { einreihen(s, 'frage-beziehung', { figur: id }); oeffnen(s) } }
export function schlussMachen(s: Spiel) { if (!s.partner || s.aktuell) return; einreihen(s, 'trennung-selbst', { figur: s.partner }); oeffnen(s) }
export { mit, trennen }

export const chatFrei = (s: Spiel, id: string) => s.aufwind.chatTag[id] !== s.tag && !s.aufwind.offen[id]
export function festerChat(s: Spiel, id: string) {
  const frei = Array.from({ length: ANZAHL_THEMEN }, (_, i) => i)
  const neu = frei.filter((i) => s.gesehen[`chat-${id}-${i}`] === undefined)
  const n = !(s.aufwind.chats[id]?.length) ? 0 : aus(neu.length ? neu : frei)
  s.gesehen[`chat-${id}-${n}`] = s.tag
  return thema(n, id, vorname(id))
}
/** Eine Nachricht der anderen Person ist angekommen, mit Antwortmöglichkeiten. */
export function chatEmpfangen(s: Spiel, id: string, e: KiEreignis) {
  if (!chatFrei(s, id)) return
  s.aufwind.chatTag[id] = s.tag
  s.aufwind.offen[id] = e
  ;(s.aufwind.chats[id] ??= []).push({ von: 'andere', text: e.text })
}
export function chatAntworten(s: Spiel, id: string, i: number) {
  const o = s.aufwind.offen[id]?.optionen[i]
  if (!o) return
  s.aufwind.offen[id] = null
  const c = (s.aufwind.chats[id] ??= [])
  c.push({ von: 'ich', text: o.text }, { von: 'andere', text: o.ergebnis })
  if (c.length > 60) c.splice(0, c.length - 60)
  for (const [w, d] of Object.entries(o.werte)) wert(s, w as 'laune', Math.max(-4, Math.min(4, d)))
  const d = Math.max(-8, Math.min(8, o.naehe))
  naehe(s, id, d); romantik(s, id, d > 0 ? d * 0.8 + 1 : d)
}
