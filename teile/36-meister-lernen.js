// ================= Meister-Gedächtnis: Lernen =================
// Zwei Quellen: MSTRAIN (Training des Meisters gegen sich selbst, je Karte und Stellschraube ein Grundwert und eine Abweichung je Erweiterung)
// und LERN (eure eigenen Partien gegen den Meister). Gespeichert wird nur, was offen zu sehen war: gelegte und gespielte Karten, Tauschantworten, Ergebnis.
const LERN = { games: [], rev: 0 }; // games: { id, sets, win, won (Meister), t, u: [[Karte, Spieler, Aussicht davor in %]], of: [[Vorhersage, Ja]] }
const LERN_K0 = 225, LERN_OTHER = 0.35; // so viele Partien wiegt das Vorwissen; Partien mit anderen Erweiterungen zählen weniger
const lernBase = { ...MWW }, lernId = sets => sets.length ? [...sets].sort().join('+') : 'grund';
const mean = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
let LERN_MEMO = { k: null };
function lernOwn(sets) { // Nutzen je Karte aus den eigenen Partien (Siegaussicht, stark zum Vorwissen hin gedämpft)
  const id = lernId(sets), sum = {}, bias = [[], []];
  for (const g of LERN.games) for (const [, q, p] of g.u) bias[q].push((g.won ? q === 1 : q === 0) - p / 100);
  const b = bias.map(mean); // wer insgesamt stärker spielt, soll nicht alle seine Karten gut aussehen lassen
  for (const g of LERN.games) { const w = lernId(g.sets) === id ? 1 : LERN_OTHER, seen = new Set(); for (const [k, q, p] of g.u) { if (seen.has(k + q)) continue; seen.add(k + q); const x = sum[k] || (sum[k] = [0, 0, 0]); x[0] += w; x[1] += w * ((g.won ? q === 1 : q === 0) - p / 100 - b[q]); x[2]++; } }
  const out = {}; for (const k in sum) out[k] = { n: sum[k][2], e: sum[k][1] / (sum[k][0] + LERN_K0) }; return out;
}
function lernTrain(sets) { const v = {}; if (typeof MSTRAIN === 'undefined') return v; const N = MSTRAIN.names, n = N.length; for (let i = 0; i < n; i++) { let x = MSTRAIN.th[0][i]; MS_SETS.forEach((s, c) => { if (sets.includes(s)) x += MSTRAIN.th[c + 1][i]; }); v[N[i]] = x / 1000; } return v; }
function lernTune() { // Kartenwerte und Strategie für die laufende Zusammenstellung einstellen (einmal je Partie)
  const id = S.sets.join() + '|' + LERN.rev; if (LERN_MEMO.k === id) return LERN_MEMO; const v = lernTrain(S.sets), own = lernOwn(S.sets), logit = new Float32Array(MS_KEYS.length); let any = false;
  for (const k in MWO) delete MWO[k]; Object.assign(MWW, lernBase);
  for (const k in v) if (k.startsWith('W:')) { const w = k.slice(2); if (lernBase[w] !== undefined) MWW[w] = lernBase[w] * Math.exp(v[k]); } else MWO[k] = v[k];
  for (const w of ['condH', 'cond', 'noSite', 'noCity']) MWW[w] = Math.min(1, MWW[w]);
  for (const k in own) { const e = own[k].e; MWO[k] = (MWO[k] || 0) + Math.max(-1.5, Math.min(1.5, e * 40)); const i = MS_ID[k]; if (i !== undefined) { logit[i] = Math.max(-0.2, Math.min(0.2, e * 4)); any = true; } }
  let y = 0, ny = 0, z = 0, nz = 0; for (const g of LERN.games) for (const [pred, yes] of g.of || []) if (pred) { ny++; y += yes; } else { nz++; z += yes; }
  return LERN_MEMO = { k: id, logit: any ? logit : null, yes: [(10 * 0.3 + z) / (10 + nz), (10 + y) / (10 + ny)] };
}
function lernLogit(cards) { // eigene Karten auf dem Feld zählen dafür, gegnerische dagegen
  const L = LERN_MEMO.logit; if (!L) return 0; const K = MS_KEYS.length; let z = 0; for (const x of cards) { const b = Math.floor(x / K); if (b === 0) z += L[x]; else if (b === 2) z -= L[x - 2 * K]; } return z;
}
function lernWatch(pi, a) { // vor einem Zug: was davon ist offen zu sehen?
  if (S.mode !== 'bot' || S.difficulty !== 'master' || S.sandbox || S.tested) return null;
  const pr = S.prompts[0];
  if (a.type === 'answer' && pr && pr.kind === 'offer' && pi === 0 && !(a.value && a.value.counter)) return { of: [msWorlds(1, 1).map(w => msIn(w, () => { S.difficulty = 'normal'; const b = botMove(0); return b && b.value === 'yes' ? 1 : 0; }))[0], a.value === 'yes' ? 1 : 0] };
  if (a.type !== 'place' && a.type !== 'play' && a.type !== 'build') return null;
  const c = a.uid === undefined ? null : P(pi).hand.find(x => x.uid === a.uid) || (S.open || []).find(x => x.uid === a.uid), k = a.type === 'build' ? '_' + (a.what === 'settlement' ? 'settle' : a.what) : c && c.key;
  if (!k) return null; const w = msValue(1); return { u: [k, pi, Math.round(100 * (pi === 1 ? w : 1 - w))] };
}
{ const act0 = act; act = function (pi, a) {
    if (SIM) return act0(pi, a);
    let w = null; try { w = lernWatch(pi, a); } catch (e) { w = null; }
    const e = act0(pi, a);
    if (e === null && w) { const m = S.ml || (S.ml = { u: [], of: [] }); if (w.u && m.u.length < 400) m.u.push(w.u); if (w.of && m.of.length < 100) m.of.push(w.of); }
    return e; }; }
function lernRecord() { // fertige Partie als Eintrag, oder null
  if (!S || S.winner === null || S.mode !== 'bot' || S.difficulty !== 'master' || S.sandbox || S.tested || !S.gid || !S.ml || !S.ml.u.length) return null;
  return { id: S.gid, sets: [...S.sets], win: winVP(), won: S.winner === 1 ? 1 : 0, turns: S.turn, vp: [vp(P(0)), vp(P(1))], t: Date.now(), u: S.ml.u.map(x => [...x]), of: S.ml.of.map(x => [...x]) };
}
function lernOk(g) { return !!g && typeof g.id === 'string' && Array.isArray(g.sets) && Array.isArray(g.u) && g.u.every(x => Array.isArray(x) && typeof x[0] === 'string' && (x[1] === 0 || x[1] === 1) && x[2] >= 0 && x[2] <= 100) && (!g.of || (Array.isArray(g.of) && g.of.every(Array.isArray))); }
function lernAdd(list) { let n = 0; const ids = new Set(LERN.games.map(g => g.id)); for (const g of list) if (lernOk(g) && !ids.has(g.id)) { ids.add(g.id); LERN.games.push(g); n++; } if (n) { LERN.games.sort((a, b) => (a.t || 0) - (b.t || 0)); LERN.rev++; } return n; }
function lernView(sets) { // Anzeige: Nutzen je Karte für diese Zusammenstellung (Siegchance über Erwartung), Übung und eigene Partien zusammen
  const T = typeof MSTRAIN === 'undefined' || !MSTRAIN.nutz ? null : MSTRAIN, own = lernOwn(sets), r = []; if (!T) return { n: 0, top: [], low: [] };
  for (const k in T.nutz) { const d = CARDS[k]; if (k[0] !== '_' && (!d || !copies(d, sets))) continue; const x = T.nutz[k]; let e = x[0]; MS_SETS.forEach((s, i) => { if (sets.includes(s)) e += x[i + 1] || 0; }); r.push({ k, e: e / 1000 + (own[k] ? own[k].e : 0) }); }
  r.sort((a, b) => b.e - a.e); return { n: T.n, top: r.slice(0, 7), low: r.slice(-7).reverse() };
}
// ================= Ende Meister-Gedächtnis =================
