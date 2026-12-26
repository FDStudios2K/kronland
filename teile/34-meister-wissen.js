// Meister-Wissen (Strategie-Thread). Erzeugt aus Kartenwerten, Planung und Grundstrategie; alle Namen mit mw/MW, Schnittstelle: msCardValue, msPolicy.
// ================= Meister-Wissen: Kartenwerte in Rohstoffen =================
// Einheit im Inneren: 1 = ein Rohstoff. mwCardValue liefert die Skala von cardValue (0 bis 15).
const MWW = { K: 0.6, vp: 6.5, cost: 0.5, u: 0.7, slot: 1.6, hand: 3.2, tokK: 8, tokM: 9, sK: 3, sM: 1.6, flip: 2, act: 1, cond: 0.3, condH: 0.75, noSite: 0.5, noCity: 0.7, tt: 4.2, search: 0.12, tp: 1, base: 0.6 };
let MW_EV = { k: '', p: {} };
function mwEvP(key) { // Wahrscheinlichkeit je Zug, dass dieses Ereignis kommt
  const id = S.sets.join(); if (MW_EV.k !== id || !MW_EV.n) { MW_EV = { k: id, p: {}, n: 0 }; for (const k in EVENTS) { const c = copies(EVENTS[k], S.sets); MW_EV.p[k] = c; MW_EV.n += c; } }
  return MW_EV.p[key] / MW_EV.n / 3;
}
function mwTurns() { const v = Math.max(vp(S.players[0]), vp(S.players[1])); return Math.max(2, Math.min(44, (winVP() - v) * MWW.tt)); }
const mwVP = T => MWW.vp * (1 + MWW.vpL * Math.exp(-T / 7)); // Siegpunkte werden zum Ende hin wichtiger
const mwSig = x => 1 / (1 + Math.exp(-x));
function mwTok(m, add, s, val) { return val * (mwSig((m + add) / s) - mwSig(m / s)) + (m <= 0 && m + add > 0 ? MWW.flip : 0) + (m < 0 && m + add >= 0 ? MWW.flip : 0); }
function mwRate(p, res) { let n = 0; const cs = p.cols; for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (c.k !== 'R') continue; if (c.top.res === res) n += boostCount(p, c.top) ? 1.6 : 1; if (c.bot.res === res) n += boostCount(p, c.bot) ? 1.6 : 1; } return n / 6; }
// Beste Zahl passender Landschaften für eine Ertragskarte; Zukunft (Straßenende, volle Plätze) zählt weniger
function mwBoost(p, res, site) {
  const cs = p.cols; let best = 0;
  const w = (r) => r && r.res === res ? (boostCount(p, r) ? 0.35 : 1) : 0, all = res === 'all';
  const w2 = r => r ? (all ? (boostCount(p, r) ? 0.35 : 1) : w(r)) : 0;
  if (site) { if (site.site !== 't1' && site.site !== 'b1') return 0; const s = site.site === 't1' ? 'top' : 'bot'; const l = cs[site.col - 1], r = cs[site.col + 1]; return w2(l && l[s]) + w2(r && r[s]); }
  for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (c.k !== 'S' || (all && c.level !== 2)) continue;
    for (const s of ['t1', 'b1']) { const h = s === 't1' ? 'top' : 'bot', l = cs[i - 1], r = cs[i + 1]; const v = (w2(l && l[h]) + w2(r && r[h])) * (c.sites[s] ? 0.1 : 1); if (v > best) best = v; } }
  if (!all && S.supply.settlement > 0) for (const e of [cs[0], cs[cs.length - 1]]) { const v = Math.max(w(e.top), w(e.bot)) * 0.55; if (v > best) best = v; }
  return best;
}
const MW_UNLOCK = { kirche: 'r_muenster', rathaus: 'r_rat', bibliothek: 'r_buecher', hafen: 'r_werft', schmiede: 'g_schmiede', kontor1: 'r_hof', messe: 'r_hof', kontor: 'r_hof', uni: 'r_uni', brunnen: 'r_brunnen', maezen: 'r_maezen', kloster: 'g_skript', klobib: 'g_skript' };
function mwHand(p, f) { let n = 0; for (const c of p.hand) if (f(CARDS[c.key])) n++; return n; }
function mwCond(p, d) { // 1 erfüllt; sonst Aussicht, dass die Bedingung noch erfüllt wird
  if (condOk(p, d)) return 1;
  const k = MW_UNLOCK[d.cond];
  if (k) { if (p.hand.some(c => c.key === k)) return MWW.condH; if (S.open && S.open.some(c => c.key === k)) return MWW.condH * (hasCity(p) || CARDS[k].color === 'green' ? 1 : 0.8); return MWW.cond; }
  if (d.cond === 'wiz2') return wizards(p).length ? 0.6 : 0.25; if (d.cond === 'zit2') return citCols(p).length ? 0.45 : 0.15; if (d.cond === 'flotte') return 0.6;
  return MWW.cond;
}
function mwTP(p, o, add, T) { const m = tourney(p) - tourney(o); const big = hasCard(p, 'r_gturnier') ? 3 : 1; return T / 6 * MWW.tp * big * (mwSig((m + add) / 2.5) - mwSig(m / 2.5)) * 1.6; }
function mwSpVal(p, o, add) { return mwTok(strength(p) - strength(o), add, MWW.sK, MWW.tokK); }
function mwHpVal(p, o, add, T) { const c = hasCity(p); return mwTok((c ? tradePts(p) : 0) - tradePts(o), add, MWW.sM, MWW.tokM + T * 0.12 * (hasCard(p, 'r_wechsel') ? 2 : 1)) * (c ? 1 : 0.65); }
function mwGross(p, key, site) { // Nutzen einer gelegten Karte in Rohstoffen, ohne Kosten
  const d = CARDS[key], o = S.players[1 - p.idx], T = mwTurns(), on = S.sets;
  let v = (d.vp || 0) * mwVP(T);
  const has = k => on.includes(k);
  if (d.sub === 'knight' || d.sub === 'cannon' || d.sub === 'dragon' || d.sp) {
    const sm = (d.sub === 'knight' || d.sub === 'cannon') && hasCard(p, 'g_schmiede') ? 1 : 0;
    v += mwSpVal(p, o, (d.sp || 0) + sm);
    const tp = (key === 'k_osmund' ? stars(p) : key === 'k_lothar' ? 3.5 : d.tp || 0) + (d.sub === 'knight' && hasCard(p, 'g_turnier') ? 1 : 0);
    if (tp) v += mwTP(p, o, tp, T);
    if (d.kind === 'unit' && has('bh')) v += mwEvP('e_barbar') * T * 1.2;
  } else if (d.tp) v += mwTP(p, o, d.tp, T);
  let hp = d.hp || 0; if (d.sub === 'fleet' && hasCard(p, 'r_werft')) hp++; if (hasCard(p, 'r_hafen') && (key === 'r_markt' || key === 'r_hof' || key === 'r_gilde')) hp *= 2; if (d.brew) hp = 2; if (d.goldHp) hp = have(p, 'gold') + 0.5;
  if (hp) v += mwHpVal(p, o, hp, T);
  if (d.boost) v += mwBoost(p, d.boost, site) * T / 6 * MWW.u;
  if (d.hand) v += d.hand * MWW.hand * Math.min(1, T / 25);
  if (d.fleet) v += mwRate(p, d.fleet) * T * 0.17 + (has('hw') ? mwEvP('e_see') * T : 0) + (has('bh') ? mwEvP('e_fahrt') * T * 2.2 + (fleets(p).length === 1 ? 0.8 : 0) : 0) - (has('kw') ? mwEvP('e_unruhe') * T : 0);
  switch (key) {
    case 'g_skript': case 'r_buecher': case 'r_uni': v += mwEvP('e_wissen') * T; if (key === 'g_skript') v -= (has('bh') ? mwEvP('e_aberg') + mwEvP('e_barbar') * 0.7 : 0) * T + (has('kw') ? mwEvP('e_unruhe') * T : 0); if (has('wf')) v += key === 'r_uni' ? 1.5 + 1.2 * mwHand(p, x => x.cond === 'uni') : condOk(p, CARDS.r_uni) ? 0 : 1.5; break;
    case 'g_wehr': v += T * (0.05 + mwEvP('e_scheuer') * 1.4 - (has('hw') ? mwEvP('e_aufstand') * 1.4 : 0) - (has('kw') ? mwEvP('e_unruhe') : 0)); break;
    case 'g_schmiede': v += mwSpVal(p, o, knights(p).length + cannons(p).length) + 0.8 * mwHand(p, x => x.sub === 'knight') + (has('bh') ? 0.6 : 0); break;
    case 'r_brunnen': v += mwEvP('e_pest') * T * 2 + (has('kw') ? 1.5 + mwHand(p, x => x.cond === 'brunnen' || x.art === 'r_brunnen') : 0); break;
    case 'r_bad': v += mwEvP('e_pest') * T * (hasCard(p, 'r_brunnen') ? 0 : 1.5); break;
    case 'r_muenster': v += mwEvP('e_fehde') * T * 1.5 + (has('pi') ? 2 + mwEvP('e_kirchfest') * T * 2 + 1.3 * mwHand(p, x => x.cond === 'kirche') + (p.cols.some(c => c.metro) ? 0 : p.hand.some(c => c.key === 'x_metro') ? 9 : 1) : 0) + (has('bh') ? 0.5 : 0); break;
    case 'r_rat': v += T * MWW.search + (has('pi') ? 1.5 + 1.3 * mwHand(p, x => x.cond === 'rathaus') + (p.cols.some(c => c.metro) ? 0 : p.hand.some(c => c.key === 'x_metro') ? 9 : 1) : 0); break;
    case 'r_werft': v += mwHpVal(p, o, fleets(p).length, T) + 0.5 * mwHand(p, x => x.sub === 'fleet') + (has('bh') ? 2 + 1.2 * mwHand(p, x => x.cond === 'hafen' || x.cond === 'kontor') : 0); break;
    case 'r_hof': if (has('hw')) v += 1 + 1.3 * mwHand(p, x => x.cond === 'kontor1' || x.cond === 'messe'); break;
    case 'r_praege': v += mwRate(p, 'gold') * T * 0.45; break;
    // Ritter und Händler
    case 'g_burg': v += 1.1 * mwHand(p, x => x.sub === 'knight') + T * 0.03; break;
    case 'g_turnier': v += mwTP(p, o, knights(p).length, T) + 0.3; break;
    case 'g_zoll': v += T / 6 * 1.3; break;
    case 'g_wacht': v += 0.4; break;
    case 'u_bauern': v += mwSpVal(p, o, Math.min(3, have(p, 'getreide') * 0.7)); break;
    case 'u_kaper': v += T / 6 * 0.7 + (privTargets(o).length ? 5 : 0.5); break;
    case 'f_hanse': v += T * 0.05 + (has('hw') ? mwEvP('e_see') * T : 0) + (has('bh') ? mwEvP('e_fahrt') * T * 2 : 0); break;
    case 'r_wechsel': v += S.mill === p.idx ? T / 6 : T / 14; break;
    case 'r_hafen': { let a = 0; for (const k of ['r_markt', 'r_hof', 'r_gilde']) if (hasCard(p, k)) a += CARDS[k].hp; v += a ? mwHpVal(p, o, a, T) : 0.8; break; }
    case 'r_pfalz': v += T / 6 * 0.6; break;
    // Politik und Intrige
    case 'g_heilig': v += T * 0.07; break;
    case 'g_mission': v += 0.7 * mwHand(p, x => SACRED.includes(x.key)) + (hasCard(p, 'r_muenster') ? 0.3 : 0.9); break;
    case 'g_ordens': v += 0.6 * knights(p).length; break;
    case 'g_vogtei': v += Math.min(3, T / 2) * 0.85; break; // je eigener Wurf 1 Rohstoff, fällt mit 1/3 je gegnerischem Wurf
    case 'r_bischof': v += T * 0.18; break;
    case 'r_bordell': v += mwTok(strength(p) - strength(o), knights(o).length * 0.8, MWW.sK, MWW.tokK) + 1.2; break;
    case 'r_brau': v += 0.8; break;
    case 'r_geheim': v += circleCands(p).length ? 2.5 : -2; break;
    case 'r_gericht': v += T * 0.03; break;
    case 'r_republik': v += T * 0.08; break;
    case 'x_metro': v += 2; break;
    // Barbaren und Handelsherren
    case 'b_stuetz': v += strength(o) <= 6 ? 2.5 : -3; break;
    case 'b_niederl': v += tradePts(o) <= 6 ? Math.min(T, 24) / 6 * 1.2 + 1 : -3; break;
    case 'g_wein': v += (mwEvP('e_wende') + (has('pi') ? mwEvP('e_nachbar') : 0)) * T * 2; break;
    case 'k_baroc': v += T / 6 * (stuetzOn(o) ? 1.6 : 0.9); break;
    case 'k_sven': v += 1.2; break;
    case 'u_flavo': v += 1.5; break;
    case 'u_schatz': v += T / 6 * 2 * 0.9; break;
    case 'u_flagg': v += fleets(p).length * 0.4; break;
    case 'x_kolonie': v += T / 6 * 0.8; break;
    case 'x_muenz': v += 1 + 0.8 * mwHand(p, x => x.sub === 'knight'); break;
    case 'x_papier': v += Math.max(0, T / 2 - 8) * 0.5 + 0.5; break;
    case 'x_tuch': v += Math.max(0, T / 2 - 8) * 0.35 + 0.5; break;
    case 'r_bruder': v += T * 0.07 + 0.6 * mwHand(p, x => x.kind === 'action'); break;
    case 'r_hgilde': v += T * 0.12; break;
    case 'r_schreib': v += T * 0.2; break;
    case 'r_triumph': v += (mwEvP('e_barbar') * T * 0.45 + (p.hand.some(c => c.key === 'a_feldzug') ? 0.6 : 0.1)) * MWW.vp * Math.min(1, units(p).length / Math.max(1, roads(p) + 1)); break;
    case 'r_boerse': v += mwBoost(p, 'all', site) * T / 6 * MWW.u; break;
    // Handel und Wandel
    case 'p_posten': v += T * 0.09; break;
    case 'g_gestuet': v += 0.2; break;
    case 'g_wagner': v += 0.5; break;
    case 'g_wirt': v += 0.8; break;
    case 'k_richard': v += knights(o).length ? 2 : 0.8; break;
    case 'b_raubburg': v += strength(o) <= 3 ? 1 + mwHpVal(p, o, Math.min(3, tradePts(o)), T) : -3; break;
    case 'r_hwwerft': v += 0.9 * mwHand(p, x => x.sub === 'fleet' || x.sub === 'ship') + T * 0.03; break;
    case 'x_faerb': case 'x_kunst': case 'x_schnaps': v += mwHpVal(p, o, 1.5, T) * 0.8 + 1 + (p.hand.some(c => c.key === 'r_messe') ? 2 : 0); break;
    case 'r_natur': case 'r_schatzk': v += 1.2; break;
    case 'r_basar': v += Math.min(T, 24) * 0.1; break;
    case 'r_gturnier': v += tourney(p) + 2 > tourney(o) ? T / 6 * 1.6 : T / 12; break;
    case 'r_hansebd': v += fleets(o).length * T * 0.04; break;
    case 'r_leucht': v += fleets(p).length ? T * 0.06 : 0.3; break;
    // Wissenschaft und Fortschritt
    case 'g_mauer': v += 0.6; break;
    case 'r_kran': v += 0.9 * mwHand(p, x => x.color === 'red' && (x.cost || '').length > 4) + T * 0.05; break;
    case 'r_feuerw': v += 0.8; break;
    case 'r_gesandt': v += 1.4; break;
    case 'r_halle': v += T * 0.16; break;
    case 'r_kathed': v += mwEvP('e_fehde') * T * 2; break;
    // Künstler und Wohltäter
    case 'r_maezen': v += 2.5 + 0.6 * mwHand(p, x => x.art) + (hasCard(p, 'r_brunnen') ? 0 : 0.8); break;
    case 'r_hospital': v += Math.min(T, 26) / 2 * 0.45; break;
    case 'r_statue': v += statueUnits(o).length ? 4 : 0; break;
    case 'g_allmende': v += 1.2; break;
    case 'g_schule': v += 1.4 + T * 0.05; break;
    case 'g_kapelle': v += 0.6; break;
    case 'u_lanze': v += T * 0.035; break;
    case 'p_marktfl': v += T * 0.09; break;
    case 'u_buehne': v += T * 0.05 + 0.6; break;
  }
  if (d.stars) v -= d.stars * 0.6;
  return v;
}
function mwAction(p, key) { // Erwarteter Nutzen einer Aktionskarte in Rohstoffen
  const d = CARDS[key], o = S.players[1 - p.idx], T = mwTurns();
  switch (key) {
    case 'a_stern': return 3; case 'a_spitzel': return o.hand.length ? 4 : 1.5; case 'a_weg': return 3.4; case 'a_hausierer': return 3.2; case 'a_fuhr': return 2.2;
    case 'a_vermesser': return S.supply.settlement > 0 && S.regionStack.length >= 3 ? 3.5 : 0;
    case 'a_abt': return 1.6; case 'a_heilerin': return knights(p).length ? 1.6 : 0.4;
    case 'a_brand': return boardCards(o).some(x => brandable(x)) ? 5 : 1.5;
    case 'a_raubritter': return hitKnights(o).length ? 4.5 : 1.5;
    case 'a_hofdame': return hireable(o).length ? 4.5 : 1.2;
    case 'a_grenz': return S.knight === p.idx ? 3.5 : 1.2;
    case 'a_gewuerz': return S.mill === p.idx ? 4 : 1.2;
    case 'a_bann': return 2 * mwCond(p, d); case 'a_bestech': return hireable(o).length ? (have(p, 'gold') >= 3 ? 5 : 2.5) : 1;
    case 'a_hochzeit': return (1 + have(o, 'gold') * 1.3) * mwCond(p, d); case 'a_kanzler': return 5;
    case 'a_rat': return 6 * mwCond(p, d); case 'a_medicus': return hasCity(p) ? 1 : 0.5; case 'a_archiv': return 1.2 * mwCond(p, d);
    case 'a_gesandt': return (S.discard.length ? 4 : 1) * mwCond(p, d); case 'a_altwiss': return 3.5 * mwCond(p, d); case 'a_anton': return (have(p, 'gold') ? 2 : 1.4) * mwCond(p, d);
    case 'a_feldzug': return knights(p).length >= 2 ? (triumphOf(p) ? MWW.vp : 2.4) : 1;
    case 'a_dogma': return dogmaTargets(o).length ? 5 * mwCond(p, d) : 1.5 * mwCond(p, d);
    case 'a_eryn': return hasCard(p, 'g_skript') ? 0 : Math.min(4, Math.max(0.8, vp(o) - vp(p)));
    case 'a_christ': return fleets(p).length ? 1.5 * mwCond(p, d) : 0.5; case 'a_gunther': return fleets(p).length >= 2 ? 2.4 : fleets(p).length ? 1.4 : 0.8;
    case 'a_nachbar': return helpTargets(p).length ? 2.4 : 0.8; case 'a_sigis': return fleets(p).length ? 1.8 : 0.8;
    case 'a_buerger': return Math.max(1, p.cols.filter(x => x.k === 'S' && x.level === 2).length * 1.1); case 'a_monopol': return 4 * mwCond(p, d); case 'a_pfand': return 1.2;
    case 'a_druck': return 2.4 * mwCond(p, d); case 'a_dreif': case 'a_erfind': return 2.4 * mwCond(p, d); case 'a_landref': return bestLandSwap(p) ? 4 : 0.6;
    case 'a_armen': return 1.2; case 'a_kunst1': case 'a_kunst2': case 'a_kunst3': case 'a_kunst4': return 0.5 + artStars(p, key) * 0.6;
    case 'a_guido': return vp(o) > vp(p) && topAttack() >= 0 ? 4 : 1.4; case 'a_courage': return 2.5 * mwCond(p, d); case 'a_tjost': return knights(p).length ? 2 : 0.6;
    case 'a_wachstum': return (p.cols.some(x => x.k === 'S' && x.level === 1) ? 5 : 1) * mwCond(p, d);
  }
  return 2;
}
const MWO = {}; // Zuschläge je Karte (aus Testpartien)
function mwCardValue(p, key, site) {
  const d = CARDS[key];
  if (d.set === "zd") return Math.max(0.1, zdValue(p, key) + (MWO[key] || 0) * MWW.K);
  if (d.kind === 'action') return Math.max(0.1, (mwAction(p, key) * MWW.act + (MWO[key] || 0)) * MWW.K + MWW.base * 0.5);
  const n = legalSites(p, key).length;
  if (!n && !botFuture(p, d)) return 0.1;
  let v = mwGross(p, key, site) + (MWO[key] || 0);
  if (d.vp && n && condOk(p, d) && vp(p) + d.vp >= winVP()) v += 30;
  v *= mwCond(p, d);
  v -= (d.cost || '').length * MWW.cost;
  if (!d.foreign && !d.ownRoad && !d.roadX && d.kind !== 'landx' && d.kind !== 'central') v -= MWW.slot * (n >= 3 ? 0.5 : n === 2 ? 0.8 : 1.2) * Math.min(1, mwTurns() / 20);
  if (!n) v *= d.color === 'red' && !hasCity(p) ? MWW.noCity : MWW.noSite;
  return Math.max(0.1, v * MWW.K + MWW.base);
}
// ================= Meister-Wissen: Planung (Bauziel, Tausch, Suchen, Austausch) =================
Object.assign(MWW, { gd: 0.13, vpL: 0.5, reg: 0.75, slotV: 1.4, cityV: 1.5, lam: 0.8, evInc: 0.5, srch: 3, srchPay: 0.85, exM: 0.3, hG: 0.9, redHand: 0.25, flex: 3.2, convE: 0.4 });
// Stellschrauben, abgestimmt über rund 20.000 Partien des Meisterwissens gegen sich selbst
Object.assign(MWW, { act: 1.725, srch: 3.918, vp: 5.197, lam: 0.633, noCity: 0.454, tokK: 5.598, gd: 0.158, tokM: 11.271, hG: 0.98, slotV: 1.859, cost: 0.615, vpL: 0.802, flex: 3.646, tp: 1.316, accN: 0.226, reg: 0.695, hand: 3.073, evInc: 0.575, sK: 3.528, noSite: 0.484, sM: 1.593, div: 1.009, base: 0.642, slot: 1.469, condH: 0.545, convE: 0.362, srchPay: 0.926, K: 0.837, flip: 2.427, exM: 0.272, tt: 4.033, cityV: 1.447, u: 0.504, accM: 0.303, search: 0.112, convC: 1.027, cond: 0.314, redHand: 0.258 });
function mwIncome(p) { const a = { holz: 0, lehm: 0, wolle: 0, getreide: 0, erz: 0, gold: 0 }; let t = 0; const cs = p.cols; for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (c.k !== 'R') continue; for (const r of [c.top, c.bot]) { const x = (boostCount(p, r) ? 1.6 : 0.9) / 3; a[r.res] += x; t += x; } } a.t = t; return a; } // je eigene Runde (2 Würfe)
let MW_NOW = false; // letztes mwEta: sofort bezahlbar?
function mwEta(p, cost, inc, paid) { // eigene Runden, bis cost bezahlbar ist (0 = jetzt, auch mit Banktausch); paid: vorher ausgegebene Rohstoffe
  let M = 0, conv = 0, worst = 0; const f = inc.t / MWW.flex + MWW.evInc;
  for (const r of RK) { const h = have(p, r) - (paid ? paid[r] || 0 : 0), n = cost[r] || 0; if (h < n) { M += n - h; const e = (n - h) / (inc[r] + f); if (e > worst) worst = e; } else if (h - n >= 2) { conv += Math.floor((h - n) / tradeRate(p, r)); } }
  if (M <= conv) { MW_NOW = true; return M * MWW.convE; } MW_NOW = false;
  const rest = (M - conv) / M; return Math.max(0.6, worst * rest, (M - conv) / (inc.t * 0.55 + MWW.evInc));
}
function mwTradeStep(p, cost, mv) { // nächster Banktausch auf dem Weg zu cost
  let best = null, bs = -99;
  for (const m of mv) { if (m.a.type !== 'trade') continue; const { give, get } = m.a; if ((cost[get] || 0) <= have(p, get)) continue; const rt = tradeRate(p, give), sp = have(p, give) - (cost[give] || 0); if (sp < rt) continue; const s = sp / rt - rt * 0.8 + (give === 'erz' || give === 'wolle' ? 0.2 : 0); if (s > bs) { bs = s; best = m.a; } }
  return best;
}
function mwSettleVal(p) { // Nettowert einer Siedlung in Rohstoffen
  const T = mwTurns(); let v = (MWO._settle || 0) + mwVP(T) + 2 * T / 6 * MWW.reg + 2 * MWW.slotV * Math.min(1, T / 20) - 4;
  if (p.hand.some(c => c.key === 'a_vermesser')) v += 1.5; if (vp(p) + 1 >= winVP()) v += 60; return v;
}
function mwCityVal(p) { const T = mwTurns(); let v = (MWO._city || 0) + mwVP(T) + (2 * MWW.slotV + (hasCity(p) ? 0 : MWW.cityV)) * Math.min(1, T / 20) - 5 - T * mwEvP('e_pest') * 1.5; if (!hasCity(p)) v += mwHand(p, d => d.color === 'red') * 1.5; else { let red = 0; for (const c of p.hand) if (CARDS[c.key].color === 'red' && !legalSites(p, c.key).length) red++; v += red * 2; } if (vp(p) + 1 >= winVP()) v += 60; return v; }
function mwNet(p, key, site) { return (mwCardValue(p, key, site) - MWW.base) / MWW.K; } // Kartenwert zurück in Rohstoffe (Kosten zu MWW.cost bereits abgezogen)
function mwGoalsRaw(p) {
  const g = [], inc = mwIncome(p), O = MWW.lam;
  const add = (what, cost, val, x) => g.push(Object.assign({ what, cost, val }, x));
  if (S.supply.city > 0 && p.cols.some(c => c.k === 'S' && c.level === 1 && !c.citadel)) add('city', COST.city, mwCityVal(p));
  const re = p.cols[0].road || p.cols[p.cols.length - 1].road;
  if (S.supply.settlement > 0 && S.regionStack.length >= 2) { const sv = mwSettleVal(p); if (re) add('settlement', COST.settlement, sv); if (S.supply.road > 0 && (!re || S.supply.settlement > 1)) { const e = mwEta(p, COST.settlement, inc, COST.road); add('road', COST.road, (re ? 0.45 : 1) * sv * Math.exp(-MWW.gd * Math.max(1, e)) - 3 * MWW.lam); } }
  const seen = {};
  for (const c of S.open && S.open.length ? p.hand.concat(S.open) : p.hand) { if (seen[c.key]) continue; seen[c.key] = 1; const d = CARDS[c.key]; if (d.kind === 'action' || !condOk(p, d)) continue; const ls = legalSites(p, c.key); if (!ls.length) continue; let bs = ls[0], bv = -99; for (const s of ls) { const v = mwSite(p, c.key, s); if (v > bv) { bv = v; bs = s; } } const val = mwNet(p, c.key, d.boost || d.boostAll ? bs : undefined) - (O - MWW.cost) * (d.cost || '').length; add('card', effCost(p, c.key), val, { uid: c.uid, key: c.key, site: bs }); }
  for (const x of g) { x.eta = mwEta(p, x.cost, inc); x.now = MW_NOW; x.miss = 0; for (const r in x.cost) x.miss += Math.max(0, x.cost[r] - have(p, r)); x.score = x.val * Math.exp(-MWW.gd * x.eta); }
  g.sort((a, b) => b.score - a.score); g.inc = inc; return g;
}
function mwSite(p, key, s) { // Eignung eines Platzes (höher ist besser)
  const d = CARDS[key]; const out = s.site === 't2' || s.site === 'b2';
  if (d.boost) return mwBoost(p, d.boost, s) * 3; if (d.boostAll) return mwBoost(p, 'all', s) * 2;
  if (d.protect) { const rs = siteRegions(p, s.col, s.site); let n = 0; for (const r of rs) n += (r.res === 'erz' || r.res === 'wolle' ? 1 : 0.8) + r.amt * 0.2; return n; }
  if (s.site === 'mt' || s.site === 'mb') return 3;
  if (d.adjTrade) return siteRegions(p, s.col, s.site).length + 0.1; if (d.spGrain) return siteRegions(p, s.col, s.site).filter(r => r.res === 'getreide').length * 2; if (d.republic || d.jester || d.outpost) return siteRegions(s.on !== undefined ? S.players[s.on] : p, s.col, s.site).length * 2;
  if (out) return 2; // innere Plätze für Ertragskarten freihalten
  if (s.on !== undefined && s.on !== p.idx) return 1;
  let v = 0; const h = s.site === 't1' ? 'top' : 'bot', a = p.cols[s.col - 1], b = p.cols[s.col + 1]; if (a && b && a[h] && b[h] && a[h].res === b[h].res) v -= 1; if (d.church && p.cols[s.col].level === 2) v += 0.1; return v;
}
function mwUnseen(p) { // Karten, die für p unbekannt sind: Zahl je Schlüssel (alles minus eigene Hand, Auslagen, Ablage)
  const n = {}, op = openKeys(); for (const k in CARDS) { if (op.includes(k)) continue; const c = copies(CARDS[k], S.sets); if (c) n[k] = c; }
  const sub = k => { if (n[k] > 0) n[k]--; };
  for (const c of p.hand) sub(c.key); for (const q of S.players) for (const x of boardCards(q)) { sub(x.card.key); if (x.card.dogma) sub('a_dogma'); if (x.card.hex) sub('a_hexe'); } for (const q of S.players) for (const c of q.cols) { if (c.metro) sub('x_metro'); }
  for (const c of S.discard) sub(c.key); for (const k in S.bans || {}) sub('a_bann'); if (S.mwK) for (const L of mwKnow(p.idx)) for (const e of L) if (e[1]) sub(e[1]); return n;
}
function mwHold(p, key) { return mwCardValue(p, key); }
function mwPool(p) { // erwarteter Wert: blind ziehen (mean) und beste Karte aus n zufälligen (max(n)), Skala cardValue
  const u = mwUnseen(p), xs = []; let N = 0, sum = 0; for (const k in u) if (u[k]) { const v = mwCardValue(p, k); xs.push([v, u[k]]); N += u[k]; sum += v * u[k]; }
  xs.sort((a, b) => b[0] - a[0]);
  return { mean: N ? sum / N : 0, N, max(n) { let e = 0, left = 1; for (const [v, c] of xs) { let miss = 1; for (let i = 0; i < c; i++) miss *= Math.max(0, 1 - n / N); e += left * (1 - miss) * v; left *= miss; if (left < 0.01) break; } return e; } };
}

function mwStacks(p) { // je Stapel: Wert der obersten Karte (draw) und der besten Karte (best), Skala cardValue; bekannt oder geschätzt
  const pool = mwPool(p), out = [], K = S.mwK ? mwKnow(p.idx) : null, cache = {}; const V = k => cache[k] ?? (cache[k] = mwCardValue(p, k));
  for (let i = 0; i < S.stacks.length; i++) { const n = S.stacks[i].length; if (!n) { out.push({ n: 0, draw: -9, best: -9 }); continue; }
    const L = K ? K[i] : null; let u = n, b = -9, bk = null; if (L) { u = 0; for (const e of L) { if (e[1]) { const v = V(e[1]); if (v > b) { b = v; bk = e[1]; } } else u++; } }
    const x = u && pool.N ? pool.max(Math.min(u, pool.N)) : -9; out.push({ n, draw: L && L[0] && L[0][1] ? V(L[0][1]) : pool.mean, best: Math.max(b, x) + (b > 0 && x > 0 ? 0.25 : 0), key: b >= x ? bk : null }); }
  return out;
}
// ---------- Verlustwert einer liegenden Karte ----------
function mwLoss(ow, x, back) { // back: die Karte kommt auf die Hand zurück (kann für die Baukosten neu gelegt werden)
  const d = CARDS[x.card.key], q = S.players[1 - ow.idx], T = mwTurns(); let v = ((d.vp || 0) + (x.card.lvl || 0)) * mwVP(T);
  const sp = (d.sp || 0) + (d.brew && x.card.rot ? 3 : 0) + (d.sub === 'knight' && hasCard(ow, 'g_schmiede') ? 1 : 0), m = strength(ow) - strength(q);
  if (sp) v += MWW.tokK * (mwSig(m / MWW.sK) - mwSig((m - sp) / MWW.sK)) + (m > 0 && m - sp <= 0 ? MWW.flip : 0) + (m >= 0 && m - sp < 0 ? MWW.flip : 0);
  let hp = (d.hp || 0) + (d.sub === 'fleet' && hasCard(ow, 'r_werft') ? 1 : 0) + (d.brew && !x.card.rot ? 2 : 0) + (x.card.hpStore || 0); const t = tradePts(ow) - tradePts(q);
  if (hp && hasCity(ow)) v += MWW.tokM * (mwSig(t / MWW.sM) - mwSig((t - hp) / MWW.sM)) + (t > 0 && t - hp <= 0 ? MWW.flip : 0) + (t >= 0 && t - hp < 0 ? MWW.flip : 0);
  if (d.tp) v += T / 6 * 0.3 * Math.min(3, d.tp);
  if (d.boost || d.boostAll) { const rs = siteRegions(ow, x.col, x.site); let n = 0; for (const r of rs) if (d.boostAll || r.res === d.boost) n++; v += n * T / 6 * MWW.u; }
  if (d.fleet) v += mwRate(ow, d.fleet) * T * 0.17; if (d.hand) v += d.hand * MWW.hand * Math.min(1, T / 25); if (d.wizard) v += 3 + (x.card.mana || 0);
  if (d.kind === 'building' && !d.boost && !d.hand) v += 1; if (d.kind === 'book') v += 2;
  const cost = (d.cost || '').length; if (back) v = Math.min(v, cost * 0.9 + v * 0.3 + 1);
  if (x.card.pawn || x.card.dogma || x.card.hex) v *= 0.4;
  return v;
}
// ---------- Landschaften ----------
function mwLand(p) { let v = 0; const cs = p.cols; for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (c.k !== 'R') continue; for (const h of ['top', 'bot']) { const r = c[h], b = boostCount(p, r); v += 1 + (b ? 0.7 + (b - 1) * 0.25 : 0); if (!b && cs[i + 2] && cs[i + 2][h].res === r.res) v += 0.12; } } const has = new Set(); for (const c of cs) if (c.k === 'R') { has.add(c.top.res); has.add(c.bot.res); } return v + has.size * 0.5; }
const mwLandRE = () => mwTurns() / 6 * MWW.reg;
function mwSwapGain(p, a, o, b) { // Landschaft a von p gegen b von o: Nutzen für p minus Nutzen für o, in Rohstoffen
  const v0 = mwLand(p), w0 = mwLand(o), t = [a.res, a.num], am = a.amt, bm = b.amt; a.res = b.res; b.res = t[0]; const g = mwLand(p) - v0, h = mwLand(o) - w0; b.res = a.res; a.res = t[0]; return (g - 0.8 * h) * mwLandRE(); }
// ---------- Lage der Rohstoffe und Tauschwert ----------
function mwGoalsOpen(q) { // Ziele, die man einem Spieler ansieht (ohne seine Handkarten)
  const g = []; if (S.supply.city > 0 && q.cols.some(c => c.k === 'S' && c.level === 1 && !c.citadel)) g.push({ cost: COST.city, val: mwCityOpen(q) });
  const re = q.cols[0].road || q.cols[q.cols.length - 1].road, T = mwTurns(), sv = mwVP(T) + 2 * T / 6 * MWW.reg - 2 + (vp(q) + 1 >= winVP() ? 60 : 0);
  if (S.supply.settlement > 0 && S.regionStack.length >= 2) { if (re) g.push({ cost: COST.settlement, val: sv }); else if (S.supply.road > 0) g.push({ cost: COST.road, val: sv * 0.7 }); }
  if (S.open) for (const c of S.open) { const d = CARDS[c.key]; if (condOk(q, d) && legalSites(q, c.key).length) g.push({ cost: effCost(q, c.key), val: (d.vp || 0) * MWW.vp }); }
  if (hasCity(q)) g.push({ cost: { erz: 1, getreide: 1, lehm: 1, wolle: 1 }, val: 3 }); return g;
}
function mwCityOpen(q) { return MWW.vp + 1 + (vp(q) + 1 >= winVP() ? 60 : 0); }
const MW_CC = [0, 0.7, 1.15, 1.45, 1.55]; Object.assign(MWW, { div: 1 });
function mwU(p, goals, inc) { // Nutzen der Vorräte: bestes und zweitbestes Ziel, dazu Reserve und Räubergefahr
  let a = 0, b = 0; for (const x of goals) { const s = x.val * Math.exp(-MWW.gd * mwEta(p, x.cost, inc)); if (s > a) { b = a; a = s; } else if (s > b) b = s; }
  let t = 0; for (const r of RK) { const h = have(p, r); t += (h > 4 ? 1.6 : MW_CC[h]) * MWW.div * (r === 'gold' ? 0.7 : 1); } const l = robLoss(p); return a + 0.35 * b + t - l * 0.33;
}
function mwShift(p, dl, f) { // Vorräte im Kopf ändern (dl: {holz: +1, erz: -2}), f auswerten, wiederherstellen
  const rs = regionsOf(p), old = rs.map(r => r.amt); for (const r in dl) { if (dl[r] > 0) gain(p, r, dl[r]); else if (dl[r] < 0) spend(p, r, -dl[r]); } const v = f(); rs.forEach((r, i) => { r.amt = old[i]; }); return v; }
function mwDelta(p, dl, goals, inc) { return mwShift(p, dl, () => mwU(p, goals, inc)) - mwU(p, goals, inc); }
// Tauschangebot aus Sicht von p: p gibt give, bekommt get. mine = eigener Vorteil, theirs = Vorteil des Gegners samt seiner Flotten, Münze usw. (steckt in tradeRate)
function mwTradeEval(p, give, get) {
  const o = S.players[1 - p.idx], d1 = {}, d2 = {}; for (const r in get) { d1[r] = (d1[r] || 0) + get[r]; d2[r] = (d2[r] || 0) - get[r]; } for (const r in give) { d1[r] = (d1[r] || 0) - give[r]; d2[r] = (d2[r] || 0) + give[r]; }
  const mine = mwDelta(p, d1, mwGoalsRaw(p), mwIncome(p)), theirs = mwDelta(o, d2, mwGoalsOpen(o), mwIncome(o)); const lead = Math.max(vp(o) / winVP(), 0.3);
  return { mine, theirs, net: mine - theirs * (0.55 + lead * 0.6) };
}
// Sonderaktionen nach dem Muster des bisherigen Computers (Schreibstube, Speicher, Basar, Brauerei, Zauberer ...)
function mwOldSpecial(pi, mv) {
  if (!mv.some(m => !MW_PLAIN[m.a.type] || m.a.star)) return null;
  const p = P(pi), o = opp(pi), need = botNeed(p), f = fn => { const m = mv.find(fn); return m && m.a; };
  if (zdOn()) { const z = zdBotAction(pi, mv); if (z) return z; }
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
  return null;
}
const MW_PLAIN = { build: 1, place: 1, trade: 1, offer: 1, endActions: 1, play: 1, demolish: 1 };
function mwBestRes(p,opts,sign,extra){const g=botGoals(p),inc=g.inc;let b=null,bv=-1e9;for(const r of opts){const v=mwShift(p,{[r]:sign},()=>mwU(p,g,inc))+(extra?extra(r):0);if(v>bv){bv=v;b=r}}return b;}
function mwPolicy0(pi,mv){
  const p=P(pi),o=opp(pi); 
  if(S.prompts.length){const pr=S.prompts[0],ans=v=>({type:'answer',value:v});
    switch(pr.kind){
      case 'gain':{const os=promptOptions(pr);if(os.length)return ans(mwBestRes(p,os,1));break;}
      case 'steal':{const os=promptOptions(pr);if(os.length){const go=mwGoalsOpen(o),io=mwIncome(o),u0=mwU(o,go,io);return ans(mwBestRes(p,os,1,r=>0.6*(u0-mwShift(o,{[r]:-1},()=>mwU(o,go,io)))));}break;}
      case 'pay':return ans(mwBestRes(p,promptOptions(pr),-1));
      case 'give':{const os=promptOptions(pr);if(os.length){const go=mwGoalsOpen(o),io=mwIncome(o),u0=mwU(o,go,io);return ans(mwBestRes(p,os,-1,r=>-0.6*(mwShift(o,{[r]:1},()=>mwU(o,go,io))-u0)));}break;}
      case 'number':{const g=botGoals(p),go=mwGoalsOpen(o),io=mwIncome(o);const u0=mwU(o,go,io);let b=1,bv=-1e9;for(let n=1;n<=6;n++){const d=q=>{const x={};for(const r of regionsOf(q))if(!r.store&&r.num===n&&r.amt<3)x[r.res]=(x[r.res]||0)+Math.min(3-r.amt,1<<boostCount(q,r));return x};const v=mwShift(p,d(p),()=>mwU(p,g,g.inc))-0.6*(mwShift(o,d(o),()=>mwU(o,go,io))-u0);if(v>bv){bv=v;b=n}}return ans(b);}
      case 'pickOpp':{const os=promptOptions(pr);if(pr.dest!=='bribe'&&pr.dest!=='steal'){let b=os[0],bv=-1e9;for(const u of os){const f=findAny(pi,u);if(!f)continue;const c=f.col.sites[f.site],ow=c.guest!==undefined?P(c.guest):f.host;const l=mwLoss(ow,{card:c,col:f.host.cols.indexOf(f.col),site:f.site},pr.dest!=='discard');const v=ow===p?-l:l;if(v>bv){bv=v;b=u}}return ans(b);}break;}
      case 'offer':{ if(vp(o)>=winVP()-1)return ans('no'); const t=mwTradeEval(p,pr.get,pr.give); return ans(canAfford(p,pr.get)&&Object.keys(pr.give).every(r=>canGain(p,r))&&t.mine>MWW.accM&&t.net>MWW.accN?'yes':'no'); }
      case 'pickRegion':{const A=borderRegions(p),B=borderRegions(o);let b=null,bv=-1e9;for(const x of A)for(const y of B){if(pr.step===2&&x.id!==pr.mine)continue;const v=mwSwapGain(p,x,o,y)+(y.amt-x.amt)*0.9*0;if(v>bv){bv=v;b=[x.id,y.id]}}if(b)return ans(b[pr.step===1?0:1]);break;}
      case 'regionOrder':{const f=(a,b)=>mwNewRegs(p,pr.side,a,b);return ans(f(pr.regs[0][0],pr.regs[1][0])>=f(pr.regs[1][0],pr.regs[0][0])?0:1);}
      case 'scout':{let b=[0,1],bv=-1e9;const R=S.regionStack;for(let i=0;i<R.length;i++)for(let j=0;j<R.length;j++)if(i!==j){const v=mwNewRegs(p,pr.side,R[i][0],R[j][0]);if(v>bv){bv=v;b=[i,j]}}return ans(b);}
      case 'wagonType':{const g=botGoals(p);const os=promptOptions(pr);return ans(os[0]);}
    }
    if(pr.kind==='refill'){const lm=mv;const dr=lm.filter(m=>m.a.value.how==='draw'),se=lm.filter(m=>m.a.value.how==='search');
      if(dr.length){const st=mwStacks(p);const bs=(l,f)=>l.length?l.reduce((a,b)=>f(st[b.a.value.stack])>f(st[a.a.value.stack])?b:a):null;const d=bs(dr,x=>x.draw+x.n*1e-4),s=bs(se,x=>x.best+x.n*1e-4);
        if(s&&st[s.a.value.stack].best-st[d.a.value.stack].draw>mwSearchCost(p)*MWW.K*MWW.srch)return s.a;return d.a;}
      return null;}
    return null;}
  if(S.phase==='exchange'){
    const ex=mv.filter(m=>m.a.type==='exchange');if(ex.length){let w=null,wv=1e9;for(const c of p.hand){const v=mwCardValue(p,c.key);if(v<wv){wv=v;w=c}}
      const st=mwStacks(p);let b=null,bv=MWW.exM,sc=mwSearchCost(p)*MWW.K*MWW.srch;for(const m of ex){if(m.a.uid!==w.uid)continue;const x=st[m.a.from];const v=(m.a.how==='search'?x.best-sc:x.draw)-wv+x.n*1e-4;if(v>bv){bv=v;b=m.a}}
      if(b)return b;}
    return {type:'endTurn'};}
  if(S.phase!=='action')return null;
  { let b=null,bv=0.2; for(const m of mv)if(m.a.type==='play'){const k=p.hand.find(c=>c.uid===m.a.uid).key;const v=mwPlay(p,o,k,mv);if(v>bv){bv=v;b=m.a}} if(b)return b; }
  { const a0=mwOldSpecial(pi,mv); if(a0)return a0; const cm=mwSpecial(p,o,mv); if(cm)return cm; }
  const g=botGoals(p),G=g[0];
  let best=null,bv=0.01;
  for(const x of g){if(!(x.now&&x.val>0))continue;let rest=0;const paid=Object.assign({},x.cost);if(x.miss){for(const r of RK)if(have(p,r)<(x.cost[r]||0))paid[r]=have(p,r);paid[Object.keys(paid)[0]]+=x.miss*1.5;}
    let base=0;for(const y of g){if(y===x)continue;const s0=y.val*Math.exp(-MWW.gd * y.eta);if(s0>base)base=s0;const s=y.val*Math.exp(-MWW.gd * mwEta(p,y.cost,g.inc,paid));if(s>rest)rest=s;}
    const v=x.val-(x.miss?x.miss*MWW.convC:0)+rest-Math.max(base,0);if(v>bv){bv=v;best=x;}}
  if(best){
    if(best.miss){const off=mwOffer(p,o,best.cost,mv);if(off)return off;const t=mwTradeStep(p,best.cost,mv);if(t)return t;}
    else if(best.what==='card'){const m=mv.find(m=>m.a.type==='place'&&m.a.uid===best.uid&&m.a.col===best.site.col&&m.a.site===best.site.site);if(m)return m.a;}
    else{const c=mv.filter(m=>m.a.type==='build'&&m.a.what===best.what&&!m.a.star);if(c.length)return mwPick(p,c).a;}
  }
  if(G&&G.miss>0){const off=mwOffer(p,o,G.cost,mv);if(off)return off;}
  if(robberRisk(p)){const cost=G?G.cost:{};let t=null,ts=0;for(const m of mv)if(m.a.type==='trade'&&(m.a.give==='erz'||m.a.give==='wolle')&&m.a.get!=='erz'&&m.a.get!=='wolle'){const rt=tradeRate(p,m.a.give);if(have(p,m.a.give)-(cost[m.a.give]||0)<rt)continue;const s=(have(p,'erz')+have(p,'wolle'))/3-(rt-1)*0.8+((cost[m.a.get]||0)>have(p,m.a.get)?0.8:0);if(s>ts){ts=s;t=m.a}}if(t)return t;}
  return {type:'endActions'};
}
Object.assign(MWW, { accM: 0.303, accN: 0.226, srch: 3.918, convC: 1.027 });
function mwNewRegs(p,side,top,bot){const e=p.cols[endIdx(p,side)],W={holz:0.1,lehm:0.1,wolle:0,getreide:0.35,erz:0.5,gold:0};let v=W[top]+W[bot];const n={};for(const c of p.cols)if(c.k==='R'){n[c.top.res]=1;n[c.bot.res]=1}for(const r of [top,bot])if(!n[r])v+=1.2;if(top===bot&&!n[top])v-=0.8;
  const h=r=>p.hand.some(c=>CARDS[c.key].boost===r)?2.5:boardCards(p).some(x=>CARDS[x.card.key].boost===r)?0.2:1;if(e.top.res===top)v+=1.6*h(top);if(e.bot.res===bot)v+=1.6*h(bot);for(const [r,s] of [[top,'top'],[bot,'bot']])if(!(e[s].res===r)&&p.hand.some(c=>CARDS[c.key].boost===r))v+=0.8;return v;}
function mwPlay(p,o,k,mv){ // Nutzen, die Aktionskarte jetzt zu spielen (<= 0: aufheben)
  const d=CARDS[k],g=botGoals(p),G=g[0],T=mwTurns();
  const mx=(l,f)=>{let b=0;for(const x of l){const v=f(x);if(v>b)b=v}return b};
  switch(k){
    case 'a_pfand':return mx(pawnTargets(p),x=>((CARDS[x.card.key].cost||'').length-1)*0.9-mwLoss(p,x)-1);
    case 'a_christ':{let n=0;const need=G?G.cost:{};for(const x of fleets(p)){const r=CARDS[x.card.key].fleet;if(r)n+=Math.max(0,have(p,r)-(need[r]||0));}return G&&G.miss>0&&n>=2?2:0;}
    case 'a_fuhr':return G&&G.miss>0&&G.miss<=2?2:0;
    case 'a_brand':return mx(brandTargets(p,o),x=>mwLoss(o,x,true))*0.83-1.5; case 'a_raubritter':return mx(hitKnights(o),x=>mwLoss(o,x,true))*0.83-1;
    case 'a_hofdame':{let m=99;for(const x of hireable(o))m=Math.min(m,mwLoss(o,x));return m-0.8;}
    case 'a_grenz':{let b=-9;for(const x of borderRegions(p))for(const y of borderRegions(o))b=Math.max(b,mwSwapGain(p,x,o,y));return b-0.8;}
    case 'a_hochzeit':return have(o,'gold')*1.2-1; case 'a_weg':case 'a_gewuerz':case 'a_hausierer':case 'a_monopol':return Math.min(3,totalRes(o))-1;
    case 'a_landref':return bestLandSwap(p)?3:0; case 'a_eryn':return Math.min(4,vp(o)-vp(p))-(T>12?1.5:0.5);
    case 'a_kunst1':case 'a_kunst2':case 'a_kunst3':case 'a_kunst4':return starCap(p)-stars(p)>=Math.min(2,artStars(p,k))||stars(p)===0?1:0; case 'a_armen':return starCap(p)-stars(p)>=2?0.8:0;
    case 'a_dreif':case 'a_erfind':return fillTargets(p,d.fillRes).some(r=>r.amt<=1)?2:0; case 'a_nachbar':return helpTargets(p).some(r=>r.amt<=1)?2:0;
    case 'a_wirbel':return mx(regionsOf(o),r=>r.amt)-1; case 'a_landw':return dupRegions(p).some(r=>!boostCount(p,r))?0.5:0;
    case 'a_buerger':return 2; case 'a_archiv':return 0.3; case 'a_dogma':return 4;
  }
  return 1.5;
}
function mwSpecial(p,o,mv){const g=botGoals(p),G=g[0];if(!G)return null;const need=G.cost;
  if(G.miss>0){ // Allmende, Hospital: Stern gegen den fehlenden Rohstoff
    for(const m of mv)if(m.a.type==='commons'&&(need[m.a.get]||0)>have(p,m.a.get)&&have(p,m.a.give)>(need[m.a.give]||0))return m.a;
    if(stars(p)>=2)for(const m of mv)if(m.a.type==='hospital'&&m.a.op==='trade')return m.a;}
  return null;}
function mwSearchCost(p){const c=searchCost(p);if(!c)return 0;const g=botGoals(p)[0],need=g?g.cost:{};let sp=0;for(const r of RK)sp+=Math.max(0,have(p,r)-(need[r]||0));return c*MWW.srchPay+(sp<c?(c-sp)*0.8:0);}
function mwPick(p,c){return c[0];}
function mwOffer(p,o,cost,mv){if(vp(p)>=winVP()-1)return null;let b=null,bs=0;for(const m of mv){if(m.a.type!=='offer')continue;const gv=Object.keys(m.a.give)[0],gt=Object.keys(m.a.get)[0];if(m.a.give[gv]!==1||m.a.get[gt]!==1)continue;if((cost[gt]||0)<=have(p,gt)||have(p,gv)-(cost[gv]||0)<1||botMem.asked.includes(gt))continue;const t=mwTradeEval(p,m.a.give,m.a.get);if(t.net<=0)continue;const s=t.net;if(s>bs){bs=s;b=m.a}}if(b)botMem.asked.push(Object.keys(b.get)[0]);return b;}
// ================= Meister-Wissen: Gedächtnis =================
// Beim Durchsehen eines Stapels bleibt die Reihenfolge erhalten. Wer einen Stapel gesehen hat, kennt ihn also weiter.
// S.mwK[pi] = je Stapel Liste [uid, key|null] in Reihenfolge. Karten, die der Gegner beim Suchen aus der Mitte nimmt, bleiben als Vermutung stehen.
function mwKnow(pi) {
  const a = S.mwK || (S.mwK = [[], []]), k = a[pi], n = S.stacks.length;
  for (let i = 0; i < n; i++) {
    const cur = S.stacks[i]; let L = k[i] || (k[i] = []);
    if (L.length !== cur.length || (cur.length && (L[0][0] !== cur[0].uid || L[L.length - 1][0] !== cur[cur.length - 1].uid))) {
      const pos = new Map(cur.map((c, j) => [c.uid, j])); while (L.length && !pos.has(L[0][0])) L.shift();
      let last = -1; for (const e of L) { const j = pos.get(e[0]); if (j !== undefined && j > last) last = j; }
      for (let j = last + 1; j < cur.length; j++) L.push([cur[j].uid, null]);
    }
    const t = S.reveal && cur[0] && S.reveal[i] === cur[0].uid; if (t && L[0]) L[0][1] = cur[0].key;
  }
  return k;
}
function mwSee(pi, i, cards) { const k = mwKnow(pi)[i], m = new Map(cards.map(c => [c.uid, c.key])); if (cards.length >= S.stacks[i].length) { mwKnowSet(pi, i, cards); return; } for (const e of k) if (m.has(e[0])) e[1] = m.get(e[0]); }
function mwKnowSet(pi, i, cards) { S.mwK[pi][i] = cards.map(c => [c.uid, c.key]); }
function mwPut(pi, uid, key, i) { const k = mwKnow(pi)[i], e = k.find(x => x[0] === uid); if (e) e[1] = key; } // selbst unter einen Stapel gelegte Karte

// ================= Schnittstelle =================
const mwOn = () => MW_USE || (SIM > 0 && S.difficulty === 'master');
let MW_USE = 0, MW_G = null, MW_GP = null; // Zielliste nur innerhalb einer Entscheidung zwischenspeichern
const msCardValue = (p, key, site) => mwCardValue(p, key, site);
{ const cv = cardValue, bg = botGoals; cardValue = function (p, key, site) { return mwOn() ? mwCardValue(p, key, site) : cv(p, key); };
  botGoals = function (p) { if (!mwOn()) return bg(p); if (MW_GP === p && MW_G) return MW_G; const g = mwGoalsRaw(p); if (MW_GP === p) MW_G = g; return g; }; }
function msPolicy(pi, mv) { // Aktion oder null (dann gilt der bisherige Weg); mv = legalMoves(pi).moves
  if (!mv || !mv.length) return null; MW_GP = P(pi); MW_G = null; try { return mwPolicy0(pi, mv); } finally { MW_GP = null; MW_G = null; } }
{ // Tempo: Der Erwartungswert der ungesehenen Karten ändert sich im Kopf kaum; je Spielstand (Punkte, Ausbau) nur einmal rechnen
  const mp = mwPool; let id = '', memo = {};
  mwPool = function (p) { if (!SIM) return mp(p); if (id !== S.gid || Object.keys(memo).length > 200) { id = S.gid; memo = {}; }
    let k = p.idx + ':' + vp(p) + ':' + vp(S.players[1 - p.idx]) + ':' + stars(p) + ':' + (S.turn >> 2) + ':'; for (const c of p.cols) if (c.k === 'S') k += (c.level || 0) + (c.citadel ? 'z' : '') + (c.metro ? 'm' : '') + (c.sites ? (c.sites.t1 ? 1 : 0) + (c.sites.b1 ? 1 : 0) + (c.sites.t2 ? 1 : 0) + (c.sites.b2 ? 1 : 0) : 0);
    return memo[k] || (memo[k] = mp(p)); };
}
