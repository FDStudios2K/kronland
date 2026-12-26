// ---------- Hilfen ----------
function rnd() { let t = S.rng = (S.rng + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function die() { return 1 + Math.floor(rnd() * 6); }
// Ausgeglichene Würfel (Option, S.fairDice): Der Ertragswürfel zieht aus einem Vorrat mit jeder Zahl 2×, gemeinsam für beide Spieler,
// weil jeder Wurf beiden Ertrag bringt. Erst wenn er leer ist, wird neu gemischt. Alchimist und Sandbox-Vorgaben entnehmen nichts.
function prodDie() {
  if (!S.fairDice) return die();
  if (!S.prodBag || !S.prodBag.length) S.prodBag = shuffle([1, 2, 3, 4, 5, 6, 1, 2, 3, 4, 5, 6]);
  return S.prodBag.pop();
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// see und d: Fassung mit Kartennamen, die nur diese Spieler lesen (logText); m ist für alle
function log(m, see, d) { if (SIM) return; S.log.unshift(see ? { t: S.turn, m, see, d } : { t: S.turn, m }); if (S.log.length > 250) S.log.pop(); }
const P = i => S.players[i];
const opp = i => S.players[1 - i];
const cname = key => (CARDS[key] || EVENTS[key]).name;
function regionsOf(p) { const r = [], cs = p.cols; for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (c.k !== 'R') continue; r.push(c.top, c.bot); const s = c.sites; if (s) { let x = s.mt; if (x && x.store && x.guest === undefined) r.push(x.store); x = s.mb; if (x && x.store && x.guest === undefined) r.push(x.store); } } return r; }
function have(p, res) { let n = 0; const cs = p.cols; for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (c.k !== 'R') continue; if (c.top.res === res) n += c.top.amt; if (c.bot.res === res) n += c.bot.amt; const s = c.sites; if (s) { let x = s.mt; if (x && x.store && x.guest === undefined && x.store.res === res) n += x.store.amt; x = s.mb; if (x && x.store && x.guest === undefined && x.store.res === res) n += x.store.amt; } } return n; }
function totalRes(p) { let n = 0; const cs = p.cols; for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (c.k !== 'R') continue; n += c.top.amt + c.bot.amt; const s = c.sites; if (s) { let x = s.mt; if (x && x.store && x.guest === undefined) n += x.store.amt; x = s.mb; if (x && x.store && x.guest === undefined) n += x.store.amt; } } return n; }
function canGain(p, res) { const cs = p.cols; for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (c.k !== 'R') continue; if ((c.top.res === res && c.top.amt < 3) || (c.bot.res === res && c.bot.amt < 3)) return true; const s = c.sites; if (s) { let x = s.mt; if (x && x.store && x.guest === undefined && x.store.res === res && x.store.amt < 3) return true; x = s.mb; if (x && x.store && x.guest === undefined && x.store.res === res && x.store.amt < 3) return true; } } return false; }
function gain(p, res, n = 1) { let g = 0; for (let k = 0; k < n; k++) { const rs = regionsOf(p).filter(r => r.res === res && r.amt < 3).sort((a, b) => a.amt - b.amt); if (!rs.length) break; rs[0].amt++; g++; } return g; }
function spend(p, res, n = 1) { for (let k = 0; k < n; k++) { const rs = regionsOf(p).filter(r => r.res === res && r.amt > 0).sort((a, b) => b.amt - a.amt); if (!rs.length) return false; rs[0].amt--; } return true; }
const SACRED = ['r_muenster', 'g_ordens', 'r_bischof'];
function discOf(p, key) { // Burg, Mission, Werft, Baukran, Haus des Mäzens: Anzahl erlassener Rohstoffe
  const d = CARDS[key], c = costOf(d.cost);
  let n = (d.sub === 'knight' ? countCard(p, x => x.knightDisc) : 0) + (SACRED.includes(key) ? countCard(p, x => x.sacredDisc) : 0);
  if (d.sub === 'knight' && goodsFull(p, 'x_muenz')) { delete c.getreide; delete c.wolle; }
  if (d.sub === 'fleet' || d.sub === 'ship') n += countCard(p, x => x.fleetDisc);
  if (d.color === 'red' && (d.cost || '').length > 4) n += countCard(p, x => x.crane); // Baukran
  if (key === 'r_brunnen') n += Math.min(1, countCard(p, x => x.patron)); // Haus des Mäzens
  return { c, n };
}
function effCost(p, key, waive) { // ohne Wahl wird erlassen, was am knappsten ist
  let { c, n } = discOf(p, key);
  for (const r of (Array.isArray(waive) ? waive : [])) { if (n <= 0) break; if (c[r] > 0) { if (--c[r] === 0) delete c[r]; n--; } }
  while (n-- > 0) { const ks = Object.keys(c).filter(r => c[r] > 0); if (!ks.length) break; ks.sort((a, b) => (have(p, a) - c[a]) - (have(p, b) - c[b])); const r = ks[0]; if (--c[r] === 0) delete c[r]; }
  return c;
}
function waiveChoices(p, key) { // mögliche Rabatt-Wahlen (nur wenn es wirklich etwas zu wählen gibt)
  const { c, n } = discOf(p, key); if (n <= 0) return [];
  const out = [], seen = new Set(), rs = Object.keys(c);
  const rec = (k, from, cur, left) => { if (k === 0 || !rs.some(r => left[r] > 0)) { const key2 = [...cur].sort().join(','); if (!seen.has(key2)) { seen.add(key2); const rest = {}; for (const r of rs) if (left[r] > 0) rest[r] = left[r]; out.push({ waive: [...cur], cost: rest, ok: canAfford(p, rest) }); } return; }
    for (let i = from; i < rs.length; i++) if (left[rs[i]] > 0) { left[rs[i]]--; cur.push(rs[i]); rec(k - 1, i, cur, left); cur.pop(); left[rs[i]]++; } };
  rec(n, 0, [], { ...c });
  return out.length > 1 ? out : [];
}
function canAfford(p, c) { return Object.entries(c).every(([r, n]) => have(p, r) >= n); }
function payCost(p, c) { for (const [r, n] of Object.entries(c)) spend(p, r, n); }
// Rohstoffname passend zur Anzahl: „Schaf“ hat im Deutschen eine Mehrzahl (1 Schaf, 2 Schafe, mit 2 Schafen)
function resN(r, n, kasus) { if (SIM) return ''; const s = RES[r].n; return LANG === 'en' || s !== 'Schaf' || n === 1 ? s : kasus === 'dat' ? 'Schafen' : 'Schafe'; }
function costText(c) { if (SIM) return ''; return Object.entries(c).map(([r, n]) => `${n} ${resN(r, n)}`).join(', '); }
const MSITES = ['mt', 'mb'];
function colSites(c) { return c.k === 'S' ? SITES : (c.sites ? Object.keys(c.sites) : []); }
function isMetroCol(p, i) { return p.cols[i] && p.cols[i].k === 'R' && [p.cols[i - 1], p.cols[i + 1]].some(x => x && x.metro); }
function live(x) { return !x.card.dogma && !x.card.pawn && !x.card.hex; } // Dogma / Pfandleiher: Gebäude wirkt nicht // Dogma: Gebäude wirkt nicht
function hasKey(p, key) { return boardCards(p).some(x => x.card.key === key && x.card.guest === undefined); }
function goodsFull(p, key) { return boardCards(p).some(x => x.card.key === key && x.card.goods >= 3 && x.card.guest === undefined); }
function reform() { return setsOn().length > 0; } // Kartenspielreform 2003 (nur Abreißen + Austausch), gilt mit Erweiterungen
function demolishable(p) { return boardCards(p).filter(x => x.card.guest === undefined && !x.card.pawn && ['building', 'unit', 'landx'].includes(CARDS[x.card.key].kind)); }
function pawnTargets(p) { return boardCards(p).filter(x => { const d = CARDS[x.card.key]; if (x.card.guest !== undefined || x.card.pawn || x.card.dogma || d.kind !== 'building' || !d.cost || d.cost.length < 2) return false; const c = costOf(d.cost); return Object.entries(c).every(([r, n]) => regionsOf(p).filter(q => q.res === r).reduce((a, q) => a + 3 - q.amt, 0) >= n - 1); }); }
function wagonPairs(p) { if (!(S.wagon && S.wagon.p === p.idx && S.wagon.t === S.turn && hasCard(p, 'g_wagner'))) return []; const rs = regionsOf(p).filter(r => r.res === S.wagon.res && !r.store), out = []; for (const a of rs) for (const b of rs) if (a !== b && a.amt > 0 && b.amt < 3) out.push([a, b]); return out; }
const OPEN_KEYS = { pi: ['r_muenster', 'r_rat'], bh: ['r_werft', 'r_triumph'], hw: ['r_hof'], wf: ['r_uni'], kw: ['r_brunnen', 'r_maezen'], zd: ['x_zit'] };
function openKeys() { return Object.keys(OPEN_KEYS).filter(k => setsOn().includes(k)).flatMap(k => OPEN_KEYS[k]); }
function roads(p) { return p.cols.filter(c => c.k === 'R' && c.road).length; }
function units(p) { return boardCards(p).filter(x => CARDS[x.card.key].kind === 'unit' && x.card.guest === undefined); }
function stuetzOn(p) { return boardCards(p).some(x => CARDS[x.card.key].roadX && x.card.guest !== undefined && x.card.guest !== p.idx); }
function flagProt(p, x) { // Flaggschiff schützt die Handelsflotten seiner Siedlung/Stadt (auch auf deren Metropolenplätzen)
  return boardCards(p).some(y => CARDS[y.card.key].flagship && (y.col === x.col || (p.cols[x.col].k === 'R' && Math.abs(y.col - x.col) === 1 && p.cols[y.col].metro)));
}
function ownedBy(who, host) { return boardCards(host).filter(x => host === who ? x.card.guest === undefined : x.card.guest === who.idx); }
function fireGuarded(host, x) { const c = host.cols[x.col]; return c.k === 'S' && c.level === 2 && SITES.some(s => c.sites[s] && CARDS[c.sites[s].key].fireGuard && c.sites[s].guest === undefined && live({ card: c.sites[s] })); } // Feuerwache
function brandTargets(by, victim) { return ownedBy(victim, victim).filter(x => !fireGuarded(victim, x)).concat(ownedBy(victim, by).filter(x => !fireGuarded(by, x))).filter(x => brandable(x)); }
function triumphOf(p) { return boardCards(p).find(x => CARDS[x.card.key].triumph && x.card.guest === undefined); }
function dogmaTargets(o) { return boardCards(o).filter(x => ['r_pfalz', 'r_buecher', 'r_muenster'].includes(x.card.key) && !x.card.dogma && !x.card.pawn && x.card.guest === undefined); }
function helpTargets(p) { const out = []; for (const x of boardCards(p)) { const d = CARDS[x.card.key]; if (!['g_saege', 'g_tuch', 'g_muehle'].includes(x.card.key) || x.card.guest !== undefined) continue; for (const r of siteRegions(p, x.col, x.site)) if (r.res === d.boost && r.amt < 3 && !out.includes(r)) out.push(r); } return out; }
function voyageTypes(p) { const t = new Set(); for (const x of boardCards(p)) { const d = CARDS[x.card.key]; if (x.card.guest !== undefined) continue; if (d.fleet) t.add(d.fleet); if (d.adjTrade) siteRegions(p, x.col, x.site).forEach(r => t.add(r.res)); } return [...t].filter(r => canGain(p, r)); }
function boardCards(p) { const o = [], cs = p.cols; for (let i = 0; i < cs.length; i++) { const s = cs[i].sites; if (!s) continue; for (const k in s) { const c = s[k]; if (c) o.push({ card: c, col: i, site: k }); } } return o; }
function hasCard(p, key) { const cs = p.cols; for (let i = 0; i < cs.length; i++) { const s = cs[i].sites; if (!s) continue; for (const k in s) { const c = s[k]; if (c && c.key === key && !c.dogma && !c.pawn && !c.hex) return true; } } return false; }
function countCard(p, f) { let n = 0; const cs = p.cols; for (let i = 0; i < cs.length; i++) { const s = cs[i].sites; if (!s) continue; for (const k in s) { const c = s[k]; if (c && !c.dogma && !c.pawn && !c.hex && f(CARDS[c.key])) n++; } } return n; }
function sum(p, key) { let n = 0; const cs = p.cols; for (let i = 0; i < cs.length; i++) { const s = cs[i].sites; if (!s) continue; for (const k in s) { const c = s[k]; if (c && !c.dogma && !c.pawn && !c.hex) n += CARDS[c.key][key] || 0; } } return n; }
function borderRegions(p) { const rs = regionsOf(p).filter(r => !r.store), cnt = {}; rs.forEach(r => cnt[r.res] = (cnt[r.res] || 0) + 1); return rs.filter(r => cnt[r.res] >= 2); }
function regionSlot(p, id) { for (const c of p.cols) if (c.k === 'R') { if (c.top.id === id) return [c, 'top']; if (c.bot.id === id) return [c, 'bot']; } return null; }
function brandable(x) { const d = CARDS[x.card.key]; return d.kind === 'building' && !d.bishop && !d.triumph; }
function hireable(o, by) { // Ritter, die Hofdame/Bestechung treffen dürfen (Ordensburg schützt Ritter mit mehr als 3 Rohstoffen Kosten)
  const ord = hasCard(o, 'g_ordens');
  return knights(o).filter(x => !CARDS[x.card.key].noHire && !(ord && (CARDS[x.card.key].cost || '').length > 3));
}
function freeKnightSite(p) { const ls = legalSites(p, 'k_heinz'); if (!ls.length) return null; return ls.find(s => s.site === 't2' || s.site === 'b2' || s.site === 'mt' || s.site === 'mb') || ls[0]; }
function goldRoom(p) { return regionsOf(p).filter(r => r.res === 'gold').reduce((a, r) => a + 3 - r.amt, 0); }
// Kirchenbann: S.bans = { '0'..'4': Besitzer, d: Besitzer } – gesperrt nur für den Gegner des Besitzers
function stackOpen(pi, i) { const b = S.bans && S.bans[i]; return !b || b.owner === pi; }
function discardOpen(pi) { const b = S.bans && S.bans.d; return !b || b.owner === pi; }
function banTargets(p) { const t = SI().filter(i => !(S.bans && S.bans[i])); if (!(S.bans && S.bans.d)) t.push('d'); return t; }
function hasCity(p) { return p.cols.some(c => c.k === 'S' && c.level === 2); }
function knights(p) { return boardCards(p).filter(x => CARDS[x.card.key].sub === 'knight'); }
function hitKnights(p) { return boardCards(p).filter(x => blackTarget(x)); }
function blackTarget(x) { const d = CARDS[x.card.key]; return (d.sub === 'knight' && d.immune !== 'a_raubritter') || d.sub === 'cannon' || d.sub === 'dragon'; } // Schwarzer Ritter: Ritter und Kanonen
function privTargets(o) { return boardCards(o).filter(x => x.card.guest === undefined && ['fleet', 'ship'].includes(CARDS[x.card.key].sub) && !CARDS[x.card.key].flagship && !(CARDS[x.card.key].sub === 'fleet' && flagProt(o, x))); } // Kaperflotte: Handels-, Schatz- und Kaperflotten, nicht das Flaggschiff
function fillTargets(p, res) { return regionsOf(p).filter(r => r.res === res && !r.store && r.amt < 3); } // Dreifelderwirtschaft / Erfinder
function lrRegions(p) { const out = []; for (const c of p.cols) if (c.k === 'R') { const ls = c.sites || {}; if (!(ls.mt && CARDS[ls.mt.key].kind === 'landx')) out.push(c.top); if (!(ls.mb && CARDS[ls.mb.key].kind === 'landx')) out.push(c.bot); } return out; } // Landreform: Landschaften ohne angrenzenden Landschaftsausbau
function swapRegions(p, a, b) { const sa = regionSlot(p, a), sb = regionSlot(p, b); const ra = sa[0][sa[1]], rb = sb[0][sb[1]]; sa[0][sa[1]] = rb; sb[0][sb[1]] = ra; }
function envoyOf(p) { return boardCards(p).find(x => CARDS[x.card.key].envoy && x.card.guest !== undefined && x.card.guest !== p.idx && live(x)); } // Gesandtschaft des Gegners in p
function envoyKnown(p) { const e = envoyOf(p); if (!e) return []; const hid = e.card.hidden || []; return p.hand.filter(c => !hid.includes(c.uid)); }
function kwOn() { return setsOn().includes('kw'); }
function starCap(p) { return kwOn() ? 3 : 0; } // eine Volksstimmung je Spieler: höchstens 3 Sterne
function stars(p) { return p.stars || 0; }
function addStars(p, n) { const b = stars(p); p.stars = Math.max(0, Math.min(starCap(p), b + n)); return p.stars - b; }
function stageRegions(p, col) { const c = p.cols[col]; return c && c.k === 'R' ? [c.top, c.bot].filter(r => r.amt > 0) : []; }
function stageMoves(p) { const x = boardCards(p).find(b => CARDS[b.card.key].stage && b.card.guest === undefined); if (!x || S.stageT === S.turn || stars(p) >= starCap(p)) return []; return p.cols.map((c, i) => i).filter(i => i !== x.col && p.cols[i].k === 'R' && p.cols[i].road && !(p.cols[i].sites && p.cols[i].sites.rd) && stageRegions(p, i).length); }
function artStars(p, key) { const d = CARDS[key]; return hasCard(p, d.art) ? 3 : hasCard(p, 'r_maezen') ? 2 : 1; }
function topAttack() { for (let i = S.discard.length - 1; i >= 0; i--) { const d = CARDS[S.discard[i].key]; if (d && d.kind === 'action' && d.attack) return i; } return -1; }
function statueUnits(o) { return boardCards(o).filter(x => x.card.guest === undefined && ['knight', 'cannon', 'fleet', 'ship'].includes(CARDS[x.card.key].sub)); }
function chapelGain(victim) { if (hasCard(victim, 'g_kapelle') && vp(victim) <= vp(opp(victim.idx)) && RK.some(r => canGain(victim, r))) S.prompts.push({ kind: 'gain', player: victim.idx, n: 1, title: tl(`${cname('g_kapelle')}: 1 Rohstoff nach Wahl`, `${cname('g_kapelle')}: 1 resource of your choice`) }); }
function robLoss(p) { const prot = protectedIds(p), cnt = regionsOf(p).filter(r => !prot.has(r.id)).reduce((s, r) => s + r.amt, 0); if (cnt <= 7 || (hasCard(p, 'r_gericht') && totalRes(p) <= 10)) return 0; return regionsOf(p).filter(r => r.res === 'erz' || r.res === 'wolle').reduce((a, r) => a + r.amt, 0); }
function unrestDue(p) { return Math.min(3, countCard(p, d => d.key === 'g_wehr' || d.key === 'g_skript') + fleets(p).filter(x => x.card.guest === undefined).length, totalRes(p)); }
function tjostRun(pi, mine, theirs) {
  const p = P(pi), o = opp(pi), tp = (q, uid) => { if (uid == null) return 0; const f = findUid(q, uid); const c = f && f.col.sites[f.site]; return (c ? CARDS[c.key].tp || 0 : 0) + (c && c.key === 'k_osmund' ? stars(q) : 0) + (hasCard(q, 'g_turnier') ? 1 : 0); };
  let a, b, n = 0; do { a = die() + tp(p, mine); b = die() + tp(o, theirs); n++; } while (a === b && n < 20);
  S.dice.roll++; const w = a > b ? p : o, l = a > b ? o : p;
  log(tl(`Tjost: ${p.name} ${a} gegen ${o.name} ${b} – ${w.name} siegt.`, `Joust: ${p.name} ${a} against ${o.name} ${b} – ${w.name} wins.`)); pushFx({ t: 'attack', ok: w === p, by: pi, card: 'a_tjost' });
  S.prompts.push({ kind: 'gain', player: w.idx, n: 1, title: tl('Tjost gewonnen: 1 Rohstoff von der Bank', 'Joust won: 1 resource from the bank') });
  if (totalRes(l)) S.prompts.push({ kind: 'steal', player: w.idx, n: 1, title: tl('Tjost gewonnen: Nimm dem Verlierer 1 Rohstoff ab', 'Joust won: take 1 resource from the loser') });
}
function patronOk(p) { return hasCard(p, 'r_maezen') && S.patronT !== S.turn && have(p, 'gold') >= 1 && discardOpen(p.idx) && S.discard.some(c => CARDS[c.key] && CARDS[c.key].art); }
function cannons(p) { return boardCards(p).filter(x => CARDS[x.card.key].sub === 'cannon'); }
function fleets(p) { return boardCards(p).filter(x => CARDS[x.card.key].sub === 'fleet'); }
function grainArmy(p, x) { return siteRegions(p, x.col, x.site).filter(r => r.res === 'getreide').reduce((a, r) => a + r.amt, 0); }
function bordells(p) { return boardCards(p).filter(x => x.card.key === 'r_bordell').length; }
function strength(p) {
  let s = 0, smith = 0, nb = 0, kn = 0; const cs = p.cols, sps = [];
  for (let i = 0; i < cs.length; i++) { const st = cs[i].sites; if (!st) continue; for (const k in st) { const c = st[k]; if (!c) continue; const d = CARDS[c.key];
    if (d.smith) { if (!c.dogma && !c.pawn && !c.hex) smith = 1; } else if (c.key === 'r_bordell') nb++;
    if (d.sub === 'knight') { sps.push(d.sp || 0); if (c.potion >= S.turn) sps.push(d.sp || 0); }
    else if (d.spGrain) s += grainArmy(p, { col: i, site: k });
    else if (c.dogma || c.pawn || c.hex) continue;
    else if (d.brew) s += c.rot ? 3 : 0;
    else if (d.sub === 'cannon') { s += d.sp || 0; kn++; }
    else { s += d.sp || 0; if (c.potion >= S.turn && d.sub === 'dragon') s += d.sp; } } }
  for (let i = 0; i < sps.length; i++) s += Math.max(0, sps[i] + smith - nb);
  return s + kn * smith;
}
function tourney(p) { return sum(p, 'tp') + (hasCard(p, 'g_turnier') ? knights(p).length : 0) + (hasCard(p, 'k_osmund') ? stars(p) : 0); }
function hpStores(p) { return boardCards(p).filter(x => live(x) && x.card.guest === undefined).reduce((a, x) => a + (x.card.hpStore || 0), 0); }
function litFleets(p) { const out = []; for (const x of boardCards(p)) if (CARDS[x.card.key].lighthouse && live(x) && x.card.guest === undefined && p.cols[x.col].k === 'S') { const nb = { t2: 't1', t1: 't2', b1: 'b2', b2: 'b1' }[x.site], f = p.cols[x.col].sites[nb]; if (f && CARDS[f.key].sub === 'fleet') out.push(f.uid); } return out; }
function tradePts(p) {
  if (!hasCity(p)) return 0;
  let blocked = null, harbor = false, x2 = false, fl = 0, t = 0, dbl = 0; const cs = p.cols;
  for (let i = 0; i < cs.length; i++) { const st = cs[i].sites; if (!st) continue; for (const k in st) { const c = st[k]; if (!c) continue; if (c.key === 'b_raubburg' && c.guest !== undefined && c.guest !== p.idx) (blocked = blocked || []).push(i); if (c.dogma || c.pawn || c.hex) continue; if (c.key === 'r_werft') harbor = true; else if (c.key === 'r_hafen') x2 = true; } }
  for (let i = 0; i < cs.length; i++) { const st = cs[i].sites; if (!st || (blocked && cs[i].k === 'S' && blocked.includes(i))) continue; for (const k in st) { const c = st[k]; if (!c || c.dogma || c.pawn || c.hex || c.guest !== undefined) continue; const d = CARDS[c.key];
    t += d.hp || 0; if (d.hp && (c.key === 'r_markt' || c.key === 'r_hof' || c.key === 'r_gilde')) dbl += d.hp; if (d.brew && !c.rot) t += 2; if (d.sub === 'fleet') fl++; if (c.hpStore) t += c.hpStore; if (d.goldHp) t += have(p, 'gold'); } }
  return t + (harbor ? fl : 0) + (x2 ? dbl : 0);
}
function piOn() { return setsOn().includes('pi'); }
const FX_OF = { kirche: 'r_muenster', rathaus: 'r_rat', bibliothek: 'r_buecher', hafen: 'r_werft', schmiede: 'g_schmiede' };
function circleTarget(p) { // Geheimbund: Schlüssel des gegnerischen Zielgebäudes, solange es noch liegt
  for (const x of boardCards(p)) if (CARDS[x.card.key].secret && x.card.target && live(x)) { const t = findUid(opp(p.idx), x.card.target); if (t && live({ card: t.col.sites[t.site] })) return t.col.sites[t.site].key; }
  return null;
}
function hasFx(p, key) { return hasCard(p, key) || circleTarget(p) === key; }
function condOk(p, d) { if (!d.cond) return true; if (d.cond === 'wiz2') return wizards(p).length >= 2; if (d.cond === 'zit2') return citCols(p).length >= 2; if (d.cond === 'kontor1') return hasCard(p, 'r_hof'); if (d.cond === 'messe') return hasCard(p, 'r_hof') && hpStores(p) >= 3; if (d.cond === 'flotte') return fleets(p).length > 0; if (d.cond === 'kontor') return hasCard(p, 'r_hof') || hasCard(p, 'r_werft'); if (d.cond === 'uni') return hasCard(p, 'r_uni'); if (d.cond === 'brunnen') return hasCard(p, 'r_brunnen'); if (d.cond === 'maezen') return hasCard(p, 'r_maezen'); if (d.cond === 'kloster') return hasCard(p, 'g_skript'); if (d.cond === 'klobib') return hasCard(p, 'g_skript') || hasFx(p, 'r_buecher'); return hasFx(p, FX_OF[d.cond]) && !(d.noTithe && hasCard(p, 'g_vogtei')); }
function handLimit(p) { return 3 + sum(p, 'hand') + (circleTarget(p) === 'r_buecher' ? 1 : 0); }
// Nur die direkt über/unter der Siedlung liegenden Plätze grenzen an die Landschaften links und rechts.
function siteRegions(p, col, site) {
  if (site === 'mt') return [p.cols[col].top]; if (site === 'mb') return [p.cols[col].bot];
  if (site !== 't1' && site !== 'b1') return [];
  const side = site === 't1' ? 'top' : 'bot';
  return [p.cols[col - 1], p.cols[col + 1]].filter(c => c && c.k === 'R').map(c => c[side]);
}
function cityRegions(p, col) { return [p.cols[col - 1], p.cols[col + 1]].filter(c => c && c.k === 'R').flatMap(c => [c.top, c.bot]); }
function vp(p) {
  let v = 0; const cs = p.cols;
  for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (c.k === 'S') { v += c.level === 2 ? 2 : 1; if (c.citadel && citHasWiz(p, i)) v++; if (c.metro) v += CARDS.x_metro.vp; }
    const st = c.sites; if (!st) continue; for (const k in st) { const x = st[k]; if (x && x.guest === undefined && !x.dogma && !x.pawn && !x.hex) v += (CARDS[x.key].vp || 0) + (x.lvl || 0); } }
  if (S.knight === p.idx) v++; if (S.mill === p.idx) v++;
  return v;
}
function protectedIds(p) { const s = new Set(); for (const x of boardCards(p)) if (CARDS[x.card.key].protect && live(x)) siteRegions(p, x.col, x.site).forEach(r => s.add(r.id)); return s; }
function boostCount(p, region) { // Ertragskarten liegen nur auf t1/b1 neben der Landschaft oder auf mt/mb
  let n = 0; const cs = p.cols; for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (c.k !== 'R') continue; const top = c.top === region; if (!top && c.bot !== region) continue;
    const key = top ? 't1' : 'b1'; for (const q of [cs[i - 1], cs[i + 1]]) { const x = q && q.sites && q.sites[key]; if (x && x.guest === undefined && !x.dogma && !x.pawn && !x.hex) { const d = CARDS[x.key]; if (d.boost === region.res || d.boostAll) n++; } }
    const x = c.sites && c.sites[top ? 'mt' : 'mb']; if (x && x.guest === undefined && !x.dogma && !x.pawn && !x.hex) { const d = CARDS[x.key]; if (d.boost === region.res || d.boostAll) n++; } return n; }
  return n; }
function boosted(p, region) { return boostCount(p, region) > 0; }
function smallestStack() { let b = 0; S.stacks.forEach((s, i) => { if (s.length < S.stacks[b].length) b = i; }); return b; }
function searchCost(p) { if (hasCard(p, 'r_halle')) return 0; return Math.max(1, 2 - (hasFx(p, 'r_rat') ? 1 : 0)); } // Halle des Volkes: kostenlos
// cancel: Suchen lässt sich beim Bezahlen noch ohne Kosten abbrechen, denn bis dahin war keine verdeckte Karte zu sehen
function payOr(pi, n, title, then, front, cancel) { if (n > 0) { const pr = { kind: 'pay', player: pi, n, title, then }; if (cancel) pr.cancel = { ...cancel, amts: regionsOf(P(pi)).map(r => [r.id, r.amt]) }; if (front) S.prompts.unshift(pr); else S.prompts.push(pr); } else S.tasks.unshift(then); }
function actionsAllowed() { return S.turn >= 3 || !!S.sandbox; }
function findAny(pi, uid) { for (const q of [P(pi), opp(pi)]) { const f = findUid(q, uid); if (f) return { ...f, host: q }; } return null; }
function findUid(p, uid) { for (const c of p.cols) for (const s of colSites(c)) if (c.sites[s] && c.sites[s].uid === uid) return { col: c, site: s }; return null; }
function takeFromBoard(p, uid) { const f = findUid(p, uid); if (!f) return null; const card = f.col.sites[f.site]; f.col.sites[f.site] = null; if (card.dogma) { S.discard.push(card.dogma.card); delete card.dogma; } if (card.hex) { S.discard.push(card.hex.card); delete card.hex; } delete card.potion; delete card.chT; delete card.useT; delete card.lvl; delete card.goods; delete card.store; delete card.hpStore; delete card.stash; delete card.pawn; return card; }
function underStack(card, stack, from, fp, see) { const n = stack ?? smallestStack(); delete card.fresh; S.stacks[n].push(card); moved(card, from, fp, 'under', n, see); return n; }

function stat() { if (!S.stats) S.stats = { rolls: [0, 0, 0, 0, 0, 0, 0], forced: 0, events: {}, vp: [], built: [[], []] }; return S.stats; }
function statVP() { if (SIM) return; const st = stat(); st.vp.push([S.turn, vp(P(0)), vp(P(1))]); }
// Karte wechselt den Ort: aus (hand, board) von Spieler fp nach to (under, discard, open, hand, board); tp = Stapel oder Spieler.
// see: Spieler, die die Karte kennen dürfen; ohne Angabe ist sie offen
const moved = (c, from, fp, to, tp, see) => { if (S.know && !SIM) msSaw(c, from, fp, to, tp, see); pushFx({ t: 'move', uid: c.uid, key: c.key, from, fp, to, tp, see }); };
// Gelegte oder ausgespielte Karte: die Oberfläche zeigt sie erst groß, bevor sie auf dem Feld erscheint
const showCard = (pi, c) => pushFx({ t: 'show', player: pi, uid: c.uid, key: c.key });
const showPiece = (pi, piece, col) => pushFx({ t: 'show', player: pi, piece, col });
function pushFx(f) { if (SIM) return; f.id = ++S.fxN; S.fx.push(f); if (S.fx.length > 40) S.fx.shift(); }

