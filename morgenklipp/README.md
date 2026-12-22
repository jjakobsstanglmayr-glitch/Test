# Akademie Morgenklipp

Ein 3D-Open-World-Spiel im Browser: eine Hochschule für Klangmagie auf einer Klippeninsel.
Stand: Etappe 1 von 6, siehe [PLAN.md](PLAN.md).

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
| E | X | Öffnen, ansehen, hinsetzen |
| Mausrad | | Kamera näher oder weiter |
| Esc | Start | Pause und Optionen |
| F3 | | Bildrate anzeigen |

### Handy und Tablet

Links ziehen zum Gehen, weit ziehen zum Rennen. Rechts wischen zum Umsehen, mit zwei Fingern
zoomen. Hinweise wie „Tür öffnen“ antippen. Springen, Schleichen und Pause haben eigene Tasten.
Zum Testen im eigenen WLAN: `npm run dev -- --host` und die Netzwerkadresse am Handy öffnen.

## Für die Entwicklung

`npm run pruefen` prüft Typen und Tests, `npm run build` baut nach `dist/`,
`npm run einzeldatei` packt alles in eine HTML-Datei.
