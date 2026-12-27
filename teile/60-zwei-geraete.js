// ================= Zu zweit auf zwei Geräten =================
// Das Gerät des Besitzers ist Spielleiter: Nur es schreibt den Stand in die Datenbank (partie/aktuell). Der Gegner darf dort
// nur lesen (Freigabe „Kann ansehen“). Er schickt seine Züge als Anwesenheit (room) an den Spielleiter, der sie mit act() prüft und
// ausführt. Der Gegner rechnet seinen Zug sofort selbst mit und übernimmt danach immer den Stand des Spielleiters.
const netDoc = id => NET.db.doc('partie/' + id), netEntry = id => NET.db.doc('lobby/' + id);
const netIdOk = id => typeof id === 'string' && /^[a-z0-9]{6,24}$/.test(id);
const netLs = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
const netRid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
Object.assign(NET, {
  state: 'aus', owner: null, page: netRid(), token: netLs('kronland-geraet') || netRid(),
  d: null, list: [], can: false, me: null, entry: '', db: null, room: null, roomDead: false, peers: [], peersAt: 0,
  role: null, id: null, guest: null, rev: 0, saved: Infinity, ack: 0, seq: 0, q: [], body: null, flying: false, errs: 0, said: '', seenAt: 0,
});
netLs('kronland-geraet', NET.token);
const NET_MSG = () => ({
  laden: tl('Verbindung wird aufgebaut …', 'Connecting …'),
  stockt: tl('Die Verbindung dauert ungewöhnlich lange. Prüfe das WLAN, es wird weiter versucht.', 'Connecting is taking unusually long. Check your Wi-Fi, it keeps trying.'),
  fehlt: tl('Zwei Geräte gehen nur, wenn du das Spiel in Claude öffnest und angemeldet bist.', 'Two devices only work when you open the game in Claude and are signed in.'),
  live: tl('Dieses Konto bekommt keine Live-Verbindung. Lass dich vom Besitzer des Spiels per E-Mail einladen, der reine Link reicht nicht.', 'This account gets no live connection. Ask the owner of the game to invite you by email, the link alone is not enough.'),
});
const netCap = async n => { try { return window.claude && window.claude.use ? await window.claude.use(n) : null; } catch (e) { return null; } };
async function netOwner() { // wer schaut zu? Nur der Besitzer sieht die Kartenwerkstatt und kann Partien eröffnen
  const u = await netCap('user'); try { NET.owner = u ? !!(await u.isOwner()) : null; } catch (e) { NET.owner = null; }
  try { NET.can = u ? !!(await u.canEdit()) : false; NET.me = u ? await u.id() : null; } catch (e) {}
  if (NET.owner === false) { $('btnCards').hidden = true; if (WS.open) wsClose(); if (ui.setup) ui.newMode = 'net'; netConnect(); }
  if (ui.setup) netRender();
}
async function netConnect() {
  if (NET.state !== 'aus') return;
  NET.state = 'laden'; netRender();
  netCap('room').then(r => {
    if (!r) { NET.roomDead = true; netRender(); return; }
    NET.room = r; NET.said = '';
    r.onPeers(() => { netPeers(); if (!NET.peersAt) { NET.peersAt = Date.now(); setTimeout(netRender, 3100); } netTick(); if (ui.setup) netRender(); }, () => { NET.room = null; NET.roomDead = true; NET.peers = []; netRender(); netChip(); });
    netSay();
  });
  NET.db = await netCap('db'); if (!NET.db) { NET.state = 'fehlt'; netRender(); return; }
  setTimeout(() => { if (NET.state === 'laden') { NET.state = 'stockt'; netRender(); } }, 10000);
  NET.db.collection('lobby').onSnapshot(netTakeList, () => { NET.state = 'fehlt'; netRender(); });
  setInterval(netTick, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { netPull(); netTick(); } }); // iPad kommt aus dem Hintergrund zurück
}
// Lobby-Einträge kommen auch von anderen Bearbeitern: nur geprüfte Felder übernehmen
function netTakeList(q) {
  if (q.metadata && q.metadata.fromCache) return;
  const str = v => typeof v === 'string' ? v.slice(0, 80) : null;
  NET.list = q.docs.map(x => { const v = x.data() || {}; return { id: x.id, status: v.status, names: [0, 1].map(i => netName((v.names || [])[i], i ? '' : tl('Spieler', 'Player'))), sets: Math.min(9, Math.max(0, +v.sets || 0)), winVP: +v.winVP || 0, fair: v.fair === true, turn: +v.turn || 0, at: +v.at || 0, hp: str(v.hp), ht: str(v.ht), hu: str(v.hu), guest: str(v.guest), gu: str(v.gu) }; })
    .filter(d => netIdOk(d.id) && ['offen', 'laeuft', 'fertig'].includes(d.status)).sort((a, b) => b.at - a.at).slice(0, 50);
  NET.state = 'bereit';
  if (NET.auto) { const a = NET.auto; NET.auto = null; const d = NET.list.find(x => x.id === a.id); if (d && d.status === 'laeuft') { if (a.role === 'h') { netHostEnter(d.id); return; } if (a.role === 'g') { netJoin(d.id); return; } } }
  netTick(); if (ui.setup) netRender();
}
function netTake(snap) { // Stand der eigenen Partie
  if (!NET.role || snap.metadata.fromCache) return;
  const d = snap.exists ? snap.data() : null;
  if (d && d.id !== NET.id || d && NET.d && d.rev < NET.d.rev) return; // verspätete ältere Antwort
  NET.d = d; netTick(); if (ui.setup) netRender();
}
function netWatch() { const id = NET.id; if (NET.unwatch) NET.unwatch(); NET.unwatch = netDoc(id).onSnapshot(s => { if (NET.id === id) netTake(s); }, () => {}); }
async function netLoad(id) { if (!netIdOk(id)) return null; try { const s = await netDoc(id).get(); const d = s.exists ? s.data() : null; return d && d.id === id ? d : null; } catch (e) { return null; } }
// Welche Plätze gehören mir? Erst nach Gerät, sonst nach Konto (anderes Gerät desselben Kontos)
function netSeats(d) {
  if (d.ht === NET.token) return ['h']; if (d.guest && d.guest === NET.token) return ['g'];
  return [NET.me && d.hu === NET.me && NET.can ? 'h' : '', NET.me && d.guest && d.gu === NET.me ? 'g' : ''].filter(Boolean);
}
const netDrop = async id => { await netEntry(id).delete(); await netDoc(id).delete(); };
let netPullAt = 0;
function netPull() { if (!NET.db || !NET.role || Date.now() - netPullAt < 1200) return; netPullAt = Date.now(); const id = NET.id; netDoc(id).get().then(s => { if (NET.id === id) netTake(s); }, () => {}); }
const netSays = f => NET.peers.filter(p => !p.sameTab && p.presence && p.presence.kl && typeof p.presence.kl === 'object').map(p => p.presence.kl).filter(f);
const netHostHere = d => !!d && netSays(k => k.r === 'h' && k.p === d.hp).length > 0;
const netGuestHere = (id, t) => netSays(k => k.r === 'g' && k.g === id && k.t === t).length > 0;
// Solange der andere nicht zu sehen ist, alle 3 s neu melden (b zählt hoch): So heilt auch eine verlorene Meldung
function netSay() {
  if (!NET.room) return;
  if (NET.role && !netOther() && Date.now() - (NET.beatAt || 0) > 3000) { NET.beatAt = Date.now(); NET.beat = (NET.beat || 0) + 1; }
  chatFor(); const kl = NET.role === 'h' ? { r: 'h', g: NET.id, p: NET.page, v: NET.saved === Infinity ? 0 : NET.saved, b: NET.beat || 0, ...chatSay() } : NET.role === 'g' ? { r: 'g', g: NET.id, t: NET.token, u: NET.me, n: NET.name, q: NET.q.slice(0, 12), b: NET.beat || 0, ...chatSay() } : null;
  let sub = false; if (NET.sub && kl) try { sub = NET.sub.peers().some(p => !p.sameTab && p.presence && p.presence.kl && p.presence.kl.g === NET.id && p.presence.kl.r !== kl.r); } catch (e) {}
  const s = JSON.stringify([kl, sub]); if (s === NET.said) return; NET.said = s;
  if (NET.sub) NET.sub.presence({ kl }).catch(() => { NET.said = ''; });
  NET.room.presence({ kl: sub ? { r: kl.r, g: kl.g, p: kl.p, t: kl.t } : kl }).then(() => { NET.sayErr = ''; }, e => { NET.said = ''; NET.sayErr = String(e && e.code || e).slice(0, 40); });
}
// ---------- Spielleiter ----------
const netName = (v, alt) => String(v || '').replace(/[<>&"'`]/g, '').trim().slice(0, 20) || alt;
function netPush() { // nach jeder Änderung: ganzer Stand, immer nur ein Schreibvorgang zugleich
  if (NET.role !== 'h') return;
  const run = isNet() && !ui.setup;
  NET.body = { id: NET.id, status: !run ? 'offen' : S.winner !== null ? 'fertig' : 'laeuft', names: NET.names, sets: NET.sets, winVP: NET.winVP, fair: !!NET.fair, hp: NET.page, ht: NET.token, hu: NET.me, guest: NET.guest, gu: NET.gu || null, ack: NET.ack, zu: hist.length, rev: ++NET.rev, turn: run ? S.turn : 0, at: NET.at, j: run ? JSON.stringify(S) : '' };
  netFlush();
}
async function netFlush() {
  if (NET.flying) return; NET.flying = true;
  while (NET.body) {
    const b = NET.body; NET.body = null;
    try { await netDoc(b.id).set(b); NET.errs = 0;
      const m = { ...b, sets: b.sets.length }; delete m.j; delete m.ack; delete m.zu; delete m.rev; const e = JSON.stringify(m); if (e !== NET.entry && NET.role === 'h' && NET.id === b.id) { await netEntry(b.id).set(m); NET.entry = e; }
       if (NET.role === 'h' && NET.id === b.id) { NET.saved = b.rev; netSay(); } }
    catch (e) {
      if (NET.drop) { NET.body = null; break; } console.warn('Kronland, Partie speichern', e); NET.errs++; if (!NET.body) NET.body = b; netChip();
      if (e && ['invalid_argument', 'not_granted', 'quota_exceeded'].includes(e.code) && NET.errs > 3) { NET.body = null; guardBox(tl('Die Partie auf zwei Geräten lässt sich gerade nicht speichern. Lade die Seite neu und versuche es noch einmal.', 'The two-device game cannot be saved right now. Reload the page and try again.')); break; }
      await sleep(Math.min(8000, 500 * 2 ** NET.errs));
    }
  }
  NET.flying = false; netChip();
}
const netIdle = async () => { while (NET.flying) await sleep(50); };
async function netOpen() { // neue Partie eröffnen und auf den Gegner warten
  netLeave(); await netIdle(); const rev = 1;
  for (const d of NET.list) if (d.ht === NET.token && d.status !== 'laeuft') netDrop(d.id).catch(() => {}); // eigene alte Einträge aufräumen
  Object.assign(NET, { role: 'h', had: false, at: Date.now(), seat: 0, id: netRid(), d: null, entry: '', guest: null, gu: null, ack: 0, rev, saved: Infinity, names: [netName(($('n0') || {}).value || (ui.names || {}).netn0, tl('Spieler', 'Player')), ''], sets: [...ui.sets], fair: !!SET.fair, winVP: ui.winVP });
  netWatch(); netPush(); netSay(); netTick(); netRender();
}
async function netHostEnter(id) { // Spielleiter kehrt zurück (Neuladen, anderes Gerät)
  netLeave(); await netIdle();
  const d = await netLoad(id);
  if (!d || d.status !== 'laeuft' && d.status !== 'offen') { toast(tl('Die Partie konnte nicht geladen werden.', 'The game could not be loaded.')); return; }
  Object.assign(NET, { role: 'h', had: false, at: +d.at || Date.now(), seat: 0, id: d.id, d, entry: '', guest: d.guest, gu: d.gu || null, ack: d.ack, rev: d.rev, saved: Infinity, names: [...d.names], sets: [...d.sets], fair: d.fair === true, winVP: d.winVP });
  if (d.status === 'laeuft') { S = JSON.parse(d.j); netEnter(); }
  netWatch(); netPush(); netSay(); netTick(); netRender();
}
function netEnter() {
  hist.length = 0; future.length = 0;
  Object.assign(ui, { setup: false, seenTurn: null, sel: null, mode: null, multi: [], discardSel: null, trade: null, counter: null, ask: null, tip: null, say: null, vpSeen: {}, saves: false, lobby: false, endOpen: false, lastRoll: -1, fxSeen: 0, seen: {}, handUids: null, sndTurn: S.turn, sndWin: S.winner !== null });
  render();
}
// Aus dem Netz kommen nur Zahlen, Wahrheitswerte und kurze Kennungen in den Spielstand, nie freier Text
function netClean(v, depth = 0) {
  if (v === null || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) return true;
  if (typeof v === 'string') return /^[\w-]{0,32}$/.test(v) && !(v in {});
  if (typeof v !== 'object' || depth > 4) return false;
  const e = Object.entries(v); return e.length <= 60 && e.every(([k, x]) => netClean(k) && netClean(x, depth + 1));
}
function netRemote(a) { // Zug des Gegners ausführen
  if (!netClean(a)) return;
  if (a.type === 'undo') { if (!netUndoOk(1)) return; const h = hist.pop(); S = JSON.parse(h.snap); ui.fxSeen = S.fxN || 0; ui.lastRoll = S.dice.roll; return; }
  const snap = JSON.stringify(S), turn = S.turn; let e;
  try { e = act(1, a); } catch (err) { console.warn('Kronland, Zug des Gegners', err); e = 'Fehler'; }
  if (e) { S = JSON.parse(snap); ui.fxSeen = Math.min(ui.fxSeen, S.fxN || 0); return; }
  hist.push({ snap, type: a.type, turn }); if (hist.length > 300) hist.shift(); future.length = 0; undoWall(snap, 1); ui.tip = null;
}
function netHostTick() {
  const d = NET.d, run = isNet() && !ui.setup;
  if (d && d.id === NET.id) NET.had = true;
  else if (NET.had) { if (run && S.winner !== null) netLeave(); else netKick(tl('Diese Partie wurde beendet.', 'This game has been closed.')); return; }
  if (d && d.hp !== NET.page && d.rev > NET.saved) { netKick(tl('Die Partie läuft jetzt an einem anderen Gerät weiter.', 'The game now continues on another device.')); return; }
  const here = netSays(k => k.r === 'g' && k.g === NET.id && typeof k.t === 'string' && Array.isArray(k.q));
  if (!run) { // wartet auf den Gegner
    const k = here[0]; if (!k) return;
    NET.guest = k.t.slice(0, 40); NET.gu = typeof k.u === 'string' ? k.u.slice(0, 80) : null; NET.ack = 0; NET.names[1] = netName(k.n, tl('Spieler', 'Player')); if (NET.names[1] === NET.names[0]) NET.names[1] += ' 2';
    beginGame([...NET.names], 'net', NET.sets, NET.winVP, NET.fair); return;
  }
  if (S.winner === null && !here.some(k => k.t === NET.guest) && here[0] && (!NET.gu || here[0].u === NET.gu)) { NET.guest = here[0].t.slice(0, 40); NET.ack = 0; netPush(); return; } // Gegner spielt an einem anderen Gerät weiter
  for (;;) {
    const m = here.filter(k => k.t === NET.guest).flatMap(k => k.q).find(x => x && x.n === NET.ack + 1);
    if (!m) return;
    if (netBusy()) { netSoon(); return; }
    NET.ack++; netRemote(m.a && typeof m.a === 'object' ? m.a : {}); netPush(); render();
  }
}
// ---------- Gegner ----------
async function netJoin(id) {
  netLeave(); await netIdle(); const d = await netLoad(id); if (!d) { toast(tl('Diese Partie gibt es nicht mehr.', 'This game no longer exists.')); netRender(); return; }
  NET.name = netName(($('n0') || {}).value || (ui.names || {}).netn0, tl('Spieler', 'Player'));
  Object.assign(NET, { role: 'g', seat: 1, id: d.id, d, rev: -1, seq: 0, q: [], saved: Infinity });
  netWatch(); netSay(); netTick(); netRender();
}
function netSent(a) { if (NET.role !== 'g') return; NET.q.push({ n: ++NET.seq, a: JSON.parse(JSON.stringify(a)) }); netSay(); }
const netCore = s => { const { log, ...r } = s; return JSON.stringify(r); };
function netGuestTick() {
  const d = NET.d;
  if (!d || d.id !== NET.id) { if (S && isNet() && !ui.setup && S.winner !== null) return; netKick(tl('Diese Partie wurde beendet.', 'This game has been closed.')); return; }
  if (d.status === 'offen') return;
  const inGame = isNet() && !ui.setup;
  if (d.guest !== NET.token) { if (inGame) netKick(tl('Die Partie läuft jetzt an einem anderen Gerät weiter.', 'The game now continues on another device.')); else if (d.gu && d.gu !== NET.me) netKick(tl('Dieser Partie ist schon jemand anderes beigetreten.', 'Someone else has already joined this game.')); return; }
  if (!inGame) { NET.seq = d.ack; NET.q = []; NET.rev = d.rev; S = JSON.parse(d.j); netSay(); netEnter(); return; }
  const host = netSays(k => k.r === 'h' && k.g === NET.id)[0]; if (host && host.v > d.rev) netPull(); // Stand ist schon weiter als hier angekommen
  if (NET.q.length && NET.q[0].n <= d.ack) { NET.q = NET.q.filter(x => x.n > d.ack); netSay(); }
  if (d.rev <= NET.rev || d.ack < NET.seq) return;
  if (netBusy()) { netSoon(); return; }
  NET.rev = d.rev; NET.seq = d.ack; const next = JSON.parse(d.j);
  if (hist.length > d.zu) hist.splice(0, hist.length - d.zu); // ohne zu (ältere Fassung) bleibt alles
  if (JSON.stringify(S) === d.j) { $('btnUndo').disabled = !undoAllowed(); return; }
  const same = netCore(S) === netCore(next);
  S = next; if (same) { if (hist.length === 0) ui.undoWall = S; render(); return; }
  hist.length = 0; future.length = 0; ui.undoWall = null;
  Object.assign(ui, { sel: null, mode: null, multi: [], discardSel: null, exch: { uid: null }, waive: null, move: null, counter: null, tip: null });
  if (ui.fxSeen > (S.fxN || 0)) { ui.fxSeen = S.fxN || 0; ui.lastRoll = S.dice.roll; } // der Gegner hat etwas zurückgenommen
  render();
}
// ---------- Beide ----------
const netBusy = () => !!ui.show || evOpen || Date.now() < ui.holdUntil; // Würfel und große Karten erst zu Ende zeigen
let netSoonT = 0;
function netSoon() { clearTimeout(netSoonT); netSoonT = setTimeout(netTick, 120); }
// Alle sichtbaren Geräte: aus dem gemeinsamen Raum und aus dem Raum dieser Partie
function netPeers() {
  const m = new Map();
  for (const x of [NET.room, NET.sub]) { if (x) try { for (const p of x.peers()) if (!m.has(p.peer) || (p.presence && p.presence.kl)) m.set(p.peer, p); } catch (e) {} }
  NET.peers = [...m.values()];
}
// Eigener Raum je Partie, falls sich beide im gemeinsamen Raum nicht sehen; schlägt der Beitritt fehl, alle 5 s ein neuer Versuch
function netSub() {
  const want = NET.role && NET.id ? 'partie-' + NET.id : null;
  if (NET.sub && NET.sub.name !== want) { const old = NET.sub; NET.sub = null; old.leave().catch(() => {}); }
  if (!want || NET.sub || NET.subBusy || typeof NET.room.join !== 'function' || Date.now() - (NET.subAt || 0) < 5000) return;
  NET.subBusy = true; NET.subAt = Date.now();
  NET.room.join(want).then(x => {
    NET.subBusy = false; NET.sub = x; NET.subErr = ''; NET.said = '';
    x.onPeers(() => netTick(), e => { if (NET.sub === x) { NET.sub = null; NET.subErr = String(e && e.code || e).slice(0, 40); } });
    netTick();
  }, e => { NET.subBusy = false; NET.subErr = String(e && e.code || e).slice(0, 40); });
}
const netOther = () => netSays(k => k.g === NET.id && k.r === (NET.role === 'h' ? 'g' : 'h')).length > 0;
// Zustand der Live-Verbindung für den Wartebildschirm, damit man sieht, auf welcher Seite es hängt
function netLine() {
  if (!NET.role) return '';
  let on = false; try { on = !!NET.room && NET.room.connected(); } catch (e) {}
  const n = NET.peers.length;
  return `<br><b>${on ? tl('Live-Verbindung steht', 'Live connection is up') : tl('Live-Verbindung fehlt noch', 'No live connection yet')}</b> · ${tl(`${n} ${n === 1 ? 'Gerät' : 'Geräte'} sichtbar`, `${n} ${n === 1 ? 'device' : 'devices'} visible`)}${NET.sayErr ? ' · ' + esc(NET.sayErr) : ''} · ${tl('Partieraum', 'Game room')}: ${NET.sub ? 'ok' : esc(NET.subErr || '…')}${NET.peers.some(p => p.sameTab && p.guest) ? ' · ' + tl('Gast', 'Guest') : ''}`;
}
function netLook() { // nicht nur auf die Meldung des Raums verlassen, sondern jede Sekunde selbst nachsehen
  if (NET.room) { netPeers(); netSub(); chatTake(); netSay(); }
  const lb = $('lobbylist'), le = $('lobbyEnd'); if (lb) { const h = netLobbyList(); if (lb.dataset.h !== h) { lb.dataset.h = h; lb.innerHTML = h; } if (le) le.disabled = !NET.list.length; }
  const l = $('netline'); if (l) { const h = netLine(); if (l.innerHTML !== h) l.innerHTML = h; }
}
function netTick() { try { netLook(); if (NET.role === 'h') netHostTick(); else if (NET.role === 'g') netGuestTick(); } catch (err) { console.warn('Kronland, zwei Geräte', err); guardGlobal(err); } netChip(); }
function netLeave() {
  if (!NET.role) return; const id = NET.id, over = NET.role === 'h' && isNet() && !ui.setup && S.winner !== null;
  NET.role = null; NET.q = []; NET.d = null; if (NET.unwatch) { NET.unwatch(); NET.unwatch = null; } netSay();
  if (over) setTimeout(() => netIdle().then(() => netDrop(id)).catch(() => {}), 1500); // fertige Partie aus der Lobby nehmen
}
function netKick(msg) { NET.body = null; netLeave(); if (isNet() && !ui.setup) { ui.show && ui.show.end(); ui.setup = true; ui.ask = null; } render(); toast(msg, 6000); }
// Beim Gegner zählt, was der Spielleiter noch zurücknehmen kann (zu); nach dessen Neuladen ist das nichts mehr
function netUndoLeft() { const d = NET.d; return NET.role !== 'g' || !d || d.zu === undefined ? 1 : NET.q.reduce((n, x) => x.n > d.ack ? n + (x.a.type === 'undo' ? -1 : 1) : n, d.zu); }
function netUndoOk(seat) {
  if (netUndoLeft() <= 0) return false;
  const top = hist[hist.length - 1], pr = S.prompts[0];
  return !!top && S.winner === null && ['build', 'place', 'trade'].includes(top.type) && top.turn === S.turn && S.active === seat && !(pr && pr.player !== seat);
}
function netChipHTML() {
  if (!isNet()) return '';
  const n = esc(S.players[1 - NET.seat].name), here = NET.role === 'h' ? netGuestHere(NET.id, NET.guest) : netHostHere(NET.d);
  if (here) NET.seenAt = Date.now();
  if (NET.errs > 1) return `<span class="netoff">○ ${tl('Verbindung gestört, es wird weiter versucht …', 'Connection trouble, still trying …')}</span>`;
  return here || Date.now() - NET.seenAt < 5000 ? `<span class="neton">● ${n} ${tl('ist verbunden', 'is connected')}</span>` : `<span class="netoff">○ ${n} ${tl('ist gerade nicht verbunden. Die Partie geht weiter, sobald beide das Spiel offen haben.', 'is not connected right now. The game continues once both have it open.')}</span>`;
}
function netChip() { chatDraw(); const e = $('netchip'); if (e) { const h = netChipHTML(); if (e.innerHTML !== h) e.innerHTML = h; } }
function netRender() { // Titelbildschirm neu zeichnen, ohne beim Tippen zu stören
  if (!ui.setup) { netChip(); return; }
  const f = document.activeElement, id = f && f.tagName === 'INPUT' && f.closest('#setup') ? f.id : '', pos = id ? f.selectionStart : 0;
  render(); if (id && $(id)) { $(id).focus(); try { $(id).setSelectionRange(pos, pos); } catch (e) {} }
}
