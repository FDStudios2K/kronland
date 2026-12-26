// ---------- Abläufe ----------
const TASKS = {
  setPhase(t) { S.phase = t.phase; },
  noop() {},
  pushPrompt(t) { S.prompts.push(t.prompt); },
  searchPrompt(t) { S.prompts.push({ kind: 'search', player: t.p, stack: t.stack, then: t.after, exclude: t.exclude }); },
  promptGain(t) { S.prompts.push({ kind: 'gain', player: t.p, n: t.n, title: t.title }); },
  promptGive(t) { S.prompts.push({ kind: 'give', player: t.p, n: 1, title: t.title }); },
  face(t) {
    const a = S.active, order = [a, 1 - a];
    switch (t.face) {
      case 'turnier': {
        const v = [tourney(P(0)), tourney(P(1))];
        if (v[0] === v[1]) log(tl(`Turnier: Gleichstand (${v[0]}:${v[1]}) – keiner erhält etwas.`, `Tournament: tie (${v[0]}:${v[1]}) – nobody gets anything.`));
        else { const w = v[0] > v[1] ? 0 : 1; log(tl(`Turnier: ${P(w).name} siegt mit ${v[w]} Turnierpunkten.`, `Tournament: ${P(w).name} wins with ${v[w]} tournament points.`)); S.prompts.push({ kind: 'gain', player: w, n: 1 + (hasCard(P(w), 'r_gturnier') ? 2 : 0), title: hasCard(P(w), 'r_gturnier') ? tl(`Turniersieg mit dem ${cname('r_gturnier')}: 3 Rohstoffe nach Wahl`, `Tournament win with the ${cname('r_gturnier')}: 3 resources of your choice`) : tl('Turniersieg: 1 Rohstoff nach Wahl', 'Tournament win: 1 resource of your choice') }); }
        for (const p of S.players) { const x = boardCards(p).find(b => CARDS[b.card.key].jester && b.card.guest === undefined); if (!x) continue; let n = 0; for (const r of siteRegions(p, x.col, x.site)) if (r.amt < 3) { r.amt++; n++; } log(tl(`${cname('u_flavo')} unterhält das Volk: ${p.name} erhält ${n} Rohstoff(e).`, `${cname('u_flavo')} entertains the people: ${p.name} receives ${n} resource(s).`)); S.tasks.unshift({ type: 'flavoMove', p: p.idx }); }
        break;
      }
      case 'handel':
        for (const p of S.players) if (hasCard(p, 'g_schule')) { const g = addStars(p, 1); log(tl(`${cname('g_schule')}: ${p.name} erhält ${g} Stern(e).`, `${cname('g_schule')}: ${p.name} receives ${g} star(s).`)); }
        if (S.mill === null) log(tl('Handelsvorteil: Niemand besitzt die Handelsmacht.', 'Market Day: nobody owns the Trade Power.'));
        else { const n = hasCard(P(S.mill), 'r_wechsel') ? 2 : 1; S.prompts.push({ kind: 'steal', player: S.mill, n, title: tl(`Handelsvorteil: Nimm dem Gegner ${n} Rohstoff(e) ab`, `Market Day: take ${n} resource(s) from your opponent`) }); }
        break;
      case 'raeuber':
        if (!t.after) { S.starSafe = []; const ask = S.players.filter(p => hasCard(p, 'u_lanze') && stars(p) >= 1 && robLoss(p) > 0); if (ask.length) { ask.forEach(p => S.prompts.push({ kind: 'starUse', player: p.idx, why: 'raeuber' })); S.tasks.unshift({ type: 'face', face: 'raeuber', after: true }); break; } }
        for (const p of S.players) {
          if ((S.starSafe || []).includes(p.idx)) { log(tl(`${cname('u_lanze')}: ${p.name} gibt 1 Stern ab und verliert nichts.`, `${cname('u_lanze')}: ${p.name} gives up 1 star and loses nothing.`)); continue; }
          const prot = protectedIds(p);
          const cnt = regionsOf(p).filter(r => !prot.has(r.id)).reduce((s, r) => s + r.amt, 0);
          const court = hasCard(p, 'r_gericht') && totalRes(p) <= 10;
          if (cnt > 7 && !court) { const hid = totalRes(p) - cnt; let lost = 0; regionsOf(p).forEach(r => { if (r.res === 'erz' || r.res === 'wolle') { lost += r.amt; r.amt = 0; } }); if (lost) pushFx({ t: 'robbed', player: p.idx, lost }); log(tl(`Räuberüberfall: ${p.name} zählt ${cnt} Rohstoffe${hid ? ` (${hid} neben Befestigten Lagern nicht mitgezählt)` : ''} – mehr als 7, also gehen ${lost} Erz/Schafe verloren.`, `Robber Band: ${p.name} counts ${cnt} resources${hid ? ` (${hid} next to storehouses not counted)` : ''} – more than 7, so ${lost} ore/sheep are lost.`)); }
          else log(court && cnt > 7 ? tl(`Räuberüberfall: ${p.name} hat nicht mehr als 10 Rohstoffe – das Gericht schützt.`, `Robber Band: ${p.name} has no more than 10 resources – the Court of Law protects.`) : tl(`Räuberüberfall: ${p.name} zählt ${cnt} Rohstoff(e) – nichts passiert.`, `Robber Band: ${p.name} counts ${cnt} resource(s) – nothing happens.`));
        }
        for (const p of S.players) if (hasCard(p, 'k_baroc')) { const n = stuetzOn(opp(p.idx)) ? 2 : 1, g = gain(p, 'erz', n); log(tl(`${cname('k_baroc')}: ${p.name} erhält ${g} Erz.`, `${cname('k_baroc')}: ${p.name} receives ${g} ore.`)); }
        break;
      case 'jahr': order.forEach(i => {
        const p = P(i);
        if (hasCard(p, 'u_schatz')) S.prompts.push({ kind: 'gain', player: i, n: 3, title: tl(`Erfolgreiches Jahr mit der ${cname('u_schatz')}: 3 Rohstoffe nach Wahl`, `Good Year with the ${cname('u_schatz')}: 3 resources of your choice`) });
        else if (hasCard(p, 'r_pfalz') && S.discard.length) S.prompts.push({ kind: 'palace', player: i });
        else S.prompts.push({ kind: 'gain', player: i, n: 1, title: tl('Erfolgreiches Jahr: 1 Rohstoff nach Wahl', 'Good Year: 1 resource of your choice') });
        const g = boardCards(p).reduce((a, x) => a + (live(x) && CARDS[x.card.key].yearGold || 0), 0);
        if (g) { const got = gain(p, 'gold', g); log(tl(`Erfolgreiches Jahr: ${p.name} erhält ${got} Gold über Zollstation/Kaperflotte.`, `Good Year: ${p.name} receives ${got} gold from Toll Station/Privateer Fleet.`)); }
      }); break;
      case 'karte': {
        const key = S.events.shift(); S.lastEvent = key; stat().events[key] = (stat().events[key] || 0) + 1; pushFx({ t: 'event', key, player: S.active });
        log(tl(`Ereigniskarte: ${EVENTS[key].name}`, `Event card: ${EVENTS[key].name}`));
        if (key !== 'e_wende') S.events.push(key);
        S.tasks.unshift(...(zdOn() ? [{ type: 'zsCard', key }] : []), { type: 'event', key }, { type: 'dogmaEnd', p: S.active });
        break;
      }
    }
  },
  event(t) {
    const a = S.active, order = [a, 1 - a];
    switch (t.key) {
      case 'e_gold':
        order.forEach(i => { if (stars(P(i)) >= 1) S.prompts.push({ kind: 'starUse', player: i, why: 'gold' }); else log(tl(`Goldene Zeiten: ${P(i).name} hat keinen Stern.`, `Golden Times: ${P(i).name} has no star.`)); });
        break;
      case 'e_komet':
        order.forEach(i => { const p = P(i); if (vp(p) <= 3) { log(tl(`Komet: ${p.name} hat nicht mehr als 3 Siegpunkte.`, `Comet: ${p.name} has no more than 3 victory points.`)); return; } const n = p.hand.length; if (!n) return; const l = p.hand.splice(0).map(c => [cname(c.key), underStack(c, undefined, 'hand', i, [i]) + 1]);
          log(tl(`Komet: ${p.name} schiebt ${n === 1 ? '1 Handkarte' : n + ' Handkarten'} unter die Stapel und zieht neu.`, `Comet: ${p.name} slides ${n} hand card${n === 1 ? '' : 's'} under the stacks and draws new ones.`), [i], tl(`Komet: ${p.name} schiebt ${l.map(([k, m]) => `„${k}“ unter Stapel ${m}`).join(', ')} und zieht neu.`, `Comet: ${p.name} slides ${l.map(([k, m]) => `“${k}” under stack ${m}`).join(', ')} and draws new ones.`)); S.prompts.push({ kind: 'stackPick', player: i, purpose: 'komet', left: n, title: tl(`Komet: Von welchem Stapel ziehst du die oberste Karte?`, `Comet: from which stack do you draw the top card?`) }); });
        break;
      case 'e_einhorn': { let n = 0; for (const p of S.players) for (const x of wizards(p)) n += addMana(x, 1); log(tl(`Tanz der Einhörner: Die Zauberer gewinnen zusammen ${n} Zauberkraft.`, `Dance of the Unicorns: the wizards gain ${n} magic power in total.`)); break; }
      case 'e_unruhe':
        S.unrest = S.turn; S.starSafe = [];
        order.forEach(i => { if (stars(P(i)) >= 1 && unrestDue(P(i)) > 0) S.prompts.push({ kind: 'starUse', player: i, why: 'unruhe' }); });
        S.tasks.unshift({ type: 'unrestApply' });
        break;
      case 'e_fehde':
        S.sigSafe = []; S.starSafe = [];
        order.forEach(i => { const p = P(i); if (stars(p) >= 1 && !hasCard(p, 'r_kathed') && boardCards(p).some(x => x.card.guest === undefined && ['knight', 'fleet', 'cannon'].includes(CARDS[x.card.key].sub))) S.prompts.push({ kind: 'starUse', player: i, why: 'fehde' }); });
        order.forEach(i => { const p = P(i); if (p.hand.some(c => c.key === 'a_sigis') && fleets(p).some(x => !flagProt(p, x))) S.prompts.push({ kind: 'sigis', player: i, why: 'fehde' }); });
        S.tasks.unshift({ type: 'fehdeApply' });
        break;
      case 'e_aufstand':
        for (const p of S.players) { let n = 0; for (const x of boardCards(p)) if (CARDS[x.card.key].protect && live(x)) for (const r of siteRegions(p, x.col, x.site)) if (r.amt > 0) { r.amt--; n++; } log(tl(`Bauernaufstand: ${p.name} verliert ${n} Rohstoff(e).`, `Peasant Revolt: ${p.name} loses ${n} resource(s).`)); }
        break;
      case 'e_gturnier': {
        const v = [tourney(P(0)), tourney(P(1))];
        if (v[0] === v[1]) { log(tl('Großes Ritterturnier: Gleichstand – keiner erhält etwas.', 'Great Tournament: tie – nobody gets anything.')); break; }
        const w = v[0] > v[1] ? 0 : 1; if (regionsOf(P(w)).some(r => r.res === 'gold' && !r.store && r.amt < 3)) S.prompts.push({ kind: 'goldFill', player: w }); else log(tl(`Großes Ritterturnier: ${P(w).name} hat keinen Goldfluss zum Auffüllen.`, `Great Tournament: ${P(w).name} has no Gold River to fill.`));
        break;
      }
      case 'e_see':
        order.forEach(i => { const n = fleets(P(i)).length; if (n) S.prompts.push({ kind: 'gain', player: i, n, title: tl(`Ruhige See: ${n} Rohstoff(e) nach Wahl`, `Calm Sea: ${n} resource(s) of your choice`) }); else log(tl(`Ruhige See: ${P(i).name} hat keine Handelsflotte.`, `Calm Sea: ${P(i).name} has no trade fleet.`)); });
        break;
      case 'e_aberg':
        order.forEach(i => { const k = countCard(P(i), d => d.key === 'g_skript'); if (k && totalRes(P(i))) S.prompts.push({ kind: 'pay', player: i, n: Math.min(k, totalRes(P(i))), title: tl(`Aberglaube: Gib ${k} Rohstoff(e) ab`, `Superstition: give up ${k} resource(s)`) }); else log(tl(`Aberglaube: ${P(i).name} ist nicht betroffen.`, `Superstition: ${P(i).name} is not affected.`)); });
        break;
      case 'e_barbar':
        order.forEach(i => {
          const p = P(i), str = roads(p) + countCard(p, d => d.key === 'g_skript'), u = units(p).length;
          if (u > str) { log(tl(`Barbarenüberfall: ${p.name} hat ${u} Einheiten gegen Barbarenstärke ${str} – Sieg!`, `Barbarian Attack: ${p.name} has ${u} units against barbarian strength ${str} – victory!`)); pushFx({ t: 'token', who: i }); S.prompts.push({ kind: 'triumphOr', player: i, title: tl('Sieg über die Barbaren: 2 Rohstoffe nach Wahl', 'Victory over the barbarians: 2 resources of your choice') }); }
          else if (u < str) { const g = have(p, 'gold'); spend(p, 'gold', g); if (g) pushFx({ t: 'robbed', player: i, lost: g }); log(tl(`Barbarenüberfall: ${p.name} hat nur ${u} Einheiten gegen Barbarenstärke ${str} – die Barbaren rauben ${g} Gold.`, `Barbarian Attack: ${p.name} has only ${u} units against barbarian strength ${str} – the barbarians steal ${g} gold.`)); }
          else log(tl(`Barbarenüberfall: ${p.name} hält mit ${u} Einheiten gegen Stärke ${str} stand – kein Sieg, keine Niederlage.`, `Barbarian Attack: ${p.name} holds out with ${u} units against strength ${str} – no victory, no defeat.`));
        });
        break;
      case 'e_fahrt':
        order.forEach(i => { if (voyageTypes(P(i)).length) S.prompts.push({ kind: 'voyage', player: i }); else log(tl(`Glückliche Handelsfahrt: ${P(i).name} hat keine passende Handelsflotte.`, `Lucky Trade Voyage: ${P(i).name} has no suitable trade fleet.`)); });
        break;
      case 'e_probe':
        if (S.knight === null) { log(tl('Konflikt: Niemand hat das Ritterbanner – keine Wirkung.', 'Conflict: nobody holds the Knight\'s Banner – no effect.')); break; }
        if (!opp(S.knight).hand.length) { log(tl('Konflikt: Der Gegner hat keine Handkarten.', 'Conflict: the opponent has no hand cards.')); break; }
        S.prompts.push({ kind: 'probe', player: S.knight, n: Math.min(2, opp(S.knight).hand.length), title: tl('Konflikt: Wähle 2 Handkarten des Gegners', 'Conflict: choose 2 of your opponent\'s hand cards') });
        break;
      case 'e_bau': S.prompts.push({ kind: 'builderStack', player: a, exclude: null, next: 1 - a }); break;
      case 'e_pest':
        S.pestSafe = [];
        order.forEach(i => { if (P(i).hand.some(c => c.key === 'a_medicus') && hasCity(P(i)) && !hasCard(P(i), 'r_brunnen')) S.prompts.push({ kind: 'medicus', player: i }); });
        S.tasks.unshift({ type: 'pestApply' });
        break;
      case 'e_bettel':
        if (S.mill === null) { log(tl('Bettelmönche: Niemand hat die Handelsmacht.', 'Mendicant Friars: nobody owns the Trade Power.')); break; }
        for (let k = 0; k < 2; k++) S.prompts.push({ kind: 'give', player: S.mill, n: 1, title: tl('Bettelmönche: Schenke deinem Gegner 1 Rohstoff', 'Mendicant Friars: give your opponent 1 resource') });
        break;
      case 'e_nachbar':
        wineGain(order);
        S.reveal = {}; SI().forEach(i => { if (S.stacks[i].length && !(S.bans && S.bans[i])) S.reveal[i] = S.stacks[i][0].uid; });
        log(tl('Gute Nachbarschaft: Die obersten Karten der Ausbaustapel liegen jetzt offen.', 'Good Neighbors: the top cards of the expansion stacks are now face up.'));
        break;
      case 'e_kirchfest':
        order.forEach(i => { if (hasFx(P(i), 'r_muenster')) S.prompts.push({ kind: 'gain', player: i, n: 2, title: tl('Kirchenfest: 2 Rohstoffe nach Wahl', 'Church Feast: 2 resources of your choice') }); else log(tl(`${P(i).name} hat keine Kirche.`, `${P(i).name} has no Church.`)); });
        break;
      case 'e_scheuer':
        for (const p of S.players) {
          let n = 0; for (const x of boardCards(p)) if (CARDS[x.card.key].protect && live(x)) for (const r of siteRegions(p, x.col, x.site)) if (r.amt < 3) { r.amt++; n++; }
          log(tl(`Ertragreiches Jahr: ${p.name} erhält ${n} Rohstoff(e).`, `Bountiful Year: ${p.name} receives ${n} resource(s).`));
        }
        break;
      case 'e_wissen':
        order.forEach(i => { const k = countCard(P(i), d => d.key === 'g_skript' || d.key === 'r_buecher' || d.key === 'r_uni'); if (k) S.prompts.push({ kind: 'gain', player: i, n: k, title: tl(`Fortschritt: ${k} Rohstoff(e) nach Wahl`, `Progress: ${k} resource(s) of your choice`) }); else log(tl(`${P(i).name} hat kein Kloster, keine Bibliothek und keine Universität.`, `${P(i).name} has no Abbey, no Library and no University.`)); });
        break;
      case 'e_pluender': {
        if (S.knight === null) { log(tl('Überfall: Niemand hat das Ritterbanner – keine Wirkung.', 'Assault: nobody holds the Knight\'s Banner – no effect.')); break; }
        const v = opp(S.knight), bs = boardCards(v).filter(x => CARDS[x.card.key].kind === 'building' && x.card.guest === undefined);
        if (!bs.length) { log(tl(`Überfall: ${v.name} hat kein Gebäude.`, `Assault: ${v.name} has no building.`)); break; }
        if (bs.length <= 3) S.prompts.push({ kind: 'pickOpp', player: v.idx, target: 'self', cand: bs.map(x => x.card.uid), title: tl('Überfall: Welches Gebäude nimmst du auf die Hand zurück?', 'Assault: which building do you take back into hand?') });
        else S.prompts.push({ kind: 'pickOpp', player: S.knight, target: 'opp', collect: 3, chosen: [], cand: bs.map(x => x.card.uid), title: tl('Überfall: Wähle 3 Gebäude des Gegners (1 von 3)', 'Assault: choose 3 of your opponent\'s buildings (1 of 3)') });
        break;
      }
      case 'e_wende': wineGain(order); S.events = newEventStack(); pushFx({ t: 'shuffle', ev: 1 }); log(tl('Jahreswechsel: Der Ereignisstapel wird neu gemischt.', 'Year Change: the event stack is reshuffled.')); S.tasks.unshift({ type: 'face', face: 'karte' }); break;
    }
  },
  fehdeApply() {
    for (const i of [S.active, 1 - S.active]) {
      const p = P(i), safe = (S.sigSafe || []).includes(i);
      if ((S.starSafe || []).includes(i)) { log(tl(`${p.name} gibt 1 Stern ab – der Bürgerkrieg bleibt ohne Wirkung.`, `${p.name} gives up 1 star – the Civil War has no effect.`)); continue; }
      if (hasCard(p, 'r_kathed')) { log(tl(`${p.name} ist durch die Kathedrale vor dem Bürgerkrieg geschützt.`, `${p.name} is protected from the Civil War by the Cathedral.`)); continue; }
      const units = boardCards(p).filter(x => x.card.guest === undefined && ['knight', 'fleet', 'cannon'].includes(CARDS[x.card.key].sub) && !(CARDS[x.card.key].sub !== 'cannon' && p.cols[x.col].level === 2 && Object.values(p.cols[x.col].sites).some(c => c && CARDS[c.key].church && live({ card: c }))) && !(CARDS[x.card.key].sub === 'fleet' && (safe || flagProt(p, x) || litFleets(p).includes(x.card.uid))));
      if (units.length) S.prompts.push({ kind: 'pickOpp', player: 1 - i, target: 'opp', cand: units.map(x => x.card.uid), title: tl(`Bürgerkrieg: Welche Einheit muss ${p.name} zurücknehmen?`, `Civil War: which unit must ${p.name} take back?`) });
      else log(tl(`${p.name} ist vom Bürgerkrieg nicht betroffen.`, `${p.name} is not affected by the Civil War.`));
    }
    S.sigSafe = [];
  },
  unrestApply() {
    for (const i of [S.active, 1 - S.active]) { const p = P(i);
      if ((S.starSafe || []).includes(i)) { log(tl(`${p.name} gibt 1 Stern ab – die Unruhen bleiben ohne Wirkung.`, `${p.name} gives up 1 star – the unrest has no effect.`)); continue; }
      const n = unrestDue(p); if (n) S.prompts.push({ kind: 'pay', player: i, n, title: tl(`Unruhen: Gib ${n} Rohstoff(e) ab`, `Unrest: give up ${n} resource(s)`) }); else log(tl(`Unruhen: ${p.name} muss nichts zahlen.`, `Unrest: ${p.name} pays nothing.`)); }
    S.starSafe = [];
  },
  privApply(t) {
    const o = opp(t.by), safe = (S.sigSafe || []).includes(o.idx);
    const f = privTargets(o).filter(x => !(safe && CARDS[x.card.key].sub === 'fleet'));
    if (f.length) S.prompts.push({ kind: 'pickOpp', player: t.by, target: 'opp', dest: 'discard', cand: f.map(x => x.card.uid), title: tl(`${cname('u_kaper')}: Welche Flotte des Gegners kommt ganz aus dem Spiel?`, `${cname('u_kaper')}: which of your opponent's fleets is removed from the game?`) });
    else log(tl(`${o.name}s Flotten sind geschützt.`, `${o.name}'s fleets are protected.`));
    S.sigSafe = [];
  },
  flavoMove(t) {
    const p = P(t.p), o = opp(t.p), x = boardCards(p).find(b => CARDS[b.card.key].jester && b.card.guest === undefined); if (!x) return;
    const st = legalSites(o, 'u_flavo').find(s => s.on === undefined); if (!st || have(o, 'gold') < 1) return;
    spend(o, 'gold', 1); const c = takeFromBoard(p, x.card.uid); const tc = o.cols[st.col]; if (!tc.sites) tc.sites = {}; tc.sites[st.site] = c; c.builtTurn = S.turn; moved(c, 'board', p.idx, 'board', o.idx);
    pushFx({ t: 'build', player: o.idx, uid: c.uid, key: c.key }); log(tl(`${cname('u_flavo')} zieht weiter: ${o.name} zahlt 1 Gold und nimmt ihn auf.`, `${cname('u_flavo')} moves on: ${o.name} pays 1 gold and takes him in.`));
  },
  dogmaEnd(t) {
    for (const x of boardCards(P(t.p))) if (x.card.hex) { S.discard.push(x.card.hex.card); moved(x.card.hex.card, 'board', t.p, 'discard'); delete x.card.hex; log(tl(`Die Hexe auf ${cname(x.card.key)} von ${P(t.p).name} kommt auf den Ablagestapel.`, `The Witch on ${P(t.p).name}'s ${cname(x.card.key)} goes to the discard pile.`)); }
    const o = opp(t.p); for (const x of boardCards(o)) if (x.card.dogma && x.card.dogma.owner === t.p) { S.discard.push(x.card.dogma.card); moved(x.card.dogma.card, 'board', o.idx, 'discard'); delete x.card.dogma; log(tl(`Das Dogma auf ${cname(x.card.key)} von ${o.name} kommt auf den Ablagestapel.`, `The Dogma on ${o.name}'s ${cname(x.card.key)} goes to the discard pile.`)); }
  },
  pestApply() {
    for (const p of S.players) {
      if (hasCard(p, 'r_brunnen')) { log(tl(`${p.name} ist durch die Wasserversorgung geschützt.`, `${p.name} is protected by the Water Supply.`)); continue; }
      if ((S.pestSafe || []).includes(p.idx)) continue;
      const hit = new Set(), safe = new Set();
      p.cols.forEach((c, i) => { if (c.k === 'S' && c.level === 2) { const bath = Object.values(c.sites).some(x => x && CARDS[x.key].plagueCity && live({ card: x })); cityRegions(p, i).forEach(r => (bath ? safe : hit).add(r)); } });
      let n = 0; for (const r of hit) if (!safe.has(r) && r.amt > 0) { r.amt--; n++; }
      if (n) pushFx({ t: 'plague' }); log(tl(`Seuche: ${p.name} verliert ${n} Rohstoff(e).`, `Plague: ${p.name} loses ${n} resource(s).`));
    }
    S.pestSafe = [];
  },
  vogteiHit(t) { // Vogtei: Gegner würfelt „Ereigniskarte“
    const p = P(t.p); const x = boardCards(p).find(b => CARDS[b.card.key].tithe && live(b)); if (!x) return;
    let lost = 0; regionsOf(p).forEach(r => { if (r.res === 'erz' || r.res === 'wolle') { lost += r.amt; r.amt = 0; } });
    const c = takeFromBoard(p, x.card.uid), n = underStack(c, undefined, 'board', p.idx);
    log(tl(`Vogtei: Die Bauern begehren auf! ${p.name} verliert ${lost} Erz/Schafe, die Karte Vogtei kommt unter Stapel ${n + 1}.`, `Bailiwick: the peasants revolt! ${p.name} loses ${lost} ore/sheep and the Bailiwick goes under stack ${n + 1}.`));
  },
  production() {
    const n = S.dice.prod;
    if (S.unrest === S.turn) { log(tl('Unruhen: In diesem Zug gibt es keine Erträge.', 'Unrest: there is no production this turn.')); return; }
    for (const p of S.players) if (hasCard(p, 'p_marktfl')) { const k = regionsOf(p).filter(r => !r.store && r.num === n && r.amt >= 3).length; if (k) S.prompts.push({ kind: 'gain', player: p.idx, n: k, title: tl(`${cname('p_marktfl')}: ${k} Rohstoff(e) nach Wahl`, `${cname('p_marktfl')}: ${k} resource(s) of your choice`) }); }
    if (hasCard(P(S.active), 'g_vogtei')) S.prompts.push({ kind: 'gain', player: S.active, n: 1, title: tl('Vogtei: 1 Rohstoff nach Wahl', 'Bailiwick: 1 resource of your choice') });
    for (const p of S.players) {
      const got = [];
      const rep = new Set(); for (const x of boardCards(p)) if (CARDS[x.card.key].republic && live(x)) siteRegions(p, x.col, x.site).forEach(r => rep.add(r));
      for (const r of regionsOf(p)) if (r.num === n) { const b = r.amt; r.amt = rep.has(r) ? 3 : Math.min(3, r.amt + (1 << boostCount(p, r))); if (r.amt > b) got.push(`${r.amt - b} ${resN(r.res, r.amt - b)}`); }
      for (const x of boardCards(p)) if (x.card.store && x.card.guest === undefined && live(x) && siteRegions(p, x.col, x.site).some(r => r.num === n) && x.card.store.amt < 3) { x.card.store.amt++; got.push(tl(`1 Gold im ${cname(x.card.key)}`, `1 gold in the ${cname(x.card.key)}`)); }
      for (const x of boardCards(opp(p.idx))) if (CARDS[x.card.key].outpost && x.card.guest === p.idx) for (const r of siteRegions(opp(p.idx), x.col, x.site)) if (r.num === n) { const g = gain(p, r.res, 1); if (g) got.push(tl(`1 ${RES[r.res].n} (Handelsniederlassung)`, `1 ${RES[r.res].n} (Trading Post)`)); }
      if (got.length) pushFx({ t: 'prod', player: p.idx }); log(tl(`Ertrag ${n}: ${p.name} erhält ${got.length ? got.join(', ') : 'nichts'}.`, `Production ${n}: ${p.name} receives ${got.length ? got.join(', ') : 'nothing'}.`));
    }
  },
  attackRoll() {
    const at = S.attack, p = P(at.by), o = opp(at.by);
    const r = die(); at.roll = r; S.dice.attack = r; delete S.dice.duel; S.dice.roll++;
    const ok = at.defended ? r <= 2 : r <= 5; pushFx({ t: 'attack', ok, by: at.by, card: at.card });
    log(tl(`${p.name} würfelt für „${cname(at.card)}“: ${r} – ${ok ? 'Erfolg!' : 'Fehlschlag!'}`, `${p.name} rolls for “${cname(at.card)}”: ${r} – ${ok ? 'success!' : 'failure!'}`));
    if (at.card === 'a_weg') {
      if (ok) { S.prompts.push({ kind: 'steal', player: at.by, n: 2, title: tl('Raubzug: Raube 2 Rohstoffe', 'Raid: steal 2 resources') }); chapelGain(o); }
      else S.prompts.push({ kind: 'steal', player: o.idx, n: 2, title: tl('Der Überfall scheitert: Raube dem Angreifer 2 Rohstoffe', 'The raid fails: steal 2 resources from the attacker') });
      return;
    }
    const isT = x => at.card === 'a_raubritter' ? blackTarget(x) && x.card.guest === undefined : brandable(x) && x.card.guest === undefined;
    if (at.card === 'a_brand') { const c = brandTargets(ok ? p : o, ok ? o : p); if (c.length) S.prompts.push({ kind: 'pickOpp', player: ok ? at.by : o.idx, target: 'opp', cand: c.map(x => x.card.uid), title: ok ? tl('Angriff erfolgreich: Welche Karte muss der Gegner zurücknehmen?', 'Attack successful: which card must your opponent take back?') : tl('Angriff gescheitert: Welche Karte muss der Angreifer zurücknehmen?', 'Attack failed: which card must the attacker take back?') }); else log(tl('Es gibt kein passendes Ziel.', 'There is no suitable target.')); return; }
    if (ok) { const c = boardCards(o).filter(isT); if (c.length) S.prompts.push({ kind: 'pickOpp', player: at.by, target: 'opp', cand: c.map(x => x.card.uid), title: tl('Angriff erfolgreich: Welche Karte muss der Gegner zurücknehmen?', 'Attack successful: which card must your opponent take back?') }); }
    else { const c = boardCards(p).filter(isT); if (c.length) S.prompts.push({ kind: 'pickOpp', player: o.idx, target: 'opp', cand: c.map(x => x.card.uid), title: tl('Angriff gescheitert: Welche Karte muss der Angreifer zurücknehmen?', 'Attack failed: which card must the attacker take back?') }); else log(tl(`${p.name} hat nichts, was er verlieren könnte.`, `${p.name} has nothing to lose.`)); }
  },
  refill(t) {
    const p = P(t.p), lim = handLimit(p);
    if (p.hand.length < lim && S.stacks.some(s => s.length)) S.prompts.push({ kind: 'refill', player: t.p, left: lim - p.hand.length });
    else if (p.hand.length > lim && !S.sandbox) S.prompts.push({ kind: 'discard', player: t.p, then: { type: 'refill', p: t.p } });
    else if (!S.drew) { S.phase = 'exchange'; }
    else S.tasks.unshift({ type: 'endTurn' });
  },
  endTurn() {
    checkWin(); if (S.winner !== null) return;
    S.players.forEach(p => p.hand.forEach(c => delete c.fresh));
    statVP(); S.active = 1 - S.active; S.turn++; S.phase = 'roll'; S.forced = null; S.evForced = null; S.drew = false; S.exchanged = false; S.offers = 0; S.turnOffers = [];
    S.dice = { prod: null, ev: null, roll: S.dice.roll, attack: null }; S.lastEvent = null; S.attack = null; S.actN = 0;
    { const p = P(S.active); if (hasCard(p, 'g_wagner') && boardCards(p).some(x => x.card.key === 'g_wagner' && x.card.builtTurn !== S.turn)) S.prompts.push({ kind: 'wagonType', player: S.active }); }
    if (goodsFull(P(S.active), 'x_papier')) S.prompts.push({ kind: 'gain', player: S.active, n: 1, title: tl(`${cname('x_papier')}: 1 Rohstoff nach Wahl zu Zugbeginn`, `${cname('x_papier')}: 1 resource of your choice at the start of your turn`) });
    log(tl(`— Zug ${S.turn}: ${P(S.active).name} ist am Zug —`, `— Turn ${S.turn}: ${P(S.active).name} to play —`));
  },
};
function wineGain(order) { order.forEach(i => { if (hasCard(P(i), 'g_wein')) S.prompts.push({ kind: 'gain', player: i, n: 2, title: tl(`${cname('g_wein')}: 2 Rohstoffe nach Wahl`, `${cname('g_wein')}: 2 resources of your choice`) }); }); }
function runTasks() {
  for (let g = 0; g < 500; g++) {
    if (S.winner !== null) return;
    cleanPrompts();
    if (S.prompts.length || !S.tasks.length) break;
    const t = S.tasks.shift(); TASKS[t.type](t);
    updateTokens(); checkWin();
  }
}
function pruneEnvoy() { for (const p of S.players) { const e = envoyOf(p); if (e && e.card.hidden) e.card.hidden = e.card.hidden.filter(u => p.hand.some(h => h.uid === u)); } }
function afterChange() { pruneEnvoy(); updateTokens(); checkWin(); if (S.winner === null) { checkOverflow(); runTasks(); updateTokens(); checkWin(); } }

