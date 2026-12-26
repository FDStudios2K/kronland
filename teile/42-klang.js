// ---------- Klang: Soundeffekte und Hintergrundmusik (Web Audio, rein rechnerisch, ohne Dateien) ----------
const SFX = (() => {
  let ctx = null, master, sfxBus, musBus, revIn, musRevIn, noiseBuf = null;
  const P = { on: true, sfx: 0.8, music: 0.35, musicOn: false };
  try { const j = JSON.parse(localStorage.getItem('kronland-audio') || 'null'); if (j) Object.assign(P, j); } catch (e) {}
  const saveP = () => { try { localStorage.setItem('kronland-audio', JSON.stringify(P)); } catch (e) {} };
  const N = { D2: 73.42, A2: 110, Bb2: 116.54, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196, A3: 220, Bb3: 233.08, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880 };
  // Saal aus Holz und Stein: kurze Vorverzögerung, frühe Rückwürfe, dunkler werdender Nachhall
  function impulse(sec, decay) {
    const sr = ctx.sampleRate, len = Math.floor(sr * sec), pre = Math.floor(sr * 0.012), b = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let y = 0;
      for (let i = pre; i < len; i++) { const x = (i - pre) / (len - pre), k = 0.5 * Math.pow(1 - x, 2) + 0.05; y += k * (Math.random() * 2 - 1 - y); d[i] = y * Math.pow(1 - x, decay) * 1.5; }
      [[0.013, 0.5], [0.021, 0.4], [0.034, 0.3], [0.047, 0.22]].forEach(([s, v], k) => { d[Math.floor(sr * (s + ch * 0.0017 * (k + 1)))] += v * (k % 2 ? -1 : 1); });
    }
    return b;
  }
  function init() {
    if (ctx) return ctx;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    ctx = new C();
    master = ctx.createGain(); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
    const soft = ctx.createBiquadFilter(); soft.type = 'highshelf'; soft.frequency.value = 5500; soft.gain.value = -5; // nimmt allen Klängen die Schärfe
    master.connect(soft).connect(comp).connect(ctx.destination);
    sfxBus = ctx.createGain(); musBus = ctx.createGain(); sfxBus.connect(master); musBus.connect(master);
    const rev = ctx.createConvolver(); rev.buffer = impulse(2.4, 2.6); rev.connect(master); revIn = ctx.createGain(); musRevIn = ctx.createGain(); revIn.connect(rev); musRevIn.connect(rev);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    applyVol(); return ctx;
  }
  function applyVol() { if (!ctx) return; const t = ctx.currentTime, sv = P.on ? P.sfx : 0, mv = P.on && P.musicOn ? P.music * 0.6 : 0; sfxBus.gain.setTargetAtTime(sv, t, 0.05); revIn.gain.setTargetAtTime(sv, t, 0.05); musBus.gain.setTargetAtTime(mv, t, 0.3); musRevIn.gain.setTargetAtTime(mv, t, 0.3); }
  const ac = () => { const c = init(); if (c && c.state !== 'running' && c.state !== 'closed') c.resume().catch(() => {}); return c; }; // iPadOS meldet nach einem App-Wechsel „interrupted“
  // Ausgang mit Hallanteil
  function out(node, wet, bus) { const b = bus || sfxBus; node.connect(b); if (wet) { const s = ctx.createGain(); s.gain.value = wet; node.connect(s); s.connect(b === musBus ? musRevIn : revIn); } }
  function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  // Grundbausteine
  function hit(t, f, q, dur, vol, type, wet) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; const fl = ctx.createBiquadFilter(), g = ctx.createGain(); fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q; env(g, t, 0.003, vol, dur); s.connect(fl).connect(g); out(g, wet ?? 0.15); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05); }
  function sweep(t, f0, f1, dur, vol, wet) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; const fl = ctx.createBiquadFilter(), g = ctx.createGain(); fl.type = 'bandpass'; fl.Q.value = 1.4; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl).connect(g); out(g, wet ?? 0.12); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05); }
  function thump(t, f0, f1, dur, vol, wet) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, 0.004, vol, dur); o.connect(g); out(g, wet ?? 0.1); o.start(t); o.stop(t + dur + 0.05); }
  // ---------- Klangbasis: gemeinsame Bausteine für alle neuen Effekte ----------
  // Lautheit bei Regler 80 (LUFS, kurzzeitig): häufige Klänge −30 bis −24, Bauen und Würfeln −23 bis −19, große Momente −19 bis −15
  const rnd = (a, b) => a + Math.random() * (b - a), vary = (x, p = 0.03) => x * rnd(1 - p, 1 + p);
  // Ausgang mit Stereoplatz (−1 bis 1) und Hallanteil
  function put(node, wet, pan) { if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; node.connect(p); node = p; } out(node, wet ?? 0.2); }
  // Hüllkurve: Anschlag a, halten bis dur, dann ausklingen über rel
  function shape(g, t, a, peak, dur, rel) { g.setValueAtTime(0, t); g.linearRampToValueAtTime(peak, t + a); g.setTargetAtTime(peak * 0.8, t + a, 0.2); g.setTargetAtTime(0, t + Math.max(dur, a), rel / 4); }
  // Fell- oder Rahmentrommel: Grundton fällt weich, Obertöne des Fells, dumpfer Schlägel
  function drum(t, f, vol, { dur = 0.45, wet = 0.25, pan = 0, skin = 0.35 } = {}) {
    [[1, 1, 1], [1.59, 0.38, 0.55], [2.14, 0.2, 0.4]].forEach(([r, a, d]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f * r * 1.5, t); o.frequency.exponentialRampToValueAtTime(f * r, t + 0.05); env(g, t, 0.004, vol * a, dur * d); o.connect(g); put(g, wet, pan); o.start(t); o.stop(t + dur + 0.1); });
    air(t, 0.07, vol * skin, { type: 'lowpass', f0: 900, f1: 250, a: 0.002, wet, pan });
  }
  // Angeschlagener Körper: ratios [Frequenz, Anteil, Ausklang]; WOOD für Holz, GLOW für warme Glocke, GLASS für Magie, STEEL für Klingen
  const WOOD = [[1, 1, 0.13], [2.57, 0.4, 0.07], [4.3, 0.16, 0.04]], GLOW = [[0.5, 0.35, 2.2], [1, 1, 1.7], [1.2, 0.28, 1.1], [2, 0.32, 0.8], [2.98, 0.12, 0.4]],
    GLASS = [[1, 1, 1.1], [2.01, 0.25, 0.6], [3.9, 0.1, 0.25]], STEEL = [[1, 0.8, 0.5], [1.52, 0.6, 0.42], [2.31, 0.45, 0.3], [3.17, 0.22, 0.2]];
  function strike(t, f, vol, body, { len = 1, wet = 0.25, pan = 0, a = 0.003 } = {}) { body.forEach(([r, p, d]) => { if (f * r > 9000) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * r; env(g, t, a, vol * p, d * len); o.connect(g); put(g, wet, pan); o.start(t); o.stop(t + d * len + 0.1); }); }
  // Luft und Reibung: Rauschen mit wanderndem Filter und weichem Anfang
  function air(t, dur, vol, { f0 = 1200, f1 = f0, q = 0.7, type = 'bandpass', a = dur * 0.35, wet = 0.15, pan = 0 } = {}) {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0, t + a, Math.max(dur - a, 0.01) / 4);
    s.connect(fl).connect(g); put(g, wet, pan); s.start(t, Math.random()); s.stop(t + dur + 0.3);
  }
  // Warme Stimme (Chor, Horn, Streicher): zwei leicht verstimmte Töne, Filter öffnet und schließt sich, f1 für einen Tonrutsch
  function voice(t, f, dur, vol, { type = 'triangle', a = 0.06, rel = 0.35, cut = 900, open = 1.6, det = 6, f1 = 0, vib = 0, wet = 0.35, pan = 0 } = {}) {
    const fl = ctx.createBiquadFilter(), g = ctx.createGain(), end = t + Math.max(dur, a) + rel * 1.6; fl.type = 'lowpass'; fl.Q.value = 0.6;
    fl.frequency.setValueAtTime(cut * 0.5, t); fl.frequency.linearRampToValueAtTime(cut * open, t + a * 1.3); fl.frequency.setTargetAtTime(cut * 0.7, t + a * 1.3, 0.25); shape(g.gain, t, a, vol, dur, rel);
    let lg = null; if (vib) { const l = ctx.createOscillator(); lg = ctx.createGain(); l.frequency.value = vary(5, 0.1); lg.gain.value = f * vib; l.connect(lg); l.start(t); l.stop(end); }
    [-det, det].forEach(d => { const o = ctx.createOscillator(); o.type = type; o.detune.value = d; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); if (lg) lg.connect(o.frequency); o.connect(fl); o.start(t); o.stop(end); });
    fl.connect(g); put(g, wet, pan);
  }
  const pluckCache = {};
  function pluckBuf(f) {
    const key = Math.round(f * 10); if (pluckCache[key]) return pluckCache[key];
    const sr = ctx.sampleRate, len = Math.floor(sr * 2.2), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), n = Math.max(2, Math.round(sr / f));
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.8;
    for (let i = n; i < len; i++) d[i] = 0.5 * (d[i - n] + d[i - n + 1 < i ? i - n + 1 : i - n]) * 0.9965;
    return (pluckCache[key] = b);
  }
  function pluck(t, f, vol, bus, wet) { const s = ctx.createBufferSource(), g = ctx.createGain(), fl = ctx.createBiquadFilter(); s.buffer = pluckBuf(f); fl.type = 'lowpass'; fl.frequency.value = 3200; g.gain.value = vol; s.connect(fl).connect(g); out(g, wet ?? 0.3, bus); s.start(t); s.stop(t + 2.2); }
  function brass(t, f, dur, vol, bus, wet) {
    const g = ctx.createGain(), fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 2;
    fl.frequency.setValueAtTime(300, t); fl.frequency.linearRampToValueAtTime(2400, t + 0.06); fl.frequency.linearRampToValueAtTime(1300, t + Math.min(dur, 0.4));
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.04); g.gain.setValueAtTime(vol * 0.85, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.2; lg.gain.value = f * 0.006; lfo.connect(lg);
    [0, 4].forEach(det => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; lg.connect(o.frequency); o.connect(fl); o.start(t); o.stop(t + dur + 0.3); });
    lfo.start(t); lfo.stop(t + dur + 0.3); fl.connect(g); out(g, wet ?? 0.35, bus);
  }
  function bell(t, f, dur, vol, wet) { [[1, 1], [2.76, 0.5], [5.4, 0.25], [8.93, 0.12]].forEach(([r, a]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * r; env(g, t, 0.005, vol * a, dur / r ** 0.4); o.connect(g); out(g, wet ?? 0.5); o.start(t); o.stop(t + dur + 0.1); }); }
  function metal(t, base, vol, wet) { [1, 1.47, 2.09, 2.76, 3.37].forEach((r, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = base * r * (1 + (Math.random() - 0.5) * 0.01); env(g, t, 0.002, vol / (i + 1.5), 0.25 + 0.15 / (i + 1)); o.connect(g); out(g, wet ?? 0.25); o.start(t); o.stop(t + 0.6); }); }
  function flute(t, f, dur, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 2600;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 4.8; lg.gain.value = f * 0.008; lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.08); g.gain.setValueAtTime(vol * 0.9, t + dur * 0.75); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(fl).connect(g); out(g, 0.45, musBus); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }
  function drone(t, f, dur, vol) { const g = ctx.createGain(), fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 500; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.6); g.gain.setValueAtTime(vol, t + dur - 0.6); g.gain.linearRampToValueAtTime(0.0001, t + dur); [f, f * 1.5].forEach(x => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = x; o.connect(fl); o.start(t); o.stop(t + dur + 0.05); }); fl.connect(g); out(g, 0.3, musBus); }
  // ---------- Motive für Ereignisse, Kampf und Magie ----------
  // Eigene Lautstärke je Klang: Direktton und Hall laufen für die Dauer des Aufbaus über einen eigenen Regler
  const level = (k, fn) => play(t => { const a = sfxBus, b = revIn, x = ctx.createGain(), y = ctx.createGain(); x.gain.value = y.gain.value = k ?? 1; x.connect(a); y.connect(b); sfxBus = x; revIn = y; try { fn(t); } finally { sfxBus = a; revIn = b; } });
  const LV = {"robber": 0.83, "robbed": 1.02, "robbed_wind": 0.92, "robbed_kitchen": 0.74, "face_turnier": 0.57, "face_handel": 1.03, "face_jahr": 0.61, "attack_true": 0.69, "attack_false": 0.78, "threat": 0.89, "plague": 0.88, "magic_spell": 0.69, "magic_wizard": 0.74, "magic_curse": 0.6, "magic_dragon": 0.78, "magic_violet": 0.86, "e_fehde": 0.74, "e_probe": 0.6, "e_bau": 1.1, "e_pest": 0.62, "e_scheuer": 0.67, "e_wissen": 0.7, "e_pluender": 0.64, "e_bettel": 1.11, "e_nachbar": 0.85, "e_kirchfest": 0.92, "e_aberg": 0.84, "e_barbar": 0.59, "e_fahrt": 1.03, "e_aufstand": 0.65, "e_gturnier": 0.83, "e_see": 1.04, "e_gold": 0.76, "e_unruhe": 0.55, "e_komet": 0.76, "e_einhorn": 0.69, "e_wende": 0.61}; // gemessen und auf gleiche Lautheit abgestimmt
  // Gedämpft gezupfte Saite: hallt nicht nach, so reiben sich tiefe Nachbartöne nicht
  function pizz(t, f, vol, dur, pan) { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = pluckBuf(f); fl.type = 'lowpass'; fl.frequency.value = 1500; env(g, t, 0.004, vol, dur); s.connect(fl).connect(g); put(g, 0.25, pan); s.start(t); s.stop(t + dur + 0.1); }
  // Art einer Zauberkarte, null bei allen anderen
  function magicKind(key) { const d = typeof CARDS !== 'undefined' && CARDS[key]; if (!d) return typeof key === 'string' && !/^[a-z]_/.test(key) ? key : null; return d.set !== 'zd' && d.color !== 'purple' ? null : d.sub === 'dragon' ? 'dragon' : d.wizard ? 'wizard' : d.zdAttack ? 'curse' : d.kind === 'book' || d.kind === 'action' ? 'spell' : 'violet'; }
  const horn = (t, f, dur, vol, o) => voice(t, f, dur, vol, { type: 'sawtooth', a: 0.035, rel: 0.25, cut: 750, open: 1.9, det: 4, ...o }); // gedämpftes Horn
  const choir = (t, fs, dur, vol) => fs.forEach((f, i) => voice(t, f, dur, vol, { a: 0.22, rel: 0.9, cut: 700, det: 9, vib: 0.004, wet: 0.6, pan: (i - (fs.length - 1) / 2) * 0.5 }));
  const clash = (t, vol, pan) => { strike(t, vary(910), vol, STEEL, { wet: 0.35, pan }); air(t, 0.05, vol * 1.1, { f0: 3200, a: 0.002, pan }); };
  const hooves = (t, n, vol) => { for (let i = 0; i < n; i++) [[0, 175], [0.075, 205], [0.16, 150]].forEach(([d, f]) => { const x = t + i * 0.3 + d; strike(x, vary(f, 0.06), vol, WOOD, { pan: -0.4 + i * 0.4 }); drum(x, vary(f * 0.55), vol * 0.7, { dur: 0.1 }); }); };
  const gust = (t, dur, vol) => { air(t, dur, vol, { f0: 280, f1: 900, q: 1.6, a: dur * 0.45, wet: 0.35, pan: -0.4 }); air(t + dur * 0.2, dur, vol * 0.6, { f0: 750, f1: 330, q: 1.8, a: dur * 0.35, wet: 0.35, pan: 0.4 }); };
  const waves = (t, vol) => [[0, -0.4], [0.75, 0.4]].forEach(([d, pan]) => air(t + d, 1.2, vol, { f0: 380, f1: 1100, q: 0.5, a: 0.55, wet: 0.3, pan }));
  const lute = (t, notes, step, vol) => notes.forEach((f, i) => pluck(t + i * step, f, vol * rnd(0.9, 1.1), null, 0.35));
  const zap = t => { voice(t, N.D4, 0.32, 0.12, { f1: N.D3, a: 0.02, cut: 1100, vib: 0.02, wet: 0.5 }); [880, 830.6, 622.3, 440].forEach((f, i) => strike(t + i * 0.055, f, 0.1, GLASS, { wet: 0.5, pan: 0.5 - i * 0.3, len: 0.8 })); drum(t + 0.24, 65, 0.7, { dur: 0.7, wet: 0.45 }); air(t + 0.22, 0.5, 0.2, { type: 'lowpass', f0: 1400, f1: 200, a: 0.02, wet: 0.4 }); };
  const fizzle = t => { [N.E5, N.D5, N.A4].forEach((f, i) => strike(t + i * 0.08, f, 0.1, GLASS, { len: 0.4, wet: 0.4 })); air(t + 0.2, 0.45, 0.16, { f0: 2600, f1: 600, a: 0.05 }); pluck(t + 0.3, N.D3, 0.3); };
  // Drache: tiefes Grollen mit rauem Atem, dazu ein Flügelschlag; kein Kreischen
  const growl = t => {
    [0, 0.26].forEach((d, i) => { air(t + d, 0.24, 0.4, { type: 'lowpass', f0: 500, f1: 180, a: 0.1, pan: i ? 0.35 : -0.35 }); drum(t + d + 0.08, 60, 0.35, { dur: 0.25 }); });
    const s = t + 0.5, o = ctx.createOscillator(), am = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(70, s); o.frequency.linearRampToValueAtTime(118, s + 0.25); o.frequency.exponentialRampToValueAtTime(52, s + 1.1);
    l.type = 'triangle'; l.frequency.setValueAtTime(31, s); l.frequency.linearRampToValueAtTime(19, s + 1.1); am.gain.value = 0.6; lg.gain.value = 0.4; l.connect(lg).connect(am.gain);
    fl.type = 'lowpass'; fl.Q.value = 1.5; fl.frequency.setValueAtTime(260, s); fl.frequency.linearRampToValueAtTime(950, s + 0.28); fl.frequency.exponentialRampToValueAtTime(200, s + 1.1); shape(g.gain, s, 0.12, 0.42, 0.65, 0.6);
    o.connect(am).connect(fl).connect(g); put(g, 0.4); o.start(s); l.start(s); o.stop(s + 1.7); l.stop(s + 1.7);
    air(s, 0.95, 0.3, { f0: 380, f1: 800, q: 0.8, a: 0.25, wet: 0.4 }); drum(s + 0.02, 52, 0.5, { dur: 0.8, wet: 0.4 });
  };
  const EVENT_SND = {
    e_fehde: t => { [0, 0.3, 0.45].forEach((d, i) => { drum(t + d, 82, 0.4, { dur: 0.35, skin: 0.8 }); strike(t + d, 245, 0.16, WOOD); }); clash(t + 0.62, 0.15, -0.4); clash(t + 0.8, 0.12, 0.4); drum(t + 0.8, 62, 0.65, { dur: 0.7 }); voice(t + 0.1, N.D3, 0.8, 0.08, { cut: 500, f1: N.C3 }); },
    e_probe: t => { [N.D3, N.F3].forEach(f => voice(t, f, 0.55, 0.08, { cut: 600, a: 0.12 })); drum(t + 0.1, 78, 0.45); drum(t + 0.55, 70, 0.6, { dur: 0.6 }); clash(t + 0.56, 0.09, 0.2); pluck(t + 0.55, N.A2, 0.45); },
    e_bau: t => { [[0, 290], [0.15, 330], [0.3, 390]].forEach(([d, f]) => { strike(t + d, f, 0.32, WOOD); drum(t + d, 120, 0.25, { dur: 0.15 }); }); lute(t + 0.45, [N.D4, N.F4, N.A4], 0.09, 0.32); },
    e_pest: t => { strike(t, N.D3, 0.26, GLOW, { wet: 0.55 }); strike(t, N.D4, 0.14, GLOW, { wet: 0.55 }); gust(t + 0.1, 1.1, 0.13); strike(t + 0.7, N.A2, 0.34, GLOW, { wet: 0.55 }); choir(t + 0.3, [N.D3, N.F3], 0.8, 0.04); },
    e_scheuer: t => { air(t, 0.7, 0.09, { f0: 2200, f1: 3400, a: 0.3 }); lute(t, [N.D3, N.A3, N.D4, N.F4, N.A4, N.D5], 0.085, 0.34); drum(t + 0.51, 98, 0.35); strike(t + 0.51, 220, 0.2, WOOD); },
    e_wissen: t => { air(t, 0.22, 0.12, { f0: 1500, f1: 2800 }); [N.D4, N.A4, N.E5].forEach((f, i) => strike(t + 0.15 + i * 0.13, f, 0.16, GLOW, { len: 0.7, wet: 0.45 })); pluck(t + 0.15, N.D3, 0.35); },
    e_pluender: t => { hooves(t, 2, 0.26); drum(t + 0.6, 64, 0.75, { dur: 0.7, wet: 0.4 }); pizz(t + 0.6, 103.83, 0.75, 0.6); clash(t + 0.62, 0.08, 0.3); },
    e_bettel: t => { choir(t, [N.D3, N.A3], 0.75, 0.085); strike(t + 0.35, 420, 0.16, WOOD); strike(t + 0.5, N.A4, 0.09, GLASS, { len: 0.7 }); },
    e_nachbar: t => { [0, 0.13].forEach(d => { strike(t + d, 260, 0.26, WOOD); drum(t + d, 125, 0.18, { dur: 0.12 }); }); lute(t + 0.32, [N.F4, N.A4, N.G4, N.A4], 0.11, 0.32); pluck(t + 0.32, N.D3, 0.32); },
    e_kirchfest: t => { [N.D4, N.A3, N.Fs4, N.D4].forEach((f, i) => strike(t + i * 0.2, f, 0.2, GLOW, { len: 0.8, wet: 0.5, pan: i % 2 ? 0.35 : -0.35 })); choir(t + 0.1, [N.D3, N.A3, N.Fs4], 0.8, 0.045); },
    e_aberg: t => { gust(t, 1, 0.14); voice(t + 0.05, N.D4, 0.8, 0.075, { f1: 277.18, vib: 0.012, wet: 0.6 }); [622.25, 587.33, 415.3].forEach((f, i) => strike(t + 0.25 + i * 0.17, f, 0.08, GLASS, { wet: 0.6, pan: 0.4 - i * 0.4 })); drum(t + 0.75, 65, 0.4, { dur: 0.7 }); },
    e_barbar: t => { [0, 0.2, 0.4, 0.5, 0.6].forEach((d, i) => drum(t + d, i === 4 ? 66 : 88, i === 4 ? 0.5 : 0.3, { dur: i === 4 ? 0.6 : 0.28, wet: 0.35, skin: 0.8 })); horn(t + 0.61, N.A3, 0.55, 0.1, { a: 0.09, rel: 0.5 }); horn(t + 0.6, N.D3, 0.55, 0.15, { a: 0.09, rel: 0.5 }); horn(t + 0.62, N.A2, 0.55, 0.1, { a: 0.09, rel: 0.5 }); },
    e_fahrt: t => { waves(t, 0.17); strike(t + 0.15, N.A4, 0.12, GLOW, { len: 0.5 }); strike(t + 0.35, N.A4, 0.09, GLOW, { len: 0.5 }); lute(t + 0.5, [N.D4, N.F4, N.A4, N.D5], 0.09, 0.32); },
    e_aufstand: t => { [0, 0.24, 0.48].forEach((d, i) => { drum(t + d, 88, 0.5, { skin: 0.7, dur: 0.3, pan: -0.3 + i * 0.3 }); strike(t + d + 0.02, vary(240), 0.2, WOOD, { pan: 0.3 - i * 0.3 }); }); [N.D3, N.E3, N.F3].forEach((f, i) => voice(t + i * 0.24, f, 0.12, 0.13, { cut: 650, rel: 0.2 })); drum(t + 0.72, 62, 0.6, { dur: 0.6 }); },
    e_gturnier: t => { hooves(t, 3, 0.2); [[0.1, N.D4, 0.1], [0.27, N.D4, 0.08], [0.4, N.A4, 0.4]].forEach(([d, f, l]) => { horn(t + d, f, l, 0.1); horn(t + d, f / 2, l, 0.06); }); drum(t + 0.9, 80, 0.45); },
    e_see: t => { waves(t, 0.2); choir(t + 0.2, [N.D3, N.A3, N.E4], 0.7, 0.045); pluck(t + 0.45, N.A4, 0.24); pluck(t + 0.75, N.D5, 0.2); },
    e_gold: t => { [N.D5, N.A5, N.Fs4 * 2, N.D5 * 2].forEach((f, i) => { strike(t + i * 0.07, f, 0.1, GLASS, { len: 0.6, pan: -0.45 + i * 0.3 }); strike(t + i * 0.07 + 0.02, vary(1900), 0.025, STEEL, { len: 0.4 }); }); [N.D3, N.A3, N.Fs4].forEach((f, i) => pluck(t + 0.28 + i * 0.02, f, 0.34)); drum(t + 0.28, 98, 0.3); },
    e_unruhe: t => { air(t, 1.1, 0.35, { type: 'lowpass', f0: 180, f1: 420, a: 0.6 }); [0, 0.17, 0.31, 0.43, 0.53].forEach((d, i) => drum(t + d, 80 + i * 2, 0.22 + i * 0.06, { dur: 0.25, pan: i % 2 ? 0.3 : -0.3 })); drum(t + 0.68, 60, 0.7, { dur: 0.7 }); pluck(t + 0.68, N.A2, 0.45); },
    e_komet: t => { voice(t, N.A5, 0.6, 0.12, { f1: N.A3, a: 0.15, cut: 1800, rel: 0.1, wet: 0.5, pan: 0.4 }); air(t, 0.65, 0.3, { f0: 2800, f1: 350, q: 1.1, a: 0.5, wet: 0.35, pan: 0.2 }); drum(t + 0.64, 58, 0.6, { dur: 0.8, wet: 0.5, skin: 1 }); air(t + 0.64, 0.8, 0.6, { type: 'lowpass', f0: 1500, f1: 120, a: 0.01, wet: 0.4 }); },
    e_einhorn: t => { [N.D5, N.A4, N.E5, N.D5, N.A5, N.E5 * 2].forEach((f, i) => strike(t + i * 0.1, f, 0.11, GLASS, { wet: 0.55, pan: Math.sin(i * 1.7) * 0.6 })); choir(t, [N.D3, N.A3, N.E4], 0.8, 0.045); lute(t, [N.D3, N.A3], 0.3, 0.26); },
    e_wende: t => { strike(t, N.D3, 0.34, GLOW, { wet: 0.5, len: 1.1 }); [N.A3, N.D4, N.A4].forEach((f, i) => pluck(t + 0.2 + i * 0.14, f, 0.26)); air(t, 0.9, 0.08, { f0: 500, f1: 1600, a: 0.6 }); },
  };
  const play = fn => { if (!P.on || P.sfx <= 0) return; const c = ac(); if (!c) return; try { fn(c.currentTime + 0.02); } catch (e) { console.warn('Klangfehler', e); } };
  // ---------- Karten, Würfel, Knöpfe: berechnete Klänge (Papier, Holz, Laute) ----------
  // Jeder Klang wird als kurzes Stück Tonspur aus Anschlägen (schwingendes Holz) und Reibung (Papier) berechnet, in
  // mehreren Fassungen. Beim Abspielen wechseln Fassung, Tonhöhe und Lautstärke leicht, damit nichts nach Automat klingt.
  const FOLEY = (() => {
    const R = (a, b) => a + Math.random() * (b - a);
    const buf = (sr, sec) => { const d = new Float32Array(Math.ceil(sr * sec)); d.sr = sr; return d; };
    // Anschlag: Teiltöne [Frequenz, Stärke, Ausklang in s], weich angeregt
    function modes(d, t, list, vol, soft = 0.0006) {
      const sr = d.sr, i0 = Math.round(t * sr), tune = R(.97, 1.03);
      for (const [f, a, dec] of list) {
        const w = 2 * Math.PI * f * tune * R(.985, 1.015) / sr, k = Math.exp(-1 / (dec * sr)), n = Math.min(d.length - i0, Math.ceil(dec * 7 * sr)), at = Math.max(1, soft * sr);
        let e = vol * a * R(.85, 1.15);
        for (let i = 0; i < n; i++, e *= k) d[i0 + i] += e * Math.min(1, i / at) * Math.sin(w * i);
      }
    }
    // Rauschen durch einen Bandfilter mit wandernder Mitte: f(x) und g(x) über den Verlauf x = 0..1; grain macht Papier rau
    function noise(d, t, dur, f, g, q = 1, grain = 0, lp = 5200) {
      const sr = d.sr, i0 = Math.round(t * sr), n = Math.min(d.length - i0, Math.round(dur * sr)), kl = 1 - Math.exp(-2 * Math.PI * lp / sr);
      let a = 0, b = 0, r = 1, rt = 1, y1 = 0, y2 = 0;
      for (let i = 0; i < n; i++) {
        const x = i / n; if (grain && Math.random() < 900 / sr) rt = 1 - grain * Math.random(); r += (rt - r) * .02;
        const F = 2 * Math.sin(Math.PI * Math.min(f(x), sr / 7) / sr), h = (Math.random() * 2 - 1) - a - b / q; b += F * h; a += F * b;
        y1 += kl * (b - y1); y2 += kl * (y1 - y2); d[i0 + i] += y2 * g(x) * r;
      }
    }
    const TABLE = [[118, .4, .045], [196, .8, .04], [318, .6, .03], [505, .34, .019], [830, .16, .011]];
    const bow = (x, p = .4) => x < p ? Math.sin(Math.PI / 2 * x / p) ** 2 : Math.cos(Math.PI / 2 * (x - p) / (1 - p)) ** 2;
    // Karte trifft auf: kurzer Papierschlag, darunter der Holztisch
    function slap(d, t, vol, wood = 1) {
      noise(d, t, .05, x => 2300 - 1200 * x, x => vol * 2.6 * Math.min(1, x * 30) * Math.exp(-7 * x), .8, 0, 4200);
      modes(d, t, TABLE, vol * .5 * wood, .0012);
    }
    // Karte gleitet: Tonhöhe der Reibung folgt der Geschwindigkeit
    const slide = (d, t, dur, vol, lo, hi, p) => noise(d, t, dur, x => lo + (hi - lo) * bow(x, p), x => vol * bow(x, p), 1.1, .65, 4600);
    function riffle(d, t, dur, n, vol) {
      for (let i = 0; i < n; i++) {
        const x = i / (n - 1), tt = t + dur * (x + .1 * Math.sin(2 * Math.PI * x)) + R(-.0015, .0015), v = vol * (.45 + .55 * Math.sin(Math.PI * (.15 + .75 * x))) * R(.75, 1.1);
        noise(d, Math.max(0, tt), .016, () => 1500 + 900 * x, y => v * 1.5 * Math.min(1, y * 12) * Math.exp(-5 * y), 1.3, 0, 4200);
        modes(d, Math.max(0, tt), [[430 + 170 * x, .3, .007], [980 + 260 * x, .2, .005]], v * .6, .0008);
      }
    }
    // Laute: gezupfte Saite mit weichem Anschlag
    function lute(d, t, f, vol, dec) {
      const sr = d.sr, i0 = Math.round(t * sr), n = sr / f - .61, N = Math.floor(n), fr = n - N, line = new Float32Array(N + 1), g = Math.pow(.001, 1 / (f * dec)); let lp = 0, m = 0;
      for (let k = 0; k < 2; k++) for (let i = 0; i <= N; i++) { if (!k) line[i] = Math.random() * 2 - 1; lp += .3 * (line[i] - lp); line[i] = lp; }
      for (const v of line) m += v / (N + 1); let pk = 0; for (let i = 0; i <= N; i++) { line[i] -= m; pk = Math.max(pk, Math.abs(line[i])); }
      let p = 0, y = 0;
      for (let i = i0; i < d.length; i++) { const q = (p + 1) % (N + 1), v = line[p] * fr + line[q] * (1 - fr); y += .62 * (v - y); d[i] += vol / pk * line[p] * Math.min(1, (i - i0) / (sr * .002)); line[p] = y * g; p = q; }
    }
    function die(d, t, v, low) { // Holzwürfel auf Holztisch
      const f = R(.9, 1.12);
      modes(d, t, [[1180 * f, .62, .012], [1890 * f, .44, .009], [2850 * f, .15, .005]], v, .0004);
      modes(d, t, TABLE, v * low, .0008);
      noise(d, t, .012, () => 1700, x => v * .35 * Math.exp(-5 * x), .8, 0, 4000);
    }
    // Rezepte: [Länge in s, Lautstärke (Spitze), Anzahl Fassungen, Bau]
    const REC = {
      draw: [.34, .3, 5, d => { slide(d, 0, .21, .8, 700, 1700, .62); slap(d, .195, .5, .55); }],
      place: [.42, .66, 5, d => { slide(d, 0, .1, .35, 700, 1700, .8); slap(d, .09, 1, 1.25); slap(d, .09 + R(.026, .034), .3, .4); }],
      under: [.42, .3, 4, d => { slide(d, 0, .26, .8, 600, 1800, .3); slap(d, .25, .4, .9); }],
      pick: [.12, .17, 5, d => { slide(d, 0, .055, .6, 900, 2100, .5); modes(d, .04, [[620, .4, .009], [1240, .2, .006]], .5, .001); }],
      lift: [.3, .24, 4, d => { modes(d, .012, [[540, .4, .01], [1150, .25, .006]], .5, .001); slide(d, 0, .27, .7, 500, 1500, .45); }],
      land: [.3, .46, 4, d => { slap(d, 0, 1, 1.1); slap(d, R(.022, .03), .28, .3); }],
      shuffle: [1.25, .36, 3, d => { riffle(d, .17, .26, 24, .8); riffle(d, .66, .27, 26, .9); slap(d, 1.02, .55, .8); slap(d, 1.12, .8, 1.2); }],
      dice: [.85, .55, 7, d => {
        for (let i = 0; i < 3; i++) die(d, i * .028 + R(0, .01), .3 * R(.7, 1), .15);
        let t = .1; for (const [gap, v] of [[.1, .85], [.082, .7], [.066, .56], [.052, .44], [.04, .34]]) { die(d, t + R(-.006, .006), v, .6); die(d, t + R(.012, .03), v * .55, .4); t += gap; }
        die(d, .475, .9, 1.1); die(d, .475 + R(.03, .045), .5, .8); die(d, .56 + R(0, .012), .16, .5);
      }],
      turnMine: [1.5, .23, 3, d => { modes(d, 0, [[98, .8, .09], [147, .5, .07], [240, .2, .03]], .35, .003); lute(d, .01, 146.83, .5, 1.5); lute(d, .055, 220, .5, 1.4); lute(d, .1, 293.66, .6, 1.3); lute(d, .24, 440, .5, 1.1); fade(d, .5); }],
      turnOther: [.8, .16, 3, d => { modes(d, 0, [[98, .8, .08], [147, .4, .06]], .3, .003); lute(d, .01, 220, .4, .7); lute(d, .1, 146.83, .5, .8); fade(d, .4); }],
      click: [.09, .27, 5, d => { modes(d, 0, [[390, .5, .014], [760, .45, .01], [1420, .16, .006]], .8, .0009); }],
      switchOn: [.16, .18, 3, d => { modes(d, 0, [[440, .5, .013], [900, .3, .008]], .5, .0009); modes(d, .055, [[587, .6, .02], [1175, .3, .012]], .8, .0009); }],
      switchOff: [.16, .18, 3, d => { modes(d, 0, [[587, .5, .013], [1175, .3, .008]], .6, .0009); modes(d, .055, [[392, .6, .02], [784, .3, .012]], .8, .0009); }],
      open: [.26, .2, 4, d => { modes(d, 0, [[390, .4, .013], [760, .3, .009]], .6, .0009); slide(d, .005, .2, .55, 600, 1900, .6); }],
      close: [.24, .2, 4, d => { slide(d, 0, .13, .5, 600, 1700, .3); modes(d, .115, [[196, .5, .03], [330, .5, .02], [640, .25, .01]], .9, .0012); }],
    };
    function fade(d, sec) { const n = Math.floor(sec * d.sr); for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; }
    // Berechnet eine Fassung und bringt sie auf die festgelegte Spitze
    function render(name, sr) {
      const [sec, peak, , fn] = REC[name], d = buf(sr, sec); fn(d); fade(d, .02);
      let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= peak / (m || 1);
      return d;
    }
    return { render, REC };
  })();
  // Klang aus FOLEY abspielen: Fassungen wechseln sich ab, gleiche Klänge kurz hintereinander folgen versetzt und leiser
  const foleyBuf = {}, foleyLast = {}; let foleyWarm = false;
  function foleyMake(name) {
    const d = FOLEY.render(name, ctx.sampleRate), b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.getChannelData(0).set(d);
    (foleyBuf[name] = foleyBuf[name] || { list: [], i: 0 }).list.push(b);
  }
  function foley(name, t, vol = 1, wet = 0.06) {
    if (!foleyBuf[name]) foleyMake(name);
    const p = foleyBuf[name], l = foleyLast[name]; let v = vol;
    if (l !== undefined && t < l + 0.07) { if (l > t + 0.2) return; t = l + 0.07; v *= 0.7; }
    foleyLast[name] = t; p.i = (p.i + 1) % p.list.length;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = p.list[p.i]; s.playbackRate.value = name.startsWith('turn') ? 1 : 0.97 + Math.random() * 0.06; g.gain.value = v * (0.88 + Math.random() * 0.2);
    s.connect(g); out(g, wet); s.start(t);
  }
  // Alle Fassungen nach dem ersten Klick nach und nach im Leerlauf berechnen
  function foleyPrepare() {
    if (foleyWarm || !ctx) return; foleyWarm = true;
    const todo = Object.keys(FOLEY.REC).flatMap(n => Array(FOLEY.REC[n][2] - (foleyBuf[n] ? foleyBuf[n].list.length : 0)).fill(n));
    const next = () => { const n = todo.shift(); if (!n) return; try { foleyMake(n); } catch (e) { console.warn('Klangfehler', e); return; } setTimeout(next, 25); };
    setTimeout(next, 200);
  }
  // ---------- Hintergrundmusik: ruhige Laute in D-dorisch ----------
  const BAR = 4 * 60 / 72; // 72 Schläge pro Minute
  const PROG = [['D3', 'A3', 'D4', 'F4'], ['C3', 'G3', 'C4', 'E4'], ['D3', 'A3', 'D4', 'F4'], ['A2', 'E3', 'A3', 'C4'], ['Bb2', 'F3', 'Bb3', 'D4'], ['C3', 'G3', 'C4', 'E4'], ['D3', 'A3', 'D4', 'F4'], ['A2', 'E3', 'A3', 'C4']];
  const PAT = [0, 1, 2, 3, 2, 1, 2, 1];
  const MEL = ['D4', 'E4', 'F4', 'G4', 'A4', 'C5', 'D5', 'E5', 'F5'];
  let musT = 0, musBar = 0, musTimer = null, melPos = 4;
  function schedBar(t, bar) {
    const ch = PROG[bar % PROG.length], e = BAR / 8;
    drone(t, N[ch[0]] / 2, BAR + 0.3, 0.05);
    PAT.forEach((k, i) => pluck(t + i * e + (Math.random() - 0.5) * 0.012, N[ch[k]], i % 4 === 0 ? 0.32 : 0.22, musBus, 0.35));
    if (bar % 8 >= 2 && Math.random() < 0.75) {
      let tt = t; const steps = [2, 1, 1, 2, 2]; let left = 8;
      while (left > 0) { const d = Math.min(left, steps[Math.floor(Math.random() * steps.length)]); melPos = Math.max(0, Math.min(MEL.length - 1, melPos + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)])); if (Math.random() < 0.85) flute(tt, N[MEL[melPos]], d * e * 0.95, 0.07); tt += d * e; left -= d; }
    }
  }
  function musTick() { if (!ctx) return; while (musT < ctx.currentTime + 1.2) { schedBar(musT, musBar++); musT += BAR; } }
  function musStart() { if (musTimer || !P.on || !P.musicOn) return; const c = ac(); if (!c) return; musT = c.currentTime + 0.3; musBar = 0; musTick(); musTimer = setInterval(musTick, 250); }
  function musStop() { clearInterval(musTimer); musTimer = null; }
  // ---------- Klänge fürs Bauen, Rohstoffe, Handel, Siegpunkte und Spielende ----------
  // Alle Töne liegen in G-Dur-Pentatonik (G A H D E), damit sich Klänge überlagern dürfen, ohne zu reiben.
  const SND_BAU = (() => {
  let lv = 1; // Lautstärke des laufenden Klangs: Züge des Gegners sind leiser
  const cue = (k, fn) => play(t => { lv = k; try { fn(t); } finally { lv = 1; } });
  const PENTA = [0, 2, 4, 7, 9], tone = i => 196 * 2 ** (Math.floor(i / 5) + PENTA[((i % 5) + 5) % 5] / 12); // tone(0) = G3, tone(5) = G4
  const vary = (x, a = 0.03) => x * (1 + (Math.random() * 2 - 1) * a);
  // Schwingender Körper aus Teiltönen [Verhältnis, Stärke, Ausklang in s]
  function body(t, f, modes, vol, wet) {
    for (const [r, a, d] of modes) {
      if (f * r > 9000) continue;
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * r;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * a * lv, t + 0.0025); g.gain.setTargetAtTime(0, t + 0.0025, d / 5);
      o.connect(g); out(g, wet); o.start(t); o.stop(t + d * 1.5 + 0.02);
    }
  }
  function puff(t, type, f, q, dur, vol, wet) { // kurzes, weiches Geräusch
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * lv, t + Math.min(0.004, dur / 4)); g.gain.setTargetAtTime(0, t + 0.004, dur / 4);
    s.connect(fl).connect(g); out(g, wet); s.start(t, Math.random() * 0.9); s.stop(t + dur * 1.6 + 0.05);
  }
  function wash(t, f0, f1, dur, vol, wet) { // an- und abschwellendes Rauschen: Wasser, Klinge, Glanz
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; fl.type = 'bandpass'; fl.Q.value = 0.9;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * lv, t + dur * 0.35); g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(fl).connect(g); out(g, wet); s.start(t, Math.random() * 0.9); s.stop(t + dur + 0.02);
  }
  function boom(t, f, dur, vol, wet = 0.12) { // satter Bauch unter einem Aufschlag; der Oberton bleibt auch auf kleinen Lautsprechern hörbar
    for (const [r, a] of [[1, 0.55], [2, 0.26]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f * r * 1.9, t); o.frequency.exponentialRampToValueAtTime(f * r, t + 0.045);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * a * lv, t + 0.004); g.gain.setTargetAtTime(0, t + 0.006, dur / 4.5); o.connect(g); out(g, wet); o.start(t); o.stop(t + dur * 1.5); }
  }
  const wood = (t, f, v, wet = 0.1) => { f = vary(f); body(t, f, [[1, 1, 0.16], [1.58, 0.5, 0.1], [2.41, 0.3, 0.07], [3.9, 0.14, 0.04]], v, wet); puff(t, 'bandpass', f * 4, 1.2, 0.02, v * 0.6, 0.04); };
  const stone = (t, f, v, wet = 0.14) => { f = vary(f); body(t, f, [[1, 0.7, 0.1], [1.83, 0.6, 0.07], [2.93, 0.35, 0.05], [4.6, 0.2, 0.03]], v, wet); puff(t, 'lowpass', 1500, 0.5, 0.07, v * 0.9, wet); };
  const harp = (t, f, v, wet = 0.32) => { body(t, f, [[1, 1, 1.5], [2, 0.42, 0.95], [3, 0.2, 0.6], [4, 0.09, 0.4], [5, 0.04, 0.25]], v, wet); puff(t, 'bandpass', 2200, 1, 0.012, v * 0.3, 0.05); };
  const chime = (t, f, v, wet = 0.45) => body(t, f, [[1, 1, 1.7], [2.005, 0.22, 1.1], [3.98, 0.13, 0.5], [6.7, 0.04, 0.2]], v, wet);
  const churchBell = (t, f, v, dur = 3) => body(t, f, [[0.5, 0.4, dur], [1, 1, dur * 0.8], [1.189, 0.26, dur * 0.55], [1.5, 0.22, dur * 0.45], [2, 0.42, dur * 0.4], [3.01, 0.13, dur * 0.2]], v, 0.45);
  const coinAt = (t, f, v) => { f = vary(f, 0.02); body(t, f, [[1, 1, 0.3], [1.51, 0.5, 0.2], [2.34, 0.22, 0.11]], v, 0.16); puff(t, 'bandpass', 5200, 1.5, 0.012, v * 0.5, 0.04); };
  function horn(t, f, dur, vol, bright = 1) { // warmes Horn, weicher Ansatz, mehrere Stimmen
    const fl = ctx.createBiquadFilter(), g = ctx.createGain(); fl.type = 'lowpass'; fl.Q.value = 0.6; const top = Math.min(4200, (f * 3.2 + 500) * bright);
    fl.frequency.setValueAtTime(f * 1.2, t); fl.frequency.linearRampToValueAtTime(top, t + 0.07); fl.frequency.setTargetAtTime(top * 0.65, t + 0.1, 0.25);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * lv, t + 0.045); g.gain.setTargetAtTime(vol * 0.78 * lv, t + 0.06, 0.15); g.gain.setTargetAtTime(0, t + dur, 0.11);
    for (const det of [-6, 1, 7]) { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; a.gain.value = 0.4; o.connect(a).connect(fl); o.start(t); o.stop(t + dur + 0.8); }
    fl.connect(g); out(g, 0.35);
  }
  const glitter = (t, n, v, from = 15, gap = 0.045) => { for (let i = 0; i < n; i++) chime(t + i * gap + Math.random() * 0.012, tone(from + i), v * (1 - i / n * 0.5), 0.6); };
  // Baust du mehrmals kurz hintereinander, steigt die Schlussmelodie jedes Mal eine Stufe höher
  let chainN = 0, chainT = 0;
  const chain = () => { const now = Date.now(); chainN = now - chainT < 25000 ? Math.min(chainN + 1, 5) : 0; chainT = now; return chainN; };
  // Siegpunkt: immer dasselbe Erkennungszeichen, eine aufsteigende Quinte mit Glanz
  const point = (t, n = 1) => { chime(t, tone(10), 0.17); chime(t + 0.1, tone(13), 0.21); glitter(t + 0.2, 3 + Math.min(n, 3), 0.045); };
  // Jeder Rohstoff klingt nach sich selbst und trägt zugleich einen Ton der Melodie
  const RESND = {
    holz: (t, n) => { wood(t, 430, 0.32); wood(t + 0.05, 350, 0.18); harp(t + 0.01, tone(n), 0.14); },
    lehm: (t, n) => { stone(t, 520, 0.34); stone(t + 0.055, 660, 0.2); harp(t + 0.01, tone(n), 0.14); },
    wolle: (t, n) => { puff(t, 'lowpass', 900, 0.5, 0.12, 0.3, 0.1); body(t + 0.02, 1240, [[1, 1, 0.35], [1.47, 0.6, 0.25], [2.1, 0.25, 0.15]], 0.09, 0.25); harp(t + 0.02, tone(n), 0.16); },
    getreide: (t, n) => { wash(t, 3200, 5200, 0.13, 0.13, 0.08); wash(t + 0.08, 3600, 5600, 0.12, 0.09, 0.08); harp(t + 0.03, tone(n), 0.16); },
    erz: (t, n) => { body(t, vary(880), [[1, 1, 0.5], [2.76, 0.4, 0.25], [5.4, 0.12, 0.1]], 0.15, 0.2); boom(t, 120, 0.12, 0.2); harp(t + 0.01, tone(n), 0.12); },
    gold: (t, n) => { coinAt(t, 2350, 0.12); coinAt(t + 0.06, 2790, 0.1); harp(t + 0.02, tone(n), 0.13); },
  };
  const near = f => f ? 1 : 0.5;
  // list: Rohstoffkennungen der Reihe nach, höchstens sechs werden einzeln gespielt
  const got = (t, list) => { const l = list.slice(0, 6); if (!l.length) harp(t, tone(8), 0.16); l.forEach((r, i) => RESND[r] && RESND[r](t + i * 0.105, 5 + i + (l.length < 3 ? 2 : 0))); if (l.length > 2) chime(t + l.length * 0.105, tone(5 + l.length + 2), 0.09); };
  const BUILD = {
    // Straße: drei Pflastersteine, der letzte sitzt
    road(t, n) { stone(t, 430, 0.34); stone(t + 0.12, 500, 0.36); puff(t + 0.2, 'bandpass', 2600, 0.7, 0.05, 0.1, 0.05); stone(t + 0.27, 340, 0.55); boom(t + 0.27, 78, 0.22, 0.5); harp(t + 0.3, tone(5 + n), 0.17); harp(t + 0.4, tone(7 + n), 0.19); },
    // Siedlung: Hammerschläge werden schneller, der Balken fällt satt ins Lager, dann ein kleiner Dreiklang
    settlement(t, n) { [[0, 520], [0.17, 560], [0.3, 610]].forEach(([d, f], i) => wood(t + d, f, 0.32 + i * 0.06)); wood(t + 0.47, 235, 0.6, 0.16); boom(t + 0.47, 72, 0.3, 0.6); [5, 7, 8].forEach((k, i) => harp(t + 0.55 + i * 0.09, tone(k + n), 0.18 + i * 0.02)); point(t + 0.86); },
    // Gebäude: tock, tock, THOCK
    house(t, n) { wood(t, 560, 0.36); wood(t + 0.14, 610, 0.38); wood(t + 0.3, 270, 0.6, 0.15); boom(t + 0.3, 82, 0.24, 0.52); harp(t + 0.34, tone(5 + n), 0.16); harp(t + 0.43, tone(8 + n), 0.2); },
    // Stadtgebäude: Stein auf Stein
    stonehouse(t, n) { stone(t, 480, 0.38); stone(t + 0.15, 420, 0.42); stone(t + 0.33, 250, 0.65, 0.2); boom(t + 0.33, 66, 0.34, 0.62); harp(t + 0.37, tone(3 + n), 0.16); harp(t + 0.46, tone(5 + n), 0.17); harp(t + 0.55, tone(8 + n), 0.2); },
    // Ritter: Klinge gleitet heraus, Rüstung schließt, kurzer Hornruf
    knight(t, n) { wash(t, 2400, 6200, 0.26, 0.17, 0.2); body(t + 0.2, 2090, [[1, 1, 0.8], [1.51, 0.5, 0.6], [2.62, 0.2, 0.3]], 0.075, 0.4); stone(t + 0.3, 360, 0.34); boom(t + 0.3, 80, 0.26, 0.55); body(t + 0.31, 990, [[1, 1, 0.16], [1.71, 0.6, 0.1], [2.6, 0.3, 0.07]], 0.12, 0.12); horn(t + 0.4, tone(3), 0.11, 0.13); horn(t + 0.55, tone(5), 0.3, 0.16); },
    // Schiff: Bug taucht ins Wasser, Schiffsglocke
    ship(t, n) { wood(t, 240, 0.42, 0.15); boom(t, 70, 0.3, 0.42); wash(t + 0.03, 520, 1500, 0.42, 0.36, 0.2); wash(t + 0.34, 1300, 500, 0.6, 0.2, 0.25); [0.34, 0.52].forEach(d => body(t + d, tone(13), [[1, 1, 1.3], [2.4, 0.3, 0.6], [3.9, 0.1, 0.3]], 0.15, 0.4)); harp(t + 0.7, tone(8 + n), 0.15); },
  };
  return {
    // what: road, settlement, house, stonehouse, knight, ship · vp: Siegpunkte der Karte · mine: am eigenen Platz
    built: (what, vp, mine) => cue(near(mine) * ({ road: 0.46, settlement: 0.4, knight: 0.73, ship: 0.78 }[what] || 0.43), t => { const k = BUILD[what] ? what : 'house'; BUILD[k](t, mine ? chain() : 0); if (vp) point(t + { knight: 0.95, ship: 0.9 }[k] || t + 0.62, vp); }),
    // Stadt: drei schwere Quader, dann läuten die Glocken über einem warmen Akkord
    city: mine => cue(near(mine) * 0.6, t => {
      stone(t, 330, 0.45, 0.2); boom(t, 74, 0.28, 0.55); stone(t + 0.2, 290, 0.5, 0.2); boom(t + 0.2, 68, 0.3, 0.6); stone(t + 0.44, 210, 0.7, 0.28); boom(t + 0.44, 52, 0.55, 0.85, 0.2);
      [0, 2, 3, 5].forEach(k => horn(t + 0.6, tone(k), 0.75, 0.05)); churchBell(t + 0.6, tone(5), 0.18, 2.6); churchBell(t + 0.9, tone(8), 0.15, 2.4); churchBell(t + 1.2, tone(10), 0.12, 2.2); point(t + 1.3);
    }),
    prod: (list = []) => cue(0.52, t => got(t, list)),
    // Bezahlen: Rohstoffe werden leise auf den Tisch gezählt, absteigend
    pay: (n = 2, mine = true) => cue(near(mine) * 0.68, t => { for (let i = 0; i < Math.min(n, 5); i++) { wood(t + i * 0.062, 700 - i * 45, 0.13, 0.05); coinAt(t + i * 0.062 + 0.008, 2300 - i * 130, 0.025); } }),
    // Tauschen: Münzen klimpern hinüber, die neue Ware landet
    trade: (list = [], mine = true) => cue(near(mine) * 0.54, t => { coinAt(t, 2500, 0.13); coinAt(t + 0.07, 2230, 0.11); coinAt(t + 0.125, 2650, 0.08); wood(t + 0.21, 300, 0.28); boom(t + 0.21, 95, 0.14, 0.26); got(t + 0.24, list); }),
    coin: (mine = true) => cue(near(mine) * 0.51, t => { [[0, 2350, 0.15], [0.075, 2640, 0.13], [0.16, 2230, 0.1], [0.215, 2980, 0.06]].forEach(([d, f, v]) => coinAt(t + d, f, v)); wood(t + 0.01, 330, 0.12); harp(t + 0.1, tone(8), 0.09); }),
    // Rittermacht (Banner) und Handelsmacht (Mühle); verloren: zwei weiche Töne abwärts statt Strafe
    power: (kind, won) => cue(!won ? 0.45 : kind === 'trade' ? 0.42 : 0.55, t => {
      if (!won) { harp(t, tone(5), 0.18); harp(t + 0.16, tone(3), 0.18); boom(t + 0.16, 80, 0.3, 0.22); return; }
      if (kind === 'trade') { [0, 1, 2, 3, 4, 5].forEach(i => coinAt(t + i * 0.055, 2100 + i * 150, 0.1)); [5, 7, 8, 10].forEach((k, i) => harp(t + 0.12 + i * 0.085, tone(k), 0.2)); boom(t + 0.38, 82, 0.35, 0.4); point(t + 0.55); return; }
      [0, 0.12, 0.24].forEach((d, i) => boom(t + d, 88, 0.22, 0.38 + i * 0.12, 0.2)); horn(t + 0.24, tone(3), 0.13, 0.14); horn(t + 0.42, tone(5), 0.5, 0.15); horn(t + 0.42, tone(2), 0.5, 0.1); horn(t + 0.42, tone(0), 0.5, 0.1); point(t + 0.78);
    }),
    point: (n = 1) => cue(0.5, t => point(t, n)),
    // Sieg: Paukenwirbel, Fanfare, voller Akkord mit Glocken und Glitzerregen
    victory: () => cue(0.57, t => {
      for (let i = 0; i < 9; i++) boom(t + i * 0.055, 73, 0.16, 0.1 + i * 0.045, 0.2);
      const G = tone; boom(t + 0.52, 65, 0.6, 0.7, 0.25);
      [[0.52, 3, 0.13], [0.7, 3, 0.09], [0.82, 3, 0.09], [0.96, 5, 0.32], [1.36, 3, 0.13], [1.54, 5, 0.13], [1.72, 7, 0.36]].forEach(([d, k, l]) => { horn(t + d, G(k), l, 0.14, 1.3); horn(t + d, G(k - 2), l, 0.07); });
      const c = t + 2.18; boom(c, 49, 1.2, 0.85, 0.3); boom(c, 98, 0.7, 0.35, 0.3); puff(c, 'highpass', 5200, 0.4, 1.1, 0.12, 0.4);
      [-5, 0, 2, 3, 5, 7, 8].forEach((k, i) => horn(c, G(k), 1.7, i > 4 ? 0.075 : 0.06, 1.35));
      [[0, 5], [0.28, 8], [0.56, 7], [0.84, 10]].forEach(([d, k]) => churchBell(c + d, G(k), 0.12, 3));
      glitter(c + 0.12, 10, 0.05, 10, 0.075); glitter(c + 1.1, 9, 0.035, 13, 0.08); [5, 7, 8, 10, 12, 13, 15].forEach((k, i) => harp(c + 1.75 + i * 0.07, G(k), 0.1, 0.5)); churchBell(c + 2.3, G(5), 0.13, 3.2);
    }),
    // Niederlage: ruhig und würdevoll, endet versöhnlich
    defeat: () => cue(0.7, t => {
      const m = [196, 174.61, 146.83, 130.81]; boom(t, 58, 0.8, 0.45, 0.3);
      m.forEach((f, i) => { horn(t + i * 0.52, f * 1.5, 0.42, 0.075, 0.7); horn(t + i * 0.52, f, 0.42, 0.085, 0.7); harp(t + i * 0.52, f * 2, 0.13, 0.5); });
      const c = t + 2.1; [98, 146.83, 196, 246.94].forEach(f => horn(c, f, 1.1, 0.07, 0.7)); boom(c, 49, 1, 0.45, 0.3); churchBell(c + 0.05, 196, 0.1, 3); harp(c + 0.2, 493.88, 0.1, 0.5); harp(c + 0.4, 587.33, 0.09, 0.5);
    }),
  };
  })();
  return {
    ...SND_BAU,
    get on() { return P.on; }, get prefs() { return { ...P }; },
    set(k, v) { P[k] = v; saveP(); if (ctx) applyVol(); if (k === 'musicOn' || k === 'on') { if (P.on && P.musicOn) musStart(); else setTimeout(() => { if (!(P.on && P.musicOn)) musStop(); }, 800); } },
    toggle() { this.set('on', !P.on); return P.on; },
    unlock() { if (P.on) { ac(); foleyPrepare(); if (P.musicOn) musStart(); } },
    // Würfel: zwei Holzwürfel klappern aus der Hand, springen über den Tisch und kommen mit der Animation zur Ruhe
    dice: () => play(t => foley('dice', t, 1, 0.08)),
    // Zugwechsel: eigener Zug mit warmem Lautengriff, der des Gegners nur angedeutet
    turn: mine => play(t => foley(mine === false ? 'turnOther' : 'turnMine', t, 1, 0.25)),
    // ---- Räuber, Ereignisse, Kampf, Magie, Drachen (gebaut aus der Klangbasis) ----
    // Räuber: geschlichene Lautentöne mit Teufelsschritt, Umhang, dumpfer Schlag, leise gezogener Dolch
    robber: () => level(LV.robber, t => {
      air(t, 0.34, 0.2, { f0: 450, f1: 1000, pan: -0.4 });
      [[0.02, N.D3, 0.8], [0.18, 155.56, 0.68], [0.34, N.D3, 0.74]].forEach(([d, f, v], i) => { pizz(t + d, f, v, 0.17, -0.3 + i * 0.2); pizz(t + d, f * 2, v * 0.5, 0.12, -0.3 + i * 0.2); drum(t + d, 92, 0.12, { dur: 0.16, skin: 0.6 }); });
      drum(t + 0.56, 66, 0.36, { dur: 0.6, wet: 0.4, skin: 0.6 }); pizz(t + 0.56, 103.83, 0.8, 0.75); pizz(t + 0.56, 207.65, 0.6, 0.6); voice(t + 0.56, N.D3, 0.3, 0.1, { a: 0.03, rel: 0.7, cut: 420, f1: 138.6 });
      air(t + 0.68, 0.26, 0.07, { f0: 2000, f1: 3800, q: 2.5, a: 0.18, wet: 0.35, pan: 0.35 }); strike(t + 0.88, vary(1180), 0.03, STEEL, { wet: 0.5, pan: 0.35, a: 0.01 });
    }),
    // Verlust: Beutel weggerissen, Vorrat poltert hinaus; wind und kitchen für Wirbelsturm und Zauberküche
    robbed: cause => level(LV['robbed_' + cause] || LV.robbed, t => {
      if (cause === 'wind') { gust(t, 1.3, 0.5); drum(t + 0.5, 70, 0.4, { dur: 0.6 }); [0.35, 0.55, 0.8].forEach(d => strike(t + d, rnd(240, 420), 0.12, WOOD, { pan: rnd(-0.6, 0.6) })); return; }
      if (cause === 'kitchen') { drum(t, 55, 0.95, { dur: 0.9, wet: 0.45, skin: 0.9 }); air(t, 0.9, 0.5, { type: 'lowpass', f0: 1800, f1: 160, a: 0.01, wet: 0.3 }); [0.12, 0.2, 0.31, 0.47].forEach(d => strike(t + d, rnd(500, 1100), 0.06, GLASS, { len: 0.4, pan: rnd(-0.7, 0.7) })); return; }
      air(t, 0.2, 0.32, { f0: 900, f1: 2400, a: 0.11 }); [[0.14, 190, 0.3], [0.23, 150, 0.24], [0.34, 118, 0.2]].forEach(([d, f, v], i) => { strike(t + d, vary(f), v, WOOD, { pan: 0.2 * i }); drum(t + d, vary(f * 0.6), v * 0.7, { dur: 0.18 }); });
      pizz(t + 0.16, N.F3, 0.3, 0.2); pizz(t + 0.34, N.D3, 0.36, 0.4);
    }),
    // Übrige Seiten des Ereigniswürfels, kommen oft: kurz und leise
    face: ev => level(LV['face_' + ev], t => {
      if (ev === 'turnier') { hooves(t, 2, 0.2); horn(t + 0.06, N.D4, 0.09, 0.075); horn(t + 0.2, N.A4, 0.22, 0.075); }
      else if (ev === 'handel') { [N.A4, N.D5].forEach((f, i) => { pluck(t + i * 0.09, f, 0.2, null, 0.25); strike(t + i * 0.09, f * 2, 0.035, GLASS, { len: 0.35 }); }); strike(t + 0.2, 330, 0.12, WOOD); }
      else if (ev === 'jahr') { [N.D4, N.F4, N.A4, N.D5].forEach((f, i) => pluck(t + i * 0.075, f, 0.22, null, 0.3)); air(t, 0.4, 0.05, { f0: 2400, f1: 3400 }); }
    }),
    // Ereigniskarte liegt offen: jede Karte hat ihr eigenes Motiv
    event: key => level(LV[key], EVENT_SND[key] || EVENT_SND.e_wende),
    // Angriff gelungen: Hieb, Klinge, Wucht; abgewehrt: Schild aus Holz, müder Abgang
    attack: (ok, card) => level(LV['attack_' + !!ok], t => {
      if (/^(z_|a_duell)/.test(card || '')) { ok ? zap(t) : fizzle(t); return; }
      if (card === 'a_dogma') { strike(t, N.D3, 0.3, GLOW, { wet: 0.5 }); drum(t, 73, 0.5, { dur: 0.6 }); choir(t + 0.05, [N.D3, N.A3], 0.7, 0.06); return; }
      if (card === 'g_wirt') { [0, 0.13].forEach(d => { drum(t + d, 130, 0.4, { dur: 0.2 }); strike(t + d, 260, 0.2, WOOD); }); [ok ? N.F3 : N.F3, ok ? N.A3 : N.D3].forEach((f, i) => pluck(t + 0.26 + i * 0.12, f, 0.32)); return; }
      if (card === 'a_tjost') hooves(t, 2, 0.3); const s = card === 'a_tjost' ? 0.3 : 0;
      if (ok) { air(t + s, 0.17, 0.34, { f0: 700, f1: 2600, a: 0.12, pan: -0.3 }); clash(t + s + 0.14, 0.2, 0.15); drum(t + s + 0.15, 78, 0.8, { dur: 0.5 }); [N.D3, N.A3, N.D4].forEach((f, i) => pluck(t + s + 0.3 + i * 0.07, f, 0.34)); }
      else { air(t + s, 0.15, 0.26, { f0: 1800, f1: 700, a: 0.1, pan: 0.3 }); drum(t + s + 0.13, 112, 0.7, { dur: 0.28, skin: 0.7 }); strike(t + s + 0.13, 215, 0.4, WOOD, { len: 1.6 }); clash(t + s + 0.14, 0.05, 0); [N.F3, N.E3, N.D3].forEach((f, i) => pluck(t + s + 0.36 + i * 0.13, f, 0.3)); }
    }),
    // Angriffskarte wird gezeigt: Klinge gleitet aus der Scheide, Trommel droht
    threat: () => level(LV.threat, t => { air(t, 0.3, 0.1, { f0: 1500, f1: 3600, q: 2, a: 0.22, pan: -0.2 }); strike(t + 0.27, vary(1100), 0.05, STEEL, { wet: 0.4, a: 0.006 }); [[0.3, 0.36], [0.46, 0.24]].forEach(([d, v]) => { drum(t + d, 88, v, { dur: 0.35, skin: 0.8 }); strike(t + d, 262, v * 0.7, WOOD); }); }),
    // Magie: Kartenschlüssel oder Art: spell (Spruch, Zauberbuch), wizard (Zauberer kommt), curse (böser Zauber), dragon, violet (Gebäude der Zitadelle)
    magic: key => { const kind = magicKind(key); level(LV['magic_' + kind], t => {
      if (kind === 'dragon') { growl(t); return; }
      if (kind === 'curse') { zap(t); return; }
      if (kind === 'violet') { [0, 0.16].forEach((d, i) => { strike(t + d, 235 + i * 45, 0.34, WOOD); drum(t + d, 105, 0.35, { dur: 0.2 }); }); [N.D4, N.A4, N.E5].forEach((f, i) => strike(t + 0.32 + i * 0.07, f, 0.12, GLASS, { wet: 0.5, pan: -0.3 + i * 0.3 })); return; }
      const up = kind === 'wizard' ? [N.D4, N.A4, N.B4, N.E5] : [N.A4, N.B4, N.D5, N.E5, N.A5];
      air(t, 0.5, 0.12, { f0: 600, f1: 3000, q: 1.2, a: 0.35, wet: 0.4 }); up.forEach((f, i) => strike(t + 0.1 + i * 0.07, f, 0.11, GLASS, { wet: 0.5, pan: -0.5 + i * 0.25 }));
      choir(t + 0.05, kind === 'wizard' ? [N.D3, N.A3, N.E4] : [N.A3, N.E4], 0.55, 0.055); drum(t + 0.1 + up.length * 0.07, 98, 0.28, { dur: 0.5, wet: 0.4 });
    }); },
    shuffle: () => play(t => foley('shuffle', t)),
    draw: () => play(t => foley('draw', t)),
    chat: () => play(t => { strike(t, N.A4, 0.13, GLOW, { len: 0.35 }); strike(t + 0.1, N.D5, 0.13, GLOW, { len: 0.45 }); }),
    under: () => play(t => foley('under', t)),
    // Umdrehen: Karte hebt sich vom Tisch und klatscht am Ende der Drehung (ms) auf
    flip: (ms = 0) => play(t => { if (ms > 150) foley('lift', t); foley('land', t + Math.max(0, ms / 1000 - 0.06), 0.9); }),
    land: (v = 1) => play(t => foley('land', t, v)),
    place: () => play(t => foley('place', t, 1, 0.1)),
    // Knöpfe und Menüs
    ...Object.fromEntries(['click', 'pick', 'open', 'close', 'switchOn', 'switchOff'].map(n => [n, () => play(t => foley(n, t, 1, 0.02))])),
    // Seuche trifft ein Fürstentum: tiefe Glocke, Atem, ein Ton sinkt
    plague: () => level(LV.plague, t => { strike(t, N.D4, 0.2, GLOW, { wet: 0.5 }); strike(t + 0.42, 277.18, 0.16, GLOW, { wet: 0.5 }); air(t, 1, 0.09, { f0: 700, f1: 300, a: 0.4 }); }),
  };
})();

