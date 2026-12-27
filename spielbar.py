"""Baut index.html: das Spiel zum direkten Öffnen im Browser und als Symbol auf dem Home-Bildschirm, ohne Claude-Konto.
Nimmt den Code aus teile/, die gewählten Bilder aus bilder/ und die Zuordnung aus karten.json. Schreibt danach sw.js neu.
Aufruf: python3 spielbar.py"""
import json, pathlib, runpy, sys
W = pathlib.Path(__file__).parent
s = ''.join(t.read_text(encoding='utf8') for t in sorted((W / 'teile').iterdir()) if t.suffix in ('.html', '.css', '.js'))
K = json.loads((W / 'karten.json').read_text(encoding='utf8'))
fehlt = [n for n in K['bilder'].values() if not (W / 'bilder' / n).exists()]
if fehlt: sys.exit(f'Bilder fehlen: {fehlt}')

def tausche(alt, neu):
    global s
    if s.count(alt) != 1: sys.exit('Stelle nicht (genau einmal) gefunden: ' + alt[:70])
    s = s.replace(alt, neu)

# Die Seite im Claude-Konto bringt ihre Bildliste mit (Ordner b/). Hier kommt der Stand aus karten.json hinein (Ordner bilder/).
a = s.find('<script>\nconst KDATEN = '); b = s.find('</script>\n', a) + len('</script>\n')
if a < 0 or b <= a: sys.exit('KDATEN-Block nicht gefunden (teile/00-kopf.html)')
daten = json.dumps(K, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
s = s[:a] + f"<script>\nconst KDATEN = {daten};\nconst kBild = id => KDATEN.bilder[id] ? 'bilder/' + KDATEN.bilder[id] : '';\n</script>\n" + s[b:]

# Home-Bildschirm: Symbol, Name, Start ohne Browserleisten; Service Worker für den Start ohne Netz
tausche('<meta name="viewport" content="width=device-width, initial-scale=1">\n', '''<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#2a1c12">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="apple-mobile-web-app-title" content="Kronland">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="icon" href="icon-32.png">
<link rel="manifest" href="manifest.webmanifest">
<meta name="robots" content="noindex">
''')
tausche('</body>', '''<script>
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
</script>
</body>''')
(W / 'index.html').write_text(s, encoding='utf8')
print(len(K['karten']), 'Einträge,', len(K['bilder']), 'Bilder, index.html geschrieben')
runpy.run_path(str(W / 'sw.py'), run_name='__main__')
