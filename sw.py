"""Schreibt sw.js neu: Liste der Spieldateien plus Versionsnummer aus ihrem Inhalt.
Nach jeder Änderung am Spiel aufrufen: python3 sw.py
Der Service Worker macht das Spiel vom Home-Bildschirm aus auch ohne Netz startbar."""
import hashlib, json, pathlib
W = pathlib.Path(__file__).parent
KUERZEL = 'kl'            # Name des Zwischenspeichers
SPAETER = ['bilder']              # Ordner, deren Dateien erst beim ersten Gebrauch gespeichert werden
AUSSEN_VOR = ['sw.py', 'README.md', 'karten.json', 'teile', 'pruefen', 'neu.html', 'node_modules']        # nicht ins Spiel gehörende Dateien und Ordner
ende = {'.html', '.css', '.js', '.json', '.webmanifest', '.png', '.jpg', '.webp', '.woff2', '.txt', '.svg', '.mp3', '.wav'}
alle = sorted(p.relative_to(W).as_posix() for p in W.rglob('*') if p.is_file() and p.suffix in ende)
alle = [p for p in alle if p != 'sw.js' and not p.startswith('.') and not any(p == a or p.startswith(a + '/') for a in AUSSEN_VOR)]
h = hashlib.sha256()
for p in alle: h.update(p.encode()); h.update((W / p).read_bytes())
kern = ['./'] + [p for p in alle if not any(p.startswith(s + '/') for s in SPAETER)]
js = f"""const V = '{KUERZEL}-{h.hexdigest()[:12]}', F = {json.dumps(kern, ensure_ascii=False)};
addEventListener('install', e => {{ skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, {{ cache: 'reload' }}))))); }});
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('{KUERZEL}-') && n !== V).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {{ if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request, {{ ignoreSearch: true }}).then(r => r || fetch(e.request).then(n => {{ if (n.ok && n.type === 'basic') c.put(e.request, n.clone()); return n; }})))); }});
"""
(W / 'sw.js').write_text(js, encoding='utf8')
print(len(kern), 'Dateien sofort,', len(alle) - len(kern) + 1, 'später, Version', h.hexdigest()[:12])
