/* נינג'ת הבלוטים: משחק קטן בדף "בלוטים".
   חושף window.AcornGame = { mount(container), unmount() }. הכול מצויר על canvas, בלי קבצים חיצוניים. */
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];
  const store = {
    get(k) { try { return localStorage.getItem('exp:acorn:' + k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem('exp:acorn:' + k, v); } catch (e) {} }
  };

  const KINDS = {
    acorn: { nut: ['#f4bb72', '#b8692c', '#6a3412'], cap: ['#a07b53', '#5b3f24'], chips: ['#c97a35', '#7a4a22', '#f3dfb4'], flesh: '#f6e3b4' },
    gold:  { nut: ['#fff7c2', '#f2bf1d', '#946800'], cap: ['#f7d65a', '#9c7100'], chips: ['#ffe066', '#fff3b0', '#f2bf1d'], flesh: '#fff8d6' },
    frost: { nut: ['#f4fdff', '#8fdcf5', '#2a77a0'], cap: ['#dcf5fc', '#5aa3c4'], chips: ['#ffffff', '#bdeeff', '#7fd0ee'], flesh: '#f2fbff' }
  };

  const RANKS = [
    [0, 'סנאי מתלמד'], [15, 'לוקט בלוטים'], [40, 'לוחם היער'],
    [80, 'שוגון האלונים'], [140, 'אגדת האלון'], [220, 'רוח היער']
  ];
  const rankOf = s => RANKS.filter(r => s >= r[0]).pop()[1];

  // ---------- sprites (מצוירים פעם אחת) ----------
  const SR = 80, SS = 2;
  function nutPath(c, r) {
    c.beginPath();
    c.moveTo(-0.74 * r, -0.12 * r);
    c.bezierCurveTo(-0.8 * r, 0.58 * r, -0.32 * r, 1.0 * r, 0, 1.12 * r);
    c.bezierCurveTo(0.32 * r, 1.0 * r, 0.8 * r, 0.58 * r, 0.74 * r, -0.12 * r);
    c.closePath();
  }
  function capPath(c, r) {
    c.beginPath();
    c.moveTo(-0.88 * r, 0.04 * r);
    c.bezierCurveTo(-0.94 * r, -0.56 * r, -0.46 * r, -0.84 * r, 0, -0.86 * r);
    c.bezierCurveTo(0.46 * r, -0.84 * r, 0.94 * r, -0.56 * r, 0.88 * r, 0.04 * r);
    c.quadraticCurveTo(0, 0.2 * r, -0.88 * r, 0.04 * r);
    c.closePath();
  }
  function star(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y - s);
    c.quadraticCurveTo(x, y, x + s, y);
    c.quadraticCurveTo(x, y, x, y + s);
    c.quadraticCurveTo(x, y, x - s, y);
    c.quadraticCurveTo(x, y, x, y - s);
    c.fill();
  }
  function drawAcorn(c, r, k) {
    const p = KINDS[k];
    c.lineCap = 'round';
    c.strokeStyle = p.cap[1]; c.lineWidth = 0.14 * r;
    c.beginPath(); c.moveTo(0, -0.78 * r); c.quadraticCurveTo(0.02 * r, -1.04 * r, 0.22 * r, -1.08 * r); c.stroke();

    nutPath(c, r);
    let g = c.createRadialGradient(-0.28 * r, 0.2 * r, 0.05 * r, 0, 0.35 * r, 1.05 * r);
    g.addColorStop(0, p.nut[0]); g.addColorStop(0.55, p.nut[1]); g.addColorStop(1, p.nut[2]);
    c.fillStyle = g; c.fill();
    c.lineWidth = 0.04 * r; c.strokeStyle = 'rgba(0,0,0,.25)'; c.stroke();

    c.save(); nutPath(c, r); c.clip();
    c.strokeStyle = 'rgba(0,0,0,.10)'; c.lineWidth = 0.035 * r;
    for (const dx of [-0.42, -0.14, 0.14, 0.42]) {
      c.beginPath(); c.moveTo(dx * r, 0); c.quadraticCurveTo(dx * 0.9 * r, 0.7 * r, 0, 1.12 * r); c.stroke();
    }
    if (k === 'frost') {
      c.fillStyle = 'rgba(255,255,255,.75)';
      for (let i = 0; i < 18; i++) { c.beginPath(); c.arc(rand(-0.7, 0.7) * r, rand(0, 1) * r, rand(0.02, 0.05) * r, 0, TAU); c.fill(); }
    }
    c.fillStyle = 'rgba(255,255,255,.4)';
    c.beginPath(); c.ellipse(-0.38 * r, 0.32 * r, 0.1 * r, 0.3 * r, 0.25, 0, TAU); c.fill();
    c.restore();

    c.fillStyle = p.cap[1]; c.beginPath(); c.arc(0, 1.09 * r, 0.07 * r, 0, TAU); c.fill();

    capPath(c, r);
    g = c.createLinearGradient(0, -0.86 * r, 0, 0.15 * r);
    g.addColorStop(0, p.cap[0]); g.addColorStop(1, p.cap[1]);
    c.fillStyle = g; c.fill();
    c.save(); capPath(c, r); c.clip();
    let row = 0;
    c.lineWidth = 0.035 * r;
    for (let y = -0.8; y < 0.2; y += 0.14, row++) {
      for (let x = -1 + (row % 2) * 0.09; x < 1; x += 0.18) {
        c.beginPath(); c.arc(x * r, y * r, 0.1 * r, 0.15 * Math.PI, 0.85 * Math.PI);
        c.strokeStyle = 'rgba(0,0,0,.3)'; c.stroke();
        c.beginPath(); c.arc(x * r, (y - 0.03) * r, 0.08 * r, 1.2 * Math.PI, 1.8 * Math.PI);
        c.strokeStyle = 'rgba(255,255,255,.18)'; c.stroke();
      }
    }
    c.restore();
    capPath(c, r); c.lineWidth = 0.04 * r; c.strokeStyle = k === 'frost' ? 'rgba(255,255,255,.8)' : 'rgba(0,0,0,.3)'; c.stroke();

    if (k === 'gold') {
      c.fillStyle = '#fff';
      star(c, -0.42 * r, 0.42 * r, 0.2 * r);
      star(c, 0.45 * r, -0.45 * r, 0.12 * r);
    }
  }
  function nestPath(c, r) {
    c.beginPath();
    c.moveTo(0, -1.0 * r);
    c.bezierCurveTo(0.55 * r, -0.95 * r, 0.95 * r, -0.2 * r, 0.85 * r, 0.35 * r);
    c.bezierCurveTo(0.75 * r, 0.95 * r, 0.3 * r, 1.1 * r, 0, 1.1 * r);
    c.bezierCurveTo(-0.3 * r, 1.1 * r, -0.75 * r, 0.95 * r, -0.85 * r, 0.35 * r);
    c.bezierCurveTo(-0.95 * r, -0.2 * r, -0.55 * r, -0.95 * r, 0, -1.0 * r);
    c.closePath();
  }
  function drawNest(c, r) {
    c.lineCap = 'round';
    c.strokeStyle = '#3b2615'; c.lineWidth = 0.14 * r;
    c.beginPath(); c.moveTo(-0.88 * r, -0.98 * r); c.quadraticCurveTo(0, -1.1 * r, 0.88 * r, -1.02 * r); c.stroke();
    nestPath(c, r);
    const g = c.createRadialGradient(-0.3 * r, -0.2 * r, 0.1 * r, 0, 0.1 * r, 1.1 * r);
    g.addColorStop(0, '#e6d9be'); g.addColorStop(0.6, '#a08e72'); g.addColorStop(1, '#5a4e3d');
    c.fillStyle = g; c.fill();
    c.save(); nestPath(c, r); c.clip();
    c.lineWidth = 0.05 * r;
    for (let y = -0.8; y < 1.1; y += 0.17) {
      c.strokeStyle = 'rgba(60,45,30,.4)';
      c.beginPath(); c.ellipse(0, y * r, r, 0.12 * r, 0, 0, Math.PI); c.stroke();
      c.strokeStyle = 'rgba(255,250,235,.25)';
      c.beginPath(); c.ellipse(0, (y + 0.05) * r, r, 0.12 * r, 0, 0, Math.PI); c.stroke();
    }
    c.restore();
    nestPath(c, r); c.lineWidth = 0.04 * r; c.strokeStyle = 'rgba(0,0,0,.35)'; c.stroke();
    c.fillStyle = '#1c140c';
    c.beginPath(); c.ellipse(0, 0.8 * r, 0.2 * r, 0.13 * r, 0, 0, TAU); c.fill();
  }
  function makeSprite(fn, k) {
    const s = document.createElement('canvas');
    s.width = 2 * SR * SS; s.height = 2.3 * SR * SS;
    const c = s.getContext('2d');
    c.scale(SS, SS); c.translate(SR, 1.15 * SR);
    fn(c, SR, k);
    return s;
  }
  let SPR = null;
  function sprites() {
    if (!SPR) {
      SPR = {
        acorn: makeSprite(drawAcorn, 'acorn'),
        gold: makeSprite(drawAcorn, 'gold'),
        frost: makeSprite(drawAcorn, 'frost'),
        nest: makeSprite(drawNest)
      };
      SPR.url = {};
      for (const k of ['acorn', 'gold', 'frost', 'nest']) SPR.url[k] = SPR[k].toDataURL();
      // זוהר רך (גחליליות, הילות)
      const gl = document.createElement('canvas'); gl.width = gl.height = 64;
      const gc = gl.getContext('2d');
      const gg = gc.createRadialGradient(32, 32, 0, 32, 32, 32);
      gg.addColorStop(0, 'rgba(255,255,255,1)'); gg.addColorStop(0.25, 'rgba(255,255,255,.5)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
      gc.fillStyle = gg; gc.fillRect(0, 0, 64, 64);
      SPR.glow = gl;
    }
    return SPR;
  }

  // ---------- audio (מסונתז, בלי קבצים) ----------
  let actx = null, noiseBuf = null, muted = store.get('muted') === '1', lastSwoosh = 0;
  function audio() {
    if (muted) return null;
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function env(g, t, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function tone(a, type, f0, f1, t, dur, peak) {
    const o = a.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = a.createGain(); env(g, t, peak, dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function hiss(a, type, freq, t, dur, peak, sweepTo) {
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const n = a.createBufferSource(); n.buffer = noiseBuf;
    const f = a.createBiquadFilter(); f.type = type; f.Q.value = 1.1;
    f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = a.createGain(); env(g, t, peak, dur);
    n.connect(f).connect(g).connect(a.destination);
    n.start(t, Math.random() * 0.4); n.stop(t + dur + 0.02);
  }
  const sfx = {
    swoosh() {
      const a = audio(); if (!a) return;
      const t = a.currentTime; if (t - lastSwoosh < 0.16) return; lastSwoosh = t;
      hiss(a, 'bandpass', 500, t, 0.17, 0.16, 3200);
    },
    chop() {
      const a = audio(); if (!a) return; const t = a.currentTime, p = rand(0.85, 1.2);
      tone(a, 'triangle', 560 * p, 130 * p, t, 0.1, 0.32);
      hiss(a, 'highpass', 2600, t, 0.06, 0.22);
    },
    gold() {
      const a = audio(); if (!a) return; const t = a.currentTime;
      [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(a, 'sine', f, f * 1.01, t + i * 0.06, 0.3, 0.16));
    },
    frost() {
      const a = audio(); if (!a) return; const t = a.currentTime;
      tone(a, 'sine', 1900, 2900, t, 0.7, 0.07);
      tone(a, 'sine', 2500, 1500, t + 0.06, 0.8, 0.06);
      hiss(a, 'highpass', 6000, t, 0.6, 0.06);
    },
    boom() {
      const a = audio(); if (!a) return; const t = a.currentTime;
      tone(a, 'sine', 150, 32, t, 0.9, 0.8);
      hiss(a, 'lowpass', 1200, t, 0.7, 0.5, 120);
      tone(a, 'sawtooth', 240, 200, t + 0.05, 1.0, 0.05);
      tone(a, 'sawtooth', 252, 214, t + 0.08, 1.0, 0.04);
    },
    miss() { const a = audio(); if (!a) return; tone(a, 'triangle', 380, 120, a.currentTime, 0.35, 0.22); },
    combo(n) {
      const a = audio(); if (!a) return; const t = a.currentTime;
      [0, 4, 7, 12].slice(0, Math.min(4, n - 1)).forEach((s, i) =>
        tone(a, 'square', 523 * Math.pow(2, (s + n) / 12), 523 * Math.pow(2, (s + n) / 12), t + i * 0.055, 0.12, 0.06));
    },
    start() { const a = audio(); if (!a) return; const t = a.currentTime; tone(a, 'triangle', 300, 900, t, 0.25, 0.15); hiss(a, 'bandpass', 800, t, 0.3, 0.1, 4000); },
    end() { const a = audio(); if (!a) return; const t = a.currentTime; [523, 392, 330, 262].forEach((f, i) => tone(a, 'triangle', f, f, t + i * 0.12, 0.3, 0.14)); }
  };

  // ---------- state ----------
  let root = null, cv, ctx, bg, W = 0, H = 0, DPR = 1, U = 0, baseR = 40, G = 1000;
  let raf = 0, lastNow = 0, realT = 0, gameT = 0;
  let phase = 'menu', mode = 'classic';
  let objs = [], pieces = [], parts = [], popups = [], stains = [], queue = [], leaves = [], flies = [];
  let score = 0, lives = 3, timeLeft = 60, elapsed = 0, spawnT = 0, slowT = 0, shake = 0, flash = 0, flashColor = '255,255,255', dyingT = 0;
  let sliced = 0, bestCombo = 0, menuT = 0, endReason = '';
  const strokes = new Map();
  const fading = [];
  const el = {};

  // ---------- CSS ----------
  const CSS = `
  body.ag-on { overflow: hidden; overscroll-behavior: none; }
  body.ag-playing #tabbar { display: none !important; }
  .ag-root { position: fixed; inset: 0; z-index: 9; overflow: hidden; background: #1b1740; user-select: none; -webkit-user-select: none; }
  .ag-root *, .ag-root *::before, .ag-root *::after { box-sizing: border-box; }
  .ag-root [hidden] { display: none !important; }
  .ag-root button { font: inherit; cursor: pointer; }
  .ag-cv { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; display: block; }
  .ag-hud { position: absolute; inset: 0 0 auto 0; display: flex; justify-content: space-between; align-items: flex-start;
    padding: calc(12px + env(safe-area-inset-top)) 16px 0; pointer-events: none; color: #fff; }
  .ag-score b { display: block; font-size: 2.6rem; font-weight: 900; line-height: 1; letter-spacing: -.02em;
    color: #ffe9b8; text-shadow: 0 2px 0 #7a3d12, 0 4px 18px rgba(255,170,60,.45); transition: transform .12s; }
  .ag-score b.bump { transform: scale(1.18); }
  .ag-score small { font-size: .82rem; font-weight: 700; color: rgba(255,240,215,.7); }
  .ag-side { display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }
  .ag-lives { display: flex; gap: 4px; direction: ltr; }
  .ag-lives img { width: 30px; height: 34px; filter: drop-shadow(0 2px 4px rgba(0,0,0,.4)); transition: transform .3s, opacity .3s, filter .3s; }
  .ag-lives img.lost { opacity: .35; filter: grayscale(1) brightness(.6); transform: scale(.75) rotate(-20deg); }
  .ag-lives img.pop { animation: ag-pop .45s; }
  @keyframes ag-pop { 30% { transform: scale(1.5) rotate(15deg); } }
  .ag-timer { font-size: 2rem; font-weight: 900; color: #fff; text-shadow: 0 2px 12px rgba(0,0,0,.5); font-variant-numeric: tabular-nums; }
  .ag-timer.hot { color: #ff8a6b; animation: ag-pulse .5s infinite alternate; }
  @keyframes ag-pulse { to { transform: scale(1.12); } }
  .ag-icon { pointer-events: auto; width: 42px; height: 42px; border-radius: 14px; border: 1px solid rgba(255,255,255,.22);
    background: rgba(20,14,40,.45); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); color: #fff;
    display: grid; place-items: center; padding: 0; }
  .ag-icon svg { width: 20px; height: 20px; }
  .ag-panel { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
    padding: 20px 16px calc(96px + env(safe-area-inset-bottom)); pointer-events: none; }
  .ag-card { pointer-events: auto; width: min(400px, 100%); text-align: center; color: #fff; padding: 26px 22px 20px;
    border-radius: 28px; background: rgba(24,14,40,.55); border: 1px solid rgba(255,220,170,.18);
    -webkit-backdrop-filter: blur(16px) saturate(140%); backdrop-filter: blur(16px) saturate(140%);
    box-shadow: 0 30px 60px -20px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.1);
    animation: ag-in .45s cubic-bezier(.2,1.3,.4,1); max-height: 100%; overflow: auto; }
  @keyframes ag-in { from { opacity: 0; transform: translateY(24px) scale(.94); } }
  .ag-kicker { display: inline-block; font-size: .76rem; font-weight: 800; letter-spacing: .08em; color: #ffcf8a;
    background: rgba(255,170,60,.15); border: 1px solid rgba(255,170,60,.3); padding: 3px 12px; border-radius: 99px; }
  .ag-title { margin: 12px 0 4px; font-size: 2.7rem; font-weight: 900; line-height: .98; letter-spacing: -.03em; }
  .ag-title span { background: linear-gradient(180deg, #ffe7a8, #f39c3d 60%, #c1521e); -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 3px 0 rgba(90,30,10,.6)); font-size: 1.25em; }
  .ag-sub { margin: 8px 0 16px; color: rgba(255,240,220,.78); font-size: .95rem; line-height: 1.45; }
  .ag-legend { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 18px; }
  .ag-legend div { padding: 10px 4px 8px; border-radius: 16px; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.08); }
  .ag-legend img { width: 34px; height: 39px; display: block; margin: 0 auto 4px; animation: ag-bob 2.4s ease-in-out infinite; }
  .ag-legend div:nth-child(2) img { animation-delay: -.8s; } .ag-legend div:nth-child(3) img { animation-delay: -1.6s; }
  @keyframes ag-bob { 50% { transform: translateY(-4px) rotate(8deg); } }
  .ag-legend b { display: block; font-size: .82rem; }
  .ag-legend span { display: block; font-size: .72rem; color: rgba(255,240,220,.65); line-height: 1.3; }
  .ag-btns { display: grid; gap: 10px; }
  .ag-btn { border: 0; border-radius: 18px; padding: 13px 16px; font-weight: 800; font-size: 1.08rem; color: #fff;
    background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.16); display: flex; align-items: center; justify-content: space-between; gap: 10px;
    transition: transform .12s, filter .2s; }
  .ag-btn small { font-weight: 600; font-size: .78rem; opacity: .75; }
  .ag-btn.primary { background: linear-gradient(135deg, #ffb347, #e8590c 70%, #b83b0b); border-color: rgba(255,220,170,.5);
    box-shadow: 0 10px 24px -8px rgba(232,89,12,.7), inset 0 1px 0 rgba(255,255,255,.35); }
  .ag-btn.center { justify-content: center; }
  .ag-btn:hover { filter: brightness(1.08); } .ag-btn:active { transform: scale(.97); }
  .ag-mute { margin-top: 12px; background: none; border: 0; color: rgba(255,240,220,.6); font-size: .85rem; font-weight: 600; display: inline-flex; gap: 6px; align-items: center; }
  .ag-mute svg { width: 16px; height: 16px; }
  .ag-big { font-size: 4.6rem; font-weight: 900; line-height: 1; margin: 12px 0 2px; color: #ffe9b8;
    text-shadow: 0 3px 0 #7a3d12, 0 8px 30px rgba(255,170,60,.5); }
  .ag-rank { font-weight: 800; color: #ffcf8a; font-size: 1.05rem; }
  .ag-new { display: inline-block; margin-top: 8px; padding: 4px 14px; border-radius: 99px; font-weight: 900; font-size: .9rem; color: #3a1d00;
    background: linear-gradient(90deg, #ffe066, #ffb347, #ffe066); background-size: 200% 100%; animation: ag-shine 1.4s linear infinite; }
  @keyframes ag-shine { to { background-position: -200% 0; } }
  .ag-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 18px 0; }
  .ag-stats div { padding: 10px 4px; border-radius: 16px; background: rgba(255,255,255,.06); }
  .ag-stats b { display: block; font-size: 1.4rem; font-weight: 900; }
  .ag-stats span { font-size: .72rem; color: rgba(255,240,220,.65); }
  `;

  const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC = {
    pause: ic('<path d="M9 5v14M15 5v14"/>'),
    on: ic('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9a4 4 0 0 1 0 6"/>'),
    off: ic('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 5M22 9l-5 5"/>')
  };

  function best(m) { return +(store.get('best-' + m) || 0); }

  function build(container) {
    if (!document.getElementById('ag-style')) {
      const st = document.createElement('style'); st.id = 'ag-style'; st.textContent = CSS;
      document.head.appendChild(st);
    }
    const S = sprites();
    root = document.createElement('div');
    root.className = 'ag-root';
    root.innerHTML = `
      <canvas class="ag-cv"></canvas>
      <div class="ag-hud" hidden>
        <div class="ag-score"><b>0</b><small></small></div>
        <div class="ag-timer" hidden>60</div>
        <div class="ag-side">
          <div class="ag-lives"></div>
          <button class="ag-icon" data-ag="pause" aria-label="הפסקה">${IC.pause}</button>
        </div>
      </div>
      <div class="ag-panel" data-p="menu">
        <div class="ag-card">
          <span class="ag-kicker">היער מחכה לך</span>
          <h1 class="ag-title">נינג׳ת<br><span>הבלוטים</span></h1>
          <p class="ag-sub">החליקו את האצבע כדי לחתוך בלוטים באוויר. לא לפספס, ולא לגעת בקני הצרעות.</p>
          <div class="ag-legend">
            <div><img src="${S.url.gold}" alt=""><b>בלוט זהב</b><span>‎+10 ומטר בלוטים</span></div>
            <div><img src="${S.url.frost}" alt=""><b>בלוט קרח</b><span>הזמן מאט</span></div>
            <div><img src="${S.url.nest}" alt=""><b>קן צרעות</b><span>סוף המשחק</span></div>
          </div>
          <div class="ag-btns">
            <button class="ag-btn primary" data-ag="classic">קלאסי <small data-best="classic"></small></button>
            <button class="ag-btn" data-ag="rush">ריצת 60 שניות <small data-best="rush"></small></button>
          </div>
          <button class="ag-mute" data-ag="mute"></button>
        </div>
      </div>
      <div class="ag-panel" data-p="pause" hidden>
        <div class="ag-card">
          <span class="ag-kicker">הפסקה</span>
          <h1 class="ag-title" style="font-size:2.2rem">הסנאים<br>מחכים</h1>
          <div class="ag-btns" style="margin-top:18px">
            <button class="ag-btn primary center" data-ag="resume">המשך</button>
            <button class="ag-btn center" data-ag="menu">לתפריט</button>
          </div>
          <button class="ag-mute" data-ag="mute"></button>
        </div>
      </div>
      <div class="ag-panel" data-p="over" hidden>
        <div class="ag-card">
          <span class="ag-kicker" data-o="reason"></span>
          <div class="ag-big" data-o="score">0</div>
          <div class="ag-rank" data-o="rank"></div>
          <div class="ag-new" data-o="new" hidden>שיא חדש!</div>
          <div class="ag-stats">
            <div><b data-o="sliced">0</b><span>בלוטים נחתכו</span></div>
            <div><b data-o="combo">0</b><span>קומבו הכי גדול</span></div>
            <div><b data-o="best">0</b><span>השיא שלך</span></div>
          </div>
          <div class="ag-btns">
            <button class="ag-btn primary center" data-ag="again">עוד סיבוב</button>
            <button class="ag-btn center" data-ag="menu">לתפריט</button>
          </div>
        </div>
      </div>`;
    container.appendChild(root);
    cv = root.querySelector('.ag-cv');
    ctx = cv.getContext('2d');
    el.hud = root.querySelector('.ag-hud');
    el.score = root.querySelector('.ag-score b');
    el.best = root.querySelector('.ag-score small');
    el.timer = root.querySelector('.ag-timer');
    el.lives = root.querySelector('.ag-lives');
    el.lives.innerHTML = [0, 1, 2].map(() => `<img src="${S.url.acorn}" alt="">`).join('');
    el.panels = {};
    root.querySelectorAll('.ag-panel').forEach(p => { el.panels[p.dataset.p] = p; });
    el.o = {};
    root.querySelectorAll('[data-o]').forEach(n => { el.o[n.dataset.o] = n; });

    root.addEventListener('click', onClick);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    cv.addEventListener('pointerleave', onUp);
    cv.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVis);
    document.addEventListener('keydown', onKey);
    document.body.classList.add('ag-on');

    resize();
    leaves = Array.from({ length: 16 }, () => newLeaf(true));
    flies = Array.from({ length: 12 }, () => ({ x: rand(0, W), y: rand(H * 0.35, H), ph: rand(0, TAU), sp: rand(0.4, 1.1) }));
    showPanel('menu');
    lastNow = performance.now();
    raf = requestAnimationFrame(frame);
  }

  // ---------- background ----------
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function buildBg() {
    bg = document.createElement('canvas');
    bg.width = Math.round(W * DPR); bg.height = Math.round(H * DPR);
    const c = bg.getContext('2d'); c.scale(DPR, DPR);
    const R = mulberry(7);
    let g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#140f33'); g.addColorStop(0.4, '#3d2358'); g.addColorStop(0.7, '#9c4538'); g.addColorStop(0.9, '#e8894a'); g.addColorStop(1, '#f6b467');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(255,255,255,${(R() * 0.6 + 0.1) * (1 - i / 120)})`;
      c.beginPath(); c.arc(R() * W, R() * H * 0.45, R() * 1.3 + 0.3, 0, TAU); c.fill();
    }
    const sx = W * 0.32, sy = H * 0.7;
    g = c.createRadialGradient(sx, sy, 0, sx, sy, U * 0.65);
    g.addColorStop(0, 'rgba(255,214,150,.75)'); g.addColorStop(0.3, 'rgba(255,150,90,.3)'); g.addColorStop(1, 'rgba(255,120,80,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffe0a8'; c.beginPath(); c.arc(sx, sy, U * 0.085, 0, TAU); c.fill();

    const layers = [
      { base: 0.7, col: '#6b2f4d', amp: 0.05, tree: 0.5 },
      { base: 0.79, col: '#3f1d3b', amp: 0.04, tree: 0.75 },
      { base: 0.88, col: '#1d0f22', amp: 0.03, tree: 1 }
    ];
    for (const L of layers) {
      const ph = R() * 10, base = H * L.base;
      c.fillStyle = L.col;
      c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, base - Math.sin(x * 0.006 + ph) * H * L.amp - Math.sin(x * 0.017 + ph * 2) * H * L.amp * 0.4);
      c.lineTo(W, H); c.closePath(); c.fill();
      for (let x = -20; x < W + 20; x += (14 + R() * 26) * L.tree) {
        const y = base - Math.sin(x * 0.006 + ph) * H * L.amp - Math.sin(x * 0.017 + ph * 2) * H * L.amp * 0.4;
        const s = (10 + R() * 22) * L.tree;
        if (R() < 0.5) { // אורן
          c.beginPath(); c.moveTo(x, y - s * 2.4); c.lineTo(x + s * 0.7, y + 2); c.lineTo(x - s * 0.7, y + 2); c.closePath(); c.fill();
        } else { // עץ עגול
          c.beginPath(); c.arc(x, y - s * 0.6, s, 0, TAU); c.fill();
          c.fillRect(x - s * 0.12, y - s * 0.2, s * 0.24, s);
        }
      }
    }
    // אלון בפינה: צללית קטנה שלא מסתירה את המשחק
    const k = Math.min(U, 520);
    const ox = W - k * 0.06;
    c.fillStyle = '#0f0812'; c.strokeStyle = '#0f0812'; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(ox - k * 0.05, H); c.quadraticCurveTo(ox - k * 0.01, H * 0.62, ox - k * 0.02, H * 0.2);
    c.lineTo(ox + k * 0.05, H * 0.2); c.quadraticCurveTo(ox + k * 0.04, H * 0.62, ox + k * 0.09, H);
    c.closePath(); c.fill();
    const branch = (x, y, a, len, w, d) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + x2) / 2 + len * 0.1, (y + y2) / 2 - len * 0.12, x2, y2); c.stroke();
      if (d > 0) { branch(x2, y2, a - 0.4 - R() * 0.3, len * 0.66, w * 0.6, d - 1); branch(x2, y2, a + 0.3 + R() * 0.3, len * 0.6, w * 0.6, d - 1); }
      else for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x2 + (R() - 0.5) * len * 0.8, y2 + (R() - 0.5) * len * 0.5, k * (0.018 + R() * 0.02), 0, TAU); c.fill(); }
    };
    branch(ox, H * 0.24, -Math.PI * 0.82, k * 0.16, k * 0.035, 3);
    branch(ox, H * 0.28, -Math.PI * 0.6, k * 0.14, k * 0.03, 2);
    branch(ox, H * 0.38, -Math.PI * 0.97, k * 0.12, k * 0.025, 2);
    // ויניטה
    g = c.createRadialGradient(W / 2, H * 0.55, U * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.85);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,0,20,.55)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  function resize() {
    if (!root) return;
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    W = root.clientWidth || window.innerWidth; H = root.clientHeight || window.innerHeight;
    U = Math.min(W, H);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    baseR = Math.max(26, Math.min(50, U * 0.075));
    G = Math.max(H, 480) * 1.4;
    buildBg();
  }

  const LEAF_COLS = ['#e8590c', '#f59f00', '#c92a2a', '#d9480f', '#fab005', '#a0522d'];
  function newLeaf(anywhere) {
    return { x: rand(0, W), y: anywhere ? rand(-H, H) : rand(-60, -20), s: rand(6, 13), rot: rand(0, TAU), vr: rand(-2, 2),
      vy: rand(25, 60), sway: rand(0.8, 2), ph: rand(0, TAU), col: pick(LEAF_COLS), a: rand(0.45, 0.9) };
  }

  // ---------- game flow ----------
  function showPanel(name) {
    for (const k in el.panels) el.panels[k].hidden = k !== name;
    el.hud.hidden = !(name === null || name === 'pause');
    if (name === 'menu') {
      root.querySelectorAll('[data-best]').forEach(n => {
        const b = best(n.dataset.best);
        n.textContent = n.dataset.best === 'classic' ? `3 חיים${b ? ' · שיא ' + b : ''}` : (b ? 'שיא ' + b : 'בלי חיים, רק מהירות');
      });
    }
    root.querySelectorAll('[data-ag="mute"]').forEach(n => { n.innerHTML = muted ? `${IC.off} הצליל כבוי` : `${IC.on} הצליל פועל`; });
    document.body.classList.toggle('ag-playing', name === null || name === 'pause');
  }

  function start(m) {
    mode = m; phase = 'play';
    objs = []; queue = []; pieces = []; popups = [];
    score = 0; lives = 3; timeLeft = 60; elapsed = 0; gameT = 0; slowT = 0; spawnT = 0.7;
    sliced = 0; bestCombo = 0; strokes.clear();
    el.timer.hidden = mode !== 'rush';
    el.lives.hidden = mode !== 'classic';
    el.timer.classList.remove('hot');
    updateScore(); updateLives(-1); updateTimer();
    el.best.textContent = best(mode) ? 'שיא ' + best(mode) : '';
    showPanel(null);
    sfx.start();
    popup(W / 2, H * 0.42, mode === 'rush' ? '60 שניות. קדימה!' : 'לחתוך!', '#ffe9b8', U * 0.09, 1.1);
  }

  function end(reason) {
    phase = 'over'; endReason = reason;
    const prev = best(mode), isNew = score > prev;
    if (isNew) store.set('best-' + mode, score);
    el.o.reason.textContent = reason;
    el.o.score.textContent = score;
    el.o.rank.textContent = rankOf(score);
    el.o.new.hidden = !isNew || score === 0;
    el.o.sliced.textContent = sliced;
    el.o.combo.textContent = bestCombo;
    el.o.best.textContent = Math.max(prev, score);
    showPanel('over');
    sfx.end();
    if (isNew && score > 0) for (let i = 0; i < 60; i++) confetti();
  }

  function pause() { if (phase === 'play') { phase = 'paused'; showPanel('pause'); } }
  function resume() { if (phase === 'paused') { phase = 'play'; showPanel(null); lastNow = performance.now(); } }
  function toMenu() { phase = 'menu'; objs = []; queue = []; showPanel('menu'); }

  function onClick(e) {
    const b = e.target.closest('[data-ag]');
    if (!b) return;
    const a = b.dataset.ag;
    if (a === 'classic' || a === 'rush') start(a);
    else if (a === 'again') start(mode);
    else if (a === 'menu') toMenu();
    else if (a === 'pause') pause();
    else if (a === 'resume') resume();
    else if (a === 'mute') {
      muted = !muted; store.set('muted', muted ? '1' : '0');
      showPanel(phase === 'paused' ? 'pause' : phase === 'over' ? 'over' : 'menu');
      if (!muted) sfx.chop();
    }
  }
  function onVis() { if (document.visibilityState === 'hidden') pause(); }
  function onKey(e) {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'פ') { phase === 'paused' ? resume() : pause(); }
  }

  function updateScore() {
    el.score.textContent = score;
    el.score.classList.remove('bump'); void el.score.offsetWidth; el.score.classList.add('bump');
    setTimeout(() => el.score && el.score.classList.remove('bump'), 120);
  }
  function updateLives(lostIdx) {
    el.lives.querySelectorAll('img').forEach((img, i) => {
      img.classList.toggle('lost', i >= lives);
      img.classList.remove('pop');
      if (i === lostIdx) { void img.offsetWidth; img.classList.add('pop'); }
    });
  }
  function updateTimer() {
    const s = Math.max(0, Math.ceil(timeLeft));
    if (el.timer.textContent !== String(s)) el.timer.textContent = s;
    el.timer.classList.toggle('hot', s <= 5);
  }

  // ---------- spawning ----------
  function spawn(kind, o) {
    o = o || {};
    const r = baseR * (kind === 'nest' ? 1.05 : 1) * rand(0.92, 1.1);
    let x, y, vx, vy;
    if (o.side) {
      x = o.side < 0 ? -r : W + r;
      y = rand(H * 0.45, H * 0.8);
      vx = -o.side * rand(W * 0.45, W * 0.75);
      vy = -rand(H * 0.5, H * 0.9);
    } else {
      x = rand(W * 0.12, W * 0.88);
      y = H + r * 1.3;
      const climb = rand(H * 0.45, H * 0.82);
      vy = -Math.sqrt(2 * G * climb);
      const T = 2 * -vy / G;
      vx = (rand(W * 0.2, W * 0.8) - x) / T * rand(0.5, 1);
    }
    objs.push({ kind, x, y, vx, vy, r, rot: rand(0, TAU), vr: rand(-3.5, 3.5), t: 0, noMiss: !!o.noMiss, deco: phase !== 'play' });
  }

  function spawnWave() {
    const maxN = Math.min(6, 1 + Math.floor(elapsed / 10));
    const n = 1 + Math.floor(Math.random() * maxN);
    const nestP = mode === 'classic' ? (elapsed < 6 ? 0 : Math.min(0.2, 0.07 + elapsed * 0.0022)) : 0.12;
    const burst = Math.random() < 0.35;
    let hasGood = false;
    for (let i = 0; i < n; i++) {
      const q = Math.random();
      let kind = 'acorn';
      if (q < nestP && (hasGood || i < n - 1)) kind = 'nest';
      else if (q < nestP + 0.035) kind = 'gold';
      else if (q < nestP + 0.065 && slowT <= 0) kind = 'frost';
      if (kind !== 'nest') hasGood = true;
      queue.push({ at: gameT + (burst ? 0 : i * rand(0.12, 0.32)), kind });
    }
    if (!hasGood) queue.push({ at: gameT + 0.2, kind: 'acorn' });
    spawnT = Math.max(0.75, 1.9 - elapsed * 0.018) + n * 0.12;
  }

  function frenzy() {
    for (let i = 0; i < 12; i++) queue.push({ at: gameT + 0.25 + i * 0.11, kind: 'acorn', side: i % 2 ? 1 : -1, noMiss: true });
  }

  // ---------- input ----------
  function pos(e) { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
  function onDown(e) {
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    audio();
    const p = pos(e);
    strokes.set(e.pointerId, { pts: [{ x: p.x, y: p.y, t: realT }], hits: 0, lastHit: 0, hx: 0, hy: 0, lt: performance.now() });
  }
  function onMove(e) {
    const st = strokes.get(e.pointerId);
    if (!st) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (evs.length ? evs : [e])) {
      const p = pos(ev);
      const now = performance.now();
      const lp = st.pts[st.pts.length - 1];
      const dt = Math.max(1, now - st.lt) / 1000;
      st.lt = now;
      st.pts.push({ x: p.x, y: p.y, t: realT });
      if (lp) trySlice(lp.x, lp.y, p.x, p.y, dt, st);
    }
  }
  function onUp(e) {
    const st = strokes.get(e.pointerId);
    if (!st) return;
    finishCombo(st);
    fading.push(st.pts);
    strokes.delete(e.pointerId);
  }

  function segDist(px, py, x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - x0) * dx + (py - y0) * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy));
  }

  function trySlice(x0, y0, x1, y1, dt, st) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 1.5) return;
    const speed = len / dt;
    if (speed < Math.max(260, U * 0.55)) return;
    if (speed > 900) sfx.swoosh();
    if (phase === 'paused') return;
    const ang = Math.atan2(y1 - y0, x1 - x0);
    for (let i = objs.length - 1; i >= 0; i--) {
      const o = objs[i];
      const d = segDist(o.x, o.y, x0, y0, x1, y1);
      if (d < o.r * 1.02) { objs.splice(i, 1); slice(o, ang, d, st); }
    }
  }

  // ---------- slicing ----------
  function slice(o, ang, d, st) {
    if (o.kind === 'nest') return hitNest(o);
    const nx = -Math.sin(ang), ny = Math.cos(ang), sp = U * 0.32;
    for (const side of [1, -1]) {
      pieces.push({ kind: o.kind, x: o.x + side * nx * 2, y: o.y + side * ny * 2, r: o.r, rot: o.rot, cut: ang - o.rot, side,
        vx: o.vx * 0.5 + side * nx * sp, vy: Math.min(o.vy, 0) * 0.3 + side * ny * sp - U * 0.15, vr: o.vr + side * rand(2, 5) });
    }
    const K = KINDS[o.kind];
    for (let i = 0; i < 12; i++) {
      const a = rand(0, TAU), v = rand(0.2, 0.9) * U;
      parts.push({ type: 'chip', x: o.x, y: o.y, vx: Math.cos(a) * v + o.vx * 0.3, vy: Math.sin(a) * v - U * 0.3, life: rand(0.5, 0.9), max: 0.9,
        s: rand(0.07, 0.17) * o.r, rot: rand(0, TAU), vr: rand(-12, 12), col: pick(K.chips) });
    }
    parts.push({ type: 'ring', x: o.x, y: o.y, r: o.r * 0.6, life: 0.35, max: 0.35, col: o.kind === 'gold' ? '255,220,90' : o.kind === 'frost' ? '190,240,255' : '255,225,180' });
    parts.push({ type: 'slash', x: o.x, y: o.y, ang, len: o.r * 3.2, life: 0.22, max: 0.22 });
    stains.push({ x: o.x, y: o.y, life: 2.6, max: 2.6, col: o.kind === 'gold' ? '240,190,40' : o.kind === 'frost' ? '150,220,250' : '120,64,24',
      blobs: Array.from({ length: 6 }, () => ({ dx: rand(-1, 1) * o.r, dy: rand(-1, 1) * o.r, r: rand(0.15, 0.45) * o.r })) });
    sfx.chop();

    if (o.deco || phase !== 'play') return;
    sliced++;
    let pts = 1;
    if (o.kind === 'gold') {
      pts = 10; sfx.gold(); frenzy(); flash = 0.55; flashColor = '255,214,90';
      for (let i = 0; i < 26; i++) sparkle(o.x, o.y, '255,230,120');
      popup(o.x, o.y - o.r, 'זהב! ‎+10', '#ffe066', U * 0.08, 1.2);
    } else if (o.kind === 'frost') {
      pts = 3; slowT = 4.5; sfx.frost();
      for (let i = 0; i < 20; i++) sparkle(o.x, o.y, '210,245,255');
      popup(o.x, o.y - o.r, 'הקפאה! ‎+3', '#bdeeff', U * 0.075, 1.2);
    } else {
      popup(o.x, o.y - o.r * 0.4, '‎+1', '#fff1d6', U * 0.045, 0.7);
    }
    if (d < o.r * 0.16) {
      pts += 2;
      popup(o.x, o.y + o.r * 0.9, 'חיתוך מושלם ‎+2', '#9dffb0', U * 0.042, 0.9);
    }
    score += pts; updateScore();
    if (realT - st.lastHit > 0.3) finishCombo(st);
    st.hits++; st.lastHit = realT; st.hx = o.x; st.hy = o.y;
  }

  function finishCombo(st) {
    if (st.hits >= 3 && phase === 'play') {
      const n = st.hits;
      score += n; updateScore();
      bestCombo = Math.max(bestCombo, n);
      const word = n >= 6 ? 'מטורף!' : n >= 5 ? 'אדיר!' : n >= 4 ? 'מעולה!' : 'קומבו!';
      popup(clampX(st.hx), Math.max(H * 0.18, st.hy - baseR * 1.6), `${word} ‎×${n}  ‎+${n}`, '#ffb347', U * 0.075, 1.3);
      sfx.combo(n);
      shake = Math.max(shake, 0.15);
    } else if (st.hits > bestCombo && phase === 'play') bestCombo = st.hits;
    st.hits = 0;
  }
  const clampX = x => Math.max(W * 0.22, Math.min(W * 0.78, x));

  function hitNest(o) {
    sfx.boom();
    shake = 0.7; flash = 1; flashColor = '255,255,255';
    try { navigator.vibrate && navigator.vibrate([60, 40, 140]); } catch (e) {}
    for (let i = 0; i < 18; i++) {
      const a = rand(0, TAU), v = rand(0.3, 1.1) * U;
      parts.push({ type: 'chip', x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - U * 0.3, life: rand(0.6, 1.1), max: 1.1,
        s: rand(0.1, 0.24) * o.r, rot: rand(0, TAU), vr: rand(-10, 10), col: pick(['#cbbfa6', '#9c8b70', '#e6d9be']) });
    }
    for (let i = 0; i < 16; i++) parts.push({ type: 'wasp', x: o.x, y: o.y, vx: rand(-1, 1) * U, vy: rand(-1, 0.6) * U, life: rand(1.2, 2.2), max: 2.2, ph: rand(0, TAU), s: o.r * rand(0.13, 0.19) });
    parts.push({ type: 'ring', x: o.x, y: o.y, r: o.r, life: 0.5, max: 0.5, col: '255,120,90' });
    if (o.deco || phase !== 'play') return;
    if (mode === 'classic') {
      phase = 'dying'; dyingT = 1.4; endReason = 'נעקצת! 🐝';
      popup(o.x, o.y, 'אאוץ׳!', '#ff6b6b', U * 0.11, 1.3);
    } else {
      score = Math.max(0, score - 10); updateScore();
      popup(o.x, o.y, '‎-10', '#ff6b6b', U * 0.09, 1.1);
    }
  }

  function sparkle(x, y, col) {
    const a = rand(0, TAU), v = rand(0.15, 0.7) * U;
    parts.push({ type: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.5, 1), max: 1, s: rand(3, 7), col });
  }
  function confetti() {
    parts.push({ type: 'chip', x: rand(0, W), y: rand(-H * 0.3, 0), vx: rand(-60, 60), vy: rand(0, 120), life: rand(2.5, 4), max: 4,
      s: rand(5, 9), rot: rand(0, TAU), vr: rand(-8, 8), col: pick(['#ffe066', '#ffb347', '#ff6b6b', '#9dffb0', '#bdeeff', '#f783ac']), float: true });
  }
  function popup(x, y, text, col, size, life) { popups.push({ x, y, text, col, size, life, max: life }); }

  // ---------- loop ----------
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    realT += dt;
    if (phase !== 'paused') update(dt);
    draw();
  }

  function update(dt) {
    if (slowT > 0) slowT -= dt;
    const gdt = dt * (slowT > 0 ? 0.4 : 1) * (phase === 'dying' ? 0.25 : 1);
    gameT += gdt;

    if (phase === 'play') {
      elapsed += dt;
      if (mode === 'rush') {
        timeLeft -= dt; updateTimer();
        if (timeLeft <= 0) { strokes.forEach(finishCombo); end('נגמר הזמן ⏱'); }
      }
      spawnT -= gdt;
      if (spawnT <= 0) spawnWave();
    } else if (phase === 'menu' || phase === 'over') {
      menuT -= dt;
      if (menuT <= 0) { spawn(Math.random() < 0.15 ? pick(['gold', 'frost']) : 'acorn'); menuT = rand(1.1, 2); }
    } else if (phase === 'dying') {
      dyingT -= dt;
      if (dyingT <= 0) end(endReason);
    }
    for (let i = queue.length - 1; i >= 0; i--) {
      const q = queue[i];
      if (phase !== 'play') { queue.length = 0; break; }
      if (gameT >= q.at) { queue.splice(i, 1); spawn(q.kind, q); }
    }

    for (let i = objs.length - 1; i >= 0; i--) {
      const o = objs[i];
      o.vy += G * gdt; o.x += o.vx * gdt; o.y += o.vy * gdt; o.rot += o.vr * gdt; o.t += gdt;
      if (o.vy > 0 && o.y - o.r > H + o.r * 0.6) {
        objs.splice(i, 1);
        if (phase === 'play' && mode === 'classic' && o.kind !== 'nest' && !o.noMiss && !o.deco) miss(o);
      } else if ((o.x < -o.r * 3 || o.x > W + o.r * 3) && o.t > 0.5) objs.splice(i, 1);
    }
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i];
      p.vy += G * gdt; p.x += p.vx * gdt; p.y += p.vy * gdt; p.rot += p.vr * gdt;
      if (p.y - p.r * 2 > H) pieces.splice(i, 1);
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= p.type === 'chip' || p.type === 'spark' ? gdt : dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      if (p.type === 'chip') {
        p.vy += (p.float ? 60 : G * 0.8) * gdt; p.x += p.vx * gdt; p.y += p.vy * gdt; p.rot += p.vr * gdt;
        if (p.float) p.x += Math.sin(realT * 3 + p.rot) * 20 * dt;
      } else if (p.type === 'spark') {
        p.vx *= 0.94; p.vy = p.vy * 0.94 + 30 * gdt; p.x += p.vx * gdt; p.y += p.vy * gdt;
      } else if (p.type === 'wasp') {
        p.vx += rand(-1, 1) * U * 6 * dt; p.vy += rand(-1, 1) * U * 6 * dt - U * 0.4 * dt;
        p.vx *= 0.96; p.vy *= 0.96; p.x += p.vx * dt; p.y += p.vy * dt;
      }
    }
    for (let i = popups.length - 1; i >= 0; i--) { const p = popups[i]; p.life -= dt; p.y -= 26 * dt; if (p.life <= 0) popups.splice(i, 1); }
    for (let i = stains.length - 1; i >= 0; i--) { stains[i].life -= dt; if (stains[i].life <= 0) stains.splice(i, 1); }
    for (const L of leaves) {
      L.y += L.vy * dt; L.x += Math.sin(realT * L.sway + L.ph) * 30 * dt; L.rot += L.vr * dt;
      if (L.y > H + 20) Object.assign(L, newLeaf(false));
    }
    for (const f of flies) { f.x += Math.cos(realT * f.sp + f.ph) * 14 * dt; f.y += Math.sin(realT * f.sp * 1.3 + f.ph) * 10 * dt; }
    strokes.forEach(st => {
      st.pts = st.pts.filter(p => realT - p.t < 0.13);
      if (st.hits && realT - st.lastHit > 0.3) finishCombo(st);
    });
    for (let i = fading.length - 1; i >= 0; i--) {
      fading[i] = fading[i].filter(p => realT - p.t < 0.13);
      if (!fading[i].length) fading.splice(i, 1);
    }
    shake = Math.max(0, shake - dt * 1.6);
    flash = Math.max(0, flash - dt * 2.2);
  }

  function miss(o) {
    lives--;
    updateLives(lives);
    sfx.miss();
    popup(Math.max(30, Math.min(W - 30, o.x)), H - 70, '✕', '#ff6b6b', U * 0.09, 0.9);
    shake = Math.max(shake, 0.12);
    if (lives <= 0) { phase = 'dying'; dyingT = 0.6; endReason = 'נגמרו הבלוטים'; }
  }

  // ---------- draw ----------
  function drawSprite(spr, r) {
    const s = r / SR;
    ctx.drawImage(spr, -SR * s, -1.15 * SR * s, 2 * SR * s, 2.3 * SR * s);
  }
  function tintGlow(x, y, rad, rgb, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
  }
  function drawWasp(x, y, s, t) {
    const flap = Math.sin(t * 60) * 0.5 + 0.5;
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(x - s * 0.2, y - s * 0.7, s * 0.45, s * (0.25 + flap * 0.35), -0.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + s * 0.3, y - s * 0.65, s * 0.4, s * (0.2 + flap * 0.3), 0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffc61a';
    ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.62, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1208';
    ctx.fillRect(x - s * 0.35, y - s * 0.6, s * 0.22, s * 1.2);
    ctx.fillRect(x + s * 0.12, y - s * 0.6, s * 0.22, s * 1.2);
    ctx.beginPath(); ctx.arc(x + s * 0.95, y, s * 0.38, 0, TAU); ctx.fill();
  }

  function draw() {
    const c = ctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.save();
    if (shake > 0) c.translate(rand(-1, 1) * shake * U * 0.04, rand(-1, 1) * shake * U * 0.04);
    c.drawImage(bg, -10, -10, W + 20, H + 20);

    for (const f of flies) {
      const a = Math.max(0, Math.sin(realT * 2 * f.sp + f.ph)) * 0.8;
      if (a > 0.02) { tintGlow(f.x, f.y, 14, '255,230,120', a * 0.6); c.fillStyle = `rgba(255,250,200,${a})`; c.beginPath(); c.arc(f.x, f.y, 1.6, 0, TAU); c.fill(); }
    }
    for (const L of leaves) {
      c.save(); c.translate(L.x, L.y); c.rotate(L.rot); c.globalAlpha = L.a;
      c.fillStyle = L.col;
      c.beginPath(); c.moveTo(0, -L.s); c.quadraticCurveTo(L.s * 0.8, 0, 0, L.s); c.quadraticCurveTo(-L.s * 0.8, 0, 0, -L.s); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -L.s); c.lineTo(0, L.s * 1.3); c.stroke();
      c.restore();
    }
    for (const s of stains) {
      c.fillStyle = `rgba(${s.col},${0.3 * s.life / s.max})`;
      for (const b of s.blobs) { c.beginPath(); c.arc(s.x + b.dx, s.y + b.dy, b.r, 0, TAU); c.fill(); }
    }

    for (const p of pieces) {
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
      c.rotate(p.cut);
      const B = p.r * 2.5;
      c.beginPath(); p.side > 0 ? c.rect(-B, 0, 2 * B, B) : c.rect(-B, -B, 2 * B, B); c.clip();
      c.rotate(-p.cut);
      drawSprite(SPR[p.kind], p.r);
      c.save(); nutPath(c, p.r); c.clip(); c.rotate(p.cut);
      c.fillStyle = KINDS[p.kind].flesh;
      c.fillRect(-B, p.side > 0 ? 0 : -0.14 * p.r, 2 * B, 0.14 * p.r);
      c.restore();
      c.restore();
    }

    for (const o of objs) {
      if (o.kind === 'nest') {
        tintGlow(o.x, o.y, o.r * 1.9, '255,60,40', 0.28 + Math.sin(realT * 8) * 0.12);
      } else if (o.kind === 'gold') {
        tintGlow(o.x, o.y, o.r * 2, '255,210,80', 0.45 + Math.sin(realT * 6) * 0.12);
      } else if (o.kind === 'frost') {
        tintGlow(o.x, o.y, o.r * 1.8, '160,230,255', 0.35);
      }
      c.save(); c.translate(o.x, o.y); c.rotate(o.kind === 'nest' ? Math.sin(o.t * 3) * 0.3 : o.rot);
      drawSprite(SPR[o.kind], o.r);
      c.restore();
      if (o.kind === 'nest') {
        for (let i = 0; i < 3; i++) {
          const a = realT * (4 + i) + i * 2.1;
          drawWasp(o.x + Math.cos(a) * o.r * 1.35, o.y + Math.sin(a) * o.r * 0.8, o.r * 0.14, realT + i);
        }
      } else if (o.kind === 'gold' && Math.random() < 0.3) {
        sparkle(o.x + rand(-o.r, o.r), o.y + rand(-o.r, o.r), '255,235,150');
      }
    }

    for (const p of parts) {
      const a = Math.min(1, p.life / p.max * 1.5);
      if (p.type === 'chip') {
        c.save(); c.globalAlpha = a; c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col;
        c.fillRect(-p.s / 2, -p.s * 0.3, p.s, p.s * 0.6); c.restore();
      } else if (p.type === 'spark') {
        c.fillStyle = `rgba(${p.col},${a})`;
        star(c, p.x, p.y, p.s * a);
      } else if (p.type === 'ring') {
        const k = 1 - p.life / p.max;
        c.strokeStyle = `rgba(${p.col},${(1 - k) * 0.8})`; c.lineWidth = 4 * (1 - k) + 1;
        c.beginPath(); c.arc(p.x, p.y, p.r * (1 + k * 2.2), 0, TAU); c.stroke();
      } else if (p.type === 'slash') {
        const k = p.life / p.max, dx = Math.cos(p.ang) * p.len / 2, dy = Math.sin(p.ang) * p.len / 2;
        c.strokeStyle = `rgba(255,255,255,${k})`; c.lineWidth = 3 * k + 0.5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(p.x - dx, p.y - dy); c.lineTo(p.x + dx, p.y + dy); c.stroke();
      } else if (p.type === 'wasp') {
        c.globalAlpha = a; drawWasp(p.x, p.y, p.s, realT + p.ph); c.globalAlpha = 1;
      }
    }

    c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const p of popups) {
      const k = 1 - p.life / p.max;
      const sc = k < 0.15 ? 0.5 + k / 0.15 * 0.7 : k < 0.25 ? 1.2 - (k - 0.15) / 0.1 * 0.2 : 1;
      c.save(); c.globalAlpha = Math.min(1, p.life / p.max * 3);
      c.translate(p.x, p.y); c.scale(sc, sc);
      c.font = `900 ${p.size}px Heebo, system-ui, sans-serif`;
      c.lineWidth = p.size * 0.2; c.strokeStyle = 'rgba(40,14,4,.85)'; c.strokeText(p.text, 0, 0);
      c.fillStyle = p.col; c.fillText(p.text, 0, 0);
      c.restore();
    }
    c.restore();

    strokes.forEach(st => drawTrail(st.pts));
    for (const pts of fading) drawTrail(pts);

    if (slowT > 0) {
      const a = Math.min(1, slowT) * 0.55;
      const g = c.createRadialGradient(W / 2, H / 2, U * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, 'rgba(150,220,255,0)'); g.addColorStop(1, `rgba(150,220,255,${a})`);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    if (phase === 'dying') { c.fillStyle = 'rgba(20,0,10,.25)'; c.fillRect(0, 0, W, H); }
    if (flash > 0) { c.fillStyle = `rgba(${flashColor},${Math.min(1, flash) * 0.8})`; c.fillRect(0, 0, W, H); }
  }

  function drawTrail(pts) {
    const n = pts.length;
    if (n < 2) return;
    const c = ctx;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [w, col] of [[16, '255,150,50,.28'], [9, '255,200,110,.6'], [3.5, '255,255,240,1']]) {
      for (let i = 1; i < n; i++) {
        const age = Math.max(0, 1 - (realT - pts[i].t) / 0.13);
        const k = (i / (n - 1)) * age;
        if (k <= 0.02) continue;
        c.strokeStyle = `rgba(${col})`;
        c.lineWidth = w * k;
        c.beginPath(); c.moveTo(pts[i - 1].x, pts[i - 1].y); c.lineTo(pts[i].x, pts[i].y); c.stroke();
      }
    }
  }

  // ---------- public ----------
  window.AcornGame = {
    mount(container) {
      if (root && root.isConnected && container.contains(root)) return;
      if (root) this.unmount();
      container.innerHTML = '';
      phase = 'menu'; objs = []; pieces = []; parts = []; popups = []; stains = []; queue = []; menuT = 0.3;
      build(container);
    },
    unmount() {
      if (!root) return;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('ag-on', 'ag-playing');
      if (root.isConnected) root.remove();
      root = null;
      strokes.clear(); fading.length = 0;
    }
  };
})();
