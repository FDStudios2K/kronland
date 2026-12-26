// ================= Zauberer & Drachen (Z&D, 1999) =================
function zdOn() { return setsOn().includes('zd'); }
function isCit(c) { return !!(c && c.k === 'S' && c.citadel); }
function citCols(p) { return p.cols.map((c, i) => i).filter(i => isCit(p.cols[i])); }
function wizards(p) { return boardCards(p).filter(x => CARDS[x.card.key].wizard && x.card.guest === undefined); }
function wizReady(x) { return x.card.chT !== S.turn; } // in diesem Zug aufgeladen: erst im nächsten Zug wieder nutzbar
function magicOf(p) { return wizards(p).filter(wizReady).reduce((a, x) => a + (x.card.mana || 0), 0); }
function citHasWiz(p, i) { return wizards(p).some(x => Math.abs(x.col - i) === 1); }
function wizRegion(p, x) { const c = p.cols[x.col]; return x.site === 'mt' ? c.top : c.bot; }
function citWizMagic(p, i) { return wizards(p).filter(x => Math.abs(x.col - i) === 1 && wizReady(x)).reduce((a, x) => a + (x.card.mana || 0), 0); }
function stoneCit(p) { return citCols(p).find(i => citWizMagic(p, i) >= 6); }
function stoneOn() { return S.players.some(q => hasCard(q, 'b_stein')); }
function isAttackAct(d) { return !!(d.attack || d.kwAttack || d.zdAttack); }
function canMagic(p, d) {
  if (!d.mk || d.kind === 'book') return true; // Zauberbücher: Auslegen kostenlos, Zauberkraft erst beim Sprechen
  if (!wizards(p).length) return false;
  if (d.key === 'b_stein') return stoneCit(p) !== undefined;
  return magicOf(p) >= d.mk;
}
// Zauberkraft bezahlen: zuerst von den schwächsten Zauberern, damit ein starker Zauberer möglichst voll bleibt
function payMagic(p, n, opt = {}) {
  let ws = wizards(p).filter(wizReady);
  if (opt.cit !== undefined) ws = ws.filter(x => Math.abs(x.col - opt.cit) === 1);
  ws.sort((a, b) => ((a.card.uid === opt.keep) - (b.card.uid === opt.keep)) || ((a.card.mana || 0) - (b.card.mana || 0)) || (a.card.uid - b.card.uid));
  for (const x of ws) { if (!n) break; const t = Math.min(n, x.card.mana || 0); x.card.mana -= t; n -= t; }
}
function addMana(x, n) { const b = x.card.mana || 0; x.card.mana = Math.min(3, b + n); return x.card.mana - b; }
function books(p) { return boardCards(p).filter(x => CARDS[x.card.key].kind === 'book' && live(x) && x.card.guest === undefined); }
function bookReady(p, key) {
  const x = books(p).find(b => b.card.key === key); if (!x || x.card.useT === S.turn) return null;
  const d = CARDS[key]; if (d.zdAttack && stoneOn()) return null;
  return magicOf(p) >= d.mk ? x : null;
}
function vetoReady(o) { return !!bookReady(o, 'z_veto'); }
function dupRegions(p) { const l = new Set(lrRegions(p).map(r => r.id)); return borderRegions(p).filter(r => l.has(r.id)); }
function hexTargets(o) { return boardCards(o).filter(x => CARDS[x.card.key].kind === 'building' && x.card.guest === undefined && !x.card.hex); }
function citFreeSite(p) { for (const i of citCols(p)) for (const s of ['t1', 'b1']) if (!p.cols[i].sites[s]) return { col: i, site: s }; return null; }
function spyOk(p, c) { const d = CARDS[c.key]; return !(d.set === 'zd' && (d.wizard || d.kind === 'book' || (d.kind === 'action' && d.mk))) || citCols(p).length > 0; }
function potionTargets(p) { return boardCards(p).filter(x => x.card.guest === undefined && ['knight', 'dragon'].includes(CARDS[x.card.key].sub)); }
function swapOk(p, a, b) {
  const ca = p.cols[a.col], cb = p.cols[b.col], A = ca.sites[a.site], B = cb.sites[b.site];
  ca.sites[a.site] = null; cb.sites[b.site] = null;
  const fits = (x, at) => legalSites(p, x.key).some(s => s.col === at.col && s.site === at.site && s.on === undefined);
  let ok = false; try { ok = fits(A, b) && fits(B, a); } finally { ca.sites[a.site] = A; cb.sites[b.site] = B; }
  return ok;
}
function swapPairs(p) {
  const xs = boardCards(p).filter(x => x.card.guest === undefined && !x.card.hex && ['building', 'unit', 'landx', 'book'].includes(CARDS[x.card.key].kind)), out = [];
  for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) if (xs[i].card.key !== xs[j].card.key && swapOk(p, xs[i], xs[j])) out.push([xs[i].card.uid, xs[j].card.uid]);
  return out;
}
function regName(r) { return `${RES[r.res].reg} ${r.num}`; }
function spellUsable(p, key) {
  const o = opp(p.idx), stacks = SI().filter(i => stackOpen(p.idx, i) && S.stacks[i].length);
  switch (key) {
    case 'z_hueter': return S.events.length > 0;
    case 'z_insp': return stacks.length > 0;
    case 'z_auge': return stacks.length > 0 && p.hand.length > 0;
    case 'z_ort': return swapPairs(p).length > 0;
    case 'z_land': return dupRegions(p).length > 0 && dupRegions(o).length > 0;
    case 'z_rad': return S.phase === 'roll' && !S.evForced && S.forced === null;
    case 'z_wahr': return stacks.length > 0;
    case 'z_trank': return potionTargets(p).length > 0;
  }
  return false;
}
function spellMoves(p) { // Zaubersprüche, die jetzt gesprochen werden können
  return books(p).filter(x => { const d = CARDS[x.card.key]; return !d.reactive && (d.timing === 'roll' ? S.phase === 'roll' : S.phase === 'action') && bookReady(p, x.card.key) && spellUsable(p, x.card.key); });
}
function chargeable(p, x) { const r = wizRegion(p, x); return Math.min(r.amt, 3 - (x.card.mana || 0)); }
function playableZd(p, c) { // zusätzliche Bedingungen der Z&D-Aktionskarten
  const o = opp(p.idx);
  switch (c.key) {
    case 'a_duell': return wizards(p).length > 0 && wizards(o).length > 0;
    case 'a_hexe': return hexTargets(o).length > 0;
    case 'a_zhand': return books(o).length > 0 && !!citFreeSite(p);
    case 'a_bwelt': return S.events.some(k => k !== 'e_wende');
    case 'a_ahnen': return discardOpen(p.idx) && S.discard.some(x => CARDS[x.key] && CARDS[x.key].kind === 'action');
    case 'a_landw': return dupRegions(p).length > 0 && S.regionStack.length > 0;
    case 'a_wirbel': return regionsOf(o).some(r => r.amt > 0);
    case 'a_mater': return S.supply.city > 0 && p.cols.some(x => x.k === 'S' && x.level === 1 && !x.citadel);
  }
  return true;
}
const TL = (de, en) => tl(de, en);
function zdPlay(pi, c) { // Wirkung der Z&D-Aktionskarten; true = erledigt
  const p = P(pi), o = opp(pi), d = CARDS[c.key];
  switch (c.key) {
    case 'a_duell': S.prompts.push({ kind: 'zpick', purpose: 'duelMine', player: pi, cand: wizards(p).map(x => x.card.uid), title: TL(`${d.name}: Welcher deiner Zauberer tritt an?`, `${d.name}: which of your wizards competes?`) }); return true;
    case 'a_hexe': S.prompts.push({ kind: 'zpick', purpose: 'hex', player: pi, card: c, cand: hexTargets(o).map(x => x.card.uid), title: TL(`${d.name}: Auf welches Gebäude des Gegners legst du sie?`, `${d.name}: on which opposing building do you lay her?`) }); return true;
    case 'a_zhand': S.prompts.push({ kind: 'zpick', purpose: 'zhand', player: pi, cand: books(o).map(x => x.card.uid), title: TL(`${d.name}: Welches Zauberbuch stiehlst du?`, `${d.name}: which spellbook do you steal?`) }); return true;
    case 'a_bwelt': { const opts = S.events.map((k, i) => i).filter(i => S.events[i] !== 'e_wende'); S.prompts.push({ kind: 'zchoice', purpose: 'bwelt', player: pi, opts, labels: opts.map(i => `${i + 1}. ${EVENTS[S.events[i]].name}`), title: TL(`${d.name}: Welches Ereignis nimmst du aus dem Stapel? (1 = oberste Karte)`, `${d.name}: which event do you remove from the stack? (1 = top card)`) }); return true; }
    case 'a_ahnen': S.prompts.push({ kind: 'envoy', player: pi, only: 'act', exclude: c.uid, title: TL(`${d.name}: Welche Aktionskarte nimmst du aus dem Ablagestapel?`, `${d.name}: which action card do you take from the discard pile?`) }); return true;
    case 'a_landw': S.prompts.push({ kind: 'zreg', purpose: 'landw1', player: pi, cand: dupRegions(p).map(r => r.id), title: TL(`${d.name}: Welche doppelte Landschaft tauschst du aus?`, `${d.name}: which double region do you swap?`) }); return true;
    case 'a_wirbel': S.prompts.push({ kind: 'zreg', purpose: 'wirbel', player: pi, cand: regionsOf(o).filter(r => r.amt > 0).map(r => r.id), title: TL(`${d.name}: Welche Landschaft des Gegners verliert alle Rohstoffe?`, `${d.name}: which opposing region loses all its resources?`) }); return true;
    case 'a_mater': { const opts = p.cols.map((x, i) => i).filter(i => p.cols[i].k === 'S' && p.cols[i].level === 1 && !p.cols[i].citadel); S.prompts.push({ kind: 'zchoice', purpose: 'mater', player: pi, opts, labels: opts.map(i => TL(`Siedlung in Spalte ${i}`, `Settlement in column ${i}`)), title: TL(`${d.name}: Welche Siedlung wird zur Stadt?`, `${d.name}: which settlement becomes a city?`) }); return true; }
  }
  return false;
}
function castSpell(pi, key) {
  const p = P(pi), o = opp(pi), d = CARDS[key];
  switch (key) {
    case 'z_hueter': S.prompts.push({ kind: 'zchoice', purpose: 'hueter', player: pi, left: Math.min(3, S.events.length) }); break;
    case 'z_insp': S.overOk = S.turn; S.prompts.push({ kind: 'stackPick', player: pi, purpose: 'insp', step: 1, title: TL(`${d.name}: Von welchem Stapel ziehst du die oberste Karte? (1 von 2)`, `${d.name}: from which stack do you draw the top card? (1 of 2)`) }); break;
    case 'z_auge': S.overOk = S.turn; S.prompts.push({ kind: 'stackPick', player: pi, purpose: 'auge', title: TL(`${d.name}: Welchen Stapel durchsuchst du?`, `${d.name}: which stack do you search?`) }); break;
    case 'z_ort': { const pr = swapPairs(p), cand = [...new Set(pr.flat())]; S.prompts.push({ kind: 'zpick', purpose: 'ort1', player: pi, cand, title: TL(`${d.name}: Welche Karte soll den Platz wechseln?`, `${d.name}: which card changes its site?`) }); break; }
    case 'z_land': S.prompts.push({ kind: 'zreg', purpose: 'land1', player: pi, cand: dupRegions(p).map(r => r.id), title: TL(`${d.name}: Welche eigene doppelte Landschaft gibst du ab?`, `${d.name}: which of your double regions do you give?`) }); break;
    case 'z_rad': { const opts = ['turnier', 'handel', 'raeuber', 'jahr', 'karte']; S.prompts.push({ kind: 'zchoice', purpose: 'rad', player: pi, opts, labels: opts.map(f => FACES[f].name), title: TL(`${d.name}: Was soll der Ereigniswürfel zeigen?`, `${d.name}: what should the event die show?`) }); break; }
    case 'z_wahr': { const st = SI().filter(i => stackOpen(pi, i) && S.stacks[i].length); if (st.length > 4) S.prompts.push({ kind: 'zchoice', purpose: 'wahr', player: pi, opts: st, labels: st.map(i => TL(`Stapel ${i + 1} auslassen`, `Skip stack ${i + 1}`)), title: TL(`${d.name}: Welchen Stapel lässt du aus? Von den anderen 4 siehst du die oberste Karte.`, `${d.name}: which stack do you skip? You see the top card of the other 4.`) }); else S.prompts.push({ kind: 'zpeek', player: pi, uids: st.map(i => S.stacks[i][0].uid), title: d.name }); break; }
    case 'z_trank': S.prompts.push({ kind: 'zpick', purpose: 'trank', player: pi, cand: potionTargets(p).map(x => x.card.uid), title: TL(`${d.name}: Wer bekommt doppelte Stärke?`, `${d.name}: who gets double strength?`) }); break;
  }
}
function swapRegionData(a, b) { const t = [a.res, a.num]; a.res = b.res; a.num = b.num; b.res = t[0]; b.num = t[1]; }
const ZD_OPTS = {
  zchoice: pr => pr.purpose === 'hueter' ? [...S.events.slice(0, pr.left).map((k, i) => i), 'done'] : pr.opts,
  zpick: pr => pr.cand.filter(u => findUid(P(pr.player), u) || findUid(opp(pr.player), u)),
  zreg: pr => pr.cand.filter(id => S.players.some(q => regionsOf(q).some(r => r.id === id))),
  veto: pr => P(pr.by).hand.some(c => c.uid === pr.uid) && vetoReady(P(pr.player)) ? ['veto', 'no'] : ['no'],
  zsprung: pr => bookReady(P(pr.player), 'z_sprung') ? ['yes', 'no'] : ['no'],
  zpeek: pr => ['ok'],
  zunder: pr => P(pr.player).hand.filter(c => c.uid !== pr.exclude).map(c => c.uid),
};
Object.assign(PROMPTS, {
  zchoice(pr, a) {
    const p = P(pr.player);
    switch (pr.purpose) {
      case 'bwelt': { const [k] = S.events.splice(a, 1); log(TL(`${p.name} nimmt „${EVENTS[k].name}“ aus dem Ereignisstapel.`, `${p.name} removes “${EVENTS[k].name}” from the event stack.`)); break; }
      case 'mater': { p.cols[a].level = 2; S.supply.city--; showPiece(pr.player, 'city', a); pushFx({ t: 'city', player: pr.player, col: a }); log(TL(`Materialisation: ${p.name} verwandelt eine Siedlung in eine Stadt (+1 Siegpunkt).`, `Materialization: ${p.name} turns a settlement into a city (+1 victory point).`)); break; }
      case 'rad': S.evForced = a; log(TL(`Zeitrad: ${p.name} bestimmt den Ereigniswürfel.`, `Wheel of Time: ${p.name} chooses the event die.`)); break;
      case 'hueter': {
        if (a === 'done') { log(TL(`Hüter des Schicksals: ${p.name} ist fertig.`, `Guardian of Fate: ${p.name} is done.`)); break; }
        const [k] = S.events.splice(a, 1); S.events.push(k); log(TL(`Hüter des Schicksals: ${p.name} schiebt eine Ereigniskarte unter den Stapel.`, `Guardian of Fate: ${p.name} slides an event card under the stack.`));
        if (pr.left > 1) S.prompts.unshift({ ...pr, left: pr.left - 1 }); break;
      }
      case 'landw2': {
        const r = regionsOf(p).find(q => q.id === pr.region); const [nw] = S.regionStack.splice(a, 1); const old = [r.res, r.num];
        r.res = nw[0]; r.num = nw[1]; S.regionStack.push(old); shuffle(S.regionStack); pushFx({ t: 'shuffle' });
        log(TL(`Land, wandle Dich!: ${p.name} tauscht ${RES[old[0]].reg} ${old[1]} gegen ${RES[nw[0]].reg} ${nw[1]}.`, `Land, Change Thyself!: ${p.name} swaps ${RES[old[0]].reg} ${old[1]} for ${RES[nw[0]].reg} ${nw[1]}.`)); break;
      }
      case 'wahr': { const st = SI().filter(i => i !== a && stackOpen(pr.player, i) && S.stacks[i].length).slice(0, 4); S.prompts.unshift({ kind: 'zpeek', player: pr.player, uids: st.map(i => S.stacks[i][0].uid), title: CARDS.z_wahr.name }); break; }
    }
  },
  zpick(pr, a) {
    const p = P(pr.player), o = opp(pr.player);
    switch (pr.purpose) {
      case 'duelMine': S.prompts.unshift({ kind: 'zpick', purpose: 'duelTheirs', player: pr.player, mine: a, cand: wizards(o).map(x => x.card.uid), title: TL(`${CARDS.a_duell.name}: Welchen Zauberer des Gegners greifst du an?`, `${CARDS.a_duell.name}: which opposing wizard do you attack?`) }); break;
      case 'duelTheirs': {
        const fm = findUid(p, pr.mine), ft = findUid(o, a); if (!fm || !ft) break;
        const cm = fm.col.sites[fm.site], ct = ft.col.sites[ft.site];
        let x, y, n = 0; do { x = die() + (cm.mana || 0); y = die() + (ct.mana || 0); n++; } while (x === y && n < 20);
        S.dice.attack = x - (cm.mana || 0); S.dice.roll++; S.attack = null; S.dice.duel = [cm.key, x - (cm.mana || 0), cm.mana || 0, ct.key, y - (ct.mana || 0), ct.mana || 0];
        const lose = x > y ? [o, a] : [p, pr.mine], c = takeFromBoard(lose[0], lose[1]), at = underStack(c, undefined, 'board', lose[0].idx);
        pushFx({ t: 'attack', ok: x > y, by: pr.player, card: 'a_duell' });
        log(TL(`Duell der Zauberer: ${CARDS[cm.key].name} ${x} gegen ${CARDS[ct.key].name} ${y} – ${CARDS[c.key].name} unterliegt und kommt unter Stapel ${at + 1}.`, `Wizards' Duel: ${CARDS[cm.key].name} ${x} against ${CARDS[ct.key].name} ${y} – ${CARDS[c.key].name} loses and goes under stack ${at + 1}.`));
        break;
      }
      case 'hex': { const f = findUid(o, a); const t = f.col.sites[f.site]; t.hex = { owner: pr.player, card: pr.card }; log(TL(`${p.name} legt die Hexe auf ${cname(t.key)} von ${o.name}. Es wirkt nicht mehr, bis ${o.name} „?“ würfelt.`, `${p.name} lays the Witch on ${o.name}'s ${cname(t.key)}. It stops working until ${o.name} rolls “?”.`)); break; }
      case 'zhand': { const c = takeFromBoard(o, a), st = citFreeSite(p); if (st) { p.cols[st.col].sites[st.site] = c; delete c.useT; } else p.hand.push(c); moved(c, 'board', o.idx, st ? 'board' : 'hand', p.idx); log(TL(`Zauberhand: ${p.name} stiehlt ${o.name} das Zauberbuch „${cname(c.key)}“.`, `By Magic's Hand: ${p.name} steals the spellbook “${cname(c.key)}” from ${o.name}.`)); pushFx({ t: 'build', player: pr.player, uid: c.uid, key: c.key }); break; }
      case 'ort1': { const partners = swapPairs(p).filter(q => q.includes(a)).map(q => q[0] === a ? q[1] : q[0]); S.prompts.unshift({ kind: 'zpick', purpose: 'ort2', player: pr.player, first: a, cand: partners, title: TL(`${CARDS.z_ort.name}: Mit welcher Karte tauscht sie den Platz?`, `${CARDS.z_ort.name}: which card does it swap with?`) }); break; }
      case 'ort2': { const fa = findUid(p, pr.first), fb = findUid(p, a); const A = fa.col.sites[fa.site], B = fb.col.sites[fb.site]; fa.col.sites[fa.site] = B; fb.col.sites[fb.site] = A; log(TL(`Ort, wandle Dich!: ${p.name} vertauscht ${cname(A.key)} und ${cname(B.key)}.`, `Change Places: ${p.name} swaps ${cname(A.key)} and ${cname(B.key)}.`)); break; }
      case 'trank': { const f = findUid(p, a); const c = f.col.sites[f.site]; c.potion = S.turn + 1; log(TL(`Zaubertrank: ${cname(c.key)} hat bis zum Ende des nächsten gegnerischen Zuges doppelte Stärke.`, `Magic Potion: ${cname(c.key)} has double strength until the end of the opponent's next turn.`)); break; }
    }
  },
  zreg(pr, a) {
    const p = P(pr.player), o = opp(pr.player), rOf = (q, id) => regionsOf(q).find(r => r.id === id);
    switch (pr.purpose) {
      case 'wirbel': { const r = rOf(o, a), n = r.amt; r.amt = 0; pushFx({ t: 'robbed', player: o.idx, lost: n, cause: 'wind' }); log(TL(`Wirbelsturm: ${o.name} verliert ${n} Rohstoff(e) in ${regName(r)}.`, `Whirlwind: ${o.name} loses ${n} resource(s) in ${regName(r)}.`)); break; }
      case 'landw1': { const opts = S.regionStack.map((x, i) => i); S.prompts.unshift({ kind: 'zchoice', purpose: 'landw2', player: pr.player, region: a, opts, labels: S.regionStack.map(x => `${RES[x[0]].reg} ${x[1]}`), title: TL(`${CARDS.a_landw.name}: Welche Landschaft nimmst du aus dem Stapel?`, `${CARDS.a_landw.name}: which region do you take from the stack?`) }); break; }
      case 'land1': S.prompts.unshift({ kind: 'zreg', purpose: 'land2', player: pr.player, mine: a, cand: dupRegions(o).map(r => r.id), title: TL(`${CARDS.z_land.name}: Welche doppelte Landschaft des Gegners bekommst du?`, `${CARDS.z_land.name}: which double region of your opponent do you get?`) }); break;
      case 'land2': { const m = rOf(p, pr.mine), t = rOf(o, a); const was = [regName(m), regName(t)]; swapRegionData(m, t); log(TL(`Landzauber: ${p.name} tauscht ${was[0]} gegen ${was[1]} von ${o.name}. Die Rohstoffe bleiben liegen.`, `Earth Magic: ${p.name} swaps ${was[0]} for ${o.name}'s ${was[1]}. The resources stay.`)); break; }
    }
  },
  veto(pr, a) {
    const p = P(pr.player), by = P(pr.by);
    if (a === 'veto') {
      const x = bookReady(p, 'z_veto'); payMagic(p, CARDS.z_veto.mk); x.card.useT = S.turn;
      const i = by.hand.findIndex(c => c.uid === pr.uid); const [c] = by.hand.splice(i, 1), at = underStack(c, undefined, 'hand', by.idx);
      pushFx({ t: 'attack', ok: true, by: pr.player, card: 'z_veto' });
      log(TL(`Zauberveto: ${p.name} verhindert „${cname(c.key)}“. ${by.name} schiebt die Karte unter Stapel ${at + 1}.`, `Countermagic: ${p.name} stops “${cname(c.key)}”. ${by.name} slides the card under stack ${at + 1}.`));
    } else S.tasks.unshift({ type: 'zplay', p: pr.by, uid: pr.uid });
  },
  zsprung(pr, a) {
    const p = P(pr.player);
    if (a !== 'yes') { if (pr.what === 'face') S.tasks.unshift({ type: 'face', face: pr.face }); return; }
    const x = bookReady(p, 'z_sprung'); payMagic(p, CARDS.z_sprung.mk); x.card.useT = S.turn;
    if (pr.what === 'card') { const k = S.tasks.findIndex(t => t.type === 'event' && t.key === pr.key); if (k >= 0) S.tasks.splice(k, 1); if (pr.key === 'e_wende') S.events.push(pr.key); }
    const ev = DIE_FACES[Math.floor(rnd() * 6)]; S.dice.ev = ev; S.dice.roll++;
    log(TL(`Zeitsprung: ${p.name} erklärt ${pr.what === 'card' ? `„${EVENTS[pr.key].name}“` : `„${FACES[pr.face].name}“`} für ungültig. Neuer Ereigniswurf: „${FACES[ev].name}“.`, `Timejump: ${p.name} declares ${pr.what === 'card' ? `“${EVENTS[pr.key].name}”` : `“${FACES[pr.face].name}”`} void. New event roll: “${FACES[ev].name}”.`));
    pushFx({ t: 'attack', ok: true, by: pr.player, card: 'z_sprung' });
    S.tasks.unshift({ type: 'face', face: ev });
  },
  zpeek(pr, a) {},
  zunder(pr, a) { const p = P(pr.player), i = p.hand.findIndex(c => c.uid === a); const [c] = p.hand.splice(i, 1); underStack(c, pr.stack, 'hand', p.idx, [p.idx]); log(TL(`${p.name} schiebt eine Karte unter Stapel ${pr.stack + 1}.`, `${p.name} slides a card under stack ${pr.stack + 1}.`), [p.idx], TL(`${p.name} schiebt „${cname(c.key)}“ unter Stapel ${pr.stack + 1}.`, `${p.name} slides “${cname(c.key)}” under stack ${pr.stack + 1}.`)); },
});
Object.assign(TASKS, {
  zsFace(t) { const w = S.players.find(q => bookReady(q, 'z_sprung')); if (w) S.prompts.push({ kind: 'zsprung', player: w.idx, what: 'face', face: t.face }); else S.tasks.unshift({ type: 'face', face: t.face }); },
  zsCard(t) { const w = S.players.find(q => bookReady(q, 'z_sprung')); if (w) S.prompts.push({ kind: 'zsprung', player: w.idx, what: 'card', key: t.key }); },
  zplay(t) { playCard(t.p, t.uid); },
});
function zdAct(pi, a) { // Aktionen der Z&D-Karten im eigenen Zug; Rückgabe: Fehlertext oder null
  const p = P(pi);
  switch (a.type) {
    case 'charge': {
      if (S.phase !== 'action') return TL('Nur in der Aktionsphase.', 'Only in the action phase.');
      const x = wizards(p).find(w => w.card.uid === a.uid); if (!x) return TL('Kein eigener Zauberer.', 'Not your wizard.');
      const n = a.n | 0; if (n < 1 || n > chargeable(p, x)) return TL('So viel Zauberkraft kann er nicht aufnehmen.', 'He cannot take that much magic power.');
      const r = wizRegion(p, x); r.amt -= n; x.card.mana = (x.card.mana || 0) + n; x.card.chT = S.turn;
      log(TL(`${p.name} lädt ${cname(x.card.key)} mit ${n} ${resN(r.res, n, 'dat')} auf (Zauberkraft ${x.card.mana}). In diesem Zug kann er nicht mehr zaubern.`, `${p.name} charges ${cname(x.card.key)} with ${n} ${resN(r.res, n)} (magic power ${x.card.mana}). He cannot cast this turn any more.`));
      return null;
    }
    case 'spell': {
      const x = books(p).find(b => b.card.uid === a.uid); if (!x) return TL('Kein eigenes Zauberbuch.', 'Not your spellbook.');
      if (!spellMoves(p).some(b => b.card.uid === a.uid)) return TL('Dieser Zauber kann jetzt nicht gesprochen werden.', 'This spell cannot be cast now.');
      const d = CARDS[x.card.key]; payMagic(p, d.mk); x.card.useT = S.turn;
      log(TL(`${p.name} spricht den Zauber „${d.name}“ (${d.mk} Zauberkraft).`, `${p.name} casts “${d.name}” (${d.mk} magic power).`)); pushFx({ t: 'build', player: pi, uid: x.card.uid, key: x.card.key });
      castSpell(pi, x.card.key); return null;
    }
    case 'zmill': {
      if (S.phase !== 'action') return TL('Nur in der Aktionsphase.', 'Only in the action phase.');
      const m = boardCards(p).find(b => b.card.uid === a.uid && CARDS[b.card.key].zmill && live(b) && b.card.guest === undefined), w = wizards(p).find(b => b.card.uid === a.wiz);
      if (!m || m.card.useT === S.turn || !w || (w.card.mana || 0) >= 3 || have(p, 'gold') < 1) return TL('Die Zaubermühle geht gerade nicht.', 'The Magic Mill cannot be used now.');
      spend(p, 'gold', 1); addMana(w, 1); m.card.useT = S.turn; pushFx({ t: 'coin' });
      log(TL(`Zaubermühle: ${p.name} zahlt 1 Gold – ${cname(w.card.key)} hat jetzt ${w.card.mana} Zauberkraft.`, `Magic Mill: ${p.name} pays 1 gold – ${cname(w.card.key)} now has ${w.card.mana} magic power.`)); return null;
    }
    case 'zkitchen': {
      if (S.phase !== 'action') return TL('Nur in der Aktionsphase.', 'Only in the action phase.');
      const k = boardCards(p).find(b => b.card.uid === a.uid && CARDS[b.card.key].kitchen && live(b) && b.card.guest === undefined);
      if (!k || k.card.useT === S.turn || magicOf(p) < 1) return TL('Die Zauberküche geht gerade nicht.', 'The Magic Kitchen cannot be used now.');
      payMagic(p, 1); k.card.useT = S.turn; const r = die(); S.dice.attack = r; delete S.dice.duel; S.dice.roll++;
      if (r >= 3) { S.prompts.push({ kind: 'gain', player: pi, n: 1, title: TL(`Zauberküche (${r}): 1 Rohstoff nach Wahl`, `Magic Kitchen (${r}): 1 resource of your choice`) }); log(TL(`Zauberküche: ${p.name} würfelt ${r} – 1 Rohstoff nach Wahl.`, `Magic Kitchen: ${p.name} rolls ${r} – 1 resource of your choice.`)); }
      else if (r === 1) { const c = takeFromBoard(p, a.uid); S.discard.push(c); moved(c, 'board', pi, 'discard'); log(TL(`Zauberküche: ${p.name} würfelt 1 – die Zauberküche explodiert!`, `Magic Kitchen: ${p.name} rolls 1 – the Magic Kitchen explodes!`)); pushFx({ t: 'robbed', player: pi, lost: 0, cause: 'kitchen' }); }
      else log(TL(`Zauberküche: ${p.name} würfelt 2 – nichts passiert.`, `Magic Kitchen: ${p.name} rolls 2 – nothing happens.`));
      return null;
    }
  }
  return undefined;
}
// Bot: Wert der Z&D-Karten
function zdValue(p, key) {
  const d = CARDS[key], o = opp(p.idx), cits = citCols(p).length, wz = wizards(p).length, mg = magicOf(p);
  const wizInHand = p.hand.some(c => CARDS[c.key].wizard);
  if (key === 'x_zit') { const can = p.cols.some(c => c.k === 'S' && c.level === 1 && !c.citadel); return can ? (cits ? 1 : 2.2) + (wizInHand ? 1.4 : 0) : 0.2; }
  if (d.wizard) { if (!cits) return 1.4; const sites = legalSites(p, key).length; return sites ? 3.2 + (wz ? 0 : 1.2) : 0.9; }
  if (!cits && d.color === 'purple') return 0.8;
  if (d.kind === 'book') { const base = { z_insp: 2.6, z_auge: 2.4, z_rad: 2.2, z_trank: 1.8, z_land: 1.6, z_veto: 2.0, z_sprung: 1.9, z_hueter: 1.2, z_wahr: 0.9, z_ort: 0.9 }[key] || 1; return wz ? base : base * 0.5; }
  if (d.sub === 'dragon') return (wz ? 2.2 : 0.6) + (S.knight !== p.idx ? 1 : 0.3) + d.sp * 0.15;
  if (key === 'b_stein') return citCols(p).length >= 2 ? 4 : 0.5;
  if (key === 'b_zkueche') return wz ? 1.8 : 0.5;
  if (key === 'b_zmuehle') return wz ? 2 : 0.5;
  if (d.kind === 'action') {
    if (!wz) return 0.4;
    switch (key) {
      case 'a_duell': return wizards(o).length ? 2.4 : 0.8;
      case 'a_hexe': return wz >= 2 && hexTargets(o).length ? 2.6 : 0.6;
      case 'a_zhand': return books(o).length ? 2.4 : 0.6;
      case 'a_bwelt': return 1;
      case 'a_ahnen': return 1.8;
      case 'a_landw': return 1.1;
      case 'a_wirbel': return 2.4;
      case 'a_mater': return wz >= 2 ? 4 : 1.2;
    }
  }
  return 1;
}
function zdEventBad(p, face, key) { // Bot: Lohnt sich der Zeitsprung?
  const o = opp(p.idx);
  if (face === 'raeuber') return robLoss(p) >= 2;
  if (face === 'handel') return S.mill === o.idx;
  if (face === 'turnier') return tourney(o) > tourney(p);
  if (key === 'e_fehde') return boardCards(p).some(x => x.card.guest === undefined && ['knight', 'fleet', 'cannon'].includes(CARDS[x.card.key].sub));
  if (key === 'e_pest') return hasCity(p);
  if (key === 'e_probe') return S.knight === o.idx && p.hand.length >= 2;
  if (key === 'e_komet') return vp(p) > 3 && p.hand.some(c => cardValue(p, c.key) >= 2.5);
  if (key === 'e_pluender') return S.knight === o.idx;
  return false;
}
function zdBotPrompt(pi, pr, mv) { // Antworten des Computers auf Z&D-Fragen; null = Standard
  const p = P(pi), o = opp(pi), val = m => m.a.value;
  const best = (list, score) => list.length ? list.reduce((a, b) => score(b) > score(a) ? b : a).a : null;
  const card = u => { const f = findAny(pi, u); return f ? f.col.sites[f.site] : null; };
  switch (pr.kind) {
    case 'veto': { const d = CARDS[pr.key]; const want = isAttackAct(d) || ['a_spitzel', 'a_hofdame', 'a_bestech', 'a_bann', 'a_dogma', 'a_stern', 'a_mater'].includes(pr.key); return (mv.find(m => val(m) === (want ? 'veto' : 'no')) || mv[0]).a; }
    case 'zsprung': return (mv.find(m => val(m) === (zdEventBad(p, pr.face, pr.key) ? 'yes' : 'no')) || mv[0]).a;
    case 'zpeek': return mv[0].a;
    case 'zunder': return best(mv, m => -cardValue(p, p.hand.find(c => c.uid === val(m)).key));
    case 'zreg': {
      const rOf = id => S.players.flatMap(q => regionsOf(q)).find(r => r.id === id);
      if (pr.purpose === 'wirbel') return best(mv, m => rOf(val(m)).amt + (boosted(o, rOf(val(m))) ? 1 : 0));
      if (pr.purpose === 'landw1' || pr.purpose === 'land1') return best(mv, m => -rOf(val(m)).amt - (boosted(p, rOf(val(m))) ? 3 : 0));
      if (pr.purpose === 'land2') return best(mv, m => rOf(val(m)).amt);
      return mv[0].a;
    }
    case 'zpick': {
      if (pr.purpose === 'duelMine') return best(mv, m => (card(val(m)) || {}).mana || 0);
      if (pr.purpose === 'duelTheirs') return best(mv, m => -((card(val(m)) || {}).mana || 0));
      if (pr.purpose === 'hex' || pr.purpose === 'zhand') return best(mv, m => { const c = card(val(m)); return c ? cardValue(o, c.key) + (CARDS[c.key].vp || 0) * 3 : 0; });
      if (pr.purpose === 'trank') return best(mv, m => CARDS[(card(val(m)) || {}).key || 'u_ismai'].sp || 0);
      return mv[0].a;
    }
    case 'zchoice': {
      if (pr.purpose === 'rad') { const pick = S.mill === pi ? 'handel' : tourney(p) > tourney(o) ? 'turnier' : 'jahr'; return (mv.find(m => val(m) === pick) || mv[0]).a; }
      if (pr.purpose === 'hueter') { const bad = mv.find(m => val(m) !== 'done' && zdEventBad(p, null, S.events[val(m)])); return (bad || mv.find(m => val(m) === 'done') || mv[0]).a; }
      if (pr.purpose === 'bwelt') return (mv.find(m => zdEventBad(p, null, S.events[val(m)])) || mv[0]).a;
      if (pr.purpose === 'landw2') return best(mv, m => { const r = S.regionStack[val(m)]; return (r[0] === 'gold' ? 0.5 : 0) + (botNeed(p)[r[0]] ? 1 : 0); });
      return mv[0].a;
    }
  }
  return null;
}
function zdBotAction(pi, mv) { // Z&D-Züge des Computers in der Aktionsphase; null = nichts
  const p = P(pi), o = opp(pi), need = botNeed(p);
  const f = fn => { const m = mv.find(fn); return m && m.a; };
  // Zauberer aufladen mit Rohstoffen, die gerade übrig sind
  const ch = mv.filter(m => m.a.type === 'charge' && m.a.n === 1).find(m => { const x = wizards(p).find(w => w.card.uid === m.a.uid); const r = wizRegion(p, x); return surplus(p, r.res, need) >= 1 && (x.card.mana || 0) < 3 && (r.res !== 'gold' || surplus(p, 'gold', need) >= 2); });
  if (ch) return ch.a;
  const ml = f(m => m.a.type === 'zmill' && surplus(p, 'gold', need) >= 1); if (ml) return ml;
  const kt = f(m => m.a.type === 'zkitchen' && magicOf(p) >= 3); if (kt) return kt;
  const spell = k => f(m => m.a.type === 'spell' && books(p).some(b => b.card.uid === m.a.uid && b.card.key === k));
  const ins = spell('z_insp'); if (ins && p.hand.length <= handLimit(p)) return ins;
  const eye = spell('z_auge'); if (eye && p.hand.some(c => cardValue(p, c.key) < 1.5)) return eye;
  const tr = spell('z_trank'); if (tr && S.knight !== pi && strength(p) * 2 > strength(o) && strength(p) > 0) return tr;
  const ld = spell('z_land'); if (ld && dupRegions(o).some(r => r.amt >= 2)) return ld;
  return null;
}

if (typeof module !== 'undefined') module.exports = { waiveChoices, discOf, get S() { return S; }, set S(v) { S = v; }, newGame, act, afterChange, runTasks, promptOptions, P, opp, vp, have, totalRes, legalSites, canPlace, canPlayAction, canRoad, canSettlement, canCity, CARDS, EVENTS, RK, RES, tradeRate, boardCards, handLimit, strength, tourney, tradePts, searchCost };

