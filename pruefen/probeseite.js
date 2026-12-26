// Macht aus der Spielseite eine Probeseite: Namen der Oberfläche von außen erreichbar, auf Wunsch ohne Wartezeiten
const fs = require('fs');
exports.bauen = function (html, schnell) {
  const ein = '<script>\n{\n// ================= OBERFLÄCHE', i = html.indexOf(ein); if (i < 0) throw Error('Anfang der Oberfläche nicht gefunden');
  const e = html.indexOf('</script>', i), k = html.lastIndexOf('}', e); let js = html.slice(i + ein.length, k);
  if (schnell) js = js.replace(/const (BOT_STEP|DICE_MS|EVENT_MS|EVENT_BACK_MS|EVENT_TURN_MS)\b([^;]*);/g, (m) => m.replace(/= *\d+/g, '= 1'));
  return html.slice(0, i) + '<script>\n// ================= OBERFLÄCHE' + js + html.slice(k + 1);
};
// Nachbau der Datenbank für Einzelspieler-Prüfungen; Inhalt überlebt Neuladen, geraet trennt die Browser-Speicher
exports.dbNachbau = o => { const D = () => JSON.parse(localStorage.getItem('__db') || '{}'), W = d => localStorage.setItem('__db', JSON.stringify(d)); window.__o = o;
  const db = { collection: c => { let lim = 1e9; const q = { limit(n) { lim = n; return q; }, get: async () => { if (__o.aus) throw Error('aus'); const d = D(); return { docs: Object.keys(d).sort().filter(k => k.startsWith(c + '/')).slice(0, lim).map(k => ({ id: k.split('/')[1], data: () => d[k] })) }; }, onSnapshot() { return () => {}; } }; return q; },
    doc: k => ({ set: async v => { if (__o.aus) throw Error('aus'); const d = D(); d[k] = v; W(d); }, delete: async () => { if (__o.aus) throw Error('aus'); const d = D(); delete d[k]; W(d); }, get: async () => { if (__o.aus) throw Error('aus'); const d = D(); return { exists: k in d, data: () => d[k] }; }, onSnapshot(f) { f({ exists: false, data: () => undefined, metadata: {} }); return () => {}; } }) };
  window.claude = { use: async n => n === 'db' && !o.ohne ? db : null }; };
