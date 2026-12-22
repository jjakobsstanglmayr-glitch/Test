# Asphalt-Legenden

3D-Arcade-Rennspiel für Tablets im Browser: 4 Strecken, 8 Autos, 1–7 KI-Gegner, Items, Drift und Boost.
Technik: Three.js, TypeScript, Vite. Alles liegt in diesem Ordner und ist unabhängig vom übrigen Repository.

## Starten

Voraussetzung: [Node.js](https://nodejs.org) ab Version 20.19 (oder 22.12+).

```bash
cd rennspiel
npm install      # nur beim ersten Mal
npm start        # baut das Spiel und startet es mit HTTPS auf Port 8443
```

Im Terminal erscheint unter „Network" die Adresse fürs Tablet, zum Beispiel `https://192.168.178.25:8443/`.

### Auf dem Tablet öffnen

1. Computer und Tablet ins selbe WLAN bringen.
2. Die „Network"-Adresse mit `https://` in Safari oder Chrome eintippen.
3. Die Zertifikatswarnung bestätigen. Sie erscheint, weil sich der Computer das Zertifikat selbst ausstellt.
   - Safari: „Details einblenden" → „diese Website besuchen"
   - Chrome: „Erweitert" → „Weiter zu …"
4. Für echten Vollbildmodus: Vollbild-Symbol im Hauptmenü oder „Zum Home-Bildschirm".

**Seite lädt nicht?** Meist blockt die Firewall des Computers Port 8443; eingehende Verbindungen für Node.js erlauben. Gast-WLANs trennen Geräte oft voneinander.

Ohne HTTPS (kein Neigen): `npm run start:http`, dann `http://<Adresse>:8080/`.
Für die Entwicklung: `npm run dev`.

## Steuerung

| Aktion | Tablet | Tastatur |
|---|---|---|
| Lenken | links: Tasten, Joystick oder Neigen | Pfeile / A D |
| Gas, Bremse/Rückwärts | rechts | Pfeile / W S |
| Drift | rechts, zusammen mit Lenken | Leertaste |
| Boost (kostet ein Drittel der Leiste) | rechts, antippen | Umschalt |
| Item | rechts, antippen | E |
| Zurücksetzen, Pause | Pause-Knopf | R, Esc |

Ein Daumen kann zwischen Gas und Drift liegen und drückt dann beides. Lenkart, Auto-Gas, Empfindlichkeit und Linkshänder-Layout stehen in den Optionen.

Außerhalb der Strecke darfst du frei fahren und abkürzen. Zurückgesetzt wird nur, wer mehr als 22 % der Runde überspringt, ins Wasser fährt, sich über 125 m entfernt oder feststeckt.

## Tests

```bash
npm test            # KI-Matrix: 8 Autos, 4 Strecken, 4 Schwierigkeiten – alle müssen ins Ziel
npm run test:balance  # Rundenzeiten je Auto allein auf der Strecke
```

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/core` | Mathematik, Einstellungen und Bestzeiten, Eingabe, Klangsynthese |
| `src/track` | Streckendaten, Pfad, Gelände, Ideallinie |
| `src/sim` | Fahrphysik, KI, Items, Rennablauf (läuft ohne Browser) |
| `src/render` | Autos, Landschaft, Himmel, Effekte, Bloom und Spiegelung |
| `src/ui` | Menüs und HUD |

## Quellen

Modelle, Texturen, Klänge und Musik entstehen im Code. Marken, Autos, Namen und Strecken sind erfunden. Die Vorschaubilder sind Screenshots aus dem Spiel.

- [Three.js](https://threejs.org), MIT-Lizenz
- Schrift [Barlow Condensed](https://github.com/jpt/barlow) über Fontsource, SIL Open Font License 1.1
