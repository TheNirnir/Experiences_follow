/* בלוט קופץ: בלוט קופץ מענף לענף במעלה עץ אלון אינסופי.
   חושף window.AcornJump = { mount(container, onExit), unmount(), thumb(ctx, w, h) }. */
(function () {
  'use strict';
  const A = window.AcornArt;
  const { TAU, rand, snd, store, ICONS } = A;

  const VW = 360, G = 1500, JUMP = 860, SPRING = 1480, HR = 19, SPEED = 390;
  const SKY = [[0, '#8fd3ff', '#e6f7d2'], [2500, '#ffc96b', '#fff0c9'], [5000, '#ff7f5a', '#6a2f73'], [8000, '#0b1030', '#2c1f5e']];

  let root, cv, ctx, W = 0, H = 0, DPR = 1, PW = 360, PX = 0, SC = 1, VH = 700;
  let raf = 0, lastNow = 0, t = 0, onExit = null;
  let phase = 'menu', hero, plats = [], items = [], foes = [], parts = [], popups = [], camY = 0, maxY = 0, bonus = 0, nextY = 0, stomps = 0;
  let touchDir = 0, tilt = null, useTilt = store.get('jump-tilt') === '1';
  const keys = { l: false, r: false }, ptrs = new Map();
  const el = {};
  const best = () => +(store.get('jump-best') || 0);
  const score = () => Math.floor(maxY / 10) + bonus;
  const clampX = x => Math.max(40, Math.min(VW - 40, x));

  // ---------- world ----------
  function resetWorld() {
    hero = { x: VW / 2, y: 80, vx: 0, vy: 0, face: 1, dead: false, rocket: 0, glide: 0, squash: 0 };
    plats = [{ x: VW / 2, y: 30, w: VW + 40, type: 'g' }];
    items = []; foes = []; parts = []; popups = [];
    camY = 0; maxY = 0; bonus = 0; stomps = 0; nextY = 30;
    gen();
  }

  function gen() {
    while (nextY < camY + VH + 320) {
      const h = nextY;
      const maxGap = Math.min(215, 100 + h * 0.011);
      const gap = rand(Math.max(55, maxGap * 0.45), maxGap);
      nextY += gap;
      const w = rand(66, 92) * (h > 6000 ? 0.85 : 1);
      const x = rand(w / 2 + 6, VW - w / 2 - 6);
      let type = 'n';
      const r = Math.random();
      if (h > 1500 && r < Math.min(0.32, 0.1 + h / 40000)) type = 'm';
      else if (h > 7500 && r < 0.5) type = 'c';
      const p = { x, y: nextY, w, type, vx: type === 'm' ? rand(50, 90 + Math.min(80, h * 0.004)) * (Math.random() < 0.5 ? -1 : 1) : 0 };
      if (type === 'n' && h > 200 && Math.random() < 0.07) p.spring = true;
      plats.push(p);
      // ענף סדוק (מלכודת): תוספת, לא חלק מהמסלול שחייבים
      if (h > 700 && Math.random() < Math.min(0.38, 0.12 + h / 30000)) {
        const bx = x > VW / 2 ? rand(40, Math.max(41, x - w - 10)) : rand(Math.min(VW - 41, x + w + 10), VW - 40);
        plats.push({ x: clampX(bx), y: nextY - gap * rand(0.35, 0.65), w: rand(62, 82), type: 'b' });
      }
      const q = Math.random();
      if (!p.spring && h > 500 && q < 0.02) items.push({ k: 'gold', x: p.x, y: p.y + 36 });
      else if (!p.spring && h > 500 && q < 0.05) items.push({ k: 'seed', x: p.x, y: p.y + 36 });
      else if (q < 0.32) items.push({ k: 'dew', x: rand(30, VW - 30), y: nextY - gap / 2 });
      if (h > 1200 && Math.random() < Math.min(0.13, 0.04 + h / 80000)) {
        const owl = h > 5000 && Math.random() < 0.5;
        foes.push({ k: owl ? 'owl' : 'bird', x: rand(50, VW - 50), y: nextY - gap * 0.5, by: nextY - gap * 0.5, bx: rand(80, VW - 80),
          vx: rand(60, 110) * (Math.random() < 0.5 ? -1 : 1), t: rand(0, 6), alive: true, fall: 0 });
      }
    }
  }

  // ---------- flow ----------
  function start() {
    resetWorld();
    phase = 'play';
    hero.vy = JUMP;
    showPanel(null);
    el.best.textContent = best();
    updateHud();
    snd.unlock();
    [392, 523, 659].forEach((f, i) => snd.tone('triangle', f, f * 1.5, i * 0.07, 0.15, 0.1));
    if (useTilt && window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) {
      DeviceOrientationEvent.requestPermission().catch(() => {});
    }
  }
  function die() {
    if (hero.dead) return;
    hero.dead = true; hero.vy = 380; hero.rocket = 0; hero.glide = 0;
    snd.tone('sawtooth', 500, 90, 0, 0.7, 0.08);
    try { navigator.vibrate && navigator.vibrate(120); } catch (e) {}
  }
  function gameOver() {
    phase = 'over';
    const s = score(), prev = best(), isNew = s > prev;
    if (isNew) store.set('jump-best', s);
    el.o.score.textContent = s;
    el.o.height.textContent = Math.floor(maxY / 10) + ' מ׳';
    el.o.stomps.textContent = stomps;
    el.o.best.textContent = Math.max(prev, s);
    el.o.isNew.hidden = !isNew || !s;
    A.report('jump', s, el.o.lb);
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
    const play = phase === 'play';
    let dir = 0;
    if (play && !hero.dead) {
      dir = touchDir || ((keys.r ? 1 : 0) - (keys.l ? 1 : 0));
      if (!dir && useTilt && tilt != null) dir = Math.max(-1, Math.min(1, tilt / 20));
    }
    hero.vx += (dir * SPEED - hero.vx) * Math.min(1, dt * 10);
    if (Math.abs(dir) > 0.15) hero.face = Math.sign(dir);

    if (hero.rocket > 0) {
      hero.rocket -= dt; hero.vy = 1350;
      for (let i = 0; i < 3; i++) parts.push({ k: 'fire', x: hero.x + rand(-6, 6), y: hero.y - HR, vx: rand(-40, 40), vy: rand(-260, -120), life: rand(0.3, 0.5), max: 0.5 });
    } else if (hero.glide > 0) {
      hero.glide -= dt; hero.vy += (520 - hero.vy) * Math.min(1, dt * 4);
    } else hero.vy -= G * dt;

    const prevFeet = hero.y - HR * 1.1;
    hero.x += hero.vx * dt; hero.y += hero.vy * dt;
    if (hero.x < -HR) hero.x += VW + HR * 2; else if (hero.x > VW + HR) hero.x -= VW + HR * 2;
    hero.squash = Math.max(0, hero.squash - dt * 5);

    for (const p of plats) {
      if (p.type === 'm') { p.x += p.vx * dt; if (p.x < p.w / 2 || p.x > VW - p.w / 2) { p.vx *= -1; p.x = Math.max(p.w / 2, Math.min(VW - p.w / 2, p.x)); } }
      if (p.broken) { p.fall = (p.fall || 0) + dt; continue; }
      if (p.springT) p.springT = Math.max(0, p.springT - dt * 4);
      if (hero.dead || hero.vy >= 0 || hero.rocket > 0) continue;
      const feet = hero.y - HR * 1.1;
      if (prevFeet >= p.y - 2 && feet <= p.y && Math.abs(hero.x - p.x) < p.w / 2 + HR * 0.55) {
        if (p.type === 'b') {
          p.broken = true;
          snd.hiss('bandpass', 900, 0, 0.18, 0.18, 300); snd.tone('square', 180, 90, 0, 0.12, 0.05);
          chips(p.x, p.y, '176,138,90', 8);
          continue;
        }
        hero.y = p.y + HR * 1.1;
        hero.vy = p.spring ? SPRING : JUMP;
        hero.squash = 1;
        if (p.spring) { p.springT = 1; snd.tone('sine', 300, 1200, 0, 0.3, 0.12); popup(p.x, p.y + 50, 'בוינג!', '#ff8787'); }
        else snd.tone('triangle', 330, 660, 0, 0.09, 0.07);
        if (p.type === 'c') { p.broken = true; chips(p.x, p.y, '255,255,255', 10); }
        chips(hero.x, p.y, p.type === 'c' ? '255,255,255' : '200,170,120', 4);
      }
    }

    if (play && !hero.dead) {
      for (const it of items) {
        if (it.got || Math.hypot(it.x - hero.x, it.y - hero.y) > 32) continue;
        it.got = true;
        if (it.k === 'dew') { bonus += 5; popup(it.x, it.y, '‎+5', '#a5d8ff'); snd.tone('sine', 1200, 1800, 0, 0.08, 0.06); chips(it.x, it.y, '165,216,255', 6); }
        else if (it.k === 'gold') { hero.rocket = 1.7; hero.glide = 0; bonus += 25; popup(it.x, it.y, 'טיל זהב!', '#ffe066'); [523, 784, 1047, 1319].forEach((f, i) => snd.tone('sine', f, f, i * 0.05, 0.2, 0.1)); }
        else { hero.glide = 2.8; bonus += 10; popup(it.x, it.y, 'זרע מעופף!', '#d8f5a2'); snd.tone('sine', 600, 1400, 0, 0.4, 0.08); }
        updateHud();
      }
      items = items.filter(it => !it.got);
    }

    for (const f of foes) {
      f.t += dt;
      if (!f.alive) { f.fall += dt; f.y -= 600 * f.fall * dt * 2; continue; }
      if (f.k === 'bird') {
        f.x += f.vx * dt;
        if (f.x < 30 || f.x > VW - 30) f.vx *= -1;
        f.y = f.by + Math.sin(f.t * 3) * 18;
      } else {
        f.x = f.bx + Math.sin(f.t * 1.1) * 110;
        f.y = f.by + Math.sin(f.t * 2.2) * 45;
      }
      if (!play || hero.dead || Math.hypot(f.x - hero.x, f.y - hero.y) > 32) continue;
      if (hero.rocket > 0 || hero.glide > 0) { f.alive = false; bonus += 100; stomps++; popup(f.x, f.y, '‎+100', '#ffe066'); snd.tone('square', 600, 200, 0, 0.2, 0.06); }
      else if (hero.vy < 0 && hero.y > f.y + 6) {
        f.alive = false; hero.vy = JUMP * 1.08; hero.squash = 1; bonus += 50; stomps++;
        popup(f.x, f.y, 'דריכה! ‎+50', '#9dffb0'); snd.tone('square', 500, 1000, 0, 0.12, 0.07);
      } else die();
      updateHud();
    }

    if (play) {
      if (hero.y > camY + VH * 0.55) camY = hero.y - VH * 0.55;
      if (!hero.dead && hero.y > maxY) { maxY = hero.y; updateHud(); }
      if (hero.y < camY - 90) gameOver();
      plats = plats.filter(p => p.y > camY - 140);
      items = items.filter(i => i.y > camY - 80);
      foes = foes.filter(f => f.y > camY - 120);
      gen();
    } else if (phase === 'menu' && hero.y < 0) resetWorld();

    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.k === 'chip') p.vy -= 900 * dt;
    }
    for (let i = popups.length - 1; i >= 0; i--) { const p = popups[i]; p.life -= dt; p.y += 40 * dt; if (p.life <= 0) popups.splice(i, 1); }
  }

  function chips(x, y, col, n) {
    for (let i = 0; i < n; i++) parts.push({ k: 'chip', x, y, vx: rand(-140, 140), vy: rand(60, 260), life: rand(0.3, 0.6), max: 0.6, s: rand(2, 4.5), col });
  }
  function popup(x, y, text, col) { popups.push({ x, y, text, col, life: 1, max: 1 }); }

  // ---------- draw ----------
  const sx = x => PX + x * SC;
  const sy = y => H - (y - camY) * SC;
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mix(a, b, k) { const x = hexRgb(a), y = hexRgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`; }
  function skyAt(h) {
    for (let i = SKY.length - 1; i >= 0; i--) {
      if (h >= SKY[i][0]) {
        const n = SKY[i + 1];
        if (!n) return [SKY[i][1], SKY[i][2], 1];
        const k = Math.min(1, (h - SKY[i][0]) / (n[0] - SKY[i][0]));
        return [mix(SKY[i][1], n[1], k), mix(SKY[i][2], n[2], k), i === SKY.length - 2 ? k : 0];
      }
    }
    return [SKY[0][1], SKY[0][2], 0];
  }
  const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

  function drawBg(c) {
    const [top, bot, night] = skyAt(camY);
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top); g.addColorStop(1, bot);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (night > 0.05) {
      for (let i = 0; i < 70; i++) {
        c.fillStyle = `rgba(255,255,255,${night * (0.3 + hash(i) * 0.7) * (0.6 + Math.sin(t * 2 + i) * 0.4)})`;
        c.beginPath(); c.arc(hash(i + 1) * W, hash(i + 2) * H, hash(i + 3) * 1.4 + 0.4, 0, TAU); c.fill();
      }
    }
    // גזע ענק ברקע (פרלקסה)
    const off = camY * 0.3 * SC;
    const tx = sx(VW / 2), tw = 150 * SC;
    c.fillStyle = 'rgba(70,40,20,.22)';
    c.fillRect(tx - tw / 2, 0, tw, H);
    c.strokeStyle = 'rgba(40,20,8,.18)'; c.lineWidth = 3 * SC;
    for (let k = -1; k < H / (90 * SC) + 2; k++) {
      const y = (k * 90 * SC + off) % (H + 90 * SC) - 45 * SC;
      for (let j = 0; j < 4; j++) {
        const x = tx - tw / 2 + (j + 0.5) * tw / 4 + Math.sin(k + j) * 6 * SC;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8 * SC, y + 30 * SC, x, y + 60 * SC); c.stroke();
      }
    }
    // עלווה בצדדים
    const lo = camY * 0.5;
    const k0 = Math.floor(lo / 170) - 1;
    for (let k = k0; k < k0 + H / (170 * SC * 0.5) + 3; k++) {
      const y = H - (k * 170 - lo) * SC;
      if (y < -120 || y > H + 120) continue;
      for (const side of [0, 1]) {
        const x = side ? PX + PW + 10 * SC - hash(k * 3 + side) * 60 * SC : PX - 10 * SC + hash(k * 3 + side) * 60 * SC;
        c.fillStyle = night > 0.5 ? 'rgba(20,30,40,.5)' : `rgba(${50 + hash(k) * 40 | 0},${110 + hash(k + 9) * 50 | 0},50,.45)`;
        for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(x + (hash(k + j) - 0.5) * 70 * SC, y + (hash(k * 7 + j) - 0.5) * 60 * SC, (24 + hash(k + j * 3) * 22) * SC, 0, TAU); c.fill(); }
      }
    }
    // עננים בגובה
    if (camY > 1500) {
      const co = camY * 0.6;
      for (let k = Math.floor(co / 400) - 1; k < Math.floor(co / 400) + H / (400 * SC * 0.6) + 2; k++) {
        const y = H - (k * 400 - co) * SC, x = PX + hash(k * 5) * PW;
        c.fillStyle = `rgba(255,255,255,${0.35 * (1 - night * 0.6)})`;
        for (let j = 0; j < 3; j++) { c.beginPath(); c.ellipse(x + (j - 1) * 34 * SC, y + (j === 1 ? -10 : 0) * SC, 40 * SC, 22 * SC, 0, 0, TAU); c.fill(); }
      }
    }
  }

  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  function drawPlat(c, p) {
    const x = sx(p.x), y = sy(p.y) + (p.fall ? p.fall * p.fall * 900 * SC : 0), w = p.w * SC, h = 14 * SC;
    if (y > H + 40 || y < -40) return;
    c.save();
    if (p.fall) { c.globalAlpha = Math.max(0, 1 - p.fall * 1.5); c.translate(x, y); c.rotate(p.fall * 2); c.translate(-x, -y); }
    if (p.type === 'c') {
      c.fillStyle = 'rgba(255,255,255,.92)';
      for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(x + (j - 1.5) * w / 4.5, y + (j % 2 ? -4 : 2) * SC, w / 5, 0, TAU); c.fill(); }
      c.restore(); return;
    }
    if (p.type === 'g') {
      const g = c.createLinearGradient(0, y, 0, y + 40 * SC);
      g.addColorStop(0, '#6b8f3a'); g.addColorStop(0.25, '#7a4b22'); g.addColorStop(1, '#3d2410');
      c.fillStyle = g; c.fillRect(0, y - 4 * SC, W, H - y + 10 * SC);
      c.restore(); return;
    }
    const g = c.createLinearGradient(0, y, 0, y + h);
    if (p.type === 'b') { g.addColorStop(0, '#c9a77a'); g.addColorStop(1, '#8a6a44'); }
    else { g.addColorStop(0, '#9a6532'); g.addColorStop(1, '#5a3615'); }
    c.fillStyle = g; rr(c, x - w / 2, y, w, h, h / 2); c.fill();
    c.fillStyle = 'rgba(255,230,190,.25)'; rr(c, x - w / 2 + 4 * SC, y + 2 * SC, w - 8 * SC, 3 * SC, 1.5 * SC); c.fill();
    if (p.type === 'b') {
      c.strokeStyle = '#4a3218'; c.lineWidth = 1.6 * SC;
      c.beginPath(); c.moveTo(x - 6 * SC, y); c.lineTo(x, y + h * 0.5); c.lineTo(x - 4 * SC, y + h); c.moveTo(x + w * 0.25, y); c.lineTo(x + w * 0.22, y + h * 0.6); c.stroke();
    } else {
      c.fillStyle = p.type === 'm' ? '#74b816' : '#4caf50';
      for (const e of [-1, 1]) { c.beginPath(); c.ellipse(x + e * (w / 2 - 6 * SC), y - 2 * SC, 9 * SC, 4.5 * SC, e * -0.5, 0, TAU); c.fill(); }
    }
    if (p.spring) {
      c.save(); c.translate(x, y - 12 * SC); c.scale(1 + (p.springT || 0) * 0.3, 1 - (p.springT || 0) * 0.35);
      A.drawSprite(c, A.tiles()[5], 15 * SC); c.restore();
    }
    c.restore();
  }

  function drawFoe(c, f) {
    const x = sx(f.x), y = sy(f.y), s = 16 * SC;
    if (y < -50 || y > H + 50) return;
    c.save(); c.translate(x, y);
    if (!f.alive) { c.rotate(f.fall * 8); c.globalAlpha = Math.max(0, 1 - f.fall); }
    const flap = Math.sin(f.t * 18);
    if (f.k === 'bird') {
      c.scale(f.vx > 0 ? 1 : -1, 1);
      c.fillStyle = '#e9ecef'; c.beginPath(); c.ellipse(-0.2 * s, -0.3 * s - flap * 0.4 * s, 0.7 * s, 0.25 * s, -0.4 - flap * 0.4, 0, TAU); c.fill();
      c.fillStyle = '#212529'; c.beginPath(); c.ellipse(0, 0, s, 0.6 * s, 0, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0.2 * s, 0.15 * s, 0.45 * s, 0.3 * s, 0, 0, TAU); c.fill();
      c.fillStyle = '#212529'; c.beginPath(); c.arc(0.8 * s, -0.3 * s, 0.42 * s, 0, TAU); c.fill();
      c.fillStyle = '#e03131'; c.beginPath(); c.arc(0.7 * s, -0.68 * s, 0.22 * s, 0, TAU); c.fill();
      c.fillStyle = '#ffd43b'; c.beginPath(); c.moveTo(1.15 * s, -0.35 * s); c.lineTo(1.75 * s, -0.25 * s); c.lineTo(1.15 * s, -0.18 * s); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0.88 * s, -0.36 * s, 0.11 * s, 0, TAU); c.fill();
    } else {
      c.fillStyle = '#7a5230'; c.beginPath(); c.ellipse(-0.95 * s, 0.1 * s, 0.4 * s, 0.75 * s, 0.4 + flap * 0.3, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(0.95 * s, 0.1 * s, 0.4 * s, 0.75 * s, -0.4 - flap * 0.3, 0, TAU); c.fill();
      c.fillStyle = '#9c6b3f'; c.beginPath(); c.ellipse(0, 0, 0.85 * s, s, 0, 0, TAU); c.fill();
      c.fillStyle = '#e8d3b0'; c.beginPath(); c.ellipse(0, 0.35 * s, 0.5 * s, 0.55 * s, 0, 0, TAU); c.fill();
      c.fillStyle = '#7a5230';
      c.beginPath(); c.moveTo(-0.7 * s, -0.6 * s); c.lineTo(-0.55 * s, -1.15 * s); c.lineTo(-0.25 * s, -0.75 * s); c.fill();
      c.beginPath(); c.moveTo(0.7 * s, -0.6 * s); c.lineTo(0.55 * s, -1.15 * s); c.lineTo(0.25 * s, -0.75 * s); c.fill();
      for (const e of [-1, 1]) {
        c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(e * 0.33 * s, -0.35 * s, 0.28 * s, 0, TAU); c.fill();
        c.fillStyle = '#111'; c.beginPath(); c.arc(e * 0.33 * s + (hero.x - f.x) * 0.002 * s, -0.35 * s, 0.13 * s, 0, TAU); c.fill();
      }
      c.fillStyle = '#f08c00'; c.beginPath(); c.moveTo(-0.1 * s, -0.12 * s); c.lineTo(0.1 * s, -0.12 * s); c.lineTo(0, 0.1 * s); c.fill();
    }
    c.restore();
  }

  function drawItem(c, it) {
    const x = sx(it.x), y = sy(it.y) + Math.sin(t * 4 + it.x) * 3 * SC;
    if (y < -40 || y > H + 40) return;
    c.save(); c.translate(x, y);
    if (it.k === 'dew') {
      const s = 8 * SC;
      c.fillStyle = 'rgba(120,200,255,.9)';
      c.beginPath(); c.moveTo(0, -1.4 * s); c.quadraticCurveTo(1.1 * s, 0, 0, s); c.quadraticCurveTo(-1.1 * s, 0, 0, -1.4 * s); c.fill();
      c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(-0.3 * s, -0.1 * s, 0.18 * s, 0.32 * s, 0.3, 0, TAU); c.fill();
    } else if (it.k === 'gold') {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 34 * SC);
      g.addColorStop(0, 'rgba(255,215,80,.6)'); g.addColorStop(1, 'rgba(255,215,80,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 34 * SC, 0, TAU); c.fill();
      c.rotate(Math.sin(t * 5) * 0.25);
      A.drawSprite(c, A.sprites().gold, 15 * SC);
    } else {
      c.rotate(t * 3);
      drawSeed(c, 14 * SC);
    }
    c.restore();
  }
  function drawSeed(c, s) {
    for (const e of [-1, 1]) {
      c.save(); c.scale(e, 1);
      c.fillStyle = 'rgba(190,150,80,.75)';
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0.9 * s, -0.9 * s, 1.6 * s, -0.4 * s); c.quadraticCurveTo(1.1 * s, 0.2 * s, 0, 0.15 * s); c.fill();
      c.strokeStyle = 'rgba(120,80,30,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0.1 * s, 0); c.lineTo(1.4 * s, -0.35 * s); c.stroke();
      c.restore();
    }
    c.fillStyle = '#8a5a2b'; c.beginPath(); c.ellipse(0, 0.1 * s, 0.28 * s, 0.22 * s, 0, 0, TAU); c.fill();
  }

  function draw() {
    const c = ctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawBg(c);
    for (const p of plats) drawPlat(c, p);
    for (const it of items) drawItem(c, it);
    for (const f of foes) drawFoe(c, f);
    for (const p of parts) {
      const k = p.life / p.max;
      if (p.k === 'fire') {
        const g = c.createRadialGradient(sx(p.x), sy(p.y), 0, sx(p.x), sy(p.y), 10 * SC * k + 2);
        g.addColorStop(0, `rgba(255,240,150,${k})`); g.addColorStop(1, 'rgba(255,120,40,0)');
        c.fillStyle = g; c.beginPath(); c.arc(sx(p.x), sy(p.y), 10 * SC * k + 2, 0, TAU); c.fill();
      } else { c.fillStyle = `rgba(${p.col},${k})`; c.fillRect(sx(p.x) - p.s * SC / 2, sy(p.y) - p.s * SC / 2, p.s * SC, p.s * SC); }
    }
    // הגיבור
    const hx = sx(hero.x), hy = sy(hero.y);
    c.save(); c.translate(hx, hy);
    if (hero.dead) c.rotate(t * 10);
    else c.rotate(Math.max(-0.35, Math.min(0.35, hero.vx / SPEED * 0.3)));
    if (hero.glide > 0) { c.save(); c.translate(0, -HR * 1.25 * SC); c.rotate(t * 14); drawSeed(c, 15 * SC); c.restore(); }
    c.scale(1 + hero.squash * 0.22, 1 - hero.squash * 0.18);
    const mood = hero.dead ? 'dizzy' : hero.rocket > 0 ? 'focus' : hero.vy < -950 ? 'scared' : 'happy';
    A.drawHero(c, HR * SC, mood, t, [hero.vx / SPEED, -Math.max(-1, Math.min(1, hero.vy / 1200))]);
    c.restore();
    c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const p of popups) {
      const sz = 18 * SC;
      c.globalAlpha = Math.min(1, p.life * 2.5);
      c.font = `900 ${sz}px Heebo, system-ui, sans-serif`;
      c.lineWidth = sz * 0.22; c.strokeStyle = 'rgba(30,14,4,.85)'; c.strokeText(p.text, sx(p.x), sy(p.y));
      c.fillStyle = p.col; c.fillText(p.text, sx(p.x), sy(p.y));
      c.globalAlpha = 1;
    }
    if (PX > 0) { c.fillStyle = 'rgba(10,6,20,.35)'; c.fillRect(0, 0, PX, H); c.fillRect(PX + PW, 0, W - PX - PW, H); }
  }

  // ---------- input ----------
  function onDown(e) {
    if (e.target.closest('button') || phase !== 'play') return;
    ptrs.set(e.pointerId, e.clientX);
    touchDir = e.clientX < W / 2 ? -1 : 1;
  }
  function onMove(e) {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, e.clientX);
    touchDir = e.clientX < W / 2 ? -1 : 1;
  }
  function onUp(e) {
    ptrs.delete(e.pointerId);
    if (!ptrs.size) touchDir = 0;
    else { const x = [...ptrs.values()].pop(); touchDir = x < W / 2 ? -1 : 1; }
  }
  function onKey(e, down) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.l = down;
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.r = down;
    else if (down && (e.code === 'Escape' || e.code === 'KeyP')) phase === 'paused' ? resume() : pause();
  }
  const keyDown = e => onKey(e, true), keyUp = e => onKey(e, false);
  function onTilt(e) { if (e.gamma != null) tilt = e.gamma; }
  function onVis() { if (document.visibilityState === 'hidden') pause(); }

  // ---------- DOM ----------
  function updateHud() { if (el.score) el.score.textContent = score(); }
  function showPanel(name) {
    for (const k in el.panels) el.panels[k].hidden = k !== name;
    el.hud.hidden = name === 'menu';
    root.querySelectorAll('[data-j="mute"]').forEach(n => { n.innerHTML = A.muteLabel(); });
    el.ctrl.textContent = useTilt ? 'שליטה: הטיית הטלפון' : 'שליטה: נגיעה בצד המסך';
    if (name === 'menu') el.menuBest.textContent = best() ? 'השיא שלך: ' + best() : '';
  }
  function onClick(e) {
    const b = e.target.closest('[data-j]');
    if (!b) return;
    const a = b.dataset.j;
    if (a === 'play' || a === 'again') start();
    else if (a === 'pause') pause();
    else if (a === 'resume') resume();
    else if (a === 'menu') { phase = 'menu'; resetWorld(); showPanel('menu'); }
    else if (a === 'exit') {
      if ((phase === 'play' || phase === 'paused') && score() > 0) { phase = 'menu'; A.report('jump', score()); }
      if (onExit) onExit();
    }
    else if (a === 'ctrl') { useTilt = !useTilt; store.set('jump-tilt', useTilt ? '1' : '0'); showPanel('menu'); }
    else if (a === 'mute') { snd.setMuted(!snd.muted()); root.querySelectorAll('[data-j="mute"]').forEach(n => { n.innerHTML = A.muteLabel(); }); }
  }

  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    W = root.clientWidth || innerWidth; H = root.clientHeight || innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    PW = Math.min(W, H * 0.68, 560);
    PX = Math.round((W - PW) / 2);
    SC = PW / VW;
    VH = H / SC;
  }

  function build(container) {
    A.injectCss();
    const S = A.sprites();
    const hc = document.createElement('canvas'); hc.width = hc.height = 96;
    const hctx = hc.getContext('2d'); hctx.translate(48, 50); A.drawHero(hctx, 34, 'happy', 1);
    const mc = document.createElement('canvas'); mc.width = mc.height = 96;
    const mctx = mc.getContext('2d'); mctx.translate(48, 52); drawSeed(mctx, 26);
    root = document.createElement('div');
    root.className = 'gx-root';
    root.style.background = '#8fd3ff';
    root.innerHTML = `
      <canvas class="gx-cv"></canvas>
      <div class="gx-hud" hidden>
        <button class="gx-icon" data-j="exit" aria-label="חזרה למשחקים">${ICONS.back}</button>
        <div class="gx-stat wide"><small>ניקוד</small><b data-h="score">0</b></div>
        <div class="gx-stat"><small>שיא</small><b data-h="best">0</b></div>
        <button class="gx-icon" data-j="pause" aria-label="הפסקה">${ICONS.pause}</button>
      </div>
      <div class="gx-panel" data-p="menu" style="--g1:#d0ebff;--g2:#4dabf7;--g3:#1864ab;--b1:#74c0fc;--b2:#1c7ed6;--b3:#1864ab">
        <div class="gx-card">
          <span class="gx-kicker">עד הצמרת</span>
          <h1 class="gx-title">בלוט<br><span>קופץ</span></h1>
          <p class="gx-sub">הבלוט קופץ לבד. געו בצד שמאל או ימין של המסך כדי לכוון אותו לענף הבא, ונסו להגיע הכי גבוה שאפשר.</p>
          <div class="gx-legend">
            <div><img src="${A.tiles()[5].toDataURL()}" alt=""><b>פטרייה</b><span>קפיצת ענק</span></div>
            <div><img src="${S.url.gold}" alt=""><b>בלוט זהב</b><span>טיל למעלה</span></div>
            <div><img src="${mc.toDataURL()}" alt=""><b>זרע מעופף</b><span>מרחף כמה שניות</span></div>
          </div>
          <div class="gx-btns">
            <button class="gx-btn primary" data-j="play">שחקו <small data-h="menuBest"></small></button>
            <button class="gx-btn" data-j="ctrl"><span data-h="ctrl"></span></button>
            <button class="gx-btn" data-j="exit">חזרה לכל המשחקים</button>
          </div>
          <button class="gx-mute" data-j="mute"></button>
        </div>
      </div>
      <div class="gx-panel" data-p="pause" hidden>
        <div class="gx-card">
          <span class="gx-kicker">הפסקה</span>
          <h1 class="gx-title" style="font-size:2rem">הבלוט<br>נח רגע</h1>
          <div class="gx-btns" style="margin-top:18px">
            <button class="gx-btn primary" data-j="resume">המשך</button>
            <button class="gx-btn" data-j="menu">לתפריט</button>
          </div>
          <button class="gx-mute" data-j="mute"></button>
        </div>
      </div>
      <div class="gx-panel" data-p="over" hidden style="--b1:#74c0fc;--b2:#1c7ed6;--b3:#1864ab">
        <div class="gx-card">
          <span class="gx-kicker">אופס, נפלת</span>
          <div class="gx-big" data-o="score">0</div>
          <div class="gx-new" data-o="isNew" hidden>שיא חדש!</div>
          <div data-o="lb" hidden style="margin-top:12px;font-size:.88rem;font-weight:700;color:#ffcf8a;line-height:1.4"></div>
          <div class="gx-stats">
            <div><b data-o="height">0</b><span>גובה</span></div>
            <div><b data-o="stomps">0</b><span>ציפורים שהודחו</span></div>
            <div><b data-o="best">0</b><span>השיא שלך</span></div>
          </div>
          <div class="gx-btns">
            <button class="gx-btn primary" data-j="again">עוד פעם</button>
            <button class="gx-btn" data-j="exit">חזרה לכל המשחקים</button>
          </div>
        </div>
      </div>`;
    container.appendChild(root);
    cv = root.querySelector('.gx-cv'); ctx = cv.getContext('2d');
    el.hud = root.querySelector('.gx-hud');
    const h = n => root.querySelector(`[data-h="${n}"]`);
    el.score = h('score'); el.best = h('best'); el.menuBest = h('menuBest'); el.ctrl = h('ctrl');
    el.panels = {}; root.querySelectorAll('.gx-panel').forEach(p => { el.panels[p.dataset.p] = p; });
    el.o = {}; root.querySelectorAll('[data-o]').forEach(n => { el.o[n.dataset.o] = n; });

    root.addEventListener('click', onClick);
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onUp);
    window.addEventListener('resize', layout);
    window.addEventListener('deviceorientation', onTilt);
    document.addEventListener('keydown', keyDown);
    document.addEventListener('keyup', keyUp);
    document.addEventListener('visibilitychange', onVis);
    document.body.classList.add('gx-on');

    layout();
    resetWorld();
    phase = 'menu';
    showPanel('menu');
    lastNow = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function thumb(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#8fd3ff'); g.addColorStop(1, '#e6f7d2');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const branch = (x, y, bw) => {
      c.fillStyle = '#7a4b22'; rr(c, x - bw / 2, y, bw, 8, 4); c.fill();
      c.fillStyle = '#4caf50'; c.beginPath(); c.ellipse(x + bw / 2 - 4, y - 1, 6, 3, -0.5, 0, TAU); c.fill();
    };
    branch(w * 0.3, h * 0.82, 44); branch(w * 0.72, h * 0.55, 40); branch(w * 0.35, h * 0.24, 40);
    c.save(); c.translate(w * 0.62, h * 0.36); c.rotate(0.2); A.drawHero(c, 18, 'happy', 1, [-0.5, -0.6]); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.setLineDash([3, 4]);
    c.beginPath(); c.moveTo(w * 0.3, h * 0.8); c.quadraticCurveTo(w * 0.42, h * 0.2, w * 0.6, h * 0.5); c.stroke();
    c.setLineDash([]);
  }

  window.AcornJump = {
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
      window.removeEventListener('deviceorientation', onTilt);
      document.removeEventListener('keydown', keyDown);
      document.removeEventListener('keyup', keyUp);
      document.removeEventListener('visibilitychange', onVis);
      document.body.classList.remove('gx-on');
      if (root.isConnected) root.remove();
      root = null; phase = 'menu'; ptrs.clear(); touchDir = 0;
    },
    thumb
  };
})();
