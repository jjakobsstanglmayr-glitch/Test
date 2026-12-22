# Nachtsemester

Lebenssimulation an der Sturmwarte, einer Universität für Wettermagie. Komplett auf Deutsch, fürs Handy im Hochformat, gespielt über Buttons.

## Starten

Voraussetzung: [Node.js](https://nodejs.org) ab Version 20.19. Alle Befehle im Ordner `nachtsemester/` ausführen.

```bash
npm install
npm start
```

Danach http://localhost:8787 öffnen.

**Am Handy spielen:** Computer und Handy müssen im selben WLAN sein.

```bash
npm run start:handy
```

Das Terminal zeigt die Adresse fürs Handy an. In diesem Modus kann jedes Gerät im WLAN das Spiel und dein KI-Tageslimit benutzen. Über „Zum Startbildschirm hinzufügen“ liegt das Spiel wie eine App auf dem Handy. Der Server auf dem Computer muss dabei laufen.

## Als Claude-Artefakt

`npm run artefakt` baut das ganze Spiel als eine Datei (`artefakt/index.html`). Als Artefakt auf claude.ai braucht es weder Server noch API-Schlüssel: Spielstände liegen privat im Konto, KI-Ereignisse laufen über das Claude-Konto der spielenden Person. Nötige Fähigkeiten: `db`, `user`, `sample`.

## KI einschalten (optional)

Ohne Schlüssel läuft das Spiel vollständig mit den festen Ereignissen.

1. `.env.example` kopieren und die Kopie `.env` nennen (`cp .env.example .env`).
2. Auf https://platform.claude.com einen API-Schlüssel anlegen.
3. In `.env` hinter `ANTHROPIC_API_KEY=` eintragen, ohne Leerzeichen und Anführungszeichen.
4. Server neu starten. Im Terminal steht dann „KI bereit“.

Weitere Einstellungen in `.env`:

| Name | Bedeutung |
|---|---|
| `KI_TAGESLIMIT` | Höchstzahl der KI-Anfragen pro Tag, für alle Geräte zusammen. Auch gescheiterte zählen. |
| `KI_MODELL` | Standard `claude-opus-5-6`. Günstiger und schneller: `claude-haiku-5-5`. |
| `PORT` | Port des Servers, Standard 8787 |

Im Spiel unter **Mehr** lässt sich die KI abschalten und ein eigenes Limit pro Gerät wählen.

- Der Schlüssel bleibt auf dem Server. `.env` ist von Git ausgeschlossen.
- An die KI gehen Name der Spielfigur, Werte, Datum, Beziehungen, die letzten Ereignisse, der Chatverlauf und Eingaben bei „Etwas anderes tun“. Schreib dort nichts Privates hinein.
- `claude-opus-5-6` setzt beim Anbieter eine Datenaufbewahrung von 30 Tagen voraus.
- Lehnt das Modell eine Anfrage ab, darf die Schnittstelle automatisch auf ein anderes Claude-Modell ausweichen.

## Entwickeln

```bash
npm run dev        # Entwicklungsserver mit KI-Schnittstelle, http://localhost:5173
npm test           # Tests, spielt viele komplette Studien durch
npm run check      # Typprüfung
```

| Ordner | Inhalt |
|---|---|
| `src/inhalte/ereignisse/` | Alle festen Ereignisse, nach Thema getrennt |
| `src/inhalte/` | Figuren, Welt, Chats, Aktionstexte |
| `src/logik/` | Spielregeln, Kalender, Aktionen, Speichern, Ende |
| `src/ansichten/` | Bildschirme und Grafik |
| `shared/ki.ts` | Format und Prüfung der KI-Antworten (Server und Browser) |
| `server/` | Kleiner Node-Server: KI-Anfragen, Tageslimit, Auslieferung |

Ein neues Ereignis ist ein weiterer Eintrag in einer Datei unter `src/inhalte/ereignisse/`. `bei` legt fest, bei welchen Tätigkeiten es auftritt, `spaeter` löst Tage danach ein Folgeereignis aus.

Spielstände liegen im Browser des jeweiligen Geräts. Wer die Browserdaten löscht, löscht auch sie.
