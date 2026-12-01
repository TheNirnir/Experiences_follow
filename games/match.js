/* שלישיית האלון: מחליפים פריטי יער שכנים ומסדרים שלושה ומעלה בשורה.
   חושף window.AcornMatch = { mount(container, onExit), unmount(), thumb(ctx, w, h) }. */
(function () {
  'use strict';
  const A = window.AcornArt;
  const { TAU, rand, snd, store, ICONS } = A;
  const N = 8, TYPES = 6;
  const COLORS = ['200,120,50', '255,205,60', '140,215,245', '90,190,90', '150,110,240', '235,70,70'];
  const NAMES = ['בלוט', 'בלוט זהב', 'בלוט קרח', 'עלה אלון', 'פירות יער', 'פטרייה'];

  let root, cv, ctx, W = 0, H = 0, DPR = 1, CS = 40, ox = 0, oy = 0, S = 320, TOP = 120;
  let raf = 0, lastNow = 0, t = 0, onExit = null;
  let board = [], dying = [], parts = [], popups = [], leaves = [];
  let phase = 'menu', step = 'idle', swapPair = null, starSwap = false, chain = 0;
  let score = 0, level = 1, moves = 20, goal = 1000, levelScore = 0, bestChain = 0, bigMatches = 0;
  let sel = null, drag = null, idleT = 0, hint = null, shake = 0, nextId = 1;
  const el = {};

  const goalFor = L => 900 + (L - 1) * 450;
  const movesFor = L => Math.max(15, 22 - L);
  const best = () => +(store.get('match-best') || 0);

  // ---------- board ----------
  function tile(tp, r, c, y) { return { id: nextId++, t: tp, sp: null, x: c, y: y == null ? r : y, vy: 0, s: 1, land: 0, pop: 0 }; }
  const at = (r, c) => (r >= 0 && r < N && c >= 0 && c < N) ? board[r][c] : null;

  function fillBoard() {
    for (let tries = 0; tries < 50; tries++) {
      board = [];
      for (let r = 0; r < N; r++) {
        board.push([]);
        for (let c = 0; c < N; c++) {
          let tp;
          do { tp = (Math.random() * TYPES) | 0; }
          while ((c >= 2 && board[r][c - 1].t === tp && board[r][c - 2].t === tp) || (r >= 2 && board[r - 1][c].t === tp && board[r - 2][c].t === tp));
          board[r].push(tile(tp, r, c, r - N - 1 - rand(0, 1.5)));
        }
      }
      if (findMove()) return;
    }
  }

  function runAt(r, c) {
    const tp = board[r][c].t;
    let h = 1, v = 1;
    for (let k = c - 1; k >= 0 && board[r][k] && board[r][k].t === tp; k--) h++;
    for (let k = c + 1; k < N && board[r][k] && board[r][k].t === tp; k++) h++;
    for (let k = r - 1; k >= 0 && board[k][c] && board[k][c].t === tp; k--) v++;
    for (let k = r + 1; k < N && board[k][c] && board[k][c].t === tp; k++) v++;
    return h >= 3 || v >= 3;
  }

  function findMove() {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      if (board[r][c].sp === 'star') return [[r, c], c + 1 < N ? [r, c + 1] : [r, c - 1]];
      for (const [dr, dc] of [[0, 1], [1, 0]]) {
        const r2 = r + dr, c2 = c + dc;
        if (r2 >= N || c2 >= N) continue;
        swapCells(r, c, r2, c2);
        const ok = runAt(r, c) || runAt(r2, c2);
        swapCells(r, c, r2, c2);
        if (ok) return [[r, c], [r2, c2]];
      }
    }
    return null;
  }
  function swapCells(r1, c1, r2, c2) { const a = board[r1][c1]; board[r1][c1] = board[r2][c2]; board[r2][c2] = a; }

  function findRuns() {
    const runs = [];
    for (let r = 0; r < N; r++) {
      let c = 0;
      while (c < N) {
        let e = c + 1;
        while (e < N && board[r][e].t === board[r][c].t) e++;
        if (e - c >= 3) runs.push({ dir: 'h', t: board[r][c].t, cells: Array.from({ length: e - c }, (_, i) => [r, c + i]) });
        c = e;
      }
    }
    for (let c = 0; c < N; c++) {
      let r = 0;
      while (r < N) {
        let e = r + 1;
        while (e < N && board[e][c].t === board[r][c].t) e++;
        if (e - r >= 3) runs.push({ dir: 'v', t: board[r][c].t, cells: Array.from({ length: e - r }, (_, i) => [r + i, c]) });
        r = e;
      }
    }
    return runs;
  }

  const key = (r, c) => r * N + c;
  const unkey = k => [(k / N) | 0, k % N];

  // מחשב מה מתנקה (כולל שרשרת של פריטים מיוחדים) ומה נוצר
  function resolve(runs, extra) {
    const clear = new Set(extra || []);
    const create = new Map(); // key -> {t, sp}
    const pref = swapPair ? swapPair.map(([r, c]) => key(r, c)) : [];
    const hCells = new Map(), vCells = new Map();
    for (const run of runs) {
      for (const [r, c] of run.cells) { clear.add(key(r, c)); (run.dir === 'h' ? hCells : vCells).set(key(r, c), run); }
    }
    const used = new Set();
    // צורת L / T: פצצה במפגש
    for (const [k, hr] of hCells) {
      const vr = vCells.get(k);
      if (!vr || used.has(hr) || used.has(vr)) continue;
      used.add(hr); used.add(vr);
      create.set(k, { t: hr.t, sp: 'bomb' });
    }
    for (const run of runs) {
      if (used.has(run) || run.cells.length < 4) continue;
      const ks = run.cells.map(([r, c]) => key(r, c));
      const k = ks.find(x => pref.indexOf(x) !== -1) ?? ks[(ks.length / 2) | 0];
      create.set(k, { t: run.t, sp: run.cells.length >= 5 ? 'star' : run.dir });
    }
    for (const [k] of create) {
      const [r, c] = unkey(k);
      if (board[r][c].sp) create.delete(k); // פריט מיוחד שכבר קיים פשוט מתפוצץ
    }
    for (const k of create.keys()) clear.delete(k);

    // הפעלת פריטים מיוחדים שנתפסו בניקוי
    const queue = [...clear], fired = new Set();
    let special = 0;
    while (queue.length) {
      const k = queue.pop();
      const [r, c] = unkey(k);
      const tl = board[r][c];
      if (!tl || !tl.sp || fired.has(k)) continue;
      fired.add(k); special++;
      const hit = [];
      if (tl.sp === 'h') { for (let i = 0; i < N; i++) hit.push(key(r, i)); fx('beamH', r, c); }
      else if (tl.sp === 'v') { for (let i = 0; i < N; i++) hit.push(key(i, c)); fx('beamV', r, c); }
      else if (tl.sp === 'bomb') { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (at(r + i, c + j)) hit.push(key(r + i, c + j)); fx('bomb', r, c); }
      else if (tl.sp === 'star') { const tp = tl.starT != null ? tl.starT : tl.t; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (board[i][j].t === tp) hit.push(key(i, j)); fx('star', r, c, tp); }
      for (const h of hit) if (!create.has(h) && !clear.has(h)) { clear.add(h); queue.push(h); }
    }

    // ניקוד
    const mult = 1 + chain;
    let pts = 0;
    for (const run of runs) {
      const p = (run.cells.length * 20 + (run.cells.length - 3) * 40) * mult;
      pts += p;
      const [r, c] = run.cells[(run.cells.length / 2) | 0];
      popup(ox + (c + 0.5) * CS, oy + (r + 0.5) * CS, '‎+' + p, '#' + rgbHex(COLORS[run.t]), CS * 0.5);
    }
    const counted = new Set(runs.flatMap(run => run.cells.map(([r, c]) => key(r, c))));
    let bonus = 0;
    for (const k of clear) if (!counted.has(k)) bonus += 30 * mult;
    if (bonus) {
      pts += bonus;
      popup(W / 2, oy + S * 0.5, '‎+' + bonus, '#ffe9b8', CS * 0.6);
    }
    if (create.size) bigMatches += create.size;
    addScore(pts);

    // אנימציית היעלמות + חלקיקים
    for (const k of clear) {
      const [r, c] = unkey(k);
      const tl = board[r][c];
      if (!tl) continue;
      dying.push({ tl, r, c, p: 0 });
      board[r][c] = null;
      burst(r, c, tl.t);
    }
    for (const [k, info] of create) {
      const [r, c] = unkey(k);
      const tl = board[r][c];
      tl.sp = info.sp; tl.t = info.t; tl.pop = 1;
      snd.tone('sine', 660, 1320, 0.05, 0.25, 0.1);
    }
    sfxMatch(clear.size, special);
    if (chain >= 1) {
      const words = ['', 'יפה!', 'מצוין!', 'מדהים!', 'אגדי!', 'בלתי נתפס!'];
      popup(W / 2, oy - CS * 0.1 + S * 0.12, (words[Math.min(chain, 5)] || 'אגדי!') + ' ‎×' + mult, '#ffb347', CS * 0.75, 1.2);
    }
    if (special) shake = Math.max(shake, 0.25 + special * 0.08);
    step = 'clear';
  }
  const rgbHex = rgb => rgb.split(',').map(n => (+n).toString(16).padStart(2, '0')).join('');

  function gravity() {
    for (let c = 0; c < N; c++) {
      let w = N - 1;
      for (let r = N - 1; r >= 0; r--) {
        if (board[r][c]) {
          if (r !== w) { board[w][c] = board[r][c]; board[r][c] = null; }
          w--;
        }
      }
      for (let r = w; r >= 0; r--) board[r][c] = tile((Math.random() * TYPES) | 0, r, c, r - (w + 1) - 0.3);
    }
  }

  function shuffle() {
    const pool = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!board[r][c].sp) pool.push(board[r][c].t);
    for (let tries = 0; tries < 100; tries++) {
      for (let i = pool.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
      let k = 0;
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!board[r][c].sp) board[r][c].t = pool[k++];
      if (!findRuns().length && findMove()) break;
    }
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) board[r][c].pop = 1;
    hint = null; idleT = 0;
    popup(W / 2, oy + S / 2, 'ערבוב!', '#bdeeff', CS * 0.8, 1.2);
    snd.hiss('bandpass', 400, 0, 0.5, 0.15, 3000);
  }

  // ---------- turns ----------
  function trySwap(a, b) {
    if (phase !== 'play' || step !== 'idle') return;
    if (!b || b[0] < 0 || b[0] >= N || b[1] < 0 || b[1] >= N) return;
    if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) !== 1) return;
    snd.unlock();
    swapCells(a[0], a[1], b[0], b[1]);
    swapPair = [a, b];
    const t1 = board[a[0]][a[1]], t2 = board[b[0]][b[1]];
    starSwap = t1.sp === 'star' || t2.sp === 'star';
    step = 'swap'; chain = 0; sel = null; hint = null; idleT = 0;
    snd.tone('triangle', 420, 560, 0, 0.08, 0.08);
  }

  function afterTurn() {
    swapPair = null;
    if (levelScore >= goal) return levelDone();
    if (moves <= 0) return gameOver();
    if (!findMove()) shuffle();
  }

  function stepLogic() {
    const settled = isSettled();
    if (step === 'swap' && settled) {
      if (starSwap) {
        const [a, b] = swapPair;
        const ta = board[a[0]][a[1]], tb = board[b[0]][b[1]];
        moves--; updateHud();
        const extra = [];
        if (ta.sp === 'star' && tb.sp === 'star') {
          for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) extra.push(key(r, c));
          fx('star', a[0], a[1], -1);
        } else {
          const [sr, sc, other] = ta.sp === 'star' ? [a[0], a[1], tb] : [b[0], b[1], ta];
          board[sr][sc].starT = other.t;
          extra.push(key(sr, sc));
        }
        resolve([], extra);
        return;
      }
      const runs = findRuns();
      if (!runs.length) {
        const [a, b] = swapPair;
        swapCells(a[0], a[1], b[0], b[1]);
        step = 'swapback';
        snd.tone('square', 220, 160, 0, 0.12, 0.05);
        return;
      }
      moves--; updateHud();
      resolve(runs);
    } else if (step === 'swapback' && settled) {
      step = 'idle'; swapPair = null;
    } else if (step === 'clear' && !dying.length) {
      gravity(); step = 'fall';
    } else if (step === 'fall' && settled) {
      const runs = findRuns();
      if (runs.length) { chain++; bestChain = Math.max(bestChain, chain); swapPair = null; resolve(runs); }
      else { step = 'idle'; chain = 0; afterTurn(); }
    }
  }

  function isSettled() {
    if (dying.length) return false;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const tl = board[r][c];
      if (tl && (Math.abs(tl.x - c) > 0.001 || Math.abs(tl.y - r) > 0.001)) return false;
    }
    return true;
  }

  // ---------- flow ----------
  function startGame() {
    score = 0; level = 1; bestChain = 0; bigMatches = 0;
    startLevel();
  }
  function startLevel() {
    moves = movesFor(level); goal = goalFor(level); levelScore = 0;
    dying = []; parts = []; popups = [];
    step = 'idle'; chain = 0; sel = null; hint = null; idleT = 0; swapPair = null;
    fillBoard();
    phase = 'play';
    showPanel(null);
    updateHud();
    popup(W / 2, oy + S / 2, 'שלב ' + level, '#ffe9b8', CS * 1.1, 1.4);
    snd.unlock();
    [523, 659, 784].forEach((f, i) => snd.tone('triangle', f, f, i * 0.08, 0.2, 0.1));
  }
  function levelDone() {
    phase = 'levelup';
    const bonus = moves * 60;
    if (bonus) addScore(bonus, true);
    el.o.lvTitle.textContent = 'שלב ' + level + ' הושלם!';
    el.o.lvBonus.textContent = moves ? `בונוס על ${moves} מהלכים שנשארו: ‎+${bonus}` : 'בדיוק על הקשקש!';
    el.o.lvScore.textContent = score;
    showPanel('levelup');
    [523, 659, 784, 1047].forEach((f, i) => snd.tone('triangle', f, f, i * 0.1, 0.3, 0.12));
    for (let i = 0; i < 70; i++) confetti();
  }
  function gameOver() {
    phase = 'over';
    const prev = best(), isNew = score > prev;
    if (isNew) store.set('match-best', score);
    el.o.score.textContent = score;
    el.o.level.textContent = level;
    el.o.chain.textContent = bestChain + 1;
    el.o.best.textContent = Math.max(prev, score);
    el.o.isNew.hidden = !isNew || !score;
    A.report('match', score, el.o.lb);
    showPanel('over');
    [523, 392, 330, 262].forEach((f, i) => snd.tone('triangle', f, f, i * 0.12, 0.3, 0.12));
  }

  function addScore(p, silent) {
    score += p; levelScore += p;
    updateHud();
    if (!silent) A.bump(el.score);
  }

  // ---------- effects ----------
  function cellCenter(r, c) { return [ox + (c + 0.5) * CS, oy + (r + 0.5) * CS]; }
  function burst(r, c, tp) {
    const [x, y] = cellCenter(r, c);
    for (let i = 0; i < 7; i++) {
      const a = rand(0, TAU), v = rand(1.5, 5) * CS;
      parts.push({ k: 'chip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - CS * 2, life: rand(0.4, 0.7), max: 0.7, s: rand(0.06, 0.13) * CS, col: COLORS[tp], rot: rand(0, TAU) });
    }
    parts.push({ k: 'ring', x, y, life: 0.3, max: 0.3, col: COLORS[tp] });
  }
  function fx(kind, r, c, tp) {
    const [x, y] = cellCenter(r, c);
    if (kind === 'beamH' || kind === 'beamV') {
      parts.push({ k: kind, x, y, life: 0.4, max: 0.4 });
      snd.hiss('bandpass', 900, 0, 0.3, 0.2, 4000);
    } else if (kind === 'bomb') {
      parts.push({ k: 'boom', x, y, life: 0.45, max: 0.45 });
      snd.tone('sine', 160, 40, 0, 0.4, 0.4); snd.hiss('lowpass', 1000, 0, 0.35, 0.3, 150);
    } else if (kind === 'star') {
      parts.push({ k: 'rays', x, y, life: 0.7, max: 0.7 });
      [880, 1109, 1319, 1760].forEach((f, i) => snd.tone('sine', f, f, i * 0.05, 0.3, 0.1));
      for (let i = 0; i < 30; i++) {
        const a = rand(0, TAU), v = rand(2, 7) * CS;
        parts.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.5, 1), max: 1, s: rand(3, 7), col: `hsl(${rand(0, 360) | 0},90%,70%)` });
      }
    }
  }
  function sfxMatch(n, special) {
    const base = 523 * Math.pow(2, Math.min(chain, 8) / 12 * 2);
    snd.tone('triangle', base, base * 1.5, 0, 0.14, 0.12);
    snd.tone('sine', base * 2, base * 2, 0.04, 0.12, 0.06);
    if (n >= 5 && !special) snd.tone('sine', base * 1.5, base * 3, 0.08, 0.2, 0.06);
  }
  function popup(x, y, text, col, size, life) { popups.push({ x, y, text, col, size: Math.max(16, size), life: life || 0.9, max: life || 0.9 }); }
  function confetti() {
    parts.push({ k: 'conf', x: rand(0, W), y: rand(-H * 0.3, 0), vx: rand(-40, 40), vy: rand(40, 140), life: rand(2.5, 4), max: 4, s: rand(5, 9), rot: rand(0, TAU),
      col: ['255,224,102', '255,179,71', '255,107,107', '157,255,176', '189,238,255', '247,131,172'][(Math.random() * 6) | 0] });
  }

  // ---------- input ----------
  function cellAt(x, y) {
    const c = Math.floor((x - ox) / CS), r = Math.floor((y - oy) / CS);
    return (r >= 0 && r < N && c >= 0 && c < N) ? [r, c] : null;
  }
  function pos(e) { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
  function onDown(e) {
    if (phase !== 'play') return;
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    const [x, y] = pos(e);
    const cell = cellAt(x, y);
    if (!cell) { sel = null; return; }
    if (sel && Math.abs(sel[0] - cell[0]) + Math.abs(sel[1] - cell[1]) === 1) { trySwap(sel, cell); sel = null; drag = null; return; }
    sel = (sel && sel[0] === cell[0] && sel[1] === cell[1]) ? null : cell;
    drag = { cell, x, y };
    if (sel) snd.tone('sine', 700, 760, 0, 0.05, 0.04);
  }
  function onMove(e) {
    if (!drag) return;
    const [x, y] = pos(e);
    const dx = x - drag.x, dy = y - drag.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < CS * 0.35) return;
    const [r, c] = drag.cell;
    const b = Math.abs(dx) > Math.abs(dy) ? [r, c + Math.sign(dx)] : [r + Math.sign(dy), c];
    drag = null;
    trySwap([r, c], b);
  }
  function onUp() { drag = null; }

  // ---------- loop ----------
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now; t += dt;
    update(dt);
    draw();
  }

  function update(dt) {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const tl = board[r] && board[r][c];
      if (!tl) continue;
      if (tl.y < r) {
        if (step === 'swap' || step === 'swapback') tl.y = Math.min(r, tl.y + dt * 9);
        else {
          tl.vy += 38 * dt; tl.y += tl.vy * dt;
          if (tl.y >= r) { tl.y = r; tl.vy = 0; tl.land = 1; }
        }
      } else if (tl.y > r) tl.y = Math.max(r, tl.y - dt * 9);
      if (tl.x < c) tl.x = Math.min(c, tl.x + dt * 9);
      else if (tl.x > c) tl.x = Math.max(c, tl.x - dt * 9);
      tl.land = Math.max(0, tl.land - dt * 5);
      tl.pop = Math.max(0, tl.pop - dt * 3);
    }
    for (let i = dying.length - 1; i >= 0; i--) { dying[i].p += dt / 0.22; if (dying[i].p >= 1) dying.splice(i, 1); }
    if (phase === 'play') {
      stepLogic();
      if (step === 'idle') {
        idleT += dt;
        if (idleT > 6 && !hint) hint = findMove();
      }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      if (p.k === 'chip') { p.vy += CS * 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += 8 * dt; }
      else if (p.k === 'spark') { p.vx *= 0.93; p.vy *= 0.93; p.x += p.vx * dt; p.y += p.vy * dt; }
      else if (p.k === 'conf') { p.y += p.vy * dt; p.x += p.vx * dt + Math.sin(t * 3 + p.rot) * 30 * dt; p.rot += 4 * dt; }
    }
    for (let i = popups.length - 1; i >= 0; i--) { const p = popups[i]; p.life -= dt; p.y -= 30 * dt; if (p.life <= 0) popups.splice(i, 1); }
    for (const L of leaves) {
      L.y += L.vy * dt; L.x += Math.sin(t * L.sw + L.ph) * 25 * dt; L.rot += L.vr * dt;
      if (L.y > H + 20) { L.y = -20; L.x = rand(0, W); }
    }
    shake = Math.max(0, shake - dt * 1.5);
  }

  // ---------- draw ----------
  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  function drawTile(c, tl, x, y, scale, alpha) {
    const r = CS * 0.36 * scale;
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    if (tl.sp === 'star') {
      c.save(); c.rotate(t * 1.5);
      for (let i = 0; i < 8; i++) {
        c.fillStyle = `hsla(${(i * 45 + t * 120) % 360},90%,65%,.55)`;
        c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, CS * 0.55, i * TAU / 8, i * TAU / 8 + 0.3); c.closePath(); c.fill();
      }
      c.restore();
    } else if (tl.sp === 'bomb') {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, CS * 0.55);
      g.addColorStop(0, 'rgba(255,190,80,.0)'); g.addColorStop(0.55, `rgba(255,150,40,${0.35 + Math.sin(t * 8) * 0.15})`); g.addColorStop(1, 'rgba(255,120,40,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, CS * 0.55, 0, TAU); c.fill();
    } else if (tl.sp === 'h' || tl.sp === 'v') {
      c.save(); if (tl.sp === 'v') c.rotate(Math.PI / 2);
      const a = 0.45 + Math.sin(t * 7) * 0.2;
      c.fillStyle = `rgba(255,250,220,${a})`;
      rrect(c, -CS * 0.48, -CS * 0.1, CS * 0.96, CS * 0.2, CS * 0.1); c.fill();
      c.fillStyle = `rgba(255,255,255,${a + 0.2})`;
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * CS * 0.48, 0); c.lineTo(s * CS * 0.34, -CS * 0.12); c.lineTo(s * CS * 0.34, CS * 0.12); c.closePath(); c.fill(); }
      c.restore();
    }
    A.drawSprite(c, A.tiles()[tl.t], r);
    if (tl.sp === 'star') { c.fillStyle = '#fff'; A.star(c, r * 0.6, -r * 0.7, r * 0.35 * (1 + Math.sin(t * 9) * 0.25)); }
    c.restore();
  }

  function draw() {
    const c = ctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, W, H);
    for (const L of leaves) {
      c.save(); c.translate(L.x, L.y); c.rotate(L.rot); c.globalAlpha = L.a; c.fillStyle = L.col;
      c.beginPath(); c.moveTo(0, -L.s); c.quadraticCurveTo(L.s * 0.8, 0, 0, L.s); c.quadraticCurveTo(-L.s * 0.8, 0, 0, -L.s); c.fill();
      c.restore();
    }
    c.save();
    if (shake > 0) c.translate(rand(-1, 1) * shake * CS * 0.25, rand(-1, 1) * shake * CS * 0.25);

    // מסגרת עץ
    const pad = CS * 0.22;
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 30; c.shadowOffsetY = 12;
    let g = c.createLinearGradient(0, oy - pad, 0, oy + S + pad);
    g.addColorStop(0, '#8a5a2b'); g.addColorStop(1, '#4a2c12');
    c.fillStyle = g; rrect(c, ox - pad, oy - pad, S + pad * 2, S + pad * 2, CS * 0.4); c.fill();
    c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(255,220,170,.25)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(25,14,8,.82)'; rrect(c, ox - 3, oy - 3, S + 6, S + 6, CS * 0.25); c.fill();
    for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) {
      c.fillStyle = (r + k) % 2 ? 'rgba(255,240,210,.05)' : 'rgba(255,240,210,.1)';
      rrect(c, ox + k * CS + 2, oy + r * CS + 2, CS - 4, CS - 4, CS * 0.18); c.fill();
    }
    if (sel && phase === 'play') {
      c.strokeStyle = `rgba(255,236,170,${0.65 + Math.sin(t * 8) * 0.3})`; c.lineWidth = 3;
      rrect(c, ox + sel[1] * CS + 3, oy + sel[0] * CS + 3, CS - 6, CS - 6, CS * 0.2); c.stroke();
    }

    c.save();
    rrect(c, ox - 3, oy - 3, S + 6, S + 6, CS * 0.25); c.clip();
    for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) {
      const tl = board[r] && board[r][k];
      if (!tl) continue;
      let x = ox + (tl.x + 0.5) * CS, y = oy + (tl.y + 0.5) * CS;
      let sc = 1 + tl.pop * 0.3 - tl.land * 0.08;
      if (hint && hint.some(([hr, hc]) => hr === r && hc === k)) { x += Math.sin(t * 20) * CS * 0.05; sc *= 1 + Math.sin(t * 6) * 0.06; }
      if (sel && sel[0] === r && sel[1] === k) sc *= 1.08 + Math.sin(t * 8) * 0.04;
      drawTile(c, tl, x, y, sc, 1);
    }
    for (const d of dying) {
      const p = d.p;
      drawTile(c, d.tl, ox + (d.c + 0.5) * CS, oy + (d.r + 0.5) * CS, p < 0.3 ? 1 + p : (1.3 * (1 - (p - 0.3) / 0.7)), 1 - p * 0.6);
    }
    c.restore();

    for (const p of parts) {
      const k = p.life / p.max;
      if (p.k === 'chip') { c.fillStyle = `rgba(${p.col},${k})`; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); c.restore(); }
      else if (p.k === 'ring') { c.strokeStyle = `rgba(${p.col},${k})`; c.lineWidth = 3 * k + 0.5; c.beginPath(); c.arc(p.x, p.y, CS * (0.3 + (1 - k) * 0.5), 0, TAU); c.stroke(); }
      else if (p.k === 'spark') { c.globalAlpha = k; c.fillStyle = p.col; A.star(c, p.x, p.y, p.s); c.globalAlpha = 1; }
      else if (p.k === 'conf') { c.fillStyle = `rgba(${p.col},${Math.min(1, k * 2)})`; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.s / 2, -p.s * 0.3, p.s, p.s * 0.6); c.restore(); }
      else if (p.k === 'beamH' || p.k === 'beamV') {
        const w = CS * (0.2 + (1 - k) * 0.7);
        g = p.k === 'beamH' ? c.createLinearGradient(0, p.y - w, 0, p.y + w) : c.createLinearGradient(p.x - w, 0, p.x + w, 0);
        g.addColorStop(0, 'rgba(255,240,180,0)'); g.addColorStop(0.5, `rgba(255,255,240,${k})`); g.addColorStop(1, 'rgba(255,240,180,0)');
        c.fillStyle = g;
        if (p.k === 'beamH') c.fillRect(ox - pad, p.y - w, S + pad * 2, w * 2); else c.fillRect(p.x - w, oy - pad, w * 2, S + pad * 2);
      } else if (p.k === 'boom') {
        const rr = CS * (0.5 + (1 - k) * 1.6);
        g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr);
        g.addColorStop(0, `rgba(255,250,220,${k})`); g.addColorStop(0.5, `rgba(255,160,60,${k * 0.7})`); g.addColorStop(1, 'rgba(255,100,40,0)');
        c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, rr, 0, TAU); c.fill();
      } else if (p.k === 'rays') {
        c.save(); c.translate(p.x, p.y); c.rotate(t * 3);
        for (let i = 0; i < 12; i++) {
          c.fillStyle = `hsla(${i * 30},95%,70%,${k * 0.6})`;
          c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, S * 1.2 * (1 - k * 0.5), i * TAU / 12, i * TAU / 12 + 0.12); c.closePath(); c.fill();
        }
        c.restore();
      }
    }
    c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const p of popups) {
      const k = 1 - p.life / p.max;
      const sc = k < 0.15 ? 0.5 + k / 0.15 * 0.7 : k < 0.25 ? 1.2 - (k - 0.15) / 0.1 * 0.2 : 1;
      c.save(); c.globalAlpha = Math.min(1, p.life / p.max * 3); c.translate(p.x, p.y); c.scale(sc, sc);
      c.font = `900 ${p.size}px Heebo, system-ui, sans-serif`;
      c.lineWidth = p.size * 0.2; c.strokeStyle = 'rgba(40,14,4,.85)'; c.strokeText(p.text, 0, 0);
      c.fillStyle = p.col; c.fillText(p.text, 0, 0);
      c.restore();
    }
    c.restore();
  }

  // ---------- DOM ----------
  function updateHud() {
    if (!el.score) return;
    el.score.textContent = score;
    el.level.textContent = level;
    el.moves.textContent = moves;
    el.moves.parentNode.style.borderColor = moves <= 3 && phase === 'play' ? 'rgba(255,107,107,.8)' : '';
    const pct = Math.min(100, levelScore / goal * 100);
    el.bar.style.width = pct + '%';
    el.goal.textContent = `${Math.min(levelScore, goal)} / ${goal}`;
  }
  function showPanel(name) {
    for (const k in el.panels) el.panels[k].hidden = k !== name;
    el.hud.hidden = name === 'menu';
    el.goalWrap.hidden = name === 'menu';
    root.querySelectorAll('[data-m="mute"]').forEach(n => { n.innerHTML = A.muteLabel(); });
    if (name === 'menu') el.menuBest.textContent = best() ? 'השיא שלך: ' + best() : '';
  }
  function onClick(e) {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    const a = b.dataset.m;
    if (a === 'play' || a === 'again') startGame();
    else if (a === 'next') { level++; startLevel(); }
    else if (a === 'menu') { phase = 'menu'; showPanel('menu'); }
    else if (a === 'exit') {
      if ((phase === 'play' || phase === 'levelup') && score > 0) { phase = 'menu'; A.report('match', score); }
      if (onExit) onExit();
    }
    else if (a === 'mute') { snd.setMuted(!snd.muted()); showPanel(el.panels[phase] ? phase : null); if (!snd.muted()) snd.tone('sine', 660, 880, 0, 0.1, 0.1); }
  }

  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    W = root.clientWidth || innerWidth; H = root.clientHeight || innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    TOP = (el.goalWrap.getBoundingClientRect().bottom - root.getBoundingClientRect().top) || 120;
    const avail = H - TOP - 24;
    S = Math.floor(Math.min(W - 36, avail, 560) / N) * N;
    CS = S / N;
    ox = Math.round((W - S) / 2);
    oy = Math.round(TOP + 14 + Math.max(0, (avail - S) / 2));
  }

  function build(container) {
    A.injectCss();
    const T = A.tiles();
    const img = k => T[k].toDataURL();
    root = document.createElement('div');
    root.className = 'gx-root';
    root.style.background = 'radial-gradient(120% 70% at 50% 0%, #2f4a2a 0%, #16261a 55%, #0b140d 100%)';
    root.innerHTML = `
      <canvas class="gx-cv"></canvas>
      <div class="gx-hud">
        <button class="gx-icon" data-m="exit" aria-label="חזרה למשחקים">${ICONS.back}</button>
        <div class="gx-stat"><small>שלב</small><b data-h="level">1</b></div>
        <div class="gx-stat wide"><small>ניקוד</small><b data-h="score">0</b></div>
        <div class="gx-stat"><small>מהלכים</small><b data-h="moves">20</b></div>
      </div>
      <div class="m3-goal" style="position:absolute;top:calc(68px + env(safe-area-inset-top));left:12px;right:12px;display:flex;align-items:center;gap:10px;pointer-events:none">
        <div style="flex:1;height:12px;border-radius:99px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.12);overflow:hidden">
          <i data-h="bar" style="display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#9be15d,#ffe066,#ffb347);transition:width .4s cubic-bezier(.2,1.2,.4,1)"></i>
        </div>
        <span data-h="goal" style="font-size:.78rem;font-weight:800;color:rgba(255,240,215,.8);font-variant-numeric:tabular-nums;direction:ltr">0 / 1000</span>
      </div>
      <div class="gx-panel" data-p="menu" style="--g1:#d8f5a2;--g2:#69db7c;--g3:#2b8a3e;--b1:#a9e34b;--b2:#2f9e44;--b3:#1b5e20">
        <div class="gx-card">
          <span class="gx-kicker">משחק התאמה</span>
          <h1 class="gx-title">שלישיית<br><span>האלון</span></h1>
          <p class="gx-sub">החליקו פריט לשכן שלו כדי ליצור שורה של 3 ומעלה. הגיעו ליעד הנקודות לפני שנגמרים המהלכים.</p>
          <div class="gx-legend">
            <div><img src="${img(0)}" alt=""><b>4 בשורה</b><span>מנקה שורה או טור</span></div>
            <div><img src="${img(3)}" alt=""><b>צורת L או T</b><span>פצצה 3×3</span></div>
            <div><img src="${img(1)}" alt=""><b>5 בשורה</b><span>כוכב: מנקה סוג שלם</span></div>
          </div>
          <div class="gx-btns">
            <button class="gx-btn primary" data-m="play">שחקו <small data-h="menuBest"></small></button>
            <button class="gx-btn" data-m="exit">חזרה לכל המשחקים</button>
          </div>
          <button class="gx-mute" data-m="mute"></button>
        </div>
      </div>
      <div class="gx-panel" data-p="levelup" hidden style="--b1:#a9e34b;--b2:#2f9e44;--b3:#1b5e20">
        <div class="gx-card">
          <span class="gx-kicker">כל הכבוד</span>
          <h1 class="gx-title" data-o="lvTitle" style="font-size:2.1rem"></h1>
          <p class="gx-sub" data-o="lvBonus"></p>
          <div class="gx-big" data-o="lvScore">0</div>
          <div class="gx-btns" style="margin-top:16px">
            <button class="gx-btn primary" data-m="next">לשלב הבא</button>
            <button class="gx-btn" data-m="exit">חזרה לכל המשחקים</button>
          </div>
        </div>
      </div>
      <div class="gx-panel" data-p="over" hidden style="--b1:#a9e34b;--b2:#2f9e44;--b3:#1b5e20">
        <div class="gx-card">
          <span class="gx-kicker">נגמרו המהלכים</span>
          <div class="gx-big" data-o="score">0</div>
          <div class="gx-new" data-o="isNew" hidden>שיא חדש!</div>
          <div data-o="lb" hidden style="margin-top:12px;font-size:.88rem;font-weight:700;color:#ffcf8a;line-height:1.4"></div>
          <div class="gx-stats">
            <div><b data-o="level">1</b><span>הגעת לשלב</span></div>
            <div><b data-o="chain">1</b><span>שרשרת הכי ארוכה</span></div>
            <div><b data-o="best">0</b><span>השיא שלך</span></div>
          </div>
          <div class="gx-btns">
            <button class="gx-btn primary" data-m="again">עוד משחק</button>
            <button class="gx-btn" data-m="exit">חזרה לכל המשחקים</button>
          </div>
        </div>
      </div>`;
    container.appendChild(root);
    cv = root.querySelector('.gx-cv'); ctx = cv.getContext('2d');
    el.hud = root.querySelector('.gx-hud');
    el.goalWrap = root.querySelector('.m3-goal');
    const h = n => root.querySelector(`[data-h="${n}"]`);
    el.score = h('score'); el.level = h('level'); el.moves = h('moves'); el.bar = h('bar'); el.goal = h('goal'); el.menuBest = h('menuBest');
    el.panels = {}; root.querySelectorAll('.gx-panel').forEach(p => { el.panels[p.dataset.p] = p; });
    el.o = {}; root.querySelectorAll('[data-o]').forEach(n => { el.o[n.dataset.o] = n; });

    root.addEventListener('click', onClick);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    window.addEventListener('resize', layout);
    document.body.classList.add('gx-on');

    layout();
    leaves = Array.from({ length: 12 }, () => ({ x: rand(0, W), y: rand(-H, H), s: rand(6, 12), rot: rand(0, TAU), vr: rand(-2, 2), vy: rand(20, 45), sw: rand(0.8, 2), ph: rand(0, TAU),
      col: ['#e8590c', '#f59f00', '#c92a2a', '#74b816', '#fab005'][(Math.random() * 5) | 0], a: rand(0.25, 0.55) }));
    fillBoard();
    phase = 'menu';
    showPanel('menu');
    updateHud();
    lastNow = performance.now();
    raf = requestAnimationFrame(frame);
  }

  // תמונה קטנה לכרטיס במסך המשחקים
  function thumb(c, w, h) {
    const T = A.tiles();
    const n = 3, cs = Math.min(w, h) / (n + 0.4);
    const x0 = (w - cs * n) / 2, y0 = (h - cs * n) / 2;
    const grid = [[0, 3, 5], [4, 1, 1], [2, 1, 3]];
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) {
      c.fillStyle = (r + k) % 2 ? 'rgba(255,240,210,.08)' : 'rgba(255,240,210,.15)';
      c.beginPath(); c.roundRect ? c.roundRect(x0 + k * cs + 2, y0 + r * cs + 2, cs - 4, cs - 4, cs * 0.2) : c.rect(x0 + k * cs + 2, y0 + r * cs + 2, cs - 4, cs - 4); c.fill();
      c.save(); c.translate(x0 + (k + 0.5) * cs, y0 + (r + 0.5) * cs);
      A.drawSprite(c, T[grid[r][k]], cs * 0.36);
      c.restore();
    }
  }

  window.AcornMatch = {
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
      document.body.classList.remove('gx-on');
      if (root.isConnected) root.remove();
      root = null;
    },
    thumb
  };
})();
