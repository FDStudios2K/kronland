// ================= Meister =================
// Der Meister rechnet Zugfolgen im Kopf durch: verdeckte Karten werden neu gemischt, beide Seiten spielen ein Stück weiter,
// und eine aus vielen Partien gelernte Bewertung (MSNET) schätzt die Gewinnaussicht der Endstellung.
const MASTER = { ms: 1200, k1: 1, k2: 10, kp: 12, kr: 24, evals: 200, top: 6, depth: 4, h: 1, ko: 8, win: 800, offerGain: 0.01, askGain: 0.02 }; // Rechenumfang; ms > 0: Zeitgrenze je Entscheidung
const BOT_M = { ...BOT_H, settle: 12, city: 9 }; // Grundstrategie im Kopf des Meisters
function withSim(f) { SIM++; try { return f(); } finally { SIM--; } }
// ---------- Bewertung ----------
const MS_KEYS = Object.keys(CARDS), MS_ID = Object.fromEntries(MS_KEYS.map((k, i) => [k, i]));
const MS_COST = Object.fromEntries(MS_KEYS.map(k => [k, Object.entries(costOf(CARDS[k].cost))]));
const MS_SETS = ['rh', 'pi', 'bh', 'hw', 'wf', 'kw', 'zd'];
const MS_PD = 50; // Merkmale je Spieler
const MS_DN = 2 * MS_PD + 32; // dichte Merkmale insgesamt
const MS_RI = { holz: 0, lehm: 1, wolle: 2, getreide: 3, erz: 4, gold: 5 };
function msMiss(amt, cost) { let m = 0; for (let i = 0; i < cost.length; i++) { const d = cost[i][1] - amt[MS_RI[cost[i][0]]]; if (d > 0) m += d; } return m; }
const MS_CCITY = Object.entries(COST.city), MS_CSET = Object.entries(COST.settlement), MS_CROAD = Object.entries(COST.road);
const msEnds = p => (p.cols[0].road ? 1 : 0) + (p.cols[p.cols.length - 1].road ? 1 : 0);
const msSettleLeft = () => Math.min(S.supply.settlement, S.regionStack.length >> 1); // so viele Siedlungen können noch gebaut werden
// Merkmale eines Spielers in d ab o; Karten auf dem Feld in cards (Index k + off)
function msPlayer(p, d, o, cards, off) {
  const B = boardCards(p), amt = [0, 0, 0, 0, 0, 0], rate = [0, 0, 0, 0, 0, 0], win = winVP();
  let total = 0, prot = 0, room = 0; const protS = new Set(), boostOf = new Map();
  let mana = 0, stash = 0, hpS = 0;
  for (const x of B) {
    const c = x.card, D = CARDS[c.key], id = MS_ID[c.key];
    if (id !== undefined && cards) cards.push(id + off + (c.guest !== undefined && c.guest !== p.idx ? MS_KEYS.length : 0));
    if (c.mana) mana += c.mana; if (c.stash) stash += c.stash.n; if (c.hpStore) hpS += c.hpStore;
    if (D.protect && live(x)) for (const r of siteRegions(p, x.col, x.site)) protS.add(r.id);
    if ((D.boost || D.boostAll) && c.guest === undefined && live(x)) for (const r of siteRegions(p, x.col, x.site)) if (D.boostAll || r.res === D.boost) boostOf.set(r, (boostOf.get(r) || 0) + 1);
  }
  let bestR = 0, sr = 0;
  for (const r of regionsOf(p)) { const i = MS_RI[r.res]; amt[i] += r.amt; total += r.amt; room += 3 - r.amt; if (protS.has(r.id)) prot += r.amt; if (r.num) { const m = 1 << (boostOf.get(r) || 0); rate[i] += m; sr += m; bestR = Math.max(bestR, m); } }
  const v = vp(p), need = win - v; let k = o;
  d[k++] = need / 10; d[k++] = need <= 1 ? 1 : 0; d[k++] = need <= 2 ? 1 : 0; d[k++] = need <= 3 ? 1 : 0; d[k++] = need <= 5 ? 1 : 0;
  for (let i = 0; i < 6; i++) d[k++] = amt[i] / 3;
  for (let i = 0; i < 6; i++) d[k++] = rate[i] / 3;
  let kinds = 0; for (let i = 0; i < 6; i++) if (amt[i]) kinds++;
  d[k++] = total / 10; d[k++] = kinds / 6; d[k++] = room / 15; const unp = total - prot; d[k++] = unp > 7 ? 1 : 0; d[k++] = unp > 7 ? (amt[4] + amt[2]) / 5 : 0;
  let vill = 0, city = 0, cit = 0, inn = 0, red = 0, out = 0, metro = 0;
  for (const c of p.cols) if (c.k === 'S') {
    const s = c.sites; if (c.metro) metro = 1;
    if (c.level === 2) { city++; for (const q of SITES) if (!s[q]) red++; } else { if (c.citadel) cit++; else vill++; }
    if (!s.t1) inn++; if (!s.b1) inn++; if (c.level === 2) { if (!s.t2) out++; if (!s.b2) out++; }
  }
  let same = 0, sameB = 0; // freie innere Plätze zwischen zwei gleichen Landschaften bzw. schon verdoppelte Paare
  for (let i = 1; i + 1 < p.cols.length; i++) { const c = p.cols[i], L = p.cols[i - 1], R = p.cols[i + 1]; if (c.k !== 'S') continue; if (L.top.res === R.top.res) { if (!c.sites.t1) same++; else if (CARDS[c.sites.t1.key].boost === L.top.res && live({ card: c.sites.t1 })) sameB++; } if (L.bot.res === R.bot.res) { if (!c.sites.b1) same++; else if (CARDS[c.sites.b1.key].boost === L.bot.res && live({ card: c.sites.b1 })) sameB++; } }
  const eta = cost => { let t = 0, m = 0; for (let i = 0; i < cost.length; i++) { const j = MS_RI[cost[i][0]], q = cost[i][1] - amt[j]; if (q > 0) { m += q; t = Math.max(t, rate[j] ? q * 6 / rate[j] : 24); } } return Math.min(24, t, m * 18 / (sr || 1)) / 24; };
  const n = p.cols.length, rd = Math.min(msEnds(p), msSettleLeft()); // freie Straßenenden zählen nur, solange es Siedlungen dafür gibt
  d[k++] = vill / 3; d[k++] = city / 3; d[k++] = cit / 3; d[k++] = metro; d[k++] = rd / 2; d[k++] = inn / 4; d[k++] = red / 6; d[k++] = out / 4;
  const mc = vill && S.supply.city > 0 ? msMiss(amt, MS_CCITY) : 5, mset = rd && S.supply.settlement > 0 && S.regionStack.length > 1 ? msMiss(amt, MS_CSET) : 4, mr = S.supply.road > 0 ? msMiss(amt, MS_CROAD) : 3;
  d[k++] = mc / 5; d[k++] = mc === 0 ? 1 : 0; d[k++] = mset / 4; d[k++] = mset === 0 ? 1 : 0; d[k++] = mr / 3; d[k++] = vill && S.supply.city > 0 ? eta(MS_CCITY) : 1; d[k++] = S.supply.settlement > 0 && S.regionStack.length > 1 ? eta(MS_CSET) : 1; d[k++] = eta(MS_CROAD); d[k++] = same / 2; d[k++] = sameB / 2; d[k++] = sr / 12;
  d[k++] = p.hand.length / 5; d[k++] = handLimit(p) / 5; d[k++] = stars(p) / 3; d[k++] = mana / 6; d[k++] = (stash + hpS) / 3;
  d[k++] = bestR / 4; d[k++] = S.knight === p.idx ? 1 : 0; d[k++] = S.mill === p.idx ? 1 : 0;
  return { amt, v, st: strength(p), tp: tourney(p), hp: tradePts(p) };
}
// alle Merkmale aus Sicht von pi: d = dichte Merkmale, cards = Kartenmerkmale (Feld eigen/gegnerisch, Hand)
function msFeatures(pi, d, cards) {
  const p = P(pi), o = opp(pi), K = MS_KEYS.length;
  const a = msPlayer(p, d, 0, cards, 0), b = msPlayer(o, d, MS_PD, cards, 2 * K);
  let k = 2 * MS_PD; const th = Math.tanh;
  d[k++] = S.active === pi ? 1 : 0; d[k++] = (a.v - b.v) / 5; d[k++] = th((a.st - b.st) / 3); d[k++] = th((a.hp - b.hp) / 2); d[k++] = Math.sign(a.tp - b.tp); d[k++] = Math.sign(a.st - b.st); d[k++] = Math.sign(a.hp - b.hp);
  d[k++] = a.st / 10; d[k++] = b.st / 10; d[k++] = a.hp / 6; d[k++] = b.hp / 6; d[k++] = winVP() / 15; d[k++] = Math.min(S.turn, 80) / 40;
  d[k++] = S.supply.settlement / 5; d[k++] = S.supply.city / 7; d[k++] = S.regionStack.length / 11;
  for (const s of MS_SETS) d[k++] = S.sets.includes(s) ? 1 : 0;
  // eigene Hand: was lässt sich bald bauen?
  let best = 6, ready = 0, vps = 0, rv = 0, stuck = 0;
  for (const c of p.hand) { const D = CARDS[c.key], id = MS_ID[c.key]; if (id !== undefined) cards.push(4 * K + id); if (D.kind === 'action') continue;
    if (!condOk(p, D) || !legalSites(p, c.key).length) { stuck++; continue; }
    const m = msMiss(a.amt, MS_COST[c.key]); if (m === 0) { ready++; rv += D.vp || 0; } if (D.vp) { vps += D.vp; if (m < best) best = m; } }
  for (const c of S.open || []) { const D = CARDS[c.key]; if (D.vp && condOk(p, D) && legalSites(p, c.key).length) { const m = msMiss(a.amt, MS_COST[c.key]); if (m < best) best = m; if (m === 0) rv += D.vp; vps += 0.5; } }
  d[k++] = best / 6; d[k++] = ready / 3; d[k++] = vps / 3; d[k++] = rv / 2; d[k++] = stuck / 4;
  let br = 0, ob = 0; { const need = winVP() - a.v; if (rv >= need) br = 1; const on = winVP() - b.v; if (on <= 1 && (d[MS_PD + 31] || d[MS_PD + 33])) ob = 1; } d[k++] = br; d[k++] = ob;
}

// Netz: dünn besetzte Eingabe → H1 → H2 → 1
let MSN = null;
function msLoadNet(o) { // o: { dn, keys, h1, h2, s1, w1, b1, w2, b2, w3, b3 } mit base64
  const bytes = s => typeof atob === 'function' ? Uint8Array.from(atob(s), c => c.charCodeAt(0)) : new Uint8Array(Buffer.from(s, 'base64'));
  const f32 = s => { const b = bytes(s); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
  const q = bytes(o.w1), s1 = f32(o.s1), n = s1.length, W1 = new Float32Array(n * o.h1);
  for (let i = 0; i < n; i++) for (let j = 0; j < o.h1; j++) W1[i * o.h1 + j] = (q[i * o.h1 + j] << 24 >> 24) * s1[i];
  const K = MS_KEYS.length, map = new Int32Array(5 * K).fill(-1), ok = o.keys.length; // Karten nach Namen zuordnen, falls die Kartenliste sich ändert
  o.keys.forEach((k, i) => { const j = MS_ID[k]; if (j !== undefined) for (let b = 0; b < 5; b++) map[b * K + j] = o.dn + b * ok + i; });
  MSN = { dn: o.dn, h1: o.h1, h2: o.h2, W1, b1: f32(o.b1), W2: f32(o.w2), b2: f32(o.b2), W3: f32(o.w3), b3: f32(o.b3)[0], map, d: new Float32Array(MS_DN), a: new Float32Array(o.h1) };
}
if (typeof MSNET !== 'undefined') msLoadNet(MSNET);
function msLogit(pi) {
  const N = MSN, d = N.d, h1 = N.h1, h2 = N.h2, a = N.a, W = N.W1, c = []; d.fill(0); msFeatures(pi, d, c);
  a.set(N.b1);
  for (let i = 0; i < N.dn; i++) { const v = d[i]; if (v !== 0) { const o = i * h1; for (let j = 0; j < h1; j++) a[j] += v * W[o + j]; } }
  for (const x of c) { const i = N.map[x]; if (i >= 0) { const o = i * h1; for (let j = 0; j < h1; j++) a[j] += W[o + j]; } }
  let z = N.b3;
  for (let k = 0; k < h2; k++) { let s = N.b2[k]; for (let j = 0; j < h1; j++) if (a[j] > 0) s += a[j] * N.W2[j * h2 + k]; if (s > 0) z += s * N.W3[k]; }
  return z + lernLogit(c);
}
function msValue(pi) { if (S.winner !== null) return S.winner === pi ? 1 : 0; return 1 / (1 + Math.exp(-msLogit(pi))); }
// ---------- Gedächtnis: was der Meister gesehen hat, wie ein aufmerksamer Mensch ----------
// S.know = { p, s: { Stapel: [uid oder null, von oben nach unten] }, h: [uids in der gegnerischen Hand] }
function msKnow(pi) { if (!S.know || S.know.p !== pi) S.know = { p: pi, s: {}, h: [] }; return S.know; }
function msSaw(c, from, fp, to, tp, see) { // eine Karte wechselt sichtbar oder verdeckt den Ort
  const k = S.know, vis = !see || see.includes(k.p);
  if (from === 'hand' && fp !== k.p) k.h = vis ? k.h.filter(u => u !== c.uid) : []; // verdeckt abgelegt: könnte jede sein
  if (to === 'under') { if (k.s[tp]) k.s[tp].push(vis ? c.uid : null); else if (vis) k.s[tp] = S.stacks[tp].map(x => x.uid === c.uid ? c.uid : null); }
  if (vis && to === 'hand' && tp !== k.p) k.h.push(c.uid);
}
function msTopGone(p, i) { const k = S.know, l = k.s[i]; const u = l ? l.shift() : S.reveal && S.reveal[i]; if (u && p.idx !== k.p) k.h.push(u); }
function msPicked(p, i, uid) { const k = S.know, l = k.s[i]; if (!l) return; if (p.idx === k.p) { const j = S.stacks[i].findIndex(c => c.uid === uid); l.splice(j, 1); } else delete k.s[i]; }
function msLook(pi, pr) { const k = msKnow(pi); if (['search', 'startCards', 'builderTake', 'archive'].includes(pr.kind)) k.s[pr.stack] = S.stacks[pr.stack].map(c => c.uid); if (pr.kind === 'spy' || pr.kind === 'probe') k.h = opp(pi).hand.map(c => c.uid); }
function msKnownTop(pi, i) { return !!S.stacks[i][0] && (shownTop(i) !== null || (!!S.know && S.know.p === pi && !!S.know.s[i] && S.know.s[i][0] === S.stacks[i][0].uid)); }
function masterKnown(pi) { // uids der verdeckten Karten, die pi an ihrem jetzigen Platz kennt
  const k = S.know && S.know.p === pi ? S.know : null, o = opp(pi), out = new Set(envoyKnown(o).map(c => c.uid)); if (S.reveal) for (const i in S.reveal) out.add(S.reveal[i]);
  if (k) { o.hand.forEach(c => { if (k.h.includes(c.uid)) out.add(c.uid); }); S.stacks.forEach((s, i) => { const l = k.s[i]; if (l) s.forEach((c, j) => { if (l[j] === c.uid) out.add(c.uid); }); }); }
  return out;
}
// ---------- Stellung kopieren, Verdecktes neu mischen ----------
function msCopy(x) { if (x === null || typeof x !== 'object') return x; if (Array.isArray(x)) { const n = x.length, r = new Array(n); for (let i = 0; i < n; i++) r[i] = msCopy(x[i]); return r; } const r = {}; for (const k in x) r[k] = msCopy(x[k]); return r; }
function msCopyS(s) { const r = {}; for (const k in s) r[k] = k === 'log' || k === 'fx' ? [] : k === 'stats' || k === 'ml' ? undefined : msCopy(s[k]); return r; }
const msRnd = () => Math.random();
function msShuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(msRnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// S (eine Kopie) so verändern, dass alles, was pi nicht wissen kann, zufällig ist
function msHide(pi) {
  const o = opp(pi), pr = S.prompts[0], mine = pr && pr.player === pi ? pr : {}; S.rng = Math.floor(msRnd() * 4294967296) >>> 0;
  const keep = new Set(), nums = v => { if (typeof v === 'number') keep.add(v); else if (v && typeof v === 'object') for (const k in v) nums(v[k]); }; nums(S.prompts); nums(S.tasks);
  masterKnown(pi).forEach(u => keep.add(u)); 
  if (mine.kind === 'spy' || mine.kind === 'probe') o.hand.forEach(c => keep.add(c.uid));
  if (['search', 'startCards', 'builderTake', 'archive'].includes(mine.kind)) S.stacks[mine.stack].forEach(c => keep.add(c.uid));
  const slots = [], pool = [];
  for (const l of [...S.stacks, o.hand]) l.forEach((c, i) => { if (!keep.has(c.uid)) { slots.push([l, i]); pool.push(c); } });
  pool.sort((a, b) => a.uid - b.uid); msShuffle(pool); slots.forEach(([l, i], k) => { const c = pool[k]; l[i] = { uid: c.uid, key: c.key }; });
  if (S.prodBag) msShuffle(S.prodBag.sort()); // welche Zahlen noch fehlen, kann jeder mitzählen, die Reihenfolge nicht
  delete S.know;
  if (!(mine.kind === 'zchoice' && (mine.purpose === 'hueter' || mine.purpose === 'bwelt'))) msShuffle(S.events.sort());
  if (!(mine.kind === 'scout' || (mine.kind === 'zchoice' && mine.purpose === 'landw2'))) msShuffle(S.regionStack.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
}
// Welt: Kopie der Stellung mit gemischtem Verdeckten. f läuft darin, danach ist alles wie vorher
function msIn(world, f) { const keepS = S, keepM = { ...botMem }; S = msCopyS(world); botMem.turn = -1; SIM++; try { return f(); } finally { SIM--; S = keepS; for (const k in botMem) delete botMem[k]; Object.assign(botMem, keepM); } }
function msWorlds(pi, n) { const out = []; for (let i = 0; i < n; i++) out.push(msIn(S, () => { msHide(pi); return S; })); return out; }
// ---------- Weiterspielen ----------
function msStep() { const q = S.prompts.length ? S.prompts[0].player : S.active, a = botMove(q); return a ? act(q, a) === null : false; }
function msFinish(turn, end) { // bis zum Beginn des Zuges `turn` weiterspielen; end: keine weiteren eigenen Aktionen mehr
  for (let g = 0; g < 400 && S.winner === null; g++) {
    if (S.turn >= turn && S.phase === 'roll' && !S.prompts.length) return;
    if (end && S.phase === 'action' && !S.prompts.length) { end = false; if (act(S.active, { type: 'endActions' }) !== null) return; continue; }
    if (!msStep()) return;
  }
}
// ---------- Zugfolgen ----------
// Stellt aus Tauschen mit der Bank die fehlenden Rohstoffe für cost her; bis zu 3 Varianten als Listen von Aktionen
function msTradePlans(p, cost) {
  const have0 = {}, lack = []; for (const r of RK) have0[r] = have(p, r);
  for (const [r, n] of Object.entries(cost)) for (let i = have0[r]; i < n; i++) lack.push(r);
  if (!lack.length) return [[]]; if (lack.length > 4) return [];
  const rate = {}; for (const r of RK) rate[r] = tradeRate(p, r);
  const out = [], seen = new Set();
  const rec = (k, h, seq) => {
    if (out.length > 40) return;
    if (k === lack.length) { const key = RK.map(r => h[r]).join(); if (!seen.has(key)) { seen.add(key); out.push({ seq: [...seq], w: RK.reduce((a, r) => a + h[r] - Math.max(0, h[r] - 2) * 0.3, 0) }); } return; }
    for (const g of RK) if (h[g] - (cost[g] || 0) >= rate[g] && g !== lack[k]) { h[g] -= rate[g]; h[lack[k]]++; seq.push({ type: 'trade', give: g, get: lack[k] }); rec(k + 1, h, seq); seq.pop(); h[lack[k]]--; h[g] += rate[g]; }
  };
  rec(0, have0, []); out.sort((a, b) => b.w - a.w);
  return out.slice(0, 3).map(x => x.seq);
}
const MS_SKIP = { offer: 1, endActions: 1, endTurn: 1, demolish: 1 };
// Bringt eine weitere Straße noch etwas? Nur für eine Siedlung, die es noch gibt, oder für eine Handkarte, die auf eine eigene Straße muss
function msRoadUse(p) {
  if (msEnds(p) < msSettleLeft()) return true;
  return p.hand.some(c => { const d = CARDS[c.key]; return d.ownRoad && condOk(p, d) && !legalSites(p, c.key).length; });
}
// Züge, die nie nützen: Straße ohne Zweck, Ertragskarte ohne passende Landschaft daneben
function msPointless(p, a, keyOf) {
  if (a.type === 'build') return a.what === 'road' && !msRoadUse(p);
  if (a.type === 'place' && a.on === undefined) { const d = CARDS[keyOf(a.uid)]; return !!d.boost && !d.vp && !siteRegions(p, a.col, a.site).some(r => r.res === d.boost); }
  return false;
}
// alle sinnvollen Schritte in der Aktionsphase: einzelne Aktionen und „tauschen, dann bauen“
function msMacros(pi) {
  const p = P(pi), out = [], lm = legalMoves(pi).moves, perCard = {};
  for (const m of lm) { const a = m.a; if (MS_SKIP[a.type]) continue;
    if (a.type === 'trade') continue;
    if (a.type === 'wagon') { const f = regionsOf(p).find(r => r.id === a.from), t = regionsOf(p).find(r => r.id === a.to); if (!f || !t || f.amt < 3 || t.amt > 1) continue; } // Wagner: nur volle Lager entlasten
    if (a.type === 'place') { (perCard[a.uid] = perCard[a.uid] || []).push(a); continue; }
    if (a.type === 'charge' && a.n > 1 && a.n < 3 && lm.some(q => q.a.type === 'charge' && q.a.uid === a.uid && q.a.n > a.n)) continue;
    out.push([a]); }
  const keyOf = u => (p.hand.find(c => c.uid === u) || (S.open || []).find(c => c.uid === u)).key;
  const bestSites = (key, sites) => { // je Karte höchstens 3 verschiedene Plätze
    const seen = new Set(), l = [];
    for (const st of sites.map(s => ({ s, v: siteScore(s.on !== undefined ? P(s.on) : p, key, s) })).sort((a, b) => b.v - a.v)) {
      const host = st.s.on !== undefined ? P(st.s.on) : p, k = (st.s.site.length === 2 && st.s.site[1] === '2' ? 'a' : 'i') + siteRegions(host, st.s.col, st.s.site).map(r => r.res + r.num).join('+') + (CARDS[key].hp || CARDS[key].church || CARDS[key].fireGuard || CARDS[key].plagueCity || CARDS[key].flagship || CARDS[key].lighthouse ? st.s.col : '');
      if (seen.has(k)) continue; seen.add(k); l.push(st.s); if (l.length >= 3) break; }
    return l; };
  for (const u in perCard) { const key = keyOf(+u); for (const s of bestSites(key, perCard[u])) out.push([s]); }
  // Tauschen, dann bauen
  const city = p.cols.findIndex((c, i) => c.k === 'S' && c.level === 1 && !c.citadel);
  const pre = (cost, acts) => { for (const t of msTradePlans(p, cost)) if (t.length) for (const a of acts) out.push([...t, a]); };
  if (city >= 0 && S.supply.city > 0 && !canAfford(p, COST.city)) pre(COST.city, p.cols.map((c, i) => c.k === 'S' && c.level === 1 && !c.citadel ? { type: 'build', what: 'city', col: i } : null).filter(Boolean).slice(0, 3));
  const L = p.cols[0], R = p.cols[p.cols.length - 1];
  if (S.supply.settlement > 0 && S.regionStack.length >= 2 && (L.road || R.road) && !canAfford(p, COST.settlement)) pre(COST.settlement, [L.road && { type: 'build', what: 'settlement', side: 'L' }, R.road && { type: 'build', what: 'settlement', side: 'R' }].filter(Boolean));
  if (S.supply.road > 0 && (!L.road || !R.road) && !canAfford(p, COST.road)) pre(COST.road, [!L.road && { type: 'build', what: 'road', side: 'L' }, !R.road && { type: 'build', what: 'road', side: 'R' }].filter(Boolean));
  const seen = new Set();
  for (const c of [...p.hand, ...(S.open || [])]) { const d = CARDS[c.key]; if (d.kind === 'action' || c.fresh || seen.has(c.key) || perCard[c.uid]) continue; seen.add(c.key);
    if (!condOk(p, d) || stars(p) < (d.stars || 0) || !canMagic(p, d) || (d.secret && !circleCands(p).length)) continue; const cost = effCost(p, c.key); if (canAfford(p, cost)) continue;
    const st = legalSites(p, c.key); if (!st.length) continue;
    pre(cost, bestSites(c.key, st).slice(0, 2).map(s => ({ type: 'place', uid: c.uid, col: s.col, site: s.site, ...(s.on !== undefined ? { on: s.on } : {}) }))); }
  // Umbauen: schwache Karte abreißen, wenn für eine bessere kein Platz frei ist
  if (reform()) for (const c of [...p.hand, ...(S.open || [])]) { const d = CARDS[c.key]; if ((d.kind !== 'building' && d.kind !== 'unit') || c.fresh || d.foreign || d.ownRoad || !condOk(p, d) || stars(p) < (d.stars || 0) || !canMagic(p, d) || (openKeys().includes(c.key) && hasKey(p, c.key))) continue;
    if (!canAfford(p, effCost(p, c.key)) || (legalSites(p, c.key).length && !d.boost)) continue;
    const old = demolishable(p).filter(x => p.cols[x.col].k === 'S' && (d.color !== 'red' || p.cols[x.col].level === 2) && !(d.boost && !siteRegions(p, x.col, x.site).some(r => r.res === d.boost)) && x.card.key !== c.key).map(x => ({ x, v: cardValue(p, x.card.key) + (CARDS[x.card.key].vp || 0) * 5 + (x.card.lvl || 0) * 5 })).sort((a, b) => a.v - b.v).slice(0, 2);
    for (const { x } of old) out.push([{ type: 'demolish', uid: x.card.uid }, { type: 'place', uid: c.uid, col: x.col, site: x.site }]); }
  // Schutz vor den Räubern: überzähliges Erz und Schafe umtauschen
  if (robberRisk(p)) for (const g of ['erz', 'wolle']) { const r = tradeRate(p, g); if (have(p, g) >= r) for (const t of RK) if (t !== g && t !== 'erz' && t !== 'wolle' && canGain(p, t)) out.push([{ type: 'trade', give: g, get: t }]); }
  return out.filter(m => !m.some(a => msPointless(p, a, keyOf)));
}
function msRun(pi, acts) { // Folge ausführen, Rückfragen beantwortet die Grundstrategie; false, wenn ein Schritt nicht geht
  for (const a of acts) {
    for (let g = 0; S.prompts.length && g < 60; g++) if (S.winner !== null || !msStep()) break;
    if (S.winner !== null) return true;
    if (act(pi, a) !== null) return false;
  }
  return true;
}
// Wert einer Folge in einer Welt; mode: 0 = danach weiter nach Grundstrategie, 1 = danach Aktionsphase beenden
function msScore(pi, world, acts, mode, turns) {
  return msIn(world, () => { const T = S.turn + turns; if (!msRun(pi, acts)) return -1; 
    if (mode) { for (let g = 0; S.prompts.length && S.winner === null && g < 60; g++) if (!msStep()) break; }
    msFinish(T, mode); return msValue(pi); });
}
function msSig() { return S.players.map(p => vp(p) + ':' + regionsOf(p).map(r => r.amt).join('') + ':' + p.hand.map(c => c.uid).sort().join() + ':' + boardCards(p).map(x => x.card.uid + (x.card.mana || '') + (x.card.useT || '') + '@' + x.col + x.site).join()).join('|') + stars(P(0)) + stars(P(1)) + JSON.stringify(P(0).cols.map(c => c.road || c.level)) + JSON.stringify(P(1).cols.map(c => c.road || c.level)); }

// Reichen die Rohstoffe überhaupt für die fehlenden Siegpunkte? Grobe Untergrenze, schneidet aussichtslose Zweige ab
function msMaybeWin(pi) {
  const p = P(pi), o = opp(pi), d = winVP() - vp(p); if (d <= 0) return true; let U = totalRes(p);
  for (const c of p.hand) if (CARDS[c.key].kind === 'action' && canPlayAction(p, c)) U += 3;
  if (boardCards(p).some(x => ['r_hospital', 'r_natur', 'r_schatzk', 'x_tuch', 'x_kunst', 'x_faerb', 'x_schnaps', 'r_basar', 'r_bruder'].includes(x.card.key))) U += 3;
  const rate = Math.min(...RK.map(r => tradeRate(p, r))), lb = cost => { let n = 0, m = 0; for (const r in cost) { n += cost[r]; m += Math.max(0, cost[r] - have(p, r)); } return n + m * (rate - 1); };
  const L = []; const l1 = p.cols.filter(c => c.k === 'S' && c.level === 1 && !c.citadel).length, grow = p.hand.some(c => c.key === 'a_wachstum');
  for (let i = 0; i < l1; i++) L.push([grow ? 3 : lb(COST.city), 1]);
  const ends = ['L', 'R'].filter(s => p.cols[endIdx(p, s)].road).length; for (let i = 0; i < 2; i++) L.push([(i < ends ? 0 : 3) + 3, 1], [5, 1]);
  const spN = strength(o) - strength(p), hpN = tradePts(o) - tradePts(p); let kn = 99, ml = 99, sp = 0, hp = 0;
  for (const c of [...p.hand, ...(S.open || [])]) { const e = CARDS[c.key]; if (e.kind === 'action') { if (['a_dogma', 'a_hexe', 'a_trank'].includes(c.key)) L.push([0, 1]); continue; } const k = lb(effCost(p, c.key)); if (e.vp) L.push([k, e.vp]); if (e.sp || e.smith || e.spGrain || e.sub || e.foreign || e.brew) { kn = Math.min(kn, k); sp += 1; } if (e.hp || e.harbor || e.harborX2 || e.sub || e.brew || e.goldHp || e.foreign || e.color === 'red') { ml = Math.min(ml, k); hp += 1; } if (e.kind === 'citadel' || e.wizard || e.triumph) L.push([k, 1]); }
  if (S.knight !== pi && kn < 99) L.push([kn, 1]); if (S.mill !== pi) L.push([Math.min(ml, 1), 1]); if (boardCards(p).some(x => x.card.pawn || CARDS[x.card.key].brew)) L.push([1, 1]);
  const best = new Array(d + 1).fill(99); best[0] = 0; for (const [k, v] of L) for (let i = d; i >= 0; i--) if (best[i] < 99) { const j = Math.min(d, i + v); best[j] = Math.min(best[j], best[i] + k); } return best[d] <= U; }
// Sicherer Sieg noch in diesem Zug? Sucht über Tauschen, Bauen, Karten und Rückfragen; keine Würfel, keine verdeckten Karten
const MS_RISK = new Set(['a_brand', 'a_weg', 'a_raubritter', 'a_spitzel', 'a_kanzler', 'a_rat', 'a_archiv', 'a_tjost', 'a_courage', 'a_hofdame', 'a_bann']);
const MS_NOWIN = new Set(['offer', 'endActions', 'tavern', 'zkitchen', 'scribe', 'richard', 'sven', 'spell', 'starCard', 'unban', 'bazaar', 'stash', 'wagon']);
const MS_STOP = new Set(['useScout', 'search', 'spy', 'scout']);
function* msWin(pi, nodes, tEnd = Date.now() + MASTER.ms) {
  if (S.active !== pi || vetoReady(opp(pi)) || winVP() - vp(P(pi)) > 6) return null;
  if (!S.prompts.length) { // zuerst die naheliegenden Folgen: mit der Bank tauschen, dann bauen
    const ms = msIn(S, () => msMacros(pi)).filter(m => !m.some(a => MS_NOWIN.has(a.type) || a.type === 'play')); let i = 0;
    for (const m of ms) { const w = msIn(S, () => { const r = S.rng; return msRun(pi, m) && S.winner === pi && S.rng === r; }); if (w) return m; if (!(++i % 20)) { if (msDone(tEnd)) return null; yield; } } }
  const r = yield* msWinSearch(pi, nodes, false, tEnd); if (r || winVP() - vp(P(pi)) > 2 || !msMaybeWin(pi)) return r;
  return yield* msWinSearch(pi, nodes * 6, true, tEnd); // knapp vor dem Ziel gründlicher, dafür ohne aussichtslose Zweige
}
function msUseful(pi) { // Rohstoffe, die für irgendein Bauvorhaben noch fehlen
  const p = P(pi), need = {}, add = c => { for (const r in c) need[r] = Math.max(need[r] || 0, c[r]); }; add(COST.city); if (S.supply.settlement > 0) { add(COST.settlement); add(COST.road); }
  for (const c of [...p.hand, ...(S.open || [])]) if (CARDS[c.key].kind !== 'action' && legalSites(p, c.key).length) add(costOf(CARDS[c.key].cost));
  return r => (need[r] || 0) > have(p, r);
}
function* msWinSearch(pi, nodes, prune, tEnd) {
  const goal = p => { const o = opp(pi); let v = vp(p) * 10; if (S.knight !== pi) v -= Math.min(4, strength(o) - strength(p) + 1) * 0.8; if (S.mill !== pi) v -= Math.min(4, tradePts(o) - tradePts(p) + 1) * 0.8; let m = 4; for (const g of botGoals(p)) if (g.what === 'city' || g.what === 'settlement' || g.uid) m = Math.min(m, g.miss); return v - m * 1.5 + totalRes(p) * 0.25; };
  const heap = [{ f: 0, s: S, path: [] }], seen = new Set(); let n = 0;
  while (heap.length && n < nodes && !msDone(tEnd)) {
    let bi = 0; for (let i = 1; i < heap.length; i++) if (heap[i].f > heap[bi].f) bi = i;
    const x = heap[bi]; heap[bi] = heap[heap.length - 1]; heap.pop();
    const win = msIn(x.s, () => {
      const base = S, lm = legalMoves(pi); if (lm.multi) return null; const hand = P(pi).hand;
      const use = prune && !S.prompts.length ? msUseful(pi) : null, last = {}, first = {}; // gründliche Suche: nur nützliche Tausche, je Karte höchstens zwei Plätze
      if (use) for (const { a } of lm.moves) if (a.type === 'place') { if (!first[a.uid]) first[a.uid] = a; last[a.uid] = a; }
      for (const { a } of lm.moves) {
        if (use && (a.type === 'trade' ? !use(a.get) : a.type === 'place' ? a !== first[a.uid] && a !== last[a.uid] : false)) continue;
        if (MS_NOWIN.has(a.type) || (a.type === 'play' && MS_RISK.has((hand.find(c => c.uid === a.uid) || {}).key))) continue;
        S = msCopyS(base); n++; const rng = S.rng, stk = S.stacks.map(s => s.length).join(); if (act(pi, a) !== null) continue;
        const path = [...x.path, a]; if (S.winner === pi) return path; if (S.winner !== null) continue;
        const pr = S.prompts[0]; if (pr && (pr.player !== pi || MS_STOP.has(pr.kind))) continue;
        if (a.type !== 'build' && (S.rng !== rng || S.stacks.map(s => s.length).join() !== stk)) continue;
        if (prune && !pr && !msMaybeWin(pi)) continue;
        const k = msSig() + (pr ? JSON.stringify(pr) : ''); if (seen.has(k)) continue; seen.add(k);
        heap.push({ f: goal(P(pi)) - path.length * 0.05, s: S, path });
      }
      return null;
    });
    yield; if (win) return win;
  }
  return null;
}
let msInfo = null; // letzte Überlegung, zum Nachsehen
const msDone = t => MASTER.ms && Date.now() > t;
function* msActionPhase(pi) { // höchstens rund 1,5 × MASTER.ms: Siegsuche, Hauptsuche (behält mindestens 40 % der Zeit), Angebote
  const tA = Date.now();
  { const w = yield* msWin(pi, MASTER.win); if (w) { msInfo = { v: 1, plan: w, fin: [] }; return w[0]; } }
  const K1 = MASTER.k1, W = msWorlds(pi, Math.max(MASTER.k2, K1)), t0 = Date.now(), tEnd = Math.max(tA + MASTER.ms, t0 + MASTER.ms * 0.4);
  const nodes = [], sigs = new Set(); let evals = 0;
  const rate = function* (n) { n.s = [-1, -1]; for (const m of [0, 1]) { let v = 0; for (let k = 0; k < K1; k++) { const x = msScore(pi, W[k], n.acts, m, 1); evals++; if (x < 0) { v = -K1; break; } v += x; } n.s[m] = v / K1; } yield; n.mode = n.s[1] > n.s[0] ? 1 : 0; n.v = Math.max(...n.s); return n; };
  const root = yield* rate({ acts: [], d: 0, leaf: false }); nodes.push(root);
  const open = [root];
  while (open.length && evals < MASTER.evals && !msDone(tEnd * 0.6 + t0 * 0.4)) {
    open.sort((a, b) => b.v - a.v); const n = open.shift(); if (n.d >= MASTER.depth) continue;
    if (n !== root && n.v < nodes.reduce((a, b) => Math.max(a, b.v), 0) - 0.06) continue;
    const ch = msIn(W[0], () => { const h0 = P(pi).hand.map(c => c.uid); const r0 = S.rng; if (!msRun(pi, n.acts)) return []; for (let g = 0; S.prompts.length && g < 60 && S.winner === null; g++) if (!msStep()) break; if (S.winner !== null || S.active !== pi || S.phase !== 'action') return []; if (S.rng !== r0 || P(pi).hand.some(c => !h0.includes(c.uid))) return []; const sig = msSig(); if (sigs.has(sig)) return []; sigs.add(sig); return msMacros(pi); });
    for (const m of ch) { const c = yield* rate({ acts: [...n.acts, ...m], d: n.d + 1 }); if (c.v < 0) continue; nodes.push(c); open.push(c); if (c.v >= 0.9999) { open.length = 0; break; } }
  }
  // die besten Folgen genauer prüfen
  let top = [root, ...nodes.filter(n => n !== root).sort((a, b) => b.v - a.v).slice(0, MASTER.top)];
  const fin = []; for (const n of top) for (const m of [0, 1]) if (n.s[m] >= 0 && (n === root || n.s[m] > n.v - 0.02)) fin.push({ n, m, v: 0, k: 0 });
  for (let k = 0; k < MASTER.k2; k++) { for (const f of fin) { const x = msScore(pi, W[k], f.n.acts, f.m, MASTER.h); evals++; f.v += Math.max(0, x); f.k++; yield; } if (k > 2 && msDone(tEnd)) break; }
  fin.forEach(f => { f.v /= f.k; }); fin.sort((a, b) => b.v - a.v);
  const b = fin[0]; msInfo = { evals, ms: Date.now() - t0, v: b.v, plan: b.n.acts, mode: b.m, fin: fin.slice(0, 5).map(f => [f.v, f.m, f.n.acts]) };
  if (MASTER.askGain < 1 && !(b.n.acts.length && b.v > 0.97)) { const keep = msInfo, of = yield* msOffer(pi, b.v, tA + MASTER.ms * 1.5); msInfo = keep; if (of) return of; }
  if (b.n.acts.length) return b.n.acts[0];
  if (b.m) return { type: 'endActions' };
  return withSim(() => botMove(pi));
}
// Auswahl zwischen einzelnen Antworten oder Zügen
function* msChoose(pi, cands, K, H, bonus) { // bonus: kleiner Zuschlag je Antwort, entscheidet bei etwa gleich guten
  const t0 = Date.now(), W = msWorlds(pi, K), st = cands.map(a => ({ a, v: 0, k: 0, b: bonus ? bonus(a) : 0 })), val = c => c.v / c.k + c.b; let live = st, k = 0;
  const cut = [Math.ceil(K / 4), Math.ceil(K / 2)];
  for (; k < K; k++) { for (const c of live) { const x = msIn(W[k], () => { const T = S.turn + H; if (act(pi, c.a) !== null) return -9; msFinish(T, false); return msValue(pi); }); c.v += x; c.k++; yield; }
    if (cut.includes(k + 1) && live.length > 3) { live.sort((a, b) => val(b) - val(a)); live = live.slice(0, Math.max(3, Math.ceil(live.length * 0.4))); }
    if (k > 1 && msDone(t0 + MASTER.ms)) break; }
  live.sort((a, b) => val(b) - val(a)); msInfo = { ms: Date.now() - t0, v: live[0].v / live[0].k, fin: live.slice(0, 6).map(c => [c.v / c.k, c.a]) };
  return live[0].a;
}
function msCombos(pi, lm) { // Auswahl mehrerer Karten auf einmal: gute Kombinationen
  const pr = lm.prompt, base = withSim(() => botMove(pi)).value, opts = lm.moves.map(m => m.v), n = Math.min(lm.multi, opts.length), out = [base], seen = new Set([[...base].sort().join()]);
  const push = l => { const k = pr.kind === 'archive' || pr.kind === 'scout' ? l.join() : [...l].sort().join(); if (!seen.has(k)) { seen.add(k); out.push(l); } };
  if (pr.kind === 'archive') return out;
  const p = P(pi), o = opp(pi), key = u => { const c = o.hand.find(x => x.uid === u) || S.stacks.flat().find(x => x.uid === u); return c && c.key; };
  if (pr.kind === 'scout') { const l = []; for (let i = 0; i < S.regionStack.length; i++) for (let j = 0; j < S.regionStack.length; j++) if (i !== j) l.push([regionFit(p, pr.side, S.regionStack[i][0], S.regionStack[j][0]), i, j]); l.sort((a, b) => b[0] - a[0]); l.slice(0, 14).forEach(x => push([x[1], x[2]])); return out; }
  const q = pr.kind === 'probe' ? o : p, val = opts.map(u => [u, cardValue(q, key(u)), key(u)]).sort((a, b) => b[1] - a[1]), uniq = val.filter((x, i) => val.findIndex(y => y[2] === x[2]) === i).slice(0, pr.kind === 'probe' ? 6 : 11).map(x => x[0]);
  const rec = (i, l) => { if (l.length === n) { push([...l]); return; } if (i >= uniq.length) return; l.push(uniq[i]); rec(i + 1, l); l.pop(); rec(i + 1, l); }; rec(0, []);
  if (out.length > 60) { const keepB = out.slice(0, 1), rest = out.slice(1); return keepB.concat(msShuffle(rest).slice(0, 59)); }
  return out;
}
// Seit wann liegt eine Karte auf der eigenen Hand? Was lange liegt und auch nicht bald nützt, wird eher getauscht
function msHeld(pi) { const k = msKnow(pi), old = k.since || {}, now = {}; for (const c of P(pi).hand) now[c.uid] = old[c.uid] !== undefined ? old[c.uid] : S.turn; k.since = now; }
function msStale(pi, uid) {
  const p = P(pi), c = p.hand.find(x => x.uid === uid), t = S.know && S.know.p === pi && S.know.since ? S.know.since[uid] : undefined; if (!c || t === undefined) return 0;
  const age = (S.turn - t) / 2, D = CARDS[c.key]; if (age < 3) return 0; // eigene Züge auf der Hand
  if (D.kind !== 'action' && condOk(p, D) && stars(p) >= (D.stars || 0) && legalSites(p, c.key).length && Object.entries(effCost(p, c.key)).reduce((a, [r, n]) => a + Math.max(0, n - have(p, r)), 0) < 3) return 0; // bald baubar
  return Math.min(0.024, 0.004 * (age - 2));
}
function* msThink(pi) {
  lernTune(); msHeld(pi);
  if (S.prompts[0]) msLook(pi, S.prompts[0]);
  const lm = legalMoves(pi);
  if (lm.multi) { const c = msCombos(pi, lm); return c.length > 1 ? yield* msChoose(pi, c.map(value => ({ type: 'answer', value })), MASTER.kp, 1) : { type: 'answer', value: c[0] }; }
  const mv = lm.moves; if (!mv.length) return null; if (mv.length === 1) return mv[0].a;
  if (S.prompts.length) {
    const pr = S.prompts[0]; let c = mv.map(m => m.a);
    if (S.phase === 'action' && S.active === pi && !MS_STOP.has(pr.kind)) { const w = yield* msWin(pi, MASTER.win); if (w) { msInfo = { v: 1, plan: w, fin: [] }; return w[0]; } }
    if (pr.kind === 'offer') return yield* msAnswerOffer(pi, pr);
    if (pr.kind === 'startStack') { return c[Math.floor(msRnd() * c.length)]; }
    if (pr.kind === 'discard') { const seen = new Set(); c = c.filter(a => !seen.has(a.value.uid) && seen.add(a.value.uid)); }
    if (['search', 'builderTake', 'envoy', 'palace'].includes(pr.kind)) { const src = pr.stack !== undefined ? S.stacks[pr.stack] : S.discard, seen = new Set(); c = c.filter(a => { const x = src.find(y => y.uid === a.value); if (!x) return true; return !seen.has(x.key) && seen.add(x.key); }); }
    if (pr.kind === 'refill') { const kn = S.know && S.know.p === pi ? S.know.s : {}, st = a => S.stacks[a.value.stack].length, d = c.filter(a => a.value.how === 'draw'), s = c.filter(a => a.value.how === 'search'), big = l => l.reduce((a, b) => st(b) > st(a) ? b : a), un = d.filter(a => !msKnownTop(pi, a.value.stack));
      const l = [...c.filter(a => a.value.how === 'patron'), ...(un.length ? [big(un)] : []), ...d.filter(a => msKnownTop(pi, a.value.stack)), ...(s.length ? [big(s)] : []), ...s.filter(a => kn[a.value.stack])]; c = l.filter((a, i) => l.indexOf(a) === i); }
    if (c.length === 1) return c[0];
    return yield* msChoose(pi, c, MASTER.kp, 1);
  }
  if (S.phase === 'roll') return yield* msChoose(pi, mv.map(m => m.a), MASTER.kr, 1);
  if (S.phase === 'exchange') {
    const big = SI().filter(i => S.stacks[i].length && stackOpen(pi, i)).sort((a, b) => msKnownTop(pi, a) - msKnownTop(pi, b) || S.stacks[b].length - S.stacks[a].length)[0], seen = new Set();
    const kn = S.know && S.know.p === pi ? S.know.s : {}, c = mv.map(m => m.a).filter(a => a.type === 'endTurn' || a.from === big || msKnownTop(pi, a.from) || (a.how === 'search' && kn[a.from])); return yield* msChoose(pi, c, MASTER.kp, 1, a => a.type === 'exchange' ? msStale(pi, a.uid) : 0);
  }
  return yield* msActionPhase(pi);
}

// Beste Fortsetzung des laufenden Zuges von q (nur im Kopf): sucht mit einer Stufe Vorausschau, was er mit seinen Rohstoffen,
// Flotten und Sonderkarten machen kann, und spielt es. Damit sieht der Meister, wozu ein Tausch dem Gegner dient.
function msReply(q, lim) {
  for (let round = 0; round < 3; round++) {
    for (let g = 0; S.prompts.length && S.winner === null && g < 60; g++) if (!msStep()) break;
    if (S.winner !== null || S.active !== q || S.phase !== 'action') return;
    const base = S, val = acts => msIn(base, () => { if (!msRun(q, acts)) return -1; for (let g = 0; S.prompts.length && S.winner === null && g < 60; g++) if (!msStep()) break; msFinish(S.turn + 1, true); return msValue(q); });
    const v0 = val([]); let b = null, bv = v0 + 0.004, n = 0;
    for (const m of msMacros(q)) { if (++n > lim) break; const v = val(m); if (v > bv) { bv = v; b = m; } }
    if (!b) break; msRun(q, b);
  }
}
function* msAnswerOffer(pi, pr) {
  const t0 = Date.now(), yes = { type: 'answer', value: 'yes' }, no = { type: 'answer', value: 'no' };
  if (!canAfford(P(pi), pr.get) || !Object.keys(pr.give).some(r => canGain(P(pi), r))) return no;
  const K = MASTER.ko, W = msWorlds(pi, K), v = [0, 0]; let k = 0;
  for (; k < K; k++) { for (const [i, a] of [yes, no].entries()) { v[i] += msIn(W[k], () => { const T = S.turn + 1, q = S.active; act(pi, a); if (q !== pi) msReply(q, 60); msFinish(T, false); return msValue(pi); }); yield; } if (k > 1 && msDone(t0 + MASTER.ms)) { k++; break; } }
  msInfo = { ms: Date.now() - t0, v: Math.max(...v) / k, fin: [[v[0] / k, 'ja'], [v[1] / k, 'nein']] };
  return (v[0] - v[1]) / k > MASTER.offerGain ? yes : no;
}
// Eigene Angebote: nur, wenn der angenommene Tausch die eigene Aussicht spürbar verbessert und der Gegner plausibel Ja sagt
function* msOffer(pi, vNow, tEnd) {
  const p = P(pi), o = opp(pi); if (S.offers >= 2) return null; const asked = botMem.askedM && botMem.askedM.t === S.turn ? botMem.askedM.l : [];
  const c = []; for (const g of RK) for (const t of RK) if (g !== t && have(p, g) && have(o, t) && canGain(p, t) && canGain(o, g) && !asked.includes(g + t) && (have(p, g) > 1 || have(p, t) === 0)) c.push([g, t]);
  const W = msWorlds(pi, 3); let best = null, bv = vNow + MASTER.askGain;
  for (const [g, t] of c) {
    if (msDone(tEnd)) break; let v = 0, y = 0;
    for (let k = 0; k < 3; k++) { const r = msIn(W[k], () => { const T = S.turn + 1; if (act(pi, { type: 'offer', give: { [g]: 1 }, get: { [t]: 1 } }) !== null) return null; const keep = S.difficulty; S.difficulty = 'normal'; const ans = botMove(1 - pi); S.difficulty = keep; const ok = ans && ans.value === 'yes' ? 1 : 0; if (act(1 - pi, { type: 'answer', value: 'yes' }) !== null) return null; msReply(pi, 40); msFinish(T, false); return [msValue(pi), ok]; }); yield; if (!r) { v = -9; break; } v += r[0] / 3; y += r[1] / 3; }
    const s = vNow + (v - vNow) * (LERN_MEMO.yes[0] + (LERN_MEMO.yes[1] - LERN_MEMO.yes[0]) * y); if (v > vNow + MASTER.askGain && s > bv) { bv = s; best = [g, t]; }
  }
  if (!best) return null; botMem.askedM = { t: S.turn, l: [...asked, best[0] + best[1]] };
  return { type: 'offer', give: { [best[0]]: 1 }, get: { [best[1]]: 1 } };
}

function masterMove(pi) { const g = msThink(pi); let r; do r = g.next(); while (!r.done); return r.value; }
// Im Browser in kleinen Häppchen, damit das Bild flüssig bleibt. null: Die Stellung wurde inzwischen gewechselt (neues Spiel, geladen, zurück)
async function masterMoveAsync(pi) {
  if (botStuck(pi)) return { type: 'endActions' };
  const g = msThink(pi), s0 = S; let t = Date.now();
  for (;;) { const r = g.next(); if (r.done) return r.value; if (Date.now() - t > 14) { await new Promise(f => setTimeout(f, 0)); if (S !== s0) return null; t = Date.now(); } }
}
{ // einheitliche Objektform für alle Karten: gleiche Eigenschaften in gleicher Reihenfolge (Zugriffe werden deutlich schneller)
  const ks = [...new Set(Object.values(CARDS).flatMap(d => Object.keys(d)))], live = ['tp', 'name', 'text'];
  function Card(d) { for (let i = 0; i < ks.length; i++) this[ks[i]] = undefined; for (let i = 0; i < ks.length; i++) { const k = ks[i]; if (!live.includes(k)) this[k] = d[k]; } }
  for (const k of Object.keys(CARDS)) { const d = CARDS[k], n = new Card(d); for (const f of live) { const g = Object.getOwnPropertyDescriptor(d, f); if (g && g.get) Object.defineProperty(n, f, g); else n[f] = d[f]; } CARDS[k] = n; }
}
