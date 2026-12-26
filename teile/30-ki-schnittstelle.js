// ================= KI-Schnittstelle (Claude & Ersatz-KI) =================
const SITE_TXT = { t1: 'oben', b1: 'unten', t2: 'oben außen', b2: 'unten außen' };
const regTxt = r => `${RES[r.res].reg}[${r.num}]`;
function cardShort(key) { if (SIM) return ''; const d = CARDS[key]; const st = [d.sp != null && d.sub === 'knight' ? `Stärke ${d.sp}` : '', d.tp ? `Turnier ${d.tp}` : '', d.hp ? `Handel ${d.hp}` : '', d.vp ? `${d.vp} SP` : ''].filter(Boolean).join(', '); return `${d.name}${st ? ' (' + st + ')' : ''}`; }
function cardFull(key) { if (SIM) return ''; const d = CARDS[key]; return `${cardShort(key)}${d.cost ? ' – Kosten ' + costText(costOf(d.cost)) : ''}${d.color ? ' – ' + (d.color === 'red' ? 'nur Stadt' : 'Siedlung/Stadt') : ''}: ${d.text || ''}`; }
function placeMoves(p, c, add) {
  for (const st of legalSites(p, c.key)) {
    const host = st.on !== undefined ? P(st.on) : p, nb = st.site === 'metro' ? 'Metropole' : siteRegions(host, st.col, st.site).map(regTxt).join(' & ') || 'keine Landschaft';
    const a = { type: 'place', uid: c.uid, col: st.col, site: st.site }; if (st.on !== undefined) a.on = st.on;
    add(`Baue ${cardShort(c.key)} für ${costText(effCost(p, c.key)) || 'kostenlos'} – ${st.on !== undefined && st.on !== p.idx ? 'beim Gegner, ' : ''}Spalte ${st.col} ${SITE_TXT[st.site] || st.site} (neben ${nb})`, a);
  }
}
function legalMoves(pi) {
  const out = []; const p = P(pi), o = opp(pi);
  const add = (desc, a) => out.push({ desc, a });
  if (S.winner !== null) return { moves: out };
  if (S.prompts.length) {
    const pr = S.prompts[0]; if (pr.player !== pi) return { moves: out };
    const opts = promptOptions(pr); const ans = (d, v) => add(d, { type: 'answer', value: v });
    if (MULTI[pr.kind]) {
      const n = Math.min(MULTI[pr.kind](pr), opts.length);
      let mv;
      if (pr.kind === 'scout') mv = S.regionStack.map((r, i) => ({ desc: `${RES[r[0]].reg}[${r[1]}]`, v: i }));
      else if (pr.kind === 'probe') mv = o.hand.map(c => ({ desc: cardFull(c.key), v: c.uid }));
      else mv = (pr.kind === 'archive' ? S.stacks[pr.stack].slice(0, 6) : S.stacks[pr.stack]).map(c => ({ desc: cardFull(c.key), v: c.uid }));
      return { moves: mv, multi: n, prompt: pr };
    }
    switch (pr.kind) {
      case 'gain': opts.forEach(r => ans(`Nimm 1 ${RES[r].n} (du hast ${have(p, r)})`, r)); if (pr.optional) ans('Verzichten', 'stop'); break;
      case 'steal': opts.forEach(r => ans(`Nimm dem Gegner 1 ${RES[r].n} (er hat ${have(o, r)}, du ${have(p, r)})`, r)); if (pr.optional) ans('Keinen weiteren nehmen', 'stop'); break;
      case 'give': opts.forEach(r => ans(`Gib dem Gegner 1 ${RES[r].n} (du hast ${have(p, r)})`, r)); break;
      case 'pay': opts.forEach(r => ans(`Gib 1 ${RES[r].n} ab (du hast ${have(p, r)})`, r)); break;
      case 'number': [1, 2, 3, 4, 5, 6].forEach(n => ans(`Ertrag ${n} (deine: ${regionsOf(p).filter(r => r.num === n).map(regTxt).join(', ') || '–'}; Gegner: ${regionsOf(o).filter(r => r.num === n).map(regTxt).join(', ') || '–'})`, n)); break;
      case 'startStack': opts.forEach(i => ans(`Stapel ${i + 1} durchsehen (${S.stacks[i].length} Karten)`, i)); break;
      case 'refill': if (patronOk(p)) ans('Haus des Mäzens: 1 Gold zahlen und 1 Kunstwerk aus der Ablage holen', { how: 'patron' }); opts.forEach(i => { ans(`Oberste (unbekannte) Karte von Stapel ${i + 1} ziehen`, { how: 'draw', stack: i }); if (totalRes(p) >= searchCost(p)) ans(`Stapel ${i + 1} gezielt durchsuchen (kostet ${searchCost(p)} Rohstoffe)`, { how: 'search', stack: i }); }); break;
      case 'search': case 'builderTake': S.stacks[pr.stack].filter(c => c.uid !== pr.exclude).forEach(c => ans(`Nimm ${cardFull(c.key)}`, c.uid)); break;
      case 'discard': p.hand.filter(c => c.uid !== pr.exclude).forEach(c => SI().forEach(s => ans(`Lege ${CARDS[c.key].name} unter Stapel ${s + 1}`, { uid: c.uid, stack: s }))); break;
      case 'regionOrder': ans(`${regTxt({ res: pr.regs[0][0], num: pr.regs[0][1] })} oben, ${regTxt({ res: pr.regs[1][0], num: pr.regs[1][1] })} unten`, 0); ans(`${regTxt({ res: pr.regs[1][0], num: pr.regs[1][1] })} oben, ${regTxt({ res: pr.regs[0][0], num: pr.regs[0][1] })} unten`, 1); break;
      case 'useScout': ans('Ja, Kundschafter spielen: 2 Landschaften selbst aussuchen', 'yes'); ans('Nein, 2 Landschaften verdeckt ziehen', 'no'); break;
      case 'defend': ans(`„${CARDS[pr.card].name}“ ausspielen (Angreifer gewinnt dann nur bei 1–2)`, 'play'); ans('Nicht reagieren', 'no'); break;
      case 'pickOpp': { for (const host of [p, o]) boardCards(host).filter(x => opts.includes(x.card.uid)).forEach(x => ans(`${cardShort(x.card.key)} (liegt bei ${host.name})`, x.card.uid)); break; }
      case 'sigis': ans('Sigismund spielen: alle Handelsflotten schützen', 'play'); ans('Nicht spielen', 'no'); break;
      case 'wagonType': opts.forEach(r => ans(`Wagner: ${resN(r, 2)} in diesem Zug verschiebbar`, r)); break;
      case 'goldFill': regionsOf(p).filter(r => opts.includes(r.id)).forEach(r => ans(`${regTxt(r)} von ${r.amt} auf 3 Gold`, r.id)); break;
      case 'starUse': ans(pr.why === 'gold' ? '1 Stern für 2 Rohstoffe abgeben' : pr.why === 'raeuber' ? 'Lanzenreiter: 1 Stern abgeben und nichts verlieren' : '1 Stern abgeben – das Ereignis bleibt ohne Wirkung', 'yes'); ans('Nein, Stern behalten', 'no'); break;
      case 'stage': regionsOf(p).filter(r => opts.includes(r.id)).forEach(r => ans(`1 Rohstoff aus ${regTxt(r)} gegen 1 Stern`, r.id)); break;
      case 'courage': if (opts.includes('stars')) ans('Der Gegner gibt dir 2 Sterne', 'stars'); if (opts.includes('cards')) ans(`Der Gegner schiebt ${Math.min(o.hand.length, vp(o) - vp(p))} Handkarte(n) unter die Stapel`, 'cards'); break;
      case 'tjost': (pr.step === 1 ? p : o) && boardCards(pr.step === 1 ? p : o).filter(x => opts.includes(x.card.uid)).forEach(x => ans(`${pr.step === 1 ? 'Eigener' : 'Gegnerischer'} Ritter: ${cardShort(x.card.key)}`, x.card.uid)); break;
      case 'growth': opts.forEach(i => ans(`Siedlung in Spalte ${i} zur Stadt ausbauen (2 Erz, 1 Getreide)`, i)); break;
      case 'fillRes': regionsOf(p).filter(r => opts.includes(r.id)).forEach(r => ans(`${regTxt(r)} von ${r.amt} auf 3 Rohstoffe`, r.id)); break;
      case 'landReform': regionsOf(p).filter(r => opts.includes(r.id)).forEach(r => ans(`${pr.step === 1 ? 'Erste' : 'Zweite'} Landschaft: ${regTxt(r)} mit ${r.amt} Rohstoff(en)`, r.id)); break;
      case 'monopoly': opts.forEach(r => ans(`Bis zu 3 ${resN(r, 3)} nehmen (Gegner hat ${have(o, r)})`, r)); break;
      case 'pawn': pawnTargets(p).forEach(x => ans(`${cardShort(x.card.key)} verpfänden`, x.card.uid)); break;
      case 'pawnKeep': opts.forEach(r => ans(`1 ${RES[r].n} nicht zurückbekommen`, r)); break;
      case 'triumphOr': opts.forEach(v => ans(v === 'arch' ? 'Triumphbogen 1 Siegpunkt höher drehen' : '2 Rohstoffe nach Wahl nehmen', v)); break;
      case 'voyage': opts.forEach(r => ans(`Bis zu 3 ${resN(r, 3)} nehmen (du hast ${have(p, r)})`, r)); break;
      case 'helpRegion': helpTargets(p).forEach(r => ans(`${regTxt(r)} von ${r.amt} auf 3 Rohstoffe`, r.id)); break;
      case 'dogma': dogmaTargets(o).forEach(x => ans(`Dogma auf ${cardShort(x.card.key)} des Gegners`, x.card.uid)); break;
      case 'spy': o.hand.filter(c => opts.includes(c.uid)).forEach(c => ans(`Nimm ${cardFull(c.key)}`, c.uid)); break;
      case 'circle': opts.forEach(u => { const f = findUid(o, u); ans(`Mitnutzen: ${cname(f.col.sites[f.site].key)} des Gegners`, u); }); break;
      case 'banPick': opts.forEach(t => ans(`Kirchenbann auf ${t === 'd' ? 'den Ablagestapel' : 'Stapel ' + (t + 1) + ' (' + S.stacks[t].length + ' Karten)'}`, t)); break;
      case 'stackPick': opts.forEach(i => ans(`Stapel ${i + 1} (${S.stacks[i].length} Karten)`, i)); break;
      case 'envoy': opts.forEach(u => ans(`Nimm aus dem Ablagestapel: ${cardFull(S.discard.find(c => c.uid === u).key)}`, u)); break;
      case 'medicus': ans('Medicus spielen: Seuche verschont deine Städte', 'play'); ans('Nicht spielen', 'no'); break;
      case 'redraw': ans('Gezogene Karte behalten', 'keep'); ans('Mit der Heiligen Stätte zurücklegen und neu ziehen', 'back'); break;
      case 'pickRegion': { const own = pr.step === 1 ? p : o; borderRegions(own).forEach(r => ans(`${pr.step === 1 ? 'Gib' : 'Nimm'} ${regTxt(r)} mit ${r.amt} Rohstoff(en)`, r.id)); break; }
      case 'palace': ans('1 Rohstoff nach Wahl nehmen', 'res'); S.discard.filter(c => CARDS[c.key]).forEach(c => ans(`Aus dem Ablagestapel: ${cardFull(c.key)}`, c.uid)); break;
      case 'builderStack': opts.forEach(i => ans(`Stapel ${i + 1} durchsehen und tauschen`, i)); ans('Nicht tauschen', 'skip'); break;
      case 'offer': {
        ans(`Annehmen: du bekommst ${costText(pr.give)} und gibst ${costText(pr.get)}`, 'yes'); ans('Ablehnen', 'no');
        if ((pr.depth || 0) < 4) { let k = 0; for (const g of RK) if (have(p, g) > 0 && canGain(o, g)) for (const t of RK) if (t !== g && have(o, t) > 0 && canGain(p, t) && k < 24) { k++; ans(`Gegenangebot: du gibst 1 ${RES[g].n} und willst 1 ${RES[t].n}`, { counter: { give: { [g]: 1 }, get: { [t]: 1 } } }); } }
        break;
      }
      default: opts.forEach(v => ans(`${pr.kind}: ${typeof v === 'object' ? JSON.stringify(v) : v}`, v));
    }
    return { moves: out, prompt: pr };
  }
  if (S.active !== pi) return { moves: out };
  if (S.phase === 'roll') {
    add('Würfeln', { type: 'roll' });
    p.hand.filter(c => canPlayAction(p, c)).forEach(c => add(`Vor dem Wurf: ${CARDS[c.key].name} spielen (Ertragszahl selbst bestimmen)`, { type: 'play', uid: c.uid }));
    spellMoves(p).forEach(x => add(`Zauber sprechen: ${CARDS[x.card.key].name}`, { type: 'spell', uid: x.card.uid }));
  } else if (S.phase === 'action') {
    for (const c of p.hand) {
      const d = CARDS[c.key];
      if (canPlace(p, c)) placeMoves(p, c, add);
      if (canPlayAction(p, c)) add(`Spiele ${d.name}: ${d.text}`, { type: 'play', uid: c.uid });
    }
    for (const c of openPlaceable(p)) placeMoves(p, c, add);
    for (const k of Object.keys(S.bans || {})) if (S.bans[k].owner !== pi && have(p, 'gold') >= 3) add(`Kirchenbann auf ${k === 'd' ? 'dem Ablagestapel' : 'Stapel ' + (+k + 1)} für 3 Gold aufheben`, { type: 'unban', target: k });
    for (const x of boardCards(p)) { const d = CARDS[x.card.key]; if (x.card.guest !== undefined) continue;
      if (d.post && x.card.postT !== S.turn && live(x)) { const c = p.cols[x.col]; if (c.top.amt && c.bot.amt < 3) add(`Handelsposten: 1 ${RES[c.top.res].n} → 1 ${RES[c.bot.res].n}`, { type: 'post', uid: x.card.uid, dir: 'down' }); if (c.bot.amt && c.top.amt < 3) add(`Handelsposten: 1 ${RES[c.bot.res].n} → 1 ${RES[c.top.res].n}`, { type: 'post', uid: x.card.uid, dir: 'up' }); }
      if (d.hpMake) { const r = siteRegions(p, x.col, x.site)[0]; if (r && r.amt >= 2 && x.card.hpStore < 3) add(`${d.name}: 2 ${resN(d.hpMake, 2)} in 1 Handelspunkt umwandeln`, { type: 'dye', uid: x.card.uid, op: 'make' }); if (x.card.hpStore > 0 && totalRes(o)) add(`${d.name}: 1 Handelspunkt einlösen, 1 Rohstoff vom Gegner fordern`, { type: 'dye', uid: x.card.uid, op: 'claim' }); }
      if (d.stash && live(x)) { RK.filter(r => have(p, r) > 0 && (!x.card.stash || (x.card.stash.res === r && x.card.stash.n < 2))).forEach(r => add(`${d.name}: 1 ${RES[r].n} einlagern`, { type: 'stash', uid: x.card.uid, res: r })); if (x.card.stash) add(`${d.name} leeren (${x.card.stash.n} ${resN(x.card.stash.res, x.card.stash.n)})`, { type: 'unstash', uid: x.card.uid }); }
      if (x.card.pawn && canAfford(p, costOf(d.cost))) add(`${d.name} beim Pfandleiher auslösen (${costText(costOf(d.cost))})`, { type: 'redeem', uid: x.card.uid });
      if (d.richard && x.card.builtTurn !== S.turn && have(p, 'gold') >= 1 && hitKnights(o).length && actionsAllowed()) add('Richard für 1 Gold zum Schwarzen Ritter machen', { type: 'richard', uid: x.card.uid });
    }
    if (zdOn()) {
      for (const x of wizards(p)) for (let n = 1; n <= chargeable(p, x); n++) add(`${CARDS[x.card.key].name} mit ${n} ${resN(wizRegion(p, x).res, n, 'dat')} aufladen (Zauberkraft ${x.card.mana || 0} → ${(x.card.mana || 0) + n})`, { type: 'charge', uid: x.card.uid, n });
      spellMoves(p).forEach(x => add(`Zauber sprechen: ${CARDS[x.card.key].name} (${CARDS[x.card.key].mk} Zauberkraft) – ${CARDS[x.card.key].text}`, { type: 'spell', uid: x.card.uid }));
      for (const m of boardCards(p)) { const d = CARDS[m.card.key]; if (m.card.guest !== undefined || !live(m) || m.card.useT === S.turn) continue;
        if (d.zmill && have(p, 'gold') >= 1) wizards(p).filter(w => (w.card.mana || 0) < 3).forEach(w => add(`Zaubermühle: 1 Gold → ${CARDS[w.card.key].name} +1 Zauberkraft`, { type: 'zmill', uid: m.card.uid, wiz: w.card.uid }));
        if (d.kitchen && magicOf(p) >= 1) add('Zauberküche: 1 Zauberkraft zahlen und würfeln (3–6: 1 Rohstoff, 1: Küche explodiert)', { type: 'zkitchen', uid: m.card.uid }); }
    }
    if (hasCard(p, 'g_wirt') && have(p, 'gold') >= 1) add('Wirtshaus: 1 Gold zahlen und würfeln (4–6: 1 Rohstoff)', { type: 'tavern' });
    if (hasCard(p, 'r_hospital') && S.hospT !== S.turn) { if (stars(p) < starCap(p)) add('Hospital: 1 Stern erhalten', { type: 'hospital', op: 'gain' }); if (stars(p) >= 1 && RK.some(r => canGain(p, r))) add('Hospital: 1 Stern gegen 1 Rohstoff', { type: 'hospital', op: 'trade' }); }
    if (hasCard(p, 'g_allmende') && S.commT !== S.turn && stars(p) >= 1) RK.filter(r => have(p, r) > 0).forEach(g => RK.filter(r => r !== g && canGain(p, r)).forEach(r => add(`Allmende: 1 Stern abgeben, 1 ${RES[g].n} gegen 1 ${RES[r].n}`, { type: 'commons', give: g, get: r })));
    if (stars(p) >= 3 && discardOpen(pi) && S.discard.some(c => CARDS[c.key] && CARDS[c.key].kind === 'action' && !isAttackAct(CARDS[c.key]))) add('3 Sterne abgeben: neutrale oder Schutz-Aktionskarte aus der Ablage nehmen', { type: 'starCard' });
    stageMoves(p).forEach(i => add(`Wanderbühne auf die Straße in Spalte ${i} versetzen (1 Rohstoff → 1 Stern)`, { type: 'stageMove', col: i }));
    if (stars(p) >= 2) for (const side of ['L', 'R']) { if (!canRoad(p, side) && canRoad(p, side, true)) add(`Straße am ${side === 'L' ? 'linken' : 'rechten'} Ende mit 2 Sternen bauen (1 Rohstoff weniger)`, { type: 'build', what: 'road', side, star: true }); if (!canSettlement(p, side) && canSettlement(p, side, true)) add(`Siedlung am ${side === 'L' ? 'linken' : 'rechten'} Ende mit 2 Sternen gründen (1 Rohstoff weniger)`, { type: 'build', what: 'settlement', side, star: true }); }
    if (hasCard(p, 'r_basar') && S.basarT !== S.turn) RK.filter(r => r !== 'gold' && have(p, r) > 0 && canGain(o, r) && RK.some(q => q !== 'gold' && q !== r && have(o, q) > 0 && canGain(p, q))).forEach(r => add(`Basar: dem Gegner 1 ${RES[r].n} geben, er gibt 1 anderen zurück`, { type: 'bazaar', give: r }));
    if (hasCard(p, 'r_schreib') && S.scribed !== S.turn) SI().forEach(i => { if (S.stacks[i].length && stackOpen(pi, i)) add(`Schreibstube: oberste Karte von Stapel ${i + 1} ziehen`, { type: 'scribe', stack: i }); });
    if (hasCard(p, 'r_bruder') && RK.some(r => canGain(p, r))) p.hand.filter(c => CARDS[c.key].kind === 'action').forEach(c => add(`${CARDS[c.key].name} an die Bruderschaft verkaufen (1 Rohstoff)`, { type: 'sell', uid: c.uid }));
    if (goodsFull(p, 'x_tuch') && S.clothT !== S.turn) RK.filter(r => have(p, r) >= 2).forEach(r => add(`Tuchtausch: 2 ${resN(r, 2)} gegen 2 andere Rohstoffe`, { type: 'cloth', give: r }));
    for (const x of boardCards(p)) if (CARDS[x.card.key].sven && x.card.guest === undefined && x.card.builtTurn !== S.turn && have(p, 'gold') >= 1 && totalRes(o) > 0 && actionsAllowed()) add('Sven für 1 Gold zum Händler machen', { type: 'sven', uid: x.card.uid });
    for (const x of boardCards(p)) if (CARDS[x.card.key].brew && x.card.builtTurn !== S.turn && have(p, 'gold') >= 1) add(`Brauerei für 1 Gold drehen (jetzt ${x.card.rot ? '3 Stärke' : '2 Handel'})`, { type: 'rotate', uid: x.card.uid });
    for (const side of ['L', 'R']) {
      const nm = side === 'L' ? 'linken' : 'rechten';
      if (canRoad(p, side)) add(`Baue Straße am ${nm} Ende (${costText(COST.road)})`, { type: 'build', what: 'road', side });
      if (canSettlement(p, side)) {
        add(`Gründe Siedlung am ${nm} Ende (${costText(COST.settlement)}; +1 SP, 2 neue Landschaften)`, { type: 'build', what: 'settlement', side });
      }
    }
    p.cols.forEach((c, i) => { if (canCity(p, i)) add(`Baue Siedlung in Spalte ${i} zur Stadt aus (${costText(COST.city)}; +1 SP, 2 Bauplätze mehr)`, { type: 'build', what: 'city', col: i }); });
    for (const g of RK) { const r = tradeRate(p, g); if (have(p, g) < r) continue; for (const t of RK) if (t !== g && canGain(p, t)) add(`Tausche ${r} ${resN(g, r)} gegen 1 ${RES[t].n}`, { type: 'trade', give: g, get: t }); }
    const hardMode = S.difficulty === 'hard' || S.difficulty === 'master';
    if (!SIM && S.offers < (hardMode ? 2 : 1)) for (const g of RK) for (const t of RK) {
      if (t === g || !canGain(p, t) || !canGain(o, g)) continue;
      if (have(p, g) >= 1 && have(o, t) >= 1) add(`Dem Gegner anbieten: 1 ${RES[g].n} gegen 1 ${RES[t].n}`, { type: 'offer', give: { [g]: 1 }, get: { [t]: 1 } });
      if (hardMode && have(p, g) >= 2 && have(o, t) >= 1) add(`Dem Gegner anbieten: 2 ${resN(g, 2)} gegen 1 ${RES[t].n} (besser als 3:1)`, { type: 'offer', give: { [g]: 2 }, get: { [t]: 1 } });
      if (hardMode && have(p, g) >= 1 && have(o, t) >= 2) add(`Dem Gegner anbieten: 1 ${RES[g].n} gegen 2 ${resN(t, 2)} (für dich günstig)`, { type: 'offer', give: { [g]: 1 }, get: { [t]: 2 } });
    }
    add('Aktionsphase beenden (danach Hand auffüllen)', { type: 'endActions' });
  } else if (S.phase === 'exchange') {
    if (!S.exchanged) for (const c of p.hand) for (let s = 0; s < S.stacks.length; s++) if (S.stacks[s].length && stackOpen(pi, s) && (reform() || stackOpen(pi, (s + 1) % S.stacks.length))) {
      add(`${CARDS[c.key].name} unter Stapel ${s + 1} legen und dessen oberste Karte ziehen`, { type: 'exchange', uid: c.uid, under: s, how: 'draw', from: s });
      if (totalRes(p) >= searchCost(p)) add(`${CARDS[c.key].name} austauschen: Stapel ${s + 1} gezielt durchsuchen (${searchCost(p)} Rohstoffe)`, { type: 'exchange', uid: c.uid, under: reform() ? s : (s + 1) % S.stacks.length, how: 'search', from: s });
    }
    add('Zug beenden', { type: 'endTurn' });
  }
  return { moves: out };
}
