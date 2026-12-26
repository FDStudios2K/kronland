// ================= Komfort: Tipp, Hervorhebung, Warnungen, Tasten, Statistik, Bilanz, Einführung =================
const KEY_DEFAULTS = { roll: ' ', end: 'Enter', trade: 't', tip: 'h' };
for (const [k, v] of Object.entries({ comments: true, tips: true, flash: true, warn: true, exchhint: true, keys: true, undo: 'build', stats: true, record: true, tutorial: true })) if (SET[k] === undefined) SET[k] = v;
SET.keymap = Object.assign({}, KEY_DEFAULTS, SET.keymap || {});
const keyLabel = k => k === ' ' ? tl('Leertaste', 'Space') : k === 'Enter' ? 'Enter' : k.length === 1 ? k.toUpperCase() : k;
const KEY_ACTIONS = () => [['roll', tl('Würfeln', 'Roll')], ['end', tl('Zug abschließen / beenden', 'Finish / end turn')], ['trade', tl('Tauschen', 'Trade')], ['tip', tl('Tipp', 'Hint')]];

// ---------- Tipp ----------
// Wer gerade entscheidet: zu zweit an einem Gerät auch der Spieler, der im Zug des anderen gefragt wird
function deciderIdx() { return solo() ? mySeat() : S.prompts.length ? S.prompts[0].player : S.active; }
function humanDecides() {
  if (!S || ui.setup || S.winner !== null) return false;
  return (S.prompts.length ? S.prompts[0].player : S.active) === deciderIdx();
}
function goalName(g) { if (!g) return ''; return g.what === 'city' ? tl('eine Stadt', 'a city') : g.what === 'settlement' ? tl('eine Siedlung', 'a settlement') : g.what === 'road' ? tl('eine Straße', 'a road') : CARDS[[...P(deciderIdx()).hand, ...(S.open || [])].find(c => c.uid === g.uid)?.key]?.name || ''; }
function cardWhy(key) {
  const d = CARDS[key], p = P(deciderIdx()), o = opp(deciderIdx()), w = [];
  if (d.vp) w.push(tl(`bringt ${d.vp} Siegpunkt${d.vp > 1 ? 'e' : ''}`, `gives ${d.vp} victory point${d.vp > 1 ? 's' : ''}`));
  if (d.sub === 'knight') { const add = d.sp + (hasCard(p, 'g_schmiede') ? 1 : 0); w.push(S.knight !== p.idx && strength(p) + add > strength(o) ? tl('holt dir das Ritterbanner (+1 Siegpunkt)', 'wins you the Knight’s Banner (+1 victory point)') : tl(`+${add} Stärke, +${d.tp} Turnierpunkte`, `+${add} strength, +${d.tp} tournament points`)); }
  if (d.hp && S.mill !== p.idx && hasCity(p) && tradePts(p) + d.hp > tradePts(o)) w.push(tl('holt dir die Handelsmacht (+1 Siegpunkt)', 'wins you the Trade Power (+1 victory point)'));
  else if (d.hp) w.push(tl(`+${d.hp} Handelspunkt${d.hp > 1 ? 'e' : ''}`, `+${d.hp} trade point${d.hp > 1 ? 's' : ''}`));
  if (d.boost) w.push(tl(`verdoppelt den Ertrag der ${RES[d.boost].reg} daneben`, `doubles the yield of the ${RES[d.boost].reg} next to it`));
  if (d.fleet) w.push(tl(`${resN(d.fleet, 2)} tauschst du dann 2:1`, `you then trade ${RES[d.fleet].n} 2:1`));
  if (d.hand) w.push(tl(`+${d.hand} Handkarte${d.hand > 1 ? 'n' : ''}`, `+${d.hand} hand card${d.hand > 1 ? 's' : ''}`));
  if (d.protect) w.push(tl('schützt die Vorräte daneben vor dem Räuberüberfall', 'protects the stores next to it from the Robber Band'));
  return w.join(', ') || d.text;
}
// Ersatztext für Tipps, die keinen eigenen haben: Karte beim Namen nennen, sonst die Beschreibung des Zuges
function tipPlain(hi, a) {
  const v = a.type === 'answer' ? a.value : a.uid, uid = v && typeof v === 'object' ? v.uid : v;
  const c = typeof uid !== 'number' ? null : [...P(hi).hand, ...opp(hi).hand, ...(S.open || []), ...S.discard, ...S.players.flatMap(p => boardCards(p).map(x => x.card)), ...S.stacks.flat()].find(x => x.uid === uid);
  let d = ''; try { const J = x => JSON.stringify(Object.entries(x).sort()), m = legalMoves(hi).moves.find(m => J(m.a) === J(a)); d = m && m.desc || ''; } catch (e) {}
  if (LANG !== 'en' && d) return d;
  if (c) return a.type === 'answer' ? tl(`„${CARDS[c.key].name}“ wählen`, `Choose “${CARDS[c.key].name}”`) : tl(`„${CARDS[c.key].name}“ benutzen`, `Use “${CARDS[c.key].name}”`);
  if (v === 'no' || v === 'stop' || v === 'skip') return tl('Darauf verzichten', 'Decline');
  if (v === 'yes') return tl('Annehmen', 'Accept');
  if (RES[v]) return tl(`${RES[v].n} wählen`, `Choose ${RES[v].n}`);
  return tl('Den vorgeschlagenen Schritt ausführen', 'Take the suggested step');
}
function computeTip() {
  if (!humanDecides()) return null;
  const hi = deciderIdx(), p = P(hi), keepDiff = S.difficulty, keepMem = JSON.stringify(botMem);
  let a, goal;
  try { S.difficulty = 'hard'; a = botMove(hi); goal = botGoals(p)[0]; } finally { S.difficulty = keepDiff; Object.assign(botMem, JSON.parse(keepMem)); }
  if (!a) return null;
  const pr = S.prompts[0], gname = goalName(goal);
  const need = gname ? tl(` – dir fehlt das für ${gname}`, ` – you need it for ${gname}`) : '';
  let text = '', why = '', hl = [];
  const side = s => s === 'L' ? tl('linken', 'left') : tl('rechten', 'right');
  switch (a.type) {
    case 'roll': text = tl('Würfeln', 'Roll the dice'); why = tl('Es gibt vor dem Wurf nichts Besseres zu tun.', 'There is nothing better to do before rolling.'); hl = ['[data-a=roll]']; break;
    case 'play': { const k = p.hand.find(c => c.uid === a.uid).key; text = tl(`„${CARDS[k].name}“ ausspielen`, `Play “${CARDS[k].name}”`); why = CARDS[k].text; hl = [`#handArea [data-uid="${a.uid}"]`]; break; }
    case 'build':
      if (a.what === 'city') { text = tl('Siedlung zur Stadt ausbauen', 'Upgrade a settlement to a city'); why = tl('+1 Siegpunkt und zwei zusätzliche Bauplätze, auch für rote Stadtausbauten.', '+1 victory point and two extra building sites, also for red city expansions.'); hl = ['[data-a=mode][data-m=city]']; }
      else if (a.what === 'settlement') { text = tl(`Siedlung am ${side(a.side)} Ende gründen`, `Found a settlement at the ${side(a.side)} end`); why = tl('+1 Siegpunkt und zwei neue Landschaften für mehr Ertrag.', '+1 victory point and two new regions for more production.'); hl = ['[data-a=mode][data-m=settlement]']; }
      else { text = tl(`Straße am ${side(a.side)} Ende bauen`, `Build a road at the ${side(a.side)} end`); why = tl('Damit kannst du dort als Nächstes eine Siedlung gründen.', 'This lets you found a settlement there next.'); hl = ['[data-a=mode][data-m=road]']; }
      break;
    case 'place': { const inHand = p.hand.find(c => c.uid === a.uid), k = (inHand || S.open.find(c => c.uid === a.uid)).key; text = tl(`„${CARDS[k].name}“ bauen`, `Build “${CARDS[k].name}”`); why = cardWhy(k); hl = [inHand ? `#handArea [data-uid="${a.uid}"]` : `.odcard[data-uid="${a.uid}"]`]; break; }
    case 'trade': text = tl(`Tausche ${tradeRate(p, a.give)} ${resN(a.give, tradeRate(p, a.give))} gegen 1 ${RES[a.get].n}`, `Trade ${tradeRate(p, a.give)} ${resN(a.give, tradeRate(p, a.give))} for 1 ${RES[a.get].n}`); why = tl(`${resN(a.give, 2)} hast du übrig`, `You have spare ${RES[a.give].n}`) + need + '.'; hl = ['[data-a=openTrade]']; break;
    case 'offer': text = tl(`Dem Gegner ${costText(a.give)} für ${costText(a.get)} anbieten`, `Offer your opponent ${costText(a.give)} for ${costText(a.get)}`); why = tl(`Mit dem Gegner tauschst du günstiger als 3:1`, `Trading with your opponent is cheaper than 3:1`) + need + '.'; hl = ['[data-a=openTrade]']; break;
    case 'endActions': text = tl('Aktionsphase beenden und Hand auffüllen', 'End the action phase and refill your hand'); why = tl('Im Moment lohnt sich kein weiterer Bau oder Tausch.', 'No further building or trading is worthwhile right now.'); hl = ['[data-a=endActions]']; break;
    case 'exchange': { const k = p.hand.find(c => c.uid === a.uid).key; text = tl(`„${CARDS[k].name}“ austauschen (${a.how === 'search' ? 'gezielt suchen' : 'oberste Karte ziehen'})`, `Exchange “${CARDS[k].name}” (${a.how === 'search' ? 'search' : 'draw top card'})`); why = tl('Diese Karte bringt dir im Moment wenig.', 'This card is of little use to you right now.'); hl = [`#handArea [data-uid="${a.uid}"]`]; break; }
    case 'endTurn': text = tl('Zug beenden', 'End your turn'); why = tl('Ein Austausch lohnt sich gerade nicht.', 'An exchange is not worthwhile right now.'); hl = ['[data-a=endTurn]']; break;
    case 'answer': {
      const v = a.value;
      if (!pr) break;
      const K = pr.kind;
      if (K === 'gain' || K === 'steal') { text = v === 'stop' ? tl('Keinen weiteren nehmen', 'Take no more') : tl(`${RES[v].n} nehmen`, `Take ${RES[v].n}`); why = v === 'stop' ? '' : (resNeeds(p)[v].length ? tl(`fehlt dir für ${resNeeds(p)[v].slice(0, 2).join(', ')}`, `you need it for ${resNeeds(p)[v].slice(0, 2).join(', ')}`) : tl('davon hast du am wenigsten', 'you have the least of it')); hl = [`[data-a=ans][data-r="${v}"]`]; }
      else if (K === 'pay' || K === 'give') { text = tl(`${RES[v].n} abgeben`, `Give up ${RES[v].n}`); why = tl('das brauchst du am wenigsten', 'you need it the least'); hl = [`[data-a=ans][data-r="${v}"]`]; }
      else if (K === 'number') { text = tl(`Zahl ${v} wählen`, `Choose number ${v}`); why = tl('bringt dir im Verhältnis zum Gegner am meisten', 'gives you the most compared with your opponent'); hl = [`[data-a=ansN][data-n="${v}"]`]; }
      else if (K === 'refill') { const pre = tl('Erst Hand auffüllen – ', 'Refill your hand first – '); text = pre + (v.how === 'search' ? tl(`Stapel ${v.stack + 1} gezielt durchsuchen`, `Search stack ${v.stack + 1}`) : tl(`Oberste Karte von Stapel ${v.stack + 1} ziehen`, `Draw the top card of stack ${v.stack + 1}`)); why = v.how === 'search' ? tl('Du hast genug Rohstoffe übrig, um dir gezielt eine gute Karte zu holen.', 'You have enough spare resources to pick a good card.') : tl('Rohstoffe lieber fürs Bauen aufheben.', 'Better keep your resources for building.'); hl = [`[data-a=refill][data-how="${v.how}"][data-i="${v.stack}"]`]; }
      else if (['search', 'builderTake', 'spy'].includes(K)) { const src = K === 'spy' ? opp(hi).hand : S.stacks[pr.stack]; const c = src.find(x => x.uid === v); text = tl(`„${CARDS[c.key].name}“ nehmen`, `Take “${CARDS[c.key].name}”`); why = cardWhy(c.key); hl = [`[data-uid="${v}"]`]; }
      else if (K === 'discard') { const c = p.hand.find(x => x.uid === v.uid); text = tl(`„${CARDS[c.key].name}“ abgeben`, `Give up “${CARDS[c.key].name}”`); why = tl('die Karte mit dem geringsten Nutzen', 'the card with the least use'); hl = [`[data-uid="${v.uid}"]`]; }
      else if (K === 'pickOpp') { const owner = pr.target === 'self' ? p : opp(hi); const x = boardCards(owner).find(b => b.card.uid === v); text = x ? `„${CARDS[x.card.key].name}“` : ''; why = owner === p ? tl('verlierst du am leichtesten', 'the easiest one to lose') : tl('trifft den Gegner am härtesten', 'hurts your opponent most'); hl = [`[data-uid="${v}"]`]; }
      else if (K === 'offer') { text = v === 'yes' ? tl('Angebot annehmen', 'Accept the offer') : tl('Angebot ablehnen', 'Decline the offer'); why = v === 'yes' ? tl('Du bekommst etwas, das dir fehlt, und gibst Überschuss ab.', 'You get something you need and give away surplus.') : tl('Der Tausch nützt dem Gegner mehr als dir.', 'The trade helps your opponent more than you.'); hl = [`[data-a=ansS][data-s="${v}"]`]; }
      else if (K === 'defend') { text = v === 'play' ? tl('Schutzkarte ausspielen', 'Play the defence card') : tl('Nicht reagieren', 'Do not react'); hl = [`[data-a=ansS][data-s="${v}"]`]; }
      else if (K === 'useScout') { text = v === 'yes' ? tl('Kundschafter spielen', 'Play the Scout') : tl('Verdeckt ziehen', 'Draw face down'); hl = [`[data-a=ansS][data-s="${v}"]`]; }
      else if (K === 'startStack') { text = tl('Nimm einen beliebigen Stapel', 'Take any stack'); why = tl('Die Stapel sind zufällig gemischt. „Ausführen“ wählt einen per Zufall.', 'The stacks are shuffled at random. “Do it” picks one by chance.'); hl = promptOptions(pr).map(i => `[data-a=ansN][data-n="${i}"]`); }
      else if (K === 'stackPick') { const c = shownTop(v), look = STACK_SEARCH.includes(pr.purpose); text = tl(`Stapel ${v + 1} wählen`, `Choose stack ${v + 1}`); why = look ? tl('Kein anderer Stapel hat mehr Karten, du hast dort also die größte Auswahl.', 'No other stack has more cards, so it gives you the widest choice.') : c ? tl(`Dort liegt „${CARDS[c.key].name}“ offen obenauf.`, `“${CARDS[c.key].name}” lies face up on top.`) : tl('Die Karten sind verdeckt, der Stapel ist zufällig gewählt.', 'The cards are face down, the stack is picked at random.'); hl = [`[data-a=ansN][data-n="${v}"]`]; }
      else if (K === 'builderStack') { text = v === 'skip' ? tl('Nicht tauschen', 'Do not swap') : tl(`Stapel ${v + 1} durchsehen`, `Look through stack ${v + 1}`); }
      else if (K === 'regionOrder') { text = tl(`Variante ${v + 1} wählen`, `Choose option ${v + 1}`); hl = [`.roopt[data-n="${v}"]`]; }
      else if (Array.isArray(v)) { const names = v.map(x => { const c = (pr.kind === 'probe' ? opp(hi).hand : pr.kind === 'scout' ? [] : S.stacks[pr.stack] || []).find(y => y.uid === x); return c ? CARDS[c.key].name : pr.kind === 'scout' ? RES[S.regionStack[x][0]].reg + ' ' + S.regionStack[x][1] : ''; }); text = names.filter(Boolean).join(', '); why = tl('die nützlichsten Karten für deinen Start', 'the most useful choices'); }
      break;
    }
  }
  if (!text || /NaN|undefined/.test(text)) text = tipPlain(hi, a);
  return { text, why, a, hl, turn: S.turn, ops: S.ops };
}
function tipHTML() {
  if (!SET.tips || !ui.tip || ui.tip.ops !== S.ops) return '';
  const t = ui.tip;
  return `<div class="tipbox"><b>${ico('i-m-tip', 'inl')} ${esc(t.text)}</b>${t.why ? `<span>${esc(t.why)}</span>` : ''}<div class="btnrow"><button class="primary" data-a="tipDo">${tl('Ausführen', 'Do it')}</button><button data-a="tipClose">${tl('Schließen', 'Close')}</button></div></div>`;
}
function tipBtn() { return SET.tips && humanDecides() ? `<button class="tipbtn" data-a="tip" title="${tl('Der starke Computer schlägt dir einen Zug vor', 'The strong computer suggests a move')} (${keyLabel(SET.keymap.tip)})">${ico('i-m-tip', 'inl')} ${tl('Tipp', 'Hint')}</button>` : ''; }
function applyTipHighlight() { document.querySelectorAll('.tiphl').forEach(e => e.classList.remove('tiphl')); if (!SET.tips || !ui.tip || ui.tip.ops !== S.ops) return; for (const sel of ui.tip.hl || []) document.querySelectorAll(sel).forEach(e => e.classList.add('tiphl')); }

// ---------- Gegnerzüge hervorheben ----------
function townKey(p, i) { const c = p.cols[i]; if (c.id == null) c.id = S.uid++; return `t${c.id}-${c.level}`; }
function roadKey(p, i) { return `r${p.cols[i].top.id}`; }
function boardKeys(p) {
  const k = new Set();
  p.cols.forEach((c, i) => {
    if (c.k === 'S') { k.add(townKey(p, i)); for (const s of SITES) if (c.sites[s]) k.add('c' + c.sites[s].uid); }
    else { if (c.road) k.add(roadKey(p, i)); k.add(`g${c.top.id}`); k.add(`g${c.bot.id}`); }
  });
  return k;
}
function updateFlash() {
  if (!S) return;
  const viewer = humanIdx(); ui.seen = ui.seen || {}; ui.flash = ui.flash || {};
  const now = Date.now();
  for (const k of Object.keys(ui.flash)) if (ui.flash[k] < now) delete ui.flash[k];
  for (const p of S.players) {
    const key = viewer + '/' + p.idx, cur = boardKeys(p), prev = ui.seen[key];
    if (prev && p.idx !== viewer && SET.flash) for (const k of cur) if (!prev.has(k)) ui.flash[k] = now + 4500;
    ui.seen[key] = cur;
  }
}
const isFlash = k => SET.flash && ui.flash && ui.flash[k] > Date.now();
function oppSummaryHTML() {
  if (!SET.flash || S.winner !== null) return '';
  const hi = humanIdx(); if (S.active !== hi || S.turn < 2) return '';
  const lines = S.log.filter(l => l.t === S.turn - 1 && !l.m.startsWith('—')).slice(0, 10).reverse();
  if (!lines.length) return '';
  return `<div class="box oppsum"><h3>${tl('Zug von', 'Turn of')} ${esc(opp(hi).name)}</h3>${lines.map(l => `<div>${esc(logText(l))}</div>`).join('')}</div>`;
}

// ---------- Warnungen ----------
function refillPending() { return S && !ui.setup && S.prompts.length && S.prompts[0].kind === 'refill' && S.prompts[0].player === humanIdx() && S.winner === null; }
function pulseRefill() { document.querySelectorAll('#piles .pbtns button:not([disabled])').forEach(b => { b.classList.remove('refillpulse'); void b.offsetWidth; b.classList.add('refillpulse'); }); }
function refillNudge(target) {
  if (!refillPending() || !SET.exchhint) return;
  if (target.closest('[data-a=refill],#setdd,#menudd,header .top button,[data-a=tip],[data-a=tipDo],[data-a=tipClose],#workshop,#tour')) return;
  pulseRefill();
  if (Date.now() - (ui.nudgeT || 0) > 4000) { ui.nudgeT = Date.now(); toast(tl('Erst die Hand auffüllen: Klicke unter einem Ausbaustapel auf „Ziehen“ oder „Suchen“.', 'Refill your hand first: click “Draw” or “Search” under an expansion stack.'), 3500); }
}
function exchangeHint() {
  if (!SET.exchhint || !S || S.winner !== null || S.phase !== 'exchange' || S.exchanged || S.prompts.length || S.active !== humanIdx()) return;
  const key = S.turn + '/' + S.active; if (ui.exchHint === key || Date.now() < ui.holdUntil) return;
  ui.exchHint = key;
  toast(tl('Du musstest keine Karte nachziehen – deshalb darfst du jetzt 1 Handkarte austauschen. Sonst klicke „Zug beenden“.', 'You did not need to draw – so you may now exchange 1 hand card. Otherwise click “End turn”.'), 5000);
  for (const sel of ['#handArea .hand', '[data-a=endTurn]', '#side .box .hint']) { const el = document.querySelector(sel); if (el) { el.classList.remove('exchpulse'); void el.offsetWidth; el.classList.add('exchpulse'); setTimeout(() => el.classList.remove('exchpulse'), 4200); } }
}
function endWarnings(p) {
  const w = [], prot = protectedIds(p);
  const counted = regionsOf(p).filter(r => !prot.has(r.id)).reduce((a, r) => a + r.amt, 0);
  const ore = have(p, 'erz'), wool = have(p, 'wolle');
  if (robLoss(p) > 0) w.push(tl(`Du hast ${counted} gezählte Rohstoffe. Würfelt der Gegner den Räuberüberfall, verlierst du ${ore} Erz und ${wool} ${wool === 1 ? 'Schaf' : 'Schafe'}.`, `You have ${counted} counted resources. If your opponent rolls the Robber Band, you lose ${ore} ore and ${wool} sheep.`));
  if (p.cols.some((c, i) => canCity(p, i))) w.push(tl('Du könntest noch eine Stadt bauen (+1 Siegpunkt).', 'You could still build a city (+1 victory point).'));
  if (canSettlement(p, 'L') || canSettlement(p, 'R')) w.push(tl('Du könntest noch eine Siedlung gründen (+1 Siegpunkt).', 'You could still found a settlement (+1 victory point).'));
  for (const c of p.hand) if ((CARDS[c.key].vp || 0) > 0 && canPlace(p, c)) w.push(tl(`Du könntest noch „${CARDS[c.key].name}“ bauen (+${CARDS[c.key].vp} Siegpunkt).`, `You could still build “${CARDS[c.key].name}” (+${CARDS[c.key].vp} victory point).`));
  const full = regionsOf(p).filter(r => r.amt >= 3).length;
  if (full >= 3) w.push(tl(`${full} deiner Landschaften sind voll – weiterer Ertrag dort geht verloren.`, `${full} of your regions are full – further production there is wasted.`));
  return w;
}

// ---------- Rückgängig-Regel ----------
function undoAllowed() {
  if (!hist.length || botBusy || !S) return false;
  if (isNet()) return SET.undo !== 'off' && netUndoOk(NET.seat);
  if (!vsAI() || S.sandbox) return true;
  if (S.winner !== null) return false; // das Ergebnis ist schon gespeichert
  if (SET.undo === 'all') return true;
  if (SET.undo === 'off') return false;
  const top = hist[hist.length - 1];
  return ['build', 'place', 'trade'].includes(top.type) && top.turn === S.turn && S.active === humanIdx();
}
function redoAllowed() { return !isNet() && future.length > 0 && !botBusy && (!vsAI() || S.sandbox || SET.undo !== 'off'); }

// ---------- Statistik am Spielende ----------
function vpChart(st) {
  const pts = st.vp; if (pts.length < 2) return '';
  const W = 420, H = 150, maxT = pts[pts.length - 1][0] || 1, maxV = Math.max(winVP(), ...pts.flatMap(x => [x[1], x[2]]));
  const X = t => 30 + (W - 40) * t / maxT, Y = v => H - 20 - (H - 35) * v / maxV;
  const line = i => pts.map(x => `${X(x[0]).toFixed(1)},${Y(x[i + 1]).toFixed(1)}`).join(' ');
  const grid = [0, Math.round(maxV / 2), maxV].map(v => `<line x1="30" x2="${W - 10}" y1="${Y(v)}" y2="${Y(v)}" stroke="#c9b48a" stroke-dasharray="3 3"/><text x="24" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#5a4326">${v}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="vpchart">${grid}<line x1="30" x2="${W - 10}" y1="${Y(winVP())}" y2="${Y(winVP())}" stroke="#b98a1e"/><polyline points="${line(0)}" fill="none" stroke="var(--p0)" stroke-width="3"/><polyline points="${line(1)}" fill="none" stroke="var(--p1)" stroke-width="3"/><text x="${W - 10}" y="${H - 4}" text-anchor="end" font-size="11" fill="#5a4326">${tl('Zug', 'Turn')} ${maxT}</text></svg>`;
}
function diceChart(st) {
  const r = st.rolls.slice(1), max = Math.max(1, ...r), tot = r.reduce((a, b) => a + b, 0);
  return `<div class="dicechart">${r.map((n, i) => `<div class="dbar"><span class="dn">${n}</span><div style="height:${Math.round(68 * n / max)}px"></div>${dieSVG(i + 1, 'sdie')}</div>`).join('')}</div><p class="hint">${tl(`${tot} Ertragswürfe`, `${tot} production rolls`)}${st.forced ? tl(` · ${st.forced}× per Alchimist festgelegt`, ` · ${st.forced}× set by the Alchemist`) : ''}${S.fairDice ? ' · ' + tl('ausgeglichene Würfel', 'balanced dice') : ''}</p>`;
}
function vpSources(p) {
  const rows = [], st = p.cols.filter(c => c.k === 'S');
  const nS = st.filter(c => c.level !== 2).length, nC = st.filter(c => c.level === 2).length;
  if (nS) rows.push([tl(`${nS}× Siedlung`, `${nS}× settlement`), nS]);
  if (nC) rows.push([tl(`${nC}× Stadt`, `${nC}× city`), nC * 2]);
  const add = (name, v) => { if (v) rows.push([name, v]); };
  if (st.some(c => c.metro)) add(CARDS.x_metro.name, CARDS.x_metro.vp);
  p.cols.forEach((c, i) => { if (c.k === 'S' && c.citadel && citHasWiz(p, i)) add(tl('Zitadelle mit Zauberer', 'Citadel with wizard'), 1); });
  for (const { card: c } of boardCards(p)) if (c.guest === undefined && !c.dogma && !c.hex && !c.pawn) add(CARDS[c.key].name, (CARDS[c.key].vp || 0) + (c.lvl || 0)); // Triumphbogen wächst (lvl), abgeschaltete Karten zählen nicht
  if (S.knight === p.idx) rows.push([tl('Ritterbanner', 'Knight’s Banner'), 1]);
  if (S.mill === p.idx) rows.push([tl('Handelsmacht', 'Trade Power'), 1]);
  return `<div class="vpsrc" style="--pc:${pc(p.idx)}"><h4>${esc(p.name)} · ${vp(p)}</h4>${rows.map(([n, v]) => `<div><span>${esc(n)}</span><b>${v}</b></div>`).join('')}</div>`;
}
function statsHTML() {
  if (!SET.stats || !S.stats) return '';
  const st = S.stats;
  return `<div class="statgrid"><div><h3>${tl('Siegpunkte im Verlauf', 'Victory points over time')}</h3>${vpChart(st)}<div class="legend2"><span style="--pc:var(--p0)">${esc(P(0).name)}</span><span style="--pc:var(--p1)">${esc(P(1).name)}</span></div></div>
    <div><h3>${tl('Gewürfelte Ertragszahlen', 'Production numbers rolled')}</h3>${diceChart(st)}</div>
    <div class="vpsrcs"><h3>${tl('Woher die Punkte kamen', 'Where the points came from')}</h3><div class="vpsrcrow">${vpSources(P(S.winner))}${vpSources(opp(S.winner))}</div></div></div>`;
}

