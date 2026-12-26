"""Baut index.html: das Spiel zum direkten Öffnen im Browser, ohne Claude-Konto.
Nimmt den Code aus teile/, die gewählten Bilder aus bilder/ und die Zuordnung aus karten.json.
Aufruf: python3 spielbar.py"""
import json, pathlib, re, sys
W = pathlib.Path(__file__).parent
s = ''.join(t.read_text(encoding='utf8') for t in sorted((W / 'teile').iterdir()) if t.suffix in ('.html', '.css', '.js'))
K = json.loads((W / 'karten.json').read_text(encoding='utf8'))
fehlt = [n for n in K['bilder'].values() if not (W / 'bilder' / n).exists()]
if fehlt: sys.exit(f'Bilder fehlen: {fehlt}')
s = re.sub(r"'/_blob/' \+ (o\.image|dr\.image|WS\.draft\.image|id|i)\b", r'kBild(\1)', s)
s = re.sub(r'/_blob/\$\{esc\((x\.id|ids\[i\])\)\}', r'${kBild(\1)}', s)
if '/_blob/' in s: sys.exit('Unbekannter Bildverweis: ' + s[s.index('/_blob/') - 60:][:120])
alt = "  if (!WS.db) { wsRender(); return; }\n"
if s.count(alt) != 1: sys.exit('Stelle zum Laden der Karten nicht gefunden (wsConnect in teile/54-werkstatt.js)')
s = s.replace(alt, """  if (!WS.db) { // ohne Claude-Konto: gewählte Bilder und Texte stehen in der Seite
    for (const v of KDATEN.karten) if (OV[v.grp]) OV[v.grp][v.key] = v;
    applyBacks(); applyIcons(); TERM_RES.de = TERM_RES.en = null; WS.loaded = true;
    if (WS.open && WS.key) wsLoadDraft();
    render(); wsRender(true); return;
  }
""")
daten = json.dumps(K, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
i = s.index('<script')
s = s[:i] + f"<script>\nconst KDATEN = {daten};\nconst kBild = id => KDATEN.bilder[id] ? 'bilder/' + KDATEN.bilder[id] : '';\n</script>\n" + s[i:]
(W / 'index.html').write_text(s, encoding='utf8')
print(len(K['karten']), 'Einträge,', len(K['bilder']), 'Bilder, index.html geschrieben')
