// ---------- Stapel ----------
function pileHTML(id, label, count, cls, iconId, pick, foot, rv) {
  const layers = Math.min(7, Math.ceil(count / 2));
  const thick = Array.from({ length: layers }, (_, k) => `${k + 1}px ${k + 1}px 0 ${k % 2 ? '#c9a95a' : '#8a6a3c'}`).join(',') || 'none';
  return `<div class="pile ${pick ? 'pick' : ''}" id="pile-${id}"><div class="pstack ${count ? cls : 'empty'}" style="--thick:${thick}" ${pick ? pick : ''}${rv ? ` data-zk="${rv.key}" data-cuid="${rv.uid}"` : ''}>${iconId ? ico(iconId, 'ico') : ''}<span class="pcount">${count}</span></div><div class="plab">${label}</div>${foot || ''}</div>`;
}
function openCardsHTML() { const op = S.open || [], hi = humanIdx();
  return op.filter((c, i, l) => l.findIndex(x => x.key === c.key) === i).map(c0 => { const same = op.filter(x => x.key === c0.key), c = same.find(x => x.uid === ui.sel) || same.find(x => canPlace(P(hi), x)) || c0; const d = CARDS[c.key], me = P(hi), ok = S.active === hi && !S.prompts.length && canPlace(me, c);
      return `<button class="odcard ${kcls(d)} ${ui.sel === c.uid ? 'sel' : ''} ${ok ? 'go' : ''}" data-a="openSel" data-uid="${c.uid}" data-zk="${c.key}" title="${esc(tip(d))}"><b>${esc(d.name)}</b><span class="cost">${costChips(ownCost(c).cost, d.stars, d.mk)}${saveTag(ownCost(c).saved)}</span>${same.length > 1 ? `<small>${same.length}× ${tl('übrig', 'left')}</small>` : ''}${c.key !== 'x_zit' && hasCard(me, c.key) ? `<small>${tl('hast du schon', 'you have one')}</small>` : ok ? `<small>${tl('bauen', 'build')}</small>` : ''}</button>`; }).join(''); }
// Gewählte Karte gehört auf das Feld des Gegners (Handelsniederlassung, Raubritterburg …)
function selForeign() { const c = ui.sel && [...P(S.active).hand, ...(S.open || [])].find(x => x.uid === ui.sel); return !!c && !!(CARDS[c.key].foreign || CARDS[c.key].roadX); }
function openPileHTML() {
  const op = S.open || [], me = P(humanIdx()), n = op.length;
  const go = S.active === humanIdx() && !S.prompts.length && op.some(c => canPlace(me, c)), sel = op.find(c => c.uid === ui.sel);
  const thick = Array.from({ length: Math.min(5, n) }, (_, k) => `${k + 1}px ${k + 1}px 0 ${k % 2 ? '#c9a95a' : '#8a6a3c'}`).join(',') || 'none';
  return `<div class="pile oppile ${TOUCH && ui.odOpen ? 'open' : ''} ${go ? 'go' : ''} ${sel ? 'hassel' : ''}" id="pile-open" tabindex="0"><div class="pstack openst" style="--thick:${thick}">${ico('i-tower', 'ico')}<span class="pcount">${n}</span></div><div class="plab">${tl('Offene Auslage', 'Open display')}${sel ? `<br><b class="odsel">${esc(CARDS[sel.key].name)}</b>` : ''}</div>
    <div class="odfan"><div class="odhead">${tl('Offene Auslage', 'Open display')} <small>${op.some(c => c.key !== 'x_zit') ? tl('je 1 pro Spieler', '1 each per player') : ''}${op.some(c => c.key === 'x_zit') ? (op.some(c => c.key !== 'x_zit') ? ' · ' : '') + tl('Zitadellen: beliebig viele', 'Citadels: any number') : ''}</small></div><div class="odcards">${openCardsHTML()}</div></div></div>`;
}
function pilesHTML() {
  const hi = humanIdx(), pr = S.prompts[0];
  const mine = pr && !far(pr.player) ? pr : null;
  let h = '';
  for (let i = 0; i < S.stacks.length; i++) {
    let pick = '', extra = '';
    if (mine && (mine.kind === 'startStack' || mine.kind === 'builderStack') && promptOptions(mine).includes(i)) pick = `data-a="pickStack" data-i="${i}"`;
    if (mine && mine.kind === 'refill' && S.stacks[i].length) { const p = P(mine.player); extra = `<div class="pbtns"><button data-a="refill" data-how="draw" data-i="${i}">${tl('Ziehen', 'Draw')}</button><button data-a="refill" data-how="search" data-i="${i}" ${totalRes(p) >= searchCost(p) ? '' : 'disabled'}>${tl('Suchen', 'Search')}<small>${searchCost(p)} ${tl('Rohst.', 'res.')}</small></button></div>`; }
    if (!S.prompts.length && S.phase === 'exchange' && !S.exchanged && ui.exch.uid && S.active === hi && S.stacks[i].length) { const p = P(S.active); extra = `<div class="pbtns"><button data-a="exDraw" data-i="${i}">${tl('Tauschen + ziehen', 'Swap + draw')}</button><button data-a="exSearch" data-i="${i}" ${totalRes(p) >= searchCost(p) ? '' : 'disabled'}>${tl('Suchen', 'Search')}<small>${searchCost(p)} ${tl('Rohst.', 'res.')}</small></button></div>`; }
    const th = S.themeFrom != null && i >= S.themeFrom, ban = S.bans && S.bans[i], rv = S.reveal && S.reveal[i] && S.stacks[i][0] && S.stacks[i][0].uid === S.reveal[i] ? S.stacks[i][0] : null;
    const banTag = ban ? `<div class="bantag" title="${esc(tip(CARDS.a_bann))}">${ico('i-m-ban', 'inl')} ${esc(CARDS.a_bann.name)}${ban.owner !== hi ? '' : tl(' (deins)', ' (yours)')}</div>` : '';
    const rvTag = rv ? `<div class="rvtag" data-zk="${rv.key}" data-cuid="${rv.uid}t" title="${esc(tip(CARDS[rv.key]))}">${tl('oben:', 'top:')} ${esc(CARDS[rv.key].name)}</div>` : '';
    h += `<div class="pcell ${th ? 'theme' : ''} ${ban ? 'banned' : ''}">${pileHTML(i, (th ? 'R&amp;H ' : tl('Ausbau ', 'Stack ')) + (i + 1), S.stacks[i].length, th ? 'theme' : '', null, pick, '', rv)}${banTag}${rvTag}${extra}</div>`;
  }
  if (S.bans && S.bans.d) h += `<div class="pcell banned"><div class="pile"><div class="pstack empty"><span class="pcount">${S.discard.length}</span></div><div class="plab">${tl('Ablage', 'Discard')}</div></div><div class="bantag">${ico('i-m-ban', 'inl')} ${esc(CARDS.a_bann.name)}</div></div>`;
  h += '<div class="sep"></div>';
  h += pileHTML('ev', tl('Ereignisse', 'Events'), S.events.length, 'blue', 'i-quest');
  h += pileHTML('rg', tl('Landschaften', 'Regions'), S.regionStack.length, 'green', null);
  h += pileHTML('rd', tl('Straßen', 'Roads'), S.supply.road, 'green', null);
  h += pileHTML('st', tl('Siedlungen', 'Settlements'), S.supply.settlement, 'green', 'i-house');
  h += pileHTML('ct', tl('Städte', 'Cities'), S.supply.city, 'green', 'i-tower');
  if ((S.open || []).length) h += openPileHTML();
  h += '<div class="sep"></div>';
  const tok = (icon, name, owner) => `<div class="pile tokpile ${owner === null ? '' : 'own'}" style="${owner === null ? '' : '--pc:' + pc(owner)}"><div class="token" title="${name}">${ico(icon)}</div><div class="plab">${name}<br><span class="towner">${owner === null ? '–' : esc(P(owner).name)}</span></div></div>`;
  h += tok('i-knight', tl('Ritterbanner', 'Knight\'s Banner'), S.knight) + tok('i-mill', tl('Handelsmacht', 'Trade Power'), S.mill);
  return h;
}

// ---------- Würfel ----------
const EV_FACE = { turnier: 1, handel: 2, raeuber: 3, jahr: 4, karte: 5 };
const EV_ICON = ['', 'i-helm', 'i-mill', 'i-club', 'i-sun', 'i-quest', 'i-quest'];
function buildCubes() {
  $('cubeP').innerHTML = [1, 2, 3, 4, 5, 6].map(n => `<div class="face f${n}">${pipGrid(n, 'pips')}</div>`).join('');
  $('cubeE').innerHTML = [1, 2, 3, 4, 5, 6].map(n => `<div class="face f${n}">${ico(EV_ICON[n])}</div>`).join('');
}
const ROT = { 1: [0, 0], 2: [0, -90], 3: [0, -180], 4: [0, 90], 5: [-90, 0], 6: [90, 0] };
function setCube(el, face, spin) { const [x, y] = ROT[Math.max(1, Math.min(6, face | 0))]; el.style.transform = `rotateX(${x + spin * 360}deg) rotateY(${y + spin * 360}deg)`; }
function updateDice() {
  if (S.dice.roll !== ui.lastRoll) {
    const first = ui.lastRoll === -1; ui.lastRoll = S.dice.roll;
    if (!first && (S.dice.prod || S.dice.attack)) {
      SFX.dice(); if (S.dice.ev && !S.dice.attack) { const ev = S.dice.ev; setTimeout(() => ev === 'raeuber' ? SFX.robber() : SFX.face(ev), diceMs()); }
      ui.spinP += 2 + Math.floor(Math.random() * 2);
      if (!S.dice.attack) ui.spinE += 2 + Math.floor(Math.random() * 2);
      ui.holdUntil = Date.now() + diceMs();
      { const cp = $('cubeP'); cp.classList.remove('spinning'); void cp.offsetWidth; cp.classList.add('spinning'); clearTimeout(ui.spinT); ui.spinT = setTimeout(() => cp.classList.remove('spinning'), diceMs()); }
      setTimeout(render, diceMs() + 20);
    }
  }
  const pf = Math.min(6, S.dice.attack || S.dice.prod || 1);
  const ef = S.dice.ev ? (S.dice.ev === 'karte' ? 5 + (S.dice.roll % 2) : EV_FACE[S.dice.ev]) : 1;
  setCube($('cubeP'), pf, ui.spinP); setCube($('cubeE'), ef, ui.spinE);
  const rolling = Date.now() < ui.holdUntil, evKey = ui.show && ui.show.ev !== undefined ? ui.show.ev : S.lastEvent; // erst nennen, wenn die Karte offen lag
  let t;
  if (rolling) t = `<b>${tl('Die Würfel rollen …', 'The dice are rolling …')}</b>`;
  else if (S.dice.attack && S.dice.duel) { const [k1, w1, z1, k2, w2, z2] = S.dice.duel; t = `<b>${esc(CARDS.a_duell.name)}</b><br>${esc(CARDS[k1].name)}: ${tl('Wurf', 'roll')} ${w1} + ${z1} = <b>${w1 + z1}</b><br>${esc(CARDS[k2].name)}: ${tl('Wurf', 'roll')} ${w2} + ${z2} = <b>${w2 + z2}</b>`; }
  else if (S.dice.attack && S.attack) t = `<b>${tl('Angriffswurf', 'Attack roll')}: ${S.dice.attack}</b><br>${esc(CARDS[S.attack.card].name)} – ${S.attack.defended ? tl('mit Schutzkarte: Erfolg nur bei 1–2', 'with defence card: success only on 1–2') : tl('Erfolg bei 1–5', 'success on 1–5')}.`;
  else if (S.dice.ev) t = `<b>${linkTerms(FACES[S.dice.ev].name)}</b> · ${tl('Ertrag', 'Production')} <b>${S.dice.prod}</b><br>${linkTerms(FACES[S.dice.ev].text, FACES[S.dice.ev].name)}${evKey ? `<br><b>${linkTerms(EVENTS[evKey].name)}:</b> ${linkTerms(EVENTS[evKey].text, EVENTS[evKey].name)}` : ''}`;
  else t = tl('<b>Noch nicht gewürfelt.</b><br>Erst gilt das Ereignis, dann der Ertrag – für beide Spieler.', '<b>Not rolled yet.</b><br>First the event applies, then production – for both players.');
  $('diceInfo').innerHTML = `<div class="foldbody">` + t + `<div class="legend">${tl('Ereigniswürfel: Turnier · Handelsvorteil · Räuber · Erfolgreiches Jahr · 2× Ereigniskarte', 'Event dice: Tournament · Market Day · Robbers · Good Year · 2× Event card')}</div></div>`;
}

// ---------- Fliegende Karten ----------
const flying = new Set(), DRAW_MS = 850; // Karten in der Luft: ihr Platz auf der Hand bleibt bis zur Landung leer
const handSpot = uid => document.querySelector(`#handArea [data-uid="${uid}"], #oppArea [data-back="${uid}"]`);
function hideFlying() { flying.forEach(u => { const e = handSpot(u); if (e) e.style.visibility = 'hidden'; }); }
// Ziel eines Kartenflugs zur Hand: der Platz der Karte, sonst die Hand; liegt er außerhalb des sichtbaren Spielfelds, dessen Rand
function handRect(mine, uid) {
  const e = (uid !== undefined && handSpot(uid)) || (mine ? $('handArea') : document.querySelector('#oppArea .backs') || $('oppArea'));
  const r = e.getBoundingClientRect(), v = document.querySelector('.tableau').getBoundingClientRect(), hdr = document.querySelector('header.top').getBoundingClientRect().bottom;
  const whole = e.id === 'handArea' || e.id === 'oppArea', w = whole ? (mine ? 186 : 46) : r.width, h = w * 1.5;
  const x = !whole ? r.left : mine ? r.left + (r.width - w) / 2 : r.right - w - 14, y = whole && !mine ? r.top + 12 : r.top;
  const lo = Math.max(v.top, hdr), hi = Math.min(v.bottom, innerHeight);
  if (mine && y > hi - h * .4) return { left: x + w / 2 - 50, top: hi - 40, width: 100, height: 150, below: true };
  return { left: Math.max(v.left, Math.min(x, v.right - w)), top: Math.max(lo - h * .4, Math.min(y, hi - h * .4)), width: w, height: h };
}
// Klang erst, wenn der Würfel liegt, sonst verrät er das Ergebnis; extra: Pause nach dem Räuberklang
const afterRoll = (fn, extra = 0) => setTimeout(fn, Math.max(0, ui.holdUntil - Date.now()) + extra);
// ---------- Welcher Klang zu welchem Bau, Gewinn oder Tausch gehört ----------
const sndRes = p => { const c = {}; regionsOf(p).forEach(q => { c[q.res] = (c[q.res] || 0) + q.amt; }); return c; };
const sndUp = (a, b) => Object.keys(b).flatMap(k => Array(Math.max(0, b[k] - (a[k] || 0))).fill(k)); // was von a nach b dazukam
// Stand beim letzten Zeichnen: daraus folgt, welche Rohstoffe und welche Macht gerade gewechselt haben
function sndDiff() {
  const was = ui.sndWas && ui.sndWas.gid === S.gid ? ui.sndWas : null, now = { gid: S.gid, res: S.players.map(sndRes), knight: S.knight, trade: S.mill };
  ui.sndWas = now; return { up: now.res.map((c, i) => was ? sndUp(was.res[i], c) : []), was: was || now };
}
function buildSound(f) {
  const d = CARDS[f.key], mine = !far(f.player);
  if (!f.key || !d) return SFX.built(f.settle ? 'settlement' : 'road', 0, mine);
  if (d.kind === 'citadel') return; // läuft schon als Stadt
  if (SFX.magic && (d.wizard || d.kind === 'book' || d.sub === 'dragon' || d.color === 'purple')) return SFX.magic(f.key, mine);
  const what = ['knight', 'army', 'cannon'].includes(d.sub) ? 'knight' : ['fleet', 'ship'].includes(d.sub) ? 'ship' : d.color === 'red' || d.kind === 'central' || ['g_burg', 'g_mauer', 'g_wacht', 'g_wehr'].includes(f.key) ? 'stonehouse' : 'house';
  SFX.built(what, d.vp || 0, mine);
}
function powerSound(f, was) {
  if (!solo()) { if (f.who !== null) SFX.power(f.k, true); return; }
  const me = mySeat();
  if (f.who === me) SFX.power(f.k, true); else if (f.who !== null || (f.k && was[f.k] === me)) SFX.power(f.k, false);
}
function runFx() {
  const snd = sndDiff();
  let news = S.fx.filter(f => f.id > ui.fxSeen); if (!news.length) { ui.fxSeen = ui.fxSeen || -1; return; } // -1: Partie ohne bisherige Effekte, ab jetzt zählt jeder
  const first = ui.fxSeen === 0; ui.fxSeen = Math.max(...S.fx.map(f => f.id)); if (first) return;
  news = news.filter(f => !shownFx.has(f)); // die hat cardShow schon gezeigt
  // Zu zweit an einem Gerät zieht der Spieler, der noch davorsitzt, nach unten, auch wenn der Zug schon gewechselt hat
  const drawMine = new Map(news.filter(f => f.t === 'draw').map(f => [f, f.player === viewer()]));
  if (SET.anim) { drawMine.forEach((m, f) => { if (f.uid !== undefined && $('pile-' + f.stack)) { flying.add(f.uid); setTimeout(() => landed(f.uid), news.indexOf(f) * 160 + DRAW_MS); } }); hideFlying(); }
  const built = news.findIndex(f => f.t === 'build' || f.t === 'city');
  // Neue Macht erst nach dem Bauklang feiern, Rohstoffe erst, wenn der Würfel liegt
  const wait = (f, k) => k * 160 + (f.t === 'token' && built >= 0 && built < k ? 900 : 0);
  news.forEach((f, k) => setTimeout(() => {
    sayFromFx(f);
    if (f.t === 'city') JUICE.city(f.player, f.col);
    else if (f.t === 'build' && f.uid) { const vpN = CARDS[f.key] && CARDS[f.key].vp; if (vpN) JUICE.vpCard(f.uid, vpN); else JUICE.build(f.uid); }
    else if (f.t === 'token' && f.who === humanIdx()) JUICE.token(S.knight === f.who && S.mill !== f.who ? 0 : S.mill === f.who && S.knight !== f.who ? 1 : 0);
    const play = { draw: SFX.draw, event: SFX.draw, shuffle: SFX.shuffle, build: () => buildSound(f), city: () => SFX.city(!far(f.player)), coin: () => { const l = snd.up[S.active], mine = !far(S.active); if (l.length) SFX.trade(l, mine); else SFX.coin(mine); }, token: () => powerSound(f, snd.was), plague: SFX.plague, attack: () => afterRoll(() => SFX.attack(f.ok, f.card)), robbed: () => afterRoll(() => SFX.robbed(f.cause), !f.cause && S.dice.ev === 'raeuber' ? 1000 : 0), prod: () => { if (!far(f.player)) setTimeout(() => SFX.prod(snd.up[f.player]), Math.max(0, ui.holdUntil - Date.now()) + 80); } }[f.t];
    if (play) play();
    if (f.t === 'event' && f.key && EVENTS[f.key]) eventPopup(f);
    if (!['draw', 'event'].includes(f.t) || !SET.anim) return;
    if (f.t === 'draw') { flyDraw(f, drawMine.get(f)); return; }
    let from, to;
    const pileEl = f.t === 'event' ? $('pile-ev') : null; if (!pileEl) return;
    const pr = pileEl.querySelector('.pstack').getBoundingClientRect();
    from = pr; to = { left: pr.left, top: pr.top - 60 };
    const el = document.createElement('div'); el.className = 'flycard'; el.style.left = from.left + 'px'; el.style.top = from.top + 'px'; document.body.appendChild(el);
    const dx = to.left - from.left, dy = to.top - from.top;
    const an = el.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${dx / 2}px,${dy / 2 - 40}px) rotate(${f.t === 'event' ? 180 : 12}deg) scale(1.15)` }, { transform: `translate(${dx}px,${dy}px) rotate(0) scale(1)`, opacity: f.t === 'event' ? 0 : .9 }], { duration: 650, easing: 'cubic-bezier(.3,.7,.3,1)' });
    an.onfinish = () => el.remove();
  }, wait(f, k)));
}

function landed(uid) { flying.delete(uid); const e = handSpot(uid); if (e) e.style.visibility = ''; }
// Gezogene Karte: vom Stapel nach unten zur eigenen Hand oder nach rechts oben zur Hand des Gegners
function flyDraw(f, mine) {
  const pile = $('pile-' + f.stack); if (!pile) return;
  const a = pile.querySelector('.pstack').getBoundingClientRect(), b = handRect(mine, mine === (f.player === humanIdx()) ? f.uid : undefined);
  const el = document.createElement('div'); el.className = 'flycard'; el.style.left = a.left + 'px'; el.style.top = a.top + 'px'; document.body.appendChild(el);
  // Hand unter dem sichtbaren Rand: fast gerade nach unten hinaus
  const w = el.offsetWidth, h = el.offsetHeight, z0 = a.width / w, z1 = b.width / w;
  const dx = (b.left + b.width / 2 - a.left - w / 2) * (b.below ? .2 : 1), dy = b.top + b.height / 2 - a.top - h / 2, sx = (a.width - w) / 2, sy = (a.height - h) / 2;
  const at = (x, y, rot, z) => `translate(${x}px,${y}px) rotate(${rot}deg) scale(${z})`;
  el.animate([{ transform: at(sx, sy, 0, z0) }, { transform: at(sx + (dx - sx) / 2, sy + (dy - sy) / 2, mine ? -6 : 8, Math.max(1.15, (z0 + z1) / 2)), offset: .5 }, { transform: at(dx, dy, 0, z1), opacity: 1, offset: .92 }, { transform: at(dx, dy, 0, z1), opacity: 0 }], { duration: DRAW_MS, easing: 'ease-in-out', fill: 'forwards' });
  setTimeout(() => el.remove(), DRAW_MS); setTimeout(() => SFX.land(mine ? .45 : .28), DRAW_MS * .86);
}

// Ereigniskarte: großes Popup, das sich aus dem Stapel umdreht
// Kommen mehrere Karten auf einmal (Jahreswechsel), werden sie nacheinander gezeigt
let evOpen = false, evStop = null; const evQueue = [], EVENT_FLY_MS = 550, EVENT_SHUFFLE_MS = 1900;
// Symbol, solange die Karte kein Bild hat
const EV_PIC = { e_fehde: 'i-knight', e_probe: 'i-flag', e_bau: 'i-scroll', e_pest: 'i-tower', e_scheuer: 'i-getreide', e_wissen: 'i-book', e_pluender: 'i-club', e_bettel: 'i-mill', e_nachbar: 'i-house', e_kirchfest: 'i-tower', e_aberg: 'i-book', e_barbar: 'i-club', e_fahrt: 'i-ship', e_aufstand: 'i-club', e_gturnier: 'i-helm', e_see: 'i-ship', e_gold: 'i-gold', e_unruhe: 'i-club', e_komet: 'i-sun', e_einhorn: 'i-sun', e_wende: 'i-sun' };
function eventFront(key, foot) {
  const e = EVENTS[key], img = ovImage('events', key);
  return `<div class="evfront"><div class="evpic">${img ? `<img src="${img}" alt="">` : ico(EV_PIC[key] || 'i-quest')}<div class="evname">${esc(e.name)}</div></div>
      <div class="evhead">${tl('Ereigniskarte', 'Event card')}${e.set ? `<span class="setb">${esc(setAb(e.set))}</span>` : ''}</div>
      <div class="evtext ${e.text.length > 170 ? 'lg' : ''}"><div>${linkTerms(e.text)}</div></div>${foot || ''}</div>`;
}
// Gespielte Aktionskarte im selben Aufbau, gezeigt von cardShow und in der Kartenwerkstatt (dort ohne foot)
function actionFront(key, foot) {
  const d = CARDS[key], img = ovImage('cards', key), set = cardSet(d);
  return `<div class="evcard act"><div class="evfront"><div class="evpic">${img ? `<img src="${img}" alt="">` : ico(artId(d))}<div class="evname">${esc(d.name)}</div></div>
      <div class="evhead"><span>${catLabel(d)}</span>${d.mk ? costChips({}, 0, d.mk) : ''}${set ? `<span class="setb">${esc(setAb(set))}</span>` : ''}</div>
      <div class="evtext ${d.text.length > 170 ? 'lg' : ''}"><div>${linkTerms(esc(d.text), d.name)}</div></div>${foot || ''}</div></div>`;
}
function eventPopup(f) {
  if (evOpen) { evQueue.push(f); return; }
  evOpen = true;
  const wait = Math.max(0, ui.holdUntil - Date.now()) + 150, dur = EVENT_MS;
  const turn = SET.anim ? EVENT_TURN_MS : 0, fly = SET.anim ? EVENT_FLY_MS : 0; // Grafik „Niedrig“: verdeckt zeigen, dann ohne Drehung aufdecken
  ui.popUntil = Date.now() + wait + fly + EVENT_BACK_MS + turn + dur; // Computer wartet, bis die Karte gelesen ist
  let dead = false;
  evStop = () => { dead = true; document.querySelectorAll('.evpop').forEach(x => x.remove()); evQueue.length = 0; evOpen = false; evStop = null; ui.popUntil = 0; }; // Zug zurückgenommen oder Partie gewechselt
  setTimeout(() => {
    if (dead) return;
    document.querySelectorAll('.evpop').forEach(x => x.remove());
    const who = P(f.player);
    const el = document.createElement('div'); el.className = 'evpop flipping covered'; // covered: Vorderseite bleibt unsichtbar, bis die Drehung beginnt
    el.innerHTML = `<div class="evcard"><div class="evback"></div>${eventFront(f.key, `
      <div class="evwho">${tl(`gewürfelt von ${esc(who.name)}`, `rolled by ${esc(who.name)}`)}</div><div class="evbar" style="animation-duration:${dur}ms"></div>`)}</div>`;
    const close = () => { if (dead || el.dataset.done) return; el.dataset.done = 1; evStop = null; el.classList.add('out'); setTimeout(() => el.remove(), 350); ui.popUntil = 0; evOpen = false; if (evQueue.length) eventPopup(evQueue.shift()); render(); };
    // Karte liegt offen: ab jetzt läuft die Lesezeit
    const reveal = () => { if (!el.isConnected || el.dataset.open) return; el.dataset.open = 1; el.classList.remove('flipping'); ui.popUntil = Date.now() + dur; setTimeout(close, dur); };
    // Klicks zählen erst, wenn die Karte offen liegt, damit niemand das Umdrehen aus Versehen überspringt
    el.addEventListener('click', () => { if (el.dataset.open) close(); });
    // Bewegung per el.animate statt CSS, damit sie auch läuft, wenn Windows Animationen in Webseiten abschaltet
    const card = el.querySelector('.evcard'), back = 'rotateY(180deg)'; card.style.transform = back; document.body.appendChild(el);
    card.style.zoom = Math.min(1, (innerHeight - 24) / 600, (innerWidth - 24) / 420);
    const pic = el.querySelector('.evpic img'), ready = pic ? Promise.race([pic.decode().catch(() => {}), sleep(EVENT_BACK_MS + 1200)]) : null; // erst umdrehen, wenn das Bild da ist
    // Hier keine Deckkraft animieren: Sie hebt das 3D der Karte auf, dann schiene die Vorderseite durch. Das Einblenden macht .evpop
    if (fly) { SFX.draw(); el.classList.add('fly'); card.animate([{ transform: pileMove(card, +card.style.zoom, 420) + ' ' + back }, { transform: 'translate(0px,0px) scale(1) ' + back }], { duration: fly, easing: 'cubic-bezier(.3,.6,.3,1)' }); }
    setTimeout(async () => {
      if (ready) await ready;
      if (!el.isConnected) return;
      SFX.flip(turn); setTimeout(() => { if (!dead) SFX.event(f.key); }, turn * 0.6); el.classList.remove('covered'); card.style.transform = '';
      if (turn) card.animate([{ transform: back }, { transform: 'rotateY(90deg) scale(1.06)' }, { transform: 'rotateY(0deg)' }], { duration: turn });
      setTimeout(reveal, turn);
    }, fly + EVENT_BACK_MS);
  }, wait);
}
// Verschiebung von der Fenstermitte auf den Ereignisstapel, passend verkleinert
function pileMove(el, zoom, width) {
  const p = $('pile-ev'), a = p && p.querySelector('.pstack').getBoundingClientRect(); if (!a || !a.width) return 'translate(0px,0px) scale(.6)';
  const b = el.getBoundingClientRect(); // liegt noch unbewegt an ihrem Platz
  return `translate(${(a.left + a.width / 2 - b.left - b.width / 2) / zoom}px,${(a.top + a.height / 2 - b.top - b.height / 2) / zoom}px) scale(${a.width / (width * zoom)})`;
}
// Jahreswechsel: Der Stapel kommt in die Mitte, wird zweimal gemischt und geht zurück an seinen Platz
async function shuffleShow(alive) {
  const box = document.createElement('div'), n = 10; box.className = 'evshuf';
  box.innerHTML = `<div class="deck">${'<i class="evback"></i>'.repeat(n)}</div><b>${tl('Der Ereignisstapel wird neu gemischt', 'The event stack is reshuffled')}</b>`;
  document.body.appendChild(box);
  const deck = box.firstChild, end = Date.now() + EVENT_SHUFFLE_MS, at = (x, y, rot) => `translate(${x}px,${y}px) rotate(${rot}deg)`;
  deck.querySelectorAll('i').forEach((c, i) => {
    const rest = at((i - n / 2) * 1.2, (n / 2 - i) * 1.2, 0), side = i % 2 ? 1 : -1, out = at(side * 125, (n / 2 - i) * 5, side * 7), lag = i * .008;
    c.style.transform = rest;
    if (SET.anim) c.animate([{ transform: rest }, { transform: rest, offset: .2 }, { transform: out, offset: .32 + lag }, { transform: rest, offset: .46 + lag }, { transform: out, offset: .58 + lag }, { transform: rest, offset: .72 + lag }, { transform: rest }], { duration: EVENT_SHUFFLE_MS, easing: 'linear' });
  });
  if (SET.anim) {
    const pile = pileMove(deck, 1, 200), mid = 'translate(0px,0px) scale(1)';
    deck.animate([{ transform: pile }, { transform: mid, offset: .2 }, { transform: mid, offset: .82 }, { transform: pile }], { duration: EVENT_SHUFFLE_MS, easing: 'ease-in-out', fill: 'forwards' });
    box.lastChild.animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: EVENT_SHUFFLE_MS, fill: 'forwards' });
  }
  setTimeout(() => { if (alive()) SFX.shuffle(); }, SET.anim ? EVENT_SHUFFLE_MS * .22 : 0);
  while (alive() && Date.now() < end) await sleep(40);
  box.remove();
}

// ---------- Gelegte und wandernde Karten groß zeigen ----------
// Solange ui.show gesetzt ist, zeichnet render() nichts neu: Das Feld bleibt auf dem Stand davor, danach erscheint
// die Karte mit dem gewohnten Effekt. Ebenso bei Ereigniskarten: erst die Karte (beim Jahreswechsel Karte, Mischen,
// nächste Karte), dann ihre Wirkung samt Auswahlfenster. Der Computer wartet so lange (botPause, botDrive).
const shownFx = new WeakSet();
function cardShow() {
  if (ui.show) {
    if (S && !ui.setup && ui.show.S === S) { updateDice(); return true; }
    ui.show.end(); // Partie gewechselt oder zurückgesetzt
  }
  if (!S || ui.setup || !ui.fxSeen) return false; // frisch geladen: nichts nachholen
  const news = S.fx.filter(f => f.id > ui.fxSeen && !shownFx.has(f)), ev = f => f.t === 'event' || !!f.ev, mine = f => f.t === 'show' || f.t === 'move' || ev(f);
  if (!news.some(mine)) return false;
  if (WS.open || ui.rules || ui.saves || !$('sbpick').hidden) { news.filter(f => mine(f) && !ev(f)).forEach(f => shownFx.add(f)); return false; } // nicht über Werkstatt, Regeln oder Spielstände legen
  // Ereigniskarten, die in derselben Aktion davor kamen, zuerst; Karten mit gleichem Weg gemeinsam
  const steps = [];
  for (const f of news.slice(0, news.length - [...news].reverse().findIndex(mine))) {
    if (!mine(f)) continue;
    shownFx.add(f); const last = steps[steps.length - 1], l0 = last && last[0];
    if (l0 && f.t === 'move' && l0.t === 'move' && last.length < 6 && ['from', 'fp', 'to'].every(k => l0[k] === f[k])) last.push(f); else steps.push([f]);
  }
  let el = null, stopped = false, next = null, mixing = false;
  // Das Feld dahinter zeigt noch den Stand davor: Klicks dort zählen erst wieder, wenn alles gezeigt ist
  const clicks = e => { if (e.target.closest && e.target.closest('#game,#overlay')) { e.stopPropagation(); e.preventDefault(); } };
  const keys = e => { if (e.target.closest && e.target.closest('#chat')) return; if (!el && !evOpen && !mixing) return; e.stopImmediatePropagation(); if (!el) return; if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); if (!e.repeat && next) next(); } };
  const show = ui.show = { S, ev: steps.some(g => g[0].t === 'event') ? null : undefined, end() { if (!stopped && evStop) evStop(); stopped = true; if (el) el.remove(); el = null; removeEventListener('keydown', keys, true); removeEventListener('click', clicks, true); if (ui.show === show) ui.show = null; } };
  addEventListener('keydown', keys, true); addEventListener('click', clicks, true);
  $('overlay').innerHTML = ''; ui.ovKey = ''; // eine eben beantwortete Auswahl soll nicht dahinter stehen bleiben
  updateDice(); // ein Wurf in derselben Aktion rollt zuerst
  (async () => {
    try {
      for (const g of steps) {
        const f = g[0], move = f.t === 'move';
        while (!stopped && (evOpen || Date.now() < ui.holdUntil)) await sleep(60); // Würfel und Ereigniskarte zuerst
        if (stopped) return;
        if (f.t === 'event') {
          if (!EVENTS[f.key]) continue;
          eventPopup(f); while (!stopped && evOpen) await sleep(60);
          if (stopped) return;
          show.ev = f.key; updateDice(); continue;
        }
        if (f.ev) { mixing = true; await shuffleShow(() => !stopped); mixing = false; if (stopped) return; continue; }
        const cards = g.map(x => [x, layHTML(x)]).filter(x => x[1]); if (!cards.length) continue;
        document.dispatchEvent(new Event('zhide'));
        const action = !move && !f.piece && CARDS[f.key].kind === 'action';
        const ms = !move ? (action ? EVENT_MS : SHOW_MS) : cards.length === 1 ? MOVE_MS : MOVE_ALL_MS;
        const box = document.createElement('div'); box.className = 'laypop';
        box.innerHTML = action ? `<div class="laybox">${actionFront(f.key, `<div class="evwho">${layWho(f)}</div><div class="laybar"></div>`)}</div>` : `<div class="laybox"><div class="layrow">${cards.map(([x, h]) => `<div class="laycard">${h}<div class="laywho ${move ? 'laymove' : ''}">${move ? moveText(x) : layWho(x)}</div></div>`).join('')}</div><div class="laybar"></div></div>`;
        await Promise.race([Promise.all([...box.querySelectorAll('.zpic img,.evpic img')].map(i => i.decode ? i.decode().catch(() => {}) : 0)), sleep(1200)]); // Bild soll von Anfang an da sein
        if (stopped) return;
        for (const [x] of cards) if (x.uid !== undefined) document.querySelectorAll(`#handArea [data-uid="${x.uid}"]${x.from === 'board' ? `,[data-cuid="${x.uid}"]` : ''}`).forEach(e => { e.style.visibility = 'hidden'; }); // die Karte verlässt ihren Platz
        el = box; document.body.appendChild(box);
        const all = box.firstChild, zoom = Math.min(1, (innerHeight - 24) / all.offsetHeight, (innerWidth - 24) / all.offsetWidth); all.style.zoom = zoom;
        // Bewegung per el.animate, damit sie auch läuft, wenn das System Animationen in Webseiten abschaltet
        box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: SHOW_FADE_MS });
        if (SET.anim) all.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1)' }], { duration: SHOW_FADE_MS, easing: 'ease-out' });
        box.querySelector('.laybar').animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, delay: SHOW_FADE_MS, fill: 'forwards' });
        if (move) SFX.draw(); else SFX.place(); if (action) { const d = CARDS[f.key]; if (d.set === 'zd') setTimeout(() => SFX.magic(f.key), 180); else if (isAttackAct(d)) setTimeout(SFX.threat, 180); }
        const t0 = Date.now();
        await new Promise(r => { next = () => { if (Date.now() - t0 > 350) r(); }; box.addEventListener('click', e => { e.stopPropagation(); if (next) next(); }); setTimeout(r, SHOW_FADE_MS + ms); });
        next = null; if (stopped) return; // ab hier blendet die Karte aus, weitere Klicks tun nichts
        let out = SHOW_FADE_MS;
        if (move) SFX.under();
        if (move && SET.anim) {
          out = MOVE_FLY_MS; box.querySelector('.laybar').style.visibility = 'hidden';
          box.querySelectorAll('.laycard').forEach((c, i) => { const r = c.getBoundingClientRect(), t = moveTarget(cards[i][0]) || r;
            c.animate([{ transform: 'none' }, { transform: `translate(${(t.left + t.width / 2 - r.left - r.width / 2) / zoom}px,${(t.top + t.height / 2 - r.top - r.height / 2) / zoom}px) scale(.15)` }], { duration: out, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' }); });
          box.animate([{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: out, fill: 'forwards' });
        } else box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: out, fill: 'forwards' });
        await sleep(out); box.remove();
      }
      while (!stopped && evOpen) await sleep(60);
    } catch (err) { console.warn('Legeanimation', err); }
    if (!stopped) { show.end(); render(); }
  })();
  return true;
}
// Wer gerade vor dem Bildschirm sitzt: zu zweit an einem Gerät bis zum „Aufdecken“ noch der Spieler davor
const viewer = () => solo() ? mySeat() : ui.viewIdx ?? S.active;
const maySee = f => !f.see || f.see.includes(viewer());
const logText = l => l.see && l.see.includes(humanIdx()) ? l.d : l.m;
function moveText(f) {
  const n = i => esc(P(i).name);
  const from = f.from === 'hand' ? tl(`Aus der Hand von ${n(f.fp)}`, `From ${n(f.fp)}’s hand`) : tl(`Vom Feld von ${n(f.fp)}`, `From ${n(f.fp)}’s board`);
  const to = { under: () => tl(`unter Stapel ${f.tp + 1}`, `under stack ${f.tp + 1}`), discard: () => tl('auf den Ablagestapel', 'to the discard pile'), open: () => tl('zurück in die offene Auslage', 'back to the open display'),
    hand: () => tl(`auf die Hand von ${n(f.tp)}`, `to ${n(f.tp)}’s hand`), board: () => tl(`auf das Feld von ${n(f.tp)}`, `to ${n(f.tp)}’s board`) }[f.to]();
  return from + '<br>' + to;
}
function moveTarget(f) {
  const pile = f.to === 'under' ? 'pile-' + f.tp : f.to === 'open' ? 'pile-open' : null;
  if (pile) { const p = $(pile); return p && p.querySelector('.pstack').getBoundingClientRect(); }
  if (f.to === 'discard') return null; // die Ablage hat auf dem Feld keinen festen Platz
  const me = f.tp === humanIdx(); return f.to === 'hand' ? handRect(me) : $(me ? 'meArea' : 'oppArea').getBoundingClientRect();
}
function layHTML(f) {
  if (f.t === 'move' && !maySee(f)) return '<div class="layback"></div>';
  if (!f.piece) return CARDS[f.key] ? zoomHTML({ zk: f.key }) : '';
  const p = P(f.player); return p.cols[f.col] ? zoomHTML({ zp: f.piece, zs: pieceArt(f.piece, p, f.col) }) : '';
}
function layWho(f) {
  const n = esc(P(f.player).name);
  return f.key && CARDS[f.key].kind === 'action' ? tl(`ausgespielt von ${n}`, `played by ${n}`) : tl(`gelegt von ${n}`, `laid by ${n}`);
}

