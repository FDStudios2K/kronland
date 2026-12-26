#!/usr/bin/env node
// Prüflauf vor jeder neuen Fassung (rund 1,5 Minuten). NODE_PATH muss eslint und playwright kennen:
//   NODE_PATH=$(npm root -g):/opt/node-tools/node_modules node pruefen.js spiel.html [schnell]
// „schnell“ lässt die Browserprüfungen weg (rund 25 Sekunden).
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), { spawn } = require('child_process');
const html = path.resolve(process.argv[2]), schnell = process.argv[3] === 'schnell', t = fs.readFileSync(html, 'utf8'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kronland-')); let schlecht = 0;
const melde = (ok, name, text = '') => { if (!ok) schlecht++; console.log((ok ? 'ok     ' : 'FALSCH ') + name + (text ? '\n' + String(text).trim().slice(0, 4000) : '')); };
const laeuft = (name, args, env = {}) => new Promise(r => { const p = spawn(process.execPath, args, { cwd: __dirname, env: { ...process.env, ...env } }); let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d); p.on('close', c => { melde(c === 0, name, o); r(); }); });
(async () => {
  // 1. Skripte: Schreibfehler und unbekannte Namen
  const sc = [...t.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]); let e = ''; sc.forEach((s, i) => { try { new vm.Script(s, { filename: 'skript' + i }); } catch (x) { e += x.stack.split('\n').slice(0, 4).join('\n') + '\n'; } }); melde(!e, 'Schreibweise der Skripte', e); if (e) process.exit(1);
  const logik = sc.find(s => s.includes('KRONLAND – Spiellogik')), ober = sc.find(s => s.includes('= OBERFLÄCHE =')); if (!logik || !ober) { melde(false, 'Spiellogik oder Oberfläche nicht gefunden'); process.exit(1); }
  try { const { Linter } = require('eslint'), G = 'window document localStorage navigator console setTimeout clearTimeout setInterval clearInterval performance requestAnimationFrame cancelAnimationFrame matchMedia innerWidth innerHeight ResizeObserver MutationObserver Image URL location addEventListener getComputedStyle module CSS AudioContext Blob createImageBitmap OffscreenCanvas fetch structuredClone history MessageChannel devicePixelRatio KSEITE visualViewport FileReader crypto atob btoa scrollTo scrollX scrollY removeEventListener Event Buffer kBild'.split(' ');
    const l = new Linter({ configType: 'flat' }).verify(logik + '\n;' + ober, [{ languageOptions: { ecmaVersion: 2024, sourceType: 'script', globals: Object.fromEntries(G.map(x => [x, 'readonly'])) }, rules: { 'no-undef': 2, 'no-dupe-keys': 2, 'no-const-assign': 2, 'no-duplicate-case': 2, 'no-unreachable': t.includes('const KSEITE') ? 0 : 2 } }]); melde(!l.length, 'Unbekannte oder doppelte Namen', [...new Set(l.map(m => m.message))].slice(0, 10).join('\n')); } catch (x) { melde(false, 'Namensprüfung lief nicht', x.message); }
  const L = path.join(tmp, 'logik.js'); fs.writeFileSync(L, logik); const env = { LOGIK: L }, s0 = Math.floor(Date.now() / 60000) % 1e6 * 1000; // jedes Mal andere Partien; Startzahl steht bei jedem Befund
  // 2. Regeln und Partien ohne Oberfläche, mit eigenen Spielen für jede Erweiterung
  await Promise.all([laeuft('Regeltests', ['regeln.js'], env), laeuft('Partien, Computer Schwer', ['partien.js', 'hard', s0, 18, 'breit'], env), laeuft('Partien, Meister ohne Suche', ['partien.js', 'grund', s0 + 300, 18, 'breit'], env), laeuft('Partien, wild gemischte Züge', ['partien.js', 'misch', s0 + 600, 18, 'breit'], env)]);
  // 3. Oberfläche im Browser (auf der Kopie für zwei gilt nur die Prüfung mit zwei Geräten)
  const kopie = t.includes('const KSEITE'); if (!schnell) { if (!kopie) await laeuft('Oberfläche', ['browser.js', html]); await laeuft('Zwei Geräte', ['netz.js', html, ...(kopie ? ['kopie'] : [])]); }
  console.log(schlecht ? `\nNICHT VERÖFFENTLICHEN: ${schlecht} Prüfung(en) falsch` : '\nAlles in Ordnung'); process.exit(schlecht ? 1 : 0);
})();
