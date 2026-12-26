# Kronland – Das Duell der Fürsten

Browser-Kartenspiel für zwei, allein gegen den Computer oder zu zweit. Stand: 24.12.2026 (Build 1.2.0 mit den Änderungen vom 24.12.).

## Spielen

Im Browser: https://fdstudios2k.github.io/kronland/

Ohne Internet: Auf GitHub „Code“ und dann „Download ZIP“ wählen, entpacken und `index.html` im Browser öffnen. Der Ordner `bilder/` muss daneben liegen.

Nur im Claude-Konto gehen „Zwei Geräte“ und Änderungen in der Werkstatt.

## Aufbau

- `index.html`: fertiges Spiel, wird von `spielbar.py` erzeugt und nicht von Hand geändert
- `teile/`: der Code. `00` bis `12` Seite und Aussehen, `20` bis `36` Regeln und Computergegner, `40` bis `62` Oberfläche
- `bilder/` und `karten.json`: die in der Werkstatt gewählten Bilder und geänderten Kartentexte
- `pruefen/`: Prüflauf
- `bauen.py`: setzt aus `teile/` die Seite für das Claude-Konto zusammen (`python3 bauen.py neu.html`)
- `teilen.py`: zerlegt eine solche Seite wieder in Teile

## Nach einer Änderung

```
python3 bauen.py neu.html
node pruefen/pruefen.js neu.html
python3 spielbar.py
```

Der Prüflauf braucht Node mit `eslint` und `playwright` und dauert rund 2 Minuten.
