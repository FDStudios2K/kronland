// ---------- Rendern ----------
function render() {
  if (cardShow()) return; // eine gelegte Karte wird gerade groß gezeigt
  const ov = $('overlay');
  if (S && !ui.setup && !$('game').hidden) keepBoards(); // vor allen Änderungen messen, sonst rechnet der Browser das Layout doppelt
  applyStatic();
  if (ui.setup || !S) { $('btnUndo').disabled = true; $('btnRedo').disabled = true; $('game').hidden = true; const sc = [...document.querySelectorAll('.scbody, .explist')].map(x => x.scrollTop); $('setup').innerHTML = setupHTML(); document.querySelectorAll('.scbody, .explist').forEach((x, i) => { x.scrollTop = sc[i] || 0; }); ov.innerHTML = (ui.rules ? rulesHTML() : '') + (ui.lobby ? lobbyHTML() : '') + (ui.saves ? savesHTML() : '') + (ui.lern ? lernHTML() : '') + (ui.ask ? askHTML() : ''); return; }
  $('setup').innerHTML = ''; $('game').hidden = false;
  $('btnUndo').disabled = !undoAllowed(); $('btnRedo').disabled = !redoAllowed();
  $('btnUndo').innerHTML = `${ico('i-m-undo', 'inl')} ${tl('Zurück', 'Undo')}${undoAllowed() && hist.length ? ' (' + hist.length + ')' : ''}`; $('btnRedo').innerHTML = `${tl('Vor', 'Redo')}${future.length ? ' (' + future.length + ')' : ''} ${ico('i-m-undo', 'inl flip')}`;
  closeTradeIfDone();
  const hi = humanIdx(), me = P(hi), op = opp(hi);
  const prevHand = ui.handUids || new Set(); const cur = new Set(me.hand.map(c => c.uid));
  ui.newCards = new Set([...cur].filter(u => !prevHand.has(u))); ui.handUids = cur;
  updateFlash();
  $('oppArea').style.setProperty('--pc', pc(op.idx)); $('meArea').style.setProperty('--pc', pc(me.idx));
  const bsAt = p => `data-p="${p.idx}" data-gid="${esc(String(S.gid || ''))}" data-first="${p.cols[0].top ? p.cols[0].top.id : ''}"`;
  const oB = `<div class="arearow"><div class="bscroll" ${bsAt(op)}>${boardHTML(op, false)}</div></div>`; $('oppArea').innerHTML = backsHTML(op) + oB + pbar(op, true);
  const mB = `<div class="arearow"><div class="bscroll" ${bsAt(me)}>${boardHTML(me, S.active === hi)}</div></div>`; $('meArea').innerHTML = pbar(me, false) + mB;
  // Die eigenen Handkarten liegen immer offen
  $('handArea').innerHTML = `<div class="hand">${me.hand.length ? me.hand.map(c => handCard(me, c)).join('') : `<span style="color:#c9b48a">${tl('Keine Handkarten.', 'No hand cards.')}</span>`}</div>`;
  hideFlying(); $('piles').style.setProperty('--ns', S.stacks.length + (S.bans && S.bans.d ? 1 : 0)); $('piles').style.setProperty('--np', (S.open || []).length ? 6 : 5); $('piles').innerHTML = pilesHTML();
  $('side').innerHTML = sideHTML();
  restoreBoards(); placeBacks();
  updateDice(); runFx();
  if (ui.sndTurn !== undefined && ui.sndTurn !== S.turn && S.winner === null) setTimeout(() => SFX.turn(!solo() || S.active === humanIdx()), Date.now() < ui.holdUntil ? diceMs() + 50 : 150);
  ui.sndTurn = S.turn;
  if (S.winner !== null && !ui.sndWin) { ui.sndWin = true; ui.winAt = Date.now(); setTimeout(!solo() || S.winner === humanIdx() ? SFX.victory : SFX.defeat, 400); if (S.winner === humanIdx() || !solo()) setTimeout(() => JUICE.win(), 300); }
  if (S.winner !== null) { recordResult(); lernGame(); }
  sayWatchVP();
  const holding = Date.now() < ui.holdUntil || evOpen;
  let o = '';
  const handoff = !solo() && !S.sandbox && S.winner === null && S.phase !== 'setup' && ui.seenTurn !== S.turn;
  if (!handoff) ui.viewIdx = hi;
  if (handoff) o = `<div class="ov" style="background:rgba(15,8,3,.95)"><div class="modal" style="text-align:center;max-width:430px"><span class="who" style="background:${pc(S.active)}">${esc(P(S.active).name)}</span><h2>${tl('Du bist am Zug', 'Your turn')}</h2><p class="hint">${tl('Gib das Gerät weiter. Die Handkarten werden erst nach dem Klick sichtbar.', 'Pass the device on. The hand cards only become visible after the click.')}</p><div class="btnrow"><button class="primary" data-a="reveal">${tl('Aufdecken', 'Reveal')}</button></div></div></div>`;
  else if (!holding && S.prompts.length && !far(S.prompts[0].player) && !(S.prompts[0].kind === 'refill')) o = ui.peek ? `<div class="peekbar">${tl('Du siehst gerade die Spielfelder.', 'You are looking at the boards.')} <button class="primary" data-a="unpeek">${tl('Zurück zur Auswahl', 'Back to the choice')}</button></div>` : promptHTML();
  else if (!holding && S.prompts.length && S.prompts[0].kind === 'refill' && !far(S.prompts[0].player)) o = '';
  if (!o && ui.trade && S.phase === 'action' && !S.prompts.length && S.active === hi && S.winner === null) o = tradeHTML();
  if (ui.demo && !(S.phase === 'action' && !S.prompts.length && S.active === hi && S.winner === null)) ui.demo = null;
  if (ui.moveOpen && !(S.phase === 'action' && !S.prompts.length && S.active === hi && S.winner === null)) ui.moveOpen = false;
  if (!o && ui.moveOpen) o = `<div class="ov"><div class="modal" style="max-width:820px"><h2>${ico('i-m-horse', 'inl')} ${esc(CARDS.g_gestuet.name)}</h2><p class="hint">${tl('Welchen Ritter versetzt du? Danach klickst du einen freien Platz an.', 'Which knight do you move? Then click a free site.')}${S.studT === S.turn ? '' : tl(' Beim ersten Versetzen in diesem Zug zahlst du 1 Getreide.', ' The first move this turn costs 1 grain.')}</p><div class="opts">${knights(P(hi)).filter(x => x.card.guest === undefined).map(x => pcard(x.card, false, 'movePick')).join('')}</div><div class="btnrow"><button data-a="moveClose">${tl('Abbrechen', 'Cancel')}</button></div></div></div>`;
  if (!o && ui.demo) { const me = P(hi), xs = demolishable(me), pick = ui.demo.uid && xs.find(x => x.card.uid === ui.demo.uid);
    o = `<div class="ov"><div class="modal" style="max-width:820px"><h2>${ico('i-m-hammer', 'inl')} ${tl('Abreißen', 'Demolish')}</h2><p class="hint">${tl('Eigene Gebäude und Einheiten darfst du kostenlos entfernen, um Platz zu schaffen. Die Karte kommt auf den Ablagestapel – Kirche, Rathaus, Hafen und Triumphbogen zurück in die offene Auslage. Der Platz ist sofort wieder frei.', 'You may remove your own buildings and units for free to make room. The card goes to the discard pile – Church, Town Hall, Harbor and Triumphal Arch back to the open display. The site is free again right away.')}</p><div class="opts">${xs.map(x => pcard(x.card, pick && pick.card.uid === x.card.uid, 'demoSel')).join('')}</div><div class="btnrow"><button class="primary" data-a="demoGo" ${pick ? '' : 'disabled'}>${pick ? tl(`${esc(CARDS[pick.card.key].name)} abreißen`, `Demolish ${esc(CARDS[pick.card.key].name)}`) : tl('Karte wählen', 'Choose a card')}</button><button data-a="demoClose">${tl('Abbrechen', 'Cancel')}</button></div></div></div>`; }
  if (ui.waive) o += waiveHTML();
  if (ui.lobby) o += lobbyHTML();
  if (ui.ask && !ui.saves && !ui.lern) o += askHTML();
  if (S.winner !== null) { const me = !solo() || S.winner === humanIdx(), el = ui.winAt ? Date.now() - ui.winAt : 99999;
    o += `<div class="winbanner ${me ? 'won' : 'lost'}" style="animation-delay:-${el}ms"><div class="wbcrown">${ico(me ? 'i-m-crown' : 'i-m-swords')}</div><div class="wbtitle">${solo() ? (me ? tl('Sieg!', 'Victory!') : tl('Niederlage', 'Defeat')) : esc(P(S.winner).name) + ' ' + tl('gewinnt!', 'wins!')}</div><div class="wbsub">${solo() && me ? tl('Die Krone gehört dir.', 'The crown is yours.') : solo() ? tl(`${esc(P(S.winner).name)} hat gewonnen.`, `${esc(P(S.winner).name)} has won.`) : ''} ${tl(`${vp(P(S.winner))} zu ${vp(opp(S.winner))} Siegpunkten`, `${vp(P(S.winner))} to ${vp(opp(S.winner))} victory points`)}</div></div>`;
    if (!ui.endOpen) o += `<div class="endbar" style="animation-delay:${3400 - el}ms"><button class="primary" data-a="endOpen">${ico('i-scroll', 'inl') + ' ' + tl('Bilanz anzeigen', 'Show summary')}</button><button data-a="newGame">${tl('Neues Spiel', 'New game')}</button></div>`; }
  if (S.winner !== null && ui.endOpen) o += `<div class="ov"><div class="modal winmodal" style="text-align:center;max-width:${SET.stats ? 980 : 460}px"><h2>${esc(P(S.winner).name)} ${tl('gewinnt!', 'wins!')}</h2><p>${tl(`${vp(P(S.winner))} zu ${vp(opp(S.winner))} Siegpunkten nach ${S.turn} Zügen.`, `${vp(P(S.winner))} to ${vp(opp(S.winner))} victory points after ${S.turn} turns.`)}</p>${statsHTML()}${vsAI() ? recordHTML(true) : ''}<div class="btnrow"><button data-a="endClose">${tl('Zurück zum Spielfeld', 'Back to the board')}</button><button class="primary" data-a="newGame">${tl('Neues Spiel', 'New game')}</button></div></div></div>`;
  if (ui.rules) o += rulesHTML();
  if (ui.lern) { o += lernHTML(); if (ui.ask) o += askHTML(); }
  if (ui.saves) { o += savesHTML(); if (ui.ask) o += askHTML(); }
  const nmFocus = document.activeElement && document.activeElement.id === 'slotName', nmPos = nmFocus ? document.activeElement.selectionStart : 0;
  const ovKey = (S.prompts[0] ? S.prompts[0].kind + '/' + S.prompts[0].player + '/' + (S.prompts[0].stack ?? '') : '') + (ui.saves ? '/saves' : '') + (ui.rules ? '/rules' : '');
  const ovScroll = ovKey && ovKey === ui.ovKey ? [...ov.querySelectorAll('.modal, .modal .opts, .slotlist')].map(m => m.scrollTop) : null;
  ov.innerHTML = o; ui.ovKey = ovKey;
  if (ovScroll) ov.querySelectorAll('.modal, .modal .opts, .slotlist').forEach((m, k) => { if (ovScroll[k]) m.scrollTop = ovScroll[k]; }); // Auswahl anklicken: Fenster bleibt an seiner Stelle
  if (nmFocus && $('slotName')) { $('slotName').focus(); try { $('slotName').setSelectionRange(nmPos, nmPos); } catch (e) {} }
  applyTipHighlight(); maybeStartTour(); exchangeHint();
  if (refillPending() && SET.exchhint) { const key = S.turn + '/' + S.prompts[0].left; if (ui.refillKey !== key && Date.now() >= ui.holdUntil) { ui.refillKey = key; setTimeout(pulseRefill, 50); } }
  if (Object.keys(ui.flash || {}).length) { clearTimeout(ui.flashT); ui.flashT = setTimeout(render, 4600); }
  sandboxSync();
  if (vsAI()) setTimeout(botDrive, 300);
}

function beginGame(names, mode, sets, winVP, fair) {
  hist.length = 0; future.length = 0;
  newGame(names, (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, sets); S.mode = mode; S.difficulty = mode === 'bot' ? ui.diff : 'normal'; S.winVP = winVP; S.fairDice = !!fair; S.gid = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); try { ui.tutPending = SET.tutorial && localStorage.getItem('kronland-tut') !== 'done'; } catch (e) { ui.tutPending = false; } if (S.fairDice) log(tl('Ausgeglichene Würfel: In je 12 Würfen kommt jede Ertragszahl genau zweimal.', 'Balanced dice: in every 12 rolls each production number comes up exactly twice.')); if (S.winVP !== 12) log(tl(`Ziel dieser Partie: ${S.winVP} Siegpunkte (Original: ${S.sets.length ? 13 : 12}).${S.sets.length ? ' Erweiterung: ' + S.sets.map(x => EXPANSIONS.find(e => e.id === x).de).join(', ') + (S.sets.length > 1 ? ' (eigene Variante)' : '') + '.' : ''}`, `Goal of this game: ${S.winVP} victory points (original: ${S.sets.length ? 13 : 12}).${S.sets.length ? ' Expansion: ' + S.sets.map(x => EXPANSIONS.find(e => e.id === x).en).join(', ') + (S.sets.length > 1 ? ' (own variant)' : '') + '.' : ''}`)); afterChange();
  Object.assign(ui, { setup: false, seenTurn: null, sel: null, mode: null, say: null, vpSeen: {}, saidWin: false, endOpen: false, lastRoll: -1, fxSeen: 0, handUids: null, sndTurn: S.turn, sndWin: false }); save(); SFX.shuffle(); render();
}

