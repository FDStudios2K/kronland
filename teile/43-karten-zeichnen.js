// ---------- Grafik-Bausteine ----------
const PIPS = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const pipGrid = (n, cls) => `<div class="${cls}">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => PIPS[n].includes(k) ? '<i></i>' : '<span></span>').join('')}</div>`;
const SCENES = {
  holz: '<rect width="100" height="80" fill="#2f5a2a"/>' + [[12, 22], [30, 14], [50, 24], [70, 12], [88, 22], [20, 44], [42, 40], [62, 44], [82, 40]].map(([x, y]) => `<path d="M${x} ${y - 14}l9 20h-18z" fill="#1f4420"/><path d="M${x} ${y - 6}l8 18h-16z" fill="#2c6a2c"/><rect x="${x - 1.5}" y="${y + 12}" width="3" height="5" fill="#5a3a1a"/>`).join(''),
  lehm: '<rect width="100" height="80" fill="#c87b4e"/><ellipse cx="25" cy="70" rx="45" ry="30" fill="#a9553a"/><ellipse cx="80" cy="74" rx="40" ry="28" fill="#b9603f"/><ellipse cx="55" cy="40" rx="30" ry="14" fill="#d48a5a"/><path d="M10 52h18v6H10zM62 58h16v6H62z" fill="#8a3a22"/>',
  wolle: '<rect width="100" height="80" fill="#8cc152"/><path d="M0 50q50-12 100 0v30H0z" fill="#79b043"/><path d="M5 30h90M5 36h90" stroke="#8a6a3c" stroke-width="1.5"/>' + [8, 26, 44, 62, 80, 96].map(x => `<path d="M${x} 26v14" stroke="#8a6a3c" stroke-width="2"/>`).join('') + [[24, 58], [52, 52], [74, 62]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="5.5" fill="#fbf7ee"/><circle cx="${x - 8}" cy="${y - 1}" r="2.6" fill="#3b3229"/>`).join(''),
  getreide: '<rect width="100" height="80" fill="#e8b93a"/>' + [14, 26, 38, 50, 62, 74, 86].map(y => `<path d="M0 ${y}q50 -6 100 0" stroke="#c79422" stroke-width="3" fill="none"/>`).join('') + '<path d="M70 30l4-8 4 8" fill="#f6d36a"/>',
  erz: '<rect width="100" height="80" fill="#9aa3ad"/><path d="M-5 80L25 20l30 60z" fill="#5f6670"/><path d="M25 20l-8 16h16z" fill="#f4f6f8"/><path d="M30 80L62 12l40 68z" fill="#6f7782"/><path d="M62 12l-9 18h18z" fill="#f4f6f8"/>',
  gold: '<rect width="100" height="80" fill="#8a6a3c"/><path d="M-5 20q30 10 40 30t70 10v20H-5z" fill="#73552c"/><path d="M-5 30q35 0 45 22t65 14" stroke="#6fa8dc" stroke-width="9" fill="none"/><path d="M-5 30q35 0 45 22t65 14" stroke="#a7d0ee" stroke-width="3" fill="none"/>' + [[30, 44], [52, 58], [74, 62], [20, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#ffe27a"/>`).join(''),
};
const sceneSvg = r => `<svg class="scene" viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice">${SCENES[r]}</svg>`;
function costChips(c, st, mk) { return (mk ? `<span class="rc" title="${mk} ${tl('Zauberkraft', 'magic power')}" style="background:#efe1f5;color:#6a2a7d">${ico('i-magic')}${mk}</span>` : '') + Object.entries(c).map(([r, n]) => `<span class="rc" title="${n} ${resN(r, n)}">${rIco(r)}${n}</span>`).join('') + (st ? `<span class="rc" title="${st} ${st === 1 ? tl('Stern', 'star') : tl('Sterne', 'stars')}">${ico('i-star')}${st}</span>` : ''); }
function missing(p, cost) { return Object.entries(cost).filter(([r, n]) => have(p, r) < n).map(([r, n]) => `${n - have(p, r)} ${resN(r, n - have(p, r))}`); }
function kcls(d) { return d.set === 'zd' && d.kind !== 'action' ? 'k-magic' : d.kind === 'action' ? 'k-action' : d.kind === 'central' ? 'k-central' : d.kind === 'landx' ? 'k-landx' : d.color === 'red' ? 'k-red' : 'k-green'; }
const COND_N = () => ({ kirche: CARDS.r_muenster.name, rathaus: CARDS.r_rat.name, bibliothek: CARDS.r_buecher.name, hafen: CARDS.r_werft.name, schmiede: CARDS.g_schmiede.name, kontor: CARDS.r_hof.name + tl(' oder ', ' or ') + CARDS.r_werft.name, kontor1: CARDS.r_hof.name, messe: CARDS.r_hof.name + tl(' + 3 Handelspunkte', ' + 3 trade points'), flotte: tl('eine eigene Handelsflotte', 'a trade fleet of your own'), wiz2: tl('2 Zauberer', '2 wizards'), zit2: tl('2 Zitadellen', '2 citadels'), uni: CARDS.r_uni.name, kloster: CARDS.g_skript.name, klobib: CARDS.g_skript.name + tl(' oder ', ' or ') + CARDS.r_buecher.name, brunnen: CARDS.r_brunnen.name, maezen: CARDS.r_maezen.name });
function condTxt(d) { return d.cond ? tl('braucht ', 'needs ') + (COND_N()[d.cond] || tl('eine Bedingung', 'a requirement')) + (d.noTithe ? tl(', keinen ' + CARDS.g_vogtei.name, ', no ' + CARDS.g_vogtei.name) : '') : ''; }
function artId(d) { return d.kind === 'book' ? 'i-book' : d.kind === 'citadel' ? 'i-tower' : d.sub === 'dragon' ? 'i-knight' : d.kind === 'central' ? 'i-tower' : d.kind === 'landx' ? 'i-house' : d.sub === 'knight' || d.sub === 'army' || d.sub === 'jester' || d.sub === 'cannon' ? 'i-knight' : d.sub === 'fleet' || d.sub === 'ship' ? 'i-ship' : d.kind === 'action' ? 'i-scroll' : d.color === 'red' ? 'i-tower' : 'i-house'; }
function kindLabel(d) { return d.wizard ? tl('Zauberer · an ', 'Wizard · at ') + (d.landOn === 'any' ? tl('jeder Landschaft einer Zitadelle', 'any region of a citadel') : RES[d.landOn].reg + tl(' einer Zitadelle', ' of a citadel')) : d.kind === 'citadel' ? tl('Zentralkarte · Siedlung', 'Central card · Settlement') : d.kind === 'book' ? tl('Zauberspruch · Zitadelle', 'Spell · Citadel') : d.color === 'purple' ? (d.sub === 'dragon' ? tl('Drache · Zitadelle', 'Dragon · Citadel') : tl('Gebäude · Zitadelle', 'Building · Citadel')) : d.kind === 'landx' ? tl('Landschaftsausbau · an ', 'Region expansion · at ') + RES[d.landOn].reg : d.roadX ? tl('Straßenausbau · beim Gegner', 'Road expansion · at your opponent\'s') : d.outpost ? tl('Gebäude · beim Gegner', 'Building · at your opponent\'s') : d.sub === 'jester' ? tl('Einheit · Siedlung/Stadt', 'Unit · Settlement/City') : d.kind === 'central' ? tl('Zentralkarte · Stadt', 'Central card · City') : d.kind === 'action' ? tl('Aktion', 'Action') : (d.sub === 'knight' ? tl('Ritter', 'Knight') : d.sub === 'fleet' ? tl('Handelsflotte', 'Trade fleet') : d.sub === 'army' ? tl('Einheit', 'Unit') : d.sub === 'cannon' ? tl('Einheit · Kanone', 'Unit · Cannon') : d.sub === 'stage' ? tl('Einheit · Straßenausbau', 'Unit · Road expansion') : d.sub === 'ship' ? tl('Schiff', 'Ship') : tl('Gebäude', 'Building')) + (d.color === 'red' ? tl(' · Stadt', ' · City') : tl(' · Siedlung/Stadt', ' · Settlement/City')); }
function stats(d) {
  const s = [];
  if (d.sub === 'knight') s.push(`<span title="${tl('Stärke', 'Strength')}">${ico('i-gauntlet')}${d.sp}</span>`, `<span title="${tl('Turnierpunkte', 'Tournament points')}">${ico('i-helm')}${d.tp}</span>`);
  else if (d.sp) s.push(`<span title="${tl('Stärke', 'Strength')}">${ico('i-gauntlet')}${d.sp}</span>`);
  if (d.hp) s.push(`<span title="${tl('Handelspunkte', 'Trade points')}">${ico('i-mill')}${d.hp}</span>`);
  if (d.vp) s.push(`<span title="${tl('Siegpunkte', 'Victory points')}">${ico('i-flag')}${d.vp}</span>`);
  if (d.hand) s.push(`<span title="${tl('Handkarten', 'Hand cards')} +${d.hand}">${ico('i-book')}+${d.hand}</span>`);
  return s.join('');
}
function catLabel(d) { return d.wizard ? tl('Zauberer', 'Wizard') : d.kind === 'citadel' ? tl('Zentralkarte', 'Central card') : d.kind === 'book' ? (d.zdAttack ? tl('Zauberspruch · Angriff', 'Spell · Attack') : d.guard ? tl('Zauberspruch · Schutz', 'Spell · Defence') : tl('Zauberspruch · Neutral', 'Spell · Neutral')) : d.sub === 'dragon' ? tl('Einheit · Drache', 'Unit · Dragon') : d.set === 'zd' && d.kind === 'action' ? (d.zdAttack ? tl('Aktion · Angriff', 'Action · Attack') : tl('Aktion · Neutral', 'Action · Neutral')) : d.kind === 'landx' ? tl('Landschaftsausbau', 'Region expansion') : d.roadX ? tl('Straßenausbau', 'Road expansion') : d.sub === 'jester' ? tl('Einheit', 'Unit') : d.kind === 'central' ? tl('Zentralkarte', 'Central card') : d.kind === 'action' ? (d.attack || d.kwAttack ? tl('Aktion · Angriff', 'Action · Attack') : d.defend || d.guard ? tl('Aktion · Schutz', 'Action · Defence') : tl('Aktionskarte', 'Action card')) : d.sub === 'knight' ? tl('Ritter', 'Knight') : d.sub === 'fleet' ? tl('Handelsflotte', 'Trade fleet') : d.sub === 'army' ? tl('Einheit', 'Unit') : d.sub === 'cannon' ? tl('Einheit · Kanone', 'Unit · Cannon') : d.sub === 'stage' ? tl('Einheit · Straßenausbau', 'Unit · Road expansion') : d.sub === 'ship' ? tl('Schiff', 'Ship') : d.color === 'red' ? tl('Stadtausbau', 'City expansion') : tl('Gebäude', 'Building'); }
function medals(d) {
  const m = [];
  if (d.sub === 'knight') m.push(['m-str', 'i-gauntlet', d.sp, tl('Stärke', 'Strength')], ['m-tur', 'i-helm', d.tp, tl('Turnier', 'Tourney')]);
  else if (d.sp) m.push(['m-str', 'i-gauntlet', d.sp, tl('Stärke', 'Strength')]);
  if (d.vp) m.push(['m-vp', 'i-flag', d.vp, d.vp > 1 ? tl('Siegpunkte', 'Victory pts') : tl('Siegpunkt', 'Victory pt')]);
  if (d.hp) m.push(['m-hp', 'i-mill', d.hp, tl('Handel', 'Trade')]);
  if (d.hand) m.push(['m-hand', 'i-book', '+' + d.hand, tl('Handkarte', 'Hand card')]);
  return m.length ? `<div class="med">${m.map(([c, i, v, l]) => `<div class="${c}" title="${l}"><span class="row">${ico(i)}<b>${v}</b></span><small>${l}</small></div>`).join('')}</div>` : '';
}
function badges(d) {
  const b = [];
  if (d.sub === 'knight') b.push(['s', 'i-gauntlet', d.sp, tl('Stärke', 'Strength')], ['t', 'i-helm', d.tp, tl('Turnier', 'Tourney')]);
  else if (d.sp) b.push(['s', 'i-gauntlet', d.sp, tl('Stärke', 'Strength')]);
  if (d.vp) b.push(['v', 'i-flag', d.vp, tl('Siegpunkte', 'Victory points')]);
  if (d.hp) b.push(['h', 'i-mill', d.hp, tl('Handelspunkte', 'Trade points')]);
  if (d.hand) b.push(['c', 'i-book', '+' + d.hand, tl('Handkarte', 'Hand card')]);
  return b.length ? `<div class="kb">${b.map(([c, i, v, l]) => `<span class="${c}" title="${l}">${ico(i)}${v}</span>`).join('')}</div>` : '';
}
// Was die Karte dich wirklich kostet: eigene Handkarten und offene Auslage mit deinem Rabatt, alles andere mit dem aufgedruckten Preis
function ownCost(c) {
  const d = CARDS[c.key], full = costOf(d.cost), p = S && !ui.setup && d.cost ? P(humanIdx()) : null;
  const mine = p && [...p.hand, ...(S.open || [])].some(x => x.uid === c.uid), cost = mine ? effCost(p, c.key) : full, sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  return { cost, saved: sum(full) - sum(cost) };
}
const saveTag = n => n ? `<span class="rc save" title="${tl('Rabatt durch deine Auslage', 'discount from your buildings')}">−${n}</span>` : '';
function cardFace(c, o = {}) {
  const d = CARDS[c.key], own = ownCost(c);
  const mp = o.missFor; const miss = o.hint ? `<div class="miss">${o.hint}</div>` : mp && d.cost ? (() => { const m = missing(mp, own.cost); return `<div class="miss ${m.length ? '' : 'ok'}">${m.length ? tl('Es fehlt: ', 'Missing: ') + m.join(', ') : tl('Rohstoffe vorhanden ✓', 'Resources available ✓')}</div>`; })() : '';
  return `<div class="card ${kcls(d)}${o.cls ? ' ' + o.cls : ''}" data-a="${o.act || 'hand'}" data-uid="${c.uid}" title="${esc(tip(d))}">
   <div class="cat">${catLabel(d)}</div><div class="nm"><span>${esc(d.name)}</span></div><div class="pic">${ovImage('cards', c.key) ? `<img src="${ovImage('cards', c.key)}" alt="">` : ico(artId(d))}</div>
   <div class="body"><div class="cost">${d.kind === 'book' ? `<span class="free">${tl('Auslegen kostenlos', 'Free to lay out')}</span>` : ''}${d.cost || d.mk || d.stars ? costChips(own.cost, d.stars, d.mk) + saveTag(own.saved) : d.kind === 'book' ? '' : `<span class="free">${tl('Kostenlos', 'Free')}</span>`}</div>
   <div class="tx${(d.text || '').length > 235 ? ' lg' : ''}">${linkTerms(esc(d.text || ''), d.name)}</div></div><div class="foot">${badges(d)}${d.color === 'red' ? `<span class="needs">${tl('Stadt', 'City')}</span>` : d.color === 'purple' && d.kind !== 'citadel' && !d.wizard ? `<span class="needs">${tl('Zitadelle', 'Citadel')}</span>` : ''}${cardSet(d) ? `<span class="setb" title="${tl('Erweiterung', 'Expansion')}: ${esc(tl(EXPANSIONS.find(e => e.id === cardSet(d)).de, EXPANSIONS.find(e => e.id === cardSet(d)).en))}">${esc(setAb(cardSet(d)))}</span>` : ''}</div>${miss}${o.tag ? `<div class="tag ${o.go ? 'go' : ''}">${o.tag}</div>` : ''}</div>`;
}
const tip = d => `${d.name} – ${catLabel(d)}${d.color === 'red' ? tl(' (Stadt erforderlich)', ' (city required)') : ''}\n${d.text || ''}`;

// ---------- Begriffe mit Erklärung ----------
const GLOSSARY = [
  ['Seuche', 'Seuche', 'Ereigniskarte (2× im Stapel). Jede Landschaft, die an eine deiner Städte grenzt, verliert 1 Rohstoff – auch zwischen zwei Städten nur 1. Siedlungen sind nicht betroffen. Schutz: Badhaus (die 4 Landschaften dieser Stadt) oder Wasserversorgung (das ganze Fürstentum).'],
  ['Bürgerkrieg', 'Bürgerkrieg', 'Ereigniskarte. Jeder Spieler mit Rittern, Kanonen oder Handelsflotten muss eine davon auf die Hand zurücknehmen; welche, bestimmt der Gegner. Schutz: Ritter und Handelsflotten in einer Stadt mit Kirche; mit einer Kathedrale ist das ganze Fürstentum geschützt.'],
  ['Konflikt', 'Konflikt', 'Ereigniskarte. Wer das Ritterbanner hat, sieht die Handkarten des Gegners und schiebt 2 davon unter die Ausbaustapel. Hat niemand das Banner, passiert nichts.'],
  ['Baumeister', 'Baumeister', 'Ereigniskarte. Jeder darf eine Handkarte gegen eine beliebige Karte aus einem Ausbaustapel tauschen. Der Spieler am Zug wählt zuerst, der Gegner muss einen anderen Stapel nehmen.'],
  ['Ertragreiches Jahr', 'Ertragreiches Jahr', 'Ereigniskarte. Jede Landschaft neben einem Befestigten Lager erhält 1 Rohstoff (neben zwei Befestigten Lagern 2), sofern Platz ist.'],
  ['Fortschritt', 'Fortschritt', 'Ereigniskarte. Jeder erhält pro Kloster, Bibliothek und Universität 1 Rohstoff nach Wahl.'],
  ['Jahreswechsel', 'Jahreswechsel', 'Ereigniskarte. Der Ereignisstapel wird neu gemischt, danach wird sofort eine neue Ereigniskarte aufgedeckt.'],
  ['Räuberüberfall|Räuberüberfall|Räuber', 'Räuberüberfall', 'Ereigniswürfel. Wer mehr als 7 Rohstoffe hat, verliert alles Erz und alle Schafe. Vorräte neben einem Befestigten Lager werden beim Zählen nicht mitgerechnet; liegt man trotzdem über 7, gehen auch dort Erz und Schafe verloren.'],
  ['Turnier', 'Turnier', 'Ereigniswürfel. Wer mehr Turnierpunkte hat (rote Zahlen auf den Rittern), erhält 1 Rohstoff nach Wahl. Bei Gleichstand bekommt keiner etwas.'],
  ['Handelsvorteil', 'Handelsvorteil', 'Ereigniswürfel. Wer die Handelsmacht besitzt, nimmt dem Gegner 1 Rohstoff seiner Wahl ab.'],
  ['Erfolgreiches Jahr', 'Erfolgreiches Jahr', 'Ereigniswürfel. Jeder Spieler erhält 1 Rohstoff nach Wahl.'],
  ['Feuerteufel', 'Feuerteufel', 'Angriffskarte. Würfelwurf: Bei 1–5 muss der Gegner ein Gebäude deiner Wahl auf die Hand zurücknehmen, bei 6 du eines seiner Wahl. Schutz: Bischof.'],
  ['Raubzug', 'Raubzug', 'Angriffskarte. Würfelwurf: Bei 1–5 raubst du dem Gegner 2 Rohstoffe, bei 6 raubt er dir 2. Schutz: Bischof.'],
  ['Schwarzer Ritter', 'Schwarzer Ritter', 'Angriffskarte. Würfelwurf: Bei 1–5 muss der Gegner einen Ritter deiner Wahl auf die Hand zurücknehmen, bei 6 du einen seiner Wahl. Schutz: Kräuterhexe.'],
  ['Kräuterhexe', 'Kräuterhexe', 'Schutzkarte gegen den Schwarzen Ritter. Du spielst sie, wenn du angegriffen wirst: Der Angriff gelingt dann nur noch bei 1 oder 2.'],
  ['Bischof', 'Bischof', 'Schutzkarte gegen Feuerteufel und Raubzug. Du spielst sie, wenn du angegriffen wirst: Der Angriff gelingt dann nur noch bei 1 oder 2.'],
  ['Befestigten Lagern?', 'Befestigtes Lager', 'Grüner Ausbau. Die Vorräte der beiden Nachbarlandschaften zählen bei dem Räuberüberfall nicht mit. Bringt bei Ertragreiches Jahr Rohstoffe und 1 Handelspunkt.'],
  ['Kloster', 'Kloster', 'Grüner Ausbau. +1 Handkarte. Zählt bei Fortschritt.'],
  ['Bibliothek', 'Bibliothek', 'Roter Stadtausbau. +1 Handkarte und 1 Siegpunkt. Zählt bei Fortschritt.'],
  ['Badhaus', 'Badhaus', 'Roter Stadtausbau. Schützt die 4 Landschaften um diese Stadt vor der Seuche. 1 Siegpunkt.'],
  ['Wasserversorgung', 'Wasserversorgung', 'Roter Stadtausbau. Schützt alle Landschaften deines Fürstentums vor der Seuche. 1 Siegpunkt.'],
  ['Kirche', 'Kirche', 'Roter Stadtausbau. Schützt Ritter und Handelsflotten dieser Stadt vor dem Bürgerkrieg. 1 Siegpunkt.'],
  ['Zauberkraft', 'Zauberkraft', 'Z&D. Jeder Zauberer hat 0 bis 3 Zauberkraft, frisch ausgelegt 2. Im eigenen Zug lädt er sich mit Rohstoffen seiner Landschaft auf (1 Rohstoff = 1 Zauberkraft); danach zaubert er erst im nächsten Zug wieder. Mit Zauberkraft bezahlst du Zaubersprüche, Zauber-Aktionen, Drachen und lila Gebäude.'],
  ['Zitadelle|Zitadellen', 'Zitadelle', 'Z&D, Zentralkarte (5 in der offenen Auslage). Ausbau einer Siedlung für 2 Gold, 2 Erz, 1 Getreide. 1 Siegpunkt, 2 sobald ein Zauberer an einer ihrer Landschaften liegt. Ihre 2 Bauplätze nehmen grüne und lila Karten auf. Nicht zur Stadt ausbaubar, nicht abreißbar.'],
  ['Zauberbuch|Zauberbücher|Zauberspruch|Zaubersprüche', 'Zauberbuch', 'Z&D. Liegt kostenlos auf einem Zitadellenplatz. Jeder Spruch kostet Zauberkraft und wirkt einmal pro Zug; Zeitrad vor dem Wurf, Zeitsprung und Zauberveto als Antwort.'],
];
const GLOSSARY_EN = [
  ['Plague', 'Plague', 'Event card (2× in the stack). Each region bordering one of your cities loses 1 resource – only 1 even between two cities. Settlements are not affected. Defence: Bath House (the 4 regions of that city) or Water Supply (the whole principality).'],
  ['Civil War', 'Civil War', 'Event card. Every player with knights, cannons or trade fleets must take one of them back into hand; the opponent decides which. Defence: knights and trade fleets in a city with a Church; a Cathedral protects the whole principality.'],
  ['Conflict', 'Conflict', 'Event card. Whoever holds the Knight\'s Banner looks at the opponent\'s hand and slides 2 of those cards under the expansion stacks. If nobody holds the banner, nothing happens.'],
  ['Master Builder', 'Master Builder', 'Event card. Everyone may swap a hand card for any card from an expansion stack. The active player chooses first; the opponent must take a different stack.'],
  ['Bountiful Year', 'Bountiful Year', 'Event card. Each region next to a Fortified Storehouse receives 1 resource (2 next to two storehouses), if there is room.'],
  ['Progress', 'Progress', 'Event card. Everyone receives 1 resource of their choice per Abbey, Library and University.'],
  ['Year Change', 'Year Change', 'Event card. The event stack is reshuffled, then a new event card is revealed immediately.'],
  ['Robber Band|Robbers', 'Robber Band', 'Event dice. Whoever has more than 7 resources loses all ore and all sheep. Stores next to a Fortified Storehouse are not counted; if you are still above 7, ore and sheep there are lost as well.'],
  ['Tournament', 'Tournament', 'Event dice. Whoever has more tournament points (red numbers on the knights) receives 1 resource of their choice. On a tie nobody gets anything.'],
  ['Market Day', 'Market Day', 'Event dice. Whoever owns the Trade Power takes 1 resource of their choice from the opponent.'],
  ['Good Year', 'Good Year', 'Event dice. Each player receives 1 resource of their choice.'],
  ['Fire Devil', 'Fire Devil', 'Attack card. Roll: on 1–5 your opponent must take a building of your choice back into hand, on 6 you take back one of their choice. Defence: Bishop.'],
  ['Raid', 'Raid', 'Attack card. Roll: on 1–5 you steal 2 resources from your opponent, on 6 they steal 2 from you. Defence: Bishop.'],
  ['Black Knight', 'Black Knight', 'Attack card. Roll: on 1–5 your opponent must take a knight of your choice back into hand, on 6 you take back one of their choice. Defence: Herb Witch.'],
  ['Herb Witch', 'Herb Witch', 'Defence card against the Black Knight. Play it when you are attacked: the attack then only succeeds on 1 or 2.'],
  ['Bishop', 'Bishop', 'Defence card against Fire Devil and Raid. Play it when you are attacked: the attack then only succeeds on 1 or 2.'],
  ['Fortified Granar(?:y|ies)', 'Fortified Storehouse', 'Green expansion. The stores of both neighbouring regions do not count for the Robber Band. Yields resources at Bountiful Year and 1 trade point.'],
  ['Abbey', 'Abbey', 'Green expansion. +1 hand card. Counts for Progress.'],
  ['Library', 'Library', 'Red city expansion. +1 hand card and 1 victory point. Counts for Progress.'],
  ['Bath House', 'Bath House', 'Red city expansion. Protects the 4 regions around this city from the Plague. 1 victory point.'],
  ['Water Supply', 'Water Supply', 'Red city expansion. Protects all regions of your principality from the Plague. 1 victory point.'],
  ['Church', 'Church', 'Red city expansion. Protects knights and trade fleets of this city from the Civil War. 1 victory point.'],
  ['Magic power', 'Magic power', 'W&D. Every wizard has 0 to 3 magic power, 2 when newly laid out. In your own turn he charges with resources from his region (1 resource = 1 magic power); afterwards he casts again next turn. Magic power pays for spells, magic actions, dragons and purple buildings.'],
  ['Citadel|Citadels', 'Citadel', 'W&D, central card (5 in the open display). Upgrade of a settlement for 2 gold, 2 ore, 1 grain. 1 victory point, 2 once a wizard lies at one of its regions. Its 2 sites take green and purple cards. Cannot become a city or be demolished.'],
  ['spellbook|spellbooks|spell|spells', 'Spellbook', 'W&D. Lies on a citadel site for free. Each spell costs magic power and works once per turn; Wheel of Time before the roll, Timejump and Countermagic as a reaction.'],
];
const GLOSS = () => LANG === 'en' ? GLOSSARY_EN : GLOSSARY;
const TERM_RES = {};
const termRe = () => TERM_RES[LANG] || (TERM_RES[LANG] = new RegExp('(?<![\\p{L}])(' + GLOSS().map(g => g[0]).join('|') + ')(?![\\p{L}])', 'gu'));
function termFor(word) { return GLOSS().findIndex(g => new RegExp('^(?:' + g[0] + ')$', 'u').test(word)); }
function linkTerms(escaped, selfName) {
  return escaped.replace(termRe(), w => { const i = termFor(w); if (i < 0 || GLOSS()[i][1] === selfName) return w; return `<span class="term" data-term="${i}">${w}</span>`; });
}
document.addEventListener('mouseover', e => {
  if (TOUCH) return; // am iPad erklärt das Antippen
  const t = e.target.closest && e.target.closest('.term'); const tip = document.getElementById('termtip');
  if (!t) { tip.style.display = 'none'; return; }
  const g = GLOSS()[+t.dataset.term]; tip.innerHTML = `<b>${g[1]}</b>${g[2]}`; tip.style.display = 'block';
  const r = t.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  let x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8), y = r.top - h - 10;
  if (y < 70) y = r.bottom + 10;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
});
document.addEventListener('scroll', () => { document.getElementById('termtip').style.display = 'none'; }, true);

