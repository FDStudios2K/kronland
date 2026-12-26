// ---------- Aufbau ----------
function mkRegion(res, num, amt) { return { id: S.uid++, res, num, amt }; }
function emptyS() { return { k: 'S', id: S.uid++, level: 1, sites: { t2: null, t1: null, b1: null, b2: null } }; }
function startBoard(L) {
  const R = (t, b, road) => ({ k: 'R', top: mkRegion(t[0], t[1], 1), bot: mkRegion(b[0], b[1], 1), road });
  return [R(L[0], L[3], false), emptyS(), R(L[1], L[4], true), emptyS(), R(L[2], L[5], false)];
}
function newEventStack() { const a = []; for (const [k, e] of Object.entries(EVENTS)) for (let i = 0; i < copies(e, setsOn()); i++) a.push(k); return shuffle(a); }
function newGame(names, seed, sets) {
  S = {
    v: 2, rng: seed >>> 0, uid: 1, players: [], stacks: [], regionStack: [], discard: [], sets: (sets || []).filter(x => EXPANSIONS.some(e => e.id === x && e.ready)),
    supply: { road: 7, settlement: 5, city: 7 }, events: [], active: 0, phase: 'setup',
    dice: { prod: null, ev: null, roll: 0 }, attack: null, log: [], tasks: [], prompts: [], fx: [], fxN: 0, stats: { rolls: [0, 0, 0, 0, 0, 0, 0], forced: 0, events: {}, vp: [], built: [[], []] },
    knight: null, mill: null, turn: 1, forced: null, winner: null, drew: false, exchanged: false, offers: 0, lastEvent: null,
  };
  S.players = [0, 1].map(i => ({ idx: i, name: names[i], hand: [], cols: startBoard(LAYOUTS[i]) }));
  if (S.sets.includes('kw')) S.players.forEach(p => { p.stars = 1; }); // Volksstimmung: beim Auslegen schon 1 Stern
  // Grundspiel: 5 Ausbaustapel. Erweitertes Grundspiel (Original 1999): 4 Grundstapel + 2 Stapel aus den Themen-Sets
  const base = [], theme = []; S.open = [];
  for (const c of Object.values(CARDS)) {
    if (openKeys().includes(c.key)) { for (let i = 0; i < copies(c, S.sets); i++) S.open.push({ uid: S.uid++, key: c.key }); continue; } const nb = c.set ? 0 : c.n, nt = copies(c, S.sets) - nb; for (let i = 0; i < nb; i++) base.push({ uid: S.uid++, key: c.key }); for (let i = 0; i < nt; i++) theme.push({ uid: S.uid++, key: c.key, th: 1 }); }
  // Eigene Variante: Grund- und Erweiterungskarten immer gemischt auf die 5 Ausbaustapel
  S.stacks = Array.from({ length: 5 }, () => []); S.themeFrom = null;
  shuffle([...base, ...theme]).forEach((c, i) => S.stacks[i % 5].push(c));
  S.regionStack = shuffle(REGION_STACK.map(r => [...r]));
  S.events = newEventStack();
  let a, b; do { a = die(); b = die(); } while (a === b);
  S.active = a > b ? 0 : 1;
  log(tl(`Startwurf: ${P(0).name} ${a}, ${P(1).name} ${b}. ${P(S.active).name} beginnt.`, `Starting roll: ${P(0).name} ${a}, ${P(1).name} ${b}. ${P(S.active).name} goes first.`));
  S.prompts.push({ kind: 'startStack', player: S.active });
  S.tasks.push({ type: 'setPhase', phase: 'roll' });
  return S;
}

// ---------- Spielfiguren (Ritter / Handelsmacht) & Sieg ----------
function updateTokens() {
  for (const h of S.players || []) for (const x of boardCards(h)) {
    const d = CARDS[x.card.key]; if (x.card.guest === undefined || x.card.guest === h.idx) continue;
    const gone = (d.roadX && strength(h) > 6) || (d.outpost && tradePts(h) > 6) || (d.robberKeep && strength(h) > 3);
    if (gone) { const c = takeFromBoard(h, x.card.uid); delete c.guest; S.discard.push(c); moved(c, 'board', h.idx, 'discard'); log(tl(`${h.name} ist stark genug: ${cname(c.key)} kommt auf den Ablagestapel.`, `${h.name} is strong enough: ${cname(c.key)} goes to the discard pile.`)); }
  }
  const s = [strength(P(0)), strength(P(1))];
  const nk = s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : null;
  if (nk !== S.knight) { S.knight = nk; pushFx({ t: 'token', who: nk, k: 'knight' }); log(nk === null ? tl('Das Ritterbanner wird beiseitegestellt (keine Mehrheit).', 'The Knight\'s Banner is set aside (no majority).') : tl(`${P(nk).name} erhält das Ritterbanner (stärkste Rittermacht, +1 Siegpunkt).`, `${P(nk).name} takes the Knight\'s Banner (strongest knights, +1 victory point).`)); }
  const t = [tradePts(P(0)), tradePts(P(1))];
  const nm = t[0] > t[1] ? 0 : t[1] > t[0] ? 1 : null;
  if (nm !== S.mill) { S.mill = nm; pushFx({ t: 'token', who: nm, k: 'trade' }); log(nm === null ? tl('Die Handelsmacht wird beiseitegestellt (keine Mehrheit).', 'The Trade Power is set aside (no majority).') : tl(`${P(nm).name} erhält die Handelsmacht (meiste Handelspunkte, +1 Siegpunkt).`, `${P(nm).name} takes the Trade Power (most trade points, +1 victory point).`)); }
}
function checkWin() {
  if (S.winner !== null || S.sandbox) return; // die Sandbox läuft ohne Spielende weiter
  for (const i of [S.active, 1 - S.active]) if (vp(P(i)) >= winVP()) { statVP(); S.winner = i; S.phase = 'over'; S.prompts = []; S.tasks = []; log(tl(`🏆 ${P(i).name} erreicht ${vp(P(i))} Siegpunkte und gewinnt!`, `🏆 ${P(i).name} reaches ${vp(P(i))} victory points and wins!`)); return; }
}
function checkOverflow() {
  if (S.sandbox) return; // in der Sandbox gibt es kein Handkartenlimit
  if (S.phase === 'refill' && S.prompts.some(p => p.kind === 'refill')) return;
  if (S.overOk === S.turn && S.phase === 'action') return; // Kanzler & Co.: Limit erst am Zugende
  for (const p of S.players) if (p.hand.length > handLimit(p) && !S.prompts.some(x => x.kind === 'discard' && x.player === p.idx))
    S.prompts.unshift({ kind: 'discard', player: p.idx, title: tl('Zu viele Handkarten: Lege überzählige unter einen Ausbaustapel', 'Too many cards in hand: put the extra ones under an expansion stack') });
}

