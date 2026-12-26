// ---------- Einführung ----------
const TOUR = () => [
  ['#meArea', tl('Dein Fürstentum', 'Your principality'), tl(`Das ist dein Fürstentum. Ziel: Wer zuerst ${winVP()} Siegpunkte hat, gewinnt. Siedlungen zählen 1, Städte 2 Punkte.`, `This is your principality. Goal: the first to reach ${winVP()} victory points wins. Settlements count 1, cities 2.`)],
  ['#meArea .cell.region', tl('Landschaften', 'Regions'), tl('Jede Landschaft hat eine Würfelzahl. Wird sie gewürfelt, bekommt sie 1 Rohstoff – höchstens 3 liegen darauf.', 'Each region shows a number from 1 to 6. When that number is rolled, the region gets 1 resource – it holds at most 3.')],
  ['#meArea .reschips', tl('Deine Rohstoffe', 'Your resources'), tl('Hier siehst du, wie viel du von jedem Rohstoff hast. ' + (TOUCH ? 'Tippe darauf, dann siehst du Lagerplatz und Tauschkurs; noch ein Tipp schließt die Tabelle.' : 'Zeig mit der Maus darauf, dann siehst du Lagerplatz und Tauschkurs; ein Klick hält die Tabelle offen.'), 'Here you see how much of each resource you have and at what rate you can trade.')],
  ['#handArea', tl('Handkarten', 'Hand cards'), tl('Deine Ausbau- und Aktionskarten. Klicke eine Karte an, um sie zu bauen oder auszuspielen. Rote Karten brauchen eine Stadt.', 'Your expansion and action cards. Click a card to build or play it. Red cards need a city.')],
  ['.tray', tl('Würfeln', 'Rolling'), tl('Zu Beginn deines Zuges würfelst du. Erst gilt das Ereignis, dann bekommen beide Spieler Ertrag.', 'At the start of your turn you roll. First the event applies, then both players receive production.')],
  ['#side .box', tl('Dein Zug', 'Your turn'), tl('Hier würfelst du, baust Straßen, Siedlungen und Städte, tauschst und schließt den Zug ab.', 'Here you roll, build roads, settlements and cities, trade and finish your turn.')],
  ['.costbox', tl('Baukosten', 'Building costs'), tl('Was Straße, Siedlung und Stadt kosten – und was dir gerade noch fehlt.', 'What road, settlement and city cost – and what you are still missing.')],
  ['#piles', tl('Stapel', 'Stacks'), tl('Am Zugende füllst du deine Hand auf: oberste Karte ziehen oder für 2 Rohstoffe gezielt suchen.', 'At the end of your turn you refill your hand: draw the top card or pay 2 resources to search.')],
  ['.tokpile', tl('Ritterbanner und Handelsmacht', 'Knight’s Banner and Trade Power'), tl('Wer die stärksten Ritter hat, bekommt das Banner; wer mit einer Stadt die meisten Handelspunkte hat, die Handelsmacht. Je 1 Siegpunkt.', 'The strongest knights win the Banner; the most trade points (with a city) win the Trade Power. 1 victory point each.')],
  ['#oppArea', tl('Dein Gegner', 'Your opponent'), tl(`Oben liegt das Fürstentum deines Gegners. Rechts oben siehst du verdeckt seine Handkarten. Was er neu baut, leuchtet kurz auf.`, `Your opponent’s principality is at the top, with their hand cards face down at the top right. New things they build glow briefly.`)],
  ['#btnSet', tl('Einstellungen', 'Settings'), tl(`Ton, Grafik, Tipps und Tastenkürzel stellst du hier ein. Mit „Tipp“ (Taste ${keyLabel(SET.keymap.tip)}) schlägt dir der Computer einen Zug vor. Viel Spaß!`, `Sound, graphics, hints and shortcuts are set here. With “Hint” (key ${keyLabel(SET.keymap.tip)}) the computer suggests a move. Have fun!`)],
];
function tourStart() { ui.tour = 0; tourRender(); }
function tourEnd() { ui.tour = null; $('tour').hidden = true; $('tour').innerHTML = ''; try { localStorage.setItem('kronland-tut', 'done'); } catch (e) {} }
function tourRender() {
  const el = $('tour'); if (ui.tour === null || ui.tour === undefined) { el.hidden = true; return; }
  const steps = TOUR(), st = steps[ui.tour]; if (!st) { tourEnd(); return; }
  if (st[0] === '.costbox' && ui.fold.cost) { ui.fold.cost = false; render(); }
  const target = document.querySelector(st[0]); el.hidden = false;
  if (target) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  setTimeout(() => {
    const r = target ? target.getBoundingClientRect() : { left: innerWidth / 2 - 100, top: innerHeight / 2 - 50, width: 200, height: 100 };
    const pad = 8, bw = 360, below = r.bottom + 190 < innerHeight;
    const bx = Math.min(innerWidth - bw - 12, Math.max(12, r.left + r.width / 2 - bw / 2)), by = below ? r.bottom + pad + 10 : Math.max(12, r.top - pad - 180);
    el.innerHTML = `<div class="tourspot" style="left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px"></div>
      <div class="tourbox" style="left:${bx}px;top:${by}px;width:${bw}px"><div class="tourstep">${ui.tour + 1} / ${steps.length}</div><h3>${esc(st[1])}</h3><p>${esc(st[2])}</p>
      <div class="btnrow"><button data-a="tourPrev" ${ui.tour ? '' : 'disabled'}>${tl('Zurück', 'Back')}</button><button class="primary" data-a="tourNext">${ui.tour === steps.length - 1 ? tl('Los geht’s', 'Let’s go') : tl('Weiter', 'Next')}</button><button data-a="tourEnd">${tl('Beenden', 'Close')}</button></div></div>`;
  }, target ? 350 : 0);
}
function maybeStartTour() {
  if (!SET.tutorial || ui.tour !== null && ui.tour !== undefined || !ui.tutPending) return;
  if (!S || ui.setup || S.prompts.length || S.phase !== 'roll' || S.active !== humanIdx()) return;
  ui.tutPending = false; setTimeout(tourStart, 500);
}

