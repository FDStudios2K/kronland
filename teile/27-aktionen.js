// ---------- Aktionen ----------
function playCard(pi, uid) {
  const p = P(pi), o = opp(pi), i = p.hand.findIndex(c => c.uid === uid); if (i < 0) return;
  const c = p.hand[i];
      if (stuetzOn(p) && (S.actN || 0) >= 1) { spend(p, 'gold', 1); log(tl(`${p.name} zahlt wegen des Barbarenstützpunkts 1 Gold.`, `${p.name} pays 1 gold because of the Barbarian Stronghold.`)); }
      S.actN = (S.actN || 0) + 1;
      p.hand.splice(i, 1); if (c.key !== 'a_bann' && c.key !== 'a_dogma' && c.key !== 'a_hexe') S.discard.push(c); log(tl(`${p.name} spielt „${cname(c.key)}“.`, `${p.name} plays “${cname(c.key)}”.`));
      if (hasCard(o, 'r_bischof')) { const g = gain(o, 'gold', 1); if (g) log(tl(`${o.name} erhält 1 Gold durch den Bischofssitz.`, `${o.name} receives 1 gold from the Bishop's Palace.`)); }
      const d = CARDS[c.key];
      if (d.mk) payMagic(p, d.mk);
      if (d.set === 'zd' && zdPlay(pi, c)) return;
      if (c.key === 'a_stern') S.prompts.push({ kind: 'number', player: pi });
      else if (d.attack) {
        S.attack = { by: pi, card: c.key, defended: false, roll: null };
        const def = o.hand.find(h => CARDS[h.key].defend && CARDS[h.key].defend.includes(c.key));
        if (def) S.prompts.push({ kind: 'defend', player: o.idx, card: def.key, attackCard: c.key });
        else S.tasks.push({ type: 'attackRoll' });
      }
      else if (c.key === 'a_fuhr') S.prompts.push({ kind: 'pay', player: pi, n: 2, title: tl('Karawane: Gib 2 Rohstoffe ab', 'Caravan: give up 2 resources'), then: { type: 'promptGain', p: pi, n: 2, title: tl('Karawane: Nimm 2 Rohstoffe', 'Caravan: take 2 resources') } });
      if (['a_hausierer', 'a_gewuerz'].includes(c.key)) chapelGain(o);
      if (c.key === 'a_hausierer') S.prompts.push({ kind: 'steal', player: pi, n: 2, optionalAfter: true, title: tl('Händler: Nimm dem Gegner 1 oder 2 Rohstoffe ab', 'Merchant: take 1 or 2 resources from your opponent'), then: { type: 'promptGive', p: pi, title: tl('Händler: Gib dem Gegner 1 Rohstoff', 'Merchant: give your opponent 1 resource') } });
      else if (c.key === 'a_spitzel') {
        let blocked = false;
        const tower = hasCard(o, 'g_wacht'), wall = hasCard(o, 'g_mauer');
        if (tower || wall) { const r = die(); S.dice.attack = r; delete S.dice.duel; S.dice.roll++; blocked = (tower && r <= 2) || (wall && r >= 3); const by = [tower ? tl('Wachturm', 'Watchtower') : '', wall ? cname('g_mauer') : ''].filter(Boolean).join(tl(' und ', ' and ')); log(tl(`${o.name} würfelt für ${by}: ${r} – ${blocked ? 'der Spion wird entdeckt!' : 'der Spion kommt durch.'}`, `${o.name} rolls for ${by}: ${r} – ${blocked ? 'the Spy is caught!' : 'the Spy gets through.'}`)); pushFx({ t: 'attack', ok: !blocked, by: pi, card: c.key }); }
        if (!blocked) S.prompts.push({ kind: 'spy', player: pi, title: tl('Spion: Nimm dir eine Handkarte des Gegners', 'Spy: take one of your opponent\'s hand cards') });
      }
      else if (c.key === 'a_hofdame') S.prompts.push({ kind: 'pickOpp', player: o.idx, target: 'self', dest: 'discard', cand: hireable(o, 'a_hofdame').map(x => x.card.uid), title: tl(`${d.name}: Welchen deiner Ritter nimmst du ganz aus dem Spiel?`, `${d.name}: which of your knights do you remove from the game?`) });
      else if (c.key === 'a_gewuerz') S.prompts.push({ kind: 'steal', player: pi, n: 2, title: tl(`${d.name}: Nimm dem Gegner 2 Rohstoffe ab`, `${d.name}: take 2 resources from your opponent`) });
      else if (c.key === 'a_bann') S.prompts.push({ kind: 'banPick', player: pi, uid: c.uid });
      else if (c.key === 'a_bestech') { spend(p, 'gold', 3); S.prompts.push({ kind: 'pickOpp', player: pi, target: 'opp', dest: 'bribe', cand: hireable(o, 'a_bestech').map(x => x.card.uid), title: tl(`${d.name}: Welchen Ritter des Gegners holst du in dein Fürstentum?`, `${d.name}: which opposing knight do you bring into your principality?`) }); }
      else if (c.key === 'a_hochzeit') { const n = Math.min(have(o, 'gold'), goldRoom(p)); spend(o, 'gold', n); gain(p, 'gold', n); pushFx({ t: 'coin' }); log(tl(`${d.name}: ${o.name} schenkt ${p.name} ${n} Gold.`, `${d.name}: ${o.name} gives ${p.name} ${n} gold.`)); }
      else if (c.key === 'a_kanzler') S.prompts.push({ kind: 'stackPick', player: pi, purpose: 'kanzler', title: tl(`${d.name}: Von welchem Stapel nimmst du die obersten 3 Karten?`, `${d.name}: from which stack do you take the top 3 cards?`) });
      else if (c.key === 'a_rat') S.prompts.push({ kind: 'discard', player: pi, force: true, title: tl(`${d.name}: Welche Handkarte schiebst du unter einen Stapel?`, `${d.name}: which hand card do you slide under a stack?`), then: { type: 'pushPrompt', prompt: { kind: 'stackPick', player: pi, purpose: 'rat', title: tl(`${d.name}: Aus welchem Stapel suchst du dir 2 Karten aus?`, `${d.name}: from which stack do you pick 2 cards?`) } } });
      else if (c.key === 'a_archiv') S.prompts.push({ kind: 'stackPick', player: pi, purpose: 'archiv', title: tl(`${d.name}: Welchen Stapel ordnest du neu?`, `${d.name}: which stack do you rearrange?`) });
      else if (c.key === 'a_gesandt') S.prompts.push({ kind: 'envoy', player: pi, exclude: c.uid });
      else if (c.key === 'a_altwiss') S.prompts.push({ kind: 'envoy', player: pi, only: 'nobuild', exclude: c.uid, title: tl(`${d.name}: Welche Karte holst du dir aus dem Ablagestapel?`, `${d.name}: which card do you take from the discard pile?`) });
      else if (c.key === 'a_sigis') S.prompts.push({ kind: 'envoy', player: pi, only: 'fleet', title: tl(`${d.name}: Welche Handelsflotte holst du zurück?`, `${d.name}: which trade fleet do you take back?`) });
      else if (c.key === 'a_anton') { spend(p, 'gold', 1); S.prompts.push({ kind: 'gain', player: pi, n: 2, types: RK.filter(r => r !== 'gold'), title: tl(`${d.name}: 2 Rohstoffe für dein Gold`, `${d.name}: 2 resources for your gold`) }); }
      else if (c.key === 'a_feldzug') S.prompts.push({ kind: 'triumphOr', player: pi, title: tl(`${d.name}: 2 Rohstoffe nach Wahl`, `${d.name}: 2 resources of your choice`) });
      else if (c.key === 'a_dogma') S.prompts.push({ kind: 'dogma', player: pi, uid: c.uid });
      else if (c.key === 'a_eryn') S.prompts.push({ kind: 'gain', player: pi, n: Math.min(4, vp(o) - vp(p)), title: tl(`${d.name}: Rohstoffe nach Wahl`, `${d.name}: resources of your choice`) });
      else if (c.key === 'a_christ') { S.chris = { p: pi, t: S.turn }; log(tl(`${p.name} tauscht in diesem Zug mit seinen Handelsflotten 1:1.`, `${p.name} trades 1:1 with their trade fleets this turn.`)); }
      else if (c.key === 'a_gunther') S.prompts.push({ kind: 'gain', player: pi, n: 2, title: tl(`${d.name}: 2 Rohstoffe nach Wahl`, `${d.name}: 2 resources of your choice`) });
      else if (c.key === 'a_nachbar') S.prompts.push({ kind: 'helpRegion', player: pi });
      else if (c.key === 'a_buerger') { const n = p.cols.filter(x => x.k === 'S' && x.level === 2).length; S.prompts.push({ kind: 'gain', player: pi, n, title: tl(`${d.name}: ${n} Rohstoff(e) nach Wahl`, `${d.name}: ${n} resource(s) of your choice`) }); }
      else if (c.key === 'a_monopol') S.prompts.push({ kind: 'monopoly', player: pi });
      else if (c.key === 'a_pfand') S.prompts.push({ kind: 'pawn', player: pi });
      else if (c.key === 'a_druck') S.prompts.push({ kind: 'gain', player: pi, n: 2, title: tl(`${d.name}: 2 Rohstoffe nach Wahl`, `${d.name}: 2 resources of your choice`) });
      else if (d.fillRes) S.prompts.push({ kind: 'fillRes', player: pi, res: d.fillRes, card: c.key });
      else if (c.key === 'a_landref') S.prompts.push({ kind: 'landReform', player: pi, step: 1 });
      else if (c.key === 'a_armen') { spend(p, 'gold', 1); const g = addStars(p, 2); log(tl(`${d.name}: ${p.name} zahlt 1 Gold und erhält ${g} Stern(e).`, `${d.name}: ${p.name} pays 1 gold and receives ${g} star(s).`)); }
      else if (d.art) { const g = addStars(p, artStars(p, c.key)); log(tl(`${d.name}: ${p.name} erhält ${g} Stern(e).`, `${d.name}: ${p.name} receives ${g} star(s).`)); }
      else if (c.key === 'a_guido') { const i = S.discard.map((x, k) => [x, k]).filter(([x]) => x.uid !== c.uid && CARDS[x.key] && CARDS[x.key].kind === 'action' && CARDS[x.key].attack).map(([, k]) => k).pop() ?? -1; if (i < 0) { log(tl('Keine andere Angriffskarte in der Ablage.', 'No other attack card in the discard pile.')); } else { const [x] = S.discard.splice(i, 1); delete x.fresh; p.hand.push(x); log(tl(`${d.name}: ${p.name} holt ${cname(x.key)} aus der Ablage.`, `${d.name}: ${p.name} takes ${cname(x.key)} from the discard pile.`)); } }
      else if (c.key === 'a_courage') S.prompts.push({ kind: 'courage', player: pi });
      else if (c.key === 'a_tjost') S.prompts.push({ kind: 'tjost', player: pi, step: 1 });
      else if (c.key === 'a_wachstum') S.prompts.push({ kind: 'growth', player: pi });
      else if (c.key === 'a_grenz') S.prompts.push({ kind: 'pickRegion', player: pi, step: 1, title: tl(`${d.name}: Welche eigene Landschaft gibst du ab?`, `${d.name}: which of your regions do you give away?`) });
}
function act(pi, a) {
  if (S.winner !== null) return tl('Das Spiel ist vorbei.', 'The game is over.');
  if (S.prompts.length) {
    if (a.type !== 'answer') return tl('Erst muss eine Entscheidung getroffen werden.', 'A decision has to be made first.');
    if (S.prompts[0].player !== pi) return tl('Der andere Spieler ist gefragt.', 'It is the other player\'s decision.');
    if (!validAnswer(S.prompts[0], a.value)) return tl('Ungültige Auswahl.', 'Invalid choice.');
    answerPrompt(a.value); S.ops = (S.ops || 0) + 1; return null;
  }
  if (pi !== S.active) return tl('Du bist nicht am Zug.', 'It is not your turn.');
  const p = P(pi), o = opp(pi);
  switch (a.type) {
    case 'roll': {
      if (S.phase !== 'roll') return tl('Jetzt wird nicht gewürfelt.', 'You cannot roll now.');
      if (S.sandbox && S.sbDice) { if (S.forced === null && S.sbDice.prod) S.forced = S.sbDice.prod; if (!S.evForced && S.sbDice.ev) S.evForced = S.sbDice.ev; }
      const wasForced = S.forced !== null; const prod = wasForced ? S.forced : prodDie(); if (wasForced) stat().forced++; else stat().rolls[prod]++; const evR = DIE_FACES[Math.floor(rnd() * 6)], ev = S.evForced || evR; S.evForced = null;
      S.dice = { prod, ev, roll: S.dice.roll + 1, attack: null }; S.forced = null; S.lastEvent = null; S.lastProd = prod;
      log(tl(`${p.name} würfelt: Ereignis „${FACES[ev].name}“, Ertrag ${prod}.`, `${p.name} rolls: event “${FACES[ev].name}”, production ${prod}.`));
      if (ev === 'karte' && hasCard(o, 'g_vogtei')) S.tasks.push({ type: 'vogteiHit', p: o.idx });
      S.tasks.push({ type: zdOn() ? 'zsFace' : 'face', face: ev }, { type: 'production' }, { type: 'setPhase', phase: 'action' });
      break;
    }
    case 'play': {
      const i = p.hand.findIndex(c => c.uid === a.uid); if (i < 0) return tl('Karte nicht auf der Hand.', 'Card is not in your hand.');
      const c = p.hand[i]; if (!canPlayAction(p, c)) return tl('Diese Karte kann jetzt nicht gespielt werden.', 'This card cannot be played now.');
      showCard(pi, c);
      if (vetoReady(o)) { S.prompts.push({ kind: 'veto', player: o.idx, by: pi, uid: c.uid, key: c.key }); log(tl(`${p.name} will „${cname(c.key)}“ spielen.`, `${p.name} wants to play “${cname(c.key)}”.`)); break; }
      playCard(pi, c.uid);
      break;
    }
    case 'place': {
      if (S.phase !== 'action') return tl('Bauen geht nur in der Aktionsphase.', 'You can only build in the action phase.');
      let i = p.hand.findIndex(c => c.uid === a.uid); const oi = i < 0 ? (S.open || []).findIndex(c => c.uid === a.uid) : -1;
      if (i < 0 && oi < 0) return tl('Karte nicht auf der Hand.', 'Card is not in your hand.');
      const c = i >= 0 ? p.hand[i] : S.open[oi]; if (!canPlace(p, c)) return tl('Kann nicht gebaut werden.', 'Cannot be built.');
      const st = legalSites(p, c.key).find(s => s.col === a.col && s.site === a.site && (s.on ?? pi) === (a.on ?? pi)); if (!st) return tl('Ungültiger Bauplatz.', 'Invalid building site.');
      { const ec = effCost(p, c.key, a.waive); if (!canAfford(p, ec)) return tl('Dafür fehlen dir Rohstoffe.', 'You lack the resources for that.'); payCost(p, ec); } if (CARDS[c.key].mk) payMagic(p, CARDS[c.key].mk, c.key === 'b_stein' ? { cit: stoneCit(p) } : {}); delete c.hex; delete c.useT; delete c.chT; delete c.potion; if (CARDS[c.key].wizard) c.mana = 2; if (CARDS[c.key].stars) addStars(p, -CARDS[c.key].stars); if (i >= 0) p.hand.splice(i, 1); else S.open.splice(oi, 1); c.builtTurn = S.turn; delete c.fresh;
      const dd = CARDS[c.key]; if (dd.hpMake) c.hpStore = 0; if (dd.stash) c.stash = null; if (dd.store) c.store = { id: S.uid++, res: dd.store, num: 0, amt: 0, store: true }; if (dd.goods) c.goods = 0; if (dd.triumph) c.lvl = 0;
      showCard(pi, c);
      if (st.site === 'cit') { p.cols[a.col].citadel = c; log(tl(`${p.name} baut eine Siedlung zur Zitadelle aus.`, `${p.name} upgrades a settlement to a citadel.`)); pushFx({ t: 'city', player: pi, col: a.col }); }
      else if (st.site === 'metro') { const col = p.cols[a.col]; col.metro = c; [p.cols[a.col - 1], p.cols[a.col + 1]].forEach(x => { if (x && x.k === 'R') x.sites = Object.assign({ mt: null, mb: null }, x.sites || {}); }); }
      else if (st.on !== undefined && st.on !== pi) { c.guest = pi; const tc = P(st.on).cols[a.col]; if (!tc.sites) tc.sites = {}; tc.sites[a.site] = c; if (CARDS[c.key].envoy) c.hidden = P(st.on).hand.map(h => h.uid); }
      else { const tc = p.cols[a.col]; if (!tc.sites) tc.sites = {}; tc.sites[a.site] = c; }
      if (CARDS[c.key].secret) S.prompts.push({ kind: 'circle', player: pi, uid: c.uid, cand: circleCands(p).map(x => x.card.uid), title: tl('Geheimbund: Welches gegnerische Gebäude nutzt du mit?', 'Secret Society: which opposing building do you share?') });
      pushFx({ t: 'build', player: pi, uid: c.uid, key: c.key }); stat().built[pi].push({ key: c.key, turn: S.turn }); log(tl(`${p.name} baut ${cname(c.key)}.`, `${p.name} builds ${cname(c.key)}.`));
      if (CARDS[c.key].school) { const g = addStars(p, 2); log(tl(`${cname(c.key)}: ${p.name} erhält ${g} Stern(e).`, `${cname(c.key)}: ${p.name} receives ${g} star(s).`)); }
      if (CARDS[c.key].stage && stars(p) < starCap(p) && stageRegions(p, a.col).length) S.prompts.push({ kind: 'stage', player: pi, col: a.col });
      if (CARDS[c.key].statue) { const u = statueUnits(o); if (u.length > 2) S.prompts.push({ kind: 'pickOpp', player: o.idx, target: 'self', collect: 2, chosen: [], cand: u.map(x => x.card.uid), next: { player: pi, target: 'opp', dest: 'steal' }, title: tl(`${cname(c.key)}: Bestimme 2 deiner Einheiten (1 von 2)`, `${cname(c.key)}: name 2 of your units (1 of 2)`) }); else if (u.length) S.prompts.push({ kind: 'pickOpp', player: pi, target: 'opp', dest: 'steal', cand: u.map(x => x.card.uid), title: tl(`${cname(c.key)}: Welche Einheit nimmst du auf die Hand?`, `${cname(c.key)}: which unit do you take into your hand?`) }); else log(tl(`${o.name} hat keine Ritter, Kanonen oder Flotten.`, `${o.name} has no knights, cannons or fleets.`)); }
      if (CARDS[c.key].privateer) { const f = privTargets(o); if (f.length && o.hand.some(h => h.key === 'a_sigis')) { S.sigSafe = []; S.prompts.push({ kind: 'sigis', player: o.idx, why: 'kaper' }); S.tasks.unshift({ type: 'privApply', by: pi }); } else if (f.length) S.prompts.push({ kind: 'pickOpp', player: pi, target: 'opp', dest: 'discard', cand: f.map(x => x.card.uid), title: tl(`${CARDS[c.key].name}: Welche Flotte des Gegners kommt ganz aus dem Spiel?`, `${CARDS[c.key].name}: which of your opponent's fleets is removed from the game?`) }); else log(tl(`${o.name} hat keine Flotte.`, `${o.name} has no fleet.`)); }
      break;
    }
    case 'build': {
      if (S.phase !== 'action') return tl('Bauen geht nur in der Aktionsphase.', 'You can only build in the action phase.');
      if (a.what === 'road') { if (!canRoad(p, a.side, a.star)) return tl('Hier kann keine Straße gebaut werden.', 'No road can be built here.'); payCost(p, starCost(p, COST.road, a.star)); if (a.star) { addStars(p, -2); log(tl(`${p.name} gibt 2 Sterne ab – die Straße kostet 1 Rohstoff weniger.`, `${p.name} gives up 2 stars – the road costs 1 resource less.`)); } p.cols[endIdx(p, a.side)].road = true; S.supply.road--; showPiece(pi, 'road', endIdx(p, a.side)); pushFx({ t: 'build', player: pi }); log(tl(`${p.name} baut eine Straße.`, `${p.name} builds a road.`)); }
      else if (a.what === 'settlement') {
        if (!canSettlement(p, a.side, a.star)) return tl('Hier kann keine Siedlung gebaut werden.', 'No settlement can be built here.');
        let scout = null;
        if (a.scout) { scout = p.hand.find(c => c.uid === a.scout && c.key === 'a_vermesser' && !c.fresh); if (!scout || !actionsAllowed()) return tl('Kein Kundschafter verfügbar.', 'No Scout available.'); }
        payCost(p, starCost(p, COST.settlement, a.star)); if (a.star) { addStars(p, -2); log(tl(`${p.name} gibt 2 Sterne ab – die Siedlung kostet 1 Rohstoff weniger.`, `${p.name} gives up 2 stars – the settlement costs 1 resource less.`)); } S.supply.settlement--; log(tl(`${p.name} gründet eine Siedlung (+1 Siegpunkt).`, `${p.name} founds a settlement (+1 victory point).`));
        const usable = p.hand.find(c => c.key === 'a_vermesser' && !c.fresh);
        if (scout) useScout(p, scout, a.side);
        else if (usable && actionsAllowed() && S.regionStack.length > 2) S.prompts.push({ kind: 'useScout', player: pi, side: a.side, uid: usable.uid });
        else drawNewRegions(p, a.side);
      } else if (a.what === 'city') { if (!canCity(p, a.col)) return tl('Hier kann keine Stadt gebaut werden.', 'No city can be built here.'); payCost(p, COST.city); p.cols[a.col].level = 2; S.supply.city--; showPiece(pi, 'city', a.col); pushFx({ t: 'city', player: pi, col: a.col }); log(tl(`${p.name} baut eine Siedlung zur Stadt aus (+1 Siegpunkt).`, `${p.name} upgrades a settlement to a city (+1 victory point).`)); }
      break;
    }
    case 'trade': {
      if (S.phase !== 'action') return tl('Tauschen geht nur in der Aktionsphase.', 'You can only trade in the action phase.');
      if (a.give === a.get) return tl('Gleicher Rohstoff.', 'Same resource.'); if (!canGain(p, a.get)) return tl(`Kein Platz für ${resN(a.get, 2)}.`, `No room for ${RES[a.get].n}.`);
      const rate = tradeRate(p, a.give); if (have(p, a.give) < rate) return tl(`Du brauchst ${rate} ${resN(a.give, rate)}.`, `You need ${rate} ${resN(a.give, rate)}.`);
      const hr = rate === 2 && !boardCards(p).some(x => CARDS[x.card.key].fleet === a.give) ? hanseRegion(p, a.give) : null; if (hr) hr.amt -= 2; else spend(p, a.give, rate); gain(p, a.get, 1); pushFx({ t: 'coin' }); log(tl(`${p.name} tauscht ${rate} ${resN(a.give, rate)} gegen 1 ${RES[a.get].n}.`, `${p.name} trades ${rate} ${resN(a.give, rate)} for 1 ${RES[a.get].n}.`));
      for (const x of boardCards(p)) if (CARDS[x.card.key].goods === a.give && x.card.guest === undefined && live(x) && x.card.goods < 3) { x.card.goods++; log(tl(`${cname(x.card.key)}: jetzt ${x.card.goods} von 3.`, `${cname(x.card.key)}: now ${x.card.goods} of 3.`)); }
      if (hasCard(o, 'r_hgilde')) { const g = gain(o, a.give, 1); if (g) log(tl(`${cname('r_hgilde')}: ${o.name} erhält 1 ${RES[a.give].n}.`, `${cname('r_hgilde')}: ${o.name} receives 1 ${RES[a.give].n}.`)); }
      break;
    }
    case 'offer': {
      if (S.phase !== 'action') return tl('Handeln geht nur in der Aktionsphase.', 'You can only trade in the action phase.');
      if (S.offers >= 3) return tl('Höchstens 3 Angebote pro Zug.', 'At most 3 offers per turn.');
      const give = a.give || {}, get = a.get || {};
      if (!Object.keys(give).length || !Object.keys(get).length) return tl('Angebot unvollständig.', 'Offer incomplete.');
      if (Object.keys(give).some(r => get[r])) return tl('Ein Rohstoff kann nicht gleichzeitig gegeben und verlangt werden.', 'A resource cannot be offered and requested at the same time.');
      if (!canAfford(p, give)) return tl('Du hast die angebotenen Rohstoffe nicht.', 'You do not have the offered resources.');
      if (!canAfford(o, get)) return tl('Der Gegner hat die gewünschten Rohstoffe nicht.', 'Your opponent does not have the requested resources.');
      S.offers++; (S.turnOffers = S.turnOffers || []).push({ give, get }); log(tl(`${p.name} bietet ${costText(give)} gegen ${costText(get)}.`, `${p.name} offers ${costText(give)} for ${costText(get)}.`));
      S.prompts.push({ kind: 'offer', player: o.idx, give, get });
      break;
    }
    case 'unban': {
      if (S.phase !== 'action') return tl('Nur in der Aktionsphase.', 'Only in the action phase.');
      const b = S.bans && S.bans[a.target]; if (!b || b.owner === pi) return tl('Hier liegt kein gegnerisches Kirchenbann.', 'There is no opposing Excommunication here.');
      if (have(p, 'gold') < 3) return tl('Du brauchst 3 Gold.', 'You need 3 gold.');
      spend(p, 'gold', 3); S.discard.push(b.card); delete S.bans[a.target]; pushFx({ t: 'coin' });
      log(tl(`${p.name} zahlt 3 Gold und hebt den Kirchenbann auf ${a.target === 'd' ? 'dem Ablagestapel' : `Stapel ${+a.target + 1}`} auf.`, `${p.name} pays 3 gold and lifts the Excommunication on ${a.target === 'd' ? 'the discard pile' : `stack ${+a.target + 1}`}.`));
      break;
    }
    case 'rotate': {
      if (S.phase !== 'action') return tl('Nur in der Aktionsphase.', 'Only in the action phase.');
      const x = boardCards(p).find(b => b.card.uid === a.uid && CARDS[b.card.key].brew); if (!x) return tl('Keine Brauerei.', 'No Brewery.');
      if (x.card.builtTurn === S.turn) return tl('Im Bauzug darf die Brauerei nicht gedreht werden.', 'The Brewery cannot be turned in the turn it was built.');
      if (have(p, 'gold') < 1) return tl('Du brauchst 1 Gold.', 'You need 1 gold.');
      spend(p, 'gold', 1); x.card.rot = !x.card.rot; pushFx({ t: 'coin' });
      log(tl(`${p.name} dreht die Brauerei: jetzt ${x.card.rot ? '3 Stärkepunkte' : '2 Handelspunkte'}.`, `${p.name} turns the Brewery: now ${x.card.rot ? '3 strength points' : '2 trade points'}.`));
      break;
    }
    case 'scribe': {
      if (S.phase !== 'action' || !hasCard(p, 'r_schreib') || S.scribed === S.turn) return tl('Die Schreibstube ist in diesem Zug schon benutzt.', 'The Scriptorium has already been used this turn.');
      if (!S.stacks[a.stack] || !S.stacks[a.stack].length || !stackOpen(pi, a.stack)) return tl('Von diesem Stapel kannst du nicht ziehen.', 'You cannot draw from this stack.');
      drawTop(p, a.stack, false); S.scribed = S.turn; S.overOk = S.turn; log(tl(`${p.name} zieht mit der Schreibstube die oberste Karte von Stapel ${a.stack + 1}.`, `${p.name} uses the Scriptorium to draw the top card of stack ${a.stack + 1}.`));
      break;
    }
    case 'sell': {
      if (S.phase !== 'action' || !hasCard(p, 'r_bruder')) return tl('Dafür brauchst du die Geheime Bruderschaft.', 'You need the Secret Brotherhood for that.');
      const i = p.hand.findIndex(c => c.uid === a.uid); if (i < 0 || CARDS[p.hand[i].key].kind !== 'action') return tl('Nur Aktionskarten können verkauft werden.', 'Only action cards can be sold.');
      if (!RK.some(r => canGain(p, r))) return tl('Du hast keinen Platz für einen Rohstoff.', 'You have no room for a resource.');
      const [c] = p.hand.splice(i, 1); delete c.fresh; S.discard.push(c); moved(c, 'hand', pi, 'discard'); log(tl(`${p.name} verkauft „${cname(c.key)}“ an die Geheime Bruderschaft.`, `${p.name} sells “${cname(c.key)}” to the Secret Brotherhood.`));
      S.prompts.push({ kind: 'gain', player: pi, n: 1, title: tl('Bruderschaft: 1 Rohstoff nach Wahl', 'Brotherhood: 1 resource of your choice') });
      break;
    }
    case 'cloth': {
      if (S.phase !== 'action' || !goodsFull(p, 'x_tuch') || S.clothT === S.turn) return tl('Der Tuchtausch ist jetzt nicht möglich.', 'The cloth trade is not possible now.');
      if (!RK.includes(a.give) || have(p, a.give) < 2) return tl('Du brauchst 2 gleiche Rohstoffe.', 'You need 2 identical resources.');
      spend(p, a.give, 2); S.clothT = S.turn; log(tl(`${p.name} tauscht mit der Tuch-Residenz 2 ${resN(a.give, 2)}.`, `${p.name} uses the Cloth Residence to trade 2 ${resN(a.give, 2)}.`));
      S.prompts.push({ kind: 'gain', player: pi, n: 2, types: RK.filter(r => r !== a.give), title: tl('Tuchtausch: 2 andere Rohstoffe', 'Cloth trade: 2 other resources') });
      break;
    }
    case 'sven': {
      const x = boardCards(p).find(b => b.card.uid === a.uid && CARDS[b.card.key].sven && b.card.guest === undefined);
      if (S.phase !== 'action' || !x) return tl('Kein Sven im Fürstentum.', 'No Sven in your principality.');
      if (x.card.builtTurn === S.turn) return tl('Sven wird frühestens im nächsten Zug zum Händler.', 'Sven can become a Merchant from your next turn on.');
      if (!actionsAllowed() || have(p, 'gold') < 1 || totalRes(o) < 1) return tl('Das geht jetzt nicht (1 Gold nötig, Gegner braucht Rohstoffe).', 'Not possible now (1 gold needed, opponent needs resources).');
      spend(p, 'gold', 1); const c = takeFromBoard(p, a.uid); S.discard.push(c); moved(c, 'board', pi, 'discard'); log(tl(`${p.name} zahlt 1 Gold: ${cname('k_sven')} wird zum Händler.`, `${p.name} pays 1 gold: ${cname('k_sven')} becomes a Merchant.`));
      S.prompts.push({ kind: 'steal', player: pi, n: 2, optionalAfter: true, title: tl('Händler: Nimm dem Gegner 1 oder 2 Rohstoffe ab', 'Merchant: take 1 or 2 resources from your opponent'), then: { type: 'promptGive', p: pi, title: tl('Händler: Gib dem Gegner 1 Rohstoff', 'Merchant: give your opponent 1 resource') } });
      break;
    }
    case 'post': { // Handelsposten: 1 Rohstoff zwischen den beiden angrenzenden Landschaften
      const f = findUid(p, a.uid), c = f && f.col.sites[f.site];
      if (S.phase !== 'action' || !c || !CARDS[c.key].post || c.guest !== undefined || !live({ card: c })) return tl('Kein Handelsposten.', 'No trading station.');
      if (c.postT === S.turn) return tl('Dieser Handelsposten wurde in diesem Zug schon benutzt.', 'This trading station has already been used this turn.');
      const [from, to] = a.dir === 'down' ? [f.col.top, f.col.bot] : [f.col.bot, f.col.top];
      if (from.amt < 1 || to.amt >= 3) return tl('Dafür fehlt ein Rohstoff oder der Platz.', 'A resource or the room for it is missing.');
      from.amt--; to.amt++; c.postT = S.turn; pushFx({ t: 'coin' }); log(tl(`${p.name} tauscht am Handelsposten 1 ${RES[from.res].n} gegen 1 ${RES[to.res].n}.`, `${p.name} trades 1 ${RES[from.res].n} for 1 ${RES[to.res].n} at the trading station.`));
      break;
    }
    case 'stud': { // Gestüt: Ritter versetzen
      if (S.phase !== 'action' || !hasCard(p, 'g_gestuet')) return tl('Dafür brauchst du das Gestüt.', 'You need the Stud Farm for that.');
      const x = knights(p).find(k => k.card.uid === a.uid && k.card.guest === undefined); if (!x) return tl('Kein eigener Ritter.', 'Not one of your knights.');
      const st = legalSites(p, x.card.key).find(z => z.col === a.col && z.site === a.site && z.on === undefined); if (!st) return tl('Ungültiger Platz.', 'Invalid site.');
      if (S.studT !== S.turn) { if (have(p, 'getreide') < 1) return tl('Du brauchst 1 Getreide.', 'You need 1 grain.'); spend(p, 'getreide', 1); S.studT = S.turn; log(tl(`${p.name} zahlt 1 Getreide fürs Gestüt.`, `${p.name} pays 1 grain for the Stud Farm.`)); }
      const c = x.col !== undefined ? p.cols[x.col].sites[x.site] : null; p.cols[x.col].sites[x.site] = null; const tc = p.cols[a.col]; if (!tc.sites) tc.sites = {}; tc.sites[a.site] = c;
      pushFx({ t: 'build', player: pi, uid: c.uid, key: c.key }); log(tl(`${p.name} versetzt ${cname(c.key)}.`, `${p.name} moves ${cname(c.key)}.`));
      break;
    }
    case 'wagon': {
      const pr = wagonPairs(p).find(([x, y]) => x.id === a.from && y.id === a.to); if (S.phase !== 'action' || !pr) return tl('Das geht mit dem Wagner jetzt nicht.', 'Not possible with the Wainwright now.');
      pr[0].amt--; pr[1].amt++; log(tl(`${p.name} verschiebt mit dem Wagner 1 ${RES[pr[0].res].n}.`, `${p.name} moves 1 ${RES[pr[0].res].n} with the Wainwright.`));
      break;
    }
    case 'starCard': { // Volksstimmung: 3 Sterne für eine neutrale oder Schutz-Aktionskarte aus der Ablage
      if (S.phase !== 'action' || stars(p) < 3 || !discardOpen(pi) || !S.discard.some(c => CARDS[c.key] && CARDS[c.key].kind === 'action' && !isAttackAct(CARDS[c.key]))) return tl('Dafür brauchst du 3 Sterne und eine passende Karte in der Ablage.', 'You need 3 stars and a suitable card in the discard pile.');
      addStars(p, -3); S.prompts.push({ kind: 'envoy', player: pi, only: 'quiet', title: tl('Volksstimmung: Welche Aktionskarte holst du dir aus der Ablage?', 'Popular Mood: which action card do you take from the discard pile?') }); log(tl(`${p.name} gibt 3 Sterne ab.`, `${p.name} gives up 3 stars.`)); break;
    }
    case 'hospital': { // Hospital: 1 Stern holen oder 1 Stern gegen 1 Rohstoff
      if (S.phase !== 'action' || !hasCard(p, 'r_hospital') || S.hospT === S.turn) return tl('Das Hospital geht nur einmal pro Zug.', 'The Hospital works only once per turn.');
      if (a.op === 'gain') { if (stars(p) >= starCap(p)) return tl('Kein Platz für einen Stern.', 'No room for a star.'); addStars(p, 1); log(tl(`${cname('r_hospital')}: ${p.name} erhält 1 Stern.`, `${cname('r_hospital')}: ${p.name} receives 1 star.`)); }
      else { if (stars(p) < 1 || !RK.some(r => canGain(p, r))) return tl('Dafür brauchst du einen Stern und Platz für einen Rohstoff.', 'You need a star and room for a resource.'); addStars(p, -1); S.prompts.push({ kind: 'gain', player: pi, n: 1, title: tl(`${cname('r_hospital')}: 1 Rohstoff für 1 Stern`, `${cname('r_hospital')}: 1 resource for 1 star`) }); }
      S.hospT = S.turn; break;
    }
    case 'commons': { // Allmende: 1 Stern abgeben, 1 Rohstoff beliebig tauschen
      if (S.phase !== 'action' || !hasCard(p, 'g_allmende') || S.commT === S.turn || stars(p) < 1 || have(p, a.give) < 1 || !RK.includes(a.get) || a.get === a.give || !canGain(p, a.get)) return tl('Dieser Tausch geht jetzt nicht.', 'This trade is not possible now.');
      addStars(p, -1); spend(p, a.give, 1); gain(p, a.get, 1); S.commT = S.turn; pushFx({ t: 'coin' });
      log(tl(`${cname('g_allmende')}: ${p.name} gibt 1 Stern ab und tauscht 1 ${RES[a.give].n} gegen 1 ${RES[a.get].n}.`, `${cname('g_allmende')}: ${p.name} gives up 1 star and trades 1 ${RES[a.give].n} for 1 ${RES[a.get].n}.`)); break;
    }
    case 'stageMove': { // Wanderbühne versetzen, dann 1 Rohstoff in 1 Stern tauschen
      if (S.phase !== 'action' || !stageMoves(p).includes(a.col)) return tl('Die Wanderbühne kann dorthin nicht ziehen.', 'The Travelling Stage cannot move there.');
      const x = boardCards(p).find(b => CARDS[b.card.key].stage && b.card.guest === undefined); const c = p.cols[x.col].sites.rd; p.cols[x.col].sites.rd = null; const tc = p.cols[a.col]; tc.sites = tc.sites || {}; tc.sites.rd = c;
      S.stageT = S.turn; S.prompts.push({ kind: 'stage', player: pi, col: a.col }); log(tl(`${p.name} versetzt die Wanderbühne.`, `${p.name} moves the Travelling Stage.`)); break;
    }
    case 'tavern': {
      if (S.phase !== 'action' || !hasCard(p, 'g_wirt') || have(p, 'gold') < 1) return tl('Dafür brauchst du das Wirtshaus und 1 Gold.', 'You need the Inn and 1 gold.');
      spend(p, 'gold', 1); const r = die(); S.dice.attack = r; delete S.dice.duel; S.dice.roll++; pushFx({ t: 'attack', ok: r >= 4, by: pi, card: 'g_wirt' });
      log(tl(`${p.name} zahlt 1 Gold im Wirtshaus und würfelt ${r}${r >= 4 ? ' – Glück gehabt!' : ' – nichts.'}`, `${p.name} pays 1 gold at the Inn and rolls ${r}${r >= 4 ? ' – lucky!' : ' – nothing.'}`));
      if (r >= 4) S.prompts.push({ kind: 'gain', player: pi, n: 1, types: RK.filter(x => x !== 'gold'), title: tl('Wirtshaus: 1 Rohstoff nach Wahl', 'Inn: 1 resource of your choice') });
      break;
    }
    case 'dye': { // Färberei, Kunstschmiede, Schnapsbrennerei
      const f = findUid(p, a.uid), c = f && f.col.sites[f.site], d = c && CARDS[c.key];
      if (S.phase !== 'action' || !d || !d.hpMake || c.guest !== undefined) return tl('Keine passende Karte.', 'No suitable card.');
      if (a.op === 'make') { const r = siteRegions(p, p.cols.indexOf(f.col), f.site)[0]; if (!r || r.amt < 2 || c.hpStore >= 3) return tl(`Du brauchst 2 ${resN(d.hpMake, 2)} auf der angrenzenden Landschaft (und höchstens 3 Handelspunkte).`, `You need 2 ${resN(d.hpMake, 2)} on the neighbouring region (and at most 3 trade points).`); r.amt -= 2; c.hpStore++; pushFx({ t: 'coin' }); log(tl(`${p.name} macht aus 2 ${resN(d.hpMake, 2, 'dat')} 1 Handelspunkt (${cname(c.key)}: ${c.hpStore}).`, `${p.name} turns 2 ${resN(d.hpMake, 2)} into 1 trade point (${cname(c.key)}: ${c.hpStore}).`)); }
      else { if (c.hpStore < 1 || !totalRes(o)) return tl('Kein Handelspunkt oder der Gegner hat nichts.', 'No trade point, or your opponent has nothing.'); c.hpStore--; S.prompts.push({ kind: 'steal', player: pi, n: 1, title: tl(`${cname(c.key)}: Fordere 1 Rohstoff vom Gegner`, `${cname(c.key)}: demand 1 resource from your opponent`) }); log(tl(`${p.name} löst einen Handelspunkt ein.`, `${p.name} cashes in a trade point.`)); }
      break;
    }
    case 'stash': case 'unstash': {
      const f = findUid(p, a.uid), c = f && f.col.sites[f.site];
      if (S.phase !== 'action' || !c || !CARDS[c.key].stash || c.guest !== undefined || !live({ card: c })) return tl('Kein Speicher.', 'No storehouse.');
      if (a.type === 'stash') { if (!RK.includes(a.res) || have(p, a.res) < 1 || (c.stash && (c.stash.res !== a.res || c.stash.n >= 2))) return tl('Der Speicher nimmt höchstens 2 Rohstoffe einer Sorte auf.', 'The storehouse holds at most 2 resources of one type.'); spend(p, a.res, 1); c.stash = { res: a.res, n: (c.stash ? c.stash.n : 0) + 1 }; log(tl(`${p.name} lagert 1 ${RES[a.res].n} ein.`, `${p.name} stores 1 ${RES[a.res].n}.`)); }
      else { if (!c.stash) return tl('Der Speicher ist leer.', 'The storehouse is empty.'); const g = gain(p, c.stash.res, c.stash.n); log(tl(`${p.name} leert ${cname(c.key)}: ${g} ${resN(c.stash.res, g)}${g < c.stash.n ? ` (${c.stash.n - g} ohne Platz verloren)` : ''}.`, `${p.name} empties ${cname(c.key)}: ${g} ${resN(c.stash.res, g)}${g < c.stash.n ? ` (${c.stash.n - g} lost for lack of room)` : ''}.`)); c.stash = null; }
      break;
    }
    case 'bazaar': {
      if (S.phase !== 'action' || !hasCard(p, 'r_basar') || S.basarT === S.turn) return tl('Der Basar ist in diesem Zug schon benutzt.', 'The bazaar has already been used this turn.');
      const others = RK.filter(r => r !== 'gold' && r !== a.give && have(o, r) > 0 && canGain(p, r));
      if (!RK.includes(a.give) || a.give === 'gold' || have(p, a.give) < 1 || !canGain(o, a.give) || !others.length) return tl('Dieser Tausch geht nicht (Platz beim Gegner oder ein anderer Rohstoff fehlt).', 'This trade is not possible (room at your opponent\'s or another resource is missing).');
      spend(p, a.give, 1); gain(o, a.give, 1); S.basarT = S.turn; log(tl(`${p.name} gibt ${o.name} am Basar 1 ${RES[a.give].n}.`, `${p.name} gives ${o.name} 1 ${RES[a.give].n} at the bazaar.`));
      S.prompts.push({ kind: 'give', player: o.idx, n: 1, types: RK.filter(r => r !== 'gold' && r !== a.give), title: tl('Großer Basar: Gib dafür 1 anderen Rohstoff (kein Gold)', 'Great Bazaar: give 1 other resource in return (not gold)') });
      break;
    }
    case 'redeem': {
      const x = boardCards(p).find(b => b.card.uid === a.uid && b.card.pawn); if (S.phase !== 'action' || !x) return tl('Kein verpfändetes Gebäude.', 'No pawned building.');
      const cost = costOf(CARDS[x.card.key].cost); if (!canAfford(p, cost)) return tl('Dir fehlen die Baukosten.', 'You lack the building costs.');
      payCost(p, cost); delete x.card.pawn; pushFx({ t: 'build', player: pi, uid: x.card.uid, key: x.card.key }); log(tl(`${p.name} löst ${cname(x.card.key)} beim Pfandleiher aus.`, `${p.name} redeems ${cname(x.card.key)} from the pawnbroker.`));
      break;
    }
    case 'richard': {
      const x = boardCards(p).find(b => b.card.uid === a.uid && CARDS[b.card.key].richard && b.card.guest === undefined);
      if (S.phase !== 'action' || !x) return tl('Kein Richard im Fürstentum.', 'No Richard in your principality.');
      if (x.card.builtTurn === S.turn) return tl('Richard wird frühestens im nächsten Zug zum Schwarzen Ritter.', 'Richard can become a Black Knight from your next turn on.');
      if (!actionsAllowed() || have(p, 'gold') < 1 || !hitKnights(o).length) return tl('Das geht jetzt nicht (1 Gold nötig, der Gegner braucht einen Ritter).', 'Not possible now (1 gold needed, your opponent needs a knight).');
      spend(p, 'gold', 1); const c = takeFromBoard(p, a.uid); S.discard.push(c); moved(c, 'board', pi, 'discard'); log(tl(`${p.name} zahlt 1 Gold: ${cname('k_richard')} wird zum Schwarzen Ritter.`, `${p.name} pays 1 gold: ${cname('k_richard')} becomes a Black Knight.`));
      S.attack = { by: pi, card: 'a_raubritter', defended: false, roll: null };
      const def = o.hand.find(h => CARDS[h.key].defend && CARDS[h.key].defend.includes('a_raubritter'));
      if (def) S.prompts.push({ kind: 'defend', player: o.idx, card: def.key, attackCard: 'a_raubritter' }); else S.tasks.push({ type: 'attackRoll' });
      break;
    }
    case 'demolish': {
      if (S.phase !== 'action' || !reform()) return tl('Abreißen geht nur in der Aktionsphase (mit Erweiterungen).', 'Demolishing is only possible in the action phase (with expansions).');
      const x = demolishable(p).find(b => b.card.uid === a.uid); if (!x) return tl('Diese Karte kannst du nicht abreißen.', 'You cannot demolish this card.');
      const c = takeFromBoard(p, a.uid); delete c.fresh; delete c.rot; delete c.target;
      if (openKeys().includes(c.key)) { S.open.push(c); moved(c, 'board', pi, 'open'); log(tl(`${p.name} reißt ${cname(c.key)} ab – die Karte kommt zurück in die offene Auslage.`, `${p.name} demolishes ${cname(c.key)} – the card returns to the open display.`)); }
      else { S.discard.push(c); moved(c, 'board', pi, 'discard'); log(tl(`${p.name} reißt ${cname(c.key)} ab (auf den Ablagestapel).`, `${p.name} demolishes ${cname(c.key)} (to the discard pile).`)); }
      pushFx({ t: 'coin' });
      break;
    }
    case 'endActions': if (S.phase !== 'action') return tl('Nicht in der Aktionsphase.', 'Not in the action phase.'); S.phase = 'refill'; S.drew = false; S.tasks.push({ type: 'refill', p: pi }); break;
    case 'exchange': {
      if (S.phase !== 'exchange' || S.exchanged) return tl('Kein Austausch möglich.', 'No exchange possible.');
      const i = p.hand.findIndex(c => c.uid === a.uid); if (i < 0) return tl('Karte nicht auf der Hand.', 'Card is not in your hand.');
      if (!S.stacks[a.from] || !S.stacks[a.from].length) return tl('Dieser Stapel ist leer.', 'This stack is empty.');
      if (reform() && a.under !== a.from) return tl('Mit Erweiterungen kommt die abgegebene Karte unter den Stapel, von dem du ziehst.', 'With expansions the card you give up goes under the stack you draw from.');
      if (!stackOpen(pi, a.from) || !stackOpen(pi, a.under)) return tl('Dieser Stapel liegt unter einem Kirchenbann.', 'This stack is under an Excommunication.');
      if (a.how === 'search' && a.under === a.from && S.stacks[a.from].length === 0) return tl('In diesem Stapel liegt keine andere Karte.', 'There is no other card in this stack.');
      if (a.how === 'search' && totalRes(p) < searchCost(p)) return tl(`Gezieltes Suchen kostet ${searchCost(p)} Rohstoff(e).`, `Searching a stack costs ${searchCost(p)} resource(s).`);
      const [c] = p.hand.splice(i, 1), wasFresh = !!c.fresh; underStack(c, a.under, 'hand', p.idx, [p.idx]); S.exchanged = true;
      log(tl(`${p.name} schiebt eine Karte unter Stapel ${a.under + 1}.`, `${p.name} slides a card under stack ${a.under + 1}.`), [p.idx], tl(`${p.name} schiebt „${cname(c.key)}“ unter Stapel ${a.under + 1}.`, `${p.name} slides “${cname(c.key)}” under stack ${a.under + 1}.`));
      if (a.how === 'draw') { drawTop(p, a.from, true); log(tl(`${p.name} zieht die oberste Karte von Stapel ${a.from + 1}.`, `${p.name} draws the top card of stack ${a.from + 1}.`)); S.tasks.push({ type: 'endTurn' }); }
      else payOr(pi, searchCost(p), tl(`Gezielt suchen: Zahle ${searchCost(p)} Rohstoff(e)`, `Search a stack: pay ${searchCost(p)} resource(s)`), { type: 'searchPrompt', p: pi, stack: a.from, after: { type: 'endTurn' }, exclude: c.uid }, false, { how: 'exchange', uid: c.uid, at: i, fresh: wasFresh });
      break;
    }
    case 'endTurn': if (S.phase !== 'exchange') return tl('Der Zug kann noch nicht beendet werden.', 'The turn cannot be ended yet.'); S.tasks.push({ type: 'endTurn' }); break;
    default: { const r = zdAct(pi, a); if (r === undefined) return tl('Unbekannte Aktion.', 'Unknown action.'); if (r) return r; }
  }
  afterChange();
  S.ops = (S.ops || 0) + 1;
  return null;
}

