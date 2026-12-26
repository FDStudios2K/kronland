// ---------- Kartenzoom beim Überfahren ----------
let zoomHTML = null; // Inhalt des Popups zu einem Feld (dataset mit zk, zr oder zp); auch für die Kartenwerkstatt
{
  let zt = null, zcur = null, zpin = false; // zpin: per Klick angeheftet, bleibt bis zum Klick woandershin
  let zpinId = null, zoff = null; // Kennung der angehefteten bzw. gerade weggeklickten Karte (übersteht das Neuzeichnen)
  const ZSEL = '[data-zk],[data-zr],[data-zp]';
  const zid = el => { const a = el.closest('[id]') || document.body, d = el.dataset; return a.id + '|' + (d.cuid || d.uid || d.town || 'n' + [...a.querySelectorAll(ZSEL)].indexOf(el)); };
  const zbox = () => document.getElementById('cardzoom');
  const zhide = () => { clearTimeout(zt); zt = null; zcur = null; zpin = false; const z = zbox(); if (z) { z.classList.remove('on', 'pin'); z.innerHTML = ''; } };
  const zregion = v => { const [res, num, amt, pr, bk, rp] = v.split('|'); const n = +num, a = +amt, bks = bk ? bk.split(',').filter(k => CARDS[k]) : [], y = 1 << bks.length, bn = bks.map(k => esc(CARDS[k].name)).join(tl(' und ', ' and '));
    const yTxt = rp === '1' ? tl('bei dieser Augenzahl wird der Vorrat auf 3 aufgefüllt', 'this roll fills the stock up to 3') : y > 1 ? tl(`bei dieser Augenzahl gibt es <b>${y} Rohstoffe</b> (${y === 2 ? 'verdoppelt' : 'vervierfacht'} durch ${bn})`, `this roll yields <b>${y} resources</b> (${y === 2 ? 'doubled' : 'quadrupled'} by ${bn})`) : tl('bei dieser Augenzahl gibt es 1 Rohstoff', 'this roll yields 1 resource');
    return `<div class="zreg"><div class="zpic">${ovImage('regions', res) ? `<img src="${ovImage('regions', res)}" alt="">` : sceneSvg(res)}${dieSVG(n, 'zdie')}<div class="zname">${esc(RES[res].reg)}</div></div><div class="zbody">
      <div class="zrow"><b>${tl('Landschaft', 'Region')}</b> · ${tl('liefert', 'produces')} ${rIco(res)} ${esc(resN(res, 2))}</div>
      <div class="zrow">${tl('Ertragszahl', 'Production number')}: <b>${n}</b> – ${yTxt}${rp !== '1' && y > 1 ? tl(' – höchstens 3 im Vorrat', ' – at most 3 in stock') : ''}</div>
      <div class="zrow">${tl('Vorrat', 'Stock')}: <b>${a} / 3</b><span class="zslots">${[0, 1, 2].map(k => `<span class="slot ${k < a ? 'full' : ''}">${rIco(res)}</span>`).join('')}</span></div>
      ${pr === '1' ? `<div class="zrow" style="color:#2f6a2a;font-weight:700">${tl('Vor Räubern geschützt', 'Protected from robbers')} (${esc(CARDS.g_wehr.name)})</div>` : ''}</div></div>`; };
  const zcard = key => { const d = CARDS[key], img = ovImage('cards', key), set = cardSet(d);
    const req = d.color === 'red' ? tl('Stadt erforderlich', 'City required') : d.color === 'purple' && d.kind !== 'citadel' && !d.wizard ? tl('Zitadelle erforderlich', 'Citadel required') : '';
    const cost = d.cost || d.mk ? costChips(costOf(d.cost), d.stars, d.mk) : '';
    return `<div class="zreg zcard ${kcls(d)}"><div class="zpic">${img ? `<img src="${img}" alt="">` : `<div class="ztownph">${ico(artId(d))}</div>`}${badges(d).replace('class="kb"', 'class="zst"')}<div class="zname">${esc(d.name)}</div></div><div class="zbody">
      <div class="zrow"><b>${catLabel(d)}</b>${req ? `<span class="zreq">${req}</span>` : ''}${set ? `<span class="zset">${esc(setAb(set))}</span>` : ''}</div>
      ${cost ? `<div class="zrow">${tl('Kosten', 'Cost')}: ${cost}</div>` : ''}
      ${d.text ? `<div class="ztx ${d.sub === 'knight' ? 'fl' : ''}">${d.sub === 'knight' ? esc(d.text) : linkTerms(esc(d.text), d.name)}</div>` : ''}</div></div>`; };
  const zpiece = (k, img) => { const vpn = k === 'city' ? 2 : 1;
    return k === 'road' ? `<div class="zreg"><div class="zpic">${img ? `<img src="${img}" alt="">` : '<div class="zroadph"><div class="road"></div></div>'}<div class="zname">${esc(pieceName(k))}</div></div><div class="zbody"><div class="zrow">${tl('Kosten', 'Cost')}: ${costChips(COST.road)}</div><div class="zrow">${esc(pieceText(k))}</div></div></div>`
      : `<div class="zreg"><div class="zpic">${img ? `<img src="${img}" alt="">` : `<div class="ztownph">${ico(PIECES[k].icon)}</div>`}<div class="zname">${esc(pieceName(k))}</div><span class="zvp">${ico('i-flag')}${vpn}</span></div><div class="zbody"><div class="zrow">${tl('Kosten', 'Cost')}: ${costChips(COST[k])}</div><div class="zrow">${esc(pieceText(k))}</div></div></div>`; };
  zoomHTML = ds => ds.zr ? zregion(ds.zr) : ds.zp && PIECES[ds.zp] ? zpiece(ds.zp, pieceImg(ds.zp, +(ds.zs || 0))) : CARDS[ds.zk] ? zcard(ds.zk) : '';
  const zshow = el => { const z = zbox(), html = z && zoomHTML(el.dataset); if (!html) return; z.innerHTML = html;
    z.classList.add('on'); const r = el.getBoundingClientRect(), w = z.offsetWidth, h = z.offsetHeight;
    let x = r.right + 14; if (x + w > innerWidth - 8) x = r.left - w - 14; if (x < 8) x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    const y = Math.min(Math.max(8, r.top + r.height / 2 - h / 2), innerHeight - h - 8);
    z.style.left = x + 'px'; z.style.top = Math.max(8, y) + 'px'; };
  const zuntitle = el => [el, ...el.querySelectorAll('[title]')].forEach(x => { if (x.title) { x.dataset.t = x.title; x.removeAttribute('title'); } });
  document.addEventListener('mouseover', e => {
    if (zpin || TOUCH) return;
    const el = e.target.closest && e.target.closest(ZSEL);
    if (el === zcur) return; zhide(); if (!el) { zoff = null; return; }
    zuntitle(el);
    if (zoff) { if (zid(el) === zoff) { zcur = el; return; } zoff = null; }
    zcur = el; zt = setTimeout(() => { if (zcur === el && el.isConnected) { try { zshow(el); } catch (err) { console.warn('Kartenzoom', err); } } }, 220);
  });
  document.addEventListener('scroll', () => { if (!zpin) zhide(); }, true);
  document.addEventListener('pointerdown', e => {
    const t = e.target; if (t.closest && (t.closest('#cardzoom') || (zcur && t.closest(ZSEL) === zcur))) return;
    const el = zpin && t.closest && t.closest(ZSEL); if (el && zid(el) === zpinId) return;
    zhide();
  }, true);
  document.addEventListener('click', e => { // Klick auf eine Karte heftet ihr Popup an; Bauziele bauen wie bisher
    const t = e.target; if (!t.closest || t.closest('#cardzoom')) return;
    const el = t.closest(ZSEL); if (!el || el.closest('.target,.pile.pick')) { zhide(); return; }
    const id = zid(el); if (zpin && id === zpinId) { zhide(); zcur = el; zoff = id; return; } // zweiter Klick schließt
    zoff = null; clearTimeout(zt); zuntitle(el); zcur = el;
    try { zshow(el); } catch (err) { console.warn('Kartenzoom', err); return; }
    const z = zbox(); if (z && z.classList.contains('on')) { zpin = true; zpinId = id; z.classList.add('pin'); zuntitle(z); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') zhide(); }); document.addEventListener('zhide', zhide);
}

// ---------- Spielfeld mit gedrückter linker Maustaste verschieben ----------
{
  let drag = null;
  const skip = t => t.closest('button,input,select,textarea,a,label,[data-a],.hcard,.card,.target,.reschips,.pile,.odfan,.tray');
  document.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.pointerType === 'touch' || !e.target.closest) return;
    const tab = e.target.closest('main#game .tableau'); if (!tab || skip(e.target)) return;
    const bs = e.target.closest('.bscroll');
    if (bs && e.target === bs && e.clientY > bs.getBoundingClientRect().bottom - (bs.offsetHeight - bs.clientHeight) * boardZoom(bs)) return; // Griff an der Scrollleiste
    drag = { x: e.clientX, y: e.clientY, bs, sl: bs ? bs.scrollLeft : 0, tab, st: tab.scrollTop, wy: scrollY, moved: false };
  });
  addEventListener('pointermove', e => {
    if (!drag) return;
    if (!(e.buttons & 1)) { end(); return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    if (!drag.moved) { drag.moved = true; document.body.classList.add('panning'); }
    if (drag.bs && !drag.bs.isConnected) drag.bs = document.querySelector(`.bscroll[data-p="${drag.bs.dataset.p}"]`); // Spielfeld wurde währenddessen neu gezeichnet
    if (drag.bs) drag.bs.scrollLeft = drag.sl - dx / boardZoom(drag.bs);
    if (drag.tab.scrollHeight > drag.tab.clientHeight + 2) drag.tab.scrollTop = drag.st - dy; else scrollTo(scrollX, drag.wy - dy);
    e.preventDefault();
  });
  function end() {
    if (!drag) return; const moved = drag.moved; drag = null; document.body.classList.remove('panning');
    if (moved) { const kill = ev => { ev.stopPropagation(); ev.preventDefault(); }; addEventListener('click', kill, { capture: true, once: true }); setTimeout(() => removeEventListener('click', kill, true), 0); }
  }
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('.bscroll')) e.preventDefault(); }); // sonst zieht der Browser das Kartenbild statt das Spielfeld
}

// ---------- iPad: Antippen ersetzt das Darüberfahren ----------
if (TOUCH) {
  const tipEl = () => $('termtip'), hide = () => { tipEl().style.display = 'none'; };
  const place = (el, html) => { const z = tipEl(); z.innerHTML = html; z.style.display = 'block';
    const r = el.getBoundingClientRect(), w = z.offsetWidth, h = z.offsetHeight; let y = r.top - h - 10; if (y < 70) y = Math.min(r.bottom + 10, innerHeight - h - 8);
    z.style.left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8) + 'px'; z.style.top = Math.max(8, y) + 'px'; };
  const term = el => { const g = GLOSS()[+el.dataset.term]; if (g) place(el, `<b>${g[1]}</b>${g[2]}`); };
  const info = el => { const t = el.title || el.dataset.t; if (t) place(el, esc(t).replace(/\n/g, '<br>')); return !!t; };
  let down = null, lt = null, eat = 0;
  const HINT = '[title],[data-t]';
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return; hide(); clearTimeout(lt); eat = 0;
    const t = e.target; if (!t.closest) return; down = { x: e.clientX, y: e.clientY };
    const el = t.closest(HINT); if (!el || t.closest('input,textarea,select')) return;
    lt = setTimeout(() => { if (down && el.isConnected && info(el)) eat = Date.now() + 5000; }, 480); // lange drücken: Erklärung zeigen, nichts auslösen
  }, true);
  document.addEventListener('pointermove', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) { down = null; clearTimeout(lt); } }, true);
  document.addEventListener('pointercancel', () => { down = null; clearTimeout(lt); }, true);
  document.addEventListener('pointerup', () => { down = null; clearTimeout(lt); if (eat) eat = Date.now() + 400; }, true);
  document.addEventListener('contextmenu', e => { if (!e.target.closest || !e.target.closest('input,textarea')) e.preventDefault(); });
  addEventListener('click', e => {
    const t = e.target; if (!t.closest) return;
    if (eat && Date.now() < eat) { eat = 0; e.stopPropagation(); e.preventDefault(); return; }
    const w = t.closest('.term'); if (w) { e.stopPropagation(); e.preventDefault(); term(w); return; } // Begriff erklären, ohne die Karte zu spielen
    if (t.closest('#cardzoom')) { document.dispatchEvent(new Event('zhide')); return; }
    const op = t.closest('.oppile'), inFan = t.closest('.odfan');
    if (op && !inFan) ui.odOpen = !ui.odOpen; else if (!inFan) ui.odOpen = false;
    document.querySelectorAll('.oppile').forEach(x => x.classList.toggle('open', !!ui.odOpen));
    placeFan();
    if (!t.closest('button,a,input,select,textarea,label,[data-a],[data-ws],[data-zk],[data-zr],[data-zp]')) { const el = t.closest('[title],[data-t]'); if (el) info(el); }
  }, true);
  // Offene Auslage immer ganz ins sichtbare Spielfeld legen, möglichst über den Stapel
  const placeFan = () => { const f = document.querySelector('.oppile.open .odfan'); if (!f) return;
    const tb = f.closest('.tableau').getBoundingClientRect(), box = document.querySelector('#side .turnbox'), bt = box && getComputedStyle(box).position === 'sticky' ? box.getBoundingClientRect().top : innerHeight;
    const top = Math.max(tb.top, document.querySelector('header.top').offsetHeight) + 8, bottom = Math.min(innerHeight, bt, tb.bottom) - 8, left = Math.max(0, tb.left) + 8;
    f.style.maxWidth = tb.width - 16 + 'px'; f.style.maxHeight = Math.max(160, bottom - top) + 'px'; f.style.bottom = 'auto'; f.style.left = f.style.top = '0px';
    const o = f.getBoundingClientRect(), p = f.parentNode.getBoundingClientRect();
    const y = Math.max(top, Math.min(p.top - o.height - 8, bottom - o.height)), x = Math.max(left, Math.min(p.right - o.width, tb.right - o.width - 8));
    f.style.left = x - o.left + 'px'; f.style.top = y - o.top + 'px'; };
  new MutationObserver(placeFan).observe($('piles'), { childList: true });
  for (const x of document.body.children) x.addEventListener('click', () => {}); // iPadOS meldet Tipps auf einfache Flächen sonst nicht weiter
}

