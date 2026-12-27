# Kronland – Das Duell der Fürsten

Browser-Kartenspiel für zwei, allein gegen den Computer oder zu zweit. Stand: 27.12.2026 (Code aus der Fassung im Claude-Konto vom 27.12., mit Lobby für mehrere Partien).

## Spielen

Im Browser: https://fdstudios2k.github.io/kronland/

Ohne Internet: Auf GitHub „Code“ und dann „Download ZIP“ wählen, entpacken und `index.html` im Browser öffnen. Der Ordner `bilder/` muss daneben liegen.

Nur im Claude-Konto gehen „Zwei Geräte“ und Änderungen in der Werkstatt.

## Aufbau

- `index.html`: fertiges Spiel, wird von `spielbar.py` erzeugt und nicht von Hand geändert
- `teile/`: der Code. `00` bis `12` Seite und Aussehen, `20` bis `36` Regeln und Computergegner, `40` bis `62` Oberfläche
- `bilder/` und `karten.json`: die in der Werkstatt gewählten Bilder und geänderten Kartentexte
- `pruefen/`: Prüflauf (Regeln, Partien, Oberfläche, zwei Geräte, Werkstatt und Gäste)
- `bauen.py`: setzt aus `teile/` die Seite für das Claude-Konto zusammen (`python3 bauen.py neu.html`)
- `spielbar.py`: baut `index.html` für GitHub Pages samt Web-App-Angaben und schreibt `sw.js` neu
- `manifest.webmanifest`, `icon-*.png`, `sw.js`, `sw.py`: Web-App für den Home-Bildschirm
- `teilen.py`: zerlegt eine solche Seite wieder in Teile

## Nach einer Änderung

```
python3 bauen.py neu.html
node pruefen/pruefen.js neu.html
python3 spielbar.py
```

Der Prüflauf braucht Node mit `eslint` und `playwright` und dauert rund 2 Minuten.

## Stand 27.12.2026

- `teile/` entspricht der Seite im Claude-Konto vom 27.12.2026 (`python3 bauen.py --pruefe SEITE.html` vergleicht).
- „© FDStudios“ steht auf dem Titelbildschirm unten rechts (war schon da).
- Web-App für den Home-Bildschirm: `manifest.webmanifest`, Symbole `icon-*.png`, `sw.js`. Die Kartenbilder werden beim ersten Gebrauch zwischengespeichert, nicht alle auf einmal.
- Vollbild: über das Symbol auf dem Home-Bildschirm startet das Spiel ohne Browserleisten (am iPhone in Safari „Teilen“, dann „Zum Home-Bildschirm“). Sonst unter Einstellungen, Anzeige, „Vollbild“.
- Spielstand: wie bisher automatisch und in den Plätzen unter „Spielstände“, alles im Browser des Geräts.
