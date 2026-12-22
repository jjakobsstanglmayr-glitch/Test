# Plan: Akademie Morgenklipp

Nach jeder Etappe ist das Spiel startbar und getestet. Es geht ohne Zwischenfragen weiter.

| Etappe | Inhalt | Stand |
|---|---|---|
| 1 | Figur, Kamera, Klangsaal (Speisesaal), Runengang (Flur), Innenhof, begehbare Insel | fertig |
| 2 | Charaktererstellung, Uhr, Tag/Nacht, Nachtruhe mit Aufsicht, Schlafen, Speichern | fertig |
| 3 | 23 NPCs mit Tagesablauf, Dialoge mit Gedächtnis, Verzaubern | fertig |
| 4 | 5 Fächer mit Minispielen, 7 Zauber, Hauptgeschichte und 7 Nebenaufgaben | fertig |
| 5 | Alle Orte, Geheimgänge, Essen und Körperform, Geschenke, Freundschaft und Dating | fertig |
| 6 | Klänge, Musik, Effekte, Handy-Anpassung, freie KI-Gespräche über lokalen Server | fertig |

## Die Welt

Die Insel ist einmal als Ganzes angelegt, damit spätere Orte nur noch
eingesetzt werden müssen (x = Osten, z = Süden, Meter):

- **Akademie** auf dem Nordplateau, Höhe 0: Innenhof in der Mitte,
  Klangsaal im Osten, Runengang im Norden, dahinter der Große Turm,
  im Westen der Kuppelturm (spätere Sternwarte)
- **Süden**: das Land fällt sanft bis zum Strand ab, Platz für das Hafendorf im Südosten
- **Westen**: Wald, Platz für Wärterinnenhütte und Gehege
- **Osten und Norden**: Steilküste, Platz für die Klippenhöhlen

Leitmotiv: Alles klingt. Stimmgabeln sind Werkzeug, Wappen und Architektur.
Gebaut ist gotisch: Spitzbögen, hohe Gewölbe, viele Türme, dazu schwebende Kristalle und Runen.

## Technische Entscheidungen

- **Welt**: Insel, Hof, Runengang und Klangsaal sind nahtlos. Alle anderen Räume (`src/daten/raeume.ts`)
  liegen als „Raumfalten“ weit im Osten der Karte und werden über Türen mit kurzer Blende betreten.
  Gezeichnet wird immer nur der Raum, in dem man ist.
- **Eigene, kleine Physik** (`src/physik`): Zylinderfigur gegen gedrehte Quader,
  Zylinder und Höhenfeld. Reicht für das Spiel und spart eine große Bibliothek.
- **Modelle per Code**, mit Vertexfarben in wenige Netze zusammengefasst.
- **Eine Figur = ein Skinned Mesh**, damit viele NPCs bezahlbar bleiben und
  Etappe 5 die Körperform per Morphing ändern kann.
- **Touch gleichwertig**: Handy und Tablet sind ab Etappe 1 voll spielbar (`src/oberflaeche/touch.ts`).
- **KI-Gespräche**: `server/ki.ts` läuft im lokalen Vite-Server, Schlüssel aus `.env`. Im Build ist er nicht enthalten.
