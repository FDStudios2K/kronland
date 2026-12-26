// ---------- Sandbox: freies Ausprobieren, gespeichert getrennt von der normalen Partie ----------
function newSandbox() {
  const bot = ui.newMode !== 'hot', nm = i => String((ui.names || {})[ui.newMode + 'n' + i] || '').trim().slice(0, 20);
  hist.length = 0; future.length = 0;
  newGame([bot ? 'User' : nm(0) || tl('Spieler Rot', 'Red player'), bot ? tl('Gegner', 'Opponent') : nm(1) || tl('Spieler Blau', 'Blue player')], (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, EXPANSIONS.filter(e => e.ready).map(e => e.id));
  Object.assign(S, { sandbox: true, mode: bot ? 'bot' : 'hot', difficulty: bot ? ui.diff : 'normal', winVP: ui.winVP, gid: 'sb' + Date.now().toString(36), sbDice: { prod: null, ev: null }, active: 0, phase: 'roll', prompts: [], tasks: [], log: [] });
  log(tl('Sandbox: Alle Karten aller Erweiterungen sind verfügbar.', 'Sandbox: all cards from all expansions are available.'));
  ui.tutPending = false; ui.sbOpp = false; ui.say = null; ui.vpSeen = {};
  loadState(S);
}
function loadSandbox() { // verwirft einen Stand, dessen Karten es nicht mehr gibt
  try {
    const t = localStorage.getItem(SANDBOX_KEY), s = t ? JSON.parse(t) : null;
    return s && s.v === 2 && s.sandbox && [...t.matchAll(/"uid":\d+,"key":"([^"]+)"/g)].every(m => CARDS[m[1]]) && s.events.every(k => EVENTS[k]) ? s : null;
  } catch (e) { return null; }
}
const sandboxWho = () => { const hi = humanIdx(); return ui.sbOpp ? opp(hi) : P(hi); };
// Eingriff in den Stand: mit Sicherheitsnetz, rücknehmbar über „Zurück“
function sandboxDo(f) {
  if (!S || !S.sandbox || ui.setup) return;
  const snap = JSON.stringify(S);
  try {
    f(sandboxWho());
    const i = S.prompts.findIndex(p => p.kind === 'refill'); // Hand geändert: neu zählen, wie viele Karten noch fehlen
    if (i >= 0) { const [pr] = S.prompts.splice(i, 1); S.tasks.unshift({ type: 'refill', p: pr.player }); }
    S.ops = (S.ops || 0) + 1; afterChange();
    if (JSON.stringify(S) === snap) return;
    hist.push({ snap, type: 'sandbox', turn: S.turn }); if (hist.length > 300) hist.shift(); future.length = 0;
    ui.sel = null; ui.tip = null; save(); render();
  } catch (err) { rollback(snap); guardReport(err, guardMoveText(), { type: 'sandbox' }, snap); render(); }
}
const sandboxSeg = () => { const hi = humanIdx(); return `<div class="sbseg">${[['me', P(hi)], ['opp', opp(hi)]].map(([v, q]) => `<button data-a="sbFor" data-v="${v}" class="${(v === 'opp') === !!ui.sbOpp ? 'primary' : ''}" aria-pressed="${(v === 'opp') === !!ui.sbOpp}">${esc(q.name)}</button>`).join('')}</div>`; };
function sandboxBox() {
  if (!S || !S.sandbox) return '';
  const q = sandboxWho(), dc = S.sbDice || {}, opt = (v, l, cur) => `<option value="${v}" ${String(cur || '') === String(v) ? 'selected' : ''}>${l}</option>`;
  return `<div class="box sbbox"><h3>${ico('i-m-flask', 'inl')} Sandbox</h3><span class="sblab">${tl('Karten und Rohstoffe für', 'Cards and resources for')}</span>${sandboxSeg()}
   <div class="btnrow" style="margin:0 0 8px"><button class="primary" style="flex:1" data-a="sbCards">${ico('i-m-cards', 'inl')} ${tl('Karten aussuchen', 'Pick cards')}</button></div>
   <div class="sbres">${RK.map(r => `<div title="${RES[r].n}">${rIco(r)}<button data-a="sbRes" data-r="${r}" data-n="-" ${have(q, r) ? '' : 'disabled'} aria-label="${RES[r].n} −1">−</button><b>${have(q, r)}</b><button data-a="sbRes" data-r="${r}" data-n="+" ${canGain(q, r) ? '' : 'disabled'} aria-label="${RES[r].n} +1">+</button></div>`).join('')}</div>
   <div class="btnrow"><button style="flex:1" data-a="sbFill">${tl('Alle füllen', 'Fill all')}</button><button style="flex:1" data-a="sbEmpty">${tl('Alle leeren', 'Empty all')}</button></div>
   <span class="sblab">${tl('Nächste Würfe', 'Next rolls')}</span><div class="sbdice"><select data-sbd="prod" aria-label="${tl('Ertragswürfel', 'Production die')}">${opt('', tl('Ertrag: Zufall', 'Production: random'), dc.prod)}${[1, 2, 3, 4, 5, 6].map(n => opt(n, tl('Ertrag: ', 'Production: ') + n, dc.prod)).join('')}</select><select data-sbd="ev" aria-label="${tl('Ereigniswürfel', 'Event die')}">${opt('', tl('Ereignis: Zufall', 'Event: random'), dc.ev)}${Object.keys(FACES).map(k => opt(k, esc(FACES[k].name), dc.ev)).join('')}</select></div>
   <span class="sblab">${tl('Den Gegner spielt', 'The opponent is played by')}</span><div class="sbseg" style="margin-bottom:0">${[['bot', tl('Computer', 'Computer')], ['hot', tl('Ich selbst', 'Me')]].map(([v, l]) => `<button data-a="sbMode" data-v="${v}" class="${S.mode === v ? 'primary' : ''}" aria-pressed="${S.mode === v}">${l}</button>`).join('')}</div>
   <div class="btnrow"><button style="flex:1" data-a="sbReset">${tl('Sandbox neu beginnen', 'Restart sandbox')}</button></div></div>`;
}
document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.sbd, v = e.target.value; if (k) sandboxDo(() => { S.sbDice = { ...S.sbDice, [k]: v ? (k === 'prod' ? +v : v) : null }; }); });
// Kartenauswahl: liegt in einem eigenen Fenster, damit Suche und Scrollposition beim Neuzeichnen des Spiels stehen bleiben
function sandboxPick(open) {
  const box = $('sbpick'); box.hidden = !open; if (!open) { box.innerHTML = ''; return; }
  const setN = id => { const e = EXPANSIONS.find(x => x.id === id); return e ? tl(e.de, e.en) : tl('Grundspiel', 'Base game'); }, order = ['', ...EXPANSIONS.map(e => e.id)];
  const list = Object.values(CARDS).sort((a, b) => order.indexOf(a.set || '') - order.indexOf(b.set || '') || catLabel(a).localeCompare(catLabel(b)) || a.name.localeCompare(b.name));
  box.innerHTML = `<div class="sbwin" role="dialog" aria-modal="true"><div class="sbtop"><h2>${ico('i-m-cards', 'inl')} ${tl('Karten aussuchen', 'Pick cards')}</h2><div id="sbseg"></div><button class="primary" data-a="sbClose">${tl('Fertig', 'Done')}</button></div>
   <div class="sbtop"><input id="sbQ" type="search" placeholder="${tl('Name oder Kartentext suchen', 'Search name or card text')}"><select id="sbSet"><option value="*">${tl('Alle Erweiterungen', 'All expansions')}</option>${order.map(id => `<option value="${id}">${esc(setN(id))}</option>`).join('')}</select><select id="sbCat"><option value="">${tl('Alle Kartenarten', 'All card types')}</option>${[...new Set(list.map(catLabel))].sort().map(c => `<option>${esc(c)}</option>`).join('')}</select><span id="sbCount"></span></div>
   <div class="sbgrid">${list.map(d => `<div class="sbc" data-key="${d.key}">${cardFace({ uid: 0, key: d.key }, { act: 'sbGive' }).replace('<img ', '<img loading="lazy" decoding="async" ')}<span class="sbn"></span></div>`).join('')}</div>
   <div class="sbhand" id="sbHand"></div></div>`;
  const filter = () => {
    const words = $('sbQ').value.toLowerCase().split(/\s+/).filter(Boolean), st = $('sbSet').value, cat = $('sbCat').value; let n = 0;
    box.querySelectorAll('.sbc').forEach(x => { const d = CARDS[x.dataset.key], txt = (d.name + ' ' + catLabel(d) + ' ' + (d.text || '')).toLowerCase(); x.hidden = !(words.every(w => txt.includes(w)) && (st === '*' || (d.set || '') === st) && (!cat || catLabel(d) === cat)); if (!x.hidden) n++; });
    $('sbCount').textContent = tl(`${n} Karten`, `${n} cards`); box.querySelector('.sbgrid').scrollTop = 0;
  };
  ['sbQ', 'sbSet', 'sbCat'].forEach(id => $(id).addEventListener('input', filter));
  filter(); sandboxSync(); if (!TOUCH) $('sbQ').focus(); // am iPad würde sonst sofort die Tastatur aufgehen
}
function sandboxSync() { // Anzahl auf den Karten und Handzeile nachführen
  const box = $('sbpick'); if (box.hidden) return; if (!S || !S.sandbox || ui.setup) { sandboxPick(false); return; }
  const q = sandboxWho(), n = {}; q.hand.forEach(c => { n[c.key] = (n[c.key] || 0) + 1; });
  $('sbseg').innerHTML = sandboxSeg();
  box.querySelectorAll('.sbc').forEach(x => { const k = n[x.dataset.key]; x.lastElementChild.textContent = k ? k + '×' : ''; });
  $('sbHand').innerHTML = `<b>${tl('Auf der Hand', 'In hand')} (${q.hand.length}):</b>${q.hand.length ? q.hand.map(c => `<button data-a="sbTake" data-uid="${c.uid}" title="${tl('Von der Hand nehmen', 'Remove from hand')}">${esc(CARDS[c.key].name)} ✕</button>`).join('') + `<button data-a="sbClear">${ico('i-m-trash', 'inl')} ${tl('Alle entfernen', 'Remove all')}</button>` : `<span class="hint">${tl('Klicke oben Karten an, um sie auf die Hand zu nehmen.', 'Click cards above to add them to the hand.')}</span>`}`;
}

