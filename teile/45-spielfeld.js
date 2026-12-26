// ---------- Breite Spielfelder: Rand und Scrollposition ----------
const boardPos = {}; // je Spieler: zuletzt gezeigter Ausschnitt
function boardZoom(bs) { return bs.offsetWidth ? bs.getBoundingClientRect().width / bs.offsetWidth : 1; }
function keepBoards() {
  document.querySelectorAll('.bscroll').forEach(bs => { if (bs.offsetWidth) boardPos[bs.dataset.p] = { gid: bs.dataset.gid, first: bs.dataset.first, left: bs.scrollLeft, max: bs.scrollWidth - bs.clientWidth, tgt: !!bs.querySelector('.target') }; });
}
// Die Neigung vergrößert das Spielfeld optisch über seinen Kasten hinaus; links und oben ist dieser Teil ohne Rand nicht erreichbar
function padBoard(bs) {
  const b = bs.querySelector('.board'); if (!b || !bs.offsetWidth) return;
  const z = boardZoom(bs), tilt = b.getBoundingClientRect(); b.style.transform = 'none';
  const flat = b.getBoundingClientRect(); b.style.transform = '';
  const pad = (over, extra) => Math.ceil(Math.max(0, over / z)) + extra + 'px';
  bs.style.paddingLeft = bs.style.paddingRight = pad((tilt.width - flat.width) / 2, 8);
  bs.style.paddingTop = pad(flat.top - tilt.top, 22); bs.style.paddingBottom = pad(tilt.bottom - flat.bottom, 22); // 22: Platz für Schatten und Aufleuchten
}
function restoreBoards() {
  document.querySelectorAll('.bscroll').forEach(bs => {
    padBoard(bs);
    const max = bs.scrollWidth - bs.clientWidth, o = boardPos[bs.dataset.p]; if (max <= 0) return;
    const old = o && o.gid === bs.dataset.gid && o.max > 0 ? o : null;
    if (!old) bs.scrollLeft = max / 2; // zuerst die Mitte zeigen
    else bs.scrollLeft = old.first === bs.dataset.first ? old.left : old.left + max - old.max; // links angebaut: Ausschnitt bleibt stehen
    const t = [...bs.querySelectorAll('.target')]; if (!t.length || (o && o.tgt)) return;
    // Neue Bauziele außerhalb des Ausschnitts: zum nächstgelegenen rücken
    const v = bs.getBoundingClientRect(), z = boardZoom(bs);
    const off = t.map(x => { const q = x.getBoundingClientRect(); return q.left < v.left ? q.left - v.left - 12 : q.right > v.right ? q.right - v.right + 12 : 0; });
    bs.scrollLeft += off.reduce((a, c) => Math.abs(c) < Math.abs(a) ? c : a) / z;
  });
}
addEventListener('resize', () => document.querySelectorAll('.bscroll').forEach(padBoard));

// ---------- Fürstentum ----------
function regionCell(p, r, attrs, cls, prot) {
  const safe = prot.has(r.id) && (r.res === 'erz' || r.res === 'wolle'); // Räuber nehmen nur Erz und Schafe
  const hot = S.dice.prod === r.num && S.phase !== 'roll' && S.phase !== 'setup';
  const slots = [0, 1, 2].map(k => `<div class="slot ${k < r.amt ? 'full' : ''}">${rIco(r.res)}</div>`).join('');
  if (isFlash('g' + r.id)) cls = (cls || '') + ' flashnew';
  return `<div class="cell region ${cls || ''}" ${attrs || ''} data-zr="${r.res}|${r.num}|${r.amt}|${safe ? 1 : 0}|${boardCards(p).filter(x => { const d = CARDS[x.card.key]; return (d.boost === r.res || d.boostAll) && x.card.guest === undefined && siteRegions(p, x.col, x.site).includes(r); }).map(x => x.card.key).join(',')}|${boardCards(p).some(x => CARDS[x.card.key].republic && siteRegions(p, x.col, x.site).includes(r)) ? 1 : 0}" title="${RES[r.res].reg}: ${tl('Ertragszahl', 'production number')} ${r.num}, ${tl('Vorrat', 'stock')} ${r.amt} ${tl('von', 'of')} 3${safe ? tl(' (vor Räubern geschützt)', ' (protected from robbers)') : ''}">
    ${ovImage('regions', r.res) ? `<img class="scene" src="${ovImage('regions', r.res)}" alt="">` : sceneSvg(r.res)}${dieSVG(r.num, 'bdie' + (hot ? ' hot' : ''))}${safe ? `<div class="prot" title="${CARDS.g_wehr.name}"></div>` : ''}
    <div class="rname">${RES[r.res].reg}</div><div class="slots">${slots}</div></div>`;
}
function boardHTML(p, isMe) {
  const n = p.cols.length, prot = protectedIds(p), city = p.cols.some(c => c.k === 'S' && c.level === 2);
  const me = P(humanIdx()), mvC = ui.move ? (boardCards(me).find(x => x.card.uid === ui.move) || {}).card : null, selC = mvC || (ui.sel ? (me.hand.find(c => c.uid === ui.sel) || (S.open || []).find(c => c.uid === ui.sel)) : null);
  const sel = selC && S.active === humanIdx() ? legalSites(me, selC.key).filter(x => (x.on ?? me.idx) === p.idx && !(mvC && x.on !== undefined)) : [];
  const outer = city || p.cols.some(c => c.k === 'R' && c.sites && (c.sites.mt || c.sites.mb)) || sel.some(x => x.site === 'mt' || x.site === 'mb');
  const rows = outer ? ['t2', 't1', 'mid', 'b1', 'b2'] : ['t1', 'mid', 'b1'];
  const tgt = (i, row) => { const x = sel.find(s => s.col === i && s.site === row); return x ? `data-a="site" data-col="${i}" data-site="${row}"${x.on !== undefined ? ` data-on="${x.on}"` : ''}` : ''; };
  const mini = (card, extra) => { const d = CARDS[card.key]; const guest = card.guest !== undefined && card.guest !== p.idx;
    extra = (extra || '') + (card.dogma ? `<span class="xtag dog" title="${esc(tip(CARDS.a_dogma))}">${ico('i-m-cross', 'inl')} ${esc(CARDS.a_dogma.name)}</span>` : '') + (card.lvl !== undefined ? `<span class="xtag lvl" title="${tl('Siegpunkte des Triumphbogens', 'Victory points of the Triumphal Arch')}">${ico('i-flag', 'inl')} ${card.lvl}/3</span>` : '') + (card.goods !== undefined ? `<span class="xtag gd" title="${tl('Güter (bei 3 wirkt die Residenz)', 'Goods (the residence works at 3)')}">${ico('i-m-goods', 'inl')} ${card.goods}/3</span>` : '') + (card.store ? `<span class="xtag gd" title="${tl('Gold im Lager', 'Gold in store')}">${card.store.amt}/3 ${RES.gold.n}</span>` : '') + (card.hpStore !== undefined ? `<span class="xtag gd" title="${tl('Gespeicherte Handelspunkte', 'Stored trade points')}">${ico('i-mill', 'inl')} ${card.hpStore}/3</span>` : '') + (CARDS[card.key].stash ? `<span class="xtag gd" title="${tl('Inhalt des Speichers (sicher)', 'Storehouse contents (safe)')}">${ico('i-m-goods', 'inl')} ${card.stash ? card.stash.n + ' ' + resN(card.stash.res, card.stash.n) : tl('leer', 'empty')}</span>` : '') + (card.pawn ? `<span class="xtag dog" title="${esc(tip(CARDS.a_pfand))}">${ico('i-m-pawn', 'inl')} ${tl('verpfändet', 'pawned')}</span>` : '') + (d.wizard ? `<span class="xtag mana" title="${tl('Zauberkraft', 'Magic power')}${card.chT === S.turn ? tl(' – in diesem Zug aufgeladen, zaubert erst im nächsten Zug', ' – charged this turn, casts again next turn') : ''}">${ico('i-magic', 'inl')} ${card.mana || 0}/3${card.chT === S.turn ? ' ' + ico('i-m-time', 'inl') : ''}</span>` : '') + (card.hex ? `<span class="xtag hex" title="${esc(tip(CARDS.a_hexe))}">${ico('i-m-witch', 'inl')} ${esc(CARDS.a_hexe.name)}</span>` : '') + (card.potion >= S.turn ? `<span class="xtag mana" title="${esc(tip(CARDS.z_trank))}">${ico('i-m-flask', 'inl')} ×2</span>` : '') + (d.kind === 'book' && card.useT === S.turn ? `<span class="xtag gd">${tl('benutzt', 'used')}</span>` : '');
    return `<div class="cell mini ${kcls(d)} ${card.dogma || card.pawn || card.hex ? 'dogma' : ''} ${isFlash('c' + card.uid) ? 'flashnew' : ''} ${guest ? 'guest' : ''}" data-cuid="${card.uid}" data-zk="${card.key}" title="${esc(tip(d))}${guest ? esc(tl(' – gehört ' + P(card.guest).name, ' – belongs to ' + P(card.guest).name)) : ''}" ${guest ? `style="--gc:${pc(card.guest)}"` : ''}>${cardSet(d) ? `<span class="setb mini">${esc(setAb(cardSet(d)))}</span>` : ''}<div class="bpic">${ovImage('cards', card.key) ? `<img src="${ovImage('cards', card.key)}" alt="">` : ico(artId(d))}</div><b>${esc(d.name)}</b>${d.brew ? `<span class="brewtag">${card.rot ? '3 ' + ico('i-gauntlet', 'inl') : '2 ' + ico('i-mill', 'inl')}</span>` : ''}${badges(d)}${multTag(d)}${extra || ''}</div>`; };
  const gS = isMe && ui.mode === 'settlement' ? ['L', 'R'].filter(sd => canSettlement(p, sd, !!ui.starBuild)) : [], gL = gS.includes('L'), gR = gS.includes('R');
  const ghost = (sd, row) => row === 'mid' ? `<div class="cell site target ghostset" data-a="end" data-side="${sd}" title="${tl('Hier die neue Siedlung gründen', 'Found the new settlement here')}"><span>+</span><small>${esc(pieceName('settlement'))}</small></div>` : '<div class="cell ghostcol"></div>';
  let h = `<div class="board" style="grid-template-columns:${gL ? 'var(--bw) ' : ''}${p.cols.map(c => c.k === 'R' ? 'var(--rw)' : 'var(--bw)').join(' ')}${gR ? ' var(--bw)' : ''};grid-template-rows:${rows.map(r => r === 'mid' ? 'var(--mh)' : 'var(--rh)').join(' ')}">`;
  for (const row of rows) { if (gL) h += ghost('L', row); p.cols.forEach((c, i) => {
    if (c.k === 'R') {
      if (row === 't1' || row === 'b1') h += regionCell(p, row === 't1' ? c.top : c.bot, '', '', prot);
      else if (row === 'mid') {
        const end = i === 0 ? 'L' : i === n - 1 ? 'R' : null;
        const t = isMe && end && ((ui.mode === 'road' && canRoad(p, end, !!ui.starBuild)) || (ui.mode === 'settlement' && canSettlement(p, end, !!ui.starBuild))) ? `data-a="end" data-side="${end}"` : '';
        const rdT = tgt(i, 'rd'), rdC = c.sites && c.sites.rd;
        if (c.road) h += `<div class="cell roadc ${t || rdT ? 'target' : ''} ${isFlash(roadKey(p, i)) ? 'flashnew' : ''}" ${t || rdT} data-zp="road" data-zs="${pieceArt('road', p, i)}" title="${rdT ? tl('Freie Straße – hier den Barbarenstützpunkt anlegen', 'Free road – lay the Barbarian Stronghold here') : tl('Straße', 'Road')}">${t ? `<span style="position:absolute;top:2px;width:100%;text-align:center;font-weight:800;color:var(--gold2)">${tl('Siedlung ➜', 'Settlement ➜')}</span>` : ''}${pieceImg('road', pieceArt('road', p, i)) ? `<img class="rimg" src="${pieceImg('road', pieceArt('road', p, i))}" alt="">` : '<div class="road"></div>'}${rdC ? `<div class="rdcard">${mini(rdC)}</div>` : ''}</div>`;
        else h += t ? `<div class="cell site target" ${t}>+</div>` : '<div class="cell"></div>';
      } else if (row === 't2' || row === 'b2') { const site = row === 't2' ? 'mt' : 'mb', card = c.sites && c.sites[site], t = tgt(i, site), metro = isMetroCol(p, i);
        if (card) h += mini(card);
        else if (metro) h += t ? `<div class="cell site target metro" ${t} title="${tl('Bauplatz der Metropole – nur für Einheiten', 'Metropolis site – units only')}">+</div>` : `<div class="cell site metro" title="${tl('Bauplatz der Metropole – nur für Einheiten (Ritter, Handelsflotten, Schiffe)', 'Metropolis site – units only (knights, trade fleets, ships)')}"><span class="adj crown">${ico('i-m-crown')}</span></div>`;
        else h += t ? `<div class="cell site target landx" ${t} title="${tl('Landschaftsausbau an diese Landschaft legen', 'Lay the region expansion at this region')}">+</div>` : '<div class="cell"></div>'; }
      else h += '<div class="cell"></div>';
    } else if (row === 'mid') {
      const t = isMe && ui.mode === 'city' && canCity(p, i) ? `data-a="city" data-col="${i}"` : tgt(i, 'metro') || tgt(i, 'cit');
      const tok = (S.knight === p.idx && i === p.cols.findIndex(x => x.k === 'S')) ? ' ' + ico('i-m-swords', 'inl') : '';
      h += `<div class="cell town ${t ? 'target' : ''} ${isFlash(townKey(p, i)) ? 'flashnew' : ''}" data-town="${p.idx}-${i}" data-zs="${pieceArt(c.level === 2 ? 'city' : 'settlement', p, i)}" ${t} ${c.metro ? 'data-zk="x_metro"' : c.citadel ? 'data-zk="x_zit"' : `data-zp="${c.level === 2 ? 'city' : 'settlement'}"`} style="--pc:${pc(p.idx)}" title="${c.level === 2 ? tl('Stadt: 2 Siegpunkte, 4 Bauplätze', 'City: 2 victory points, 4 building sites') : tl('Siedlung: 1 Siegpunkt, 2 Bauplätze', 'Settlement: 1 victory point, 2 building sites')}">${pieceImg(c.level === 2 ? 'city' : 'settlement', pieceArt(c.level === 2 ? 'city' : 'settlement', p, i)) ? `<img class="timg" src="${pieceImg(c.level === 2 ? 'city' : 'settlement', pieceArt(c.level === 2 ? 'city' : 'settlement', p, i))}" alt="">` : ico(c.level === 2 ? 'i-tower' : 'i-house')}<b>${esc(pieceName(c.level === 2 ? 'city' : 'settlement'))}${tok}</b>${c.metro || c.citadel ? `<div class="citcard">${mini(c.metro || c.citadel)}</div>` : ''}<span class="tvp">${c.citadel ? '' : `<span title="${c.level === 2 ? tl('Stadt: 2 Siegpunkte', 'City: 2 victory points') : tl('Siedlung: 1 Siegpunkt', 'Settlement: 1 victory point')}">${ico('i-flag')}${c.level === 2 ? 2 : 1}</span>`}${c.citadel ? `<span class="x" title="${esc(CARDS.x_zit.name)}: ${citHasWiz(p, i) ? tl('2 Siegpunkte', '2 victory points') : tl('1 Siegpunkt (Zauberer abwesend)', '1 victory point (wizard absent)')}">${ico('i-magic', 'inl')}${citHasWiz(p, i) ? 2 : 1}</span>` : ''}${c.metro && CARDS.x_metro.vp ? `<span class="x" title="${esc(CARDS.x_metro.name)}: ${CARDS.x_metro.vp} ${tl('Siegpunkte', 'victory points')}">${ico('i-m-crown', 'inl')}${CARDS.x_metro.vp}</span>` : ''}</span></div>`;
    } else {
      const card = c.sites[row], outer = row === 't2' || row === 'b2';
      if (card) h += mini(card);
      else if (outer && c.level !== 2) h += '<div class="cell"></div>';
      else {
        const inner = !outer, isCity = c.level === 2;
        const innerFree = outer && !c.sites[row === 't2' ? 't1' : 'b1'];
        const tipTxt = innerFree ? tl('Äußerer Stadtplatz – erst belegbar, wenn der innere Platz darunter bzw. darüber belegt ist.', 'Outer city site – can only be used once the inner site next to it is taken.') : (isCity ? tl('Freier Stadtplatz – grüne und rote Karten.', 'Free city site – green and red cards.') : tl('Freier Platz – nur grüne Karten (rote erst nach dem Ausbau zur Stadt).', 'Free site – green cards only (red ones once this becomes a city).'))
          + ' ' + (inner ? tl('Wirkt auf die Landschaften links und rechts (⇆) – gut für Ertrags- und Wehrkarten.', 'Affects the regions to the left and right (⇆) – good for production and granary cards.') : tl('Grenzt an keine Landschaft.', 'Does not border any region.'));
        const mark = inner ? '<span class="adj">⇆</span>' : '';
        h += tgt(i, row) ? `<div class="cell site target" ${tgt(i, row)} title="${tipTxt}">+</div>` : `<div class="cell site ${innerFree ? 'locked' : ''}" title="${tipTxt}">${mark}</div>`;
      }
    }
  }); if (gR) h += ghost('R', row); }
  return h + '</div>';
}
function resPanel(p) {
  const regs = regionsOf(p);
  const rows = RK.map(r => { const rs = regs.filter(x => x.res === r), n = have(p, r), cap = rs.length * 3, rate = tradeRate(p, r);
    return `<div class="rrow ${n ? '' : 'zero'}" title="${RES[r].n}: ${n} ${tl('von', 'of')} ${cap} ${tl('Lagerplätzen · Tauschkurs', 'storage slots · trade rate')} ${rate}:1">${rIco(r)}<span class="rn">${RES[r].n}<small>${cap - n} ${tl('frei', 'free')} · ${rate}:1</small></span><b>${n}</b></div>`; }).join('');
  return `<div class="respanel" style="--pc:${pc(p.idx)}"><h4>${tl('Rohstoffe', 'Resources')}</h4>${rows}<div class="rtot"><span>${tl('Gesamt', 'Total')}</span><span>${totalRes(p)}</span></div></div>`;
}
function resChips(p) {
  const pin = ui.resPin[p.idx] === S.turn; // nur im Zug, in dem angeheftet wurde
  return `<span class="reschips ${pin ? 'pinned' : ''}" data-a="resPin" data-i="${p.idx}" title="${TOUCH ? tl('Antippen öffnet und schließt die Tabelle', 'Tap to open and close the table') : tl('Für Details mit der Maus darauf zeigen, Klick hält die Tabelle offen', 'Hover for details, click to keep the table open')}">${RK.map(r => `<span class="rc ${have(p, r) ? '' : 'zero'}">${rIco(r)}<b>${have(p, r)}</b></span>`).join('')}<span class="rsum">Σ ${totalRes(p)}</span><span class="respop">${resPanel(p)}</span></span>`;
}
const shortName = n => { const c = [...n]; return c.length > 12 ? c.slice(0, 11).join('').trimEnd() + '…' : n; };
function pbar(p, showBacks) {
  const i = p.idx;
  return `<div class="pbar"><span class="pname" title="${esc(p.name)}" style="--pc:${pc(i)}"><span class="crest"></span><span class="pn">${esc(shortName(p.name))}</span></span>
   <span class="chip vp" title="${tl('Siegpunkte', 'Victory points')}">${ico('i-flag')} ${vp(p)} / ${winVP()}</span>
   <span class="chip num" title="${tl('Stärke der Ritter', 'Knight strength')}">${ico('i-gauntlet')} ${strength(p)}</span>
   <span class="chip num" title="${tl('Turnierpunkte', 'Tournament points')}">${ico('i-helm')} ${tourney(p)}</span>
   <span class="chip num" title="${tl('Handelspunkte (zählen erst mit einer Stadt)', 'Trade points (count only once you have a city)')}">${ico('i-mill')} ${tradePts(p)}</span>
   ${resChips(p)}
   <span class="chip hnd" title="${tl('Handkarten / Limit', 'Hand cards / limit')}">${tl('Hand', 'Hand')} ${p.hand.length}/${handLimit(p)}</span>
   ${kwOn() ? `<span class="chip" title="${esc(tl('Volksstimmung: Sterne (höchstens 3). 1 Stern: Unruhen oder Bürgerkrieg ohne Wirkung. 2 Sterne: Straße oder Siedlung 1 Rohstoff billiger. 3 Sterne: neutrale oder Schutz-Aktionskarte aus der Ablage.', 'Popular Mood: stars (at most 3). 1 star: Unrest or Civil War has no effect. 2 stars: road or settlement 1 resource cheaper. 3 stars: neutral or defence action card from the discard pile.'))}">${ico('i-star', 'inl')} ${stars(p)}/${starCap(p)}</span>` : ''}
   ${showBacks && envoyOf(p) ? `<span class="chip" title="${esc(tl(`${cname('r_gesandt')}: Diese Handkarten hat ${p.name} seit dem Bau gezogen und muss sie dir zeigen.`, `${cname('r_gesandt')}: ${p.name} drew these hand cards since it was built and must show them to you.`))}">${ico('i-m-lens', 'inl')} ${envoyKnown(p).length ? envoyKnown(p).map(c => esc(CARDS[c.key].name)).join(', ') : tl('noch nichts gezogen', 'nothing drawn yet')}</span>` : ''}
   ${S.knight === i ? `<span class="chip tok" title="${tl('Ritterbanner: stärkste Rittermacht (+1 Siegpunkt)', 'Knight\'s Banner: strongest knights (+1 victory point)')}">${ico('i-knight')} ${tl('Ritterbanner', 'Banner')}</span>` : ''}
   ${S.mill === i ? `<span class="chip tok" title="${tl('Handelsmacht: meiste Handelspunkte (+1 Siegpunkt)', 'Trade Power: most trade points (+1 victory point)')}">${ico('i-mill')} ${tl('Handelsmacht', 'Trade Power')}</span>` : ''}
   </div>`;
}
// Hand des Gegners: nur Rückseiten, rechts oben in seinem Bereich
function backsHTML(p) {
  const n = p.hand.length; if (!n) return '';
  return `<div class="backs" style="--lap:${n > 5 ? -16 : 5}px" title="${esc(tl(`Handkarten von ${p.name}: ${n} (verdeckt)`, `${p.name}’s hand cards: ${n} (face down)`))}">${p.hand.map(c => `<span class="cback" data-back="${c.uid}"${flying.has(c.uid) ? ' style="visibility:hidden"' : ''}></span>`).join('')}</div>`;
}
function placeBacks() {
  const b = document.querySelector('#oppArea .backs'), f = document.querySelector('#oppArea .board'); if (!b || !f) return;
  const hits = () => f.getBoundingClientRect().right > b.getBoundingClientRect().left - 8;
  b.classList.remove('small', 'strip'); if (hits()) { b.classList.add('small'); if (hits()) b.classList.add('strip'); }
}
new ResizeObserver(placeBacks).observe($('oppArea'));
function handCard(p, c) {
  const d = CARDS[c.key]; let tag = '', go = false, dim = false;
  const myTurn = S.active === p.idx && !S.prompts.length;
  const exch = myTurn && S.phase === 'exchange' && !S.exchanged;
  if (exch) { tag = ui.exch.uid === c.uid ? tl('ausgewählt', 'selected') : tl('austauschen?', 'exchange?'); }
  else if (c.fresh) { tag = tl('neu – nächster Zug', 'new – next turn'); dim = true; }
  else if (!myTurn) dim = true;
  else if (d.kind === 'action') { if (canPlayAction(p, c)) { tag = tl('ausspielen', 'play'); go = true; } else { dim = true; tag = d.defend ? tl('Schutzkarte', 'defence card') : d.timing === 'settlement' ? tl('beim Siedlungsbau', 'when settling') : d.timing === 'preroll' ? tl('vor dem Wurf', 'before rolling') : !actionsAllowed() ? tl('ab Zug 3', 'from turn 3') : ''; } }
  else if (canPlace(p, c)) { tag = tl('bauen', 'build'); go = true; } else { dim = true; if (!condOk(p, d)) tag = condTxt(d); }
  if (myTurn && !exch && !c.fresh && d.kind === 'action' && !go && d.cond && !condOk(p, d)) tag = condTxt(d);
  const sel = ui.sel === c.uid || ui.exch.uid === c.uid;
  const fresh = ui.newCards && ui.newCards.has(c.uid) ? ' fresh' : '';
  return cardFace(c, { cls: (dim ? 'dim' : '') + (sel ? ' sel' : '') + fresh, tag: exch ? tag : '', go, hint: exch || go ? '' : tag, missFor: p });
}

