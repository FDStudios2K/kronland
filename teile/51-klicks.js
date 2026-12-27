// ---------- Klicks ----------
// Klänge der Knöpfe und Menüs. Aktionen mit eigenem Klang (Würfeln, Zugwechsel, Mischen) bleiben ohne Klick
const UI_SND = {
  none: ['roll', 'endTurn', 'start'],
  open: ['openRules', 'saves', 'cards', 'openTrade', 'openSel', 'counterOpen', 'demoOpen', 'endOpen', 'sbCards', 'peek', 'tip', 'tourNow', 'moveStart'],
  close: ['closeRules', 'closeSaves', 'closeTrade', 'counterClose', 'demoClose', 'endClose', 'sbClose', 'unpeek', 'tipClose', 'tourEnd', 'moveClose', 'cancel', 'askNo', 'waiveCancel', 'netCancel', 'lobbyClose'],
};
function uiSound(el) {
  const a = el.dataset.a, two = on => on ? 'switchOff' : 'switchOn', shut = on => on ? 'close' : 'open';
  if (a === 'sndOn') { if (SFX.on) SFX.switchOff(); else setTimeout(() => SFX.switchOn(), 40); return; }
  const n = a === 'musOn' ? two(SFX.prefs.musicOn) : a === 'expToggle' ? two(ui.sets.includes(el.dataset.id)) : a === 'setMenu' ? shut(ui.setOpen) : a === 'mainMenu' ? shut(ui.menuOpen)
    : a === 'openRules' && ui.rules || a === 'saves' && ui.saves ? 'close' : Object.keys(UI_SND).find(k => UI_SND[k].includes(a)) || (el.matches('.card, [data-uid]') ? 'pick' : 'click');
  if (n !== 'none') SFX[n]();
}
document.addEventListener('click', ev => { const el = ev.target.closest && ev.target.closest('[data-a],[data-ws],button'); if (el && !el.disabled && el.dataset.ws !== 'snd') uiSound(el); }, true);
document.addEventListener('click', ev => {
  SFX.unlock();
  if (ui.setOpen && !ev.target.closest('#setdd:not(#menudd)')) { ui.setOpen = false; setPanel(); }
  if (ui.menuOpen && !ev.target.closest('[data-a="mainMenu"]')) { ui.menuOpen = false; $('mainMenu').hidden = true; }
  refillNudge(ev.target);
  const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return;
  const a = el.dataset.a, d = el.dataset;
  const pi = S ? S.active : 0, p = S ? P(pi) : null;
  const GAME = ['roll', 'endActions', 'endTurn', 'mode', 'end', 'city', 'site', 'hand', 'trade', 'give', 'get', 'exDraw', 'exSearch', 'og', 'ow', 'offer', 'openTrade'];
  if (S && !ui.setup && far(S.active) && GAME.includes(a)) { toast(tl(`${P(S.active).name} ist gerade am Zug.`, `It is ${P(S.active).name}'s turn.`)); return; }
  switch (a) {
    case 'setMenu': ui.setOpen = !ui.setOpen; setPanel(); return;
    case 'mainMenu': ui.menuOpen = !ui.menuOpen; $('mainMenu').hidden = !ui.menuOpen; return;
    case 'sndOn': SFX.toggle(); setPanel(); return;
    case 'musOn': SFX.set('musicOn', !SFX.prefs.musicOn); setPanel(); return;
    case 'setGfx': setGfxLevel(d.v === 'full'); saveSet(); applyGfx(); setPanel(); return;
    case 'cards': wsOpen(); return;
    case 'setLang': LANG = d.l; try { localStorage.setItem('kronland-lang', LANG); } catch (e) {} document.documentElement.lang = LANG; render(); setPanel(); return;
    case 'undo': undo(); return;
    case 'redo': redo(); return;
    case 'setMode': if (d.m !== 'net' && ui.newMode === 'net' && NET.role) return; ui.newMode = d.m; if (d.m === 'net') netConnect(); render(); return;
    case 'setDiff': ui.diff = d.d; render(); return;
    case 'fold': ui.fold[d.k] = !ui.fold[d.k]; try { localStorage.setItem('kronland-fold', JSON.stringify(ui.fold)); } catch (e) {} render(); return;
    case 'resPin': ui.resPin[+d.i] = ui.resPin[+d.i] === S.turn ? null : S.turn; render(); return;
    case 'expToggle': { const on = ui.sets.includes(d.id); const before = ui.sets.length; ui.sets = on ? ui.sets.filter(x => x !== d.id) : [...ui.sets, d.id]; if (!before && ui.sets.length && ui.winVP === 12) ui.winVP = 13; if (before && !ui.sets.length && ui.winVP === 13) ui.winVP = 12; try { localStorage.setItem('kronland-sets', JSON.stringify(ui.sets)); } catch (e) {} render(); return; }
    case 'expOpen': { ui.expOpen = ui.expOpen === d.id ? null : d.id; render(); const l = document.querySelector('.explist'), b = l && l.querySelector(`.expmore[data-id="${d.id}"]`); if (ui.expOpen && b) l.scrollTop += b.getBoundingClientRect().top - l.getBoundingClientRect().top - 4; return; }
    case 'vpStep': ui.winVP = Math.max(5, Math.min(25, ui.winVP + +d.d)); render(); return;
    case 'start': {
      const bot = ui.newMode === 'bot';
      const pn = tl('Spieler', 'Player'), n0 = $('n0').value.trim() || pn; let n1 = bot ? tl('Computer', 'Computer') : ($('n1').value.trim() || pn); if (n1 === n0) n1 += ' 2'; // gleiche Namen unterscheidbar halten
      netLeave(); beginGame([n0, n1], bot ? 'bot' : 'hot', ui.sets, ui.winVP, SET.fair); return;
    }
    case 'netOpen': netOpen(); return;
    case 'netNew': ui.ask = { title: tl('Neue Partie eröffnen?', 'Open a new game?'), text: tl('Die laufende Partie auf zwei Geräten wird damit beendet.', 'The running two-device game will be closed.'), yes: () => { render(); netOpen(); }, no: () => render() }; render(); return;
    case 'netResume': ui.lobby = false; netHostEnter(d.id); return;
    case 'netJoin': ui.lobby = false; netJoin(d.id); return;
    case 'lobbyDrop': { const id = d.id; ui.ask = { title: tl('Partie beenden?', 'Close this game?'), text: tl('Die Partie wird für beide gelöscht.', 'The game is deleted for both players.'), yes: () => netEndOne(id), no: () => render() }; render(); return; }
    case 'chat': chatOpen(!CHAT.open); return;
    case 'lobby': ui.lobby = true; ui.menuOpen = false; $('mainMenu').hidden = true; netConnect(); render(); return;
    case 'lobbyClose': ui.lobby = false; ui.ask = null; render(); return;
    case 'lobbyEnd': ui.ask = { title: tl('Alle Partien beenden?', 'Close all games?'), text: tl('Alle Partien auf zwei Geräten werden gelöscht, auch eine laufende. Deine Spielstände gegen den Computer bleiben.', 'All two-device games are deleted, including a running one. Your saves against the computer stay.'), yes: netEndAll, no: () => render() }; render(); return;
    case 'netCancel': { const h = NET.role === 'h'; const id = NET.id; if (h) NET.body = null; netLeave(); if (h) netIdle().then(() => netDrop(id)).catch(() => {}); netRender(); return; }
    case 'endOpen': ui.endOpen = true; render(); return;
    case 'endClose': ui.endOpen = false; render(); return;
    case 'resume': loadState(loadSaved()); return;
    case 'newGame': toTitle(); return;
    case 'openRules': ui.rules = !ui.rules; render(); return;
    case 'closeRules': ui.rules = false; render(); return;
    case 'saves': ui.saves = !ui.saves; ui.slotMsg = ''; render(); return;
    case 'lernOpen': ui.lern = true; render(); return;
    case 'lernClose': ui.lern = false; ui.ask = null; render(); return;
    case 'lernDel': ui.ask = { title: tl('Deine Partien vergessen?', 'Forget your games?'), text: tl('Der Meister vergisst, was er aus den Partien gegen dich gelernt hat. Was er im Training gelernt hat, bleibt. Deine Bilanz bleibt auch.', 'The Master forgets what it learned from the games against you. What it learned in training stays. Your record stays too.'), yes: () => lernForget(), no: () => render() }; render(); return;
    case 'closeSaves': ui.saves = false; ui.ask = null; render(); return;
    case 'autoLoad': { const st = loadSaved(); if (!st) return; const go = () => loadState(st); if (S && !ui.setup && S.winner === null) { ui.ask = { title: tl('Spielstand laden?', 'Load saved game?'), text: tl('Die laufende Partie wird dabei ersetzt. Speichere sie vorher, wenn du sie behalten willst.', 'The current game will be replaced. Save it first if you want to keep it.'), yes: go, no: () => render() }; render(); } else go(); return; }
    case 'slotSave': { const i = +d.i, slots = loadSlots(), nm = (($('slotName') || {}).value || ui.slotName || '').trim(); ui.slotName = ''; const doIt = () => { const a = loadSlots(); a[i] = { name: nm, at: Date.now(), info: slotInfo(S), S: JSON.parse(JSON.stringify(S)) }; ui.slotMsg = storeSlots(a) ? tl(`Gespeichert auf Platz ${i + 1}.`, `Saved to slot ${i + 1}.`) : tl('Speichern fehlgeschlagen: Der Speicher des Browsers ist voll. Lösche einen alten Spielstand.', 'Saving failed: the browser storage is full. Delete an old save.'); render(); };
      if (slots[i]) { ui.ask = { title: tl(`Platz ${i + 1} überschreiben?`, `Overwrite slot ${i + 1}?`), text: tl('Der alte Spielstand auf diesem Platz geht dabei verloren.', 'The old save in this slot will be lost.'), yes: doIt, no: () => render() }; render(); } else doIt(); return; }
    case 'slotLoad': { const sl = loadSlots()[+d.i]; if (!sl) return; const go = () => loadState(sl.S); if (S && !ui.setup && S.winner === null) { ui.ask = { title: tl('Spielstand laden?', 'Load saved game?'), text: tl('Die laufende Partie wird dabei ersetzt. Speichere sie vorher, wenn du sie behalten willst.', 'The current game will be replaced. Save it first if you want to keep it.'), yes: go, no: () => render() }; render(); } else go(); return; }
    case 'autoDel': ui.ask = { title: tl('Automatischen Spielstand löschen?', 'Delete the autosave?'), text: tl('„Spiel fortsetzen“ ist danach weg. Läuft gerade eine Partie, wird sie beim nächsten Spielzug wieder automatisch gespeichert.', '“Continue game” will be gone. If a game is running, it is saved again automatically after the next move.'), yes: () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} ui.slotMsg = tl('Automatischer Spielstand gelöscht.', 'Autosave deleted.'); render(); }, no: () => render() }; render(); return;
    case 'slotDelAll': ui.ask = { title: tl('Alle Spielstände löschen?', 'Delete all saves?'), text: tl('Alle 10 Plätze und der automatische Spielstand werden endgültig gelöscht.', 'All 10 slots and the autosave will be deleted for good.'), yes: () => { storeSlots([]); try { localStorage.removeItem(SAVE_KEY); } catch (e) {} ui.slotMsg = tl('Alle Spielstände gelöscht.', 'All saves deleted.'); render(); }, no: () => render() }; render(); return;
    case 'slotDel': { const i = +d.i; ui.ask = { title: tl(`Platz ${i + 1} löschen?`, `Delete slot ${i + 1}?`), text: tl('Der Spielstand wird endgültig gelöscht.', 'The save will be deleted for good.'), yes: () => { const a = loadSlots(); a[i] = null; storeSlots(a); ui.slotMsg = tl(`Platz ${i + 1} gelöscht.`, `Slot ${i + 1} deleted.`); render(); }, no: () => render() }; render(); return; }
    case 'reveal': ui.seenTurn = S.turn; render(); return;
    case 'waivePick': { const w = ui.waive; ui.waive = null; doAct(pi, { ...w.a, waive: w.list[+d.i].waive }); return; }
    case 'waiveCancel': ui.waive = null; render(); return;
    case 'askYes': { const f = ui.ask.yes; ui.ask = null; f(); return; }
    case 'askNo': { const f = ui.ask.no; ui.ask = null; f(); return; }
    case 'sandbox': { const st = loadSandbox(); if (st) loadState(st); else newSandbox(); return; }
    case 'sbReset': ui.ask = { title: tl('Sandbox neu beginnen?', 'Restart the sandbox?'), text: tl('Beide Fürstentümer werden auf den Anfang zurückgesetzt. Deine normale Partie bleibt unberührt.', 'Both principalities go back to the start. Your normal game is not affected.'), yes: newSandbox, no: () => render() }; render(); return;
    case 'sbFor': ui.sbOpp = d.v === 'opp'; render(); return;
    case 'sbMode': sandboxDo(() => { S.mode = d.v; }); return;
    case 'sbRes': sandboxDo(q => { if (d.n === '+') gain(q, d.r, 1); else spend(q, d.r, 1); }); return;
    case 'sbFill': sandboxDo(q => regionsOf(q).forEach(r => { r.amt = 3; })); return;
    case 'sbEmpty': sandboxDo(q => regionsOf(q).forEach(r => { r.amt = 0; })); return;
    case 'sbCards': sandboxPick(true); return;
    case 'sbClose': sandboxPick(false); return;
    case 'sbGive': { const key = el.closest('.sbc').dataset.key; sandboxDo(q => { q.hand.push({ uid: S.uid++, key }); }); return; }
    case 'sbTake': sandboxDo(q => { q.hand = q.hand.filter(c => c.uid !== +d.uid); }); return;
    case 'sbClear': sandboxDo(q => { q.hand = []; }); return;
    case 'roll': doAct(pi, { type: 'roll' }); return;
    case 'endActions': { const w = SET.warn && S.active === humanIdx() ? endWarnings(p) : []; if (w.length) { ui.ask = { title: tl('Zug wirklich abschließen?', 'Really finish your turn?'), list: w, text: tl('Trotzdem abschließen?', 'Finish anyway?'), yes: () => doAct(pi, { type: 'endActions' }), no: () => render() }; render(); return; } doAct(pi, { type: 'endActions' }); return; }
    case 'tip': ui.tip = computeTip(); if (!ui.tip) toast(tl('Gerade gibt es keinen Vorschlag.', 'No suggestion right now.')); render(); return;
    case 'tipClose': ui.tip = null; render(); return;
    case 'tipDo': { const t = ui.tip; ui.tip = null; if (!t || t.ops !== S.ops) { render(); return; } if (t.a.type === 'answer') answer(t.a.value); else doAct(deciderIdx(), t.a); return; }
    case 'tourNext': ui.tour++; tourRender(); return;
    case 'tourPrev': ui.tour = Math.max(0, ui.tour - 1); tourRender(); return;
    case 'tourEnd': tourEnd(); return;
    case 'tourNow': ui.setOpen = false; setPanel(); if (ui.setup || !S) { toast(tl('Starte zuerst ein Spiel – die Einführung erklärt das Spielfeld.', 'Start a game first – the tour explains the board.')); return; } tourStart(); return;
    case 'setOpt': SET[d.k] = ['comments', 'tips', 'fair', 'flash', 'warn', 'exchhint', 'stats', 'record', 'tutorial', 'keys'].includes(d.k) ? d.v === 'on' : d.v; saveSet(); setPanel(); render(); return;
    case 'keyBind': ui.keyWait = d.k; setPanel(); return;
    case 'fullscreen': toggleFullscreen(); return;
    case 'keyReset': SET.keymap = { ...KEY_DEFAULTS }; saveSet(); setPanel(); return;
    case 'endTurn': ui.exch = { uid: null, under: null }; doAct(pi, { type: 'endTurn' }); return;
    case 'cancel': ui.sel = null; ui.mode = null; ui.move = null; render(); return;
    case 'mode': ui.sel = null; ui.mode = ui.mode === d.m ? null : d.m; render(); return;
    case 'end':
      if (ui.mode === 'road') { const st = !!ui.starBuild; if (doAct(pi, { type: 'build', what: 'road', side: d.side, star: st }) && st) ui.starBuild = false; }
      else if (ui.mode === 'settlement') {
        const sc = p.hand.find(c => c.key === 'a_vermesser');
        const st = !!ui.starBuild; if (st) ui.starBuild = false;
        if (doAct(pi, { type: 'build', what: 'settlement', side: d.side, star: st }) && sc && !S.prompts.some(x => x.kind === 'scout' || x.kind === 'useScout')) {
          toast(sc.fresh ? tl('Der Kundschafter ist neu auf der Hand und erst im nächsten Zug spielbar.', 'The Scout is new in your hand and can only be played next turn.') : !actionsAllowed() ? tl('Aktionskarten (auch der Kundschafter) sind erst erlaubt, wenn jeder einmal am Zug war.', 'Action cards (including the Scout) are only allowed once everyone has had a turn.') : tl('Der Landschaftsstapel ist zu klein für den Kundschafter.', 'The region stack is too small for the Scout.'));
        }
      }
      return;
    case 'city': doAct(pi, { type: 'build', what: 'city', col: +d.col }); return;
    case 'site': if (ui.move) { const m = ui.move; ui.move = null; doAct(pi, { type: 'stud', uid: m, col: +d.col, site: d.site }); return; } { const a = { type: 'place', uid: ui.sel, col: +d.col, site: d.site }; if (d.on !== undefined) a.on = +d.on; const cc = [...P(pi).hand, ...(S.open || [])].find(x => x.uid === ui.sel), wl = cc ? waiveChoices(P(pi), cc.key) : []; if (wl.length) { ui.waive = { a, pi, key: cc.key, list: wl, n: discOf(P(pi), cc.key).n }; render(); return; } doAct(pi, a); return; }
    case 'hand': {
      const uid = +d.uid, c = P(humanIdx()).hand.find(x => x.uid === uid); if (!c) return;
      if (S.active !== humanIdx() || S.prompts.length) return;
      if (S.phase === 'exchange' && !S.exchanged) { ui.exch = { uid: ui.exch.uid === uid ? null : uid }; render(); return; }
      const def = CARDS[c.key];
      if (def.kind === 'action') {
        if (!canPlayAction(p, c)) { toast(c.fresh ? tl('Neue Karten erst im nächsten Zug.', 'New cards only next turn.') : !actionsAllowed() ? tl('Aktionskarten erst, wenn jeder einmal am Zug war.', 'Action cards only once everyone has had a turn.') : def.defend ? tl('Schutzkarten spielst du als Reaktion auf einen Angriff.', 'Defence cards are played in response to an attack.') : def.timing === 'settlement' ? tl('Der Kundschafter wird beim Siedlungsbau eingesetzt.', 'The Scout is used when building a settlement.') : def.timing === 'preroll' ? tl('Den Alchimist spielst du vor dem Würfeln.', 'The Alchemist is played before rolling.') : tl('Diese Karte kann jetzt nicht gespielt werden.', 'This card cannot be played now.')); return; }
        doAct(pi, { type: 'play', uid }); return;
      }
      if (!canPlace(p, c) && !condOk(p, def)) { toast(tl('Bedingung fehlt: ', 'Requirement missing: ') + condTxt(def)); return; }
      if (!canPlace(p, c)) { toast(c.fresh ? tl('Neue Karten erst im nächsten Zug.', 'New cards only next turn.') : S.phase !== 'action' ? tl('Bauen geht nur nach dem Würfeln.', 'You can only build after rolling.') : !canAfford(p, effCost(p, c.key)) ? tl('Dafür fehlen Rohstoffe: ', 'Not enough resources: ') + missing(p, effCost(p, c.key)).join(', ') : def.color === 'red' ? tl('Rote Ausbauten brauchen eine Stadt mit freiem Platz.', 'Red expansions need a city with a free site.') : tl('Kein freier Bauplatz.', 'No free building site.')); return; }
      ui.mode = null; ui.sel = ui.sel === uid ? null : uid; render(); return;
    }
    case 'openSel': {
      const uid = +d.uid, c = (S.open || []).find(x => x.uid === uid); if (!c || S.active !== humanIdx() || S.prompts.length) return;
      if (!canPlace(p, c)) { toast(S.phase !== 'action' ? tl('Bauen geht nur nach dem Würfeln.', 'You can only build after rolling.') : !hasCity(p) ? tl('Dafür brauchst du eine Stadt.', 'You need a city for that.') : piOn() && hasCard(p, c.key) ? tl('Davon darfst du nur eines bauen.', 'You may only build one of these.') : tl('Dafür fehlen dir Rohstoffe.', 'You are missing resources for that.')); return; }
      ui.mode = null; ui.sel = ui.sel === uid ? null : uid; ui.odOpen = false; render(); return;
    }
    case 'unban': doAct(pi, { type: 'unban', target: d.t }); return;
    case 'rotate': doAct(pi, { type: 'rotate', uid: +d.uid }); return;
    case 'charge': doAct(pi, { type: 'charge', uid: +d.uid, n: +d.n }); return;
    case 'spell': doAct(pi, { type: 'spell', uid: +d.uid }); return;
    case 'zmill': doAct(pi, { type: 'zmill', uid: +d.uid, wiz: +d.wiz }); return;
    case 'zkitchen': doAct(pi, { type: 'zkitchen', uid: +d.uid }); return;
    case 'scribe': doAct(pi, { type: 'scribe', stack: +d.n }); return;
    case 'sell': doAct(pi, { type: 'sell', uid: +d.uid }); return;
    case 'cloth': doAct(pi, { type: 'cloth', give: d.r }); return;
    case 'sven': doAct(pi, { type: 'sven', uid: +d.uid }); return;
    case 'give': ui.give = d.r; render(); return;
    case 'get': ui.get = d.r; render(); return;
    case 'trade': if (doAct(pi, { type: 'trade', give: ui.give, get: ui.get }) && have(P(pi), ui.give) < tradeRate(P(pi), ui.give)) { ui.give = null; render(); } return;
    case 'og': case 'ow': { const t = a === 'og' ? ui.offerG : ui.offerW; t[d.r] = Math.max(0, Math.min(3, (t[d.r] || 0) + +d.d)); render(); return; }
    case 'openTrade': ui.trade = d.t; render(); return;
    case 'demoOpen': ui.demo = { uid: null }; render(); return;
    case 'post': doAct(pi, { type: 'post', uid: +d.uid, dir: d.dir }); return;
    case 'dye': doAct(pi, { type: 'dye', uid: +d.uid, op: d.op }); return;
    case 'stash': doAct(pi, { type: 'stash', uid: +d.uid, res: d.r }); return;
    case 'unstash': doAct(pi, { type: 'unstash', uid: +d.uid }); return;
    case 'redeem': doAct(pi, { type: 'redeem', uid: +d.uid }); return;
    case 'richard': doAct(pi, { type: 'richard', uid: +d.uid }); return;
    case 'tavern': doAct(pi, { type: 'tavern' }); return;
    case 'hospital': doAct(pi, { type: 'hospital', op: d.op }); return;
    case 'commGive': ui.commGive = d.r || null; render(); return;
    case 'commGet': { const g = ui.commGive; ui.commGive = null; doAct(pi, { type: 'commons', give: g, get: d.r }); return; }
    case 'stageMove': doAct(pi, { type: 'stageMove', col: +d.col }); return;
    case 'starBuild': ui.starBuild = !ui.starBuild; render(); return;
    case 'starCard': doAct(pi, { type: 'starCard' }); return;
    case 'bazaar': doAct(pi, { type: 'bazaar', give: d.r }); return;
    case 'wagon': doAct(pi, { type: 'wagon', from: +d.from, to: +d.to }); return;
    case 'moveStart': ui.moveOpen = true; render(); return;
    case 'movePick': ui.moveOpen = false; ui.move = +d.uid; ui.sel = null; render(); toast(tl('Jetzt einen hervorgehobenen freien Platz anklicken.', 'Now click a highlighted free site.')); return;
    case 'moveClose': ui.moveOpen = false; ui.move = null; render(); return;
    case 'demoSel': ui.demo = { uid: +d.uid }; render(); return;
    case 'demoClose': ui.demo = null; render(); return;
    case 'demoGo': { const u2 = ui.demo && ui.demo.uid; ui.demo = null; if (u2) doAct(pi, { type: 'demolish', uid: u2 }); return; }
    case 'peek': ui.peek = true; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); document.querySelector('.tableau').scrollTo({ top: 0, behavior: 'smooth' }); return;
    case 'unpeek': ui.peek = false; render(); return;
    case 'closeTrade': ui.trade = null; render(); return;
    case 'counterOpen': { const pr = S.prompts[0]; ui.counter = { g: { ...pr.get }, w: { ...pr.give } }; render(); return; }
    case 'counterClose': ui.counter = null; render(); return;
    case 'cg': case 'cw': { const t = a === 'cg' ? ui.counter.g : ui.counter.w; t[d.r] = Math.max(0, Math.min(3, (t[d.r] || 0) + +d.d)); render(); return; }
    case 'counterSend': { const clean = o => Object.fromEntries(Object.entries(o).filter(([, n]) => n > 0)); const c = { give: clean(ui.counter.g), get: clean(ui.counter.w) }; ui.counter = null; answer({ counter: c }); return; }
    case 'offer': { const clean = o => Object.fromEntries(Object.entries(o).filter(([, n]) => n > 0)); if (doAct(pi, { type: 'offer', give: clean(ui.offerG), get: clean(ui.offerW) })) { ui.offerG = {}; ui.offerW = {}; ui.trade = null; render(); } return; }
    case 'exDraw': case 'exSearch': { const e = { type: 'exchange', uid: ui.exch.uid, under: +d.i, how: a === 'exDraw' ? 'draw' : 'search', from: +d.i }; ui.exch = { uid: null }; doAct(pi, e); return; }
    case 'pickStack': answer(+d.i); return;
    case 'refill': answer({ how: d.how, stack: +d.i }); return;
    case 'ans': answer(d.r); return;
    case 'ansN': answer(+d.n); return;
    case 'ansU': answer(+d.uid); return;
    case 'ansS': answer(d.s); return;
    case 'discSel': ui.discardSel = +d.uid; render(); return;
    case 'discTo': answer({ uid: ui.discardSel, stack: +d.n }); return;
    case 'multi': case 'multiN': { const v = a === 'multi' ? +d.uid : +d.n; const pr = S.prompts[0]; const max = MULTI[pr.kind] ? MULTI[pr.kind](pr) : pr.n; if (ui.multi.includes(v)) ui.multi = ui.multi.filter(x => x !== v); else if (ui.multi.length < max) ui.multi.push(v); render(); return; }
    case 'multiOk': answer([...ui.multi]); return;
  }
});
document.addEventListener('keydown', e => {
  if (!$('sbpick').hidden) { if (e.key === 'Escape') sandboxPick(false); return; }
  if (ui.keyWait) { e.preventDefault(); if (e.key !== 'Escape' && !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; const other = Object.keys(SET.keymap).find(x => SET.keymap[x] === k && x !== ui.keyWait); if (other) SET.keymap[other] = SET.keymap[ui.keyWait]; SET.keymap[ui.keyWait] = k; saveSet(); } ui.keyWait = null; setPanel(); return; }
  if (SET.keys && S && !ui.setup && !WS.open && (ui.tour === null || ui.tour === undefined) && !e.ctrlKey && !e.metaKey && !e.altKey && !['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, act2 = Object.keys(SET.keymap).find(x => SET.keymap[x] === k);
    const sel = { roll: '[data-a=roll]', end: S.phase === 'exchange' ? '[data-a=endTurn]' : '[data-a=endActions]', trade: '[data-a=openTrade]', tip: '[data-a=tip]' }[act2];
    if (sel) { const b = document.querySelector(sel); if (b && !b.disabled) { e.preventDefault(); b.click(); return; } }
  }
  if ((e.ctrlKey || e.metaKey) && !ui.setup && S && e.target.tagName !== 'INPUT') { const k = e.key.toLowerCase(); if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; } if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); return; } }
  if (e.key === 'Escape' && WS.open) { wsClose(); return; }
  if (WS.open && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) { const b = document.querySelector(`#workshop [data-ws=step][data-i="${e.key === 'ArrowLeft' ? -1 : 1}"]`); if (b) { e.preventDefault(); b.click(); } return; }
  if (e.key === 'Escape' && !ui.rules && !ui.saves && !ui.lobby && $('mainMenu').hidden && $('setMenu').hidden && humanDecides() && S.prompts.length && S.prompts[0].cancel) { answer('cancel'); return; }
  if (e.key === 'Escape') { ui.sel = null; ui.mode = null; ui.rules = false; ui.lobby = false; ui.lern = false; render(); } });

