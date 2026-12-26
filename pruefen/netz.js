// Partie auf zwei Geräten: Züge, Neuladen, Zurück. node netz.js spiel.html [kopie]
const fs = require('fs'), os = require('os'), path = require('path'), { bauen } = require('./probeseite.js'), h = require('./netz-nachbau.js');
const kopie = process.argv[3] === 'kopie', bad = [];
(async () => {
  setTimeout(() => { console.log('ZEIT ABGELAUFEN', bad); process.exit(1); }, 100000);
  const datei = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kronland-')), 'probe.html'); fs.writeFileSync(datei, bauen(fs.readFileSync(process.argv[2], 'utf8'), true));
  const net = await h.start(datei), v = { viewport: { width: 1366, height: 700 } }; let A = await net.open('owner', v, 'a'), B = await net.open(kopie ? 'edit' : 'view', v, 'b');
  const w = ms => A.pg.waitForTimeout(ms), klick = (p, s) => p.pg.evaluate(s => document.querySelector(s).click(), s), alle = [A, B];
  const warte = async (was, f, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await w(100); } bad.push('kommt nicht: ' + was); return false; };
  for (const p of [A, B]) if (await p.pg.isVisible('[data-a=setMode][data-m=net]')) await klick(p, '[data-a=setMode][data-m=net]');
  await A.pg.waitForSelector('.startbar [data-a=netOpen]'); await klick(A, '.startbar [data-a=netOpen]'); await B.pg.waitForSelector('.startbar [data-a=netJoin]'); await klick(B, '.startbar [data-a=netJoin]');
  await B.pg.waitForSelector('#handArea .hand');
  const zug = async (ms, halt) => { const t0 = Date.now(); let n = 0; while (Date.now() - t0 < ms) { let any = false; for (const [p, s] of [[A, 0], [B, 1]]) { if (halt && await p.pg.evaluate(halt, s)) return n; const r = await p.pg.evaluate(s => { if (!S || document.getElementById('game').hidden || S.winner !== null) return null; const pl = S.prompts.length ? S.prompts[0].player : S.active; if (pl !== s || netBusy() || document.querySelector('.laypop,.evpop')) return null; const a = botMove(s); return doAct(s, a) ? 'ok' : 'abgelehnt ' + JSON.stringify(a); }, s); if (r === 'ok') { n++; any = true; } else if (r) bad.push(r); } if (!any) await w(20); } return n; };
  const kern = () => { const { log, ...r } = S; return JSON.stringify(r); }, gleich = async wo => warte('gleicher Stand ' + wo, async () => await A.pg.evaluate(kern) === await B.pg.evaluate(kern));
  const n1 = await zug(9000); await gleich('nach Zügen');
  // Gast baut etwas, nimmt es zurück; dann baut er, der Spielleiter lädt neu, und Zurück ist beim Gast gesperrt
  const bau = async () => { await zug(25000, s => s === 1 && S.active === 1 && S.phase === 'action' && !S.prompts.length && !netBusy() && S.turn > 2); return B.pg.evaluate(() => { const m = legalMoves(1).moves.map(m => m.a).filter(a => ['trade', 'build', 'place'].includes(a.type)); for (const a of m) { const x = JSON.parse(JSON.stringify(S)), keep = S; S = x; const e = act(1, JSON.parse(JSON.stringify(a))), ok = !e && !S.prompts.length && !sawHidden(JSON.stringify(keep) && keep, 1); S = keep; if (ok) { window.__akt = JSON.parse(JSON.stringify(a)); window.__vor = JSON.stringify(regionsOf(P(1)).map(r => r.amt)); return doAct(1, a) && undoAllowed(); } } return null; }); };
  const ruhe = () => warte('Bestätigung', () => B.pg.evaluate(() => NET.d.ack >= NET.seq && !NET.q.length));
  let ok = null; for (let i = 0; i < 4 && !ok; i++) { ok = await bau(); if (!ok) await zug(2500); } if (!ok) bad.push('kein Bauschritt gefunden'); else {
    await ruhe(); await B.pg.evaluate(() => undo()); await ruhe(); await gleich('nach Zurück'); if (!await B.pg.evaluate(() => JSON.stringify(regionsOf(P(1)).map(r => r.amt)) === __vor)) bad.push('Zurück beim Gast wirkt nicht');
    const da = await B.pg.evaluate(() => doAct(1, __akt) && undoAllowed()); await ruhe(); if (da) {
      await A.pg.reload(); await w(700); if (await A.pg.evaluate(() => document.getElementById('game').hidden)) { const s = '.startbar [data-a=netResume]'; if (await A.pg.isVisible('[data-a=setMode][data-m=net]')) await klick(A, '[data-a=setMode][data-m=net]'); await A.pg.waitForSelector(s); await klick(A, s); }
      await A.pg.waitForSelector('#handArea .hand'); await w(1500); const r = await B.pg.evaluate(() => [undoAllowed(), document.getElementById('btnUndo').disabled, hist.length]); if (r[0] || !r[1]) bad.push('Zurück beim Gast nach Neuladen des Spielleiters: ' + r); } else console.log('        kein zweiter Bauschritt, Neuladen-Prüfung übersprungen'); }
  const n2 = await zug(5000); await gleich('nach Neuladen'); for (const p of alle) bad.push(...p.errs.filter(x => !/down|denied/.test(x)).slice(0, 3)); await net.end();
  console.log(bad.length ? 'FALSCH  Zwei Geräte ' + JSON.stringify(bad, null, 1).slice(0, 2000) : `ok     Zwei Geräte (${n1} + ${n2} Züge)`); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('FALSCH  Zwei Geräte', String(e.stack).slice(0, 600), bad); process.exit(1); });
