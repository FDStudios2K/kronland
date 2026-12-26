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
  const M = NET_MSG(), d = NET.d;
  if (NET.state !== 'bereit') return `<p>${M[NET.state] || M.laden}</p>`;
  if (!d) return `<p>${tl('Gerade ist keine Partie offen.', 'No game is open right now.')}</p>`;
  const st = d.status === 'offen' ? tl('wartet auf Gegner', 'waiting for an opponent') : d.status === 'fertig' ? tl('zu Ende', 'finished') : `${tl('läuft, Zug', 'running, turn')} ${+d.turn || 1}`;
  const me = NET.role && NET.id === d.id ? NET.role : '', dot = (on, n) => `<span class="${on ? 'neton' : 'netoff'}">${on ? '●' : '○'} ${esc(n)} ${on ? tl('ist da', 'is here') : tl('ist nicht da', 'is not here')}</span>`;
  const act = ui.setup && !NET.role && d.status !== 'fertig' ? netSetup().main : [''];
  return `<div class="slotrow"><div class="slotinfo"><b>${esc(d.names[0])}${d.names[1] ? ' ' + tl('gegen', 'vs') + ' ' + esc(d.names[1]) : ''}</b><small>${st} · ${+d.winVP} ${tl('Siegpunkte', 'victory points')} · ${d.sets.length ? d.sets.length === 1 ? tl('1 Erweiterung', '1 expansion') : `${d.sets.length} ${tl('Erweiterungen', 'expansions')}` : tl('Grundspiel', 'base game')}${d.fair === true ? ' · ' + tl('ausgeglichene Würfel', 'balanced dice') : ''}</small>${+d.at ? `<small>${tl('eröffnet', 'opened')} ${slotDate(+d.at)}</small>` : ''}<small>${dot(me === 'h' || netHostHere(d), d.names[0])}${d.names[1] ? ' ' + dot(me === 'g' || netGuestHere(d.id, d.guest), d.names[1]) : ''}</small></div><div class="slotbtns">${act[0] && act[0] !== 'netOpen' ? `<button class="primary" data-a="${act[0]}">${act[1]}</button>` : ''}</div></div>`;
}
function lobbyHTML() {
  return `<div class="ov savesov"><div class="modal" style="max-width:640px"><h2>${tl('Lobby', 'Lobby')}</h2>
  <p class="hint">${tl('Hier siehst du die Partien auf zwei Geräten. Es gibt immer nur eine, eine neue ersetzt die alte.', 'Here you see the two-device games. There is only ever one, a new one replaces the old.')}</p>
  <div class="slotlist" id="lobbylist">${netLobbyList()}</div>
  <div class="btnrow">${NET.owner !== false ? `<button data-a="lobbyEnd" id="lobbyEnd" ${NET.d ? '' : 'disabled'}>${tl('Alle Partien beenden', 'Close all games')}</button>` : ''}<button class="primary" data-a="lobbyClose">${tl('Schließen', 'Close')}</button></div></div></div>`;
}
async function netEndAll() {
  const inGame = isNet() && !ui.setup;
  NET.drop = true; NET.body = null; netLeave(); if (inGame) { if (ui.show) ui.show.end(); ui.setup = true; } render();
  try {
    await netIdle(); const q = await NET.db.collection('partie').get();
    for (const x of q.docs) await NET.db.doc('partie/' + x.id).delete();
    NET.d = null; toast(tl('Alle Partien auf zwei Geräten sind beendet.', 'All two-device games are closed.'), 5000);
  } catch (e) { toast(tl('Das Beenden hat nicht geklappt. Prüfe die Verbindung und versuche es noch einmal.', 'Closing did not work. Check the connection and try again.'), 6000); }
  NET.drop = false; render();
}
// Was der Titelbildschirm gerade anbietet: Hinweis, Hauptknopf [aktion, text, klein] und Nebenknöpfe
function netSetup() {
  const d = NET.d, M = NET_MSG(), own = NET.owner !== false, wait = t => ({ main: ['', t, ''], more: [] });
  if (NET.state === 'aus' || NET.state === 'laden') return { ...wait(tl('Einen Moment …', 'One moment …')), note: M.laden };
  if (NET.state !== 'bereit') return { ...wait(tl('Keine Verbindung', 'No connection')), note: M[NET.state] };
  if (NET.roomDead) return { ...wait(tl('Keine Verbindung', 'No connection')), note: M.live };
  const host = d ? esc(d.names[0]) : '', guest = d ? esc(d.names[1]) : '';
  if (NET.role === 'h') return { ...wait(tl('Warte auf Gegner …', 'Waiting for opponent …')), more: [['netCancel', tl('Abbrechen', 'Cancel')]], note: tl('Die Partie ist offen. Dein Gegner öffnet jetzt das Spiel auf seinem Gerät, wählt „Zwei Geräte“ und tippt auf „Partie beitreten“. Dann geht es auf beiden los.', 'The game is open. Your opponent now opens the game on their device, chooses “Two devices” and taps “Join game”. Then it starts on both.') };
  if (NET.role === 'g') return { ...wait(tl(`Warte auf ${host} …`, `Waiting for ${host} …`)), more: [['netCancel', tl('Abbrechen', 'Cancel')]], note: tl(`Es geht los, sobald ${host} das Spiel offen hat.`, `It starts as soon as ${host} has the game open.`) };
  const fresh = ['netOpen', tl('Partie eröffnen', 'Open a game'), ''];
  if (d && d.status === 'laeuft') {
    const sub = `${host} ${tl('gegen', 'vs')} ${guest} · ${tl('Zug', 'turn')} ${+d.turn || 1}`, asG = ['netJoin', tl(`Weiterspielen als ${guest}`, `Continue as ${guest}`), sub], asH = ['netResume', tl(`Weiterspielen als ${host}`, `Continue as ${host}`), sub];
    if (!own) return { main: asG, more: [], note: tl(`Deine Partie gegen ${host} läuft noch.`, `Your game against ${host} is still running.`) };
    const mineG = d.guest === NET.token && d.ht !== NET.token;
    return { main: mineG ? asG : asH, more: [mineG ? asH : asG, ['netNew', tl('Neue Partie eröffnen', 'Open a new game')]], note: tl('Es läuft noch eine Partie. Sie ist gesichert, bis du eine neue eröffnest.', 'A game is still running. It is kept until you open a new one.') };
  }
  if (d && d.status === 'offen' && !(own && d.ht === NET.token && !netHostHere(d))) return { main: ['netJoin', tl('Partie beitreten', 'Join game'), tl(`gegen ${host}`, `against ${host}`) + ` · ${+d.winVP} ${tl('Siegpunkte', 'victory points')}${d.fair === true ? ' · ' + tl('ausgeglichene Würfel', 'balanced dice') : ''}`], more: own ? [['netOpen', tl('Neue Partie eröffnen', 'Open a new game')]] : [], note: tl(`${host} hat eine Partie eröffnet. Siegpunkte und Erweiterungen sind dort schon festgelegt.`, `${host} has opened a game. Victory points and expansions are already set.`) };
  if (!own) return { ...wait(tl('Noch keine Partie offen', 'No open game yet')), note: tl('Sobald der Besitzer des Spiels eine Partie eröffnet, kannst du hier beitreten.', 'As soon as the owner of the game opens one, you can join here.') };
  return { main: fresh, more: [], note: tl('Du eröffnest die Partie mit den Siegpunkten und Erweiterungen von hier. Dein Gegner tritt auf seinem Gerät bei. Beide lassen das Spiel während der Partie offen.', 'You open the game with the victory points and expansions chosen here. Your opponent joins on their device. Both keep the game open while playing.') };
}

