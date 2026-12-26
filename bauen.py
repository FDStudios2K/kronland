"""Setzt die Spielseite aus teile/ zusammen (Reihenfolge nach Dateinamen). Aufruf: python3 bauen.py AUSGABE.html
Mit --pruefe LIVE.html wird nur verglichen, ob die Teile genau diese Seite ergeben."""
import sys, pathlib
teile = sorted(pathlib.Path(__file__).with_name('teile').iterdir())
s = ''.join(t.read_text(encoding='utf8') for t in teile if t.suffix in ('.html', '.css', '.js'))
if sys.argv[1] == '--pruefe':
    gleich = open(sys.argv[2], encoding='utf8').read() == s; print('gleich' if gleich else 'ABWEICHUNG: Die Seite im Spiel ist nicht der Stand der Teile'); sys.exit(not gleich)
open(sys.argv[1], 'w', encoding='utf8').write(s); print(len(teile), 'Teile,', len(s), 'Zeichen')
