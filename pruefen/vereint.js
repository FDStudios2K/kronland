// Eine Fassung für alles: Werkstatt nur beim Besitzer, Gäste nur spielen, mehrere Partien. node vereint.js spiel.html
const fs = require('fs'), os = require('os'), path = require('path'), { bauen } = require('./probeseite.js'), h = require('./netz-nachbau.js'); const bad = [], soll = (n, ok, x) => { if (!ok) bad.push(n + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  setTimeout(() => { console.log('ZEIT ABGELAUFEN', bad); process.exit(1); }, 80000);
  const datei = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kronland-')), 'probe.html'); fs.writeFileSync(datei, bauen(fs.readFileSync(process.argv[2], 'utf8'), true));
  const net = await h.start(datei), v = { viewport: { width: 1366, height: 700 } }, A = await net.open('owner', v, 'a'), B = await net.open('edit', v, 'b'), C = await net.open('edit', v, 'c'), V = await net.open('view', v, 'v');
  const w = ms => A.pg.waitForTimeout(ms), klick = (p, s) => p.pg.evaluate(s => document.querySelector(s).click(), s), ev = (p, f, x) => p.pg.evaluate(f, x); await w(900);
  // Start: Besitzer beim Computer, Gäste bei „Zwei Geräte“, Werkstatt nur beim Besitzer
  soll('Startauswahl', JSON.stringify(await Promise.all([A, B, V].map(p => ev(p, () => [ui.newMode, document.getElementById('btnCards').hidden])))) === JSON.stringify([['bot', false], ['net', true], ['net', true]]), await Promise.all([A, B, V].map(p => ev(p, () => [ui.newMode, document.getElementById('btnCards').hidden]))));
  soll('Beschreibung für Zuschauer', !await V.pg.$('.startbar [data-a=netOpen]'));
  // Werkstatt: Text ändern, Bild hochladen, zurücksetzen, Bild entfernen, Stil; alles kommt beim Gast an
  const k = 'g_burg', bild = p => ev(p, k => ovImage('cards', k), k), name = p => ev(p, k => CARDS[k].name, k), b0 = await bild(A), n0 = await name(A); soll('Grundbild', /^b\/\d+\.webp$/.test(b0) && await bild(B) === b0, b0);
  await ev(A, k => { wsOpen(); WS.grp = 'cards'; WS.key = k; wsLoadDraft(); wsRender(); }, k); const feld = '#workshop [data-wsf="de.name"]'; await A.pg.fill(feld, 'Testburg'); await w(1500);
  soll('Name gespeichert', (net.docs['karten/cards-' + k] || {}).de && net.docs['karten/cards-' + k].de.name === 'Testburg'); soll('Name beim Gast', await name(B) === 'Testburg', await name(B)); soll('Bild bleibt', await bild(B) === b0);
  await A.pg.setInputFiles('#workshop input[data-ws=upload]', path.join(__dirname, '../bilder', fs.readdirSync(path.join(__dirname, '../bilder')).find(x => x.endsWith('.webp')))); await w(700); soll('Eigenes Bild', await bild(A) === '/_blob/neu1' && await bild(B) === '/_blob/neu1', await bild(B));
  soll('Auswahl zeigt beide Bilder', await ev(A, () => [...document.querySelectorAll('#workshop .wspic img')].map(i => i.getAttribute('src')).length) === 2);
  await klick(A, '#workshop [data-ws=reset]'); await w(500); soll('Zurückgesetzt', await bild(B) === b0 && await name(B) === n0, [await bild(B), await name(B)]);
  await ev(A, () => { WS.grp = 'pieces'; WS.key = 'road'; wsLoadDraft(); wsRender(); }); for (let i = 0; i < 12 && await A.pg.$('#workshop [data-ws=noimg]'); i++) { await klick(A, '#workshop [data-ws=noimg]'); await w(150); } await w(500); soll('Entfernte Straßenbilder bleiben weg', await ev(B, () => ovImages('pieces', 'road').length) === 0);
  await klick(A, '#workshop [data-ws=close]');
  // Gast versucht zu ändern: Regel lehnt ab
  const vorher = JSON.stringify(net.docs['karten/cards-' + k]); soll('Schreibsperre', await ev(B, async k => { try { await WS.db.collection('karten').doc('cards-' + k).set({ grp: 'cards', key: k }); return 'ging'; } catch (e) { return 'nein'; } }, k) === 'nein' && JSON.stringify(net.docs['karten/cards-' + k]) === vorher);
  // Zwei Partien zugleich: A gegen B, C allein offen; Zuschauer sieht beide
  await klick(A, '[data-a=setMode][data-m=net]'); await A.pg.waitForSelector('.startbar [data-a=netOpen]'); await A.pg.fill('#n0', 'Anna'); await klick(A, '.startbar [data-a=netOpen]'); await B.pg.waitForSelector('.startbar [data-a=netJoin]'); await klick(B, '.startbar [data-a=netJoin]'); await B.pg.waitForSelector('#handArea .hand'); await klick(C, '.startbar [data-a=netOpen]'); await w(1500);
  soll('Zwei Partien', await ev(V, () => NET.list.length) === 2); await ev(A, () => chatSend('Hallo')); await w(1500); soll('Chat', await ev(B, () => CHAT.log.map(m => m.t).join()) === 'Hallo');
  soll('Lernstand des Gastes bleibt privat', !await ev(B, () => !!lernDb) && await ev(A, () => !!lernDb));
  for (const p of [A, B, C, V]) bad.push(...p.errs.slice(0, 3)); await net.end(); console.log(bad.length ? 'FALSCH ' + JSON.stringify(bad, null, 1).slice(0, 2500) : 'ok'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('FALSCH', String(e.stack).slice(0, 700), bad); process.exit(1); });
