// ---------- Effekte: Funken, Lichtblitz, Konfetti ----------
const JUICE = (() => {
  let cv = null, cx = null, parts = [], raf = null;
  function ensure() {
    if (cv) return;
    cv = document.createElement('canvas'); cv.id = 'juice'; document.body.appendChild(cv); cx = cv.getContext('2d');
    const fit = () => { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); };
    fit(); addEventListener('resize', fit);
  }
  function loop() {
    cx.clearRect(0, 0, innerWidth, innerHeight);
    const now = performance.now();
    parts = parts.filter(p => now - p.t0 < p.life);
    for (const p of parts) {
      const age = (now - p.t0) / p.life, dt = 1 / 60;
      if (p.kind === 'ring') { const r = p.r0 + (p.r1 - p.r0) * Math.sqrt(age); cx.globalAlpha = (1 - age) * 0.9; const g = cx.createRadialGradient(p.x, p.y, r * 0.2, p.x, p.y, r); g.addColorStop(0, 'rgba(255,240,180,.95)'); g.addColorStop(.6, 'rgba(255,200,80,.35)'); g.addColorStop(1, 'rgba(255,200,80,0)'); cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, r, 0, 7); cx.fill(); continue; }
      if (p.kind === 'text') { cx.globalAlpha = age < .15 ? age / .15 : 1 - (age - .15) / .85; cx.font = `800 ${p.size}px Cinzel, serif`; cx.textAlign = 'center'; cx.lineWidth = 5; cx.strokeStyle = 'rgba(60,30,5,.85)'; const y = p.y - 70 * Math.sqrt(age); cx.strokeText(p.text, p.x, y); cx.fillStyle = '#ffe38a'; cx.fillText(p.text, p.x, y); continue; }
      p.vy += p.g * dt; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      cx.globalAlpha = Math.max(0, 1 - age * age);
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.c;
      if (p.kind === 'spark') { cx.shadowColor = p.c; cx.shadowBlur = 8; cx.beginPath(); cx.arc(0, 0, p.s, 0, 7); cx.fill(); }
      else cx.fillRect(-p.s, -p.s * 0.5, p.s * 2, p.s);
      cx.restore();
    }
    cx.globalAlpha = 1;
    raf = parts.length ? requestAnimationFrame(loop) : null;
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const lite = () => SET.gfx === 'simple';
  function burst(x, y, o) {
    if (!SET.anim) return; ensure();
    const now = performance.now(), n = Math.round((o.n || 40) * (lite() ? 0.4 : 1)), cols = o.colors || ['#ffe38a', '#f0c64a', '#fff6d0', '#e0a020'];
    if (o.ring) parts.push({ kind: 'ring', x, y, r0: 10, r1: o.ring, t0: now, life: 700 });
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (o.power || 380) * (0.35 + Math.random() * 0.75);
      parts.push({ kind: Math.random() < (o.confetti ? 0.7 : 0.15) ? 'chip' : 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.lift || 120), g: o.confetti ? 520 : 700, drag: 0.985, s: 2 + Math.random() * (o.confetti ? 4 : 2.5), c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - .5) * 12, t0: now + Math.random() * 60, life: 900 + Math.random() * 700 });
    }
    if (o.text) parts.push({ kind: 'text', x, y: y - 10, text: o.text, size: o.size || 26, t0: now, life: 1500 });
    start();
  }
  function rain() {
    if (!SET.anim) return; ensure(); const now = performance.now(), n = lite() ? 70 : 180;
    const cols = ['#a3262a', '#2f5a8a', '#f0c64a', '#3d7a3a', '#fff6d0'];
    for (let i = 0; i < n; i++) parts.push({ kind: 'chip', x: Math.random() * innerWidth, y: -20 - Math.random() * 300, vx: (Math.random() - .5) * 120, vy: 80 + Math.random() * 160, g: 90, drag: 0.995, s: 3 + Math.random() * 4, c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - .5) * 8, t0: now + Math.random() * 1200, life: 3600 });
    start();
  }
  function center(el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function pop(el, big) { if (!SET.anim || !el) return; el.classList.remove('juicepop', 'juicepopbig'); void el.offsetWidth; el.classList.add(big ? 'juicepopbig' : 'juicepop'); }
  function shake(el) { if (!SET.anim || !el) return; el.classList.remove('juiceshake'); void el.offsetWidth; el.classList.add('juiceshake'); }
  return {
    city(owner, col) { const el = document.querySelector(`[data-town="${owner}-${col}"]`); if (!el) return; const [x, y] = center(el); pop(el, true); shake(el.closest('.area')); burst(x, y, { n: 70, power: 460, ring: 150, text: tl('+1 Siegpunkt', '+1 victory point'), size: 26 }); setTimeout(() => burst(x, y - 10, { n: 30, power: 260, lift: 200 }), 220); },
    vpCard(uid, vpN) { const el = document.querySelector(`[data-cuid="${uid}"]`); if (!el) return; const [x, y] = center(el); pop(el); burst(x, y, { n: 40, power: 320, ring: 90, text: tl(`+${vpN} Siegpunkt${vpN > 1 ? 'e' : ''}`, `+${vpN} victory point${vpN > 1 ? 's' : ''}`), size: 22 }); },
    build(uid) { const el = document.querySelector(`[data-cuid="${uid}"]`); if (!el) return; const [x, y] = center(el); pop(el); burst(x, y, { n: 14, power: 200, colors: ['#e8d6ae', '#c9a95a', '#fff6d0'] }); },
    token(idx) { const el = document.querySelectorAll('.tokpile')[idx]; if (!el) return; const [x, y] = center(el); pop(el); burst(x, y, { n: 45, power: 340, ring: 100, text: tl('+1 Siegpunkt', '+1 victory point'), size: 20 }); },
    win() { rain(); },
  };
})();

