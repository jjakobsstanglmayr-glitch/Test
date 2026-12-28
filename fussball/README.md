# Fußball elf gegen elf für „Echtleben 2“

Ersetzt das frühere `spiel11.js`. Die Schnittstelle bleibt: `match11(o)`, dazu `startMatch(config) -> MatchResult`.

| Datei | Inhalt |
|---|---|
| `src/elf_tuning.js` | alle Stellwerte |
| `src/elf_kern.js` | Simulation: Laufen, Ball, Zweikampf, Torwart, KI, Regeln. Ohne Browser, 60 Takte je Sekunde |
| `src/elf_eingabe.js` | Stick, Knöpfe, Wischen, Tastatur |
| `src/elf_bild.js` | Figuren, Bewegungen, Stadion, Kamera, Wiederholung |
| `src/elf_ton.js` | Töne, alle im Browser erzeugt |
| `src/spiel11.js` | Ablauf, Menüs, Anbindung an Kader, Stärken, Pokal und Training |

Einbindung in `index.html`: die fünf `elf_*.js` in dieser Reihenfolge direkt vor `spiel11.js`.

Alle Grafiken, Töne und Bewegungen sind im Code erzeugt, es gibt keine fremden Dateien. Die 3D-Bibliothek ist die schon vorhandene `drei.js` (three.js, MIT).

## Tests
```
node --test test/regeln.test.js   # Regeln, Physik, Eingabe
node test/sim.js 100              # KI gegen KI
node test/bot.js 20               # Bot gegen fünf Schwierigkeitsstufen
node test/mess.js                 # Lauf-, Dribbel- und Schusswerte
```
Schwierigkeit: `sch` (0 bis 1) kommt aus `gegnerSchwer()` und steuert Reaktionszeit, Entscheidungen und Genauigkeit des Gegners. Tempo und Können der Spieler kommen allein aus ihren Werten.

## Stadion und Grafik
`src/elf_stadion.js` lädt vor `elf_bild.js`. Rasen und Linien werden je Bildpunkt gerechnet, das Publikum steht in echten Stufen, die LED-Banden blättern alle 8 Sekunden. Rasenfarben sind nach dem Video von FC Mobile eingestellt. Zeichenaufrufe je Bild: 133 statt 189.
