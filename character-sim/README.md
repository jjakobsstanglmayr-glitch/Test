# Character Simulator

Interaktiver 3D-Lebenssimulator: Du erschaffst eine erwachsene Figur, chattest frei mit ihr (Claude-API), und alles, was ihr erlebt, verändert Körper, Zustand und Verhalten dauerhaft.

## Starten

Benötigt Node.js 22+.

```bash
cd character-sim
npm install
cp .env.example .env     # ANTHROPIC_API_KEY eintragen
npm run dev              # http://localhost:5173
```

Statt eines Schlüssels geht auch `ant auth login` ([ant CLI](https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart)).
Produktion: `npm run build && npm start` → http://127.0.0.1:8787. Der Schlüssel bleibt auf dem Server und gelangt nie in den Browser.

**Ohne API-Zugang** läuft das Spiel im gekennzeichneten *Offline-Modus*: Deutsche Befehle („Iss diese Pizza", „Lass dir die Nase operieren") werden regelbasiert erkannt, die Antworten sind einfache Bausteine.

Der Server ist für den eigenen Rechner gedacht (bindet an `127.0.0.1`). Vor einem öffentlichen Betrieb fehlen Anmeldung und Nutzungslimits.

### Online-Version (Claude-Artefakt)

Derselbe Build (`npm run build`, Inhalt von `dist/`) läuft auch als Artefakt auf claude.ai, mit den Fähigkeiten `sample`, `db`, `user`, `downloads`. Der Chat nutzt dann das Claude-Konto der spielenden Person, der Spielstand liegt in deren privatem Datenbereich (`src/platform.ts`). Selbstmeldungen der Figur kommen dort aus einfachen Bausteinen, damit sie kein Kontingent verbrauchen.

## Aufbau

| Schicht | Dateien | Aufgabe |
|---|---|---|
| Regeln (ohne DOM/3D) | `shared/params.ts` | Tabelle aller Körper-/Gesichtsregler |
| | `shared/body.ts` | Körperzustand → Morph-Gewichte |
| | `shared/simulation.ts` | Energiehaushalt, Alkohol, Schlaf, Heilung, Stimmung |
| | `shared/actions.ts` | **einzige** Stelle, die die Figur verändert; Schema = KI-Werkzeug |
| | `shared/prompt.ts` | Persönlichkeit und aktueller Zustand für die KI |
| | `shared/offline.ts` | Befehlserkennung ohne KI |
| KI | `server/brain.ts` | Streaming, Werkzeug-Schleife, Zusammenfassung alter Gespräche |
| 3D | `src/three/BodyModel.ts` | Morphing auf der CPU, Volumenlösung |
| | `src/three/CharacterView.ts` | Mesh, Skelett, Kleidung/Haare, Mimik-Morphs |
| | `src/three/Animator.ts`, `clips.ts` | prozedurale Bewegung mit IK, Weichkörper-Federn |
| | `src/three/Face.ts` | Emotion, Lippen, Blinzeln, Blick |
| Verbindung | `src/game.ts` | Zustand ↔ Simulation ↔ KI ↔ Bühne |
| Speicher | `src/save.ts` | zwei Plätze mit Prüfsumme im Browser, Export/Import |

### Body-Morphing

- 119 unabhängige Regler auf 455 Morph-Targets; Maßregler haben keine Obergrenze (Werte jenseits ±1 werden extrapoliert bzw. gehen in eigene Fett-Morphs über). Ausnahmen sind Verhältniswerte: Brustfestigkeit und „flachste" Brust.
- **Gewicht ist echt:** Zu Fett- und Magermasse wird der Körper gesucht, dessen Mesh-Volumen dazu passt (getestet 45–400 kg, Abweichung < 1 %). Regler und Eingriffe wirken unabhängig davon obendrauf.
- Kleidung, Haare, Augen und Gelenke sind an die Körperoberfläche gebunden und passen sich jeder Form an.

### Erweitern

- **Neue Aktion:** Eintrag in `ACTIONS` + Fall in `applyAction` (`shared/actions.ts`), optional Animation in `game.ts → animate`. Die KI kennt sie damit automatisch.
- **Neuer Regler:** eine Zeile in `shared/params.ts`; erscheint in Editor, KI-Werkzeug und Speicherstand.
- **Neue Bewegung:** Clip in `src/three/clips.ts`.

## Tests

```bash
npm test           # Morphing, Simulation, Befehle, KI-Schleife gegen Test-API
npm run typecheck
```

## Assets und Lizenzen

`public/assets` wird von `tools/build_assets.py` (benötigt numpy, scipy, pillow) erzeugt aus:

- **MakeHuman / MPFB2**: Basemesh, Targets, Rig (CC0), bezogen über das PyPI-Paket `anny`
- **Face Units** von Mika Suominen (CC0), ebenfalls aus `anny`
- **MakeHuman-System-Assets**: Haut, Haare, Kleidung, Augen, aus dem Ubuntu-Paket `makehuman-data` 1.1.1. Dessen Dateiköpfe nennen noch AGPLv3; das MakeHuman-Team hat die mitgelieferten Grafik-Assets später als CC0 freigegeben (Hinweis in MakeHuman 1.3). Vor einer kommerziellen Veröffentlichung bitte selbst prüfen.

Die Figur ist immer mindestens 18 und immer bekleidet: Kinder-Morphs, Genitalgeometrie und entsprechende Texturdetails werden beim Import entfernt.
