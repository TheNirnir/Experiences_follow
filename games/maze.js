/* מבוך הסנאי: סנאי אוסף בלוטים במבוך שיחים ובורח מארבעה שועלים.
   בלוט זהב מבהיל את השועלים לכמה שניות, ואז אפשר לתפוס אותם.
   חושף window.AcornMaze = { mount(container, onExit), unmount(), thumb(ctx, w, h) }. */
(function () {
  'use strict';
  const A = window.AcornArt;
  const { TAU, rand, snd, store, ICONS } = A;

  // המבוך סימטרי, בלי מבואות סתומים (נבדק בסקריפט). # שיח, . בלוט, o בלוט זהב, - דלת המאורה, F מאורה, S התחלה
  const MAP = [
    '###############',
    '#o.....#.....o#',
    '#.##.#...#.##.#',
    '#.##.#.#.#.##.#',
    '#.............#',
    '#.##.#####.##.#',
    '#..#.......#..#',
    '##.#.##-##.#.##',
    ' ....#FFF#.... ',
    '##.#.#####.#.##',
    '#......S......#',
    '#.##.#.#.#.##.#',
    '#o.#.......#.o#',
    '##.#.#.#.#.#.##',
    '#....#...#....#',
    '#.##.#.#.#.##.#',
    '#.............#',
    '###############'
  ];
  const ROWS = MAP.length, COLS = MAP[0].length, TUNNEL = 8;
  const START = [10, 7], EXIT = [6, 7], DEN = [8, 7];
  const DLIST = [[-1, 0], [0, -1], [1, 0], [0, 1]];
  const FOXES = [
    { name: 'רוסטי', body: '#f76707', dark: '#a83f00', start: [6, 7], release: 0, corner: [-3, COLS - 2] },
    { name: 'גחלת', body: '#e8433a', dark: '#7a1010', start: [8, 7], release: 1.5, corner: [-3, 1] },
    { name: 'חולית', body: '#eebc48', dark: '#946f12', start: [8, 6], release: 5, corner: [ROWS + 2, COLS - 1] },
    { name: 'כסוף', body: '#b8c0c8', dark: '#4b535b', start: [8, 8], release: 9, corner: [ROWS + 2, 0] }
  ];
  const SCHED = [['scatter', 6], ['chase', 20], ['scatter', 5], ['chase', 20], ['scatter', 4], ['chase', 1e9]];

  const wrapC = c => (c + COLS) % COLS;
  function canGo(r, c, who) {
    if (r < 0 || r >= ROWS) return false;
    if ((c < 0 || c >= COLS) && r !== TUNNEL) return false;
    const ch = MAP[r][wrapC(c)];
    if (ch === '#') return false;
    if (ch === '-' || ch === 'F') return who === 'den';
    return true;
  }
  function bfs(target) {
    const d = MAP.map(row => Array.from(row, () => 1e9));
    d[target[0]][target[1]] = 0;
    const q = [target];
    while (q.length) {
      const [r, c] = q.shift();
      for (const [dr, dc] of DLIST) {
        if (!canGo(r + dr, c + dc, 'den')) continue;
        const rr = r + dr, cc = wrapC(c + dc);
        if (d[rr][cc] > d[r][c] + 1) { d[rr][cc] = d[r][c] + 1; q.push([rr, cc]); }
      }
    }
    return d;
  }
  const distExit = bfs(EXIT), distDen = bfs(DEN);

  let root, cv, ctx, mazeCv, W = 0, H = 0, DPR = 1, CS = 20, ox = 0, oy = 0;
  let raf = 0, lastNow = 0, t = 0, onExit = null;
  let phase = 'menu', phaseT = 0, level = 1, score = 0, lives = 3;
  let dots = [], dotsLeft = 0, eatenDots = 0, sq = null, foxes = [], parts = [], popups = [];
  let schedI = 0, schedT = 0, gMode = 'scatter', frightT = 0, eatChain = 0, freezeT = 0, bonus = null, crunchAlt = false, foxesCaught = 0;
  let swipe = null;
  const el = {};
  const best = () => +(store.get('maze-best') || 0);

  // ---------- setup ----------
  function resetDots() {
    dots = MAP.map(row => Array.from(row, ch => ch === '.' ? 1 : ch === 'o' ? 2 : 0));
    dotsLeft = dots.flat().filter(Boolean).length;
    eatenDots = 0;
  }
  function ent(r, c) { return { r, c, tr: r, tc: c, p: 0, dir: null, heading: null, face: -1 }; }
  function resetActors() {
    sq = Object.assign(ent(START[0], START[1]), { next: [0, -1], mouth: 0, speed: 0 });
    foxes = FOXES.map((d, i) => Object.assign(ent(d.start[0], d.start[1]), d, {
      i, mode: i === 0 ? 'roam' : 'den', fright: false, releaseT: d.release * Math.max(0.4, 1 - (level - 1) * 0.15), bob: rand(0, TAU)
    }));
    foxes[0].heading = [0, -1];
    schedI = 0; schedT = SCHED[0][1]; gMode = SCHED[0][0];
    frightT = 0; freezeT = 0; bonus = null; parts = []; swipe = null;
  }
  function setDir(e, d) {
    e.dir = d;
    if (d) { e.heading = d; e.tr = e.r + d[0]; e.tc = e.c + d[1]; if (d[1]) e.face = d[1]; }
  }
  const pos = e => e.dir ? [e.c + e.dir[1] * e.p, e.r + e.dir[0] * e.p] : [e.c, e.r];

  // ---------- movement ----------
  function advance(e, dist, choose, arrive) {
    for (let guard = 0; dist > 1e-6 && guard < 8; guard++) {
      if (!e.dir) { choose(e); if (!e.dir) return; }
      const rem = 1 - e.p;
      if (dist < rem) { e.p += dist; return; }
      dist -= rem;
      e.r = e.tr; e.c = wrapC(e.tc); e.p = 0; e.dir = null;
      arrive(e);
      choose(e);
    }
  }
  function chooseSq(e) {
    const ok = d => d && canGo(e.r + d[0], e.c + d[1], 'sq');
    setDir(e, ok(e.next) ? e.next : ok(e.heading) ? e.heading : null);
  }
  function setNext(d) {
    if (!sq || (phase !== 'play' && phase !== 'ready')) return;
    sq.next = d;
    if (sq.dir && sq.p > 0 && d[0] === -sq.dir[0] && d[1] === -sq.dir[1]) { // סיבוב באמצע הדרך
      const r = sq.r, c = sq.c;
      sq.r = sq.tr; sq.c = wrapC(sq.tc); sq.p = 1 - sq.p;
      sq.dir = d; sq.heading = d; sq.tr = sq.r + d[0]; sq.tc = sq.c + d[1];
      if (d[1]) sq.face = d[1];
      void r; void c;
    }
  }
  function sqArrive(e) {
    const v = dots[e.r][e.c];
    if (v) {
      dots[e.r][e.c] = 0; dotsLeft--; eatenDots++;
      e.mouth = 1;
      if (v === 1) {
        addScore(10);
        crunchAlt = !crunchAlt;
        snd.tone('triangle', crunchAlt ? 640 : 500, crunchAlt ? 520 : 400, 0, 0.06, 0.07);
        crumbs(e.c, e.r, '200,130,60', 3);
      } else {
        addScore(50);
        frighten();
      }
      if (eatenDots === 50 || eatenDots === 100) bonus = { r: START[0], c: START[1], t: 9 };
      if (!dotsLeft) { phase = 'clear'; phaseT = 2.2; [523, 659, 784, 1047, 1319].forEach((f, i) => snd.tone('triangle', f, f, i * 0.09, 0.25, 0.12)); }
    }
    if (bonus && e.r === bonus.r && e.c === bonus.c) {
      const p = 300 + (level - 1) * 200;
      addScore(p);
      popup(bonus.c, bonus.r, '‎+' + p, '#d0bfff');
      crumbs(bonus.c, bonus.r, '150,110,240', 12);
      snd.tone('sine', 880, 1760, 0, 0.2, 0.12); snd.tone('sine', 1320, 2640, 0.08, 0.2, 0.08);
      bonus = null;
    }
  }

  function frighten() {
    frightT = Math.max(2, 7 - (level - 1) * 0.8);
    eatChain = 0;
    for (const f of foxes) if (f.mode === 'roam') { f.fright = true; reverse(f); }
    [523, 784, 1047].forEach((f, i) => snd.tone('sine', f, f * 1.02, i * 0.06, 0.25, 0.12));
    crumbs(sq.c, sq.r, '255,220,90', 14);
  }
  function reverse(f) {
    if (!f.dir) { if (f.heading) f.heading = [-f.heading[0], -f.heading[1]]; return; }
    const d = [-f.dir[0], -f.dir[1]];
    f.r = f.tr; f.c = wrapC(f.tc); f.p = 1 - f.p;
    f.dir = d; f.heading = d; f.tr = f.r + d[0]; f.tc = f.c + d[1];
    if (d[1]) f.face = d[1];
  }

  function foxTarget(f) {
    if (gMode === 'scatter') return f.corner;
    const h = sq.heading || [0, 0];
    if (f.i === 0) return [sq.r, sq.c];
    if (f.i === 1) return [sq.r + h[0] * 4, sq.c + h[1] * 4];
    if (f.i === 2) return Math.hypot(f.r - sq.r, f.c - sq.c) > 6 ? [sq.r, sq.c] : f.corner;
    const a = foxes[0], pr = sq.r + h[0] * 2, pc = sq.c + h[1] * 2;
    return [pr * 2 - a.r, pc * 2 - a.c];
  }
  function chooseFox(f) {
    if (f.mode === 'den') return setDir(f, null);
    const who = f.mode === 'exit' || f.mode === 'eaten' ? 'den' : 'fox';
    const opts = DLIST.filter(d => canGo(f.r + d[0], f.c + d[1], who));
    if (!opts.length) return setDir(f, null);
    const h = f.heading;
    let cands = h ? opts.filter(d => !(d[0] === -h[0] && d[1] === -h[1])) : opts;
    if (!cands.length) cands = opts;
    const by = score => cands.reduce((b, d) => score(d) < score(b) ? d : b);
    let d;
    if (f.mode === 'exit') { cands = opts; d = by(d => distExit[f.r + d[0]][wrapC(f.c + d[1])]); }
    else if (f.mode === 'eaten') { cands = opts; d = by(d => distDen[f.r + d[0]][wrapC(f.c + d[1])]); }
    else if (f.fright) d = cands[(Math.random() * cands.length) | 0];
    else {
      const [tr, tc] = foxTarget(f);
      d = by(d => (f.r + d[0] - tr) ** 2 + (f.c + d[1] - tc) ** 2);
    }
    setDir(f, d);
  }
  function foxArrive(f) {
    if (f.mode === 'exit' && f.r === EXIT[0] && f.c === EXIT[1]) { f.mode = 'roam'; f.heading = [0, Math.random() < 0.5 ? -1 : 1]; }
    else if (f.mode === 'eaten' && f.r === DEN[0] && f.c === DEN[1]) { f.mode = 'exit'; f.fright = false; }
  }
  function foxSpeed(f) {
    if (f.mode === 'eaten') return 11;
    if (f.mode === 'exit') return 3.2;
    if (f.fright) return 2.7;
    let s = Math.min(6, 4.4 + (level - 1) * 0.25);
    if (f.r === TUNNEL && (f.c <= 1 || f.c >= COLS - 2)) s *= 0.55;
    return s;
  }

  // ---------- flow ----------
  function startGame() {
    level = 1; score = 0; lives = 3; foxesCaught = 0;
    resetDots(); resetActors();
    toReady();
    updateHud();
  }
  function toReady() {
    phase = 'ready'; phaseT = 1.8;
    showPanel(null);
    [392, 523, 659, 784].forEach((f, i) => snd.tone('triangle', f, f, i * 0.12, 0.18, 0.1));
  }
  function die() {
    phase = 'dying'; phaseT = 1.6;
    snd.tone('sawtooth', 700, 90, 0, 1.1, 0.08);
    snd.tone('triangle', 500, 60, 0.1, 1.0, 0.1);
    try { navigator.vibrate && navigator.vibrate([80, 50, 120]); } catch (e) {}
  }
  function gameOver() {
    phase = 'over';
    const prev = best(), isNew = score > prev;
    if (isNew) store.set('maze-best', score);
    el.o.score.textContent = score;
    el.o.level.textContent = level;
    el.o.caught.textContent = foxesCaught;
    el.o.best.textContent = Math.max(prev, score);
    el.o.isNew.hidden = !isNew || !score;
    A.report('maze', score, el.o.lb);
    showPanel('over');
    [523, 392, 330, 262].forEach((f, i) => snd.tone('triangle', f, f, i * 0.12, 0.3, 0.12));
  }
  function pause() { if (phase === 'play' || phase === 'ready') { el.paused = phase; phase = 'paused'; showPanel('pause'); } }
  function resume() { if (phase === 'paused') { phase = el.paused || 'play'; showPanel(null); lastNow = performance.now(); } }

  function addScore(p) { score += p; updateHud(); A.bump(el.score); }

  // ---------- loop ----------
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now; t += dt;
    update(dt);
    draw();
  }

  function update(dt) {
    if (phase === 'paused' || phase === 'menu' || phase === 'over') { tickFx(dt); return; }
    if (phase === 'ready') { phaseT -= dt; if (phaseT <= 0) phase = 'play'; tickFx(dt); return; }
    if (phase === 'dying') {
      phaseT -= dt;
      if (phaseT <= 0) {
        lives--; updateHud();
        if (lives <= 0) gameOver(); else { resetActors(); toReady(); }
      }
      tickFx(dt); return;
    }
    if (phase === 'clear') {
      phaseT -= dt;
      if (phaseT <= 0) { level++; resetDots(); resetActors(); updateHud(); toReady(); popup(START[1], START[0] - 2, 'שלב ' + level, '#ffe9b8', 1.6); }
      tickFx(dt); return;
    }
    // play
    if (freezeT > 0) { freezeT -= dt; tickFx(dt); return; }
    if (frightT > 0) { frightT -= dt; if (frightT <= 0) foxes.forEach(f => { f.fright = false; }); }
    else if ((schedT -= dt) <= 0 && schedI < SCHED.length - 1) {
      schedI++; gMode = SCHED[schedI][0]; schedT = SCHED[schedI][1];
      foxes.forEach(f => { if (f.mode === 'roam') reverse(f); });
    }
    if (bonus && (bonus.t -= dt) <= 0) bonus = null;

    sq.speed = Math.min(6.2, 5 + (level - 1) * 0.15);
    advance(sq, sq.speed * dt, chooseSq, sqArrive);
    if (phase !== 'play') { tickFx(dt); return; }
    sq.mouth = Math.max(0, sq.mouth - dt * 6);

    for (const f of foxes) {
      if (f.mode === 'den') {
        f.releaseT -= dt;
        if (f.releaseT <= 0) { f.mode = 'exit'; f.dir = null; }
        continue;
      }
      advance(f, foxSpeed(f) * dt, chooseFox, foxArrive);
    }
    // התנגשויות
    const [sx, sy] = pos(sq);
    for (const f of foxes) {
      if (f.mode !== 'roam' && f.mode !== 'exit') continue;
      const [fx, fy] = pos(f);
      let dx = Math.abs(fx - sx); dx = Math.min(dx, COLS - dx);
      if (Math.hypot(dx, fy - sy) > 0.62) continue;
      if (f.fright) {
        const p = 200 * Math.pow(2, eatChain++);
        foxesCaught++;
        f.mode = 'eaten'; f.fright = false;
        addScore(p);
        popup(fx, fy, '‎+' + p, '#9dffb0');
        freezeT = 0.45;
        snd.tone('square', 300, 1400, 0, 0.3, 0.07);
        crumbs(fx, fy, '255,255,255', 10);
      } else { die(); break; }
    }
    tickFx(dt);
  }

  function tickFx(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += 6 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (let i = popups.length - 1; i >= 0; i--) { const p = popups[i]; p.life -= dt; p.y -= 0.8 * dt; if (p.life <= 0) popups.splice(i, 1); }
  }
  function crumbs(x, y, col, n) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(1, 4);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: rand(0.3, 0.6), max: 0.6, s: rand(0.05, 0.12), col });
    }
  }
  function popup(x, y, text, col, size) { popups.push({ x, y, text, col, size: size || 0.9, life: 1, max: 1 }); }

  // ---------- drawing ----------
  function drawSquirrel(c, x, y, s, face, tilt, tt, moving, mouth) {
    c.save(); c.translate(x, y); c.rotate(tilt); c.scale(face, 1);
    const wig = moving ? Math.sin(tt * 14) * 0.14 : Math.sin(tt * 3) * 0.06;
    c.save(); c.translate(-0.3 * s, 0.25 * s); c.rotate(-0.25 + wig);
    c.beginPath(); c.moveTo(0, 0);
    c.bezierCurveTo(-0.95 * s, 0.1 * s, -1.05 * s, -0.95 * s, -0.45 * s, -1.2 * s);
    c.bezierCurveTo(-0.02 * s, -1.35 * s, 0.28 * s, -0.98 * s, 0.02 * s, -0.76 * s);
    c.bezierCurveTo(-0.28 * s, -0.86 * s, -0.55 * s, -0.62 * s, -0.42 * s, -0.36 * s);
    c.bezierCurveTo(-0.3 * s, -0.14 * s, -0.12 * s, -0.04 * s, 0, 0);
    const g = c.createLinearGradient(-s, -s, 0, 0);
    g.addColorStop(0, '#f0a35e'); g.addColorStop(1, '#a8521f');
    c.fillStyle = g; c.fill();
    c.lineWidth = 0.05 * s; c.strokeStyle = 'rgba(60,20,0,.45)'; c.stroke();
    c.strokeStyle = 'rgba(255,220,170,.5)'; c.lineWidth = 0.04 * s;
    c.beginPath(); c.moveTo(-0.35 * s, -0.25 * s); c.quadraticCurveTo(-0.8 * s, -0.7 * s, -0.42 * s, -1.05 * s); c.stroke();
    c.restore();
    const step = moving ? Math.sin(tt * 18) * 0.09 * s : 0;
    c.fillStyle = '#7a3a14';
    c.beginPath(); c.ellipse(-0.18 * s + step, 0.58 * s, 0.16 * s, 0.08 * s, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(0.24 * s - step, 0.58 * s, 0.16 * s, 0.08 * s, 0, 0, TAU); c.fill();
    c.fillStyle = '#b9622a';
    c.beginPath(); c.ellipse(0, 0.2 * s, 0.5 * s, 0.42 * s, 0, 0, TAU); c.fill();
    c.fillStyle = '#f6d7a7';
    c.beginPath(); c.ellipse(0.2 * s, 0.28 * s, 0.24 * s, 0.28 * s, 0, 0, TAU); c.fill();
    const hb = 1 + mouth * 0.12;
    c.save(); c.translate(0.42 * s, -0.24 * s); c.scale(hb, hb);
    c.fillStyle = '#a8521f';
    c.beginPath(); c.moveTo(-0.14 * s, -0.24 * s); c.lineTo(0.0, -0.64 * s); c.lineTo(0.13 * s, -0.24 * s); c.closePath(); c.fill();
    c.fillStyle = '#f2a7a0';
    c.beginPath(); c.moveTo(-0.07 * s, -0.27 * s); c.lineTo(0.0, -0.52 * s); c.lineTo(0.07 * s, -0.27 * s); c.closePath(); c.fill();
    c.fillStyle = '#c46a2e';
    c.beginPath(); c.arc(0, 0, 0.34 * s, 0, TAU); c.fill();
    c.fillStyle = '#f6d7a7';
    c.beginPath(); c.ellipse(0.22 * s, 0.08 * s, 0.19 * s, 0.15 * s, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,120,120,.45)';
    c.beginPath(); c.arc(0.05 * s, 0.12 * s, 0.07 * s, 0, TAU); c.fill();
    c.fillStyle = '#1a0d06';
    c.beginPath(); c.arc(0.09 * s, -0.08 * s, 0.085 * s, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0.12 * s, -0.11 * s, 0.03 * s, 0, TAU); c.fill();
    c.fillStyle = '#3b1f14'; c.beginPath(); c.arc(0.4 * s, 0.03 * s, 0.055 * s, 0, TAU); c.fill();
    if (mouth > 0.3) { c.fillStyle = '#6b1d1d'; c.beginPath(); c.ellipse(0.3 * s, 0.18 * s, 0.06 * s, 0.05 * s * mouth, 0, 0, TAU); c.fill(); }
    c.restore();
    c.restore();
  }

  function drawFox(c, x, y, s, f, tt) {
    c.save(); c.translate(x, y);
    const look = f.dir || f.heading || [0, 1];
    if (f.mode === 'eaten') {
      for (const ex of [-0.18, 0.18]) {
        c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ex * s, -0.1 * s, 0.14 * s, 0.18 * s, 0, 0, TAU); c.fill();
        c.fillStyle = '#1c2a4a'; c.beginPath(); c.arc(ex * s + look[1] * 0.06 * s, -0.1 * s + look[0] * 0.07 * s, 0.07 * s, 0, TAU); c.fill();
      }
      c.restore(); return;
    }
    const fr = f.fright, flash = fr && frightT < 1.8 && Math.floor(tt * 6) % 2 === 0;
    const body = fr ? (flash ? '#f1f3f5' : '#5c7cfa') : f.body;
    const dark = fr ? (flash ? '#adb5bd' : '#2b3c9e') : f.dark;
    c.scale(f.face, 1);
    if (fr) c.rotate(Math.sin(tt * 12) * 0.08);
    c.save(); c.translate(-0.35 * s, 0.12 * s); c.rotate(-0.55 + Math.sin(tt * 8 + f.i) * 0.18);
    c.fillStyle = body;
    c.beginPath(); c.ellipse(-0.35 * s, 0, 0.46 * s, 0.2 * s, 0, 0, TAU); c.fill();
    c.fillStyle = fr ? dark : '#fff8ee';
    c.beginPath(); c.ellipse(-0.72 * s, 0, 0.15 * s, 0.13 * s, 0, 0, TAU); c.fill();
    c.restore();
    const step = Math.sin(tt * 16 + f.i) * 0.07 * s;
    c.fillStyle = dark;
    c.fillRect(-0.28 * s + step, 0.4 * s, 0.12 * s, 0.22 * s);
    c.fillRect(0.18 * s - step, 0.4 * s, 0.12 * s, 0.22 * s);
    c.fillStyle = body;
    c.beginPath(); c.ellipse(0, 0.18 * s, 0.48 * s, 0.34 * s, 0, 0, TAU); c.fill();
    c.fillStyle = fr ? 'rgba(255,255,255,.3)' : '#fff8ee';
    c.beginPath(); c.ellipse(0.24 * s, 0.28 * s, 0.15 * s, 0.19 * s, 0, 0, TAU); c.fill();
    c.save(); c.translate(0.38 * s, -0.22 * s);
    c.fillStyle = body;
    c.beginPath(); c.moveTo(-0.26 * s, -0.08 * s); c.lineTo(-0.2 * s, -0.62 * s); c.lineTo(0.02 * s, -0.24 * s); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(0.02 * s, -0.24 * s); c.lineTo(0.2 * s, -0.62 * s); c.lineTo(0.28 * s, -0.08 * s); c.closePath(); c.fill();
    c.fillStyle = dark;
    c.beginPath(); c.moveTo(-0.2 * s, -0.4 * s); c.lineTo(-0.2 * s, -0.62 * s); c.lineTo(-0.08 * s, -0.42 * s); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(0.1 * s, -0.42 * s); c.lineTo(0.2 * s, -0.62 * s); c.lineTo(0.22 * s, -0.4 * s); c.closePath(); c.fill();
    c.fillStyle = body;
    c.beginPath(); c.arc(0, 0, 0.3 * s, 0, TAU); c.fill();
    c.fillStyle = fr ? 'rgba(255,255,255,.35)' : '#fff8ee';
    c.beginPath(); c.moveTo(-0.05 * s, 0.02 * s); c.quadraticCurveTo(0.3 * s, -0.08 * s, 0.6 * s, 0.08 * s); c.quadraticCurveTo(0.3 * s, 0.3 * s, -0.12 * s, 0.22 * s); c.closePath(); c.fill();
    c.fillStyle = '#1a1210'; c.beginPath(); c.arc(0.59 * s, 0.08 * s, 0.055 * s, 0, TAU); c.fill();
    if (fr) {
      c.strokeStyle = '#fff'; c.lineWidth = 0.035 * s;
      for (const ex of [-0.04, 0.2]) {
        c.beginPath();
        for (let a = 0; a < 9; a += 0.4) { const rr = 0.012 * s * a; c.lineTo(ex * s + Math.cos(a + tt * 8) * rr, -0.08 * s + Math.sin(a + tt * 8) * rr); }
        c.stroke();
      }
    } else {
      const lx = look[1] * f.face * 0.025 * s, ly = look[0] * 0.03 * s;
      for (const ex of [-0.03, 0.2]) {
        c.fillStyle = '#fff6d6'; c.beginPath(); c.ellipse(ex * s, -0.08 * s, 0.075 * s, 0.06 * s, -0.2, 0, TAU); c.fill();
        c.fillStyle = '#1a1210'; c.beginPath(); c.arc(ex * s + lx, -0.08 * s + ly, 0.04 * s, 0, TAU); c.fill();
      }
      c.strokeStyle = dark; c.lineWidth = 0.035 * s; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-0.1 * s, -0.19 * s); c.lineTo(0.04 * s, -0.15 * s); c.moveTo(0.14 * s, -0.16 * s); c.lineTo(0.28 * s, -0.2 * s); c.stroke();
    }
    c.restore();
    c.restore();
  }

  function buildMaze() {
    mazeCv = document.createElement('canvas');
    mazeCv.width = Math.round(COLS * CS * DPR); mazeCv.height = Math.round(ROWS * CS * DPR);
    const c = mazeCv.getContext('2d'); c.scale(DPR, DPR);
    const w = COLS * CS, h = ROWS * CS;
    let g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
    g.addColorStop(0, '#2b3d22'); g.addColorStop(1, '#16220f');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < COLS * ROWS * 3; i++) {
      c.strokeStyle = R() < 0.5 ? 'rgba(120,170,80,.18)' : 'rgba(0,0,0,.18)';
      c.lineWidth = 1;
      const x = R() * w, y = R() * h;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 3, y - 3 - R() * 3); c.stroke();
    }
    for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) if (MAP[r][k] === 'F') { c.fillStyle = 'rgba(40,24,12,.7)'; c.fillRect(k * CS, r * CS, CS, CS); }
    const isW = (r, k) => r >= 0 && r < ROWS && k >= 0 && k < COLS && MAP[r][k] === '#';
    const pass = (inset, color, dy) => {
      c.fillStyle = color;
      for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) {
        if (!isW(r, k)) continue;
        const x = k * CS, y = r * CS + dy;
        c.beginPath(); c.roundRect ? c.roundRect(x + inset, y + inset, CS - inset * 2, CS - inset * 2, CS * 0.35) : c.rect(x + inset, y + inset, CS - inset * 2, CS - inset * 2); c.fill();
        if (isW(r, k + 1)) c.fillRect(x + CS / 2, y + inset, CS, CS - inset * 2);
        if (isW(r + 1, k)) c.fillRect(x + inset, y + CS / 2, CS - inset * 2, CS);
        if (isW(r, k + 1) && isW(r + 1, k) && isW(r + 1, k + 1)) c.fillRect(x + CS / 2, y + CS / 2, CS, CS);
      }
    };
    pass(CS * 0.08, 'rgba(0,0,0,.4)', CS * 0.1);
    pass(CS * 0.08, '#1f5124', 0);
    pass(CS * 0.2, '#2f7a33', -CS * 0.04);
    for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) {
      if (!isW(r, k)) continue;
      for (let i = 0; i < 3; i++) {
        c.fillStyle = R() < 0.5 ? 'rgba(120,200,100,.55)' : 'rgba(15,50,20,.5)';
        c.beginPath(); c.arc(k * CS + CS * (0.25 + R() * 0.5), r * CS + CS * (0.2 + R() * 0.5), CS * (0.05 + R() * 0.06), 0, TAU); c.fill();
      }
      if (R() < 0.08) { c.fillStyle = '#ff8fa3'; c.beginPath(); c.arc(k * CS + CS * 0.5, r * CS + CS * 0.4, CS * 0.07, 0, TAU); c.fill(); }
    }
    c.fillStyle = '#b07a3c';
    c.fillRect(7 * CS + CS * 0.05, 7 * CS + CS * 0.4, CS * 0.9, CS * 0.2);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(7 * CS + CS * 0.05, 7 * CS + CS * 0.55, CS * 0.9, CS * 0.05);
    for (const side of [0, 1]) {
      g = c.createLinearGradient(side ? w : 0, 0, side ? w - CS * 1.5 : CS * 1.5, 0);
      g.addColorStop(0, 'rgba(5,10,5,.95)'); g.addColorStop(1, 'rgba(5,10,5,0)');
      c.fillStyle = g; c.fillRect(side ? w - CS * 1.5 : 0, TUNNEL * CS, CS * 1.5, CS);
    }
  }

  function draw() {
    const c = ctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, W, H);
    const S = A.sprites();
    const bw = COLS * CS, bh = ROWS * CS;
    c.save();
    c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 30; c.shadowOffsetY = 10;
    c.fillStyle = '#0d150a'; c.fillRect(ox - 4, oy - 4, bw + 8, bh + 8);
    c.restore();
    if (phase === 'clear' && Math.floor(phaseT * 5) % 2 === 0) c.filter = 'brightness(1.6) saturate(1.3)';
    c.drawImage(mazeCv, ox, oy, bw, bh);
    c.filter = 'none';
    c.save();
    c.beginPath(); c.rect(ox, oy, bw, bh); c.clip();
    c.translate(ox, oy);
    for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) {
      const v = dots[r] && dots[r][k];
      if (!v) continue;
      const x = (k + 0.5) * CS, y = (r + 0.5) * CS;
      if (v === 1) { c.save(); c.translate(x, y + Math.sin(t * 3 + k + r) * CS * 0.03); A.drawSprite(c, S.acorn, CS * 0.16); c.restore(); }
      else {
        const pulse = 1 + Math.sin(t * 6) * 0.12;
        const g = c.createRadialGradient(x, y, 0, x, y, CS * 0.7);
        g.addColorStop(0, 'rgba(255,215,80,.55)'); g.addColorStop(1, 'rgba(255,215,80,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, CS * 0.7, 0, TAU); c.fill();
        c.save(); c.translate(x, y); c.rotate(Math.sin(t * 4) * 0.2); A.drawSprite(c, S.gold, CS * 0.3 * pulse); c.restore();
      }
    }
    if (bonus) {
      const x = (bonus.c + 0.5) * CS, y = (bonus.r + 0.5) * CS;
      if (bonus.t > 2 || Math.floor(t * 8) % 2) { c.save(); c.translate(x, y + Math.sin(t * 5) * CS * 0.06); A.drawSprite(c, A.tiles()[4], CS * 0.32); c.restore(); }
    }
    const drawAt = (e, fn) => {
      const [x, y] = pos(e);
      for (const off of [0, -COLS, COLS]) {
        const xx = x + off;
        if (xx < -1 || xx > COLS) continue;
        fn((xx + 0.5) * CS, (y + 0.5) * CS);
      }
    };
    if (sq && phase !== 'menu') {
      for (const f of foxes) {
        drawAt(f, (x, y) => {
          const by = f.mode === 'den' ? Math.sin(t * 5 + f.bob) * CS * 0.12 : 0;
          drawFox(c, x, y + by, CS * 0.5, f, t);
        });
      }
      drawAt(sq, (x, y) => {
        const h = sq.heading || [0, -1];
        const moving = !!sq.dir && phase === 'play';
        if (phase === 'dying') {
          const k = 1 - phaseT / 1.6;
          c.save(); c.translate(x, y); c.rotate(k * TAU * 2); c.scale(1 - k * 0.8, 1 - k * 0.8);
          drawSquirrel(c, 0, 0, CS * 0.5, sq.face, 0, t, false, 0);
          c.restore();
        } else drawSquirrel(c, x, y, CS * 0.5, sq.face, h[0] * 0.45 * sq.face, t, moving, sq.mouth);
      });
    }
    for (const p of parts) {
      c.fillStyle = `rgba(${p.col},${p.life / p.max})`;
      c.beginPath(); c.arc((p.x + 0.5) * CS, (p.y + 0.5) * CS, p.s * CS, 0, TAU); c.fill();
    }
    c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const p of popups) {
      const sz = CS * p.size;
      c.globalAlpha = Math.min(1, p.life * 2.5);
      c.font = `900 ${sz}px Heebo, system-ui, sans-serif`;
      c.lineWidth = sz * 0.22; c.strokeStyle = 'rgba(20,10,4,.85)';
      c.strokeText(p.text, (p.x + 0.5) * CS, (p.y + 0.5) * CS);
      c.fillStyle = p.col; c.fillText(p.text, (p.x + 0.5) * CS, (p.y + 0.5) * CS);
      c.globalAlpha = 1;
    }
    if (phase === 'ready') {
      const txt = phaseT > 0.6 ? 'מוכנים?' : 'רוצו!';
      const sz = CS * 1.15;
      c.font = `900 ${sz}px Heebo, system-ui, sans-serif`;
      c.lineWidth = sz * 0.2; c.strokeStyle = 'rgba(20,10,4,.9)';
      const y = (START[0] - 2 + 0.5) * CS;
      c.strokeText(txt, bw / 2, y); c.fillStyle = '#ffe066'; c.fillText(txt, bw / 2, y);
    }
    if (frightT > 0 && phase === 'play') {
      c.fillStyle = `rgba(90,120,255,${Math.min(0.12, frightT * 0.05)})`; c.fillRect(0, 0, bw, bh);
    }
    c.restore();
  }

  // ---------- input ----------
  const KEYS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], KeyW: [-1, 0], KeyS: [1, 0], KeyA: [0, -1], KeyD: [0, 1] };
  function onKey(e) {
    if (KEYS[e.code]) { e.preventDefault(); setNext(KEYS[e.code]); }
    else if (e.code === 'Escape' || e.code === 'KeyP') phase === 'paused' ? resume() : pause();
  }
  function onDown(e) {
    if (e.target.closest('button')) return;
    snd.unlock();
    swipe = { x: e.clientX, y: e.clientY, id: e.pointerId };
  }
  function onMove(e) {
    if (!swipe || swipe.id !== e.pointerId) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    if (Math.hypot(dx, dy) < 16) return;
    setNext(Math.abs(dx) > Math.abs(dy) ? [0, Math.sign(dx)] : [Math.sign(dy), 0]);
    swipe.x = e.clientX; swipe.y = e.clientY;
  }
  function onUp() { swipe = null; }
  function onVis() { if (document.visibilityState === 'hidden') pause(); }

  // ---------- DOM ----------
  let lifeUrl = '';
  function updateHud() {
    if (!el.score) return;
    el.score.textContent = score;
    el.level.textContent = level;
    el.lives.innerHTML = Array.from({ length: Math.max(0, lives) }, () => `<img src="${lifeUrl}" alt="" style="width:26px;height:26px">`).join('');
  }
  function showPanel(name) {
    for (const k in el.panels) el.panels[k].hidden = k !== name;
    el.hud.hidden = name === 'menu';
    root.querySelectorAll('[data-z="mute"]').forEach(n => { n.innerHTML = A.muteLabel(); });
    if (name === 'menu') el.menuBest.textContent = best() ? 'השיא שלך: ' + best() : '';
  }
  function onClick(e) {
    const b = e.target.closest('[data-z]');
    if (!b) return;
    const a = b.dataset.z;
    if (a === 'play' || a === 'again') startGame();
    else if (a === 'pause') pause();
    else if (a === 'resume') resume();
    else if (a === 'menu') { phase = 'menu'; showPanel('menu'); }
    else if (a === 'exit') {
      if (['play', 'ready', 'dying', 'clear', 'paused'].indexOf(phase) !== -1 && score > 0) { phase = 'menu'; A.report('maze', score); }
      if (onExit) onExit();
    }
    else if (a === 'mute') { snd.setMuted(!snd.muted()); root.querySelectorAll('[data-z="mute"]').forEach(n => { n.innerHTML = A.muteLabel(); }); }
  }

  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    W = root.clientWidth || innerWidth; H = root.clientHeight || innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    const top = (el.hud.getBoundingClientRect().bottom - root.getBoundingClientRect().top) || 70;
    const avail = H - top - 20;
    CS = Math.floor(Math.min((W - 16) / COLS, avail / ROWS) * 2) / 2;
    ox = Math.round((W - CS * COLS) / 2);
    oy = Math.round(top + 10 + Math.max(0, (avail - CS * ROWS) / 2));
    buildMaze();
  }

  function build(container) {
    A.injectCss();
    const lc = document.createElement('canvas'); lc.width = lc.height = 64;
    const lctx = lc.getContext('2d');
    drawSquirrel(lctx, 36, 36, 24, 1, 0, 0, false, 0);
    lifeUrl = lc.toDataURL();
    const fc = document.createElement('canvas'); fc.width = fc.height = 80;
    drawFox(fc.getContext('2d'), 40, 44, 30, Object.assign({ i: 0, face: 1, mode: 'roam', fright: false }, FOXES[0]), 0);
    const foxUrl = fc.toDataURL();
    const S = A.sprites();
    root = document.createElement('div');
    root.className = 'gx-root';
    root.style.background = 'radial-gradient(120% 70% at 50% 0%, #22351c 0%, #111c0d 55%, #070c05 100%)';
    root.innerHTML = `
      <canvas class="gx-cv"></canvas>
      <div class="gx-hud" hidden>
        <button class="gx-icon" data-z="exit" aria-label="חזרה למשחקים">${ICONS.back}</button>
        <div class="gx-stat wide"><small>ניקוד</small><b data-h="score">0</b></div>
        <div class="gx-stat"><small>שלב</small><b data-h="level">1</b></div>
        <div class="gx-stat" style="display:flex;align-items:center;justify-content:center;gap:2px;min-height:48px;direction:ltr" data-h="lives"></div>
        <button class="gx-icon" data-z="pause" aria-label="הפסקה">${ICONS.pause}</button>
      </div>
      <div class="gx-panel" data-p="menu" style="--g1:#ffe8a3;--g2:#f08c00;--g3:#a84300">
        <div class="gx-card">
          <span class="gx-kicker">מרדף ביער</span>
          <h1 class="gx-title">מבוך<br><span>הסנאי</span></h1>
          <p class="gx-sub">החליקו לכיוון שאליו הסנאי צריך לפנות (או השתמשו בחצים). אספו את כל הבלוטים בלי להיתפס.</p>
          <div class="gx-legend">
            <div><img src="${S.url.acorn}" alt=""><b>בלוט</b><span>‎10 נקודות</span></div>
            <div><img src="${S.url.gold}" alt=""><b>בלוט זהב</b><span>השועלים נבהלים</span></div>
            <div><img src="${foxUrl}" alt=""><b>שועל</b><span>מבוהל? תפסו אותו</span></div>
          </div>
          <div class="gx-btns">
            <button class="gx-btn primary" data-z="play">שחקו <small data-h="menuBest"></small></button>
            <button class="gx-btn" data-z="exit">חזרה לכל המשחקים</button>
          </div>
          <button class="gx-mute" data-z="mute"></button>
        </div>
      </div>
      <div class="gx-panel" data-p="pause" hidden>
        <div class="gx-card">
          <span class="gx-kicker">הפסקה</span>
          <h1 class="gx-title" style="font-size:2rem">השועלים<br>מחכים...</h1>
          <div class="gx-btns" style="margin-top:18px">
            <button class="gx-btn primary" data-z="resume">המשך</button>
            <button class="gx-btn" data-z="menu">לתפריט</button>
          </div>
          <button class="gx-mute" data-z="mute"></button>
        </div>
      </div>
      <div class="gx-panel" data-p="over" hidden>
        <div class="gx-card">
          <span class="gx-kicker">השועלים ניצחו הפעם</span>
          <div class="gx-big" data-o="score">0</div>
          <div class="gx-new" data-o="isNew" hidden>שיא חדש!</div>
          <div data-o="lb" hidden style="margin-top:12px;font-size:.88rem;font-weight:700;color:#ffcf8a;line-height:1.4"></div>
          <div class="gx-stats">
            <div><b data-o="level">1</b><span>הגעת לשלב</span></div>
            <div><b data-o="caught">0</b><span>שועלים נתפסו</span></div>
            <div><b data-o="best">0</b><span>השיא שלך</span></div>
          </div>
          <div class="gx-btns">
            <button class="gx-btn primary" data-z="again">עוד משחק</button>
            <button class="gx-btn" data-z="exit">חזרה לכל המשחקים</button>
          </div>
        </div>
      </div>`;
    container.appendChild(root);
    cv = root.querySelector('.gx-cv'); ctx = cv.getContext('2d');
    el.hud = root.querySelector('.gx-hud');
    const h = n => root.querySelector(`[data-h="${n}"]`);
    el.score = h('score'); el.level = h('level'); el.lives = h('lives'); el.menuBest = h('menuBest');
    el.panels = {}; root.querySelectorAll('.gx-panel').forEach(p => { el.panels[p.dataset.p] = p; });
    el.o = {}; root.querySelectorAll('[data-o]').forEach(n => { el.o[n.dataset.o] = n; });

    root.addEventListener('click', onClick);
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onUp);
    window.addEventListener('resize', layout);
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVis);
    document.body.classList.add('gx-on');

    el.hud.hidden = false; // למדידה
    layout();
    resetDots(); resetActors();
    phase = 'menu';
    showPanel('menu');
    updateHud();
    lastNow = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function thumb(c, w, h) {
    const cs = Math.min(w, h) / 5;
    c.save(); c.translate((w - cs * 5) / 2, (h - cs * 5) / 2);
    c.fillStyle = '#1f5124';
    const hedge = (x, y, ww, hh) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, ww, hh, cs * 0.3) : c.rect(x, y, ww, hh); c.fill(); };
    hedge(0, cs * 0.6, cs * 5, cs * 0.55); hedge(0, cs * 3.85, cs * 5, cs * 0.55);
    c.fillStyle = '#2f7a33'; hedge(cs * 0.1, cs * 0.66, cs * 4.8, cs * 0.3); hedge(cs * 0.1, cs * 3.91, cs * 4.8, cs * 0.3);
    const S = A.sprites();
    for (let i = 0; i < 2; i++) { c.save(); c.translate(cs * (2.55 + i * 0.6), cs * 2.6); A.drawSprite(c, S.acorn, cs * 0.2); c.restore(); }
    drawSquirrel(c, cs * 1.35, cs * 2.65, cs * 1.05, 1, 0, 0.3, false, 0.6);
    drawFox(c, cs * 4.15, cs * 2.55, cs * 0.95, Object.assign({ i: 0, face: -1, mode: 'roam', fright: false, dir: [0, -1] }, FOXES[0]), 0);
    c.restore();
  }

  window.AcornMaze = {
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
