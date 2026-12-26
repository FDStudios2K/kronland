</script>
<script>
{
// ================= OBERFLÄCHE =================
const SAVE_KEY = 'kronland-save-v1', SANDBOX_KEY = 'kronland-sandbox-v1'; // die Sandbox speichert getrennt von der normalen Partie
const ui = { fold: (() => { try { return JSON.parse(localStorage.getItem('kronland-fold') || '{}'); } catch (e) { return {}; } })(), sideTab: 'log', oppTabTurn: null, resPin: {}, sets: (() => { try { return JSON.parse(localStorage.getItem('kronland-sets') || '[]').filter(x => EXPANSIONS.some(e => e.id === x && e.ready)); } catch (e) { return []; } })(), expOpen: null, names: {}, winVP: 12 + ((() => { try { return JSON.parse(localStorage.getItem('kronland-sets') || '[]').length ? 1 : 0; } catch (e) { return 0; } })()), diff: 'normal', peek: false, trade: null, counter: null, setup: true, newMode: 'bot', sel: null, mode: null, seenTurn: null, give: null, get: null, offerG: {}, offerW: {}, multi: [], discardSel: null, exch: { uid: null, under: null }, rules: false, ask: null, endOpen: false, thinking: false, lastRoll: -1, spinP: 0, spinE: 0, holdUntil: 0, fxSeen: 0, toastT: null };
const TOUCH = document.documentElement.classList.contains('touch'); // iPad: Fingerbedienung
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = (id, cls = '') => `<svg class="${cls}"><use href="#${id}"/></svg>`;
const rIco = r => ico('i-' + r);
const pc = i => `var(--p${i})`;
function save() {
  if (isNet()) { netPush(); return; } // Partie auf zwei Geräten: liegt in der Datenbank, nicht im Browser
  try { localStorage.setItem(S && S.sandbox ? SANDBOX_KEY : SAVE_KEY, JSON.stringify(S)); GUARD.saveWarned = false; }
  catch (e) { if (!GUARD.saveWarned) { GUARD.saveWarned = true; guardBox(tl('Das Spiel kann nicht mehr automatisch speichern, vermutlich ist der Speicher voll. Lösche unter „Menü“ > „Spielstände“ einen alten Spielstand.', 'The game can no longer save automatically, the storage is probably full. Delete an old save under “Menu” > “Saved games”.')); } }
}
// ---------- Sicherheitsnetz: Fehler abfangen, Stand vor dem Zug wiederherstellen, Bericht zum Kopieren ----------
const GUARD = { report: '', seen: new Set(), skip: null, stop: null, saveWarned: false };
const guardTurn = () => (S.gid || '') + '/' + S.turn;
function guardBox(text, report) {
  let b = $('guardbox'); if (b) b.remove();
  b = document.createElement('div'); b.id = 'guardbox'; b.setAttribute('role', 'alert');
  const p = document.createElement('p'); p.textContent = text; b.append(p);
  const row = document.createElement('div'); b.append(row);
  const btn = (label, fn) => { const x = document.createElement('button'); x.textContent = label; x.addEventListener('click', fn); row.append(x); return x; };
  if (report) {
    const cp = btn(tl('Fehler kopieren', 'Copy error'), async () => {
      try { await navigator.clipboard.writeText(report); cp.textContent = tl('Kopiert ✓', 'Copied ✓'); }
      catch (e) { // Zwischenablage gesperrt: Text zum Selbstkopieren zeigen
        let t = b.querySelector('textarea'); if (!t) { t = document.createElement('textarea'); t.readOnly = true; t.value = report; b.append(t); }
        t.focus(); t.select(); cp.textContent = tl('Markiert – jetzt Strg+C', 'Selected – now Ctrl+C');
      }
    });
  }
  btn(tl('Schließen', 'Close'), () => b.remove());
  b.addEventListener('click', e => e.stopPropagation()); // Klicks hier lösen im Spiel nichts aus
  document.body.append(b);
}
function guardReport(err, text, a, json) {
  console.error('Kronland', err);
  let st = json || ''; try { st = st || JSON.stringify(S); } catch (e) {}
  const pr = S && S.prompts && S.prompts[0];
  const rep = ['KRONLAND-FEHLERBERICHT', new Date().toISOString(), String(err && err.stack || err),
    S ? `Zug ${S.turn}, Spieler ${S.active}, Phase ${S.phase}, Frage ${pr ? pr.kind + '/' + pr.player : '-'}, Modus ${S.mode}/${S.difficulty}, Erweiterungen ${(S.sets || []).join(',') || '-'}` : 'kein Spiel',
    `Aktion ${a ? JSON.stringify(a) : '-'}`, `Fenster ${innerWidth}x${innerHeight}, ${LANG}, ${navigator.userAgent}`,
    'Chronik:', ...(S ? S.log.slice(0, 8).map(l => '- ' + l.m) : []), 'Spielstand:', st].join('\n');
  guardBox(text, rep);
}
// Setzt das Spiel auf den gesicherten Stand; der Zufall rückt eine Stelle weiter, damit nicht derselbe Wurf denselben Fehler bringt
function rollback(json) {
  S = JSON.parse(json); rnd();
  Object.assign(ui, { sel: null, mode: null, multi: [], discardSel: null, exch: { uid: null }, ask: null, waive: null, trade: null, tip: null, holdUntil: 0, lastRoll: S.dice.roll, fxSeen: S.fxN || 0, handUids: null, sndTurn: S.turn, sndWin: S.winner !== null });
  save();
}
const guardMoveText = () => tl('Dabei ist ein Fehler passiert. Das Spiel steht wieder auf dem Stand direkt davor, du kannst weiterspielen.', 'Something went wrong. The game is back to where it was just before, you can keep playing.');
function guardGlobal(err) {
  const m = String(err && err.message || err || '');
  if (!m || /ResizeObserver|Script error/.test(m) || (err && ['AbortError', 'NotAllowedError'].includes(err.name)) || GUARD.seen.has(m)) return;
  GUARD.seen.add(m);
  guardReport(err, tl('Im Spiel ist ein Fehler aufgetreten. Meist kannst du einfach weiterspielen.', 'An error occurred in the game. Usually you can just keep playing.'));
}
addEventListener('error', e => { if (e.error) guardGlobal(e.error); });
addEventListener('unhandledrejection', e => guardGlobal(e.reason));
const SLOT_KEY = 'kronland-slots-v1', SLOT_N = 10;
function loadSlots() {
  let t = null;
  try { t = localStorage.getItem(SLOT_KEY); const a = JSON.parse(t || '[]'); if (!Array.isArray(a)) throw new Error('keine Liste'); return Array.from({ length: SLOT_N }, (_, i) => a[i] || null); }
  catch (e) { try { if (t && !localStorage.getItem(SLOT_KEY + '-defekt')) localStorage.setItem(SLOT_KEY + '-defekt', t); } catch (e2) {} return Array(SLOT_N).fill(null); } // Rohdaten aufheben, bevor sie überschrieben werden
}
// Kurzangaben eines Spielstands oder null, wenn er sich nicht lesen lässt
function stateInfo(st) { try { return st && st.v === 2 && st.players.length === 2 && Array.isArray(st.prompts) && Array.isArray(st.log) && st.dice ? slotInfo(st) : null; } catch (e) { return null; } }
const badSave = () => tl('Dieser Spielstand ist beschädigt und lässt sich nicht laden.', 'This saved game is damaged and cannot be loaded.');
function storeSlots(a) { try { localStorage.setItem(SLOT_KEY, JSON.stringify(a)); return true; } catch (e) { return false; } }
function slotInfo(st) { const keep = S; S = st; try { return slotInfo0(st); } finally { S = keep; } }
function slotInfo0(st) { return { names: st.players.map(p => p.name), vps: st.players.map(p => vp(p)), turn: st.turn, sets: st.sets || [], mode: st.mode, winner: st.winner, win: st.winVP || 12, sandbox: !!st.sandbox }; }
function slotDate(t) { const d = new Date(t); return d.toLocaleDateString(LANG === 'en' ? 'en-GB' : 'de-DE') + ' ' + d.toLocaleTimeString(LANG === 'en' ? 'en-GB' : 'de-DE', { hour: '2-digit', minute: '2-digit' }); }
function slotLine(i) { return `${i.sandbox ? ico('i-m-flask', 'inl') + ' Sandbox · ' : ''}${esc(i.names.join(tl(' gegen ', ' vs ')))} · ${tl('Zug', 'turn')} ${i.turn} · ${tl('Siegpunkte', 'victory points')} ${i.vps.join(':')} ${tl('von', 'of')} ${i.win}${i.sets.length ? ' · ' + esc(i.sets.map(setAb).join(', ')) : ''}${i.winner !== null && i.winner !== undefined ? ' · ' + tl('beendet', 'finished') : ''}`; }
function waiveHTML() { const w = ui.waive, d = CARDS[w.key], auto = JSON.stringify(effCost(P(w.pi), w.key));
  return `<div class="ov"><div class="modal waivem"><h2>${tl('Rabatt: Welchen Rohstoff sparst du?', 'Discount: which resource do you save?')}</h2><p>${esc(d.name)} ${tl('kostet dich', 'costs you')} ${w.n} ${w.n === 1 ? tl('Rohstoff', 'resource') : tl('Rohstoffe', 'resources')} ${tl('weniger. Wähle selbst, was erlassen wird:', 'less. Choose what is waived:')}</p><div class="wlist">${w.list.map((o, i) => `<button class="wopt ${JSON.stringify(o.cost) === auto ? 'sugg' : ''}" data-a="waivePick" data-i="${i}" ${o.ok ? '' : 'disabled'}><span class="wsave">${tl('Spare', 'Save')} ${o.waive.map(r => RES[r].n).join(' + ')}</span><span class="cchips">${costChips(o.cost)}</span>${o.ok ? (JSON.stringify(o.cost) === auto ? `<small>${tl('Vorschlag', 'suggested')}</small>` : '') : `<small>${tl('zu wenig Rohstoffe', 'not enough')}</small>`}</button>`).join('')}</div><div class="btnrow"><button data-a="waiveCancel">${tl('Abbrechen', 'Cancel')}</button></div></div></div>`; }
function askHTML() { return `<div class="ov"><div class="modal"><h2>${esc(ui.ask.title)}</h2>${ui.ask.list ? `<ul class="warnlist">${ui.ask.list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<p>${esc(ui.ask.text)}</p><div class="btnrow"><button class="primary" data-a="askYes">${tl('Ja', 'Yes')}</button><button data-a="askNo">${tl('Nein', 'No')}</button></div></div></div>`; }
function savesHTML() {
  if (isNet() && !ui.setup) return `<div class="ov savesov"><div class="modal" style="max-width:560px"><h2>${ico('i-m-save', 'inl')} ${tl('Spielstände', 'Saved games')}</h2><p>${tl('Eine Partie auf zwei Geräten wird nach jedem Zug von selbst gesichert. Du findest sie auf dem Titelbildschirm unter „Zwei Geräte“ wieder.', 'A two-device game is saved by itself after every move. You will find it on the title screen under “Two devices”.')}</p><div class="btnrow"><button class="primary" data-a="closeSaves">${tl('Schließen', 'Close')}</button></div></div></div>`;
  const slots = loadSlots(), infos = slots.map(sl => sl && stateInfo(sl.S)), auto = loadSaved(), run = S && !ui.setup;
  const autoRow = auto ? `<div class="slotrow"><div class="slotinfo"><b>${tl('Automatisch gespeichert', 'Autosave')}</b><small>${slotLine(slotInfo(auto))}</small><small>${tl('wird nach jedem Zug überschrieben', 'overwritten after every move')}</small></div><div class="slotbtns"><button data-a="autoLoad">${tl('Laden', 'Load')}</button><button data-a="autoDel">${ico('i-m-trash', 'inl')} ${tl('Löschen', 'Delete')}</button></div></div>` : '';
  return `<div class="ov savesov"><div class="modal" style="max-width:760px"><h2>${ico('i-m-save', 'inl')} ${tl('Spielstände', 'Saved games')}</h2>
  <p class="hint">${tl('Die Spielstände liegen in diesem Browser auf diesem Gerät. In einem anderen Browser oder auf einem anderen Gerät siehst du sie nicht.', 'Saved games are stored in this browser on this device. You will not see them in another browser or on another device.')}</p>
  ${run ? `<label style="display:block;margin:6px 0 2px">${tl('Name für den neuen Spielstand (freiwillig)', 'Name for the new save (optional)')}</label><input id="slotName" maxlength="40" value="${esc(ui.slotName || '')}" placeholder="${esc(tl('z. B. Abend mit Zauberern', 'e.g. evening with wizards'))}" style="width:100%;padding:8px;border-radius:8px;border:1px solid #b9a679;font:inherit">` : `<p class="hint">${tl('Speichern geht, sobald eine Partie läuft.', 'You can save once a game is running.')}</p>`}
  ${ui.slotMsg ? `<p style="font-weight:700;color:#2f6a25">${esc(ui.slotMsg)}</p>` : ''}
  <div class="slotlist">${autoRow}${slots.map((sl, i) => `<div class="slotrow ${sl ? '' : 'empty'}"><div class="slotinfo"><b>${tl('Platz', 'Slot')} ${i + 1}${sl && sl.name ? ' · ' + esc(sl.name) : ''}</b><small>${sl ? (infos[i] ? slotLine(infos[i]) : tl('nicht lesbar', 'not readable')) : tl('leer', 'empty')}</small>${sl && sl.at ? `<small>${tl('gespeichert', 'saved')} ${slotDate(sl.at)}</small>` : ''}</div><div class="slotbtns">${run ? `<button data-a="slotSave" data-i="${i}">${tl('Speichern', 'Save')}</button>` : ''}${infos[i] ? `<button data-a="slotLoad" data-i="${i}">${tl('Laden', 'Load')}</button>` : ''}${sl ? `<button data-a="slotDel" data-i="${i}">${ico('i-m-trash', 'inl')} ${tl('Löschen', 'Delete')}</button>` : ''}</div></div>`).join('')}</div>
  <div class="btnrow">${auto || slots.some(Boolean) ? `<button data-a="slotDelAll">${ico('i-m-trash', 'inl')} ${tl('Alle Spielstände löschen', 'Delete all saves')}</button>` : ''}<button class="primary" data-a="closeSaves">${tl('Schließen', 'Close')}</button></div></div></div>`;
}
// „Titelbildschirm“ im Menü: Partie speichern und ohne Rückfrage wechseln, dort geht es mit „Spiel fortsetzen“ weiter
function toTitle() {
  const open = !!S && !ui.setup && S.winner === null; if (open) save();
  netLeave(); if (ui.show) ui.show.end(); Object.assign(ui, { setup: true, ask: null }); render();
  if (open && !GUARD.saveWarned) toast(tl('Partie gespeichert.', 'Game saved.'));
}
function loadState(st) {
  if (!stateInfo(st)) { toast(badSave(), 6000); render(); return; }
  const back = [S, ui.setup]; netLeave(); hist.length = 0; future.length = 0; S = JSON.parse(JSON.stringify(st)); ui.endOpen = false; ui.saves = false; ui.ask = null; Object.assign(ui, { setup: false, seenTurn: null, sel: null, mode: null, lastRoll: -1, fxSeen: 0, handUids: null, sndTurn: S.turn, sndWin: S.winner !== null });
  try { render(); save(); } // erst zeichnen, dann sichern: ein kaputter Stand ersetzt so nicht die gespeicherte Partie
  catch (e) { console.error('Kronland, Spielstand', e); [S, ui.setup] = back; if (!S) ui.setup = true; render(); toast(badSave(), 6000); }
}
function loadSaved() { try { const t = localStorage.getItem(SAVE_KEY); const s = t ? JSON.parse(t) : null; return stateInfo(s) ? s : null; } catch (e) { return null; } }
function toast(m, ms) { $('toast').textContent = m; clearTimeout(ui.toastT); ui.toastT = setTimeout(() => { $('toast').textContent = ''; }, ms || 2800); }
const hist = [], future = [];
let botBusy = false;
// Hat dieser Schritt verdeckte Karten gezeigt? Dann führt „Zurück“ nicht mehr dahinter (kein Gratisblick). b = Stand vor dem Schritt
const PEEK = ['startCards', 'search', 'builderTake', 'archive', 'zpeek', 'scout', 'spy', 'probe', 'redraw', 'veto'];
function sawHidden(b, pi) {
  const same = k => JSON.stringify(b[k]) === JSON.stringify(S[k]), pr = S.prompts[0], bot = vsAI() && pi === 1, oi = vsAI() ? 1 : 1 - pi;
  if (!same('regionStack') || !same('events')) return true; // Landschaft gezogen, Ereigniskarte aufgedeckt
  const inStack = new Set(S.stacks.flat().map(c => c.uid)), held = new Set(P(oi).hand.map(c => c.uid));
  if (!bot && b.stacks.flat().some(c => !inStack.has(c.uid))) return true; // Karte vom Stapel genommen
  if (b.players[oi].hand.some(c => !held.has(c.uid) && !inStack.has(c.uid))) return true; // Handkarte des Gegners gezeigt
  return !!pr && !(vsAI() && pr.player === 1) && (PEEK.includes(pr.kind) || (pr.kind === 'zchoice' && ['hueter', 'bwelt', 'landw2'].includes(pr.purpose)));
}
function undoWall(json, pi) { if (S.sandbox || !sawHidden(JSON.parse(json), pi)) return; hist.length = 0; future.length = 0; ui.undoWall = S; }
function doAct(pi, a) { if (isNet() && pi !== NET.seat) { toast(tl(`${P(pi).name} ist gerade am Zug.`, `It is ${P(pi).name}'s turn.`)); return false; } ui.peek = false; const snap = JSON.stringify(S); const turn0 = S.turn, res0 = sndRes(P(pi));
  const fail = err => { rollback(snap); guardReport(err, guardMoveText(), a, snap); render(); return false; };
  let e; try { e = act(pi, a); } catch (err) { return fail(err); }
  if (e) { toast(e); return false; } hist.push({ snap, type: a.type, turn: turn0 }); ui.tip = null; if (hist.length > 300) hist.shift(); future.length = 0; undoWall(snap, pi); if (a.type === 'place' || a.type === 'build') { const n = sndUp(sndRes(P(pi)), res0).length; if (n) SFX.pay(n, !far(pi)); } ui.sel = null; ui.mode = null; ui.multi = []; ui.discardSel = null; save(); if (isNet()) netSent(a);
  try { render(); } catch (err) { hist.pop(); return fail(err); }
  saveResult();
  return true;
}
function answer(v) { ui.counter = null; ui.peek = false; if (!S.prompts.length) return; const pr = S.prompts[0]; if (pr.kind === 'offer' && v === 'no' && vsAI() && pr.player === 0) botSay('humanDeclined'); doAct(pr.player, { type: 'answer', value: v }); }
function closeTradeIfDone() { if (ui.trade && (S.phase !== 'action' || S.active !== humanIdx())) ui.trade = null; }
function restore(json) {
  S = JSON.parse(json);
  Object.assign(ui, { sel: null, mode: null, multi: [], discardSel: null, exch: { uid: null }, ask: null, holdUntil: 0, seenTurn: S.turn, lastRoll: S.dice.roll, fxSeen: S.fxN || 0, handUids: null, sndTurn: S.turn, sndWin: S.winner !== null });
  save(); render();
}
function undo() { if (!undoAllowed()) { if (!hist.length && ui.undoWall === S && !botBusy) toast(tl('Weiter zurück geht es nicht: Danach wurden verdeckte Karten aufgedeckt.', 'You cannot go back further: hidden cards were revealed after that.')); else if (hist.length && vsAI() && S.winner !== null) toast(tl('Die Partie ist entschieden, Zurück geht nicht mehr.', 'The game is decided, you cannot go back.')); else if (hist.length && vsAI()) toast(SET.undo === 'off' ? tl('Rückgängig ist gegen den Computer ausgeschaltet (Einstellungen).', 'Undo is switched off against the computer (settings).') : tl('Gegen den Computer kannst du nur deinen letzten Bau- oder Tauschschritt in diesem Zug zurücknehmen.', 'Against the computer you can only undo your last build or trade step this turn.')); return; } const h = hist.pop(); future.push({ snap: JSON.stringify(S), type: h.type, turn: h.turn }); restore(h.snap); if (isNet()) netSent({ type: 'undo' }); toast(tl('Zug rückgängig gemacht.', 'Move undone.')); }
function redo() { if (!redoAllowed()) return; const f = future.pop(); hist.push({ snap: JSON.stringify(S), type: f.type, turn: f.turn }); restore(f.snap); toast(tl('Zug wiederholt.', 'Move redone.')); }
const vsAI = () => S && S.mode === 'bot';
// Partie auf zwei Geräten: seat ist der Platz an diesem Gerät. solo(): Der Bildschirm gehört die ganze Partie über demselben Spieler
const NET = { seat: 0 };
const isNet = () => !!S && S.mode === 'net';
const solo = () => vsAI() || isNet();
const mySeat = () => isNet() ? NET.seat : 0;
const far = i => solo() && i !== mySeat(); // Spieler, der nicht an diesem Gerät sitzt (Computer oder Gegner)
const humanIdx = () => solo() ? mySeat() : S.active;

