/* בלוט רץ: בלוט עם רגליים קטנות רץ על ענפים בצמרת היער. קופצים מעל קוצים ופערים, וגולשים מתחת לקורים.
   חושף window.AcornRun = { mount(container, onExit), unmount(), thumb(ctx, w, h) }. */
(function () {
  'use strict';
  const A = window.AcornArt;
  const { TAU, rand, snd, store, ICONS } = A;

  const G = 38, JUMP = 13.2, JUMP2 = 11.5, R = 0.42, LEG = 0.28, HERO_X = 0.24;
  let root, cv, ctx, W = 0, H = 0, DPR = 1, S = 40, VWU = 10, BASE = 0;
  let raf = 0, lastNow = 0, t = 0, onExit = null;
  let phase = 'menu', hero, segs = [], obs = [], items = [], parts = [], popups = [], camX = 0, camY = 0, genX = 0;
  let dist = 0, bonus = 0, dews = 0, stomps = 0, speed = 7, hintT = 0, dayT = 0;
  const el = {};
  const best = () => +(store.get('run-best') || 0);
  const score = () => Math.floor(dist) + bonus;

  // ---------- world ----------
  function reset() {
    hero = { x: 0, y: 0, vy: 0, ground: true, jumps: 0, slide: 0, slam: false, dead: 0, shield: 0, magnet: 0, spin: 0, roll: 0, run: 0, wantSlide: 0 };
    segs = [{ x0: -30, x1: 22, y: 0 }]; genX = 22;
    obs = []; items = []; parts = []; popups = [];
    camX = -VWU * HERO_X; camY = 0; dist = 0; bonus = 0; dews = 0; stomps = 0; speed = 7; hintT = 4.5;
    gen();
  }
  function gen() {
    while (genX < camX + VWU + 25) {
      const prev = segs[segs.length - 1];
      let y = prev.y;
      if (Math.random() < 0.32) y = Math.max(0, Math.min(3, y + (Math.random() < 0.5 ? 1 : -1)));
      let gap = rand(1.4, Math.min(4.3, 0.31 * speed));
      if (y > prev.y) gap *= 0.75;
      const len = rand(7, 16) * (1 + speed / 30);
      const seg = { x0: genX + gap, x1: genX + gap + len, y };
      // טיפות מעל הפער
      if (Math.random() < 0.6) for (let i = 0; i < 5; i++) {
        const k = i / 4, x = genX - 0.4 + (gap + 0.8) * k;
        items.push({ k: 'dew', x, y: Math.max(prev.y, y) + 1.2 + Math.sin(k * Math.PI) * 1.4 });
      }
      segs.push(seg); genX = seg.x1;
      populate(seg);
    }
  }
  function populate(seg) {
    const p = Math.min(0.55, 0.22 + dist / 2200);
    let x = seg.x0 + 2.6;
    while (x < seg.x1 - 2.4) {
      const r = Math.random();
      if (dist + (x - hero.x) > 25 && r < p) {
        const q = Math.random(), late = dist > 70;
        let o;
        if (late && q < 0.22) o = { k: 'web', x, w: 1.2, y0: seg.y + 0.95, y1: seg.y + 4 };
        else if (late && q < 0.36) o = { k: 'log', x, w: 1.8, y0: seg.y + 0.95, y1: seg.y + 1.55 };
        else if (q < 0.62) o = { k: 'thorn', x, w: 1.0, y0: seg.y, y1: seg.y + 0.75 };
        else o = { k: 'beetle', x, w: 0.9, y0: seg.y, y1: seg.y + 0.55, vx: -1.4, seg, alive: true };
        obs.push(o);
        if (o.k === 'thorn' && Math.random() < 0.5) for (let i = 0; i < 3; i++) items.push({ k: 'dew', x: x - 0.8 + i * 0.8, y: seg.y + 2.1 + (i === 1 ? 0.35 : 0) });
        x += Math.max(5, speed * 0.8);
      } else if (r < p + 0.22) {
        for (let i = 0; i < 4; i++) items.push({ k: 'dew', x: x + i * 0.8, y: seg.y + 0.65 });
        x += 4;
      } else x += 2.2;
    }
    if (Math.random() < 0.09 && dist > 40) items.push({ k: Math.random() < 0.5 ? 'shield' : 'magnet', x: (seg.x0 + seg.x1) / 2, y: seg.y + 1.8 });
  }
  const segAt = x => segs.find(s => x >= s.x0 - 0.2 && x <= s.x1 + 0.2);

  // ---------- actions ----------
  function jump() {
    if (phase !== 'play' || hero.dead) return;
    if (hero.ground) { hero.vy = JUMP; hero.ground = false; hero.jumps = 1; hero.slide = 0; snd.tone('triangle', 380, 760, 0, 0.1, 0.07); }
    else if (hero.jumps < 2) { hero.vy = JUMP2; hero.jumps = 2; hero.spin = 1; hero.slam = false; snd.tone('triangle', 520, 1040, 0, 0.1, 0.07); puff(hero.x, hero.y, '255,255,255', 6); }
  }
  function slide() {
    if (phase !== 'play' || hero.dead) return;
    if (hero.ground) { if (hero.slide <= 0) snd.hiss('bandpass', 700, 0, 0.25, 0.08, 300); hero.slide = 0.75; }
    else { hero.slam = true; hero.vy = Math.min(hero.vy, -18); hero.wantSlide = 0.4; }
  }
  function hit() {
    if (hero.shield > 0) {
      hero.shield = 0; popup(hero.x, hero.y + 2, 'הבועה הצילה!', '#a5d8ff');
      snd.tone('sine', 900, 300, 0, 0.3, 0.1); puff(hero.x, hero.y + 0.6, '180,225,255', 16);
      hero.inv = 1.2;
      return;
    }
    hero.dead = 1; hero.vy = 9; hero.ground = false;
    snd.tone('sawtooth', 500, 80, 0, 0.7, 0.08);
    try { navigator.vibrate && navigator.vibrate(120); } catch (e) {}
  }

  // ---------- flow ----------
  function start() {
    reset(); phase = 'play'; showPanel(null);
    el.best.textContent = best();
    snd.unlock();
    [392, 523, 659, 784].forEach((f, i) => snd.tone('triangle', f, f, i * 0.07, 0.14, 0.09));
  }
  function gameOver() {
    phase = 'over';
    const s = score(), prev = best(), isNew = s > prev;
    if (isNew) store.set('run-best', s);
    el.o.score.textContent = s;
    el.o.dist.textContent = Math.floor(dist) + ' מ׳';
    el.o.dews.textContent = dews;
    el.o.best.textContent = Math.max(prev, s);
    el.o.isNew.hidden = !isNew || !s;
    A.report('run', s, el.o.lb);
    showPanel('over');
    [523, 392, 330, 262].forEach((f, i) => snd.tone('triangle', f, f, i * 0.12, 0.3, 0.12));
  }
  function pause() { if (phase === 'play') { phase = 'paused'; showPanel('pause'); } }
  function resume() { if (phase === 'paused') { phase = 'play'; showPanel(null); lastNow = performance.now(); } }

  // ---------- update ----------
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, Math.max(0, (now - lastNow) / 1000));
    lastNow = now; t += dt;
    if (phase !== 'paused') update(dt);
    draw();
  }

  function update(dt) {
    dayT += dt;
    const play = phase === 'play';
    const auto = phase === 'menu';
    if (play || auto) {
      if (!hero.dead) {
        if (play) speed = Math.min(14.5, 7 + dist / 110);
        const dx = speed * dt;
        hero.x += dx;
        if (play) dist += dx;
        hero.run += dx * 2.4;
      }
      const prevY = hero.y;
      hero.vy -= G * dt * (hero.dead ? 0.8 : 1);
      hero.y += hero.vy * dt;
      hero.spin = Math.max(0, hero.spin - dt * 2.6);
      hero.slide = Math.max(0, hero.slide - dt);
      hero.inv = Math.max(0, (hero.inv || 0) - dt);
      hero.shield = Math.max(0, hero.shield - dt);
      hero.magnet = Math.max(0, hero.magnet - dt);
      if (hero.slide > 0 || !hero.ground) hero.roll += speed * dt / R;
      // נחיתה
      const sg = !hero.dead && segAt(hero.x);
      hero.ground = false;
      if (sg && hero.vy <= 0 && prevY >= sg.y - 0.05 && hero.y <= sg.y) {
        hero.y = sg.y; hero.vy = 0; hero.ground = true; hero.jumps = 0;
        if (hero.slam) { hero.slam = false; puff(hero.x, hero.y, '220,200,160', 8); if (hero.wantSlide > 0) hero.slide = 0.75; }
      }
      hero.wantSlide = Math.max(0, hero.wantSlide - dt);
      if (auto) { // הדגמה בתפריט: קופץ לבד
        const next = obs.find(o => o.x > hero.x && o.x - hero.x < 2.2);
        const nseg = segAt(hero.x + 1.6);
        if (hero.ground && ((next && (next.k === 'thorn' || next.k === 'beetle')) || !nseg)) jump();
        if (next && (next.k === 'web' || next.k === 'log') && hero.ground) slide();
      }
      // מכשולים
      const tall = hero.slide > 0 ? 0.72 : 1.12;
      const hx0 = hero.x - 0.32, hx1 = hero.x + 0.32, hy0 = hero.y, hy1 = hero.y + tall;
      for (const o of obs) {
        if (o.k === 'beetle' && o.alive) { o.x += o.vx * dt; if (o.x < o.seg.x0 + 0.5 || o.x > o.seg.x1 - 0.5) o.vx *= -1; }
        if (o.k === 'beetle' && !o.alive) { o.fall = (o.fall || 0) + dt; continue; }
        if (hero.dead || o.done) continue;
        const ox0 = o.x - o.w / 2, ox1 = o.x + o.w / 2;
        if (hx1 < ox0 || hx0 > ox1 || hy1 < o.y0 || hy0 > o.y1) continue;
        if (o.k === 'beetle' && hero.vy < 0 && prevY >= o.y1 - 0.15) {
          o.alive = false; hero.vy = JUMP * 0.8; hero.jumps = 1; stomps++; bonus += 50;
          popup(o.x, o.y1 + 0.8, 'דריכה! ‎+50', '#9dffb0'); snd.tone('square', 500, 1000, 0, 0.12, 0.07);
          continue;
        }
        if (hero.inv > 0) continue;
        if (auto) { o.done = true; continue; }
        o.done = true;
        hit();
      }
      // פריטים
      for (const it of items) {
        if (it.got) continue;
        if (hero.magnet > 0 && it.k === 'dew') {
          const dx2 = hero.x - it.x, dy2 = hero.y + 0.6 - it.y, d = Math.hypot(dx2, dy2);
          if (d < 4.5) { it.x += dx2 / d * 14 * dt; it.y += dy2 / d * 14 * dt; }
        }
        if (Math.abs(it.x - hero.x) < 0.6 && it.y > hero.y - 0.2 && it.y < hero.y + tall + 0.3 && !hero.dead) {
          it.got = true;
          if (!play) continue;
          if (it.k === 'dew') { dews++; bonus += 10; snd.tone('sine', 1300 + (dews % 5) * 90, 1900, 0, 0.06, 0.05); puff(it.x, it.y, '165,216,255', 3); }
          else if (it.k === 'shield') { hero.shield = 15; popup(it.x, it.y + 0.6, 'בועת הגנה!', '#a5d8ff'); snd.tone('sine', 600, 1200, 0, 0.3, 0.1); }
          else { hero.magnet = 7; popup(it.x, it.y + 0.6, 'מגנט טיפות!', '#ffe066'); [659, 880, 1175].forEach((f, i) => snd.tone('sine', f, f, i * 0.05, 0.15, 0.08)); }
          updateHud();
        }
      }
      items = items.filter(i => !i.got && i.x > camX - 3);
      obs = obs.filter(o => o.x > camX - 4);
      segs = segs.filter(s => s.x1 > camX - 10);
      if (hero.dead) { hero.dead += dt; if (hero.dead > 1.4 && play) gameOver(); }
      if (hero.y < -6 && !hero.dead) { if (play) gameOver(); else reset(); }
      if (play && hero.y < -2 && !hero.dead) { hero.dead = 1; snd.tone('sine', 700, 120, 0, 0.6, 0.08); }
      camX = hero.x - VWU * HERO_X;
      const groundY = (segAt(hero.x) || { y: camY }).y;
      camY += (Math.max(0, groundY) - camY) * Math.min(1, dt * 3);
      gen();
      if (play) updateHud();
      hintT = Math.max(0, hintT - dt);
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 6 * dt;
    }
    for (let i = popups.length - 1; i >= 0; i--) { const p = popups[i]; p.life -= dt; p.y += 0.9 * dt; if (p.life <= 0) popups.splice(i, 1); }
  }
  function puff(x, y, col, n) { for (let i = 0; i < n; i++) parts.push({ x, y: y + 0.2, vx: rand(-2.5, 2.5), vy: rand(0.5, 3), life: rand(0.3, 0.6), max: 0.6, col, s: rand(0.06, 0.14) }); }
  function popup(x, y, text, col) { popups.push({ x, y, text, col, life: 1.1, max: 1.1 }); }

  // ---------- draw ----------
  const X = x => (x - camX) * S, Y = y => BASE - (y - camY) * S;
  const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const SKIES = [['#ffd3a5', '#fff4e0'], ['#7cc8f2', '#e6f6ff'], ['#ff8f6b', '#ffd7a8'], ['#1a1c4a', '#3e2b6e']];
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mix(a, b, k) { const x = hexRgb(a), y = hexRgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`; }

  function drawBg(c) {
    const cyc = (dayT / 40) % 4, i = Math.floor(cyc), k = cyc - i, j = (i + 1) % 4;
    const night = i === 3 ? 1 - k : i === 2 ? k : 0;
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mix(SKIES[i][0], SKIES[j][0], k)); g.addColorStop(1, mix(SKIES[i][1], SKIES[j][1], k));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (night > 0.1) for (let n = 0; n < 50; n++) { c.fillStyle = `rgba(255,255,255,${night * hash(n) * 0.9})`; c.fillRect(hash(n + 1) * W, hash(n + 2) * H * 0.6, 1.5, 1.5); }
    // שמש / ירח
    c.fillStyle = night > 0.5 ? 'rgba(255,250,220,.9)' : 'rgba(255,240,180,.85)';
    c.beginPath(); c.arc(W * 0.78, H * 0.18, S * 0.9, 0, TAU); c.fill();
    // גבעות רחוקות
    const layer = (par, col, amp, base, freq) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) { const wx = (x / S + camX * par); c.lineTo(x, H * base - (Math.sin(wx * freq) * amp + Math.sin(wx * freq * 2.3 + 1) * amp * 0.4) * S); }
      c.lineTo(W, H); c.fill();
    };
    layer(0.1, night > 0.5 ? '#2a2850' : '#9fc5a8', 1.4, 0.55, 0.25);
    layer(0.25, night > 0.5 ? '#1f2140' : '#6f9f7c', 1.2, 0.68, 0.4);
    // גזעים ברקע
    const par = 0.45, spacing = 4.5;
    const first = Math.floor(camX * par / spacing) - 1;
    for (let n = first; n < first + VWU * par / spacing + VWU / spacing + 3; n++) {
      const wx = n * spacing + hash(n) * 2;
      const x = (wx - camX * par) * S;
      if (x < -S * 3 || x > W + S * 3) continue;
      const tw = S * (0.7 + hash(n + 5) * 0.6);
      c.fillStyle = night > 0.5 ? 'rgba(20,18,40,.8)' : 'rgba(90,60,40,.55)';
      c.fillRect(x - tw / 2, 0, tw, H);
      c.fillStyle = night > 0.5 ? 'rgba(25,40,40,.7)' : 'rgba(70,120,60,.55)';
      for (let m = 0; m < 3; m++) { c.beginPath(); c.arc(x + (hash(n + m) - 0.5) * S * 3, H * (0.08 + hash(n * 3 + m) * 0.2), S * (1.4 + hash(n + m * 7) * 1.2), 0, TAU); c.fill(); }
    }
    // עומק מתחת לענפים
    const dg = c.createLinearGradient(0, H * 0.75, 0, H);
    dg.addColorStop(0, 'rgba(20,30,15,0)'); dg.addColorStop(1, 'rgba(15,25,10,.75)');
    c.fillStyle = dg; c.fillRect(0, H * 0.75, W, H * 0.25);
    return night;
  }

  function drawSeg(c, s) {
    const x0 = X(s.x0), x1 = X(s.x1), y = Y(s.y), th = S * 0.62;
    if (x1 < -20 || x0 > W + 20) return;
    const g = c.createLinearGradient(0, y, 0, y + th);
    g.addColorStop(0, '#8a5a2b'); g.addColorStop(1, '#4a2c12');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(x0 + th / 2, y); c.lineTo(x1 - th / 2, y); c.arc(x1 - th / 2, y + th / 2, th / 2, -Math.PI / 2, Math.PI / 2); c.lineTo(x0 + th / 2, y + th); c.arc(x0 + th / 2, y + th / 2, th / 2, Math.PI / 2, Math.PI * 1.5); c.fill();
    c.strokeStyle = 'rgba(40,20,5,.35)'; c.lineWidth = 1.5;
    for (let wx = Math.ceil(s.x0); wx < s.x1 - 0.5; wx += 1.3) { const x = X(wx + hash(wx) * 0.5); c.beginPath(); c.moveTo(x, y + th * 0.3); c.lineTo(x + S * 0.5, y + th * 0.45); c.stroke(); }
    c.fillStyle = '#5fae4a';
    c.fillRect(x0 + th / 2, y - 2, x1 - x0 - th, 4);
    for (let wx = Math.ceil(s.x0 + 0.5); wx < s.x1 - 0.5; wx += 2.1) {
      const x = X(wx + hash(wx * 3));
      c.fillStyle = hash(wx) > 0.5 ? '#74b816' : '#4caf50';
      c.beginPath(); c.ellipse(x, y - S * 0.06, S * 0.28, S * 0.12, hash(wx) - 0.5, 0, TAU); c.fill();
    }
    // ענף שיורד מהקצה כלפי מטה (גבעול)
    c.strokeStyle = '#4a2c12'; c.lineWidth = S * 0.25; c.lineCap = 'round';
    c.beginPath(); c.moveTo(X((s.x0 + s.x1) / 2), y + th * 0.8); c.quadraticCurveTo(X((s.x0 + s.x1) / 2 + 1), y + th + S * 2, X((s.x0 + s.x1) / 2 + 0.4), H + 20); c.stroke();
  }

  function drawObs(c, o) {
    const x = X(o.x);
    if (x < -S * 2 || x > W + S * 2) return;
    if (o.k === 'thorn') {
      const y = Y(o.y0), w = o.w * S, h = (o.y1 - o.y0) * S;
      c.fillStyle = '#2b5d2b';
      c.beginPath(); c.ellipse(x, y - h * 0.4, w / 2, h * 0.5, 0, 0, TAU); c.fill();
      c.fillStyle = '#e8e2c8';
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + i / 8 * Math.PI, bx = x + Math.cos(a) * w * 0.45, by = y - h * 0.4 + Math.sin(a) * h * 0.5;
        c.beginPath(); c.moveTo(bx - 3, by); c.lineTo(bx + Math.cos(a) * S * 0.22, by + Math.sin(a) * S * 0.22); c.lineTo(bx + 3, by); c.fill();
      }
      c.fillStyle = '#e03131'; for (const d of [-0.2, 0.15]) { c.beginPath(); c.arc(x + d * w, y - h * 0.55, S * 0.07, 0, TAU); c.fill(); }
    } else if (o.k === 'beetle') {
      const y = Y(o.y0) + (o.fall ? o.fall * o.fall * S * 20 : 0), w = o.w * S;
      c.save(); c.translate(x, y - S * 0.28); if (o.fall) c.rotate(Math.PI);
      if (o.vx > 0) c.scale(-1, 1);
      c.strokeStyle = '#1a1a1a'; c.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const lp = Math.sin(t * 16 + i * 2) * S * 0.06; c.beginPath(); c.moveTo((i - 1) * w * 0.25, 0); c.lineTo((i - 1) * w * 0.3 + lp, S * 0.28); c.stroke(); }
      const g = c.createRadialGradient(-w * 0.1, -S * 0.15, 1, 0, 0, w * 0.55);
      g.addColorStop(0, '#5ad1a0'); g.addColorStop(1, '#0b5e45');
      c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, w * 0.5, S * 0.26, 0, Math.PI, 0); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.moveTo(0, -S * 0.26); c.lineTo(0, 0); c.stroke();
      c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(-w * 0.52, -S * 0.04, S * 0.13, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-w * 0.57, -S * 0.08, S * 0.04, 0, TAU); c.fill();
      c.restore();
    } else if (o.k === 'web') {
      const y0 = Y(o.y0), y1 = Y(o.y1), w = o.w * S, cx = x, cy = (y0 + y1) / 2 + S * 0.4;
      c.strokeStyle = 'rgba(245,245,255,.85)'; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(cx, y1 - S); c.lineTo(cx, y0); c.stroke();
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * w * 0.7, cy + Math.sin(a) * (y0 - cy)); c.stroke(); }
      for (let r = 1; r <= 3; r++) {
        c.beginPath();
        for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU, px = cx + Math.cos(a) * w * 0.7 * r / 3, py = cy + Math.sin(a) * (y0 - cy) * r / 3; i ? c.lineTo(px, py) : c.moveTo(px, py); }
        c.stroke();
      }
      const sy = cy + Math.sin(t * 2) * S * 0.15;
      c.fillStyle = '#222'; c.beginPath(); c.arc(cx, sy, S * 0.16, 0, TAU); c.fill();
      c.strokeStyle = '#222'; c.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { c.beginPath(); c.moveTo(cx, sy); c.quadraticCurveTo(cx + e * S * 0.25, sy - S * 0.15 + i * S * 0.08, cx + e * S * 0.32, sy + i * S * 0.08); c.stroke(); }
      c.fillStyle = '#ff6b6b'; for (const e of [-1, 1]) { c.beginPath(); c.arc(cx + e * S * 0.06, sy - S * 0.05, S * 0.035, 0, TAU); c.fill(); }
    } else if (o.k === 'log') {
      const y0 = Y(o.y0), y1 = Y(o.y1), w = o.w * S, h = y0 - y1;
      c.strokeStyle = '#3b2410'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - w * 0.35, y1); c.lineTo(x - w * 0.35, 0); c.moveTo(x + w * 0.35, y1); c.lineTo(x + w * 0.35, 0); c.stroke();
      const g = c.createLinearGradient(0, y1, 0, y0);
      g.addColorStop(0, '#9a6532'); g.addColorStop(1, '#5a3615');
      c.fillStyle = g; c.beginPath(); c.ellipse(x, y1 + h / 2, w / 2, h / 2, 0, 0, TAU); c.fill();
      c.fillStyle = '#c8914f'; c.beginPath(); c.ellipse(x + w / 2 - h * 0.25, y1 + h / 2, h * 0.25, h * 0.45, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(90,50,20,.6)'; c.beginPath(); c.ellipse(x + w / 2 - h * 0.25, y1 + h / 2, h * 0.12, h * 0.22, 0, 0, TAU); c.stroke();
    }
  }

  function drawItem(c, it) {
    const x = X(it.x), y = Y(it.y) + Math.sin(t * 4 + it.x) * S * 0.05;
    if (x < -30 || x > W + 30) return;
    if (it.k === 'dew') {
      const s = S * 0.17;
      c.fillStyle = 'rgba(110,195,255,.95)';
      c.beginPath(); c.moveTo(x, y - 1.4 * s); c.quadraticCurveTo(x + 1.1 * s, y, x, y + s); c.quadraticCurveTo(x - 1.1 * s, y, x, y - 1.4 * s); c.fill();
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(x - 0.3 * s, y - 0.1 * s, 0.18 * s, 0.3 * s, 0.3, 0, TAU); c.fill();
    } else if (it.k === 'shield') {
      c.strokeStyle = 'rgba(150,215,255,.9)'; c.lineWidth = 2.5; c.fillStyle = 'rgba(150,215,255,.25)';
      c.beginPath(); c.arc(x, y, S * 0.38, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(x - S * 0.13, y - S * 0.13, S * 0.08, S * 0.05, -0.7, 0, TAU); c.fill();
    } else {
      const g = c.createRadialGradient(x, y, 0, x, y, S * 0.8);
      g.addColorStop(0, 'rgba(255,215,80,.55)'); g.addColorStop(1, 'rgba(255,215,80,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, S * 0.8, 0, TAU); c.fill();
      c.save(); c.translate(x, y); c.rotate(Math.sin(t * 3) * 0.3); c.scale(S / 40, S / 40);
      c.fillStyle = '#f2bf1d';
      c.beginPath(); c.moveTo(0, -14);
      for (let i = 1; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 7 : 14; c.lineTo(Math.cos(a) * rr * 0.9, Math.sin(a) * rr); }
      c.fill();
      c.strokeStyle = '#9a6c00'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 16); c.lineTo(0, -10); c.stroke();
      c.restore();
    }
  }

  function drawHeroAt(c, h, night) {
    const x = X(h.x), feet = Y(h.y);
    const rolling = h.slide > 0 || h.dead || (!h.ground && h.jumps === 2 && h.spin > 0);
    c.save();
    if (rolling) {
      const r = (h.slide > 0 ? 0.36 : R) * S;
      c.translate(x, feet - r * 1.05);
      c.rotate(h.dead ? t * 12 : h.slide > 0 ? h.roll : (1 - h.spin) * TAU);
      A.drawHero(c, r, h.dead ? 'dizzy' : 'focus', t);
    } else {
      const r = R * S, cy = feet - LEG * S - 1.08 * r;
      // רגליים
      const ph = h.run, air = !h.ground;
      c.strokeStyle = '#5a3615'; c.lineWidth = S * 0.075; c.lineCap = 'round';
      for (const e of [0, Math.PI]) {
        const sw = air ? (e ? 0.5 : -0.3) : Math.sin(ph + e) * 0.6;
        const hipX = x + (e ? 0.1 : -0.1) * S, hipY = cy + r * 0.95;
        const fx = hipX + Math.sin(sw) * LEG * S, fy = hipY + Math.cos(sw) * LEG * S * (air ? 0.8 : 1);
        c.beginPath(); c.moveTo(hipX, hipY); c.lineTo(fx, fy); c.stroke();
        c.fillStyle = '#e03131'; c.beginPath(); c.ellipse(fx + S * 0.05, fy, S * 0.1, S * 0.06, 0, 0, TAU); c.fill();
      }
      c.translate(x, cy + (h.ground ? Math.abs(Math.sin(ph)) * -S * 0.04 : 0));
      c.rotate(air ? -0.1 : 0.06);
      A.drawHero(c, r, air ? 'happy' : 'focus', t, [1, air ? -0.4 : 0]);
    }
    c.restore();
    if (h.shield > 0) {
      const blink = h.shield < 2 && Math.floor(t * 8) % 2;
      if (!blink) {
        c.strokeStyle = 'rgba(150,215,255,.8)'; c.lineWidth = 2.5; c.fillStyle = 'rgba(150,215,255,.15)';
        c.beginPath(); c.arc(x, feet - S * 0.6, S * 0.85, 0, TAU); c.fill(); c.stroke();
      }
    }
    if (h.magnet > 0) {
      c.strokeStyle = `rgba(255,215,80,${0.3 + Math.sin(t * 10) * 0.2})`; c.lineWidth = 2;
      c.beginPath(); c.arc(x, feet - S * 0.6, S * (1.2 + (t * 2 % 1) * 0.8), 0, TAU); c.stroke();
    }
    void night;
  }

  function draw() {
    const c = ctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const night = drawBg(c);
    for (const s of segs) drawSeg(c, s);
    for (const it of items) drawItem(c, it);
    for (const o of obs) drawObs(c, o);
    if (hero) drawHeroAt(c, hero, night);
    for (const p of parts) { c.fillStyle = `rgba(${p.col},${p.life / p.max})`; c.beginPath(); c.arc(X(p.x), Y(p.y), p.s * S, 0, TAU); c.fill(); }
    c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const p of popups) {
      const sz = S * 0.5;
      c.globalAlpha = Math.min(1, p.life * 2.5);
      c.font = `900 ${sz}px Heebo, system-ui, sans-serif`;
      c.lineWidth = sz * 0.22; c.strokeStyle = 'rgba(30,14,4,.85)'; c.strokeText(p.text, X(p.x), Y(p.y));
      c.fillStyle = p.col; c.fillText(p.text, X(p.x), Y(p.y));
      c.globalAlpha = 1;
    }
    if (phase === 'play' && hintT > 0) {
      c.globalAlpha = Math.min(1, hintT);
      c.fillStyle = 'rgba(0,0,0,.25)';
      c.fillRect(0, H * 0.82, W / 2 - 4, H * 0.18); c.fillRect(W / 2 + 4, H * 0.82, W / 2 - 4, H * 0.18);
      c.fillStyle = '#fff'; c.font = `800 ${Math.max(15, S * 0.4)}px Heebo, sans-serif`;
      c.fillText('⬇ גלישה', W * 0.25, H * 0.91); c.fillText('⬆ קפיצה', W * 0.75, H * 0.91);
      c.globalAlpha = 1;
    }
  }

  // ---------- input ----------
  function onDown(e) {
    if (phase !== 'play' || e.target.closest('button')) return;
    snd.unlock();
    const b = cv.getBoundingClientRect();
    if (e.clientX - b.left < W / 2) slide(); else jump();
  }
  function onKey(e) {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); jump(); }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); slide(); }
    else if (e.code === 'Escape' || e.code === 'KeyP') phase === 'paused' ? resume() : pause();
  }
  function onVis() { if (document.visibilityState === 'hidden') pause(); }

  // ---------- DOM ----------
  function updateHud() { if (el.score) { const s = score(); if (el.score.textContent !== String(s)) el.score.textContent = s; } }
  function showPanel(name) {
    for (const k in el.panels) el.panels[k].hidden = k !== name;
    el.hud.hidden = name === 'menu';
    root.querySelectorAll('[data-r="mute"]').forEach(n => { n.innerHTML = A.muteLabel(); });
    if (name === 'menu') el.menuBest.textContent = best() ? 'השיא שלך: ' + best() : '';
  }
  function onClick(e) {
    const b = e.target.closest('[data-r]');
    if (!b) return;
    const a = b.dataset.r;
    if (a === 'play' || a === 'again') start();
    else if (a === 'pause') pause();
    else if (a === 'resume') resume();
    else if (a === 'menu') { phase = 'menu'; reset(); showPanel('menu'); }
    else if (a === 'exit') {
      if ((phase === 'play' || phase === 'paused') && score() > 0) { phase = 'menu'; A.report('run', score()); }
      if (onExit) onExit();
    }
    else if (a === 'mute') { snd.setMuted(!snd.muted()); root.querySelectorAll('[data-r="mute"]').forEach(n => { n.innerHTML = A.muteLabel(); }); }
  }

  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    W = root.clientWidth || innerWidth; H = root.clientHeight || innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    S = Math.max(26, Math.min(H / 11, W / 10.5));
    VWU = W / S;
    BASE = H * 0.68;
  }

  function build(container) {
    A.injectCss();
    const icon = fn => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); fn(x); return k.toDataURL(); };
    const save = () => [S, camX, camY, BASE, t];
    const shieldImg = icon(x => { const s = save(); S = 80; camX = 0; camY = 0; BASE = 48; drawItem(x, { k: 'shield', x: 0.6, y: 0 }); [S, camX, camY, BASE] = s; });
    const magImg = icon(x => { const s = save(); S = 70; camX = 0; camY = 0; BASE = 48; drawItem(x, { k: 'magnet', x: 0.69, y: 0 }); [S, camX, camY, BASE] = s; });
    const webImg = icon(x => { const s = save(); S = 50; camX = 0; camY = 0; BASE = 90; drawObs(x, { k: 'web', x: 0.96, w: 1.2, y0: 0, y1: 1.5 }); [S, camX, camY, BASE] = s; });
    root = document.createElement('div');
    root.className = 'gx-root';
    root.style.background = '#7cc8f2';
    root.innerHTML = `
      <canvas class="gx-cv"></canvas>
      <div class="gx-hud" hidden>
        <button class="gx-icon" data-r="exit" aria-label="חזרה למשחקים">${ICONS.back}</button>
        <div class="gx-stat wide"><small>ניקוד</small><b data-h="score">0</b></div>
        <div class="gx-stat"><small>שיא</small><b data-h="best">0</b></div>
        <button class="gx-icon" data-r="pause" aria-label="הפסקה">${ICONS.pause}</button>
      </div>
      <div class="gx-panel" data-p="menu" style="--g1:#fff3bf;--g2:#fab005;--g3:#e8590c;--b1:#ffd43b;--b2:#f59f00;--b3:#e8590c">
        <div class="gx-card">
          <span class="gx-kicker">ריצה בצמרת</span>
          <h1 class="gx-title">בלוט<br><span>רץ</span></h1>
          <p class="gx-sub">הבלוט רץ על הענפים ולא עוצר. נגיעה בצד ימין: קפיצה (פעמיים: קפיצה כפולה). נגיעה בצד שמאל: גלישה מתחת לקורים ולגזעים.</p>
          <div class="gx-legend">
            <div><img src="${webImg}" alt=""><b>קורי עכביש</b><span>גולשים מתחת</span></div>
            <div><img src="${shieldImg}" alt=""><b>בועה</b><span>מגינה מפגיעה אחת</span></div>
            <div><img src="${magImg}" alt=""><b>עלה זהב</b><span>מושך טיפות</span></div>
          </div>
          <div class="gx-btns">
            <button class="gx-btn primary" data-r="play">רוצו! <small data-h="menuBest"></small></button>
            <button class="gx-btn" data-r="exit">חזרה לכל המשחקים</button>
          </div>
          <button class="gx-mute" data-r="mute"></button>
        </div>
      </div>
      <div class="gx-panel" data-p="pause" hidden>
        <div class="gx-card">
          <span class="gx-kicker">הפסקה</span>
          <h1 class="gx-title" style="font-size:2rem">הבלוט<br>על אוויר</h1>
          <div class="gx-btns" style="margin-top:18px">
            <button class="gx-btn primary" data-r="resume">המשך</button>
            <button class="gx-btn" data-r="menu">לתפריט</button>
          </div>
          <button class="gx-mute" data-r="mute"></button>
        </div>
      </div>
      <div class="gx-panel" data-p="over" hidden style="--b1:#ffd43b;--b2:#f59f00;--b3:#e8590c">
        <div class="gx-card">
          <span class="gx-kicker">הריצה נגמרה</span>
          <div class="gx-big" data-o="score">0</div>
          <div class="gx-new" data-o="isNew" hidden>שיא חדש!</div>
          <div data-o="lb" hidden style="margin-top:12px;font-size:.88rem;font-weight:700;color:#ffcf8a;line-height:1.4"></div>
          <div class="gx-stats">
            <div><b data-o="dist">0</b><span>מרחק</span></div>
            <div><b data-o="dews">0</b><span>טיפות טל</span></div>
            <div><b data-o="best">0</b><span>השיא שלך</span></div>
          </div>
          <div class="gx-btns">
            <button class="gx-btn primary" data-r="again">עוד ריצה</button>
            <button class="gx-btn" data-r="exit">חזרה לכל המשחקים</button>
          </div>
        </div>
      </div>`;
    container.appendChild(root);
    cv = root.querySelector('.gx-cv'); ctx = cv.getContext('2d');
    el.hud = root.querySelector('.gx-hud');
    const h = n => root.querySelector(`[data-h="${n}"]`);
    el.score = h('score'); el.best = h('best'); el.menuBest = h('menuBest');
    el.panels = {}; root.querySelectorAll('.gx-panel').forEach(p => { el.panels[p.dataset.p] = p; });
    el.o = {}; root.querySelectorAll('[data-o]').forEach(n => { el.o[n.dataset.o] = n; });

    root.addEventListener('click', onClick);
    cv.addEventListener('pointerdown', onDown);
    window.addEventListener('resize', layout);
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVis);
    document.body.classList.add('gx-on');

    layout();
    reset();
    phase = 'menu';
    showPanel('menu');
    lastNow = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function thumb(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#7cc8f2'); g.addColorStop(1, '#e6f6ff');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const s = [S, camX, camY, BASE, t, H, W];
    S = w / 4.2; camX = -0.3; camY = 0; BASE = h * 0.74; t = 0.5; H = h; W = w;
    drawSeg(c, { x0: -2, x1: 1.6, y: 0 }); drawSeg(c, { x0: 2.8, x1: 6, y: 0 });
    drawObs(c, { k: 'thorn', x: 3.6, w: 1, y0: 0, y1: 0.75 });
    for (let i = 0; i < 3; i++) drawItem(c, { k: 'dew', x: 2.2 + i * 0.55, y: 2.2 + (i === 1 ? 0.3 : 0) });
    drawHeroAt(c, { x: 1.3, y: 0.7, ground: false, jumps: 1, slide: 0, spin: 0, run: 1, shield: 0, magnet: 0 }, 0);
    [S, camX, camY, BASE, t, H, W] = s;
  }

  window.AcornRun = {
    mount(container, exit) {
      onExit = exit || null;
      if (root && root.isConnected && container.contains(root)) return;
      if (root) this.unmount();
      build(container);
    },
    unmount() {
      if (!root) return;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', layout);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVis);
      document.body.classList.remove('gx-on');
      if (root.isConnected) root.remove();
      root = null; phase = 'menu';
    },
    thumb
  };
})();
