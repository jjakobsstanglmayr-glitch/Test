# Akademie Morgenklipp: Regeln

3D-Open-World-Spiel im Browser. TypeScript, Vite, Three.js. Etappen: siehe `PLAN.md`.

## Befehle
- `npm run dev` startet das Spiel, `npm run pruefen` = Typen + Tests, `npm run build`
- `npm run einzeldatei` packt das ganze Spiel in `dist/morgenklipp.html`
- `node werkzeuge/probelauf.mjs <ordner> [namensfilter]` spielt gegen den laufenden Dev-Server
  und legt Bildschirmfotos ab (braucht Playwright)

- `node werkzeuge/spiellauf.mjs <ordner> [filter]` spielt Editor, Dialoge, Essen, Unterricht, Nacht und Date durch

## Aufbau
- `src/daten` Inhalte, `src/welt` Orte, `src/npc` Figuren und Wege, `src/ablauf` Dialoge/Aufgaben/Stationen,
  `src/oberflaeche` Fenster und Minispiele, `src/spiel.ts` hält alles zusammen, `server/ki.ts` nur lokal.
- Neuer Raum: Eintrag in `raeume.ts` plus Verbindung. Neue Figur: `npcs.ts`. Neue Aufgabe: `quests.ts`.
  Die Tests prüfen danach, ob alles erreichbar ist und niemand doppelt sitzt.
- Neue Felder im Spielstand (`kern/stand.ts`) brauchen einen Standardwert, damit alte Stände weiterlaufen.

## Arbeitsweise
- Eine Etappe nach der anderen, jede startbar, getestet und einzeln committet. Der Nutzer möchte
  **keine Zwischenfragen**: selbstständig bis zum fertigen Spiel weiterarbeiten.
- Vor jedem Commit `npm run pruefen` und `npm run build`. Stand in `PLAN.md` nachführen.

## Inhalt
- **Stil: Zauberschule.** Gotische Burg, Dämmerlicht, schwebende Kristalle, sichtbare Magie. Nicht maritim.
- **Eigene Welt.** Namen, Figuren, Zauber, Wappen, Architektur, Musik selbst erfinden.
  Nichts aus Büchern, Filmen, Spielen. Vorbilder: Leuchttürme, Klöster, Sternwarten, alte Universitäten.
- Alle Texte im Spiel auf Deutsch, geduzt. Alle Studierenden sind mindestens 18 Jahre alt.
- Magie entsteht durch Klang (Stimmgabeln), nie durch Zauberstäbe oder Sprüche.
- Dating: nur mit erwachsenen Mitstudierenden, unabhängig vom Geschlecht, jugendfrei,
  Ablehnung möglich. Lehrkräfte sind nie datebar.
- Körperform: neutral, keine Kommentare, keine Spielnachteile, abschaltbar.
- Verzaubern ist immer harmlos.

## Technik
- **Inhalte in `src/daten/`** (Texte, Orte, später NPCs, Quests, Zauber, Zeitplan), Logik woanders.
- Bezeichner im Code auf Deutsch, ohne Umlaute (`hoehe`, `tuer`).
- Einheiten: Meter, Sekunden. y oben, x Osten, z Süden. Figuren schauen nach +z.
- `src/welt` und `src/physik` ohne DOM, damit die Tests sie in Node laden können.
- Feste Geometrie über `Baukasten` bauen (wenige Zeichenaufrufe). Vielfaches über `InstancedMesh`.
- Die Zahl der Lichter ist fest (`Lampen` verteilt sie um). Nie Lichter zur Laufzeit hinzufügen.
- Ziel 60 FPS auf einem normalen Laptop: unter 250 Zeichenaufrufe, unter 500 000 Dreiecke je Bild (mit Schatten).
- **Alles muss auch mit Touch gehen** (Handy hoch und quer, Tablet): Ziele ab 44 px, sichere Ränder
  beachten, keine Funktion nur per Taste. Prüfen mit `node werkzeuge/touchlauf.mjs <ordner>`.
- Assets nur selbst erzeugt oder CC0. Keine externen Schriften oder CDNs.
- API-Schlüssel nie im Browser-Code, nur im lokalen Server über `.env`.
- Speichern über `src/kern/speicher.ts`: versioniert, darf ohne `localStorage` nicht abstürzen.
