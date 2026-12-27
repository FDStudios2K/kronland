// ---------- Gedächtnis des Meisters: speichern, laden, zeigen ----------
const LERN_KEY = 'kronland-lernen', LERN_COL = 'lernen', LERN_MAX = 400;
const LERN_WEG = LERN_COL + '/_vergessen'; // Merker { t, id }: Partien bis t und die Partie id sind auf allen Geräten vergessen
let lernDb = null, lernAt = 'hier', lernWeg = { t: 0, id: '' }; // lernAt: hier = nur dieser Browser, konto = auch in der Datenbank, stockt = Datenbank gerade nicht erreichbar
function lernStore() { try { localStorage.setItem(LERN_KEY, JSON.stringify(LERN.games.slice(-LERN_MAX))); localStorage.setItem(LERN_KEY + '-weg', JSON.stringify(lernWeg)); } catch (e) {} }
const lernGone = g => (g.t || 0) <= lernWeg.t || g.id === lernWeg.id;
function lernDrop(w) { // Merker übernehmen und danach nur behalten, was neuer ist
  if (!w || !(w.t > lernWeg.t)) return false; lernWeg = { t: w.t, id: String(w.id || '') };
  LERN.games = LERN.games.filter(g => !lernGone(g)); LERN.rev++; lernStore(); return true;
}
const lernTake = l => lernAdd(l.filter(g => g && !lernGone(g)));
function lernLoad() { try { const w = JSON.parse(localStorage.getItem(LERN_KEY + '-weg') || 'null'); if (w && w.t > 0) lernWeg = { t: w.t, id: String(w.id || '') }; const l = JSON.parse(localStorage.getItem(LERN_KEY) || '[]'); if (Array.isArray(l)) lernTake(l); } catch (e) {} }
async function lernClean() { // Merker sichern, dann die vergessenen Partien aus der Datenbank löschen
  await lernDb.doc(LERN_WEG).set({ t: lernWeg.t, id: lernWeg.id });
  for (let k = 0; k < 20; k++) {
    const s = await lernDb.collection(LERN_COL).limit(1000).get(), old = s.docs.filter(d => { const v = d.data() || {}; return typeof v.j === 'string' && lernGone({ id: d.id, t: v.t }); });
    for (const d of old) await lernDb.doc(LERN_COL + '/' + d.id).delete();
    if (!old.length || s.docs.length < 1000) return;
  }
}
async function lernConnect() { // gleicher Lernstand auf allen Geräten des Besitzers; ohne Datenbank bleibt er in diesem Browser
  try {
    const u = await netCap('user'); if (u && !(await u.isOwner())) return; // Gäste lernen nur für sich im eigenen Browser
    lernDb = window.claude && window.claude.use ? await window.claude.use('db') : null; if (!lernDb) return;
    const snap = await lernDb.collection(LERN_COL).limit(1000).get(), have = new Set(), list = [];
    const w = await lernDb.doc(LERN_WEG).get(), dw = (w.exists && w.data()) || { t: 0 }; lernDrop(dw);
    let old = lernWeg.t > dw.t; // hier vergessen, aber dort noch nicht angekommen
    snap.docs.forEach(d => { const v = d.data(); if (v && typeof v.j === 'string') { have.add(d.id); if (lernGone({ id: d.id, t: v.t })) old = true; try { list.push(JSON.parse(v.j)); } catch (e) {} } });
    lernAt = 'konto'; if (lernTake(list)) lernStore(); if (ui.lern) render();
    if (old) await lernClean();
    for (const g of [...LERN.games]) if (!have.has(g.id)) await lernPut(g);
  } catch (e) { console.warn('Kronland, Lernstand', e); if (lernDb) lernAt = 'stockt'; if (ui.lern) render(); }
}
async function lernPut(g) { if (!lernDb) return; try { await lernDb.doc(LERN_COL + '/' + g.id).set({ j: JSON.stringify(g), t: g.t || 0 }); lernAt = 'konto'; } catch (e) { lernAt = 'stockt'; } }
function lernGame() { const g = lernRecord(); if (g && lernTake([g])) { lernStore(); lernPut(g); } }
async function lernForget() {
  lernDrop({ t: Math.max(Date.now(), lernWeg.t + 1, ...LERN.games.map(g => g.t || 0)), id: S && S.winner !== null && S.gid || '' }); render();
  if (!lernDb) return;
  try { await lernClean(); lernAt = 'konto'; toast(tl('Vergessen, auch auf deinen anderen Geräten.', 'Forgotten, on your other devices too.')); }
  catch (e) { lernAt = 'stockt'; toast(tl('Hier vergessen. Für deine anderen Geräte wird es beim nächsten Start nachgeholt.', 'Forgotten here. For your other devices it will be done at the next start.'), 6000); }
  if (ui.lern) render();
}
const lernWhere = () => lernAt === 'konto' ? tl('Gesichert in deinem Claude-Konto: Alle deine Geräte teilen sich diesen Lernstand.', 'Stored in your Claude account: all your devices share what it learned.')
  : lernAt === 'stockt' ? tl('Gerade nur in diesem Browser gespeichert, die Verbindung klappt nicht. Beim nächsten Start wird es noch einmal versucht.', 'Currently stored in this browser only, the connection is not working. It will be tried again at the next start.')
  : tl('Nur in diesem Browser auf diesem Gerät gespeichert.', 'Stored only in this browser on this device.');
function lernHTML() {
  const sets = ui.setup || !S ? ui.sets : S.sets, v = lernView(sets), id = lernId(sets), here = LERN.games.filter(g => lernId(g.sets) === id), won = l => l.filter(g => g.won).length;
  const nm = k => k === '_city' ? tl('Stadt', 'City') : k === '_settle' ? tl('Siedlung', 'Settlement') : k === '_road' ? tl('Straße', 'Road') : CARDS[k].name, pt = x => (x > 0 ? '+' : x < 0 ? '−' : '±') + numF(Math.abs(x), 1);
  const list = l => `<table>${l.map(x => `<tr><td>${esc(nm(x.k))}</td><td><b>${pt(100 * x.e)}</b></td></tr>`).join('')}</table>`;
  const names = sets.length ? sets.map(s => { const e = EXPANSIONS.find(x => x.id === s); return e ? tl(e.de, e.en) : s; }).join(', ') : tl('Grundspiel', 'Base game');
  const n = LERN.games.length;
  return `<div class="ov savesov"><div class="modal lernbox" style="max-width:760px"><h2>${tl('Was der Meister gelernt hat', 'What the Master has learned')}</h2>
  <p>${tl('Für', 'For')}: <b>${esc(names)}</b></p>
  ${v.n ? `<div class="lerncols"><div><h4>${tl('Starke Karten', 'Strong cards')}</h4>${list(v.top)}</div><div><h4>${tl('Schwache Karten', 'Weak cards')}</h4>${list(v.low)}</div></div>
  <p class="hint">${tl(`Die Zahl zeigt, um wie viele Prozentpunkte die Siegchance über der Erwartung lag, wenn die Karte benutzt wurde. Grundlage: ${numF(v.n)} Übungspartien des Meisters gegen sich selbst${n ? ' und deine Partien' : ''}.`, `The number shows by how many percentage points the chance of winning was above expectation when the card was used. Based on ${numF(v.n)} practice games of the Master against itself${n ? ' and your games' : ''}.`)}</p>` : ''}
  <h4>${tl('Deine Partien', 'Your games')}</h4>
  <p>${n ? tl(`Gelernt aus ${n} ${n === 1 ? 'Partie' : 'Partien'} gegen dich, davon ${here.length} mit genau diesen Erweiterungen. Der Meister gewann ${won(LERN.games)}, du ${n - won(LERN.games)}.`, `Learned from ${n} ${n === 1 ? 'game' : 'games'} against you, ${here.length} of them with exactly these expansions. The Master won ${won(LERN.games)}, you ${n - won(LERN.games)}.`) : tl('Noch keine. Nach jeder beendeten Partie gegen den Meister lernt er dazu.', 'None yet. The Master learns from every finished game against it.')}</p>
  <p class="hint">${tl('Er merkt sich nur, was offen zu sehen war: gelegte und gespielte Karten, deine Antworten auf Tauschangebote und das Ergebnis. Weil viel Glück im Spiel ist, ändert eine einzelne Partie wenig.', 'It only remembers what was in plain sight: cards built and played, your answers to trade offers and the result. Because luck matters a lot, a single game changes little.')}</p>
  <p class="hint">${lernWhere()}</p>
  <div class="btnrow"><button class="primary" data-a="lernClose">${tl('Schließen', 'Close')}</button>${n ? `<button data-a="lernDel">${tl('Deine Partien vergessen', 'Forget your games')}</button>` : ''}</div></div></div>`;
}
const numF = (x, d = 0) => x.toLocaleString(LANG === 'en' ? 'en' : 'de', { minimumFractionDigits: d, maximumFractionDigits: d });
// ---------- Ende Gedächtnis des Meisters ----------
// ---------- Bilanz über viele Partien ----------
function loadRecord() { try { return JSON.parse(localStorage.getItem('kronland-record') || 'null') || { modes: {}, streak: 0, best: 0, ids: [] }; } catch (e) { return { modes: {}, streak: 0, best: 0, ids: [] }; } }
// Sofort nach dem Siegzug, nicht erst nach der Kartenanimation: Wer dann neu lädt, soll Bilanz und Lernen nicht verlieren
function saveResult() { if (S && S.winner !== null) { recordResult(); lernGame(); } }
function recordResult() {
  if (!S || S.winner === null || !vsAI() || S.sandbox || S.tested) return; // tested: ältere Partien mit dem früheren Testmodus
  const r = loadRecord(), id = S.gid || ('g' + S.stats?.vp?.length + '-' + S.turn);
  if (r.ids.includes(id)) return;
  const key = 'bot-' + (['hard', 'master'].includes(S.difficulty) ? S.difficulty : 'normal');
  const m = r.modes[key] || (r.modes[key] = { w: 0, l: 0 });
  if (S.winner === 0) { m.w++; r.streak = Math.max(0, r.streak) + 1; r.best = Math.max(r.best, r.streak); } else { m.l++; r.streak = 0; }
  r.ids.push(id); if (r.ids.length > 60) r.ids.shift();
  try { localStorage.setItem('kronland-record', JSON.stringify(r)); } catch (e) {}
}
function recordHTML(compact) {
  if (!SET.record) return '';
  const r = loadRecord(), rows = [['bot-normal', tl('Computer · Normal', 'Computer · Normal')], ['bot-hard', tl('Computer · Schwer', 'Computer · Hard')], ['bot-master', tl('Computer · Meister', 'Computer · Master')]].filter(([k]) => r.modes[k]);
  if (!rows.length) return '';
  return `<div class="record ${compact ? 'compact' : ''}"><h4>${tl('Deine Bilanz', 'Your record')}</h4><table>${rows.map(([k, n]) => { const m = r.modes[k], g = m.w + m.l; return `<tr><td>${n}</td><td><b>${m.w}</b> : ${m.l}</td><td>${g ? Math.round(100 * m.w / g) : 0} %</td></tr>`; }).join('')}</table><div class="hint">${tl('Aktuelle Siegesserie', 'Current winning streak')}: <b>${r.streak}</b> · ${tl('Beste', 'Best')}: <b>${r.best}</b></div></div>`;
}

