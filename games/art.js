/* ציורים משותפים למשחקי הבלוטים (בלוטים, קן צרעות, עלים) וסאונד מסונתז.
   חושף window.AcornArt. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);

  const KINDS = {
    acorn: { nut: ['#f4bb72', '#b8692c', '#6a3412'], cap: ['#a07b53', '#5b3f24'], chips: ['#c97a35', '#7a4a22', '#f3dfb4'], flesh: '#f6e3b4' },
    gold:  { nut: ['#fff7c2', '#f2bf1d', '#946800'], cap: ['#f7d65a', '#9c7100'], chips: ['#ffe066', '#fff3b0', '#f2bf1d'], flesh: '#fff8d6' },
    frost: { nut: ['#f4fdff', '#8fdcf5', '#2a77a0'], cap: ['#dcf5fc', '#5aa3c4'], chips: ['#ffffff', '#bdeeff', '#7fd0ee'], flesh: '#f2fbff' }
  };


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

  // ---------- עוד פריטי יער (לשלישיית האלון) ----------
  function drawLeaf(c, r) {
    const R = [[0, -0.98], [0.3, -0.78], [0.2, -0.56], [0.56, -0.42], [0.38, -0.16], [0.72, 0.04], [0.48, 0.3], [0.62, 0.52], [0.28, 0.64], [0.12, 0.82], [0, 0.84]];
    const pts = R.concat(R.slice(0, -1).reverse().map(([x, y]) => [-x, y]));
    c.beginPath();
    c.moveTo(pts[0][0] * r, pts[0][1] * r);
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      c.quadraticCurveTo(x0 * r * 1.08, y0 * r, (x0 + x1) / 2 * r, (y0 + y1) / 2 * r);
    }
    c.closePath();
    const g = c.createRadialGradient(-0.2 * r, -0.2 * r, 0.05 * r, 0, 0, 1.1 * r);
    g.addColorStop(0, '#b6f07a'); g.addColorStop(0.55, '#40a849'); g.addColorStop(1, '#1b5e20');
    c.fillStyle = g; c.fill();
    c.lineWidth = 0.04 * r; c.strokeStyle = 'rgba(0,40,0,.4)'; c.stroke();
    c.strokeStyle = 'rgba(230,255,200,.55)'; c.lineCap = 'round';
    c.lineWidth = 0.06 * r;
    c.beginPath(); c.moveTo(0, 1.1 * r); c.lineTo(0, -0.85 * r); c.stroke();
    c.lineWidth = 0.035 * r;
    for (const [y, x] of [[-0.45, 0.4], [-0.05, 0.55], [0.35, 0.45]]) {
      c.beginPath(); c.moveTo(0, (y + 0.15) * r); c.lineTo(x * r, y * r); c.moveTo(0, (y + 0.15) * r); c.lineTo(-x * r, y * r); c.stroke();
    }
  }
  function drawBerries(c, r) {
    c.fillStyle = '#2f9e44';
    c.beginPath(); c.ellipse(0.22 * r, -0.78 * r, 0.32 * r, 0.14 * r, -0.5, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(-0.2 * r, -0.74 * r, 0.26 * r, 0.12 * r, 0.6, 0, TAU); c.fill();
    for (const [x, y] of [[0, -0.24], [-0.38, 0.32], [0.38, 0.32]]) {
      const g = c.createRadialGradient((x - 0.14) * r, (y - 0.14) * r, 0.03 * r, x * r, y * r, 0.46 * r);
      g.addColorStop(0, '#d0bfff'); g.addColorStop(0.5, '#7048e8'); g.addColorStop(1, '#2b1470');
      c.fillStyle = g; c.beginPath(); c.arc(x * r, y * r, 0.44 * r, 0, TAU); c.fill();
      c.lineWidth = 0.035 * r; c.strokeStyle = 'rgba(20,0,60,.4)'; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse((x - 0.16) * r, (y - 0.16) * r, 0.1 * r, 0.06 * r, -0.7, 0, TAU); c.fill();
      c.fillStyle = 'rgba(25,0,60,.7)'; star(c, (x + 0.1) * r, (y + 0.12) * r, 0.07 * r);
    }
  }
  function drawMushroom(c, r) {
    c.beginPath();
    c.moveTo(-0.26 * r, 0); c.quadraticCurveTo(-0.34 * r, 0.7 * r, -0.3 * r, 0.95 * r);
    c.quadraticCurveTo(0, 1.05 * r, 0.3 * r, 0.95 * r); c.quadraticCurveTo(0.34 * r, 0.7 * r, 0.26 * r, 0); c.closePath();
    let g = c.createLinearGradient(-0.3 * r, 0, 0.3 * r, 0);
    g.addColorStop(0, '#fff8e6'); g.addColorStop(1, '#d9c9a3');
    c.fillStyle = g; c.fill(); c.lineWidth = 0.035 * r; c.strokeStyle = 'rgba(80,60,30,.35)'; c.stroke();
    c.beginPath();
    c.moveTo(-0.95 * r, 0.15 * r);
    c.bezierCurveTo(-0.98 * r, -0.55 * r, -0.5 * r, -0.85 * r, 0, -0.86 * r);
    c.bezierCurveTo(0.5 * r, -0.85 * r, 0.98 * r, -0.55 * r, 0.95 * r, 0.15 * r);
    c.quadraticCurveTo(0, 0.02 * r, -0.95 * r, 0.15 * r); c.closePath();
    g = c.createRadialGradient(-0.3 * r, -0.5 * r, 0.05 * r, 0, -0.2 * r, 1.1 * r);
    g.addColorStop(0, '#ffa8a8'); g.addColorStop(0.5, '#e03131'); g.addColorStop(1, '#801515');
    c.fillStyle = g; c.fill(); c.lineWidth = 0.04 * r; c.strokeStyle = 'rgba(60,0,0,.4)'; c.stroke();
    c.fillStyle = '#fff5f0';
    for (const [x, y, s] of [[-0.5, -0.25, 0.13], [0, -0.58, 0.15], [0.48, -0.3, 0.12], [-0.12, -0.12, 0.09], [0.66, -0.02, 0.07], [-0.72, 0, 0.07]]) {
      c.beginPath(); c.ellipse(x * r, y * r, s * r, s * 0.8 * r, 0, 0, TAU); c.fill();
    }
  }
  let TILES = null;
  function tiles() {
    if (!TILES) {
      const s = sprites();
      TILES = [s.acorn, s.gold, s.frost, makeSprite(drawLeaf), makeSprite(drawBerries), makeSprite(drawMushroom)];
    }
    return TILES;
  }
  // מצייר ספרייט שנוצר ב-makeSprite, ממורכז על (0,0) ברדיוס r
  function drawSprite(ctx, spr, r) {
    const s = r / SR;
    ctx.drawImage(spr, -SR * s, -1.15 * SR * s, 2 * SR * s, 2.3 * SR * s);
  }

  // ---------- סאונד מסונתז (משותף, אותה הגדרת השתקה כמו בנינג'ה) ----------
  const snd = (() => {
    let actx = null, noiseBuf = null;
    const key = 'exp:acorn:muted';
    const muted = () => { try { return localStorage.getItem(key) === '1'; } catch (e) { return false; } };
    const setMuted = v => { try { localStorage.setItem(key, v ? '1' : '0'); } catch (e) {} };
    function ctx() {
      if (muted()) return null;
      if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
      if (actx.state === 'suspended') actx.resume();
      return actx;
    }
    function env(g, t, peak, dur) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    function tone(type, f0, f1, delay, dur, peak) {
      const a = ctx(); if (!a) return;
      const t = a.currentTime + (delay || 0);
      const o = a.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = a.createGain(); env(g, t, peak, dur);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
    }
    function hiss(type, freq, delay, dur, peak, sweepTo) {
      const a = ctx(); if (!a) return;
      const t = a.currentTime + (delay || 0);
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
    return { tone, hiss, muted, setMuted, unlock: ctx };
  })();

  const store = {
    get(k) { try { return localStorage.getItem('exp:acorn:' + k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem('exp:acorn:' + k, v); } catch (e) {} }
  };

  // ---------- עיצוב משותף לתפריטים של המשחקים (קידומת gx-) ----------
  const CSS = `
  body.gx-on { overflow: hidden; overscroll-behavior: none; }
  body.gh-ingame #tabbar { display: none !important; }
  .gx-root { position: fixed; inset: 0; z-index: 9; overflow: hidden; user-select: none; -webkit-user-select: none; color: #fff;
    background: radial-gradient(120% 70% at 50% 0%, #3d2358 0%, #1d1336 55%, #120c22 100%); }
  .gx-root *, .gx-root *::before, .gx-root *::after { box-sizing: border-box; }
  .gx-root [hidden] { display: none !important; }
  .gx-root button { font: inherit; cursor: pointer; color: inherit; }
  .gx-cv { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
  .gx-hud { position: absolute; inset: 0 0 auto 0; display: flex; align-items: center; gap: 8px;
    padding: calc(10px + env(safe-area-inset-top)) 12px 0; pointer-events: none; }
  .gx-hud > * { pointer-events: auto; }
  .gx-stat { flex: 1; min-width: 0; text-align: center; padding: 6px 4px; border-radius: 16px;
    background: rgba(20,12,40,.5); border: 1px solid rgba(255,255,255,.12); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); }
  .gx-stat small { display: block; font-size: .68rem; font-weight: 700; color: rgba(255,235,210,.65); line-height: 1.2; }
  .gx-stat b { display: block; font-size: 1.25rem; font-weight: 900; line-height: 1.15; color: #ffe9b8; font-variant-numeric: tabular-nums; transition: transform .15s; }
  .gx-stat b.bump { transform: scale(1.2); }
  .gx-stat.wide { flex: 1.5; }
  .gx-icon { flex: none; width: 44px; height: 44px; border-radius: 15px; border: 1px solid rgba(255,255,255,.18);
    background: rgba(20,12,40,.5); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); display: grid; place-items: center; padding: 0; }
  .gx-icon svg { width: 20px; height: 20px; }
  .gx-panel { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
    padding: 20px 16px calc(24px + env(safe-area-inset-bottom)); pointer-events: none; background: rgba(8,4,18,.35); }
  .gx-card { pointer-events: auto; width: min(400px, 100%); text-align: center; padding: 26px 22px 20px;
    border-radius: 28px; background: rgba(24,14,40,.62); border: 1px solid rgba(255,220,170,.18);
    -webkit-backdrop-filter: blur(16px) saturate(140%); backdrop-filter: blur(16px) saturate(140%);
    box-shadow: 0 30px 60px -20px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.1);
    animation: gx-in .45s cubic-bezier(.2,1.3,.4,1); max-height: 100%; overflow: auto; }
  @keyframes gx-in { from { opacity: 0; transform: translateY(24px) scale(.94); } }
  .gx-kicker { display: inline-block; font-size: .76rem; font-weight: 800; letter-spacing: .08em; color: #ffcf8a;
    background: rgba(255,170,60,.15); border: 1px solid rgba(255,170,60,.3); padding: 3px 12px; border-radius: 99px; }
  .gx-title { margin: 12px 0 4px; font-size: 2.5rem; font-weight: 900; line-height: 1; letter-spacing: -.03em; }
  .gx-title span { background: linear-gradient(180deg, var(--g1, #ffe7a8), var(--g2, #f39c3d) 60%, var(--g3, #c1521e));
    -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 3px 0 rgba(30,10,20,.6)); font-size: 1.2em; }
  .gx-sub { margin: 8px 0 16px; color: rgba(255,240,220,.78); font-size: .95rem; line-height: 1.45; }
  .gx-legend { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 18px; }
  .gx-legend div { padding: 10px 4px 8px; border-radius: 16px; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.08); }
  .gx-legend img { width: 40px; height: 40px; display: block; margin: 0 auto 4px; object-fit: contain; animation: gx-bob 2.4s ease-in-out infinite; }
  .gx-legend div:nth-child(2) img { animation-delay: -.8s; } .gx-legend div:nth-child(3) img { animation-delay: -1.6s; }
  @keyframes gx-bob { 50% { transform: translateY(-4px) rotate(6deg); } }
  .gx-legend b { display: block; font-size: .82rem; }
  .gx-legend span { display: block; font-size: .72rem; color: rgba(255,240,220,.65); line-height: 1.3; }
  .gx-btns { display: grid; gap: 10px; }
  .gx-btn { border-radius: 18px; padding: 13px 16px; font-weight: 800; font-size: 1.08rem;
    background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.16); display: flex; align-items: center; justify-content: center; gap: 10px;
    transition: transform .12s, filter .2s; }
  .gx-btn small { font-weight: 600; font-size: .78rem; opacity: .75; }
  .gx-btn.primary { background: linear-gradient(135deg, var(--b1, #ffb347), var(--b2, #e8590c) 70%, var(--b3, #b83b0b)); border-color: rgba(255,220,170,.5);
    box-shadow: 0 10px 24px -8px var(--b2, rgba(232,89,12,.7)), inset 0 1px 0 rgba(255,255,255,.35); }
  .gx-btn:hover { filter: brightness(1.08); } .gx-btn:active { transform: scale(.97); }
  .gx-mute { margin-top: 12px; background: none; border: 0; color: rgba(255,240,220,.6); font-size: .85rem; font-weight: 600; display: inline-flex; gap: 6px; align-items: center; }
  .gx-mute svg { width: 16px; height: 16px; }
  .gx-big { font-size: 4.2rem; font-weight: 900; line-height: 1; margin: 12px 0 4px; color: #ffe9b8;
    text-shadow: 0 3px 0 #7a3d12, 0 8px 30px rgba(255,170,60,.5); }
  .gx-new { display: inline-block; margin-top: 8px; padding: 4px 14px; border-radius: 99px; font-weight: 900; font-size: .9rem; color: #3a1d00;
    background: linear-gradient(90deg, #ffe066, #ffb347, #ffe066); background-size: 200% 100%; animation: gx-shine 1.4s linear infinite; }
  @keyframes gx-shine { to { background-position: -200% 0; } }
  .gx-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 18px 0; }
  .gx-stats div { padding: 10px 4px; border-radius: 16px; background: rgba(255,255,255,.06); }
  .gx-stats b { display: block; font-size: 1.4rem; font-weight: 900; }
  .gx-stats span { font-size: .72rem; color: rgba(255,240,220,.65); }
  `;
  function injectCss() {
    if (document.getElementById('gx-style')) return;
    const st = document.createElement('style'); st.id = 'gx-style'; st.textContent = CSS;
    document.head.appendChild(st);
  }
  const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    back: ic('<path d="M9 6l6 6-6 6"/>'),
    pause: ic('<path d="M9 5v14M15 5v14"/>'),
    on: ic('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9a4 4 0 0 1 0 6"/>'),
    off: ic('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 5M22 9l-5 5"/>')
  };
  const muteLabel = () => snd.muted() ? `${ICONS.off} הצליל כבוי` : `${ICONS.on} הצליל פועל`;
  // הקפצה קטנה למספר שהשתנה
  function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); setTimeout(() => el.classList.remove('bump'), 150); }

  // שולח תוצאה ללוח השיאים (דרך מסך המשחקים) ומציג את השורה שחזרה באלמנט
  function report(game, score, el) {
    let text = '';
    try { text = window.AcornGames && window.AcornGames.report ? window.AcornGames.report(game, score) : ''; } catch (e) { text = ''; }
    if (el) { el.textContent = text; el.hidden = !text; }
    return text;
  }

  // ---------- גיבור הבלוט: בלוט עם פרצוף (לקופץ, לרץ ולמבצר) ----------
  // mood: happy | scared | angry | dizzy | focus. look: [x, y] בין -1 ל-1 (לאן מסתכלים)
  function drawHero(c, r, mood, t, look, kind) {
    const S = sprites();
    drawSprite(c, S[kind || 'acorn'], r);
    const lx = look ? look[0] * 0.05 * r : 0, ly = look ? look[1] * 0.05 * r : 0;
    const blink = mood !== 'scared' && mood !== 'dizzy' && ((t || 0) % 3.3) < 0.13;
    for (const sx of [-1, 1]) {
      const ex = sx * 0.27 * r, ey = 0.36 * r;
      if (mood === 'dizzy') {
        c.strokeStyle = '#2a1408'; c.lineWidth = 0.07 * r; c.lineCap = 'round';
        c.beginPath(); c.moveTo(ex - 0.09 * r, ey - 0.09 * r); c.lineTo(ex + 0.09 * r, ey + 0.09 * r);
        c.moveTo(ex + 0.09 * r, ey - 0.09 * r); c.lineTo(ex - 0.09 * r, ey + 0.09 * r); c.stroke();
        continue;
      }
      if (blink) {
        c.strokeStyle = '#2a1408'; c.lineWidth = 0.06 * r; c.lineCap = 'round';
        c.beginPath(); c.moveTo(ex - 0.12 * r, ey); c.quadraticCurveTo(ex, ey + 0.07 * r, ex + 0.12 * r, ey); c.stroke();
      } else {
        c.fillStyle = '#fffaf0';
        c.beginPath(); c.ellipse(ex, ey, 0.16 * r, mood === 'scared' ? 0.22 * r : 0.19 * r, 0, 0, TAU); c.fill();
        c.lineWidth = 0.025 * r; c.strokeStyle = 'rgba(60,30,10,.4)'; c.stroke();
        c.fillStyle = '#2a1408';
        c.beginPath(); c.arc(ex + lx, ey + ly + 0.02 * r, mood === 'scared' ? 0.055 * r : 0.09 * r, 0, TAU); c.fill();
        c.fillStyle = '#fff';
        c.beginPath(); c.arc(ex + lx + 0.035 * r, ey + ly - 0.02 * r, 0.03 * r, 0, TAU); c.fill();
      }
      if (mood === 'angry' || mood === 'focus') {
        c.strokeStyle = '#3b1d0a'; c.lineWidth = 0.075 * r; c.lineCap = 'round';
        c.beginPath(); c.moveTo(ex + sx * 0.17 * r, ey - 0.24 * r); c.lineTo(ex - sx * 0.12 * r, ey - (mood === 'angry' ? 0.13 : 0.19) * r); c.stroke();
      }
    }
    c.fillStyle = 'rgba(255,110,110,.35)';
    for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * 0.44 * r, 0.6 * r, 0.1 * r, 0.065 * r, 0, 0, TAU); c.fill(); }
    c.strokeStyle = '#3b1d0a'; c.fillStyle = '#7a2418'; c.lineWidth = 0.055 * r; c.lineCap = 'round';
    if (mood === 'scared' || mood === 'dizzy') {
      c.beginPath(); c.ellipse(0, 0.7 * r, 0.08 * r, 0.11 * r, 0, 0, TAU); c.fill();
    } else if (mood === 'angry') {
      c.beginPath(); c.moveTo(-0.14 * r, 0.7 * r); c.quadraticCurveTo(0, 0.62 * r, 0.14 * r, 0.7 * r); c.stroke();
    } else if (mood === 'focus') {
      c.beginPath(); c.moveTo(-0.1 * r, 0.66 * r); c.lineTo(0.1 * r, 0.66 * r); c.stroke();
    } else {
      c.beginPath(); c.arc(0, 0.56 * r, 0.16 * r, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    }
  }

  window.AcornArt = { drawHero, report, TAU, rand, KINDS, SR, SS, nutPath, capPath, star, drawAcorn, drawNest, makeSprite, sprites, tiles, drawSprite, snd, store,
    injectCss, ICONS, muteLabel, bump };
})();
