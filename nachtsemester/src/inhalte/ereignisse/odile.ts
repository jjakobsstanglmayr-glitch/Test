import type { Ereignis } from '../../logik/typen'
import { notiz } from '../../logik/kern'

const kapitel = (n: number) => (s: Parameters<NonNullable<Ereignis['optionen'][0]['ergebnis']['wirkung']>>[0]) => { s.odile.kapitel = n; notiz(s, `Odiles Geheimnis, Teil ${n} von 7`) }

export const odile: Ereignis[] = [
  {
    id: 'odile-bitte', titel: 'Der Nordturm',
    text: 'Odile Ferrant sitzt mit dem Rücken zur Tür am offenen Fenster. Darunter: nichts als Wolken. „Ich nehme niemanden“, sagt sie. „Alle, die ich genommen habe, wollten Tricks lernen. Was wollen Sie?“',
    optionen: [
      { text: '„Verstehen, was da unten ist.“', probe: ['magie', 24], ergebnis: { text: 'Sie dreht sich um, zum ersten Mal ganz. „Einmal pro Woche, nach Mitternacht. Bringen Sie Handschuhe. Und kein Wort zu den anderen.“', gunst: { odile: 10 }, werte: { laune: 8, ruf: 2 }, wirkung: (s) => { s.odile.offen = true; notiz(s, 'Odile Ferrant unterrichtet dich nun privat.') } }, daneben: { text: 'Sie legt dir ein Glas in die Hand. Es wird grau. „Neugierig genug. Kräftig genug noch nicht. Kommen Sie in einem Monat wieder.“', gunst: { odile: 2 }, wirkung: (s) => { s.merker.odileAbgelehnt = s.tag } } },
      { text: 'Die Empfehlung vorlesen', probe: ['ruf', 34], ergebnis: { text: '„Wer Sie so lobt, lobt sonst niemanden.“ Sie faltet den Brief zusammen. „Gut. Einmal pro Woche, nach Mitternacht.“', gunst: { odile: 6 }, werte: { laune: 7 }, wirkung: (s) => { s.odile.offen = true; notiz(s, 'Odile Ferrant unterrichtet dich nun privat.') } }, daneben: { text: '„Papier“, sagt sie und lässt den Brief aus dem Fenster segeln. „Kommen Sie wieder, wenn man auch ohne Papier von Ihnen spricht.“', wirkung: (s) => { s.merker.odileAbgelehnt = s.tag } } },
      { text: 'Schweigen und mit hinaushorchen', probe: ['magie', 18], ergebnis: { text: 'Minutenlang hört ihr beide dem Wind zu. Dann ein Ton, der nicht zum Wind gehört. Sie sieht, dass du ihn gehört hast. „Mittwochs“, sagt sie heiser. „Nach Mitternacht.“', gunst: { odile: 14 }, merke: { stimmen: 1 }, wirkung: (s) => { s.odile.offen = true; notiz(s, 'Odile Ferrant unterrichtet dich nun privat.') } }, daneben: { text: 'Du hörst nur Wind. Sie seufzt. „Ehrlich immerhin. In einem Monat vielleicht.“', gunst: { odile: 2 }, wirkung: (s) => { s.merker.odileAbgelehnt = s.tag } } },
    ],
  },
  {
    id: 'odile-1', titel: 'I · Die Stimmen', einmalig: true,
    text: 'Nach der Stunde löscht Odile die Lampe nicht. „Ich höre Stimmen“, sagt sie, als ginge es um Rückenschmerzen. „Seit dreißig Jahren, jede Nacht, aus dem Wolkenmeer. Der Arzt sagt, es sei der Wind. Der Arzt schläft bei geschlossenem Fenster.“',
    optionen: [
      { text: '„Was sagen sie?“', ergebnis: { text: '„Alltägliches. Einer sucht seinen Hut. Eine ruft zum Abendessen.“ Sie reibt sich die Augen. „Immer dieselben Sätze. Seit dreißig Jahren dasselbe Abendessen.“', gunst: { odile: 5 }, wirkung: kapitel(1) } },
      { text: '„Ich glaube Ihnen.“', ergebnis: { text: 'Sie nickt nur, aber von da an steht ein zweiter Stuhl am Fenster.', gunst: { odile: 8 }, wirkung: kapitel(1), merke: { odile_vertrauen: 1 } } },
      { text: '„Vielleicht ist es wirklich der Wind.“', ergebnis: { text: '„Vielleicht“, sagt sie. „Dann hat der Wind einen Hut verloren.“', gunst: { odile: 2 }, wirkung: kapitel(1) } },
    ],
  },
  {
    id: 'odile-2', titel: 'II · Das Lot', einmalig: true,
    text: 'Heute steht eine Winde am Fenster, mit dreitausend Metern Mondseide. Ihr lasst ein leeres Glas in die Wolken hinab, bis die Spule fast nackt ist. Als es wieder oben ist, ist es warm. Darin liegt eine Scherbe: blaues Emaille, eine halbe Zahl. Ein Hausnummernschild.',
    optionen: [
      { text: '„Da unten steht eine Stadt.“', ergebnis: { text: '„Oder stand“, sagt Odile. „Das ist die Frage, die mich wach hält: welches von beiden.“', werte: { wissen: 3 }, gunst: { odile: 5 }, wirkung: kapitel(2) } },
      { text: 'Die Scherbe heimlich einstecken', ergebnis: { text: 'In deiner Tasche bleibt sie warm, Tag und Nacht. Manchmal riecht dein Mantel jetzt nach frischem Brot.', merke: { scherbe: 1 }, werte: { magie: 3 }, gunst: { odile: -3 }, wirkung: kapitel(2) } },
      { text: 'Vorschlagen, tiefer zu loten', ergebnis: { text: 'Sie zeigt dir das Seilende. Es ist nicht gerissen. Jemand hat unten einen Knoten hineingemacht, einen sehr ordentlichen.', gunst: { odile: 6 }, werte: { laune: -2 }, wirkung: kapitel(2) } },
    ],
  },
  {
    id: 'odile-3', titel: 'III · Die Möwenklage', einmalig: true,
    text: 'An der Wand hängt die Zeichnung eines Schiffs: die „Möwenklage“, Sturmjägerin, zwölf Mann. „Mein Bruder Aurel stand am Ausguck“, sagt Odile. „Wir jagten den größten Sturm meines Lebens, und er zog uns hinunter. Ich hatte das Messer. Aurel hing am Seil.“\n\nSie schweigt lange. „Eine der Stimmen ist seine. Er ist nicht älter geworden.“',
    optionen: [
      { text: '„Sie haben elf Menschen gerettet.“', ergebnis: { text: '„Das sagt man mir seit dreißig Jahren.“ Sie sieht dich an. „Sie sind die erste Person, die vorher Luft geholt hat.“', gunst: { odile: 9 }, wirkung: kapitel(3), merke: { odile_vertrauen: 1 } } },
      { text: '„Haben Sie je geantwortet?“', ergebnis: { text: '„Einmal.“ Ihre Hand liegt flach auf dem Fensterbrett. „Da haben alle Stimmen gleichzeitig aufgehört. Das war schlimmer.“', gunst: { odile: 6 }, werte: { magie: 2 }, wirkung: kapitel(3) } },
      { text: '„Sie haben ihn abgeschnitten.“', ergebnis: { text: '„Ja“, sagt sie. Sonst nichts. Die Stunde ist zu Ende, aber sie dankt dir für die Genauigkeit.', gunst: { odile: 1 }, wirkung: kapitel(3), merke: { odile_hart: 1 } } },
    ],
  },
  {
    id: 'odile-4', titel: 'IV · Regal vierzig', einmalig: true,
    text: 'Odile führt dich ins verschlossene Archiv, zu den Logbüchern der Gründer. Die Sturmwarte stand nicht immer oben auf der Klippe. Es gab eine Stadt im Tal davor: Altwind.\n\nDie Gründer wollten einen Jahrhundertsturm in ein einziges Glas sperren, groß wie ein Kirchturm. Der letzte Eintrag lautet: „Es hält.“ Darunter, in anderer Schrift: „Nein.“',
    optionen: [
      { text: 'Die Seite kopieren', ergebnis: { text: 'Du schreibst sie in Spiegelschrift in dein Heft. Wer weiß, wann ein Beweis gebraucht wird.', werte: { wissen: 4 }, merke: { beweis: 1 }, wirkung: kapitel(4) } },
      { text: '„Warum weiß das niemand?“', ergebnis: { text: '„Jedes Rektorat hat es gewusst“, sagt Odile. „Und jedes hat beschlossen, dass die Zeit nicht reif sei. Ich auch.“', gunst: { odile: 5 }, wirkung: kapitel(4) } },
      { text: 'Das warme Glas „nichts“ berühren', ergebnis: { text: 'Kein Nichts. Ein Augenblick: Abendlicht, Pflastersteine, ein Kind lacht. Dann hast du wieder Staub an den Fingern und Tränen im Gesicht.', werte: { magie: 5, laune: -3 }, merke: { stimmen: 1 }, wirkung: kapitel(4) } },
    ],
  },
  {
    id: 'odile-5', titel: 'V · Der längste Abend', einmalig: true,
    text: 'Salka Brandvik ist mit im Turm. Sie war einmal ganz unten, für vier Minuten. „Es ist Abend dort“, sagt sie. „Immer noch derselbe. Sie decken den Tisch und merken nicht, dass sie ihn seit zweihundert Jahren decken.“\n\nDas große Glas ist gesprungen, aber nicht zerbrochen. Aus dem Riss tritt ihre angehaltene Zeit. Oben kühlt sie ab und wird zu Wolken.\n\nDas Wetter in euren Gläsern ist ihr Abend.',
    optionen: [
      { text: '„Dann verbrauchen wir ihr Leben.“', ergebnis: { text: 'Niemand widerspricht. Du gehst an diesem Abend an den Regalen vorbei und traust dich nicht, ein Glas anzufassen.', werte: { laune: -5, wissen: 4 }, merke: { gewissen: 1 }, gunst: { odile: 7, brandvik: 8 }, wirkung: kapitel(5) } },
      { text: '„Können wir sie wecken?“', ergebnis: { text: '„Mit einem Ruf vielleicht“, sagt Brandvik. „Oder mit einem Hammer.“ Odile sieht zum ersten Mal hoffnungsvoll aus und dadurch zehn Jahre jünger.', gunst: { odile: 8, brandvik: 6 }, wirkung: kapitel(5) } },
      { text: '„Ohne dieses Wetter gibt es keine Sturmwarte.“', ergebnis: { text: '„Auch das ist wahr“, sagt Odile. „Deshalb schläft hier seit zweihundert Jahren jedes Rektorat schlecht.“', gunst: { odile: 3 }, werte: { ruf: 2 }, merke: { sachlich: 1 }, wirkung: kapitel(5) } },
    ],
  },
  {
    id: 'odile-6', titel: 'VI · Der Pegel', einmalig: true,
    text: 'An der Klippe hat Odile dreißig Jahre lang Kerben geschlagen. Das Wolkenmeer steigt, jedes Jahr eine Handbreit, zuletzt zwei. „In zehn Jahren steht es in den Hörsälen. In zwölf in Unterwind.“ Der Riss wächst. Sie legt die Hand auf die oberste Kerbe. „Nächstes Jahr gehe ich hinunter. Ich würde es nicht von Ihnen verlangen.“',
    optionen: [
      { text: '„Sie gehen nicht allein.“', ergebnis: { text: 'Sie sagt nichts. Sie knotet nur ein zweites Seil an die Winde und prüft es dreimal.', gunst: { odile: 12 }, merke: { begleitung: 1, odile_vertrauen: 1 }, wirkung: kapitel(6) } },
      { text: 'Den Studierendenrat einweihen', ergebnis: { text: 'Erst Gelächter, dann Stille, dann achtzig Freiwillige mit Seilen. Odile ist wütend. Einen Tag lang.', werte: { ruf: 9 }, gunst: { odile: -4 }, merke: { oeffentlich: 1 }, wirkung: kapitel(6) } },
      { text: 'Zeit verlangen, um Zauber zu lernen', ergebnis: { text: '„Lernen Sie rufen“, sagt sie. „Bohren kann jeder.“ Sie schenkt dir ihre alten Notizen zum Tiefenruf.', werte: { magie: 6 }, gunst: { odile: 6 }, wirkung: kapitel(6) } },
    ],
  },
  {
    id: 'odile-7', titel: 'VII · Unter dem Wolkenmeer', einmalig: true,
    text: 'Drei Stunden am Seil durch Weiß. Dann reißt es auf, und unter euch liegt Altwind im Abendlicht. Laternen, Wäscheleinen, der Geruch von Brot. Auf dem Marktplatz steht das Glas, hoch wie ein Turm, mit einem Riss, aus dem leise Wolken steigen.\n\nEin junger Mann im Ölzeug winkt vom Brunnenrand. „Odi! Du bist ja grau geworden.“ Odile lässt das Seil los.\n\nDu stehst vor dem Glas. Es liegt jetzt an dir.',
    optionen: [
      { text: 'Das Glas zerschlagen', ergebnis: { text: 'Ein Ton wie tausend Glocken. Dann läuft die Zeit los: Kinder rennen, Suppe kocht über, zweihundert Jahre Abend werden Nacht. Das Wolkenmeer hebt sich wie ein Vorhang. Zum ersten Mal sieht man von der Sturmwarte aus einen Talgrund und Lichter. Gefangenes Wetter wird es kaum noch geben. Aber Nachbarn.', werte: { magie: -10, ruf: 14, laune: 10 }, merke: { tiefe_frei: 1 }, gunst: { odile: 20 }, wirkung: kapitel(7) } },
      { text: 'Den Riss versiegeln', ergebnis: { text: 'Du schließt den Riss mit allem, was du in sieben Jahren gelernt hast. Der Pegel wird sinken, die Sturmwarte ist sicher. Unten wird weiter der Tisch gedeckt. Aurel nickt, als hätte er es geahnt, und Odile bleibt noch eine Stunde. Eine Stunde nur. Dann steigt sie mit dir hinauf.', werte: { magie: 10, ruf: 6, laune: -6 }, merke: { tiefe_versiegelt: 1 }, gunst: { odile: 4 }, wirkung: kapitel(7) } },
      { text: 'Die Menschen einzeln herausrufen', zauber: 'tiefenruf', ergebnis: { text: 'Du rufst. Nicht laut, sondern beim Namen: den mit dem Hut, die mit dem Abendessen, Aurel. Einer nach dem anderen blinzelt, sieht den Abend und tritt heraus. Es dauert die ganze Nacht. Als das Glas leer ist, heilt der Riss von selbst. Oben ziehen die Wolken weiter, leicht und niemandes Zeit mehr.', werte: { magie: 8, ruf: 15, laune: 15 }, merke: { tiefe_gerufen: 1 }, gunst: { odile: 30 }, wirkung: kapitel(7) } },
    ],
  },
]
