"""Schneidet die Spielseite in teile/. Aufruf: python3 teilen.py SEITE.html ORDNER (vorhandene Teile vorher leeren)"""
import re, sys, pathlib
h = open(sys.argv[1], encoding='utf8').read(); Q = pathlib.Path(sys.argv[2]) / 'teile'; Q.mkdir(exist_ok=True)
L = h.split('\n'); L = [x + '\n' for x in L[:-1]] + ([L[-1]] if L[-1] else [])
def z(start, ab=0):
    for i in range(ab, len(L)):
        if L[i].startswith(start): return i
    sys.exit('nicht gefunden: ' + start)
logik = z('// ============ KRONLAND – Spiellogik'); ob = z('// ================= OBERFLÄCHE')
P = [('00-kopf.html', 0), ('01-symbole.html', z('<svg width="0"')), ('02-seite.html', z('</svg>') + 1), ('10-aussehen.css', z('<style>', z('</svg>')) + 0)]
hg = next(i for i, x in enumerate(L) if x.startswith(':root{--boardbg')); P += [('11-hintergrundbild.css', hg), ('12-aussehen.css', hg + 1)]
def s(name, marke, ab=logik): P.append((name, z(marke, ab)))
P.append(('20-karten.js', z('<script>', hg)))
s('21-sprache.js', '// ---------- Sprache'); s('22-hilfen.js', '// ---------- Hilfen'); s('23-aufbau-figuren.js', '// ---------- Aufbau'); s('24-entscheidungen.js', '// ---------- Entscheidungen')
s('25-ablaeufe.js', '// ---------- Abläufe'); s('26-erlaubte-zuege.js', '// ---------- Legalität'); s('27-aktionen.js', '// ---------- Aktionen'); s('28-zauberer-drachen.js', '// ================= Zauberer & Drachen')
s('30-ki-schnittstelle.js', '// ================= KI-Schnittstelle'); s('31-computer.js', '// ---------- Computer-Gegner')
n = next(i for i, x in enumerate(L) if x.startswith('const MSNET')); P += [('32-meister-netz.js', n), ('33-meister-suche.js', n + 1)]
s('34-meister-wissen.js', '// Meister-Wissen (Strategie-Thread)'); s('35-meister-training.js', '// ================= Meister-Training'); s('36-meister-lernen.js', '// ================= Meister-Gedächtnis: Lernen')
P.append(('40-speichern-zurueck.js', z('</script>', logik)))
for name, m in [('41-einstellungen.js', '// ---------- Einstellungen: Grafik'), ('42-klang.js', '// ---------- Klang'), ('43-karten-zeichnen.js', '// ---------- Grafik-Bausteine'), ('44-zoom-bedienung.js', '// ---------- Kartenzoom'), ('45-spielfeld.js', '// ---------- Breite Spielfelder'), ('46-stapel-wuerfel-animation.js', '// ---------- Stapel'), ('47-seitenleiste.js', '// ---------- Seitenleiste'), ('48-sandbox.js', '// ---------- Sandbox'), ('49-dialoge.js', '// ---------- Dialoge'),
  ('50-zeichnen.js', '// ---------- Rendern'), ('51-klicks.js', '// ---------- Klicks'), ('52-computer-zieht.js', '// ---------- Computer als Gegner'), ('53-computersprueche.js', '// ---------- Kurze Sprüche'), ('54-werkstatt.js', '// ---------- Werkstatt'), ('55-effekte.js', '// ---------- Effekte'), ('56-tipps-warnungen-statistik.js', '// ================= Komfort'),
  ('57-lernstand-bilanz.js', '// ---------- Gedächtnis des Meisters'), ('58-einfuehrung.js', '// ---------- Einführung'), ('60-zwei-geraete.js', '// ================= Zu zweit auf zwei'), ('61-chat-lobby.js', '// ---------- Chat'), ('62-start.js', '// ---------- Start')]: s(name, m, ob)
assert [i for _, i in P] == sorted(i for _, i in P), P
for (n, a), (_, b) in zip(P, P[1:] + [('', len(L))]): (Q / n).write_text(''.join(L[a:b]), encoding='utf8'); print(f'{n:36}{b - a:6} Zeilen')
