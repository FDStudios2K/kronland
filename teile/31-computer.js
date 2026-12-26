// ---------- Computer-Gegner (spielt ohne Claude, rein nach Regeln und Bewertung) ----------
const botMem = { turn: -1, trades: 0, asked: [] };
// Schutz vor Endlosschleifen: nach 120 Schritten in einer Aktionsphase beendet der Computer sie
function botStuck(pi) { if (S.phase !== 'action' || S.prompts.length || S.active !== pi) return false; if (botMem.gt !== S.turn) { botMem.gt = S.turn; botMem.gn = 0; } return ++botMem.gn > 120; }
function botFuture(p, d) { // kann die Karte später noch einen Platz bekommen?
  if (d.color === 'red') return hasCity(p) ? false : (S.supply.city > 0 && p.cols.some(c => c.k === 'S' && c.level === 1));
  return S.supply.city > 0 && p.cols.some(c => c.k === 'S' && c.level === 1) || (S.supply.settlement > 0 && S.regionStack.length >= 2);
}
// Stellschrauben des Computer-Gegners: Normal und Schwer (Schwer per Simulation gegen Normal abgestimmt)
const BOT_N = { city: 10, settle: 9, road: 6.5, cardMult: 1.6, miss: 1.3, vpW: 4, vpWClose: 6, closeM: 3, searchSpare: 1, exch: 1.2, exchClose: 3, trades: 5, accept: 0, guard: 0, knight: 4, hand: 2.5, boost: 2.5 };
let BOT_H = {city:  10,  settle:  9,  road:  6.5,  cardMult:  1.2,  miss:  1.8,  vpW:  3,  vpWClose:  6,  closeM:  2,  searchSpare:  3,  exch:  1.2,  exchClose:  3,  trades:  3,  accept:  0.5,  guard:  1,  knight:  4,  hand:  2.5,  boost:  2.5}; // gewinnt ca. 67 % gegen Normal (600 Testpartien)
const BP = () => S && S.difficulty === 'master' ? BOT_M : S && S.difficulty === 'hard' ? BOT_H : BOT_N;
function oppGainsBuild(o, delta) {
  const can = (cost, dl) => Object.entries(cost).every(([r, n]) => have(o, r) + (dl[r] || 0) >= n);
  const opts = [];
  if (o.cols.some(c => c.k === 'S' && c.level === 1) && S.supply.city > 0) opts.push(COST.city);
  if (S.supply.settlement > 0 && S.regionStack.length >= 2 && ['L', 'R'].some(sd => o.cols[endIdx(o, sd)].road)) opts.push(COST.settlement);
  return opts.some(c => can(c, delta) && !can(c, {}));
}
function landScore(p) { // Bot: Ertragsverdoppler an passenden Landschaften + gleiche Sorten nebeneinander
  let v = 0; for (const r of regionsOf(p)) if (!r.store) v += boostCount(p, r) * 2;
  const rc = p.cols.filter(c => c.k === 'R'); for (let i = 0; i + 1 < rc.length; i++) { if (rc[i].top.res === rc[i + 1].top.res) v += 0.3; if (rc[i].bot.res === rc[i + 1].bot.res) v += 0.3; }
  return v;
}
function bestLandSwap(p) { // [idA, idB] mit dem größten Gewinn oder null
  const rs = lrRegions(p), base = landScore(p); let best = null, bv = 0.5;
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { if (rs[i].res === rs[j].res) continue; swapRegions(p, rs[i].id, rs[j].id); const v = landScore(p) - base; swapRegions(p, rs[i].id, rs[j].id); if (v > bv) { bv = v; best = [rs[i].id, rs[j].id]; } }
  return best;
}
function cardValue(p, key) {
  if (CARDS[key].set === 'zd') return zdValue(p, key);
  const B = BP(), d = CARDS[key], o = opp(p.idx), close = vp(p) >= winVP() - B.closeM;
  if (d.kind === 'action') {
    switch (key) {
      case 'a_vermesser': return S.supply.settlement > 0 && S.regionStack.length >= 3 ? 2.5 : 0.1;
      case 'a_abt': return close ? 0.8 : (boardCards(p).some(x => CARDS[x.card.key].kind === 'building') ? 2 : 1.2);
      case 'a_heilerin': return close ? 0.5 : (knights(p).length ? 2 : 0.4);
      case 'a_stern': return 3.5;
      case 'a_spitzel': return 3;
      case 'a_weg': return 3.2;
      case 'a_hausierer': return 3;
      case 'a_fuhr': return 2.8;
      case 'a_brand': return boardCards(o).some(x => CARDS[x.card.key].kind === 'building') ? 3.5 : 1;
      case 'a_raubritter': return hitKnights(o).length ? 3.5 : 1;
      case 'a_hofdame': return knights(o).length ? 3.4 : 0.8;
      case 'a_grenz': return S.knight === p.idx ? 2.4 : 1.1;
      case 'a_gewuerz': return S.mill === p.idx ? 3.2 : 1;
      case 'a_bann': return condOk(p, d) ? 2 : 0.6;
      case 'a_bestech': return hireable(o, 'a_bestech').length && have(p, 'gold') >= 3 ? 3.4 : 1.2;
      case 'a_hochzeit': return condOk(p, d) && have(o, 'gold') ? 2.8 : 0.8;
      case 'a_kanzler': return 3.3;
      case 'a_rat': return condOk(p, d) ? 3 : 0.8;
      case 'a_medicus': return hasCity(p) ? 1.6 : 0.6;
      case 'a_archiv': return condOk(p, d) ? 1.5 : 0.5;
      case 'a_gesandt': return condOk(p, d) && S.discard.length ? 2.6 : 0.7;
      case 'a_altwiss': return condOk(p, d) ? 2.4 : 0.6;
      case 'a_anton': return condOk(p, d) && have(p, 'gold') ? 2.6 : 0.8;
      case 'a_feldzug': return knights(p).length >= 2 ? (triumphOf(p) ? 3.2 : 2.5) : 0.9;
      case 'a_dogma': return condOk(p, d) && dogmaTargets(o).length ? 3 : 0.7;
      case 'a_eryn': return !hasCard(p, 'g_skript') && vp(o) > vp(p) ? 2 + Math.min(4, vp(o) - vp(p)) * 0.4 : 0.6;
      case 'a_christ': return condOk(p, d) && fleets(p).length ? 2.2 : 0.5;
      case 'a_gunther': return fleets(p).length >= 2 ? 3 : 0.7;
      case 'a_nachbar': return helpTargets(p).length ? 2.6 : 0.8;
      case 'a_sigis': return fleets(p).length ? 1.8 : 1;
      case 'a_buerger': return 1.5 + p.cols.filter(x => x.k === 'S' && x.level === 2).length * 0.7;
      case 'a_monopol': return condOk(p, d) ? 3 : 0.8;
      case 'a_pfand': return 1;
      case 'a_druck': return condOk(p, d) ? 3 : (setsOn().includes('wf') ? 1.2 : 0.6);
      case 'a_dreif': case 'a_erfind': return condOk(p, d) && regionsOf(p).some(r => r.res === d.fillRes) ? 2.4 : 0.7;
      case 'a_landref': return bestLandSwap(p) ? 2 : 0.6;
      case 'a_armen': return have(p, 'gold') ? 1.8 : 0.8;
      case 'a_kunst1': case 'a_kunst2': case 'a_kunst3': case 'a_kunst4': return 1.2 + artStars(p, key) * 0.5;
      case 'a_guido': return vp(o) > vp(p) && topAttack() >= 0 ? 2.8 : 1.2;
      case 'a_courage': return condOk(p, d) ? (vp(o) > vp(p) + 1 ? 3 : 2) : 0.6;
      case 'a_tjost': return knights(p).length ? 2.4 : 0.7;
      case 'a_wachstum': return condOk(p, d) && p.cols.some(x => x.k === 'S' && x.level === 1) ? 3.5 : 0.8;
      default: return 2;
    }
  }
  const sites = legalSites(p, key).length;
  if (!sites && !botFuture(p, d)) return 0.1;
  let v = (d.vp || 0) * (close ? B.vpWClose : B.vpW);
  if (d.sp || d.tp) {
    const add = (d.sp || 0) + (hasCard(p, 'g_schmiede') ? 1 : 0);
    v += (S.knight !== p.idx && strength(p) + add > strength(o)) ? B.knight : add * 0.7;
    v += (d.tp || 0) * 0.5;
  }
  if (d.hp) v += (S.mill !== p.idx && (hasCity(p) || botFuture(p, { color: 'red' })) && tradePts(p) + d.hp > tradePts(o)) ? 4 : d.hp * 0.7;
  if (d.hand) v += B.hand;
  if (d.boost) v += regionsOf(p).some(r => r.res === d.boost) ? B.boost : 0.3;
  if (d.fleet) v += regionsOf(p).some(r => r.res === d.fleet) ? 1.5 : 0.5;
  if (d.protect) v += 1.2;
  if (key === 'g_schmiede') v += knights(p).length * 0.8 + (S.knight !== p.idx && strength(p) + knights(p).length > strength(o) ? 4 : 0);
  if (key === 'r_werft') v += fleets(p).length * 0.7;
  if (d.kind === 'central') return legalSites(p, key).length ? (close ? B.vpWClose : B.vpW) * 2 : (hasFx(p, 'r_muenster') || hasFx(p, 'r_rat') ? 2.5 : 1);
  if (!condOk(p, d)) v -= 2.5;
  if (d.sacredDisc) v += 1.2 + p.hand.filter(c => SACRED.includes(c.key)).length * 0.6 + (piOn() && !hasCard(p, 'r_muenster') ? 0.4 : 0);
  if (d.order) v += 1.1 + knights(p).filter(x => (CARDS[x.card.key].cost || '').length > 3).length * 0.6;
  if (d.tithe) v += 1.6;
  if (d.bishop) v += 0.8;
  if (d.foreign && !d.outpost) v += knights(o).length * 0.8 + (S.knight === o.idx ? 1.5 : 0);
  if (d.roadX) v += strength(o) <= 6 ? 2.4 : 0.2;
  if (d.post) v += 1.4;
  if (d.robberKeep) v += strength(o) <= 3 ? 2 : 0.2;
  if (d.tavern) v += 2;
  if (d.fleetDisc) v += 1.4 + p.hand.filter(c => ['fleet', 'ship'].includes(CARDS[c.key].sub)).length * 0.8;
  if (d.hpMake) v += 1.8;
  if (d.stash) v += 1.3;
  if (d.bazaar) v += 0.8;
  if (d.bigTourney) v += 1 + knights(p).length * 0.4;
  if (d.hanseLeague) v += fleets(opp(p.idx)).length * 0.8;
  if (d.lighthouse) v += fleets(p).length * 0.8;
  if (d.richard) v += 0.8;
  if (key === 'r_uni') v += 1.6 + p.hand.filter(c => CARDS[c.key].cond === 'uni').length * 0.8;
  if (d.crane) v += 0.6 + p.hand.filter(c => CARDS[c.key].color === 'red' && (CARDS[c.key].cost || '').length > 4).length * 0.8;
  if (d.fireGuard) v += boardCards(p).filter(x => CARDS[x.card.key].kind === 'building').length * 0.15 + (opp(p.idx).hand.length ? 0.4 : 0);
  if (d.envoy) v += 1.2; // belegt einen Bauplatz in der gegnerischen Stadt
  if (d.freeSearch) v += 2.2;
  if (d.goldHp) { const g = have(p, 'gold') + 1; v += (S.mill !== p.idx && tradePts(p) + g > tradePts(o)) ? 4 : g * 0.6; }
  if (d.cathedral) v += 0.6 + (knights(p).length + fleets(p).length + cannons(p).length) * 0.3;
  if (d.spyWall) v += 0.8;
  if (d.stars) v -= d.stars * 0.4;
  if (key === 'r_brunnen' && kwOn()) v += 1.2 + p.hand.filter(c => CARDS[c.key].cond === 'brunnen' || CARDS[c.key].art === 'r_brunnen').length * 0.6;
  if (d.patron) v += 2.2 + (hasCard(p, 'r_brunnen') ? 0 : 0.8) + p.hand.filter(c => CARDS[c.key].art).length * 0.5;
  if (d.hospital) v += 2;
  if (d.statue) v += statueUnits(o).length ? 2.5 : 0.5;
  if (d.commons) v += 1.2;
  if (d.school) v += 1.6;
  if (d.chapel) v += vp(p) <= vp(o) ? 1.8 : 0.9;
  if (key === 'k_osmund') v += stars(p) * 0.5;
  if (d.lancer) v += 0.8;
  if (d.fair) v += 1.2;
  if (d.stage) v += 1.4;
  if (d.tpDie) v += 0.6;
  if (d.outpost) v += tradePts(o) <= 6 ? 2.2 : 0.2;
  if (d.wine) v += 1;
  if (d.sven) v += 1;
  if (d.jester) v += 1.6;
  if (d.treasure) v += 2;
  if (d.flagship) v += fleets(p).length * 0.5;
  if (d.store) v += 1.6;
  if (d.goods) v += 1.6 + (d.goods === 'erz' ? p.hand.filter(c => CARDS[c.key].sub === 'knight').length * 0.5 : 0);
  if (d.sell) v += 1.8 + p.hand.filter(c => CARDS[c.key].kind === 'action').length * 0.3;
  if (d.guild) v += 1;
  if (d.scribe) v += 2.6;
  if (d.triumph) v += 2.2 + units(p).length * 0.3;
  if (d.boostAll) v += 2;
  if (d.brew) v += (S.mill !== p.idx && hasCity(p) && tradePts(p) + 2 > tradePts(o)) ? 4 : 1.5;
  if (d.secret) v += circleCands(p).length ? 1.6 : 0;
  if (d.court) v += 0.8;
  if (d.republic) v += 1.5;
  if (d.redraw) v += 1.5;
  if (piOn() && (key === 'r_muenster' || key === 'r_rat')) v += 1.2; // schaltet Set-Karten frei
  if (d.knightDisc) v += 0.8 + p.hand.filter(c => CARDS[c.key].sub === 'knight').length * 1.2;
  if (d.tpKnight) v += 0.4 + knights(p).length * 0.6;
  if (d.yearGold) v += d.yearGold * 0.5;
  if (d.spyGuard) v += 0.6;
  if (d.privateer) v += fleets(o).length ? 2.5 : 0.4;
  if (d.adjTrade) v += 1;
  if (d.bank) v += S.mill === p.idx ? 0.8 : 0.3;
  if (d.palace) v += 0.6;
  if (d.spGrain) { const g = regionsOf(p).filter(r => r.res === 'getreide').reduce((a, r) => a + r.amt, 0); v += (S.knight !== p.idx && strength(p) + Math.min(3, g) > strength(o)) ? B.knight * 0.8 : Math.min(3, g) * 0.6; }
  if (d.harborX2) { const add = boardCards(p).filter(x => ['r_markt', 'r_hof', 'r_gilde'].includes(x.card.key)).reduce((a, x) => a + (CARDS[x.card.key].hp || 0), 0); v += (S.mill !== p.idx && add && tradePts(p) + add > tradePts(o)) ? 4 : add * 0.7; }
  if (key === 'r_praege') v += regionsOf(p).some(r => r.res === 'gold') ? 1.5 : 0.5;
  if (key === 'r_rat') v += 1.2;
  if (key === 'r_bad' || key === 'r_brunnen' || key === 'r_muenster') v += 0.8;
  v -= (d.cost || '').length * 0.2;
  if (!sites) v *= 0.6;
  return Math.max(0.2, v);
}
function botGoals(p) {
  const g = [], o = opp(p.idx);
  const lvl1 = p.cols.some(c => c.k === 'S' && c.level === 1);
  const B = BP();
  if (lvl1 && S.supply.city > 0) g.push({ what: 'city', cost: COST.city, val: B.city });
  const roadEnd = ['L', 'R'].some(s => p.cols[endIdx(p, s)].road);
  if (S.supply.settlement > 0 && S.regionStack.length >= 2) {
    if (roadEnd) g.push({ what: 'settlement', cost: COST.settlement, val: B.settle });
    else if (S.supply.road > 0) g.push({ what: 'road', cost: COST.road, val: B.road });
  }
  for (const c of [...p.hand, ...openPlaceable(p)]) { const d = CARDS[c.key]; if (d.kind === 'action' || !legalSites(p, c.key).length || !condOk(p, d)) continue; g.push({ what: 'card', uid: c.uid, cost: effCost(p, c.key), val: cardValue(p, c.key) * B.cardMult }); }
  const miss = cost => Object.entries(cost).reduce((a, [r, n]) => a + Math.max(0, n - have(p, r)), 0);
  g.forEach(x => { x.miss = miss(x.cost); x.score = x.val - B.miss * x.miss; });
  g.sort((a, b) => b.score - a.score);
  return g;
}
function botNeed(p) { const g = botGoals(p)[0]; return g ? g.cost : {}; }
function surplus(p, r, need) { return have(p, r) - (need[r] || 0); }
function robberRisk(p) { const prot = protectedIds(p); return regionsOf(p).filter(r => !prot.has(r.id)).reduce((a, r) => a + r.amt, 0) > 7; }
function siteScore(p, key, st) {
  const d = CARDS[key], regs = siteRegions(p, st.col, st.site);
  if (d.boost) return regs.filter(r => r.res === d.boost).length * 3 + (st.site === 't1' || st.site === 'b1' ? 0 : -5);
  if (d.protect) return regs.reduce((a, r) => a + r.amt, 0);
  return (st.site === 't2' || st.site === 'b2') ? 2 : 0; // innere Plätze für Ertragskarten freihalten
}
const STACK_SEARCH = ['rat', 'auge', 'archiv']; // hier sieht man den Stapel nach der Wahl durch
function shownTop(i) { const c = S.stacks[i][0]; return c && S.reveal && S.reveal[i] === c.uid ? c : null; } // für beide offen liegende oberste Karte
function botMove(pi) {
  if (!SIM && botStuck(pi)) return { type: 'endActions' };
  if (S.difficulty === 'master' && !SIM) return masterMove(pi);
  const lm = legalMoves(pi), p = P(pi), o = opp(pi);
  if (botMem.turn !== S.turn) { botMem.turn = S.turn; botMem.trades = 0; botMem.asked = []; }
  if (mwOn() && !(lm.multi && S.prompts[0].kind !== 'scout')) { const a = msPolicy(pi, lm.moves); if (a) return a; }
  const need = botNeed(p);
  const keyOf = (owner, uid) => { const c = owner.hand.find(x => x.uid === uid) || (S.prompts[0] && S.prompts[0].stack !== undefined && S.stacks[S.prompts[0].stack].find(x => x.uid === uid)); return c && c.key; };
  if (lm.multi) {
    const pr = lm.prompt;
    let mv = [...lm.moves];
    if (pr.kind === 'scout') { // beste geordnete Kombination [oben, unten]: gleiche Landschaften nebeneinander
      let bestPair = [0, 1], bv = -1;
      for (let i = 0; i < S.regionStack.length; i++) for (let j = 0; j < S.regionStack.length; j++) if (i !== j) {
        const v = regionFit(p, pr.side, S.regionStack[i][0], S.regionStack[j][0]); if (v > bv) { bv = v; bestPair = [i, j]; }
      }
      return { type: 'answer', value: bestPair.slice(0, lm.multi) };
    } else if (pr.kind === 'probe') mv.sort((a, b) => cardValue(o, keyOf(o, b.v)) - cardValue(o, keyOf(o, a.v)));
    else { const st = S.stacks[pr.stack]; const k = u => st.find(c => c.uid === u).key; mv.sort((a, b) => cardValue(p, k(b.v)) - cardValue(p, k(a.v))); }
    return { type: 'answer', value: mv.slice(0, lm.multi).map(m => m.v) };
  }
  const mv = lm.moves; if (!mv.length) return null;
  const f = fn => { const m = mv.find(fn); return m && m.a; };
  const best = (list, score) => list.length ? list.reduce((a, b) => score(b) > score(a) ? b : a).a : null;
  if (S.prompts.length) {
    const pr = S.prompts[0], val = m => m.a.value;
    { const z = zdBotPrompt(pi, pr, mv); if (z) return z; }
    switch (pr.kind) {
      case 'gain': { const xs = mv.filter(m => val(m) !== 'stop'); return best(xs, m => -surplus(p, val(m), need) * 2 - ((val(m) === 'erz' || val(m) === 'wolle') && totalRes(p) >= 7 ? 3 : 0) - (val(m) === 'gold' ? 1 : 0)) || mv[0].a; }
      case 'steal': { const xs = mv.filter(m => val(m) !== 'stop'); return best(xs, m => -surplus(p, val(m), need) * 2 + have(o, val(m)) * 0.3) || mv[0].a; }
      case 'pay': case 'give': return best(mv, m => surplus(p, val(m), need) + (val(m) === 'gold' ? 0.5 : 0));
      case 'number': return best(mv, m => { const n = val(m); const sc = q => regionsOf(q).filter(r => r.num === n && r.amt < 3).reduce((a, r) => a + (boosted(q, r) ? 2 : 1), 0); return sc(p) - sc(o) * 0.6; });
      case 'refill': {
        { const pat = mv.find(m => val(m).how === 'patron'); if (pat && stars(p) < starCap(p) && have(p, 'gold') >= 2) return pat.a; }
        const draws = mv.filter(m => val(m).how === 'draw'), searches = mv.filter(m => val(m).how === 'search');
        const spare = RK.reduce((a, r) => a + Math.max(0, surplus(p, r, need)), 0);
        const want = searches.length && (spare >= searchCost(p) + BP().searchSpare || (vp(p) >= winVP() - 2 && totalRes(p) >= searchCost(p)));
        const pool = want ? searches : draws.length ? draws : mv;
        return best(pool, m => S.stacks[val(m).stack].length);
      }
      case 'search': case 'builderTake': case 'spy': { const src = pr.kind === 'spy' ? o.hand : S.stacks[pr.stack]; return best(mv, m => cardValue(p, src.find(c => c.uid === val(m)).key)); }
      case 'discard': return best(mv, m => -cardValue(p, p.hand.find(c => c.uid === val(m).uid).key) - val(m).stack * 0.01);
      case 'pickOpp': return best(mv, m => { const f = findAny(pi, val(m)); if (!f) return 0; const c = f.col.sites[f.site], ow = c.guest !== undefined ? P(c.guest) : f.host; const v = cardValue(ow, c.key) + (CARDS[c.key].vp || 0) * 3 + (c.lvl || 0) * 3; return ow === p ? -v : v; });
      case 'sigis': return f(m => val(m) === 'play') || mv[0].a;
      case 'wagonType': return mv[0].a;
      case 'goldFill': return best(mv, m => { const r = regionsOf(p).find(q => q.id === val(m)); return 3 - r.amt; });
      case 'starUse': return f(m => val(m) === (pr.why === 'gold' ? (stars(p) >= 2 || RK.some(r => (need[r] || 0) > have(p, r)) ? 'yes' : 'no') : 'yes')) || mv[0].a;
      case 'stage': return best(mv, m => surplus(p, regionsOf(p).find(q => q.id === val(m)).res, need));
      case 'courage': return (vp(o) - vp(p) >= 2 && f(m => val(m) === 'cards')) || mv[0].a;
      case 'tjost': return best(mv, m => { const f = findAny(pi, val(m)); return f ? (CARDS[f.col.sites[f.site].key].tp || 0) * (pr.step === 1 ? 1 : -1) : 0; });
      case 'growth': return mv[0].a;
      case 'fillRes': return best(mv, m => { const r = regionsOf(p).find(q => q.id === val(m)); return 3 - r.amt; });
      case 'landReform': { const bp = bestLandSwap(p); const want = bp ? (pr.step === 1 ? bp[0] : bp[1]) : null; return f(m => val(m) === want) || mv[0].a; }
      case 'monopoly': return best(mv, m => Math.min(3, have(o, val(m))) + ((need[val(m)] || 0) > have(p, val(m)) ? 2 : 0));
      case 'pawn': return best(mv, m => -cardValue(p, boardCards(p).find(b => b.card.uid === val(m)).card.key));
      case 'pawnKeep': return best(mv, m => -surplus(p, val(m), need));
      case 'triumphOr': return f(m => val(m) === 'arch') || mv[0].a;
      case 'voyage': return best(mv, m => Math.min(3, 3 * regionsOf(p).filter(r => r.res === val(m)).length - have(p, val(m))) + ((need[val(m)] || 0) > have(p, val(m)) ? 2 : 0));
      case 'helpRegion': { const regs = helpTargets(p); return best(mv, m => { const r = regs.find(q => q.id === val(m)); return 3 - r.amt + ((need[r.res] || 0) > have(p, r.res) ? 1 : 0); }); }
      case 'dogma': return best(mv, m => { const x = boardCards(o).find(b => b.card.uid === val(m)); return (CARDS[x.card.key].vp || 0) * 3 + cardValue(o, x.card.key); });
      case 'defend': return f(m => val(m) === 'play') || mv[0].a;
      case 'useScout': return f(m => val(m) === 'yes') || mv[0].a;
      case 'builderStack': { const worst = Math.min(...p.hand.map(c => cardValue(p, c.key))); return worst < 1.5 ? (mv.find(m => val(m) !== 'skip') || mv[0]).a : f(m => val(m) === 'skip'); }
      case 'offer': {
        if (vp(o) >= winVP() - 1) return f(m => val(m) === 'no');
        if (BP().guard) { const dl = {}; for (const [r, n] of Object.entries(pr.get)) dl[r] = (dl[r] || 0) + n; for (const [r, n] of Object.entries(pr.give)) dl[r] = (dl[r] || 0) - n; if (oppGainsBuild(o, dl)) return f(m => val(m) === 'no'); }
        const getR = Object.entries(pr.give), giveR = Object.entries(pr.get); // pr.give: das bekomme ich
        { // Vorteilhafte Angebote (z. B. 2 für 1, 3 für 2): fast immer annehmen – außer der Tausch wäre spielentscheidend
          const nGet = getR.reduce((a, [, n]) => a + n, 0), nGive = giveR.reduce((a, [, n]) => a + n, 0);
          if (nGet > nGive && canAfford(p, pr.get) && getR.every(([r]) => canGain(p, r))) {
            const dl = {}; for (const [r, n] of Object.entries(pr.get)) dl[r] = (dl[r] || 0) + n; for (const [r, n] of Object.entries(pr.give)) dl[r] = (dl[r] || 0) - n;
            const decisive = vp(o) >= winVP() - 2 && oppGainsBuild(o, dl);
            if (!decisive) return f(m => val(m) === 'yes');
          }
        }
        const gain = getR.reduce((a, [r, n]) => a + Math.min(n, Math.max(0, (need[r] || 0) - have(p, r))) * 2 + n * 0.3, 0);
        const loss = giveR.reduce((a, [r, n]) => a + (surplus(p, r, need) >= n ? n * 0.4 : n * 2.5), 0);
        return f(m => val(m) === (gain > loss + BP().accept ? 'yes' : 'no'));
      }
      case 'regionOrder': { const [r0, r1] = pr.regs.map(r => r[0]); return regionFit(p, pr.side, r0, r1) >= regionFit(p, pr.side, r1, r0) ? mv[0].a : mv[1].a; }
      case 'circle': return best(mv, m => { const f = findUid(o, val(m)); const k = f && f.col.sites[f.site].key; return k === 'r_buecher' ? 3 : k === 'r_rat' ? 2 : 1; });
      case 'banPick': return best(mv, m => val(m) === 'd' ? 1 : S.stacks[val(m)].length);
      // Fair bleiben: verdeckte Karten nie bewerten (gilt auch für den Tipp). Bekannt sind nur Stapelhöhe und offen liegende oberste Karten.
      case 'startStack': return mv[Math.floor(Math.random() * mv.length)].a;
      case 'stackPick': {
        const sc = m => { if (STACK_SEARCH.includes(pr.purpose)) return S.stacks[val(m)].length; const c = shownTop(val(m)); return c ? cardValue(p, c.key) : 1.8; };
        const top = Math.max(...mv.map(sc)), eq = mv.filter(m => sc(m) === top);
        return eq[Math.floor(Math.random() * eq.length)].a;
      }
      case 'envoy': return best(mv, m => { const k = S.discard.find(c => c.uid === val(m)).key; return cardValue(p, k) - (pr.only === 'quiet' && (CARDS[k].art || k === 'a_armen') ? 10 : 0); });
      case 'medicus': return f(m => val(m) === 'play') || mv[0].a;
      case 'redraw': { const c = p.hand.find(x => x.uid === pr.uid); return f(m => val(m) === (c && cardValue(p, c.key) < 1.6 ? 'back' : 'keep')) || mv[0].a; }
      case 'pickRegion': {
        const own = pr.step === 1 ? p : o, regs = borderRegions(own);
        const sc = r => r.amt + (boosted(own, r) ? 3 : 0) + ((need[r.res] || 0) > 0 ? 1.5 : 0);
        return best(mv, m => { const r = regs.find(q => q.id === val(m)); return pr.step === 1 ? -sc(r) : sc(r); });
      }
      case 'palace': { const pool = mv.filter(m => val(m) !== 'res'); const top = best(pool, m => cardValue(p, S.discard.find(c => c.uid === val(m)).key)); return top && cardValue(p, S.discard.find(c => c.uid === top.value).key) > 2.6 ? top : f(m => val(m) === 'res'); }
      default: return mv[0].a;
    }
  }
  if (S.phase === 'roll') return f(m => m.a.type === 'play') || f(m => m.a.type === 'spell') || f(m => m.a.type === 'roll');
  if (S.phase === 'exchange') {
    const ex = mv.filter(m => m.a.type === 'exchange');
    if (ex.length) {
      const close = vp(p) >= winVP() - BP().closeM;
      const vals = p.hand.map(c => ({ c, v: cardValue(p, c.key) }));
      const worst = vals.reduce((a, b) => b.v < a.v ? b : a, vals[0]);
      const hasVPcard = p.hand.some(c => (CARDS[c.key].vp || 0) > 0 && legalSites(p, c.key).length);
      if (worst && (worst.v < BP().exch || (close && !hasVPcard && worst.v < BP().exchClose))) {
        const mine = ex.filter(m => m.a.uid === worst.c.uid);
        const spare = RK.reduce((a, r) => a + Math.max(0, surplus(p, r, need)), 0);
        const srch = mine.filter(m => m.a.how === 'search');
        const pool = srch.length && (spare >= searchCost(p) || close) ? srch : mine.filter(m => m.a.how === 'draw');
        const pick = best(pool, m => S.stacks[m.a.from].length); if (pick) return pick;
      }
    }
    return f(m => m.a.type === 'endTurn');
  }
  // Aktionsphase
  { const z = zdBotAction(pi, mv); if (z) return z; }
  const plays = mv.filter(m => m.a.type === 'play').filter(m => { const k = p.hand.find(c => c.uid === m.a.uid).key; if (k === 'a_landref') return !!bestLandSwap(p); if (CARDS[k].art || k === 'a_armen') return starCap(p) - stars(p) >= Math.min(2, k === 'a_armen' ? 2 : artStars(p, k)) || stars(p) === 0; if (CARDS[k].fillRes) return fillTargets(p, CARDS[k].fillRes).some(r => r.amt <= 1); if (k !== 'a_fuhr') return true; const g = botGoals(p)[0]; return g && g.miss > 0 && g.miss <= 2; });
  if (plays.length) return plays[0].a;
  { const h = f(m => m.a.type === 'hospital' && m.a.op === 'gain'); if (h) return h; const sm = f(m => m.a.type === 'stageMove'); if (sm) return sm;
    const g0 = botGoals(p)[0], sb = mv.find(m => m.a.type === 'build' && m.a.star && g0 && g0.what === m.a.what); if (sb) return sb.a; const sc = f(m => m.a.type === 'starCard'); if (sc && S.discard.some(c => { const d = CARDS[c.key]; return d && d.kind === 'action' && !isAttackAct(d) && !d.art && c.key !== 'a_armen'; })) return sc; }
  const scr = f(m => m.a.type === 'scribe' && S.stacks[m.a.stack].length > 2); if (scr) return scr;
  { const g0 = botGoals(p)[0];
    const dyeM = mv.find(m => m.a.type === 'dye' && m.a.op === 'make' && S.mill !== pi && surplus(p, CARDS[boardCards(p).find(b => b.card.uid === m.a.uid).card.key].hpMake, need) >= 2); if (dyeM) return dyeM.a;
    const dyeC = mv.find(m => m.a.type === 'dye' && m.a.op === 'claim' && g0 && g0.miss > 0 && !(S.mill === pi && tradePts(p) - 1 <= tradePts(o))); if (dyeC) return dyeC.a;
    const red = f(m => m.a.type === 'redeem' && (!g0 || g0.miss > 0 ? false : true)); if (red) return red;
    const ri = f(m => m.a.type === 'richard'); if (ri && have(p, 'gold') >= 2) return ri;
    const tv = f(m => m.a.type === 'tavern'); if (tv && have(p, 'gold') >= 2 && surplus(p, 'gold', need) >= 1) return tv;
    const st = mv.find(m => m.a.type === 'stash' && robberRisk(p) && (m.a.res === 'erz' || m.a.res === 'wolle') && surplus(p, m.a.res, need) >= 1 && botMem.stashT !== S.turn); if (st) { botMem.stashed = (botMem.stashed || 0) + 1; if (botMem.stashed >= 2) { botMem.stashT = S.turn; botMem.stashed = 0; } return st.a; }
    const us = mv.find(m => m.a.type === 'unstash' && botMem.stashT !== S.turn && (() => { const c = boardCards(p).find(b => b.card.uid === m.a.uid).card; return g0 && g0.miss > 0 && (need[c.stash.res] || 0) > have(p, c.stash.res) && g0.miss <= c.stash.n; })()); if (us) { botMem.stashT = S.turn; return us.a; }
    const pst = mv.find(m => m.a.type === 'post' && (() => { const c = p.cols[boardCards(p).find(b => b.card.uid === m.a.uid).col]; const [fr, to] = m.a.dir === 'down' ? [c.top, c.bot] : [c.bot, c.top]; return (need[to.res] || 0) > have(p, to.res) && surplus(p, fr.res, need) >= 1; })()); if (pst) return pst.a;
    const bz = mv.find(m => m.a.type === 'bazaar' && surplus(p, m.a.give, need) >= 1 && g0 && g0.miss > 0); if (bz) return bz.a; }
  { const g0 = botGoals(p)[0];
    const sell = mv.filter(m => m.a.type === 'sell' && cardValue(p, p.hand.find(c => c.uid === m.a.uid).key) < 1.8); if (sell.length && g0 && g0.miss > 0) return sell[0].a;
    const cl = mv.filter(m => m.a.type === 'cloth' && surplus(p, m.a.give, need) >= 2); if (cl.length && g0 && g0.miss > 0) return cl[0].a;
    const sv = f(m => m.a.type === 'sven'); if (sv && ((g0 && g0.miss > 0) || have(p, 'gold') >= 2) && S.knight !== pi) return sv; }
  const unb = mv.filter(m => m.a.type === 'unban'); if (unb.length && !SI().some(i => stackOpen(pi, i) && S.stacks[i].length)) return unb[0].a;
  const rot = mv.find(m => m.a.type === 'rotate');
  if (rot) { const x = boardCards(p).find(b => b.card.uid === rot.a.uid), sN = strength(p), tN = tradePts(p);
    const want = x.card.rot ? (S.mill !== pi && hasCity(p) && tN + 2 > tradePts(o) && !(S.knight === pi && sN - 3 <= strength(o))) : (S.knight !== pi && sN + 3 > strength(o) && !(S.mill === pi && tN - 2 <= tradePts(o)));
    if (want) return rot.a; }
  const city = f(m => m.a.type === 'build' && m.a.what === 'city'); if (city) return city;
  const sett = f(m => m.a.type === 'build' && m.a.what === 'settlement'); if (sett) return sett;
  const places = mv.filter(m => m.a.type === 'place');
  if (places.length) {
    const kOf = u => (p.hand.find(c => c.uid === u) || (S.open || []).find(c => c.uid === u)).key;
    const pick = places.reduce((a, b) => { const va = cardValue(p, kOf(a.a.uid)) + siteScore(p, kOf(a.a.uid), a.a) * 0.1, vb = cardValue(p, kOf(b.a.uid)) + siteScore(p, kOf(b.a.uid), b.a) * 0.1; return vb > va ? b : a; });
    const key = kOf(pick.a.uid);
    // Ertragskarte nicht auf einen Platz ohne passende Landschaft stellen, wenn noch etwas Besseres frei werden kann
    if (cardValue(p, key) >= 1) return pick.a;
  }
  const goals = botGoals(p);
  if (goals[0] && goals[0].what === 'road') { const r = f(m => m.a.type === 'build' && m.a.what === 'road'); if (r) return r; }
  // gezielt tauschen
  if (botMem.trades < BP().trades) {
    const trades = mv.filter(m => m.a.type === 'trade');
    const g = goals[0];
    if (g && g.miss > 0) {
      const ok = trades.filter(m => (need[m.a.get] || 0) > have(p, m.a.get) && surplus(p, m.a.give, need) >= tradeRate(p, m.a.give));
      const t = best(ok, m => surplus(p, m.a.give, need) - tradeRate(p, m.a.give) + (m.a.give === 'erz' || m.a.give === 'wolle' ? 0.5 : 0));
      if (t) { botMem.trades++; return t; }
    }
    if (robberRisk(p) && (have(p, 'erz') || have(p, 'wolle'))) {
      const ok = trades.filter(m => (m.a.give === 'erz' || m.a.give === 'wolle') && m.a.get !== 'erz' && m.a.get !== 'wolle' && surplus(p, m.a.give, need) >= tradeRate(p, m.a.give));
      const t = best(ok, m => -have(p, m.a.get)); if (t) { botMem.trades++; return t; }
    }
  }
  const g = goals[0];
  if (g && g.miss > 0) {
    const offers = mv.filter(m => m.a.type === 'offer').filter(m => { const [gv] = Object.keys(m.a.give), [gt] = Object.keys(m.a.get); if (!((need[gt] || 0) > have(p, gt) && surplus(p, gv, need) >= 1 && m.a.give[gv] === 1 && m.a.get[gt] === 1)) return false; if (BP().guard) { const dl = { [gv]: 1 }; dl[gt] = (dl[gt] || 0) - 1; if (oppGainsBuild(o, dl)) return false; } return true; });
    const fresh = offers.filter(m => !botMem.asked.includes(Object.keys(m.a.get)[0])); // nach einer Ablehnung nicht erneut nach demselben Rohstoff fragen
    if (fresh.length && vp(p) < winVP() - 1) { const pick = best(fresh, m => surplus(p, Object.keys(m.a.give)[0], need)); botMem.asked.push(Object.keys(pick.get)[0]); return pick; }
  }
  return f(m => m.a.type === 'endActions') || mv[0].a;
}
if (typeof module !== 'undefined') Object.assign(module.exports, { legalMoves, botMove, validAnswer });

