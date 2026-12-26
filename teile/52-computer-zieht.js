// ---------- Computer als Gegner ----------
const sleep = ms => new Promise(r => setTimeout(r, ms));
function isBotTurn() { if (!S || ui.setup || !vsAI() || S.winner !== null) return false; return S.prompts.length ? S.prompts[0].player === 1 : S.active === 1; }
// Wartet, bis Würfel und Ereigniskarte fertig gezeigt sind, und danach noch eine Schrittpause
async function botPause() {
  let ready = Date.now() + BOT_STEP;
  for (;;) {
    const now = Date.now();
    if (ui.show || now < ui.holdUntil || now < (ui.popUntil || 0)) ready = now + BOT_STEP;
    else if (now >= ready) return;
    await sleep(40);
  }
}
function botAct(a) { const snap = JSON.stringify(S), e = act(1, a); if (e) throw new Error('Computerzug abgelehnt: ' + e); undoWall(snap, 1); }
// Notlösung, wenn der Computer an einem Fehler hängt: einfachste erlaubte Antwort geben oder den Zug beenden
function botRescue() {
  const snap = JSON.stringify(S);
  const attempt = f => { try { f(); return true; } catch (e) { S = JSON.parse(snap); return false; } };
  if (S.prompts.length) {
    let c = []; try { const lm = legalMoves(1); c = lm.multi !== undefined ? [{ type: 'answer', value: lm.moves.slice(0, lm.multi).map(m => m.v) }] : lm.moves.map(m => m.a); } catch (e) {}
    const pass = a => ['no', 'stop', 'skip'].includes(a.value) ? 0 : 1;
    for (const a of c.sort((x, y) => pass(x) - pass(y)).slice(0, 40)) if (attempt(() => botAct(a))) return;
    if (attempt(() => { S.prompts.shift(); afterChange(); })) return; // Frage überspringen
  } else {
    const type = { roll: 'roll', action: 'endActions', exchange: 'endTurn' }[S.phase];
    if (type && attempt(() => botAct({ type }))) return;
  }
  S.prompts = []; S.tasks = []; if (S.active === 1) TASKS.endTurn();
}
function botStep() { // Zug ohne langes Rechnen: Normal und Schwer, beim Meister als Ersatz „Schwer“
  const d = S.difficulty; if (d !== 'master') return botMove(1);
  try { S.difficulty = 'hard'; return botMove(1); } finally { S.difficulty = d; }
}
async function botDrive() {
  if (botBusy || ui.show || !isBotTurn() || GUARD.stop === S || Date.now() < ui.holdUntil || Date.now() < (ui.popUntil || 0)) return;
  botBusy = true; ui.thinking = true;
  try {
    render();
    if (S.prompts.length === 0 && S.phase === 'roll') { const r = Math.random(); if (r < 0.14) botSay('turn'); else if (r < 0.28) botSay('joke'); }
    let fails = 0;
    while (isBotTurn()) {
      // Der Meister überlegt schon während der Pause; klappt das nicht, springt „Schwer“ für diesen Schritt ein
      const s0 = S, think = S.difficulty === 'master' && !fails && GUARD.skip !== guardTurn() ? masterMoveAsync(1).catch(e => { console.error(e); return null; }) : null;
      await botPause(); if (!isBotTurn()) break;
      const thought = think && await think; if (S !== s0) continue; if (!isBotTurn()) break;
      const snap = JSON.stringify(S); let a = null;
      try {
        if (fails >= 2 || (S.active === 1 && GUARD.skip === guardTurn())) {
          if (S.active === 1) GUARD.skip = guardTurn(); // den Rest dieses Zuges nur noch zu Ende bringen
          botRescue();
        } else {
          const pr = S.prompts[0]; a = thought || botStep(); if (!a) throw new Error('Computer findet keinen Zug');
          botAct(a);
          if (pr && pr.kind === 'offer' && a.type === 'answer') botSay(a.value === 'yes' ? 'acceptOffer' : a.value === 'no' ? 'declineOffer' : 'counter');
        }
        save(); render(); saveResult(); fails = 0;
      } catch (err) {
        rollback(snap); fails++;
        if (fails === 2) guardReport(err, tl('Beim Computer ist ein Fehler passiert. Er beendet seinen Zug, danach kannst du weiterspielen.', 'The computer ran into an error. It ends its turn, then you can keep playing.'), a, snap);
        if (fails > 3) { GUARD.stop = S; guardReport(err, tl('Der Computer kommt nicht weiter. Bitte kopiere den Fehler und starte ein neues Spiel oder lade einen Spielstand.', 'The computer is stuck. Please copy the error and start a new game or load a save.'), a, snap); break; }
      }
    }
  } finally { botBusy = false; ui.thinking = false; save(); render(); }
}

