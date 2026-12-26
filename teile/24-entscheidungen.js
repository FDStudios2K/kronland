// ---------- Entscheidungen ----------
function promptOptions(pr) {
  if (ZD_OPTS[pr.kind]) return ZD_OPTS[pr.kind](pr);
  const p = P(pr.player), o = opp(pr.player);
  switch (pr.kind) {
    case 'gain': return (pr.types || RK).filter(r => canGain(p, r));
    case 'steal': return RK.filter(r => have(o, r) > 0 && canGain(p, r));
    case 'give': return (pr.types || RK).filter(r => have(p, r) > 0 && canGain(o, r));
    case 'wagonType': return RK.filter(r => regionsOf(p).filter(q => q.res === r && !q.store).length >= 2);
    case 'goldFill': return regionsOf(p).filter(r => r.res === 'gold' && !r.store && r.amt < 3).map(r => r.id);
    case 'fillRes': return fillTargets(p, pr.res).map(r => r.id);
    case 'starUse': return ['yes', 'no'];
    case 'stage': return stageRegions(p, pr.col).map(r => r.id);
    case 'courage': return [stars(o) > 0 ? 'stars' : null, vp(o) > vp(p) && o.hand.length ? 'cards' : null].filter(Boolean);
    case 'tjost': return (pr.step === 1 ? knights(p).filter(x => x.card.guest === undefined) : knights(o).filter(x => x.card.guest === undefined)).map(x => x.card.uid);
    case 'growth': return p.cols.map((c, i) => i).filter(i => p.cols[i].k === 'S' && p.cols[i].level === 1 && !p.cols[i].citadel);
    case 'landReform': return lrRegions(p).filter(r => r.id !== pr.first).map(r => r.id);
    case 'monopoly': return RK.filter(r => have(o, r) > 0 && canGain(p, r));
    case 'pawn': return pawnTargets(p).map(x => x.card.uid);
    case 'pawnKeep': { const f = findUid(p, pr.uid); return f ? Object.keys(costOf(CARDS[f.col.sites[f.site].key].cost)) : []; }
    case 'pay': return RK.filter(r => have(p, r) > 0);
    case 'startStack': return SI().filter(i => i !== pr.exclude && S.stacks[i].length >= 3);
    case 'startCards': case 'search': case 'builderTake': return S.stacks[pr.stack].filter(c => c.uid !== pr.exclude).map(c => c.uid);
    case 'refill': { const ok = SI().filter(i => S.stacks[i].length && stackOpen(pr.player, i)); return ok.length ? ok : SI().filter(i => S.stacks[i].length); }
    case 'discard': return p.hand.length > handLimit(p) || pr.force ? p.hand.filter(c => c.uid !== pr.exclude).map(c => c.uid) : [];
    case 'pickOpp': return pr.cand.filter(u => findUid(p, u) || findUid(o, u));
    case 'spy': return o.hand.filter(c => !CARDS[c.key].spyImmune && spyOk(p, c)).map(c => c.uid);
    case 'probe': return o.hand.map(c => c.uid);
    case 'builderStack': return SI().filter(i => i !== pr.exclude && S.stacks[i].length && stackOpen(pr.player, i));
    case 'scout': return S.regionStack.map((_, i) => i);
    case 'pickRegion': return (pr.step === 1 ? borderRegions(p) : borderRegions(o)).map(r => r.id);
    case 'circle': return pr.cand.filter(u => findUid(o, u));
    case 'banPick': return banTargets(p);
    case 'stackPick': return SI().filter(i => i !== pr.exclude && stackOpen(pr.player, i) && S.stacks[i].length > (pr.purpose === 'archiv' ? 1 : 0));
    case 'archive': return S.stacks[pr.stack].slice(0, 6).map(c => c.uid);
    case 'envoy': return discardOpen(pr.player) ? S.discard.filter(c => CARDS[c.key] && c.uid !== pr.exclude && (!pr.only || (pr.only === 'fleet' ? CARDS[c.key].sub === 'fleet' : pr.only === 'act' ? CARDS[c.key].kind === 'action' : pr.only === 'quiet' ? CARDS[c.key].kind === 'action' && !isAttackAct(CARDS[c.key]) : !['building', 'landx'].includes(CARDS[c.key].kind)))).map(c => c.uid) : [];
    case 'sigis': return p.hand.some(c => c.key === 'a_sigis') ? ['play', 'no'] : [];
    case 'triumphOr': return [...(triumphOf(p) && triumphOf(p).card.lvl < 3 ? ['arch'] : []), 'res'];
    case 'voyage': return voyageTypes(p);
    case 'helpRegion': return helpTargets(p).map(r => r.id);
    case 'dogma': return dogmaTargets(o).map(x => x.card.uid);
    case 'medicus': return p.hand.some(c => c.key === 'a_medicus') ? ['play', 'no'] : [];
    case 'redraw': return p.hand.some(c => c.uid === pr.uid) ? ['back', 'keep'] : [];
    case 'palace': return ['res', ...(discardOpen(pr.player) ? S.discard.filter(c => CARDS[c.key]).map(c => c.uid) : [])];
    default: return [1];
  }
}
function cleanPrompts() {
  while (S.prompts.length) {
    const pr = S.prompts[0];
    if (promptOptions(pr).length) break;
    S.prompts.shift();
    if (['gain', 'steal', 'give'].includes(pr.kind) && pr.n) log(tl(`${P(pr.player).name} kann keinen passenden Rohstoff ${pr.kind === 'give' ? 'abgeben' : 'aufnehmen'}.`, `${P(pr.player).name} cannot ${pr.kind === 'give' ? 'give' : 'take'} a suitable resource.`));
    if (pr.then) S.tasks.unshift(pr.then);
  }
}
function drawTop(p, stack, fresh) { if (S.know && !SIM) msTopGone(p, stack); if (S.reveal) delete S.reveal[stack]; const c = S.stacks[stack].shift(); if (fresh) c.fresh = true; p.hand.push(c); pushFx({ t: 'draw', stack, player: p.idx, uid: c.uid }); return c; }
function takeFromStack(p, stack, uid, fresh) { if (S.know && !SIM) msPicked(p, stack, uid); if (S.reveal && S.stacks[stack][0] && S.stacks[stack][0].uid === uid) delete S.reveal[stack]; const i = S.stacks[stack].findIndex(c => c.uid === uid); const [c] = S.stacks[stack].splice(i, 1); if (fresh) c.fresh = true; p.hand.push(c); pushFx({ t: 'draw', stack, player: p.idx, uid: c.uid }); return c; }

const PROMPTS = {
  gain(pr, a) {
    const p = P(pr.player);
    if (a === 'stop') { if (pr.then) S.tasks.unshift(pr.then); return; }
    gain(p, a, 1); log(tl(`${p.name} nimmt 1 ${RES[a].n}.`, `${p.name} takes 1 ${RES[a].n}.`));
    if (--pr.n > 0) S.prompts.unshift(pr); else if (pr.then) S.tasks.unshift(pr.then);
  },
  steal(pr, a) {
    const p = P(pr.player), o = opp(pr.player);
    if (a === 'stop') { if (pr.then) S.tasks.unshift(pr.then); return; }
    spend(o, a, 1); gain(p, a, 1); log(tl(`${p.name} nimmt ${o.name} 1 ${RES[a].n} ab.`, `${p.name} takes 1 ${RES[a].n} from ${o.name}.`));
    if (--pr.n > 0) { pr.optional = pr.optionalAfter || pr.optional; S.prompts.unshift(pr); } else if (pr.then) S.tasks.unshift(pr.then);
  },
  give(pr, a) { const p = P(pr.player), o = opp(pr.player); spend(p, a, 1); gain(o, a, 1); log(tl(`${p.name} gibt ${o.name} 1 ${RES[a].n}.`, `${p.name} gives ${o.name} 1 ${RES[a].n}.`)); if (pr.then) S.tasks.unshift(pr.then); },
  pay(pr, a) {
    if (a === 'cancel') { cancelSearch(pr); return; }
    const p = P(pr.player); spend(p, a, 1); log(tl(`${p.name} gibt 1 ${RES[a].n} ab.`, `${p.name} pays 1 ${RES[a].n}.`));
    if (--pr.n > 0) S.prompts.unshift(pr); else if (pr.then) S.tasks.unshift(pr.then);
  },
  number(pr, a) { S.forced = a; log(tl(`${P(pr.player).name} befragt den Alchimisten: Der Ertragswürfel zeigt ${a}.`, `${P(pr.player).name} consults the Alchemist: the production dice shows ${a}.`)); },
  startStack(pr, a) { S.prompts.unshift({ kind: 'startCards', player: pr.player, stack: a, n: 3, other: pr.exclude === undefined }); },
  startCards(pr, a) {
    const p = P(pr.player);
    for (const u of a) takeFromStack(p, pr.stack, u, false);
    log(tl(`${p.name} sucht sich 3 Startkarten aus Stapel ${pr.stack + 1} aus.`, `${p.name} picks 3 starting cards from stack ${pr.stack + 1}.`));
    if (pr.other) S.prompts.unshift({ kind: 'startStack', player: 1 - pr.player, exclude: pr.stack });
  },
  refill(pr, a) {
    const p = P(pr.player);
    if (a.how === 'patron') { spend(p, 'gold', 1); const i = S.discard.map(c => c.key).lastIndexOf(S.discard.slice().reverse().find(c => CARDS[c.key] && CARDS[c.key].art).key); const [c] = S.discard.splice(i, 1); c.fresh = true; p.hand.push(c); S.patronT = S.turn; S.drew = true; log(tl(`${cname('r_maezen')}: ${p.name} zahlt 1 Gold und holt ${cname(c.key)} aus der Ablage.`, `${cname('r_maezen')}: ${p.name} pays 1 gold and takes ${cname(c.key)} from the discard pile.`)); S.tasks.unshift({ type: 'refill', p: pr.player }); return; }
    if (a.how === 'draw') { const c = drawTop(p, a.stack, true); log(tl(`${p.name} zieht die oberste Karte von Stapel ${a.stack + 1}.`, `${p.name} draws the top card of stack ${a.stack + 1}.`)); S.drew = true; S.tasks.unshift({ type: 'refill', p: pr.player }); if (hasCard(p, 'g_heilig') && S.usedRedraw !== S.turn && S.stacks[a.stack].length) S.prompts.unshift({ kind: 'redraw', player: pr.player, uid: c.uid, stack: a.stack }); }
    else { const c = searchCost(p), drew = S.drew; S.drew = true; payOr(pr.player, c, tl(`Gezielt suchen: Zahle ${c} Rohstoff(e)`, `Search a stack: pay ${c} resource(s)`), { type: 'searchPrompt', p: pr.player, stack: a.stack, after: { type: 'refill', p: pr.player } }, true, { how: 'refill', drew }); }
  },
  search(pr, a) { const p = P(pr.player); takeFromStack(p, pr.stack, a, !pr.keep); if (pr.zauge) S.prompts.unshift({ kind: 'zunder', player: pr.player, stack: pr.stack, exclude: a }); log(tl(`${p.name} sucht sich gezielt eine Karte aus Stapel ${pr.stack + 1} aus.`, `${p.name} searches stack ${pr.stack + 1} and picks a card.`)); if (pr.then) S.tasks.unshift(pr.then); },
  discard(pr, a) {
    const p = P(pr.player); const i = p.hand.findIndex(c => c.uid === a.uid);
    const [c] = p.hand.splice(i, 1); underStack(c, a.stack, 'hand', p.idx, [p.idx]);
    log(tl(`${p.name} schiebt eine Karte unter Stapel ${a.stack + 1}.`, `${p.name} slides a card under stack ${a.stack + 1}.`), [p.idx], tl(`${p.name} schiebt „${cname(c.key)}“ unter Stapel ${a.stack + 1}.`, `${p.name} slides “${cname(c.key)}” under stack ${a.stack + 1}.`));
    if (pr.then) S.tasks.unshift(pr.then);
    else if (p.hand.length > handLimit(p)) S.prompts.unshift(pr);
  },
  useScout(pr, a) {
    const p = P(pr.player), card = p.hand.find(c => c.uid === pr.uid);
    if (a === 'yes' && card) useScout(p, card, pr.side); else drawNewRegions(p, pr.side);
  },
  regionOrder(pr, a) { placeSettlement(P(pr.player), pr.side, a === 0 ? pr.regs : [pr.regs[1], pr.regs[0]]); },
  scout(pr, a) {
    const p = P(pr.player); const regs = a.map(i => S.regionStack[i]);
    [...a].sort((x, y) => y - x).forEach(i => S.regionStack.splice(i, 1));
    placeSettlement(p, pr.side, regs); shuffle(S.regionStack); pushFx({ t: 'shuffle' });
    log(tl(`${p.name} wählt mit dem Kundschafter ${regs.map(r => RES[r[0]].reg + ' ' + r[1]).join(' und ')}.`, `${p.name} uses the Scout and picks ${regs.map(r => RES[r[0]].reg + ' ' + r[1]).join(' and ')}.`));
  },
  defend(pr, a) {
    const p = P(pr.player);
    if (a === 'play') { const i = p.hand.findIndex(c => c.key === pr.card); const [c] = p.hand.splice(i, 1); showCard(p.idx, c); S.discard.push(c); S.attack.defended = true; log(tl(`${p.name} kontert mit „${cname(pr.card)}“!`, `${p.name} counters with “${cname(pr.card)}”!`)); }
    S.tasks.unshift({ type: 'attackRoll' });
  },
  pickOpp(pr, a) {
    const owner = pr.target === 'self' ? P(pr.player) : opp(pr.player);
    if (pr.collect) { // Überfall: erst 3 Gebäude auswählen, dann entscheidet der Gegner
      const chosen = [...pr.chosen, a], rest = pr.cand.filter(u => !chosen.includes(u));
      if (pr.next && chosen.length < pr.collect && rest.length) { S.prompts.unshift({ ...pr, chosen, cand: rest, title: tl(`${cname('r_statue')}: Bestimme 2 deiner Einheiten (2 von 2)`, `${cname('r_statue')}: name 2 of your units (2 of 2)`) }); return; }
      if (pr.next) { S.prompts.unshift({ kind: 'pickOpp', ...pr.next, cand: chosen, title: tl(`${cname('r_statue')}: Welche Einheit nimmst du auf die Hand?`, `${cname('r_statue')}: which unit do you take into your hand?`) }); return; }
      if (chosen.length < pr.collect && rest.length) { S.prompts.unshift({ ...pr, chosen, cand: rest, title: tl(`Überfall: Wähle 3 Gebäude des Gegners (${chosen.length + 1} von 3)`, `Assault: choose 3 of your opponent's buildings (${chosen.length + 1} of 3)`) }); return; }
      log(tl(`${P(pr.player).name} wählt ${chosen.map(u => cname(findUid(owner, u).col.sites[findUid(owner, u).site].key)).join(', ')}.`, `${P(pr.player).name} chooses ${chosen.map(u => cname(findUid(owner, u).col.sites[findUid(owner, u).site].key)).join(', ')}.`));
      S.prompts.unshift({ kind: 'pickOpp', player: owner.idx, target: 'self', cand: chosen, title: tl('Überfall: Welches Gebäude nimmst du auf die Hand zurück?', 'Assault: which building do you take back into hand?') });
      return;
    }
    let host = owner; if (!findUid(host, a)) host = opp(host.idx);
    const c = takeFromBoard(host, a);
    if (pr.dest === 'steal') { delete c.guest; delete c.fresh; P(pr.player).hand.push(c); moved(c, 'board', host.idx, 'hand', pr.player); log(tl(`${P(pr.player).name} nimmt ${cname(c.key)} auf die Hand.`, `${P(pr.player).name} takes ${cname(c.key)} into hand.`)); return; }
    if (pr.dest === 'bribe') { const me = P(pr.player), st = freeKnightSite(me); const tgt = st.site === 'mt' || st.site === 'mb' ? me.cols[st.col] : me.cols[st.col]; tgt.sites[st.site] = c; moved(c, 'board', host.idx, 'board', me.idx); log(tl(`${me.name} besticht ${cname(c.key)} – der Ritter wechselt die Seiten.`, `${me.name} bribes ${cname(c.key)} – the knight changes sides.`)); pushFx({ t: 'build', player: pr.player, uid: c.uid, key: c.key }); return; }
    if (c.guest !== undefined && c.guest !== host.idx) { const ow = P(c.guest); delete c.guest; ow.hand.push(c); moved(c, 'board', host.idx, 'hand', ow.idx); log(tl(`${ow.name} nimmt ${cname(c.key)} auf die Hand zurück.`, `${ow.name} takes ${cname(c.key)} back into hand.`)); return; }
    if (openKeys().includes(c.key) && pr.dest !== 'discard') { S.open = S.open || []; S.open.push(c); moved(c, 'board', host.idx, 'open'); log(tl(`${cname(c.key)} kommt zurück in die offene Auslage.`, `${cname(c.key)} returns to the open display.`)); return; }
    if (pr.dest === 'discard') { delete c.fresh; S.discard.push(c); moved(c, 'board', host.idx, 'discard'); log(tl(`${owner.name} nimmt ${cname(c.key)} ganz aus dem Spiel.`, `${owner.name} removes ${cname(c.key)} from the game.`)); }
    else { owner.hand.push(c); moved(c, 'board', host.idx, 'hand', owner.idx); log(tl(`${owner.name} muss ${cname(c.key)} auf die Hand zurücknehmen.`, `${owner.name} must take ${cname(c.key)} back into hand.`)); }
  },
  circle(pr, a) { const p = P(pr.player), f = findUid(p, pr.uid); if (f) f.col.sites[f.site].target = a; const t = findUid(opp(pr.player), a); log(tl(`${p.name} nutzt mit dem Geheimen Zirkel „${cname(t.col.sites[t.site].key)}“ des Gegners mit.`, `${p.name} uses the opponent's “${cname(t.col.sites[t.site].key)}” through the Secret Society.`)); },
  banPick(pr, a) {
    const p = P(pr.player); S.bans = S.bans || {};
    S.bans[a] = { owner: pr.player, card: { uid: pr.uid, key: 'a_bann' } };
    if (S.reveal && a !== 'd') delete S.reveal[a];
    log(tl(`${p.name} belegt ${a === 'd' ? 'den Ablagestapel' : `Stapel ${+a + 1}`} mit dem Kirchenbann.`, `${p.name} puts ${a === 'd' ? 'the discard pile' : `stack ${+a + 1}`} under the Excommunication.`));
  },
  stackPick(pr, a) {
    const p = P(pr.player);
    if (pr.purpose === 'kanzler') { let n = 0; for (let k = 0; k < 3 && S.stacks[a].length; k++) { drawTop(p, a, false); n++; } S.overOk = S.turn; log(tl(`${p.name} nimmt die obersten ${n} Karten von Stapel ${a + 1}.`, `${p.name} takes the top ${n} cards of stack ${a + 1}.`)); }
    else if (pr.purpose === 'rat') { S.overOk = S.turn; S.prompts.unshift({ kind: 'search', player: pr.player, stack: a, keep: true }, { kind: 'search', player: pr.player, stack: a, keep: true }); }
    else if (pr.purpose === 'archiv') S.prompts.unshift({ kind: 'archive', player: pr.player, stack: a });
    else if (pr.purpose === 'insp') { drawTop(p, a, false); log(tl(`Inspiration: ${p.name} zieht die oberste Karte von Stapel ${a + 1}.`, `Inspiration: ${p.name} draws the top card of stack ${a + 1}.`)); if (pr.step === 1) S.prompts.unshift({ ...pr, step: 2, exclude: a, title: tl(`${CARDS.z_insp.name}: Von welchem anderen Stapel ziehst du? (2 von 2)`, `${CARDS.z_insp.name}: from which other stack do you draw? (2 of 2)`) }); }
    else if (pr.purpose === 'auge') S.prompts.unshift({ kind: 'search', player: pr.player, stack: a, keep: true, zauge: true });
    else if (pr.purpose === 'komet') { drawTop(p, a, false); if (pr.left > 1) S.prompts.unshift({ ...pr, left: pr.left - 1 }); }
  },
  archive(pr, a) {
    const st = S.stacks[pr.stack]; const top = a.map(u => st.find(c => c.uid === u)); S.stacks[pr.stack] = [...top, ...st.filter(c => !a.includes(c.uid))]; if (S.know && !SIM) { if (S.know.p === pr.player) S.know.s[pr.stack] = S.stacks[pr.stack].map(c => c.uid); else delete S.know.s[pr.stack]; }
    if (S.reveal) delete S.reveal[pr.stack];
    log(tl(`${P(pr.player).name} ordnet die obersten ${a.length} Karten von Stapel ${pr.stack + 1} neu.`, `${P(pr.player).name} rearranges the top ${a.length} cards of stack ${pr.stack + 1}.`));
  },
  envoy(pr, a) { const p = P(pr.player); const i = S.discard.findIndex(c => c.uid === a); const [c] = S.discard.splice(i, 1); delete c.fresh; p.hand.push(c); S.overOk = S.turn; log(tl(`${p.name} holt sich „${cname(c.key)}“ aus dem Ablagestapel.`, `${p.name} takes “${cname(c.key)}” from the discard pile.`)); },
  wagonType(pr, a) { S.wagon = { p: pr.player, res: a, t: S.turn }; log(tl(`${P(pr.player).name} wählt für den Wagner: ${resN(a, 2)}.`, `${P(pr.player).name} chooses for the Wainwright: ${RES[a].n}.`)); },
  starUse(pr, a) {
    const p = P(pr.player); if (a !== 'yes') return;
    addStars(p, -1);
    if (pr.why === 'gold') { S.prompts.unshift({ kind: 'gain', player: pr.player, n: 2, title: tl('Goldene Zeiten: 2 Rohstoffe nach Wahl', 'Golden Times: 2 resources of your choice') }); log(tl(`Goldene Zeiten: ${p.name} gibt 1 Stern für 2 Rohstoffe ab.`, `Golden Times: ${p.name} gives up 1 star for 2 resources.`)); }
    else (S.starSafe = S.starSafe || []).push(pr.player);
  },
  stage(pr, a) { const p = P(pr.player), r = regionsOf(p).find(q => q.id === a); r.amt--; const g = addStars(p, 1); log(tl(`${cname('u_buehne')}: ${p.name} tauscht 1 ${RES[r.res].n} gegen ${g} Stern.`, `${cname('u_buehne')}: ${p.name} trades 1 ${RES[r.res].n} for ${g} star.`)); },
  courage(pr, a) {
    const p = P(pr.player), o = opp(pr.player);
    if (a === 'stars') { const n = Math.min(2, stars(o)); addStars(o, -n); const g = addStars(p, n); log(tl(`${cname('a_courage')}: ${o.name} gibt ${n} Stern(e) ab, ${p.name} erhält ${g}.`, `${cname('a_courage')}: ${o.name} gives up ${n} star(s), ${p.name} receives ${g}.`)); }
    else { const n = Math.min(o.hand.length, vp(o) - vp(p)); for (let k = 0; k < n; k++) S.prompts.unshift({ kind: 'discard', player: o.idx, force: true, then: { type: 'noop' }, title: tl(`${cname('a_courage')}: Schiebe 1 Handkarte unter einen Stapel (${k + 1} von ${n})`, `${cname('a_courage')}: slide 1 hand card under a stack (${k + 1} of ${n})`) }); log(tl(`${cname('a_courage')}: ${o.name} muss ${n} Handkarte(n) unter die Stapel schieben.`, `${cname('a_courage')}: ${o.name} must slide ${n} hand card(s) under the stacks.`)); }
  },
  tjost(pr, a) {
    const p = P(pr.player), o = opp(pr.player);
    if (pr.step === 1) { if (knights(o).some(x => x.card.guest === undefined)) { S.prompts.unshift({ kind: 'tjost', player: pr.player, step: 2, mine: a }); return; } return tjostRun(pr.player, a, null); }
    tjostRun(pr.player, pr.mine, a);
  },
  growth(pr, a) { const p = P(pr.player); payCost(p, { erz: 2, getreide: 1 }); p.cols[a].level = 2; S.supply.city--; showPiece(p.idx, 'city', a); pushFx({ t: 'city', player: p.idx, col: a }); log(tl(`${cname('a_wachstum')}: ${p.name} baut für 2 Erz und 1 Getreide eine Stadt (+1 Siegpunkt).`, `${cname('a_wachstum')}: ${p.name} builds a city for 2 ore and 1 grain (+1 victory point).`)); },
  fillRes(pr, a) { const p = P(pr.player), r = regionsOf(p).find(q => q.id === a); r.amt = 3; pushFx({ t: 'prod', player: p.idx }); log(tl(`${cname(pr.card)}: ${p.name} stellt ${RES[r.res].reg} ${r.num} auf 3 Rohstoffe.`, `${cname(pr.card)}: ${p.name} sets ${RES[r.res].reg} ${r.num} to 3 resources.`)); },
  landReform(pr, a) {
    const p = P(pr.player);
    if (pr.step === 1) { S.prompts.unshift({ kind: 'landReform', player: pr.player, step: 2, first: a }); return; }
    const ra = regionsOf(p).find(q => q.id === pr.first), rb = regionsOf(p).find(q => q.id === a);
    swapRegions(p, pr.first, a); pushFx({ t: 'prod', player: p.idx });
    log(tl(`${cname('a_landref')}: ${p.name} vertauscht ${RES[ra.res].reg} ${ra.num} und ${RES[rb.res].reg} ${rb.num}.`, `${cname('a_landref')}: ${p.name} swaps ${RES[ra.res].reg} ${ra.num} and ${RES[rb.res].reg} ${rb.num}.`));
  },
  goldFill(pr, a) { const p = P(pr.player), r = regionsOf(p).find(q => q.id === a); r.amt = 3; pushFx({ t: 'prod', player: p.idx }); log(tl(`Großes Ritterturnier: ${p.name} füllt einen Goldfluss auf 3 Gold.`, `Great Tournament: ${p.name} fills a Gold River up to 3 gold.`)); },
  monopoly(pr, a) {
    const p = P(pr.player), o = opp(pr.player); let n = 0; for (let k = 0; k < 3 && have(o, a) > 0 && canGain(p, a); k++) { spend(o, a, 1); gain(p, a, 1); n++; }
    pushFx({ t: 'coin' }); log(tl(`Handelsmonopol: ${p.name} nimmt ${o.name} ${n} ${resN(a, n)} ab.`, `Trade Monopoly: ${p.name} takes ${n} ${resN(a, n)} from ${o.name}.`));
    S.prompts.unshift({ kind: 'give', player: pr.player, n: 1, types: RK.filter(r => r !== a), title: tl('Handelsmonopol: Gib dem Gegner 1 anderen Rohstoff', 'Trade Monopoly: give your opponent 1 other resource') });
  },
  pawn(pr, a) { S.prompts.unshift({ kind: 'pawnKeep', player: pr.player, uid: a }); },
  pawnKeep(pr, a) {
    const p = P(pr.player), f = findUid(p, pr.uid), c = f.col.sites[f.site], cost = costOf(CARDS[c.key].cost); cost[a]--;
    c.pawn = true; let got = 0; for (const [r, n] of Object.entries(cost)) got += gain(p, r, n); pushFx({ t: 'coin' });
    log(tl(`${p.name} verpfändet ${cname(c.key)} und erhält ${got} Rohstoff(e) zurück.`, `${p.name} pawns ${cname(c.key)} and gets ${got} resource(s) back.`));
  },
  sigis(pr, a) {
    const p = P(pr.player);
    if (a === 'play') { const i = p.hand.findIndex(c => c.key === 'a_sigis'); const [c] = p.hand.splice(i, 1); showCard(p.idx, c); S.discard.push(c); (S.sigSafe = S.sigSafe || []).push(pr.player); log(tl(`${p.name} ruft ${cname('a_sigis')} – alle Handelsflotten sind geschützt.`, `${p.name} calls ${cname('a_sigis')} – all trade fleets are protected.`)); }
  },
  triumphOr(pr, a) {
    const p = P(pr.player);
    if (a === 'arch') { const x = triumphOf(p); x.card.lvl = (x.card.lvl || 0) + 1; pushFx({ t: 'build', player: p.idx, uid: x.card.uid, key: x.card.key }); log(tl(`${p.name} dreht den Triumphbogen höher: jetzt ${x.card.lvl} Siegpunkt(e).`, `${p.name} turns the Triumphal Arch higher: now ${x.card.lvl} victory point(s).`)); }
    else S.prompts.unshift({ kind: 'gain', player: pr.player, n: 2, title: pr.title || tl('2 Rohstoffe nach Wahl', '2 resources of your choice') });
  },
  voyage(pr, a) { const p = P(pr.player); const g = gain(p, a, 3); pushFx({ t: 'prod', player: p.idx }); log(tl(`Glückliche Handelsfahrt: ${p.name} erhält ${g} ${resN(a, g)}.`, `Lucky Trade Voyage: ${p.name} receives ${g} ${resN(a, g)}.`)); },
  helpRegion(pr, a) { const p = P(pr.player), r = regionsOf(p).find(q => q.id === a); r.amt = 3; pushFx({ t: 'prod', player: p.idx }); log(tl(`Nachbarschaftshilfe: ${p.name} füllt ${RES[r.res].reg} ${r.num} auf 3 Rohstoffe.`, `Neighbourly Help: ${p.name} fills ${RES[r.res].reg} ${r.num} up to 3 resources.`)); },
  dogma(pr, a) { const o = opp(pr.player), f = findUid(o, a), b = f.col.sites[f.site]; b.dogma = { owner: pr.player, card: { uid: pr.uid, key: 'a_dogma' } }; pushFx({ t: 'attack', ok: true, by: pr.player, card: 'a_dogma' }); log(tl(`${P(pr.player).name} legt das Dogma auf ${cname(b.key)} von ${o.name} – das Gebäude wirkt nicht mehr.`, `${P(pr.player).name} lays the Dogma on ${o.name}'s ${cname(b.key)} – the building no longer works.`)); },
  medicus(pr, a) {
    const p = P(pr.player);
    if (a === 'play') { const i = p.hand.findIndex(c => c.key === 'a_medicus'); const [c] = p.hand.splice(i, 1); showCard(p.idx, c); S.discard.push(c); (S.pestSafe = S.pestSafe || []).push(pr.player); log(tl(`${p.name} ruft den Medicus – die Seuche verschont seine Städte.`, `${p.name} calls the Medicus – the Plague spares their cities.`)); }
  },
  redraw(pr, a) {
    const p = P(pr.player), c = p.hand.find(x => x.uid === pr.uid);
    if (a === 'back' && c) { p.hand.splice(p.hand.indexOf(c), 1); delete c.fresh; underStack(c, pr.stack, 'hand', p.idx, [p.idx]); S.usedRedraw = S.turn; drawTop(p, pr.stack, true); log(tl(`${p.name} schiebt die gezogene Karte mit der Heiligen Stätte zurück und zieht neu.`, `${p.name} uses the Holy Site to put the card back and draw again.`), [p.idx], tl(`${p.name} schiebt „${cname(c.key)}“ mit der Heiligen Stätte unter Stapel ${pr.stack + 1} zurück und zieht neu.`, `${p.name} uses the Holy Site to put “${cname(c.key)}” back under stack ${pr.stack + 1} and draws again.`)); }
    else S.usedRedraw = S.usedRedraw === S.turn ? S.turn : S.usedRedraw;
  },
  pickRegion(pr, a) {
    const p = P(pr.player), o = opp(pr.player);
    if (pr.step === 1) { S.prompts.unshift({ kind: 'pickRegion', player: pr.player, step: 2, mine: a, title: tl('Grenzkonflikt: Welche Landschaft des Gegners bekommst du?', 'Border Conflict: which of your opponent\'s regions do you get?') }); return; }
    const [c1, s1] = regionSlot(p, pr.mine), [c2, s2] = regionSlot(o, a), r1 = c1[s1], r2 = c2[s2];
    c1[s1] = r2; c2[s2] = r1; pushFx({ t: 'coin' });
    log(tl(`Grenzkonflikt: ${p.name} tauscht ${RES[r1.res].reg} ${r1.num} gegen ${RES[r2.res].reg} ${r2.num} von ${o.name}.`, `Border Conflict: ${p.name} swaps ${RES[r1.res].reg} ${r1.num} for ${o.name}'s ${RES[r2.res].reg} ${r2.num}.`));
  },
  palace(pr, a) {
    const p = P(pr.player);
    if (a === 'res') { S.prompts.unshift({ kind: 'gain', player: pr.player, n: 1, title: tl('Erfolgreiches Jahr: 1 Rohstoff nach Wahl', 'Good Year: 1 resource of your choice') }); return; }
    const i = S.discard.findIndex(c => c.uid === a); const [c] = S.discard.splice(i, 1); delete c.fresh; p.hand.push(c);
    log(tl(`${p.name} holt mit der Palast „${cname(c.key)}“ aus dem Ablagestapel.`, `${p.name} uses the Palace to take “${cname(c.key)}” from the discard pile.`));
  },
  spy(pr, a) { const p = P(pr.player), o = opp(pr.player); const i = o.hand.findIndex(c => c.uid === a); const [c] = o.hand.splice(i, 1); delete c.fresh; p.hand.push(c); moved(c, 'hand', o.idx, 'hand', p.idx, [0, 1]); log(tl(`${p.name} nimmt ${o.name} die Handkarte „${cname(c.key)}“ ab.`, `${p.name} takes “${cname(c.key)}” from ${o.name}\'s hand.`)); },
  probe(pr, a) {
    const p = P(pr.player), o = opp(pr.player), l = a.map(u => { const [c] = o.hand.splice(o.hand.findIndex(c => c.uid === u), 1); return [cname(c.key), underStack(c, undefined, 'hand', o.idx, [0, 1]) + 1]; }); // beide kennen die Karten
    if (l.length) log(tl(`${p.name} schiebt aus der Hand von ${o.name} ${l.map(([k, n]) => `„${k}“ unter Stapel ${n}`).join(' und ')}.`, `${p.name} slides ${l.map(([k, n]) => `“${k}” under stack ${n}`).join(' and ')} from ${o.name}\'s hand.`));
  },
  builderStack(pr, a) {
    if (a === 'skip') { log(tl(`${P(pr.player).name} verzichtet auf den Tausch.`, `${P(pr.player).name} declines the exchange.`)); if (pr.next !== undefined) S.prompts.unshift({ kind: 'builderStack', player: pr.next, exclude: null }); return; }
    S.prompts.unshift({ kind: 'builderTake', player: pr.player, stack: a, next: pr.next });
  },
  builderTake(pr, a) {
    const p = P(pr.player); takeFromStack(p, pr.stack, a, false);
    log(tl(`${p.name} tauscht über den Baumeister eine Karte aus Stapel ${pr.stack + 1}.`, `${p.name} uses the Master Builder to swap a card from stack ${pr.stack + 1}.`));
    const follow = pr.next !== undefined ? { type: 'pushPrompt', prompt: { kind: 'builderStack', player: pr.next, exclude: pr.stack } } : null;
    S.prompts.unshift({ kind: 'discard', player: pr.player, force: true, exclude: a, title: tl('Baumeister: Welche Handkarte gibst du dafür zurück?', 'Master Builder: which hand card do you give back?'), then: follow });
  },
  offer(pr, a) {
    const from = opp(pr.player), to = P(pr.player);
    if (a && a.counter) {
      log(tl(`${to.name} macht ein Gegenangebot: ${costText(a.counter.give)} gegen ${costText(a.counter.get)}.`, `${to.name} makes a counteroffer: ${costText(a.counter.give)} for ${costText(a.counter.get)}.`));
      S.prompts.unshift({ kind: 'offer', player: from.idx, give: a.counter.give, get: a.counter.get, depth: (pr.depth || 0) + 1 });
      return;
    }
    if (a === 'yes') {
      const okFrom = canAfford(from, pr.give) && Object.keys(pr.get).every(r => canGain(from, r));
      const okTo = canAfford(to, pr.get) && Object.keys(pr.give).every(r => canGain(to, r));
      if (!okFrom || !okTo) { log(tl('Der Tausch ist nicht mehr möglich (Rohstoffe oder Lagerplatz fehlen).', 'The trade is no longer possible (missing resources or storage space).')); return; }
      for (const [r, n] of Object.entries(pr.give)) { spend(from, r, n); gain(to, r, n); }
      for (const [r, n] of Object.entries(pr.get)) { spend(to, r, n); gain(from, r, n); }
      pushFx({ t: 'coin' }); log(tl(`${to.name} nimmt an: ${to.name} erhält ${costText(pr.give)} und gibt ${from.name} ${costText(pr.get)}.`, `${to.name} accepts: ${to.name} receives ${costText(pr.give)} and gives ${from.name} ${costText(pr.get)}.`));
    } else log(tl(`${to.name} lehnt das Angebot ab.`, `${to.name} declines the offer.`));
  },
};
const MULTI = { startCards: pr => 3, probe: pr => pr.n, scout: pr => 2, archive: pr => Math.min(6, S.stacks[pr.stack].length) };
function cancelSearch(pr) { // alles zurück auf den Stand vor dem Suchen: Rohstoffe, beim Austauschen auch die abgegebene Karte
  const p = P(pr.player), x = pr.cancel, amt = new Map(x.amts);
  regionsOf(p).forEach(r => { if (amt.has(r.id)) r.amt = amt.get(r.id); });
  if (x.how === 'exchange') {
    const st = S.stacks.find(s => s.some(c => c.uid === x.uid)), [c] = st.splice(st.findIndex(k => k.uid === x.uid), 1);
    if (x.fresh) c.fresh = true; p.hand.splice(x.at, 0, c); S.exchanged = false;
  } else { S.drew = x.drew; S.tasks.unshift({ type: 'refill', p: pr.player }); }
  log(tl(`${p.name} bricht das Suchen ab und nimmt alles zurück.`, `${p.name} cancels the search and takes everything back.`));
}
function validAnswer(pr, a) {
  const opts = promptOptions(pr);
  if (MULTI[pr.kind]) { const n = Math.min(MULTI[pr.kind](pr), opts.length); return Array.isArray(a) && new Set(a).size === n && a.length === n && a.every(x => opts.includes(x)); }
  switch (pr.kind) {
    case 'gain': case 'steal': return opts.includes(a) || (a === 'stop' && pr.optional);
    case 'give': case 'pay': return opts.includes(a) || (a === 'cancel' && !!pr.cancel);
    case 'number': return [1, 2, 3, 4, 5, 6].includes(a);
    case 'refill': if (a && a.how === 'patron') return patronOk(P(pr.player)); return a && opts.includes(a.stack) && (a.how === 'draw' || (a.how === 'search' && totalRes(P(pr.player)) >= searchCost(P(pr.player))));
    case 'discard': return a && opts.includes(a.uid) && SI().includes(a.stack);
    case 'regionOrder': return a === 0 || a === 1;
    case 'useScout': return a === 'yes' || a === 'no';
    case 'defend': return a === 'play' || a === 'no';
    case 'offer': {
      if (a === 'yes' || a === 'no') return true;
      if (!a || !a.counter || (pr.depth || 0) >= 4) return false;
      const me = P(pr.player), other = opp(pr.player), g = a.counter.give || {}, w = a.counter.get || {};
      const okRes = o => Object.keys(o).length && Object.entries(o).every(([r, n]) => RK.includes(r) && Number.isInteger(n) && n > 0 && n <= 3);
      return okRes(g) && okRes(w) && !Object.keys(g).some(r => w[r]) && canAfford(me, g) && canAfford(other, w);
    }
    case 'builderStack': return a === 'skip' || opts.includes(a);
    default: return opts.includes(a);
  }
}
function answerPrompt(a) { const pr = S.prompts.shift(); PROMPTS[pr.kind](pr, a); afterChange(); }

