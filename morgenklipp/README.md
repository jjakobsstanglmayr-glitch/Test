# Akademie Morgenklipp

Ein 3D-Open-World-Spiel im Browser: eine Hochschule für Klangmagie auf einer Klippeninsel.
Alle sechs Etappen sind gebaut, siehe [PLAN.md](PLAN.md).

## Starten

Du brauchst [Node.js](https://nodejs.org) ab Version 20.19.

```
cd morgenklipp
npm install
npm run dev
```

Dann die angezeigte Adresse öffnen, meist http://localhost:5173.

## Steuerung

| Tastatur und Maus | Gamepad | Wirkung |
|---|---|---|
| W A S D | Linker Stick | Gehen |
| Maus | Rechter Stick | Umsehen |
| Umschalt | RT | Rennen |
| C | B | Schleichen ein/aus |
| Leertaste | A | Springen |
| E | X | Reden, öffnen, hinsetzen |
| Q | Y | Zaubern |
| R | Steuerkreuz | Zauber wechseln |
| Tab oder T | Ansicht | Tagebuch |
| Mausrad | | Kamera näher oder weiter |
| Esc | Start | Pause und Optionen |
| F3 | | Bildrate anzeigen |

### Handy und Tablet

Links ziehen zum Gehen, weit ziehen zum Rennen. Rechts wischen zum Umsehen, mit zwei Fingern
zoomen. Hinweise wie „Tür öffnen“ antippen. Springen, Schleichen und Pause haben eigene Tasten.
Zum Testen im eigenen WLAN: `npm run dev -- --host` und die Netzwerkadresse am Handy öffnen.

## Freie Gespräche über KI (freiwillig)

Ohne diese Einrichtung funktionieren alle normalen Dialoge.

1. `.env.beispiel` nach `.env` kopieren und einen Anthropic-API-Schlüssel eintragen.
2. `npm run dev` neu starten.
3. Im Spiel unter Optionen „Freie Gespräche über KI“ einschalten. Dann gibt es im Dialog „Frei sprechen …“.

Der Schlüssel bleibt auf deinem Rechner im lokalen Server. Deine Sätze gehen an die Anthropic-API und
kosten dort Geld nach Verbrauch. Wer die Seite mit `--host` im WLAN freigibt, gibt auch diese Gespräche frei.

## Für die Entwicklung

`npm run pruefen` prüft Typen und Tests, `npm run build` baut nach `dist/`,
`npm run einzeldatei` packt alles in eine HTML-Datei.
