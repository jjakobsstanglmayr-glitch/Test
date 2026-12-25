# Echtleben

Lebenssimulation im Browser: von der Geburt an, Tag für Tag oder mit Sprüngen von einer Woche, einem Monat oder einem Jahr.
Kein Build-Schritt: Ordner mit einem Webserver ausliefern und `index.html` öffnen, zum Beispiel `python3 -m http.server`.

- `kern.js` Zeit, Tage, Geld, Fenster, Startseite · `daten.js` Ereignisse, Berufe, Fächer, Quizfragen
- `schule.js`, `beruf.js`, `karriere.js`, `ruhm.js` Schule, Jobs, Fußball, Trainer, Musik, Schauspiel, Politik, Presse
- `leute.js`, `familie.js` Beziehungen, Kinder, Testament, Weiterspielen als Kind · `alltag.js` Körper, Shop, Wohnen
- `kinderfigur.js` Figur für alle unter 18 · übrige Dateien: 3D-Figuren, Bewegung, Zimmer, Hausbau, Minispiele

Neue tägliche Abläufe hängen sich mit `TAKT.push(still => …)` ein. Körper, Haare und Kleidung stammen aus MakeHuman (CC0).
