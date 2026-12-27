// ---------- Werkstatt: Texte und Bilder selbst anpassen, Sounds anhören (gespeichert in der Datenbank des Artifacts) ----------
// Hörproben im Bereich „Sounds“ der Werkstatt. g = Gruppe, k = Eintrag in SFX, wde/wen = wann man den Klang hört.
// Zeilen ohne passenden Eintrag in SFX bleiben unsichtbar; Einträge ohne Zeile erscheinen von selbst unter „Weitere“.
const SOUND_GROUPS = { karten: ['Karten und Würfel', 'Cards and dice'], bauen: ['Bauen und Rohstoffe', 'Building and resources'], raub: ['Räuber, Angriffe und Ereignisse', 'Robbers, attacks and events'], magie: ['Zauberer und Drachen', 'Wizards and Dragons'], zug: ['Zugwechsel und Spielende', 'Turns and end of game'], mehr: ['Weitere', 'More'] };
const SOUND_LIST = [
  { g: 'karten', k: 'dice', de: 'Würfeln', en: 'Rolling the dice', wde: 'Zu Beginn jedes Zuges', wen: 'At the start of every turn', play: () => SFX.dice() },
  { g: 'karten', k: 'draw', de: 'Karte ziehen', en: 'Draw a card', wde: 'Karte vom Stapel, Ereigniskarte, fliegende Karte', wen: 'Card from a stack, event card, flying card', play: () => SFX.draw() },
  { g: 'karten', k: 'flip', de: 'Karte umdrehen', en: 'Turn a card over', wde: 'Eine verdeckte Karte wird aufgedeckt', wen: 'A face-down card is revealed', play: () => SFX.flip(700) },
  { g: 'karten', k: 'pick', de: 'Karte anwählen', en: 'Pick a card', wde: 'Klick auf eine Karte', wen: 'Click on a card', play: () => SFX.pick() },
  { g: 'karten', k: 'place', de: 'Karte hinlegen', en: 'Lay down a card', wde: 'Eine Karte landet auf dem Tisch', wen: 'A card lands on the table', play: () => SFX.place() },
  { g: 'karten', k: 'under', de: 'Karte unter den Stapel', en: 'Card under the stack', wde: 'Eine abgegebene Karte wandert unter ihren Stapel', wen: 'A returned card goes under its stack', play: () => SFX.under() },
  { g: 'karten', k: 'shuffle', de: 'Mischen', en: 'Shuffle', wde: 'Neue Partie, Stapel wird gemischt', wen: 'New game, a stack is shuffled', play: () => SFX.shuffle() },
  { g: 'karten', k: 'click', de: 'Knopf drücken', en: 'Press a button', wde: 'Knöpfe im Spiel', wen: 'Buttons in the game', play: () => SFX.click() },
  { g: 'karten', k: 'chat', de: 'Chatnachricht', en: 'Chat message', wde: 'Dein Gegner auf dem anderen Gerät schreibt', wen: 'Your opponent on the other device writes', play: () => SFX.chat() },
  { g: 'karten', k: 'open', de: 'Menü öffnen', en: 'Open a menu', wde: 'Menüs und Fenster', wen: 'Menus and windows', play: () => SFX.open() },
  { g: 'karten', k: 'close', de: 'Menü schließen', en: 'Close a menu', wde: 'Menüs und Fenster', wen: 'Menus and windows', play: () => SFX.close() },
  { g: 'karten', k: 'switchOn', de: 'Schalter an', en: 'Switch on', wde: 'Ton, Musik, Erweiterungen', wen: 'Sound, music, expansions', play: () => SFX.switchOn() },
  { g: 'karten', k: 'switchOff', de: 'Schalter aus', en: 'Switch off', wde: 'Ton, Musik, Erweiterungen', wen: 'Sound, music, expansions', play: () => SFX.switchOff() },
  { g: 'bauen', k: 'built', de: 'Straße bauen', en: 'Build a road', wde: 'Eine Straße wird gebaut', wen: 'A road is built', play: () => SFX.built('road', 0, true) },
  { g: 'bauen', k: 'built', de: 'Siedlung bauen', en: 'Build a settlement', wde: 'Eine Siedlung wird gegründet, mit Siegpunkt', wen: 'A settlement is founded, with a victory point', play: () => SFX.built('settlement', 0, true) },
  { g: 'bauen', k: 'city', de: 'Stadt bauen', en: 'Build a city', wde: 'Eine Siedlung wird zur Stadt oder Zitadelle', wen: 'A settlement becomes a city or citadel', play: () => SFX.city(true) },
  { g: 'bauen', k: 'built', de: 'Gebäude bauen', en: 'Build a building', wde: 'Ein grünes Gebäude wird ausgelegt', wen: 'A green building is laid out', play: () => SFX.built('house', 0, true) },
  { g: 'bauen', k: 'built', de: 'Steingebäude bauen', en: 'Build a stone building', wde: 'Rote Stadtgebäude, Burg, Mauer und Wachturm', wen: 'Red city buildings, castle, wall and watchtower', play: () => SFX.built('stonehouse', 0, true) },
  { g: 'bauen', k: 'built', de: 'Gebäude mit Siegpunkt', en: 'Building with a victory point', wde: 'Das Gebäude bringt Siegpunkte', wen: 'The building brings victory points', play: () => SFX.built('stonehouse', 1, true) },
  { g: 'bauen', k: 'built', de: 'Ritter anwerben', en: 'Recruit a knight', wde: 'Ritter, Heere und Kanonen', wen: 'Knights, armies and cannons', play: () => SFX.built('knight', 0, true) },
  { g: 'bauen', k: 'built', de: 'Schiff bauen', en: 'Build a ship', wde: 'Handelsflotten und andere Schiffe', wen: 'Trade fleets and other ships', play: () => SFX.built('ship', 0, true) },
  { g: 'bauen', k: 'built', de: 'Der Gegner baut', en: 'Your opponent builds', wde: 'Alle Bauklänge des Gegners sind leiser', wen: 'All building sounds of your opponent are softer', play: () => SFX.built('house', 0, false) },
  { g: 'bauen', k: 'pay', de: 'Rohstoffe bezahlen', en: 'Pay resources', wde: 'Beim Bauen, bevor die Karte liegt', wen: 'When building, before the card lies down', play: () => SFX.pay(3) },
  { g: 'bauen', k: 'prod', de: 'Holz erhalten', en: 'Receive wood', wde: 'Ertrag nach dem Würfeln', wen: 'Yield after the roll', play: () => SFX.prod(['holz']) },
  { g: 'bauen', k: 'prod', de: 'Lehm erhalten', en: 'Receive clay', wde: 'Ertrag nach dem Würfeln', wen: 'Yield after the roll', play: () => SFX.prod(['lehm']) },
  { g: 'bauen', k: 'prod', de: 'Schaf erhalten', en: 'Receive sheep', wde: 'Ertrag nach dem Würfeln', wen: 'Yield after the roll', play: () => SFX.prod(['wolle']) },
  { g: 'bauen', k: 'prod', de: 'Getreide erhalten', en: 'Receive grain', wde: 'Ertrag nach dem Würfeln', wen: 'Yield after the roll', play: () => SFX.prod(['getreide']) },
  { g: 'bauen', k: 'prod', de: 'Erz erhalten', en: 'Receive ore', wde: 'Ertrag nach dem Würfeln', wen: 'Yield after the roll', play: () => SFX.prod(['erz']) },
  { g: 'bauen', k: 'prod', de: 'Gold erhalten', en: 'Receive gold', wde: 'Ertrag nach dem Würfeln', wen: 'Yield after the roll', play: () => SFX.prod(['gold']) },
  { g: 'bauen', k: 'prod', de: 'Reicher Ertrag', en: 'Rich yield', wde: 'Mehrere Rohstoffe auf einmal', wen: 'Several resources at once', play: () => SFX.prod(['holz', 'lehm', 'wolle', 'getreide', 'erz', 'gold']) },
  { g: 'bauen', k: 'trade', de: 'Tauschen', en: 'Trade', wde: 'Rohstoffe werden getauscht', wen: 'Resources are traded', play: () => SFX.trade(['erz']) },
  { g: 'bauen', k: 'coin', de: 'Münzen', en: 'Coins', wde: 'Gold wird bezahlt, ohne dass Ware zurückkommt', wen: 'Gold is paid without goods in return', play: () => SFX.coin() },
  { g: 'bauen', k: 'point', de: 'Siegpunkt', en: 'Victory point', wde: 'Erkennungszeichen am Ende aller Klänge mit Siegpunkt', wen: 'Signature at the end of all sounds with a victory point', play: () => SFX.point() },
  { g: 'bauen', k: 'power', de: 'Rittermacht gewinnen', en: 'Gain knight power', wde: 'Das Ritterbanner kommt zu dir', wen: 'The Knight’s Banner comes to you', play: () => SFX.power('knight', true) },
  { g: 'bauen', k: 'power', de: 'Handelsmacht gewinnen', en: 'Gain trade power', wde: 'Die Handelsmacht kommt zu dir', wen: 'The Trade Power comes to you', play: () => SFX.power('trade', true) },
  { g: 'bauen', k: 'power', de: 'Macht verlieren', en: 'Lose power', wde: 'Eine der beiden Mächte geht an den Gegner oder verfällt', wen: 'One of the two powers goes to your opponent or lapses', play: () => SFX.power('trade', false) },
  { g: 'raub', k: 'robber', de: 'Räuber', en: 'Robbers', wde: 'Der Ereigniswürfel zeigt den Räuber', wen: 'The event die shows the robber', play: () => SFX.robber() },
  { g: 'raub', k: 'robbed', de: 'Rohstoffe geraubt', en: 'Resources robbed', wde: 'Räuber oder Barbaren nehmen Rohstoffe mit', wen: 'Robbers or barbarians take resources', play: () => SFX.robbed() },
  { g: 'raub', k: 'threat', de: 'Angriffskarte gespielt', en: 'Attack card played', wde: 'Eine Angriffskarte erscheint', wen: 'An attack card appears', play: () => SFX.threat() },
  { g: 'raub', k: 'attack', de: 'Angriff gelingt', en: 'Attack succeeds', wde: 'Eine Angriffskarte hat Erfolg', wen: 'An attack card succeeds', play: () => SFX.attack(true) },
  { g: 'raub', k: 'attack', de: 'Angriff abgewehrt', en: 'Attack repelled', wde: 'Eine Angriffskarte schlägt fehl', wen: 'An attack card fails', play: () => SFX.attack(false) },
  { g: 'raub', k: 'attack', de: 'Tjost', en: 'Joust', wde: 'Dein Ritter gewinnt den Tjost', wen: 'Your knight wins the joust', play: () => SFX.attack(true, 'a_tjost') },
  { g: 'raub', k: 'plague', de: 'Seuche trifft', en: 'Plague strikes', wde: 'Die Seuche nimmt Rohstoffe', wen: 'The plague takes resources', play: () => SFX.plague() },
  { g: 'raub', k: 'face', de: 'Turnier', en: 'Tournament', wde: 'Der Ereigniswürfel zeigt das Turnier', wen: 'The event die shows the tournament', play: () => SFX.face('turnier') },
  { g: 'raub', k: 'face', de: 'Handelsvorteil', en: 'Market Day', wde: 'Der Ereigniswürfel zeigt den Handelsvorteil', wen: 'The event die shows Market Day', play: () => SFX.face('handel') },
  { g: 'raub', k: 'face', de: 'Erfolgreiches Jahr', en: 'Good Year', wde: 'Der Ereigniswürfel zeigt das erfolgreiche Jahr', wen: 'The event die shows a good year', play: () => SFX.face('jahr') },
  ...Object.keys(EVENTS).map(k => ({ g: 'raub', k: 'event', get de() { return EVENTS[k].name; }, get en() { return EVENTS[k].name; }, wde: 'Ereigniskarte wird aufgedeckt', wen: 'Event card is revealed', play: () => SFX.event(k) })),
  { g: 'magie', k: 'magic', de: 'Zauberspruch', en: 'Spell', wde: 'Ein Zauberspruch wird gelegt oder gesprochen', wen: 'A spell is laid out or cast', play: () => SFX.magic('spell') },
  { g: 'magie', k: 'magic', de: 'Angriffszauber', en: 'Attack spell', wde: 'Hexe, Zauberhand, Wirbelsturm und andere', wen: 'Witch, By Magic’s Hand, Whirlwind and others', play: () => SFX.magic('curse') },
  { g: 'magie', k: 'magic', de: 'Zauberer kommt', en: 'Wizard arrives', wde: 'Ein Zauberer wird ausgelegt', wen: 'A wizard is laid out', play: () => SFX.magic('wizard') },
  { g: 'magie', k: 'magic', de: 'Drache', en: 'Dragon', wde: 'Ein Drache wird ausgelegt', wen: 'A dragon is laid out', play: () => SFX.magic('dragon') },
  { g: 'magie', k: 'magic', de: 'Gebäude der Zitadelle', en: 'Citadel building', wde: 'Ein violettes Gebäude wird ausgelegt', wen: 'A purple building is laid out', play: () => SFX.magic('violet') },
  { g: 'magie', k: 'attack', de: 'Zauberduell verloren', en: 'Wizards’ duel lost', wde: 'Dein Zauber verpufft', wen: 'Your spell fizzles out', play: () => SFX.attack(false, 'a_duell') },
  { g: 'magie', k: 'robbed', de: 'Wirbelsturm', en: 'Whirlwind', wde: 'Eine Landschaft verliert alle Rohstoffe', wen: 'A region loses all resources', play: () => SFX.robbed('wind') },
  { g: 'magie', k: 'robbed', de: 'Zauberküche explodiert', en: 'Magic Kitchen explodes', wde: 'Die Zauberküche würfelt eine 1', wen: 'The Magic Kitchen rolls a 1', play: () => SFX.robbed('kitchen') },
  { g: 'zug', k: 'turn', de: 'Du bist am Zug', en: 'Your turn', wde: 'Dein Zug beginnt', wen: 'Your turn begins', play: () => SFX.turn(true) },
  { g: 'zug', k: 'turn', de: 'Gegner am Zug', en: 'Opponent’s turn', wde: 'Der Zug des Gegners beginnt', wen: 'Your opponent’s turn begins', play: () => SFX.turn(false) },
  { g: 'zug', k: 'victory', de: 'Sieg', en: 'Victory', wde: 'Du gewinnst die Partie', wen: 'You win the game', play: () => SFX.victory() },
  { g: 'zug', k: 'defeat', de: 'Niederlage', en: 'Defeat', wde: 'Der Gegner gewinnt die Partie', wen: 'Your opponent wins the game', play: () => SFX.defeat() },
];
const SOUND_SKIP = ['set', 'toggle', 'unlock']; // Funktionen in SFX, die kein Klang sind
function soundItems() {
  const known = new Set(SOUND_LIST.map(x => x.k));
  return [...SOUND_LIST.filter(x => typeof SFX[x.k] === 'function'), ...Object.keys(SFX).filter(k => typeof SFX[k] === 'function' && !known.has(k) && !SOUND_SKIP.includes(k)).map(k => ({ g: 'mehr', k, de: k, en: k, wde: '', wen: '', play: () => SFX[k]() }))];
}
const WS = { open: false, tab: 'karten', last: {}, grp: 'cards', key: null, q: '', db: null, assets: null, ready: false, status: '', saveT: null, unsub: null, draft: null };
const WS_COL = 'karten';
// Bereiche der Werkstatt; wsGroups ordnet jede Gruppe über tab einem Bereich zu
const wsTabs = () => [['karten', tl('Karten', 'Cards')], ['feld', tl('Spielfeld', 'Board')], ['ruecken', tl('Kartenrücken', 'Card backs')], ['icons', tl('Icons', 'Icons')], ['sounds', tl('Sounds', 'Sounds')]];
const wsTabGroups = () => wsGroups().filter(g => g.tab === WS.tab);
const wsDocId = (grp, key) => `${grp}-${key}`;
function wsGroups() {
  const cards = Object.keys(CARDS);
  const by = f => cards.filter(k => f(CARDS[k]));
  return [
    { id: 'rs', tab: 'ruecken', grp: 'backs', title: tl('Kartenrücken der Stapel', 'Card backs of the stacks'), keys: Object.keys(BACKS) },
    { id: 'ir', tab: 'icons', grp: 'icons', title: tl('Icons: Rohstoffe', 'Icons: resources'), keys: iconKeys('r') },
    { id: 'iw', tab: 'icons', grp: 'icons', title: tl('Icons: Punkte und Werte', 'Icons: points and values'), keys: iconKeys('w') },
    { id: 'id', tab: 'icons', grp: 'icons', title: tl('Icons: Würfel und Bauten', 'Icons: dice and buildings'), keys: iconKeys('d') },
    { id: 'it', tab: 'icons', grp: 'icons', title: tl('Icons: Titelbildschirm', 'Icons: title screen'), keys: iconKeys('t') },
    { id: 'im', tab: 'icons', grp: 'icons', title: tl('Icons: Menü und Knöpfe', 'Icons: menu and buttons'), keys: iconKeys('m') },
    { id: 'ik', tab: 'icons', grp: 'icons', title: tl('Icons: Aktionen und Marken', 'Icons: actions and markers'), keys: iconKeys('k') },
    { id: 'g', tab: 'karten', grp: 'cards', title: tl('Gebäude (grün)', 'Buildings (green)'), keys: by(d => d.kind === 'building' && d.color === 'green') },
    { id: 'k', tab: 'karten', grp: 'cards', title: tl('Ritter', 'Knights'), keys: by(d => d.sub === 'knight') },
    { id: 'f', tab: 'karten', grp: 'cards', title: tl('Handelsflotten', 'Trade fleets'), keys: by(d => d.sub === 'fleet') },
    { id: 'r', tab: 'karten', grp: 'cards', title: tl('Stadtausbauten (rot)', 'City expansions (red)'), keys: by(d => d.color === 'red' && d.sub !== 'fleet') },
    { id: 'a', tab: 'karten', grp: 'cards', title: tl('Aktionskarten', 'Action cards'), keys: by(d => d.kind === 'action') },
    { id: 'z', tab: 'karten', grp: 'cards', title: tl('Zauberer & Drachen (lila)', 'Wizards & Dragons (purple)'), keys: by(d => d.set === 'zd' && d.kind !== 'action') },
    { id: 'o', tab: 'karten', grp: 'cards', title: tl('Weitere Karten', 'Other cards'), keys: by(d => !(d.set === 'zd' && d.kind !== 'action') && !(d.kind === 'building' && d.color === 'green') && d.sub !== 'knight' && d.sub !== 'fleet' && d.color !== 'red' && d.kind !== 'action') },
    { id: 'e', tab: 'karten', grp: 'events', title: tl('Ereigniskarten', 'Event cards'), keys: Object.keys(EVENTS) },
    { id: 'w', tab: 'feld', grp: 'faces', title: tl('Ereigniswürfel', 'Event dice'), keys: Object.keys(FACES).filter(k => k !== 'karte').concat(['karte']) },
    { id: 'l', tab: 'feld', grp: 'regions', title: tl('Landschaften', 'Regions'), keys: RK },
    { id: 'b', tab: 'feld', grp: 'pieces', title: tl('Straße, Siedlung, Stadt', 'Road, settlement, city'), keys: Object.keys(PIECES) },
  ];
}
function wsObj(grp, key) { return grp === 'icons' ? { name: ICONS[key].g === 'r' ? RES[key].n : tl(ICONS[key].de, ICONS[key].en), text: '' } : grp === 'backs' ? { name: tl(BACKS[key].de, BACKS[key].en), text: '' } : grp === 'cards' ? CARDS[key] : grp === 'events' ? EVENTS[key] : grp === 'faces' ? FACES[key] : grp === 'pieces' ? { name: pieceName(key), text: pieceText(key) } : { name: RES[key].reg, text: '' }; }
function wsHasText(grp) { return grp !== 'regions' && grp !== 'backs' && grp !== 'icons'; }
function wsHasGal(grp) { return grp === 'cards' || grp === 'events' || grp === 'regions' || grp === 'backs' || grp === 'icons'; } // Bildauswahl mit gallery
function wsHasImage(grp) { return grp === 'cards' || grp === 'events' || grp === 'regions' || grp === 'pieces' || grp === 'backs' || grp === 'icons'; }
function wsChanged(grp, key) { const o = OV[grp][key]; return !!(o && ((o.gallery ? o.gallery.some(x => x.own && x.id === o.image) : IMG_SLOTS.some(s => o[s])) || ['de', 'en'].some(l => o[l] && ((o[l].name || '').trim() || (o[l].text || '').trim() || (o[l].res || '').trim())))); }
// Bildauswahl je Karte: gallery = alle vorhandenen Bilder [{ id, n, own }], image = das im Spiel benutzte
function wsGal(o) { const g = (o && o.gallery) || []; return o && o.image && !g.some(x => x.id === o.image) ? [...g, { id: o.image, n: '', own: true }] : g; }
function wsNeighbour(step) {
  const q = WS.q.trim().toLowerCase(), hit = (g, k) => !q || wsObj(g, k).name.toLowerCase().includes(q) || k.includes(q);
  const all = wsTabGroups().flatMap(g => g.keys.filter(k => hit(g.grp, k)).map(k => ({ grp: g.grp, key: k })));
  if (!all.length) return null;
  const i = all.findIndex(x => x.grp === WS.grp && x.key === WS.key);
  return all[i < 0 ? 0 : (i + step + all.length) % all.length];
}
function wsGalHTML(grp, key) {
  const g = wsHasGal(grp) ? wsGal(WS.draft) : [];
  const pics = g.map((x, i) => { const on = x.id === WS.draft.image, n = x.own ? tl('Eigenes', 'Own') : (grp === 'backs' && backStyle(x.n)) || x.n || i + 1; return `<button class="wspic ${on ? 'on' : ''}" data-ws="useImg" data-id="${esc(x.id)}" aria-pressed="${on}" aria-label="${tl('Bild', 'Image')} ${esc(String(n))}" ${WS.db ? '' : 'disabled'}><img src="${esc(kBild(x.id))}" alt=""><b>${esc(String(n))}</b>${on ? `<i>✓ ${tl('im Spiel', 'in the game')}</i>` : ''}</button>`; }).join('');
  return `<div class="wsgal"><div class="wsgalhead"><button data-ws="step" data-i="-1">‹ ${grp === 'icons' ? tl('Voriges Icon', 'Previous icon') : tl('Vorige Karte', 'Previous card')}</button><h3>${esc(wsObj(grp, key).name)}${g.length > 1 ? `<small>${tl('Klicke oder tippe auf das Bild, das im Spiel erscheinen soll.', 'Click or tap the image that should appear in the game.')}</small>` : ''}</h3><button data-ws="step" data-i="1">${grp === 'icons' ? tl('Nächstes Icon', 'Next icon') : tl('Nächste Karte', 'Next card')} ›</button></div>${pics ? `<div class="wspics${grp === 'cards' ? '' : grp === 'backs' ? ' w23' : grp === 'icons' ? ' w11' : ' w54'}">${pics}</div>` : ''}${grp === 'backs' ? wsStylesHTML() : ''}</div>`;
}
// Kartenrücken: ein Stil für alle Stapel auf einmal
const wsBackOf = k => OV.backs[k] || {};
const wsStyleImg = (k, n) => { const x = (wsBackOf(k).gallery || []).find(y => !y.own && String(y.n) === String(n)); return x ? x.id : null; };
function wsStylesHTML() {
  const ks = Object.keys(BACKS), cur = k => (k === WS.key ? WS.draft.image : wsBackOf(k).image) || null;
  const btn = (n, name) => { const ids = ks.map(k => n ? wsStyleImg(k, n) : null); if (n && !ids.some(Boolean)) return ''; const on = ks.every((k, i) => cur(k) === ids[i]);
    return `<button class="wsstyle ${on ? 'on' : ''}" data-ws="backStyle" data-n="${n}" aria-pressed="${on}" ${WS.db && WS.loaded ? '' : 'disabled'}><span>${ks.map((k, i) => ids[i] ? `<i style="background:url('${esc(kBild(ids[i]))}') center/100% 100%"></i>` : `<i class="wsdrawn ${BACKS[k].cls}" style="background:${{ '': '#6e221c', blue: '#25487a', green: '#355a2a', openst: '#5a2a6a' }[BACKS[k].cls]}"></i>`).join('')}</span>${name}</button>`; };
  return `<div class="wsstyles"><h4>${tl('Ein Stil für alle Stapel', 'One style for all stacks')}</h4><div>${Object.keys(BACK_STYLES).map(n => btn(+n, backStyle(n))).join('')}${btn(0, tl('Einfaches Muster', 'Plain pattern'))}</div></div>`;
}
async function wsSetStyle(n) {
  await wsFlush();
  const at = new Date().toISOString(), jobs = [];
  for (const k of Object.keys(BACKS)) {
    const id = n ? wsStyleImg(k, n) : null, o = wsBackOf(k); if ((n && !id) || (o.image || null) === id) continue;
    // Ein eigenes Bild ohne Galerieeintrag bleibt wählbar
    const data = { ...o, grp: 'backs', key: k, image: id, gallery: wsGal(o), updatedAt: at };
    jobs.push(WS.db.collection(WS_COL).doc(wsDocId('backs', k)).set(data).then(() => { OV.backs[k] = data; }));
  }
  const bad = (await Promise.allSettled(jobs)).find(x => x.status === 'rejected');
  WS.status = bad ? tl('Speichern fehlgeschlagen: ', 'Saving failed: ') + (bad.reason && bad.reason.message || bad.reason) : tl('Gespeichert ✓', 'Saved ✓');
  applyBacks(); wsLoadDraft(); WS.keepEdit = true; wsRender(); WS.keepEdit = false;
}
// Icon in den Größen, in denen es im Spiel vorkommt
function wsIconViews(key) {
  applyIcon(key, WS.draft);
  const i = ico('i-' + key), view = (t, h) => `<section class="wsview"><h4>${t}</h4>${h}</section>`, g = ICONS[key].g;
  const chip = `<span class="rc">${i}2</span>`, bar = `<span class="chip">${i} 3</span>`, badge = c => `<div class="zst"><span class="${c}">${i}2</span></div>`;
  const cls = { flag: 'v', gauntlet: 's', helm: 't', mill: 'h', book: 'c' }[key], die = ['helm', 'mill', 'club', 'sun', 'quest'].includes(key);
  const btn = `<button type="button" tabindex="-1">${ico('i-' + key, 'inl')} ${esc(tl(ICONS[key].de, ICONS[key].en))}</button>`;
  const items = [g === 'm' || g === 'k' ? btn : g === 't' ? '' : chip, 'tmk'.includes(g) ? '' : bar, cls ? badge(cls) : '', die ? `<div class="wsdie"><div class="face">${i}</div></div>` : '', g === 't' ? `<span class="wsic32">${i}</span><span class="wsic48">${i}</span>` : ''];
  return `<div class="wsviews"><div>${view(tl('Echte Größe im Spiel', 'Actual size in the game'), `<div class="wsicons">${items.join('')}</div>`)}</div><div>${view(tl('Groß', 'Large'), `<div class="wsicbig">${i}</div>`)}</div></div>`;
}
function wsBackViews(key) {
  const b = BACKS[key], id = WS.draft.image, css = id ? backCss(kBild(id)).replace(/"/g, "'") : '', ic = id || !b.icon ? '' : ico(b.icon, 'ico');
  const thick = Array.from({ length: 6 }, (_, k) => `${k + 1}px ${k + 1}px 0 ${k % 2 ? '#c9a95a' : '#8a6a3c'}`).join(',');
  const view = (title, h) => `<section class="wsview"><h4>${title}</h4>${h}</section>`;
  const drawn = key === 'ereignis' && !id ? '<div class="wsback evback" style="position:relative;inset:auto;transform:none"></div>' : `<div class="wsback pstack ${b.cls}" style="${css || 'width:300px;height:450px'}">${ic}</div>`;
  const small = `<div class="wsbtable"><div class="pstack ${b.cls}" style="--thick:${thick};${css}">${ic}<span class="pcount">12</span></div>${key === 'ausbau' ? Array.from({ length: 2 }, () => `<span class="cback" style="${css}"></span>`).join('') : ''}</div>`;
  return `<div class="wsviews"><div>${view(key === 'ausbau' ? tl('Stapel und Hand des Gegners', 'Stack and opponent’s hand') : tl('Als Stapel auf dem Tisch', 'As a stack on the table'), small)}</div><div class="wspop">${view(key === 'ereignis' ? tl('Verdeckt, kurz vor dem Aufdecken', 'Face down, just before it is revealed') : tl('Groß', 'Large'), drawn)}</div></div>`;
}
function wsPropHTML(grp, key) {
  const reg = grp === 'regions', d = DEFAULTS[grp] && DEFAULTS[grp][key];
  const oc = (h, o) => `<div><h4>${h}</h4><p><b>${esc((o && o.name) || '')}</b></p>${reg && o && o.res ? `<p>${tl('Rohstoff: ', 'Resource: ')}${esc(o.res)}</p>` : ''}${!reg && o && o.text ? `<p>${esc(o.text)}</p>` : ''}</div>`;
  const orig = d ? `<div class="wsorig"><h4>${ico('i-m-rules', 'inl')} ${tl('Original', 'Original')}</h4><div class="wscols">${oc('Deutsch', d.de)}${oc('English', d.en)}</div></div>` : '';
  const opts = propOptions(grp, key); if (!opts.length) return orig;
  const col = (h, n, t, same) => `<div><h4>${h}</h4><p><b>${esc(n)}</b></p>${t ? `<p class="${same ? 'same' : ''}">${reg ? tl('Rohstoff: ', 'Resource: ') : ''}${same ? tl('Text wie Vorschlag 1', 'Text as in suggestion 1') : esc(t)}</p>` : ''}</div>`;
  const box = opts.map((p, i) => `<div class="wsopt"><div class="wsopthead"><b>${tl('Vorschlag', 'Suggestion')} ${i + 1}</b><button data-ws="useProp" data-i="${i}" ${WS.db ? '' : 'disabled'}>${tl('Übernehmen', 'Use')}</button></div><div class="wscols">${col('Deutsch', p[0], p[1], i > 0 && !reg)}${col('English', p[2], p[3], i > 0 && !reg)}</div></div>`).join('');
  return orig + `<div class="wsprop"><h4>${ico('i-scroll', 'inl')} ${tl('Vorschläge für eigene Namen', 'Suggestions for own names')}${reg ? '' : tl(' und Texte', ' and texts')}</h4>${box}<p class="hint">${tl('„Übernehmen“ trägt den Vorschlag in die Felder oben ein und speichert ihn. Du kannst danach alles frei ändern oder mit „Auf Standard zurücksetzen“ zum Original zurückkehren.', '“Use” fills the suggestion into the fields above and saves it. You can change everything afterwards or go back to the original with “Reset to default”.')}</p></div>`;
}
// Mitgelieferte Bilder und Texte (KDATEN); jeder Aufruf liefert frische Kopien
function wsBasis() {
  const f = { cards: {}, events: {}, faces: {}, regions: {}, pieces: {}, backs: {}, icons: {} };
  for (const v of KDATEN.karten) if (f[v.grp]) f[v.grp][v.key] = JSON.parse(JSON.stringify(v));
  return f;
}
async function wsConnect() {
  if (WS.ready) return;
  WS.ready = true; Object.assign(OV, wsBasis()); applyBacks(); applyIcons(); TERM_RES.de = TERM_RES.en = null; render();
  try { WS.db = window.claude && window.claude.use ? await window.claude.use('db') : null; } catch (e) { WS.db = null; }
  try { WS.assets = window.claude && window.claude.use ? await window.claude.use('assets') : null; } catch (e) { WS.assets = null; }
  if (!WS.db) { wsRender(); return; }
  try {
    WS.unsub = WS.db.collection(WS_COL).onSnapshot(snap => {
      const fresh = wsBasis();
      snap.docs.forEach(d => { const v = d.data(); if (v && fresh[v.grp] && v.key) fresh[v.grp][v.key] = v; });
      for (const g of Object.keys(fresh)) OV[g] = fresh[g];
      applyBacks(); applyIcons();
      TERM_RES.de = TERM_RES.en = null;
      if (!WS.loaded) { WS.loaded = true; if (WS.open && WS.key) wsLoadDraft(); }
      render(); wsRender(true);
    }, err => { WS.status = tl('Fehler beim Laden: ', 'Loading error: ') + (err && err.message || err); wsRender(true); });
  } catch (e) { WS.db = null; wsRender(); }
}
async function wsSetTab(t) {
  await wsFlush();
  if (WS.tab !== 'sounds') WS.last[WS.tab] = { grp: WS.grp, key: WS.key };
  WS.tab = t; WS.q = ''; WS.status = '';
  if (t !== 'sounds') { const g = wsTabGroups()[0]; Object.assign(WS, WS.last[t] || { grp: g.grp, key: g.keys[0] }); wsLoadDraft(); }
  wsRender();
}
function wsHeadHTML() {
  return `<div class="wshead"><h2>${tl('Werkstatt', 'Workshop')}</h2><span class="wsstatus" id="wsStatus">${esc(WS.status)}</span><button data-ws="close" class="primary">${tl('Schließen', 'Close')}</button></div>
  <nav class="wstabs" aria-label="${tl('Bereiche der Werkstatt', 'Workshop sections')}">${wsTabs().map(([id, n]) => `<button data-ws="tab" data-t="${id}" class="${WS.tab === id ? 'here' : ''}" aria-pressed="${WS.tab === id}">${n}</button>`).join('')}</nav>`;
}
function wsSoundsHTML() {
  const p = SFX.prefs, items = soundItems(), quiet = !p.on || p.sfx <= 0, pc = v => Math.round(v * 100);
  const row = x => `<button class="wssnd" data-ws="snd" data-i="${items.indexOf(x)}" ${quiet ? 'disabled' : ''}><i aria-hidden="true"></i><span><b>${esc(tl(x.de, x.en))}</b>${x.wde ? `<small>${esc(tl(x.wde, x.wen))}</small>` : ''}</span></button>`;
  return `<section class="wssounds"><p class="wssndhint">${tl('Tippe auf einen Klang, um ihn so zu hören wie im Spiel.', 'Tap a sound to hear it as it plays in the game.')}</p>
  ${quiet ? `<div class="wsquiet"><span>${p.on ? tl('Die Effekte stehen auf Lautstärke 0.', 'Effects volume is at 0.') : tl('Der Ton ist aus.', 'Sound is off.')}</span><button class="primary" data-ws="sndOn">${tl('Ton einschalten', 'Turn sound on')}</button></div>` : ''}
  <div class="wsvol"><label>${tl('Effekte', 'Effects')}<input type="range" min="0" max="100" value="${pc(p.sfx)}" data-snd="sfx"><span>${pc(p.sfx)}</span></label><label>${tl('Musik', 'Music')}<input type="range" min="0" max="100" value="${pc(p.music)}" data-snd="music"><span>${pc(p.music)}</span></label><button data-ws="musOn" aria-pressed="${p.musicOn}" ${p.on ? '' : 'disabled'}>${p.musicOn ? tl('Musik ausschalten', 'Turn music off') : tl('Musik anhören', 'Play music')}</button></div>
  ${Object.keys(SOUND_GROUPS).map(g => { const l = items.filter(x => x.g === g); return l.length ? `<h3>${tl(...SOUND_GROUPS[g])}</h3><div class="wssndgrid">${l.map(row).join('')}</div>` : ''; }).join('')}
  ${TOUCH ? `<p class="hint">${tl('Du hörst nichts? Schalte den Stummmodus des Geräts aus und stelle es lauter.', 'Hear nothing? Turn off the device’s silent mode and raise its volume.')}</p>` : ''}</section>`;
}
function wsOpen() { WS.open = true; if (!WS.key) { const g = wsGroups().find(x => x.id === 'g'); WS.grp = g.grp; WS.key = g.keys[0]; } wsLoadDraft(); wsRender(); }
function wsClose() { wsFlush(); WS.open = false; $('workshop').hidden = true; $('workshop').innerHTML = ''; }
function wsLoadDraft() {
  const o = OV[WS.grp][WS.key] || {};
  WS.draft = { de: { name: (o.de && o.de.name) || '', text: (o.de && o.de.text) || '', res: (o.de && o.de.res) || '' }, en: { name: (o.en && o.en.name) || '', text: (o.en && o.en.text) || '', res: (o.en && o.en.res) || '' }, ...Object.fromEntries(IMG_SLOTS.map(s => [s, o[s] || null])), gallery: o.gallery || null };
}
function wsDefault(grp, key, lang, field) { const d = DEFAULTS[grp][key]; return (d && d[lang] && d[lang][field]) || ''; }
// Vorschau: die drei Ansichten einer Karte, gezeichnet mit denselben Funktionen wie im Spiel
// Läuft fn mit einem leeren Probespiel statt der laufenden Partie; so geht die Werkstatt auch im Hauptmenü
function wsTrial(fn, over) {
  const real = S, sel = ui.sel, move = ui.move, mode = ui.mode, pl = idx => ({ idx, name: '', hand: [], cols: [] });
  S = { players: [pl(0), pl(1)], active: 0, turn: 0, phase: 'preview', dice: {}, prompts: [], open: [], stacks: [], discard: [], knight: null, mill: null, sets: (real && real.sets) || [], ...over };
  ui.sel = ui.move = ui.mode = null;
  const box = document.createElement('template');
  try { box.innerHTML = fn(); } finally { S = real; ui.sel = sel; ui.move = move; ui.mode = mode; }
  return box.content;
}
// Probefeld: ein kleines Fürstentum, in dem nur die gezeigte Karte liegt; variant wählt bei Straße, Siedlung und Stadt das Bild
function wsLaid(grp, key, variant) {
  const d = grp === 'cards' ? CARDS[key] : null, sites = {};
  const reg = (id, res) => ({ id, res, num: 3, amt: 1 }), res = grp === 'regions' ? key : d && RK.includes(d.landOn) ? d.landOn : 'holz';
  const side = i => ({ k: 'R', road: true, art_road: i, top: reg(i, res), bot: reg(i, res), sites: {} });
  const town = { k: 'S', id: variant || 0, art_settlement: variant || 0, art_city: variant || 0, level: key === 'city' || (d && (d.color === 'red' || d.kind === 'central')) ? 2 : 1, sites, metro: d && d.kind === 'central' ? { uid: -8, key } : null, citadel: d && (d.kind === 'citadel' || d.color === 'purple') ? { uid: -8, key: 'x_zit' } : null };
  const p = { idx: 0, name: '', hand: [], cols: [side(variant || 0), town, side(1)] };
  let want = '[data-zr]';
  if (grp === 'pieces') want = `[data-zp="${key}"]`;
  else if (d) {
    want = `[data-zk="${key}"]`;
    const c = { uid: -7, key }; // Startwerte wie beim Auslegen im Spiel
    if (d.wizard) c.mana = 2; if (d.hpMake) c.hpStore = 0; if (d.stash) c.stash = null; if (d.store) c.store = { res: d.store, amt: 0 }; if (d.goods) c.goods = 0; if (d.triumph) c.lvl = 0;
    if (d.foreign || d.roadX) c.guest = 1; // liegt beim Gegner
    if (d.roadX || d.ownRoad) p.cols[0].sites.rd = c; else if (d.kind === 'landx') p.cols[0].sites.mt = c; else if (!town.metro && d.kind !== 'citadel') sites.t1 = c;
  }
  const view = wsTrial(() => boardHTML(p, false));
  const el = view.querySelector(want); if (!el) return null;
  const pop = zoomHTML(el.dataset), cell = el.closest('.roadc') || el;
  const w = cell.matches('.region,.roadc') ? '--rw' : '--bw', h = cell.matches('.town,.roadc') ? '--mh' : '--rh';
  // Kennungen entfernen: Effekte und Popups des Spiels sollen die Vorschau nicht treffen
  for (const x of [cell, ...cell.querySelectorAll('*')]) for (const k of ['a', 'cuid', 'town', 'zk', 'zr', 'zp', 'zs']) delete x.dataset[k];
  return { pop, cell: `<div class="board wsboard" style="grid-template-columns:var(${w});grid-template-rows:var(${h})">${cell.outerHTML}</div>` };
}
// Kleine Karte aus der offenen Auslage (nur Karten, die im Spiel dort liegen)
function wsOpenTile(key) {
  const b = wsTrial(openCardsHTML, { open: [{ uid: -7, key }] }).querySelector('.odcard'); if (!b) return '';
  b.classList.remove('go'); b.querySelectorAll('small').forEach(x => x.remove());
  return `<div class="odcards"><div class="${b.className}">${b.innerHTML}</div></div>`;
}
function wsViews(grp, key) {
  if (grp === 'backs') return wsBackViews(key);
  if (grp === 'icons') return wsIconViews(key);
  const none = t => `<p class="wsnone">${t}</p>`;
  const view = (n, title, h, cls) => `<section class="wsview ${cls || ''}"><h4>${n ? `<span>${n}</span>` : ''}${title}</h4>${h}</section>`;
  if (grp === 'faces') { const f = FACES[key]; return view(0, tl('Ereigniswürfel', 'Event dice'), `<div class="card k-event"><div class="cat">${tl('Ereigniswürfel', 'Event dice')}</div><div class="nm">${esc(f.name)}</div><div class="pic">${ico(EV_ICON[EV_FACE[key]])}</div><div class="body"><div class="tx">${esc(f.text)}</div></div></div>`); }
  if (grp === 'events') return view(0, tl('Aufgedeckt im Spiel', 'Revealed in the game'), `<div class="evcard">${eventFront(key)}</div>`) + none(tl('Ereigniskarten kommen nicht auf die Hand und werden nicht ausgelegt. Sie erscheinen nur in dieser Ansicht.', 'Event cards never go to the hand and are not laid out. This is the only view they have.'));
  const d = grp === 'cards' ? CARDS[key] : null;
  let hand, laid, pop;
  if (d) {
    const open = Object.values(OPEN_KEYS).some(l => l.includes(key));
    hand = (d.kind === 'citadel' ? '' : cardFace({ uid: 0, key }, { act: 'none' })) + (open ? `<p class="wscap">${tl('In der offenen Auslage', 'In the open display')}</p>${wsOpenTile(key)}` : '');
  } else hand = none(grp === 'regions' ? tl('Landschaften kommen nicht auf die Hand.', 'Regions never go to the hand.') : tl('Kommt nicht auf die Hand, wird direkt gebaut.', 'Never in hand, it is built directly.'));
  if (d && d.kind === 'action') {
    laid = none(tl('Aktionskarten werden ausgespielt und nicht ausgelegt.', 'Action cards are played, not laid out.'));
    pop = actionFront(key);
  } else {
    const n = grp === 'pieces' ? Math.max(1, ovImages('pieces', key).length) : 1; // je Bildvariante ein Feld
    const all = Array.from({ length: n }, (_, i) => wsLaid(grp, key, i)).filter(Boolean);
    laid = `<div class="wslaid">${all.map(x => x.cell).join('')}</div>`; pop = all.length ? all[0].pop : '';
    if (d && d.kind === 'central') laid += `<p class="wscap">${tl('Liegt sichtbar auf der Stadt.', 'Lies visibly on the city.')}</p>`;
    if (d && d.kind === 'citadel') laid += `<p class="wscap">${tl('Liegt sichtbar auf der Siedlung.', 'Lies visibly on the settlement.')}</p>`;
  }
  return `<div class="wsviews"><div>${view(1, tl('Auf der Hand und in der Auswahl', 'In hand and when choosing'), hand)}${view(2, tl('Ausgelegt', 'Laid out'), laid)}</div>${view(3, d && d.kind === 'action' ? tl('Popup beim Ausspielen', 'Popup when played') : tl('Popup beim Darüberfahren', 'Popup on hover'), pop, 'wspop')}</div>`;
}
function wsPreview() {
  const grp = WS.grp, key = WS.key;
  // Vorschau mit dem aktuellen Entwurf: kurz in OV einsetzen
  const keep = OV[grp][key]; OV[grp][key] = { ...WS.draft };
  try { return wsViews(grp, key); } finally { if (keep) OV[grp][key] = keep; else delete OV[grp][key]; }
}
function wsFacts(grp, key) {
  if (grp !== 'cards') return '';
  const d = CARDS[key], f = [];
  if (d.cost) f.push(`${tl('Kosten', 'Cost')}: ${costChips(costOf(d.cost), d.stars)}`);
  if (d.sub === 'knight') f.push(`${tl('Stärke', 'Strength')} ${d.sp} · ${tl('Turnier', 'Tourney')} ${d.tp}`);
  if (d.vp) f.push(`${tl('Siegpunkte', 'Victory points')} ${d.vp}`);
  if (d.hp) f.push(`${tl('Handelspunkte', 'Trade points')} ${d.hp}`);
  f.push(`${tl('Anzahl im Spiel', 'Copies in the game')}: ${d.n}`);
  return `<div class="wsfacts">${f.map(x => `<span>${x}</span>`).join('')}</div><p class="hint">${tl('Spielwerte (Kosten, Punkte, Anzahl) gehören zu den Regeln und sind hier fest. Sag Claude im Chat Bescheid, wenn sich daran etwas ändern soll.', 'Game values (cost, points, copies) belong to the rules and are fixed here. Tell Claude in the chat if any of them should change.')}</p>`;
}
function wsRender(soft) {
  const el = $('workshop'); if (!WS.open) return;
  el.hidden = false;
  const focused = document.activeElement && el.contains(document.activeElement) && document.activeElement.matches('input,textarea');
  if (soft && focused) { wsSoft(); return; }
  if (WS.tab === 'sounds') { const o = el.querySelector('.wssounds'), top = o ? o.scrollTop : 0; el.innerHTML = wsHeadHTML() + wsSoundsHTML(); el.querySelector('.wssounds').scrollTop = top; return; }
  const groups = wsTabGroups(), q = TOUCH ? '' : WS.q.trim().toLowerCase(); // am iPad blendet wsFilter aus, damit das Suchfeld und die Tastatur stehen bleiben
  const list = groups.map(g => {
    const items = g.keys.filter(k => !q || wsObj(g.grp, k).name.toLowerCase().includes(q) || k.includes(q));
    if (!items.length) return '';
    return `<div class="wsgrp"><h4>${g.title}</h4>${items.map(k => `<button class="wsitem ${WS.grp === g.grp && WS.key === k ? 'cur' : ''}" data-ws="pick" data-g="${g.grp}" data-k="${k}">${ovImage(g.grp, k) ? `<img loading="lazy" decoding="async" src="${ovImage(g.grp, k)}" alt=""${g.grp === 'icons' ? ' data-ic' : ''}>` : '<span class="wsdot"></span>'}<span>${esc(wsObj(g.grp, k).name)}</span>${wsChanged(g.grp, k) ? `<span class="wsmod" title="${tl('Eigene Fassung', 'Customised')}">●</span>` : ''}</button>`).join('')}</div>`;
  }).join('');
  const grp = WS.grp, key = WS.key, dr = WS.draft;
  const field = (lang, f, label, area) => {
    const ph = wsDefault(grp, key, lang, f);
    return `<label class="wsl">${label}${area ? `<textarea data-wsf="${lang}.${f}" rows="4" placeholder="${esc(ph)}" ${WS.db ? '' : 'disabled'}>${esc(dr[lang][f])}</textarea>` : `<input data-wsf="${lang}.${f}" placeholder="${esc(ph)}" value="${esc(dr[lang][f])}" ${WS.db ? '' : 'disabled'}>`}</label>`;
  };
  const img = dr.image ? kBild(dr.image) : null;
  const oldList = el.querySelector('.wslist'), listTop = oldList ? oldList.scrollTop : null, oldEdit = el.querySelector('.wsedit'), editTop = oldEdit ? oldEdit.scrollTop : 0;
  el.innerHTML = `${wsHeadHTML()}
  ${WS.db ? '' : `<div class="wsnote">${tl('Die Werkstatt speichert in der Datenbank dieses Artifacts und funktioniert nur, wenn das Spiel in claude.ai geöffnet ist.', 'The workshop saves to this artifact’s database and only works when the game is open in claude.ai.')}</div>`}
  <div class="wsbody"><aside class="wslist"><input class="wssearch" data-ws="search" placeholder="${WS.tab === 'karten' ? tl('Karte suchen …', 'Search cards …') : tl('Suchen …', 'Search …')}" value="${esc(WS.q)}">${list}</aside>
  <section class="wsedit">
    ${wsGalHTML(grp, key)}
    <div class="wsprev" id="wsPrev">${wsPreview()}</div>
    <div class="wsform">
      <h3>${esc(wsObj(grp, key).name)} <small>(${grp}/${key})</small></h3>
      ${wsFacts(grp, key)}
      ${grp === 'icons' ? `<p class="hint">${tl('Oben wählst du das Icon oder lädst ein eigenes hoch. Es ändert sich überall im Spiel. Gespeichert wird automatisch.', 'Choose the icon above or upload your own. It changes everywhere in the game. Changes are saved automatically.')}</p>` : grp === 'backs' ? `<p class="hint">${tl('Oben wählst du die Rückseite für diesen Stapel oder einen Stil für alle. Du kannst die Stile frei mischen und eigene Bilder hochladen. Gespeichert wird automatisch.', 'Choose the back for this stack above, or one style for all. You can mix styles freely and upload your own images. Changes are saved automatically.')}</p>` : `<p class="hint">${tl('Leere Felder zeigen den Standardtext (grau). Gespeichert wird automatisch.', 'Empty fields show the default text (grey). Changes are saved automatically.')}</p>
      <div class="wscols"><div><h4>Deutsch</h4>${field('de', 'name', grp === 'regions' ? 'Landschaft' : 'Name')}${grp === 'regions' ? field('de', 'res', 'Rohstoff') : ''}${wsHasText(grp) ? field('de', 'text', 'Text', true) : ''}</div>
      <div><h4>English</h4>${field('en', 'name', grp === 'regions' ? 'Region' : 'Name')}${grp === 'regions' ? field('en', 'res', 'Resource') : ''}${wsHasText(grp) ? field('en', 'text', 'Text', true) : ''}</div></div>`}
      ${wsPropHTML(grp, key)}
      ${grp === 'pieces' ? wsPieceImgs() : wsHasImage(grp) ? `<h4>${tl('Bild', 'Image')}</h4><div class="wsimg">${img ? (wsHasGal(grp) ? '' : `<img src="${img}" alt="">`) : `<div class="wsnoimg">${grp === 'backs' ? tl('Einfaches Muster, kein Bild', 'Plain pattern, no image') : tl('Noch kein Bild', 'No image yet')}</div>`}
        <div class="wsimgbtns">${WS.assets ? `<label class="btnlike">${tl('Bild hochladen …', 'Upload image …')}<input type="file" accept="image/*" data-ws="upload" hidden></label>` : `<span class="hint">${tl('Bilder hochladen können nur Bearbeiter des Artifacts.', 'Only editors of the artifact can upload images.')}</span>`}${img && grp !== 'icons' ? `<button data-ws="noimg">${grp === 'backs' ? tl('Einfaches Muster verwenden', 'Use the plain pattern') : dr.gallery && dr.gallery.length > 1 ? tl('Ohne Bild spielen', 'Play without image') : tl('Bild entfernen', 'Remove image')}</button>` : ''}</div>
        <p class="hint">${grp === 'icons' ? tl('Quadratisches Bild mit durchsichtigem Hintergrund (PNG oder WebP), empfohlen 256 × 256 Pixel. Im Spiel ist es oft nur 15 bis 20 Pixel groß: ein einfaches Motiv mit kräftigem Umriss wirkt am besten.', 'Square image with a transparent background (PNG or WebP), recommended 256 × 256 pixels. In the game it is often only 15 to 20 pixels wide: a simple motif with a bold outline works best.') : grp === 'backs' ? tl('Format 2:3 (Hochformat), empfohlen 640 × 960 Pixel. Auf dem Tisch ist der Rücken nur etwa 60 Pixel breit: ein großes, einfaches Motiv in der Mitte wirkt am besten.', 'Format 2:3 (portrait), recommended 640 × 960 pixels. On the table the back is only about 60 pixels wide: one large, simple motif in the centre works best.') : grp === 'pieces' ? (key === 'road' ? tl('Die Straße zeigt ein eigenes Bild im Spielfeld bisher nicht – nur hier in der Werkstatt.', 'The road does not show its own image on the board yet – only here in the workshop.') : tl('Format 1:1 (quadratisch), empfohlen 800 × 800 Pixel. Das Bild füllt das ganze Siedlungs- bzw. Stadtfeld. Oben in der Mitte liegt der Name, unten links die Siegpunkte – dort nichts Wichtiges platzieren.', 'Format 1:1 (square), recommended 800 × 800 pixels. The image fills the whole settlement or city tile. The name sits top centre, the victory points bottom left – keep important details out of those spots.')) : grp === 'regions' ? tl('Format 5:4 (Querformat), empfohlen 1000 × 800 Pixel. Das Bild füllt die ganze Landschaftskarte. Oben links liegt die Würfelzahl, oben rechts der Name, unten in der Mitte die Vorratsfelder – dort nichts Wichtiges platzieren.', 'Format 5:4 (landscape), recommended 1000 × 800 pixels. The image fills the whole region card. The dice number sits top left, the name top right, the stock slots bottom centre – keep important details out of those spots.') : grp === 'events' ? tl('Format 5:4 (Querformat), empfohlen 1000 × 800 Pixel. Das Bild füllt den oberen Teil der Karte. Am unteren Rand liegt der Name – dort nichts Wichtiges platzieren.', 'Format 5:4 (landscape), recommended 1000 × 800 pixels. The image fills the upper part of the card. The name lies along the bottom edge – keep important details out of there.') : tl('Querformat, empfohlen 1152 × 640 Pixel. Dasselbe Bild erscheint auf der Hand, auf dem Spielfeld und im Popup. Das Popup zeigt nur die mittleren 800 Pixel – Gesicht und alles Wichtige dort platzieren. Auf dem Spielfeld liegen unten links die Werte.', 'Landscape, recommended 1152 × 640 pixels. The same image appears in hand, on the board and in the popup. The popup shows only the middle 800 pixels – place the face and everything important there. On the board the values sit bottom left.')}${grp === 'events' ? tl(' Hinweis: Die aufgedeckte Ereigniskarte im Spiel zeigt das Bild bisher noch nicht.', ' Note: the revealed event card in the game does not show the image yet.') : ''} ${grp === 'icons' ? '' : tl('Als JPG oder WebP, möglichst unter 300 KB (kein AVIF oder HEIC).', 'As JPG or WebP, ideally under 300 KB (no AVIF or HEIC).')}</p></div>` : ''}
      ${grp === 'backs' ? '' : `<div class="btnrow"><button data-ws="reset" ${WS.db ? '' : 'disabled'}>${tl('Auf Standard zurücksetzen', 'Reset to default')}</button></div>`}
    </div>
  </section></div>`;
  if (TOUCH) wsFilter();
  { const nl = el.querySelector('.wslist'); if (nl && listTop !== null) nl.scrollTop = listTop; if (nl && (listTop === null || WS.follow)) { const cur = nl.querySelector('.wsitem.cur'); if (cur) cur.scrollIntoView({ block: 'nearest' }); } const ne = el.querySelector('.wsedit'); if (ne && (WS.keepEdit || soft)) ne.scrollTop = editTop; }
}
function wsFilter() {
  const q = WS.q.trim().toLowerCase();
  document.querySelectorAll('#workshop .wsgrp').forEach(g => { let n = 0; g.querySelectorAll('.wsitem').forEach(b => { b.hidden = !(!q || wsObj(b.dataset.g, b.dataset.k).name.toLowerCase().includes(q) || b.dataset.k.includes(q)); if (!b.hidden) n++; }); g.hidden = !n; });
}
// iPad: Fotos (HEIC oder sehr groß) vor dem Hochladen in ein handliches JPEG umwandeln; am PC bleibt die Datei unverändert
async function wsShrink(file) {
  const icon = WS.grp === 'icons';
  if (icon ? file.size < 2e5 && /^image\/(png|webp|svg\+xml|jpeg|gif)$/.test(file.type) : !TOUCH || (file.size < 1.5e6 && /^image\/(jpeg|png|webp|gif|svg\+xml)$/.test(file.type))) return file;
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, (icon ? 256 : 1600) / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
    cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    return await new Promise(ok => cv.toBlob(b => ok(b || file), icon ? 'image/png' : 'image/jpeg', 0.88));
  } catch (e) { return file; } finally { URL.revokeObjectURL(url); }
}
function wsPieceImgs() {
  const dr = WS.draft, road = WS.key === 'road', cls = road ? 'r' : 's';
  const slot = (s, n) => { const id = dr[s], img = id ? kBild(id) : null;
    return `<div class="wsvar"><b>${tl('Variante', 'Variant')} ${n}</b>${img ? `<img src="${img}" alt="" class="${cls}">` : `<div class="wsnoimg ${cls}">${tl('Noch kein Bild', 'No image yet')}</div>`}<div class="wsimgbtns">${WS.assets ? `<label class="btnlike">${tl('Hochladen …', 'Upload …')}<input type="file" accept="image/*" data-ws="upload" data-slot="${s}" hidden></label>` : ''}${img ? `<button data-ws="noimg" data-slot="${s}">${tl('Entfernen', 'Remove')}</button>` : ''}</div></div>`; };
  // gefüllte Plätze und ein freier, mindestens drei
  const full = IMG_SLOTS.filter(s => dr[s]).length, last = IMG_SLOTS.reduce((m, s, i) => dr[s] ? i + 1 : m, 0), shown = Math.min(IMG_SLOTS.length, Math.max(3, last + 1));
  const hint = road
    ? tl('Format 5:4 (Querformat), empfohlen 1000 × 800 Pixel. Das Bild füllt das ganze Feld zwischen zwei Siedlungen. Der Weg läuft waagerecht hindurch: Er tritt am linken Rand ein und am rechten Rand aus, jeweils genau in der Bildmitte zwischen 44 % und 56 % der Höhe (bei 800 Pixel Höhe: Pixel 352 bis 448). Links und rechts liegen je etwa 3 % des Bildes unter den Nachbarfeldern.', 'Format 5:4 (landscape), recommended 1000 × 800 pixels. The image fills the whole tile between two settlements. The road runs straight across: it enters at the left edge and leaves at the right edge, both exactly in the middle between 44 % and 56 % of the height (at 800 pixels high: pixel 352 to 448). About 3 % of the image on each side lies under the neighbouring tiles.')
    : tl('Format 1:1, empfohlen 800 × 800 Pixel. Damit jede Variante zu jeder Straße passt, braucht das Bild links und rechts je eine Straßenmündung, die bis an den Rand reicht – genau in der Bildmitte zwischen 44 % und 56 % der Höhe (Pixel 352 bis 448). Die oberen 20 % gehören dem Namen, unten links liegen die Siegpunkte.', 'Format 1:1, recommended 800 × 800 pixels. So that every variant fits every road, the image needs a road mouth on the left and on the right that reaches the edge – exactly in the middle between 44 % and 56 % of the height (pixel 352 to 448). The top 20 % belongs to the name, the victory points sit bottom left.');
  return `<h4>${tl(`Bilder – ${full} von ${IMG_SLOTS.length} Varianten`, `Images – ${full} of ${IMG_SLOTS.length} variants`)}</h4><div class="wsvars">${IMG_SLOTS.slice(0, shown).map((s, i) => slot(s, i + 1)).join('')}</div><p class="hint">${hint} ${tl('Das Spiel verteilt die Varianten abwechselnd auf beide Fürstentümer; jedes Feld behält sein Bild bis zum Ende der Partie. JPG oder WebP, möglichst unter 300 KB.', 'The game spreads the variants across both principalities in turn; every tile keeps its image for the whole game. JPG or WebP, ideally under 300 KB.')}</p>${WS.assets ? '' : `<p class="hint">${tl('Bilder hochladen können nur Bearbeiter des Artifacts.', 'Only editors of the artifact can upload images.')}</p>`}`;
}
function wsSoft() { const pv = $('wsPrev'); if (pv) pv.innerHTML = wsPreview(); const st = $('wsStatus'); if (st) st.textContent = WS.status; }
function wsDocData() {
  const clean = o => ({ name: (o.name || '').trim(), text: (o.text || '').trim(), res: (o.res || '').trim() });
  return { grp: WS.grp, key: WS.key, de: clean(WS.draft.de), en: clean(WS.draft.en), ...Object.fromEntries(IMG_SLOTS.map(s => [s, WS.draft[s] || null])), ...(WS.draft.gallery ? { gallery: WS.draft.gallery } : {}), updatedAt: new Date().toISOString() };
}
function wsScheduleSave() { clearTimeout(WS.saveT); WS.status = tl('Ungespeichert …', 'Unsaved …'); wsSoft(); WS.saveT = setTimeout(wsFlush, 900); }
async function wsFlush() {
  if (!WS.saveT || !WS.db || !WS.loaded) return; clearTimeout(WS.saveT); WS.saveT = null;
  const data = wsDocData(), id = wsDocId(data.grp, data.key);
  const empty = !IMG_SLOTS.some(s => data[s]) && !data.gallery && !data.de.name && !data.de.text && !data.de.res && !data.en.name && !data.en.text && !data.en.res;
  try {
    if (empty && !KDATEN.karten.some(v => v.grp === data.grp && v.key === data.key)) await WS.db.collection(WS_COL).doc(id).delete(); else await WS.db.collection(WS_COL).doc(id).set(data);
    WS.status = tl('Gespeichert ✓', 'Saved ✓');
  } catch (e) { WS.status = tl('Speichern fehlgeschlagen: ', 'Saving failed: ') + (e && e.message || e); }
  wsSoft();
}
document.addEventListener('input', e => {
  if (!WS.open) return;
  const t = e.target;
  if (t.dataset && t.dataset.wsf) { const [lang, f] = t.dataset.wsf.split('.'); WS.draft[lang][f] = t.value; wsSoft(); wsScheduleSave(); }
  else if (t.dataset && t.dataset.ws === 'search') { WS.q = t.value; if (TOUCH) { wsFilter(); return; } const pos = t.selectionStart; wsRender(); const s2 = document.querySelector('.wssearch'); if (s2) { s2.focus(); s2.setSelectionRange(pos, pos); } }
});
document.addEventListener('change', async e => {
  const t = e.target; if (!WS.open || !t.dataset || t.dataset.ws !== 'upload' || !t.files || !t.files[0]) return;
  const file = t.files[0];
  if (!file.type.startsWith('image/')) { WS.status = tl('Bitte eine Bilddatei wählen.', 'Please choose an image file.'); wsSoft(); return; }
  WS.status = tl('Bild wird hochgeladen …', 'Uploading image …'); wsSoft();
  try { const r = await WS.assets.upload(await wsShrink(file)); if (wsHasGal(WS.grp)) WS.draft.gallery = [...wsGal(WS.draft), { id: r.id, n: '', own: true }]; WS.draft[IMG_SLOTS.includes(t.dataset.slot) ? t.dataset.slot : 'image'] = r.id; WS.saveT = 1; await wsFlush(); wsRender(); }
  catch (err) { WS.status = (err && err.message) || tl('Hochladen fehlgeschlagen.', 'Upload failed.'); wsSoft(); }
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-ws]'); if (!b || !WS.open) return;
  const a = b.dataset.ws;
  if (a === 'close') wsClose();
  else if (a === 'tab') { if (WS.tab !== b.dataset.t) await wsSetTab(b.dataset.t); }
  else if (a === 'snd') { const x = soundItems()[+b.dataset.i]; if (!x) return; x.play(); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }
  else if (a === 'sndOn') { if (!SFX.prefs.on) SFX.set('on', true); if (SFX.prefs.sfx <= 0) SFX.set('sfx', 0.8); SFX.unlock(); wsRender(); setPanel(); }
  else if (a === 'musOn') { SFX.set('musicOn', !SFX.prefs.musicOn); wsRender(); setPanel(); }
  else if (a === 'pick') { await wsFlush(); WS.grp = b.dataset.g; WS.key = b.dataset.k; WS.status = ''; wsLoadDraft(); wsRender(); }
  else if (a === 'step') { const x = wsNeighbour(+b.dataset.i); if (!x) return; await wsFlush(); WS.grp = x.grp; WS.key = x.key; WS.status = ''; wsLoadDraft(); WS.follow = true; wsRender(); WS.follow = false; }
  else if (a === 'useImg') { if (WS.draft.image === b.dataset.id) return; if (!WS.draft.gallery) WS.draft.gallery = wsGal(WS.draft); WS.draft.image = b.dataset.id; WS.saveT = 1; WS.keepEdit = true; wsRender(); await wsFlush(); WS.keepEdit = false; }
  else if (a === 'backStyle') await wsSetStyle(+b.dataset.n);
  else if (a === 'noimg') { WS.draft[IMG_SLOTS.includes(b.dataset.slot) ? b.dataset.slot : 'image'] = null; WS.saveT = 1; await wsFlush(); wsRender(); }
  else if (a === 'reset') { const gal = WS.draft.gallery, im = WS.draft.image; WS.draft = { de: { name: '', text: '', res: '' }, en: { name: '', text: '', res: '' }, ...Object.fromEntries(IMG_SLOTS.map(s => [s, null])), ...(gal ? { gallery: gal, image: WS.grp === 'icons' ? (gal.find(x => x.std) || {}).id || null : gal.some(x => x.own && x.id === im) ? gal[0].id : im } : {}) }; WS.saveT = 1; await wsFlush(); wsRender(); }
  else if (a === 'useProp') { const p = propOptions(WS.grp, WS.key)[+(b.dataset.i || 0)]; if (!p) return; const reg = WS.grp === 'regions';
    WS.draft.de.name = p[0]; WS.draft.en.name = p[2]; if (reg) { WS.draft.de.res = p[1]; WS.draft.en.res = p[3]; } else { WS.draft.de.text = p[1] || ''; WS.draft.en.text = p[3] || ''; }
    WS.saveT = 1; WS.keepEdit = true; await wsFlush(); wsRender(); WS.keepEdit = false; }
});

