// ---------- Legalität ----------
// Bot: Wie gut passen zwei neue Landschaften (oben/unten) an das Ende des Fürstentums?
// Gleiche Sorte in derselben Reihe wie die Nachbarlandschaft = ein Ausbau (Sägewerk, Mühle …) verdoppelt beide.
function regionFit(p, side, top, bot) {
  const nb = p.cols[endIdx(p, side)], own = new Set(regionsOf(p).map(r => r.res));
  let v = 0;
  if (nb && nb.k === 'R') { if (nb.top.res === top) v += 3; if (nb.bot.res === bot) v += 3; }
  if (!own.has(top)) v += 1; if (!own.has(bot) && bot !== top) v += 1;
  if (top === 'gold' || bot === 'gold') v += 0.2;
  return v;
}
function endIdx(p, side) { return side === 'L' ? 0 : p.cols.length - 1; }
function starCost(p, cost, star) { if (!star) return cost; const c = { ...cost }; const ks = Object.keys(c).sort((a, b) => (have(p, a) - c[a]) - (have(p, b) - c[b])); if (ks.length && --c[ks[0]] === 0) delete c[ks[0]]; return c; } // 2 Sterne: 1 beliebiger Rohstoff weniger
function canRoad(p, side, star) { return !p.cols[endIdx(p, side)].road && S.supply.road > 0 && (!star || stars(p) >= 2) && canAfford(p, starCost(p, COST.road, star)); }
function canSettlement(p, side, star) { return p.cols[endIdx(p, side)].road && S.supply.settlement > 0 && S.regionStack.length >= 2 && (!star || stars(p) >= 2) && canAfford(p, starCost(p, COST.settlement, star)); }
function canCity(p, col) { const c = p.cols[col]; return c && c.k === 'S' && c.level === 1 && !c.citadel && S.supply.city > 0 && canAfford(p, COST.city); }
function legalSites(p, key) {
  const d = CARDS[key], out = [];
  if (d.kind === 'central') { // Metropole: auf eine eigene Stadt mit Kirche oder Rathaus (oder Geheimbund), 1 pro Fürstentum
    if (p.cols.some(c => c.metro)) return out;
    p.cols.forEach((c, i) => { if (c.k === 'S' && c.level === 2 && SITES.some(s => c.sites[s] && ((['r_muenster', 'r_rat'].includes(c.sites[s].key) && live({ card: c.sites[s] })) || (CARDS[c.sites[s].key].secret && circleTarget(p) && ['r_muenster', 'r_rat'].includes(circleTarget(p)))))) out.push({ col: i, site: 'metro' }); });
    return out;
  }
  if (d.kind === 'citadel') { p.cols.forEach((c, i) => { if (c.k === 'S' && c.level === 1 && !c.citadel && !isCit(p.cols[i - 2]) && !isCit(p.cols[i + 2])) out.push({ col: i, site: 'cit' }); }); return out; }
  if (d.wizard) { p.cols.forEach((c, i) => { if (c.k !== 'R' || isMetroCol(p, i) || !(isCit(p.cols[i - 1]) || isCit(p.cols[i + 1]))) return; const ok = r => d.landOn === 'any' || r.res === d.landOn; if (ok(c.top) && !(c.sites && c.sites.mt)) out.push({ col: i, site: 'mt' }); if (ok(c.bot) && !(c.sites && c.sites.mb)) out.push({ col: i, site: 'mb' }); }); return out; }
  if (openKeys().includes(key) && hasKey(p, key)) return out; // je 1 Kirche, Rathaus, Hafen, Triumphbogen pro Spieler
  if (d.kind === 'landx') { // Landschaftsausbau: über/unter eine passende Landschaft (nicht auf Metropolenplätze)
    p.cols.forEach((c, i) => { if (c.k !== 'R' || isMetroCol(p, i)) return; if (c.top.res === d.landOn && !(c.sites && c.sites.mt)) out.push({ col: i, site: 'mt' }); if (c.bot.res === d.landOn && !(c.sites && c.sites.mb)) out.push({ col: i, site: 'mb' }); });
    return out;
  }
  if (d.ownRoad) { p.cols.forEach((c, i) => { if (c.k === 'R' && c.road && !(c.sites && c.sites.rd)) out.push({ col: i, site: 'rd' }); }); return out; }
  if (d.robberKeep && strength(opp(p.idx)) > 3) return out;
  if (d.roadX) { const o = opp(p.idx); o.cols.forEach((c, i) => { if (c.k === 'R' && c.road && !(c.sites && c.sites.rd)) out.push({ col: i, site: 'rd', on: o.idx }); }); return out; }
  if (d.foreign) { const o = opp(p.idx); legalSitesOn(o, d).filter(x => !d.outpost || siteRegions(o, x.col, x.site).length).forEach(x => out.push({ ...x, on: o.idx })); return out; }
  if (d.kind === 'unit') p.cols.forEach((c, i) => { if (isMetroCol(p, i)) for (const s of MSITES) if (!(c.sites && c.sites[s])) out.push({ col: i, site: s }); });
  return out.concat(legalSitesOn(p, d));
}
function legalSitesOn(p, d) {
  const out = [];
  p.cols.forEach((c, i) => {
    if (c.k !== 'S') return;
    if (d.color === 'red' && c.level !== 2) return;
    if (d.color === 'purple' && !c.citadel) return; // lila Karten nur auf Zitadellen
    for (const s of SITES) { if ((s === 't2' || s === 'b2') && c.level !== 2) continue; if (s === 't2' && !c.sites.t1) continue; if (s === 'b2' && !c.sites.b1) continue; /* außen erst, wenn innen belegt */ if (!c.sites[s]) out.push({ col: i, site: s }); }
  });
  return out;
}
function canPlace(p, c) { const d = CARDS[c.key]; return d.kind !== 'action' && !c.fresh && S.phase === 'action' && condOk(p, d) && stars(p) >= (d.stars || 0) && canAfford(p, effCost(p, c.key)) && canMagic(p, d) && legalSites(p, c.key).length > 0 && (!d.secret || circleCands(p).length > 0); }
function circleCands(p) { return boardCards(opp(p.idx)).filter(x => ['r_muenster', 'r_rat', 'r_buecher'].includes(x.card.key)); }
function openPlaceable(p) { return (S.open || []).filter(c => canPlace(p, c)); }
function canPlayAction(p, c) {
  const d = CARDS[c.key];
  if (d.kind !== 'action' || c.fresh || !actionsAllowed() || S.prompts.length) return false;
  if (isAttackAct(d) && stoneOn()) return false; // Stein der Weisen
  if (d.set === 'zd' && (S.phase !== 'action' || !condOk(p, d) || !canMagic(p, d) || !playableZd(p, c))) return false;
  if (stuetzOn(p) && (S.actN || 0) >= 1 && have(p, 'gold') < 1) return false; // Barbarenstützpunkt: jede weitere Aktion kostet 1 Gold
  if (c.key === 'a_stern') return S.phase === 'roll' && S.forced === null;
  if (S.phase !== 'action' || d.defend || d.timing === 'settlement') return false;
  const o = opp(p.idx);
  if (c.key === 'a_raubritter') return hitKnights(o).length > 0;
  if (!condOk(p, d)) return false;
  if (c.key === 'a_hofdame') return hireable(o, 'a_hofdame').length > 0;
  if (c.key === 'a_bann') return banTargets(p).length > 0;
  if (c.key === 'a_bestech') return have(p, 'gold') >= 3 && hireable(o, 'a_bestech').length > 0 && freeKnightSite(p) !== null;
  if (c.key === 'a_hochzeit') return have(o, 'gold') > 0 && goldRoom(p) > 0;
  if (c.key === 'a_kanzler') return SI().some(i => stackOpen(p.idx, i) && S.stacks[i].length);
  if (c.key === 'a_rat') return p.hand.length >= 2 && SI().some(i => stackOpen(p.idx, i) && S.stacks[i].length);
  if (c.key === 'a_archiv') return SI().some(i => stackOpen(p.idx, i) && S.stacks[i].length > 1);
  if (c.key === 'a_gesandt') return discardOpen(p.idx) && S.discard.some(x => CARDS[x.key]);
  if (d.medic) return false; // wird nur beim Ereignis Seuche gespielt
  if (c.key === 'a_gewuerz') return S.mill === p.idx && totalRes(o) > 0;
  if (c.key === 'a_grenz') return S.knight === p.idx && borderRegions(p).length > 0 && borderRegions(o).length > 0;
  if (c.key === 'a_brand') return brandTargets(p, o).length > 0;
  if (c.key === 'a_altwiss') return discardOpen(p.idx) && S.discard.some(x => CARDS[x.key] && !['building', 'landx'].includes(CARDS[x.key].kind));
  if (c.key === 'a_sigis') return discardOpen(p.idx) && S.discard.some(x => CARDS[x.key] && CARDS[x.key].sub === 'fleet');
  if (c.key === 'a_anton') return have(p, 'gold') >= 1;
  if (c.key === 'a_feldzug') return units(p).filter(x => ['fleet', 'ship'].includes(CARDS[x.card.key].sub)).length >= 1 && knights(p).length >= 2;
  if (c.key === 'a_dogma') return dogmaTargets(o).length > 0;
  if (c.key === 'a_eryn') return !hasCard(p, 'g_skript') && vp(o) > vp(p);
  if (c.key === 'a_christ') return fleets(p).length > 0;
  if (c.key === 'a_gunther') return fleets(p).length >= 2;
  if (c.key === 'a_nachbar') return helpTargets(p).length > 0;
  if (c.key === 'a_buerger') return hasCity(p) && RK.some(r => canGain(p, r));
  if (c.key === 'a_monopol') return totalRes(o) > 0;
  if (c.key === 'a_pfand') return pawnTargets(p).length > 0;
  if (c.key === 'a_druck') return RK.some(r => canGain(p, r));
  if (d.fillRes) return fillTargets(p, d.fillRes).length > 0;
  if (c.key === 'a_landref') return lrRegions(p).length >= 2;
  if (c.key === 'a_armen') return have(p, 'gold') >= 1 && stars(p) < starCap(p);
  if (d.art) return stars(p) < starCap(p);
  if (c.key === 'a_guido') return vp(o) > vp(p) && discardOpen(p.idx) && topAttack() >= 0;
  if (c.key === 'a_courage') return stars(o) > 0 || (vp(o) > vp(p) && o.hand.length > 0);
  if (c.key === 'a_tjost') return knights(p).some(x => x.card.guest === undefined);
  if (c.key === 'a_wachstum') return S.supply.city > 0 && p.cols.some(x => x.k === 'S' && x.level === 1) && canAfford(p, { erz: 2, getreide: 1 });
  if (c.key === 'a_weg' || c.key === 'a_hausierer') return totalRes(o) > 0;
  if (c.key === 'a_fuhr') return totalRes(p) >= 2;
  if (c.key === 'a_spitzel') return o.hand.some(h => !CARDS[h.key].spyImmune);
  return true;
}
function hanseRegion(p, res) { for (const x of boardCards(p)) if (CARDS[x.card.key].adjTrade) { const r = siteRegions(p, x.col, x.site).find(q => q.res === res && q.amt >= 2); if (r) return r; } return null; }
function tradeRate(p, give) { // der beste verfügbare Kurs gilt
  let r = 3;
  if (hanseRegion(p, give)) r = 2;
  if (boardCards(p).some(x => CARDS[x.card.key].fleet === give)) r = 2;
  if (give === 'gold' && hasCard(p, 'r_praege')) r = 1;
  if (hasCard(p, 'r_hansebd') && fleets(p).length && boardCards(opp(p.idx)).some(x => CARDS[x.card.key].fleet === give && x.card.guest === undefined)) r = Math.min(r, 2);
  { const lit = litFleets(p); if (boardCards(p).some(x => lit.includes(x.card.uid) && (CARDS[x.card.key].fleet === give || (CARDS[x.card.key].adjTrade && siteRegions(p, x.col, x.site).some(q => q.res === give))))) r = 1; }
  if (S.chris && S.chris.p === p.idx && S.chris.t === S.turn && (boardCards(p).some(x => CARDS[x.card.key].fleet === give) || hanseRegion(p, give))) r = 1;
  return r;
}

function useScout(p, card, side) { showCard(p.idx, card); p.hand.splice(p.hand.indexOf(card), 1); S.discard.push(card); log(tl(`${p.name} spielt den Kundschafter.`, `${p.name} plays the Scout.`)); S.prompts.unshift({ kind: 'scout', player: p.idx, side, n: 2 }); }
function drawNewRegions(p, side) { const regs = [S.regionStack.shift(), S.regionStack.shift()]; S.prompts.unshift({ kind: 'regionOrder', player: p.idx, side, regs }); }
function placeSettlement(p, side, regs) {
  const nS = emptyS(), nR = { k: 'R', top: mkRegion(regs[0][0], regs[0][1], 0), bot: mkRegion(regs[1][0], regs[1][1], 0), road: false };
  if (side === 'L') p.cols.unshift(nR, nS); else p.cols.push(nS, nR);
  showPiece(p.idx, 'settlement', p.cols.indexOf(nS)); pushFx({ t: 'build', player: p.idx, settle: true });
  log(tl(`${p.name} legt ${RES[regs[0][0]].reg} ${regs[0][1]} (oben) und ${RES[regs[1][0]].reg} ${regs[1][1]} (unten) an.`, `${p.name} lays out ${RES[regs[0][0]].reg} ${regs[0][1]} (top) and ${RES[regs[1][0]].reg} ${regs[1][1]} (bottom).`));
}

