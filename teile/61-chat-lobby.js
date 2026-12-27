// ---------- Chat ----------
// Nachrichten reisen in der Anwesenheitsmeldung mit (c: noch nicht bestätigte eigene, ca: letzte empfangene). Sie bleiben darin, bis der
// andere sie bestätigt. Fremder Text wird nie Teil des Spielstands und immer nur über esc() oder textContent angezeigt.
const CHAT = { id: '', log: [], ca: 0, oa: 0, unread: 0, open: false, popT: 0 };
const CHAT_MAX = 140, CHAT_Q = () => [tl('Viel Glück!', 'Good luck!'), tl('Guter Zug!', 'Nice move!'), tl('Du bist dran', 'Your turn'), tl('Moment bitte', 'One moment'), '😄', '😱'];
const chatText = v => typeof v === 'string' ? [...v.replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim()].slice(0, CHAT_MAX).join('') : '';
const chatSave = () => netLs('kronland-chat-' + NET.role, JSON.stringify({ id: CHAT.id, log: CHAT.log, ca: CHAT.ca, oa: CHAT.oa, unread: CHAT.unread }));
function chatFor() { // Verlauf gehört zu einer Partie; nach dem Neuladen ist er wieder da
  if (!NET.role || !NET.id || CHAT.id === NET.id) return;
  let o = null; try { o = JSON.parse(netLs('kronland-chat-' + NET.role)); } catch (e) {}
  const ok = o && o.id === NET.id && Array.isArray(o.log);
  Object.assign(CHAT, { id: NET.id, log: ok ? o.log : [], ca: ok && +o.ca || 0, oa: ok && +o.oa || 0, unread: ok && +o.unread || 0, open: false }); chatPop('');
}
const chatSay = () => ({ c: CHAT.log.filter(m => m.m && m.i > CHAT.oa).slice(0, 5).map(m => ({ i: m.i, t: m.t })), ca: CHAT.ca });
function chatTake() {
  if (!NET.role) return; chatFor();
  const d = NET.d, k = netSays(k => k.g === NET.id && (NET.role === 'h' ? k.r === 'g' && k.t === NET.guest : k.r === 'h' && !!d && k.p === d.hp))[0]; if (!k) return;
  let ch = false, last = '';
  if (Number.isSafeInteger(k.ca) && k.ca !== CHAT.oa) { CHAT.oa = k.ca; ch = true; }
  if (Array.isArray(k.c)) for (const m of k.c.slice(0, 5)) {
    if (!m || !Number.isSafeInteger(m.i) || m.i <= CHAT.ca) continue;
    CHAT.ca = m.i; ch = true; const t = chatText(m.t); if (!t) continue;
    CHAT.log.push({ m: 0, i: m.i, t }); if (!CHAT.open) CHAT.unread++; last = t;
  }
  if (CHAT.log.length > 80) CHAT.log.splice(0, CHAT.log.length - 80);
  if (ch) chatSave(); if (last) { SFX.chat(); if (!CHAT.open) chatPop(`${chatWho()}: ${last}`); }
}
const chatWho = () => (NET.role === 'h' ? NET.names && NET.names[1] : NET.d && NET.d.names[0]) || tl('Gegner', 'Opponent');
function chatPop(s) { const e = $('chatpop'); clearTimeout(CHAT.popT); e.textContent = s; e.hidden = !s; if (s) CHAT.popT = setTimeout(() => chatPop(''), 7000); }
function chatSend(v) {
  const t = chatText(v); if (!t || !NET.role) return false;
  CHAT.log.push({ m: 1, i: Math.max(Date.now(), ...CHAT.log.filter(m => m.m).map(m => m.i + 1)), t }); chatSave(); netSay(); chatDraw(true); return true;
}
function chatOpen(on) {
  CHAT.open = on; chatPop(''); if (on) { CHAT.unread = 0; chatSave(); } chatDraw(true);
  if (on && matchMedia('(pointer:fine)').matches) $('chatin').focus(); // am iPad soll die Tastatur nicht ungefragt aufgehen
}
function chatDraw(end) {
  const b = $('btnChat'), box = $('chat'), on = !!NET.role;
  if (b.hidden === on) { b.hidden = !on; if (!on) { CHAT.open = false; chatPop(''); } }
  const n = $('chatn'); n.hidden = !CHAT.unread; const nt = String(CHAT.unread); if (n.textContent !== nt) n.textContent = nt;
  if (!on || !CHAT.open) { box.hidden = true; return; }
  const lang = tl('de', 'en');
  if (box.dataset.l !== lang) {
    box.dataset.l = lang;
    box.innerHTML = `<div class="chathd"><b id="chatwho"></b><button type="button" data-c="x" aria-label="${tl('Chat schließen', 'Close chat')}">✕</button></div><div id="chatlog" aria-live="polite"></div><div class="chatq">${CHAT_Q().map(q => `<button type="button" data-c="q">${q}</button>`).join('')}</div><form autocomplete="off"><input id="chatin" maxlength="${CHAT_MAX}" enterkeyhint="send" placeholder="${tl('Nachricht …', 'Message …')}" aria-label="${tl('Nachricht', 'Message')}"><button class="primary">${tl('Senden', 'Send')}</button></form>`;
  }
  // unter dem Zugfeld rechts, damit Würfeln und Bauen frei bleiben; beim Tippen am iPad ganz oben, über der Tastatur
  const tb = document.querySelector('#side .turnbox'), q = tb && !ui.setup ? tb.getBoundingClientRect() : null, hd = document.querySelector('header.top').offsetHeight + 8;
  const typing = document.activeElement === $('chatin') && matchMedia('(pointer:coarse)').matches;
  const top = q && q.width && q.left > innerWidth / 2 && !typing ? Math.max(hd, Math.min(q.bottom + 8, innerHeight - 382)) : hd; box.style.top = Math.round(top) + 'px';
  box.hidden = false; const w = 'Chat · ' + chatWho(); if ($('chatwho').textContent !== w) $('chatwho').textContent = w;
  const l = $('chatlog'), h = CHAT.log.map(m => `<div class="cmsg${m.m ? ' me' : ''}">${esc(m.t)}${m.m && m.i > CHAT.oa ? ` <small>${tl('wird zugestellt …', 'sending …')}</small>` : ''}</div>`).join('') || `<p>${tl('Schreib deinem Gegner etwas oder tippe unten auf einen Spruch.', 'Write something to your opponent or tap a phrase below.')}</p>`;
  if (l.dataset.h !== h) { const low = l.scrollHeight - l.scrollTop - l.clientHeight < 40; l.dataset.h = h; l.innerHTML = h; if (low || end) l.scrollTop = l.scrollHeight; } else if (end) l.scrollTop = l.scrollHeight;
}
$('chat').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; if (b.dataset.c === 'x') chatOpen(false); else chatSend(b.textContent); });
$('chat').addEventListener('submit', e => { e.preventDefault(); const f = $('chatin'); if (chatSend(f.value)) f.value = ''; });
$('chat').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') chatOpen(false); });
for (const t of ['focusin', 'focusout']) $('chat').addEventListener(t, () => setTimeout(chatDraw, 0));
$('chatpop').addEventListener('click', () => chatOpen(true));
// ---------- Lobby ----------
function netLobbyList() {
  const M = NET_MSG();
  if (NET.state !== 'bereit') return `<p>${M[NET.state] || M.laden}</p>`;
  if (!NET.list.length) return `<p>${tl('Gerade ist keine Partie offen.', 'No game is open right now.')}</p>`;
  return NET.list.map(d => {
    const me = NET.role && NET.id === d.id ? NET.role : '', seats = netSeats(d), free = ui.setup && !NET.role;
    const st = d.status === 'offen' ? tl('wartet auf Gegner', 'waiting for an opponent') : d.status === 'fertig' ? tl('zu Ende', 'finished') : `${tl('läuft, Zug', 'running, turn')} ${d.turn || 1}`;
    const dot = (on, n) => `<span class="${on ? 'neton' : 'netoff'}">${on ? '●' : '○'} ${esc(n)} ${on ? tl('ist da', 'is here') : tl('ist nicht da', 'is not here')}</span>`;
    const b = (a, t, c) => `<button ${c ? 'class="primary"' : ''} data-a="${a}" data-id="${d.id}">${t}</button>`, o = [];
    if (free && d.status === 'offen' && d.ht !== NET.token) o.push(b('netJoin', tl('Beitreten', 'Join'), 1));
    if (free && d.status === 'laeuft') for (const s of seats) o.push(b(s === 'h' ? 'netResume' : 'netJoin', seats.length > 1 ? tl(`Weiter als ${esc(d.names[s === 'h' ? 0 : 1])}`, `Continue as ${esc(d.names[s === 'h' ? 0 : 1])}`) : tl('Weiterspielen', 'Continue'), 1));
    if (NET.owner || seats.includes('h')) o.push(b('lobbyDrop', tl('Beenden', 'Close')));
    return `<div class="slotrow"><div class="slotinfo"><b>${esc(d.names[0])}${d.names[1] ? ' ' + tl('gegen', 'vs') + ' ' + esc(d.names[1]) : ''}</b><small>${st} · ${d.winVP} ${tl('Siegpunkte', 'victory points')} · ${d.sets ? d.sets === 1 ? tl('1 Erweiterung', '1 expansion') : `${d.sets} ${tl('Erweiterungen', 'expansions')}` : tl('Grundspiel', 'base game')}${d.fair ? ' · ' + tl('ausgeglichene Würfel', 'balanced dice') : ''}</small>${d.at ? `<small>${tl('eröffnet', 'opened')} ${slotDate(d.at)}</small>` : ''}<small>${dot(me === 'h' || netHostHere(d), d.names[0])}${d.names[1] ? ' ' + dot(me === 'g' || netGuestHere(d.id, d.guest), d.names[1]) : ''}</small></div><div class="slotbtns">${o.join('')}</div></div>`;
  }).join('');
}
function lobbyHTML() {
  return `<div class="ov savesov"><div class="modal" style="max-width:640px"><h2>${tl('Lobby', 'Lobby')}</h2>
  <p class="hint">${tl('Hier siehst du alle Partien auf zwei Geräten. Mehrere können gleichzeitig laufen.', 'Here you see all two-device games. Several can run at the same time.')}</p>
  <div class="slotlist" id="lobbylist">${netLobbyList()}</div>
  <div class="btnrow">${NET.owner ? `<button data-a="lobbyEnd" id="lobbyEnd" ${NET.list.length ? '' : 'disabled'}>${tl('Alle Partien beenden', 'Close all games')}</button>` : ''}<button class="primary" data-a="lobbyClose">${tl('Schließen', 'Close')}</button></div></div></div>`;
}
async function netEndOne(id) {
  const mine = NET.role && NET.id === id, inGame = mine && isNet() && !ui.setup; if (!netIdOk(id)) return;
  if (mine) { NET.drop = true; NET.body = null; netLeave(); if (inGame) { if (ui.show) ui.show.end(); ui.setup = true; } } render();
  try { await netIdle(); await netDrop(id); toast(tl('Die Partie ist beendet.', 'The game is closed.'), 4000); } catch (e) { toast(tl('Das Beenden hat nicht geklappt. Prüfe die Verbindung und versuche es noch einmal.', 'Closing did not work. Check the connection and try again.'), 6000); }
  NET.drop = false; render();
}
async function netEndAll() {
  const inGame = isNet() && !ui.setup;
  NET.drop = true; NET.body = null; netLeave(); if (inGame) { if (ui.show) ui.show.end(); ui.setup = true; } render();
  try {
    await netIdle(); for (const c of ['lobby', 'partie']) { const q = await NET.db.collection(c).get(); for (const x of q.docs) await NET.db.doc(c + '/' + x.id).delete(); }
    toast(tl('Alle Partien auf zwei Geräten sind beendet.', 'All two-device games are closed.'), 5000);
  } catch (e) { toast(tl('Das Beenden hat nicht geklappt. Prüfe die Verbindung und versuche es noch einmal.', 'Closing did not work. Check the connection and try again.'), 6000); }
  NET.drop = false; render();
}
// Was der Titelbildschirm gerade anbietet: Hinweis, Hauptknopf [aktion, text, klein] und Nebenknöpfe
function netSetup() {
  const d = NET.d, M = NET_MSG(), wait = t => ({ main: ['', t, ''], more: [] });
    if (NET.state === 'aus' || NET.state === 'laden') return { ...wait(tl('Einen Moment …', 'One moment …')), note: M.laden };
  if (NET.state !== 'bereit') return { ...wait(tl('Keine Verbindung', 'No connection')), note: M[NET.state] };
  if (NET.roomDead) return { ...wait(tl('Keine Verbindung', 'No connection')), note: M.live };
  const host = d ? esc(d.names[0]) : '', guest = d ? esc(d.names[1]) : '';
  if (NET.role === 'h') return { ...wait(tl('Warte auf Gegner …', 'Waiting for opponent …')), more: [['netCancel', tl('Abbrechen', 'Cancel')]], note: tl('Die Partie ist offen. Dein Gegner öffnet jetzt das Spiel auf seinem Gerät, wählt „Zwei Geräte“ und tippt auf „Partie beitreten“. Dann geht es auf beiden los.', 'The game is open. Your opponent now opens the game on their device, chooses “Two devices” and taps “Join game”. Then it starts on both.') };
  if (NET.role === 'g') return { ...wait(tl(`Warte auf ${host} …`, `Waiting for ${host} …`)), more: [['netCancel', tl('Abbrechen', 'Cancel')]], note: tl(`Es geht los, sobald ${host} das Spiel offen hat.`, `It starts as soon as ${host} has the game open.`) };
  const mine = NET.list.find(x => x.status === 'laeuft' && netSeats(x).length), open = NET.list.filter(x => x.status === 'offen' && x.ht !== NET.token), o0 = open.find(netHostHere) || open[0];
  const act = (a, id) => a + '" data-id="' + id, start = NET.can ? [['netOpen', tl('Partie eröffnen', 'Open a game')]] : [];
  if (mine) { const s = netSeats(mine)[0], i = s === 'h' ? 0 : 1; return { main: [act(s === 'h' ? 'netResume' : 'netJoin', mine.id), tl(`Weiterspielen als ${esc(mine.names[i])}`, `Continue as ${esc(mine.names[i])}`), `${tl('gegen', 'against')} ${esc(mine.names[1 - i])} · ${tl('Zug', 'turn')} ${mine.turn || 1}`], more: start, note: tl('Deine Partie läuft noch. Alle Partien findest du in der Lobby.', 'Your game is still running. You find all games in the lobby.') }; }
  if (o0) return { main: [act('netJoin', o0.id), tl('Partie beitreten', 'Join game'), `${tl('gegen', 'against')} ${esc(o0.names[0])} · ${o0.winVP} ${tl('Siegpunkte', 'victory points')}${o0.fair ? ' · ' + tl('ausgeglichene Würfel', 'balanced dice') : ''}`], more: start, note: open.length > 1 ? tl(`${open.length} Partien warten auf einen Gegner. In der Lobby kannst du eine aussuchen.`, `${open.length} games are waiting for an opponent. Pick one in the lobby.`) : tl(`${esc(o0.names[0])} hat eine Partie eröffnet. Siegpunkte und Erweiterungen sind dort schon festgelegt.`, `${esc(o0.names[0])} has opened a game. Victory points and expansions are already set there.`) };
  if (!NET.can) return { ...wait(tl('Noch keine Partie offen', 'No open game yet')), note: tl('Eröffnen können alle, die „Kann bearbeiten“ haben. Sobald eine Partie offen ist, kannst du hier beitreten.', 'Everyone with “Can edit” can open a game. As soon as one is open, you can join here.') };
  const fresh = ['netOpen', tl('Partie eröffnen', 'Open a game'), ''];
  return { main: fresh, more: [], note: tl('Du eröffnest die Partie mit den Siegpunkten und Erweiterungen von hier. Dein Gegner tritt auf seinem Gerät bei. Beide lassen das Spiel während der Partie offen.', 'You open the game with the victory points and expansions chosen here. Your opponent joins on their device. Both keep the game open while playing.') };
}

