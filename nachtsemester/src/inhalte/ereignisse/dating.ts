import type { Ereignis, Kontext, Spiel } from '../../logik/typen'
import { bezug, einreihen, notiz, passt, planen, romantik, trennen, wert } from '../../logik/kern'
import { figur, vorname } from '../figuren'
import { ORTE } from '../welt'
import { aus, chance } from '../../logik/zufall'

const DATES = ['date-regenschirm', 'date-stille', 'date-ex', 'date-drachen', 'date-rechnung', 'date-geschichte', 'date-karaoke', 'date-leuchtfeuer']
const AUSFLUEGE = ['ausflug-boot', 'ausflug-regen', 'ausflug-gespraech']
const flamme = (n: number) => (s: Spiel, k: Kontext) => !!k.figur && bezug(s, k.figur).romantik >= n

/** Nach jedem Date: Wer in einer Beziehung ist und jemand anderen trifft, riskiert Eifersucht. */
function dateBeginn(ort: string) {
  return (s: Spiel, k: Kontext) => {
    const o = ORTE.find((x) => x.id === ort)!
    wert(s, 'geld', -o.preis)
    if (s.partner && s.partner !== k.figur && chance(0.5)) planen(s, 'eifersucht', [2, 7])
    const alle = passt(s, figur(k.figur!)!) ? DATES : AUSFLUEGE
    const frisch = alle.filter((d) => s.tag - (s.gesehen[d] ?? -999) > 40)
    einreihen(s, aus(frisch.length ? frisch : alle), { figur: k.figur, ort }, true)
  }
}
const zusammen = (s: Spiel, k: Kontext) => { s.partner = k.figur!; bezug(s, k.figur!).romantik = Math.max(60, bezug(s, k.figur!).romantik); s.merker.beziehungen = (s.merker.beziehungen ?? 0) + 1; notiz(s, `Zusammen mit ${vorname(k.figur!)}`) }

export const dating: Ereignis[] = [
  // Rein freundschaftliche Verabredungen
  {
    id: 'ausflug-boot', titel: 'Ein geliehenes Boot', figur: 'bekannt',
    text: '{ort} habt ihr hinter euch, jetzt liegt am Steg ein Ruderboot mit einem Schild: „Nehmt mich mit.“ {F} hält schon ein Ruder.',
    optionen: [
      { text: 'Losrudern', probe: ['gesundheit', 44], ergebnis: { text: 'Ihr rudert bis zur Nebelbank und zurück und singt dabei unanständig falsch.', naehe: 12, werte: { laune: 8 } }, daneben: { text: 'Ihr rudert im Kreis. Vierzig Minuten lang. {F} nennt es Meditation.', naehe: 10, werte: { laune: 6, gesundheit: -2 } } },
      { text: 'Im vertäuten Boot sitzen bleiben', ergebnis: { text: 'Man kommt auch so ziemlich weit, wenn man gut redet.', naehe: 11, werte: { laune: 5 } } },
    ],
  },
  {
    id: 'ausflug-regen', titel: 'Vom Regen überrascht', figur: 'bekannt',
    text: '{ort}, und natürlich regnet es. {F} zieht dich unter eine Markise, die schon sieben andere Leute und ein nasser Hund bewohnen.',
    optionen: [
      { text: 'Den Hund trocken reiben', ergebnis: { text: 'Dafür wird {F} nass und du auch. Der Hund ist jetzt euer gemeinsamer Bekannter.', naehe: 9, werte: { laune: 7 } } },
      { text: 'Mit allen ein Ratespiel anfangen', probe: ['ausstrahlung', 28], ergebnis: { text: 'Als der Regen aufhört, will niemand gehen.', naehe: 9, werte: { laune: 6, ruf: 3 } }, daneben: { text: 'Nur der Hund macht mit. Er gewinnt.', naehe: 8, werte: { laune: 5 } } },
    ],
  },
  {
    id: 'ausflug-gespraech', titel: 'Was Freundschaft ist', figur: 'bekannt',
    text: '{ort}. „Ich mag das“, sagt {F}. „Dass wir uns treffen und niemand etwas anderes daraus machen muss.“',
    optionen: [
      { text: '„Ich auch. Genau so.“', ergebnis: { text: 'Ihr stoßt darauf an. Es gibt Sätze, nach denen alles leichter wird.', naehe: 14, werte: { laune: 9 } } },
      { text: 'Einen festen Tag im Monat vorschlagen', ergebnis: { text: 'Der erste Freitag. {F} trägt ihn mit Tinte ein, für die nächsten sieben Jahre.', naehe: 13, werte: { laune: 7 } } },
    ],
  },
  {
    id: 'date-wohin', titel: 'Wohin mit {F}?', figur: 'bekannt',
    text: 'Unterwind liegt im Abendlicht, die Laternen gehen eine nach der anderen an. {F} vergräbt die Hände in den Taschen und sieht dich an. „Also. Wohin?“',
    optionen: ORTE.map((o) => ({
      text: `${o.name}${o.preis ? ` (${o.preis} Tropfen)` : ' (kostenlos)'}`,
      braucht: (s: Spiel) => !o.preis || s.werte.geld >= o.preis,
      ergebnis: { text: o.text, wirkung: dateBeginn(o.id) },
    })),
  },
  {
    id: 'date-regenschirm', titel: 'Ein Schirm für zwei', figur: 'bekannt',
    text: '{ort}. Kaum seid ihr da, schüttet es. {F} hat einen Schirm, groß genug für eineinhalb Personen.',
    optionen: [
      { text: 'Nah zusammenrücken', ergebnis: { text: 'Eine halbe Schulter wird bei jedem nass. Der Rest ist überraschend warm.', naehe: 5, romantik: 11, werte: { laune: 6 } } },
      { text: 'Den Schirm zuklappen und lachen', ergebnis: { text: 'Klatschnass rennt ihr durch jede Pfütze. {F} gewinnt.', naehe: 8, romantik: 8, werte: { laune: 8, gesundheit: -2 } } },
      { text: 'Den Regen höflich umleiten', probe: ['magie', 30], ergebnis: { text: 'Ein trockener Pfad öffnet sich vor euch. „Angeberei“, sagt {F} und hakt sich ein.', naehe: 6, romantik: 13 }, daneben: { text: 'Der Regen fällt jetzt waagerecht. {F} lacht Tränen, zum Glück sieht man sie nicht.', naehe: 6, romantik: 4 } },
    ],
  },
  {
    id: 'date-stille', titel: 'Eine Pause im Gespräch', figur: 'bekannt',
    text: '{ort}. Plötzlich ist es still zwischen euch. Nicht unangenehm. Oder doch? {F} schaut in die Tasse, dann zu dir.',
    optionen: [
      { text: 'Die Stille aushalten', ergebnis: { text: 'Nach einer Weile lächelt {F}. „Mit den meisten geht das nicht“, sagt {er}.', naehe: 9, romantik: 9 } },
      { text: 'Etwas Persönliches erzählen', ergebnis: { text: 'Du erzählst vom ersten Tag, vom Koffer, von der Angst. {F} hört so zu, dass du mehr sagst, als du wolltest.', naehe: 11, romantik: 8, werte: { laune: 4 } } },
      { text: 'Einen Witz machen', probe: ['ausstrahlung', 30], ergebnis: { text: '{F} prustet den Kakao quer über den Tisch. Das ist, findest du, ein gutes Zeichen.', naehe: 6, romantik: 10, werte: { laune: 6 } }, daneben: { text: 'Der Witz handelt von einem Fisch. Er stirbt langsam, der Witz.', naehe: 0, romantik: -2, werte: { laune: -3 } } },
    ],
  },
  {
    id: 'date-ex', titel: 'Am Nebentisch', figur: 'bekannt',
    text: '{ort}. {F} erstarrt. Zwei Tische weiter sitzt jemand, den {F} früher sehr geliebt hat. „Nicht hinschauen“, flüstert {er}.',
    optionen: [
      { text: 'Vorschlagen zu gehen', ergebnis: { text: 'Draußen atmet {F} aus. „Danke, dass du nicht gefragt hast.“ Dann erzählt {er} es doch, den ganzen Heimweg lang.', naehe: 11, romantik: 7 } },
      { text: 'Besonders laut Spaß haben', ergebnis: { text: 'Ihr spielt „das glücklichste Paar von Unterwind“, erst als Scherz. Irgendwann merkt keiner mehr, wo der Scherz aufhört.', naehe: 6, romantik: 12, werte: { laune: 6 } } },
      { text: 'Hinübergehen und Hallo sagen', probe: ['ausstrahlung', 38], ergebnis: { text: 'Drei Minuten freundliches Gespräch, und der Schatten ist weg. {F} drückt deine Hand.', naehe: 9, romantik: 9 }, daneben: { text: 'Es wird das längste „Hallo“ deines Lebens. {F} studiert die Speisekarte, auch die Rückseite.', naehe: -6, romantik: -5 } },
    ],
  },
  {
    id: 'date-drachen', titel: 'Der entflogene Drachen', figur: 'bekannt',
    text: '{ort}. Ein Papierdrachen reißt sich los und landet vor euren Füßen. Hinten steht: „Wer mich findet, darf sich etwas wünschen. Laut.“',
    optionen: [
      { text: '„Noch so einen Abend.“', ergebnis: { text: '{F} wird rot. „Das ließe sich einrichten.“', naehe: 6, romantik: 13, werte: { laune: 6 } } },
      { text: '{F} wünschen lassen', ergebnis: { text: '{F} überlegt lange. „Dass du mich nicht vergisst, wenn ihr da oben alle berühmt seid.“', naehe: 9, romantik: 9 } },
      { text: 'Den Drachen zurückbringen', ergebnis: { text: 'Er gehört einem Mädchen mit Zahnlücke. {F} schaut dich an, wie man jemanden anschaut, den man gerade ein bisschen mehr mag.', naehe: 8, romantik: 9, werte: { ruf: 1 } } },
    ],
  },
  {
    id: 'date-rechnung', titel: 'Mit offenem Portemonnaie', figur: 'bekannt',
    text: '{ort}. Ihr greift beide gleichzeitig nach der Rechnung. Das Papier spannt sich. {F} hebt eine Augenbraue.',
    optionen: [
      { text: 'Einladen (6 Tropfen)', braucht: (s) => s.werte.geld >= 6, ergebnis: { text: '„Nächstes Mal ich“, sagt {F}. Du merkst dir vor allem das „nächstes Mal“.', naehe: 5, romantik: 9, werte: { geld: -6 } } },
      { text: 'Teilen', ergebnis: { text: 'Auf den Tropfen genau. {F} mag klare Verhältnisse und gibt dir einen Kuss auf die Wange.', naehe: 7, romantik: 7, werte: { geld: -3 } } },
      { text: 'Darum würfeln', probe: ['laune', 48], ergebnis: { text: 'Du gewinnst. {F} verlangt Revanche und bekommt sie bis spät in die Nacht.', naehe: 9, romantik: 9 }, daneben: { text: 'Du verlierst, dreimal hintereinander. Der Abend ist es wert.', naehe: 8, romantik: 7, werte: { geld: -9 } } },
    ],
  },
  {
    id: 'date-geschichte', titel: 'Wahr oder erfunden', figur: 'bekannt',
    text: '{ort}. {F} schlägt ein Spiel vor: Jeder erzählt drei Dinge über sich, eines davon ist gelogen. „Ich hatte mal eine Möwe. Ich kann rückwärts lesen. Ich bin gerade ziemlich nervös.“',
    optionen: [
      { text: '„Die Möwe ist gelogen.“', ergebnis: { text: '„Gelogen ist das mit dem Lesen“, sagt {F}. Es dauert einen Moment, bis du merkst, was dann alles wahr ist.', naehe: 7, romantik: 12 } },
      { text: '„Du wirkst gar nicht nervös.“', ergebnis: { text: '„Doch“, sagt {F} und zeigt dir die zitternde Hand. Du nimmst sie einfach.', naehe: 8, romantik: 13 } },
      { text: 'Selbst drei Dinge erzählen', ergebnis: { text: '{F} errät die Lüge sofort. „Du schaust dann immer nach links.“ Immer? Seit wann achtet {er} darauf?', naehe: 9, romantik: 10 } },
    ],
  },
  {
    id: 'date-karaoke', titel: 'Freiwillige auf die Bühne', figur: 'bekannt',
    text: '{ort}. Heute ist Bühnenabend, und {F} hat euch beide eingetragen. Heimlich. Der Ansager ruft eure Namen.',
    optionen: [
      { text: 'Mitmachen', probe: ['ausstrahlung', 28], ergebnis: { text: 'Ihr singt ein Seemannslied als Liebeslied. Oder umgekehrt. Man verlangt Zugabe.', naehe: 9, romantik: 11, werte: { ausstrahlung: 3, laune: 8 } }, daneben: { text: 'Ihr vergesst den Text und summt euch durch. Der Hund der Wirtin singt mit.', naehe: 9, romantik: 7, werte: { laune: 6 } } },
      { text: 'Durch den Hinterausgang fliehen', ergebnis: { text: 'Hand in Hand durch die Küche. „Feigling“, keucht {F} begeistert.', naehe: 7, romantik: 10, werte: { laune: 5 } } },
      { text: 'Verärgert sein', ergebnis: { text: '„Ich hätte fragen sollen“, sagt {F}. Stimmt. Der Abend wird trotzdem nicht mehr rund.', naehe: -4, romantik: -4 } },
    ],
  },
  {
    id: 'date-leuchtfeuer', titel: 'Das Leuchtfeuer', figur: 'bekannt',
    text: 'Nach {ort} lauft ihr noch zum Leuchtfeuer. Alle zwölf Sekunden streift euch das Licht. Dazwischen ist es sehr dunkel, und {F} steht sehr nah.',
    optionen: [
      { text: '{F} küssen', braucht: flamme(25), ergebnis: { text: 'Zwölf Sekunden Dunkelheit. Dann Licht. Ihr merkt es nicht.', naehe: 7, romantik: 18, werte: { laune: 12 }, merke: { kuesse: 1 } } },
      { text: 'Die Hand ausstrecken', ergebnis: { text: 'Im nächsten Lichtstreif seht ihr beide auf eure verschränkten Finger, als gehörten sie jemand anderem.', naehe: 7, romantik: 11, werte: { laune: 6 } } },
      { text: 'Nach Sternbildern suchen', ergebnis: { text: 'Ihr erfindet neue: den Schiefen Topf, die Beleidigte Ente. {F} weiß genau, wo die Ente sitzt.', naehe: 11, romantik: 6, werte: { laune: 6 } } },
    ],
  },
  {
    id: 'frage-beziehung', titel: 'Die große Frage', figur: 'bekannt',
    text: '{F} und du steht am Geländer über dem Wolkenmeer. Dein Herz macht Wetter. Du holst Luft.',
    optionen: [
      { text: '„Wollen wir zusammen sein?“', probe: ['naehe', 36], ergebnis: { text: '„Ich dachte schon, du fragst nie“, sagt {F}. Unter euch reißt für einen Moment die Wolkendecke auf.', romantik: 15, naehe: 8, werte: { laune: 14 }, wirkung: (s, k) => { if (s.partner && s.partner !== k.figur) { trennen(s, -30); wert(s, 'ruf', -3) } zusammen(s, k) } }, daneben: { text: '„Ich mag dich sehr“, sagt {F} langsam. „Aber gib mir noch Zeit.“ Es ist kein Nein. Es fühlt sich nur so an.', romantik: -8, werte: { laune: -7 } } },
      { text: 'Ein Gedicht aus Frost ans Geländer schreiben', zauber: 'frostschrift', ergebnis: { text: 'Nur {F} kann es lesen. {Er} liest es zweimal und sagt dann ja, bevor du überhaupt fragst.', romantik: 20, naehe: 10, werte: { laune: 15 }, wirkung: (s, k) => { if (s.partner && s.partner !== k.figur) { trennen(s, -30); wert(s, 'ruf', -3) } zusammen(s, k) } } },
      { text: '„Schönes Wetter heute.“', ergebnis: { text: '„Ja“, sagt {F} nach einer Pause. „Sehr schönes Wetter.“ Ihr schaut beide geradeaus.', naehe: 1, werte: { laune: -2 } } },
    ],
  },
  {
    id: 'trennung-selbst', titel: 'Ein letztes Gespräch', figur: 'partner',
    text: 'Du hast {F} gebeten zu kommen. {F} sieht dein Gesicht und setzt sich, bevor du etwas sagst.',
    optionen: [
      { text: 'Ehrlich und behutsam Schluss machen', ergebnis: { text: 'Ihr weint beide ein wenig. Am Ende sagt {F}: „Lass uns irgendwann wieder Freunde sein. Nur nicht morgen.“', werte: { laune: -8 }, wirkung: (s) => trennen(s, -8) } },
      { text: 'Schnell und kurz', ergebnis: { text: 'Drei Sätze. Der dritte war unnötig hart. {F} geht, ohne die Tür zu schließen.', werte: { laune: -5, ruf: -3 }, wirkung: (s) => trennen(s, -28) } },
      { text: 'Es dir anders überlegen', ergebnis: { text: '„Ich wollte nur sagen, dass ich dich vermisst habe.“ {F} atmet aus. Lange.', romantik: 8, naehe: 4 } },
    ],
  },
  {
    id: 'eifersucht', titel: '{F} hat es gehört', figur: 'partner',
    text: '{F} steht mit verschränkten Armen in deiner Tür. „Unterwind ist klein. Man hat dich gesehen, und zwar nicht allein.“',
    optionen: [
      { text: 'Die Wahrheit sagen', probe: ['naehe', 50], ergebnis: { text: 'Es wird eine lange, laute, dann leise Nacht. Am Morgen sagt {F}: „Noch eine Chance. Eine.“', romantik: -14, naehe: -8, werte: { laune: -6 } }, daneben: { text: '„Danke für die Ehrlichkeit“, sagt {F} und legt deinen Schlüssel auf den Tisch.', werte: { laune: -12 }, wirkung: (s) => trennen(s, -18) } },
      { text: 'Alles abstreiten', probe: ['ausstrahlung', 48], ergebnis: { text: '{F} will dir glauben, also tut {er} es. Du fühlst dich danach schlechter als vorher.', romantik: -6, werte: { laune: -7 }, merke: { gelogen: 1 }, spaeter: { id: 'luege-fliegt-auf', tage: [15, 40] } }, daneben: { text: '„Hör auf“, sagt {F} leise. Das ist schlimmer als Schreien. Es ist vorbei.', werte: { laune: -13, ruf: -4 }, wirkung: (s) => trennen(s, -30) } },
      { text: 'Selbst Schluss machen', ergebnis: { text: 'Vielleicht war es das, was du die ganze Zeit sagen wolltest.', werte: { laune: -7 }, wirkung: (s) => trennen(s, -15) } },
    ],
  },
  {
    id: 'luege-fliegt-auf', titel: 'Eine Lüge kommt zurück', figur: 'partner',
    text: '{F} hält dir eine Kinokarte hin. Zwei Plätze, dein Name, nicht {F}s. „Du hast mir ins Gesicht gelogen.“',
    optionen: [
      { text: 'Um Verzeihung bitten', probe: ['naehe', 72], ergebnis: { text: '{F} zerreißt die Karte. „Das war das letzte Mal, dass ich das kann“, sagt {er}.', romantik: -10, werte: { laune: -8 } }, daneben: { text: 'Manche Risse halten kein Wetter mehr aus. {F} geht.', werte: { laune: -14 }, wirkung: (s) => trennen(s, -30) } },
      { text: '{F} gehen lassen', ergebnis: { text: 'Du hörst die Schritte auf allen vierhundert Stufen.', werte: { laune: -10 }, wirkung: (s) => trennen(s, -20) } },
    ],
  },
  {
    id: 'beziehung-kuehl', titel: 'Es ist kühl geworden', figur: 'partner',
    text: '{F} rührt in einem kalten Tee. „Wir sehen uns kaum noch. Ich weiß nicht mal, was du gerade lernst. Was sind wir eigentlich?“',
    optionen: [
      { text: 'Den Abend freinehmen, nur für euch', ergebnis: { text: 'Ihr geht noch einmal an den Ort eures ersten Treffens. Es ist nicht wie damals. Es ist anders gut.', romantik: 24, naehe: 6, werte: { laune: 5 }, lern: -1 } },
      { text: 'Versprechen, dass es besser wird', ergebnis: { text: '{F} nickt. Versprechen sind ein leichtes Glas, man muss sie bald füllen.', romantik: 10 } },
      { text: 'Zugeben, dass es vorbei ist', ergebnis: { text: 'Keiner ist schuld. Das macht es leichter und trauriger. Ihr umarmt euch lange.', werte: { laune: -7 }, wirkung: (s) => trennen(s, -3) } },
    ],
  },
  {
    id: 'partner-fruehstueck', titel: 'Frühstück mit {F}', bei: ['dating', 'wg', 'freunde'], figur: 'partner', pause: 80,
    text: '{F} hat Frühstück gemacht. Es besteht aus Toast, Mut und einer Kerze, die wohl aus dem Prüfungssaal stammt.',
    optionen: [
      { text: 'Die Vorlesung vergessen', ergebnis: { text: 'Der Vormittag gehört euch, der Stoff den anderen.', romantik: 10, naehe: 4, werte: { laune: 9 }, lern: -2 } },
      { text: 'Beim Essen gemeinsam lernen', ergebnis: { text: '{F} fragt dich ab, für jede richtige Antwort gibt es Marmelade. Du warst nie besser vorbereitet.', romantik: 6, lern: 4 } },
    ],
  },
  {
    id: 'partner-zukunft', titel: 'Und nach der Sturmwarte?', bei: ['dating', 'freunde'], figur: 'partner', wenn: (s) => !!s.partner && s.tag > 280 * 4,
    text: 'Ihr liegt auf dem Dach und zählt Blitze am Horizont. „Und danach?“, fragt {F}. „Nach der Sturmwarte. Kommst du dann noch in meinem Plan vor?“',
    optionen: [
      { text: '„In jeder Zeile.“', ergebnis: { text: '{F} sagt nichts, rückt nur näher. Ein Blitz schreibt etwas an den Himmel, das fast wie „gut“ aussieht.', romantik: 16, naehe: 8, werte: { laune: 10 }, merke: { zukunft: 1 } } },
      { text: '„Ich weiß es ehrlich nicht.“', ergebnis: { text: '„Danke, dass du nicht lügst“, sagt {F}. Es tut trotzdem weh.', romantik: -6, naehe: 4 } },
      { text: 'Einen gemeinsamen Ort erfinden', ergebnis: { text: 'Ein Haus mit rundem Fenster, ein Hund namens Pegel, ein Garten, in dem es nur nachts regnet. Ihr streitet ernsthaft über die Farbe der Tür.', romantik: 13, naehe: 8, werte: { laune: 9 }, merke: { zukunft: 1 } } },
    ],
  },
  {
    id: 'partner-krank', titel: '{F} hat Wetterfieber', bei: ['dating', 'freunde', 'wg', 'studium'], figur: 'partner', pause: 260,
    text: '{F} liegt mit Wetterfieber im Bett. Bei jedem Niesen schneit es im Zimmer. Morgen hast du eigentlich viel vor.',
    optionen: [
      { text: 'Bleiben und Suppe kochen', ergebnis: { text: 'Du schaufelst nebenbei Schnee aus dem Fenster. „Du bist die beste Medizin“, sagt {F}, „nach der Suppe.“', romantik: 14, naehe: 9, werte: { gesundheit: -4 } } },
      { text: 'Tonikum hinstellen und gehen', ergebnis: { text: '{F} bedankt sich. Etwas leiser als sonst.', romantik: -5, naehe: -2 } },
    ],
  },
  {
    id: 'fremder-blick', titel: 'Ein Blick zu lang', bei: ['party'], figur: 'cosima', wenn: (s) => !!s.partner && s.partner !== 'cosima',
    text: 'Auf der Party lehnt sich Cosima neben dich an die Wand. „Du und ich“, sagt sie, „wir wären unerträglich erfolgreich.“ {partner} steht auf der anderen Seite des Raums.',
    optionen: [
      { text: 'Freundlich abwinken', ergebnis: { text: 'Cosima hebt ihr Glas. „Guter Geschmack. Ihr beide.“ Später tanzt du mit {partner}, bis die Kerzen aus sind.', naehe: 3, werte: { laune: 5 }, wirkung: (s) => { if (s.partner) romantik(s, s.partner, 8) } } },
      { text: 'Ein bisschen mitspielen', ergebnis: { text: 'Es ist nur ein Gespräch. Drüben am Fenster sieht es nicht nach „nur“ aus.', naehe: 9, werte: { laune: 4 }, wirkung: (s) => { if (s.partner) romantik(s, s.partner, -6); planen(s, 'eifersucht', [1, 4]) } } },
    ],
  },
  {
    id: 'ex-freund', titel: 'Alte Karten', bei: ['stadt', 'freunde'], wenn: (s) => (s.merker.getrennt ?? 0) > 0, pause: 280,
    text: 'Beim Aufräumen fällt dir eine Kinokarte in die Hand. Reihe sieben, zwei Plätze. Manche Wetterlagen bleiben eben länger.',
    optionen: [
      { text: 'Einen versöhnlichen Brief schreiben', ergebnis: { text: 'Er ist kurz. Die Antwort auch: „Danke. Mir geht es gut. Dir hoffentlich auch.“ Du atmest anders danach.', werte: { laune: 8 } } },
      { text: 'Die Karte in den Wind werfen', ergebnis: { text: 'Sie dreht zwei Runden, dann nimmt das Wolkenmeer sie mit.', werte: { laune: 5 } } },
    ],
  },
]
