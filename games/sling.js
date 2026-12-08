/* מבצר הסנאים: יורים בלוטים מרוגטקה על מבצרים של סנאים.
   כולל מנוע פיזיקה קטן (קופסאות ועיגולים, סיבוב, חיכוך, שינה) כדי שהמבנים יתמוטטו באמת.
   חושף window.AcornSling = { mount(container, onExit), unmount(), thumb(ctx, w, h) }. */
(function () {
  'use strict';
  const A = window.AcornArt;
  const { TAU, rand, snd, store, ICONS } = A;

  // ---------- פיזיקה ----------
  const GRAV = 20, STEP = 1 / 120, ITER = 10, SLOP = 0.01, BAUM = 0.35;
  const MATS = {
    wood: { d: 1, f: 0.6, e: 0.1, hp: 16, pts: 200, col: ['#c8914f', '#8a5a2b'] },
    stone: { d: 2.4, f: 0.7, e: 0.05, hp: 46, pts: 400, col: ['#a5abb3', '#6b7280'] },
    ice: { d: 0.9, f: 0.12, e: 0.1, hp: 6, pts: 100, col: ['#d6f3ff', '#7cc4e4'] },
    squirrel: { d: 0.8, f: 0.5, e: 0.2, hp: 7, pts: 2000 },
    acorn: { d: 3, f: 0.5, e: 0.25, hp: 1e9 },
    gold: { d: 7, f: 0.5, e: 0.2, hp: 1e9 },
    ground: { d: 0, f: 0.8, e: 0.1, hp: 1e9 }
  };
  let bodies = [];
  const cross = (ax, ay, bx, by) => ax * by - ay * bx;

  function makeBody(o) {
    const m = MATS[o.mat];
    const b = Object.assign({ x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, asleep: false, sleepT: 0, dmg: 0, id: Math.random() }, o);
    b.f = m.f; b.e = m.e; b.hp = o.hp || m.hp;
    if (b.shape === 'box') {
      b.hw = o.w / 2; b.hh = o.h / 2;
      const mass = m.d * o.w * o.h;
      b.invM = m.d ? 1 / mass : 0;
      b.invI = m.d ? 1 / (mass * (o.w * o.w + o.h * o.h) / 12) : 0;
      b.br = Math.hypot(b.hw, b.hh);
      b.hp *= Math.sqrt(o.w * o.h);
    } else {
      const mass = m.d * Math.PI * o.r * o.r;
      b.invM = m.d ? 1 / mass : 0;
      b.invI = m.d ? 1 / (0.5 * mass * o.r * o.r) : 0;
      b.br = o.r;
    }
    bodies.push(b);
    return b;
  }
  function verts(b) {
    const c = Math.cos(b.a), s = Math.sin(b.a), out = [];
    for (const [lx, ly] of [[-b.hw, -b.hh], [b.hw, -b.hh], [b.hw, b.hh], [-b.hw, b.hh]]) out.push([b.x + lx * c - ly * s, b.y + lx * s + ly * c]);
    return out;
  }
  function normals(v) {
    const out = [];
    for (let i = 0; i < 4; i++) {
      const a = v[i], b = v[(i + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      out.push([dy / l, -dx / l]);
    }
    return out;
  }
  function maxSep(Av, An, Bv) {
    let best = -Infinity, bi = 0;
    for (let i = 0; i < 4; i++) {
      let mn = Infinity;
      for (const v of Bv) mn = Math.min(mn, An[i][0] * (v[0] - Av[i][0]) + An[i][1] * (v[1] - Av[i][1]));
      if (mn > best) { best = mn; bi = i; }
    }
    return [best, bi];
  }
  function clip(v1, v2, nx, ny, o) {
    const d1 = nx * v1[0] + ny * v1[1] - o, d2 = nx * v2[0] + ny * v2[1] - o, out = [];
    if (d1 >= 0) out.push(v1);
    if (d2 >= 0) out.push(v2);
    if (d1 * d2 < 0) { const u = d1 / (d1 - d2); out.push([v1[0] + (v2[0] - v1[0]) * u, v1[1] + (v2[1] - v1[1]) * u]); }
    return out;
  }
  function boxBox(A1, B1) {
    const Av = verts(A1), An = normals(Av), Bv = verts(B1), Bn = normals(Bv);
    const [sa, ia] = maxSep(Av, An, Bv); if (sa > 0) return null;
    const [sb, ib] = maxSep(Bv, Bn, Av); if (sb > 0) return null;
    let rv, rn, iv, inn, idx, flip = false;
    if (sb > sa + 0.005) { rv = Bv; rn = Bn; iv = Av; inn = An; idx = ib; flip = true; }
    else { rv = Av; rn = An; iv = Bv; inn = Bn; idx = ia; }
    const n = rn[idx], r1 = rv[idx], r2 = rv[(idx + 1) % 4];
    let j = 0, mn = Infinity;
    for (let k = 0; k < 4; k++) { const d = inn[k][0] * n[0] + inn[k][1] * n[1]; if (d < mn) { mn = d; j = k; } }
    const tx = r2[0] - r1[0], ty = r2[1] - r1[1], tl = Math.hypot(tx, ty), ux = tx / tl, uy = ty / tl;
    let pts = clip(iv[j], iv[(j + 1) % 4], ux, uy, ux * r1[0] + uy * r1[1]);
    if (pts.length < 2) return null;
    pts = clip(pts[0], pts[1], -ux, -uy, -(ux * r2[0] + uy * r2[1]));
    if (pts.length < 2) return null;
    const out = [];
    for (const p of pts) {
      const sep = n[0] * (p[0] - r1[0]) + n[1] * (p[1] - r1[1]);
      if (sep <= 0) out.push({ x: p[0], y: p[1], pen: -sep });
    }
    if (!out.length) return null;
    return { nx: flip ? -n[0] : n[0], ny: flip ? -n[1] : n[1], pts: out };
  }
  function boxCircle(B, C) {
    const c = Math.cos(B.a), s = Math.sin(B.a);
    const dx = C.x - B.x, dy = C.y - B.y;
    const lx = dx * c + dy * s, ly = -dx * s + dy * c;
    const qx = Math.max(-B.hw, Math.min(B.hw, lx)), qy = Math.max(-B.hh, Math.min(B.hh, ly));
    let nx, ny, pen, px, py;
    if (qx === lx && qy === ly) {
      const ex = B.hw - Math.abs(lx), ey = B.hh - Math.abs(ly);
      if (ex < ey) { nx = Math.sign(lx) || 1; ny = 0; pen = ex + C.r; px = nx * B.hw; py = ly; }
      else { nx = 0; ny = Math.sign(ly) || 1; pen = ey + C.r; px = lx; py = ny * B.hh; }
    } else {
      const ddx = lx - qx, ddy = ly - qy, d = Math.hypot(ddx, ddy);
      if (d > C.r) return null;
      nx = ddx / d; ny = ddy / d; pen = C.r - d; px = qx; py = qy;
    }
    return { nx: nx * c - ny * s, ny: nx * s + ny * c, pts: [{ x: B.x + px * c - py * s, y: B.y + px * s + py * c, pen }] };
  }
  function circleCircle(A1, B1) {
    const dx = B1.x - A1.x, dy = B1.y - A1.y, d = Math.hypot(dx, dy);
    if (d > A1.r + B1.r || d === 0) return null;
    const nx = dx / d, ny = dy / d;
    return { nx, ny, pts: [{ x: A1.x + nx * A1.r, y: A1.y + ny * A1.r, pen: A1.r + B1.r - d }] };
  }
  function collide(a, b) {
    if (a.shape === 'box' && b.shape === 'box') return boxBox(a, b);
    if (a.shape === 'box') return boxCircle(a, b);
    if (b.shape === 'box') { const m = boxCircle(b, a); if (m) { m.nx = -m.nx; m.ny = -m.ny; } return m; }
    return circleCircle(a, b);
  }
  const moving = b => b.invM && !b.asleep;
  const im = b => b.asleep ? 0 : b.invM, ii = b => b.asleep ? 0 : b.invI;

  function wakeNear(x, y, r) {
    for (const b of bodies) if (b.invM && b.asleep && Math.hypot(b.x - x, b.y - y) < r + b.br + 0.15) { b.asleep = false; b.sleepT = 0; }
  }

  function physStep(dt, onHit) {
    for (const b of bodies) if (moving(b)) { b.vy -= GRAV * dt; b.vx *= 0.999; b.vy *= 0.999; b.w *= 0.995; }
    const cs = [];
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        if (!moving(a) && !moving(b)) continue;
        if (a.noHit && b.noHit) continue;
        if (Math.abs(a.x - b.x) > a.br + b.br || Math.abs(a.y - b.y) > a.br + b.br) continue;
        const m = collide(a, b);
        if (!m) continue;
        // התעוררות: גוף ישן שנפגע ממשהו שזז
        for (const [p, q] of [[a, b], [b, a]]) {
          if (q.asleep && q.invM && moving(p) && (Math.hypot(p.vx, p.vy) > 0.25 || Math.abs(p.w) > 0.4)) { q.asleep = false; q.sleepT = 0; }
        }
        m.a = a; m.b = b;
        const e = Math.max(a.e, b.e), f = Math.sqrt(a.f * b.f);
        for (const p of m.pts) {
          p.rax = p.x - a.x; p.ray = p.y - a.y; p.rbx = p.x - b.x; p.rby = p.y - b.y;
          const rna = cross(p.rax, p.ray, m.nx, m.ny), rnb = cross(p.rbx, p.rby, m.nx, m.ny);
          p.kn = 1 / (im(a) + im(b) + ii(a) * rna * rna + ii(b) * rnb * rnb || 1e9);
          const tx = -m.ny, ty = m.nx;
          const rta = cross(p.rax, p.ray, tx, ty), rtb = cross(p.rbx, p.rby, tx, ty);
          p.kt = 1 / (im(a) + im(b) + ii(a) * rta * rta + ii(b) * rtb * rtb || 1e9);
          const rvx = (b.vx - b.w * p.rby) - (a.vx - a.w * p.ray), rvy = (b.vy + b.w * p.rbx) - (a.vy + a.w * p.rax);
          const vn = rvx * m.nx + rvy * m.ny;
          p.bias = vn < -1 ? -e * vn : 0;
          p.pn = 0; p.pt = 0;
        }
        m.f = f;
        cs.push(m);
      }
    }
    for (let it = 0; it < ITER; it++) {
      for (const m of cs) {
        const a = m.a, b = m.b, nx = m.nx, ny = m.ny, tx = -ny, ty = nx;
        const ima = im(a), imb = im(b), iia = ii(a), iib = ii(b);
        for (const p of m.pts) {
          let rvx = (b.vx - b.w * p.rby) - (a.vx - a.w * p.ray), rvy = (b.vy + b.w * p.rbx) - (a.vy + a.w * p.rax);
          const vn = rvx * nx + rvy * ny;
          let dp = (-vn + p.bias) * p.kn;
          const p0 = p.pn; p.pn = Math.max(p0 + dp, 0); dp = p.pn - p0;
          let Px = nx * dp, Py = ny * dp;
          a.vx -= Px * ima; a.vy -= Py * ima; a.w -= iia * cross(p.rax, p.ray, Px, Py);
          b.vx += Px * imb; b.vy += Py * imb; b.w += iib * cross(p.rbx, p.rby, Px, Py);
          rvx = (b.vx - b.w * p.rby) - (a.vx - a.w * p.ray); rvy = (b.vy + b.w * p.rbx) - (a.vy + a.w * p.rax);
          const vt = rvx * tx + rvy * ty;
          let dt2 = -vt * p.kt;
          const t0 = p.pt, mx = m.f * p.pn; p.pt = Math.max(-mx, Math.min(mx, t0 + dt2)); dt2 = p.pt - t0;
          Px = tx * dt2; Py = ty * dt2;
          a.vx -= Px * ima; a.vy -= Py * ima; a.w -= iia * cross(p.rax, p.ray, Px, Py);
          b.vx += Px * imb; b.vy += Py * imb; b.w += iib * cross(p.rbx, p.rby, Px, Py);
        }
      }
    }
    for (const b of bodies) if (moving(b)) { b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; }
    for (const m of cs) {
      const a = m.a, b = m.b, ima = im(a), imb = im(b), sum = ima + imb;
      let pen = 0, jn = 0;
      for (const p of m.pts) { pen = Math.max(pen, p.pen); jn += p.pn; }
      if (sum > 0 && pen > SLOP) {
        const corr = (pen - SLOP) / sum * BAUM;
        a.x -= m.nx * corr * ima; a.y -= m.ny * corr * ima;
        b.x += m.nx * corr * imb; b.y += m.ny * corr * imb;
      }
      if (jn > 1) onHit(a, b, jn);
    }
    for (const b of bodies) {
      if (!moving(b)) continue;
      if (Math.hypot(b.vx, b.vy) < 0.15 && Math.abs(b.w) < 0.25) { b.sleepT += dt; if (b.sleepT > 0.5 && !b.proj) { b.asleep = true; b.vx = b.vy = b.w = 0; } }
      else b.sleepT = 0;
    }
  }

  // ---------- game state ----------
  const WW = 26, SLING = [2.8, 2.55];
  let root, cv, ctx, W = 0, H = 0, DPR = 1, S = 15, OX = 0, GY = 0;
  let raf = 0, lastNow = 0, t = 0, acc = 0, onExit = null;
  let phase = 'menu', state = 'aim', level = 1, score = 0, levelScore = 0, ammo = [], proj = null, shotT = 0, abilityUsed = false;
  let drag = null, parts = [], popups = [], sqCaught = 0, shake = 0;
  const el = {};
  const best = () => +(store.get('sling-best') || 0);
  const AMMO = {
    acorn: { name: 'בלוט', mat: 'acorn', r: 0.48, kind: 'acorn' },
    split: { name: 'בלוט קרח', mat: 'acorn', r: 0.48, kind: 'frost', tip: 'נגיעה באוויר: מתפצל לשלושה' },
    gold: { name: 'בלוט זהב', mat: 'gold', r: 0.5, kind: 'gold', tip: 'כבד, שובר אבן' },
    boom: { name: 'פטריית נפץ', mat: 'acorn', r: 0.5, kind: 'boom', tip: 'נגיעה באוויר: פיצוץ' }
  };

  // ---------- levels ----------
  function box(x, y0, w, h, mat, a) { return makeBody({ shape: 'box', x, y: y0 + h / 2, w, h, mat, a: a || 0, asleep: true }); }
  function sq(x, y0, big) { return makeBody({ shape: 'circle', x, y: y0 + 0.6, r: 0.6, mat: 'squirrel', sq: true, asleep: true, hp: big ? 15 : 7, big }); }
  function floor(x, y0, mat, wide) { // שני עמודים וקורה. מחזיר את גובה הקומה הבאה
    const half = wide ? 1.6 : 1.1;
    box(x - half, y0, 0.4, 2, mat); box(x + half, y0, 0.4, 2, mat);
    box(x, y0 + 2, half * 2 + 0.8, 0.4, mat);
    return y0 + 2.4;
  }
  const LEVELS = [
    () => { floor(17, 0, 'wood'); sq(17, 0); sq(17, 2.4); return ['acorn', 'acorn', 'acorn']; },
    () => { floor(14.5, 0, 'wood'); sq(14.5, 0); const y = floor(20, 0, 'wood'); floor(20, y, 'wood'); sq(20, y); sq(20, y + 2.4); return ['acorn', 'acorn', 'split']; },
    () => { let y = floor(18, 0, 'ice', true); sq(18, 0); y = floor(18, y, 'wood', true); sq(17.4, 2.4); sq(18.6, 2.4); y = floor(18, y, 'ice'); sq(18, y); return ['acorn', 'split', 'acorn']; },
    () => {
      for (let i = 0; i < 4; i++) box(15 + i * 1.05, 0, 1, 1, 'stone');
      for (let i = 0; i < 3; i++) box(15.5 + i * 1.05, 1, 1, 1, 'wood');
      sq(16.05, 2); sq(17.1, 2);
      const y = floor(21.5, 0, 'stone'); sq(21.5, 0, true); floor(21.5, y, 'wood'); sq(21.5, y);
      return ['gold', 'acorn', 'split'];
    },
    () => {
      box(13.5, 0, 0.6, 4, 'stone'); box(23.5, 0, 0.6, 4, 'stone');
      let y = floor(16.5, 0, 'wood'); sq(16.5, 0); floor(16.5, y, 'wood'); sq(16.5, y);
      y = floor(20.5, 0, 'wood'); sq(20.5, 0, true); floor(20.5, y, 'ice'); sq(20.5, y);
      box(18.5, 0, 1, 1, 'ice'); box(18.5, 1, 1, 1, 'ice');
      return ['acorn', 'gold', 'split', 'boom'];
    },
    () => {
      let y = floor(15, 0, 'stone'); sq(15, 0, true); y = floor(15, y, 'wood'); sq(15, y);
      y = floor(19, 0, 'wood', true); sq(18.4, 0); sq(19.6, 0); y = floor(19, y, 'stone', true); sq(19, y); floor(19, y, 'ice'); sq(19, y + 2.4);
      box(22.6, 0, 1, 1, 'wood'); box(22.6, 1, 1, 1, 'wood'); sq(22.6, 2);
      return ['boom', 'split', 'gold', 'acorn', 'acorn'];
    }
  ];
  function genLevel(n) {
    const mats = ['wood', 'wood', 'ice', 'stone'];
    const pick = a => a[(Math.random() * a.length) | 0];
    let x = rand(13.5, 15), count = 0;
    while (x < 23) {
      const kind = Math.random();
      if (kind < 0.6) {
        const wide = Math.random() < 0.4, floors = 1 + ((Math.random() * Math.min(4, 1 + n / 3)) | 0);
        let y = 0;
        for (let f = 0; f < floors; f++) {
          if (Math.random() < 0.7) { sq(x, y, Math.random() < 0.25); count++; }
          y = floor(x, y, pick(mats), wide);
        }
        if (Math.random() < 0.5) { sq(x, y); count++; }
        x += wide ? 4.6 : 3.8;
      } else {
        const m = pick(mats), k = 2 + ((Math.random() * 2) | 0);
        for (let r = 0; r < k; r++) for (let i = 0; i < k - r; i++) box(x + i * 1.05 + r * 0.52, r, 1, 1, m);
        sq(x + (k - 1) * 0.52, k); count++;
        x += k * 1.05 + 1.4;
      }
    }
    if (!count) sq(18, 0);
    const n2 = Math.max(3, Math.min(6, count + 1));
    return Array.from({ length: n2 }, (_, i) => i === 0 ? 'acorn' : pick(['acorn', 'acorn', 'split', 'gold', 'boom']));
  }
  function loadLevel() {
    bodies = [];
    makeBody({ shape: 'box', x: WW / 2, y: -2, w: 120, h: 4, mat: 'ground' });
    ammo = (LEVELS[level - 1] || (() => genLevel(level)))();
    proj = null; state = 'aim'; levelScore = 0; parts = []; popups = []; abilityUsed = false;
    updateHud();
  }

  // ---------- hits / damage ----------
  function onHit(a, b, jn) {
    for (const [p, q] of [[a, b], [b, a]]) {
      if (!p.invM || p.dead) continue;
      const dmg = jn - 1;
      if (dmg <= 0) continue;
      p.hp -= dmg * (q.mat === 'gold' && p.mat === 'stone' ? 3 : 1);
      p.hurt = 1;
      if (p.hp <= 0) p.dead = true;
    }
    if (jn > 4 && (a.proj || b.proj)) { snd.tone('triangle', 200 + Math.random() * 80, 90, 0, 0.12, Math.min(0.2, jn * 0.01)); shake = Math.max(shake, Math.min(0.4, jn * 0.01)); }
  }
  function reap() {
    for (const b of bodies) {
      if (!b.dead && (b.y < -6 || b.x < -8 || b.x > WW + 12)) { if (b.sq || !b.proj) b.dead = true; if (b.proj) b.gone = true; }
    }
    const dead = bodies.filter(b => b.dead && !b.proj);
    if (!dead.length) return;
    bodies = bodies.filter(b => !(b.dead && !b.proj));
    for (const b of dead) {
      const m = MATS[b.mat];
      const pts = b.sq ? (b.big ? 3000 : 2000) : m.pts;
      addScore(pts);
      popup(b.x, b.y + 0.5, '‎+' + pts, b.sq ? '#ffe066' : '#fff1d6', b.sq ? 1 : 0.7);
      if (b.sq) {
        sqCaught++;
        snd.tone('square', 900, 300, 0, 0.25, 0.07); snd.tone('sine', 1200, 600, 0.05, 0.2, 0.05);
        for (let i = 0; i < 14; i++) parts.push({ k: 'star', x: b.x, y: b.y, vx: rand(-5, 5), vy: rand(2, 8), life: rand(0.6, 1), max: 1, col: ['255,224,102', '255,255,255', '255,179,71'][i % 3] });
        for (let i = 0; i < 6; i++) parts.push({ k: 'puff', x: b.x + rand(-0.4, 0.4), y: b.y + rand(-0.4, 0.4), vx: rand(-1, 1), vy: rand(0, 1.5), life: 0.6, max: 0.6, col: '230,220,210' });
      } else {
        snd.hiss(b.mat === 'stone' ? 'lowpass' : 'bandpass', b.mat === 'ice' ? 3000 : b.mat === 'stone' ? 600 : 1200, 0, 0.25, 0.15, 200);
        const col = b.mat === 'ice' ? '200,235,255' : b.mat === 'stone' ? '150,155,165' : '190,130,70';
        for (let i = 0; i < 10; i++) parts.push({ k: 'chip', x: b.x + rand(-b.hw, b.hw), y: b.y + rand(-b.hh, b.hh), vx: rand(-4, 4), vy: rand(1, 7), life: rand(0.5, 0.9), max: 0.9, col, rot: rand(0, TAU), s: rand(0.1, 0.25) });
      }
      wakeNear(b.x, b.y, b.br + 0.4);
    }
  }

  // ---------- shooting ----------
  function launch(vx, vy) {
    const type = ammo.shift();
    const def = AMMO[type];
    proj = makeBody({ shape: 'circle', x: SLING[0], y: SLING[1], r: def.r, mat: def.mat, proj: true, type, vx, vy, w: -vx * 0.6 });
    state = 'fly'; shotT = 0; abilityUsed = false;
    snd.hiss('bandpass', 600, 0, 0.25, 0.2, 3000); snd.tone('triangle', 300, 700, 0, 0.15, 0.08);
    updateHud();
  }
  function ability() {
    if (!proj || abilityUsed || proj.gone) return;
    const type = proj.type;
    if (type === 'split') {
      abilityUsed = true;
      const sp = Math.hypot(proj.vx, proj.vy), ang = Math.atan2(proj.vy, proj.vx);
      for (const d of [-0.18, 0.18]) makeBody({ shape: 'circle', x: proj.x, y: proj.y, r: 0.36, mat: 'acorn', proj: true, type: 'mini', vx: Math.cos(ang + d) * sp, vy: Math.sin(ang + d) * sp });
      proj.r = 0.36; proj.br = 0.36;
      snd.tone('sine', 1500, 2500, 0, 0.2, 0.08);
      for (let i = 0; i < 10; i++) parts.push({ k: 'star', x: proj.x, y: proj.y, vx: rand(-3, 3), vy: rand(-3, 3), life: 0.5, max: 0.5, col: '190,235,255' });
    } else if (type === 'boom') {
      abilityUsed = true;
      const R = 3.2;
      for (const b of bodies) {
        if (!b.invM || b === proj) continue;
        const dx = b.x - proj.x, dy = b.y - proj.y, d = Math.hypot(dx, dy);
        if (d > R) continue;
        b.asleep = false; b.sleepT = 0;
        const dv = (1 - d / R) * 17 * Math.min(1, b.invM * 1.5);
        b.vx += dx / (d || 1) * dv; b.vy += (dy / (d || 1) + 0.35) * dv; b.w += rand(-4, 4);
        b.hp -= (1 - d / R) * 14;
        if (b.hp <= 0) b.dead = true;
      }
      parts.push({ k: 'boom', x: proj.x, y: proj.y, life: 0.5, max: 0.5 });
      for (let i = 0; i < 26; i++) parts.push({ k: 'puff', x: proj.x, y: proj.y, vx: rand(-7, 7), vy: rand(-5, 8), life: rand(0.5, 1), max: 1, col: ['240,240,230', '255,200,200', '255,160,120'][i % 3] });
      snd.tone('sine', 140, 30, 0, 0.6, 0.6); snd.hiss('lowpass', 1400, 0, 0.5, 0.45, 150);
      shake = 0.6;
      proj.gone = true; bodies = bodies.filter(b => b !== proj);
    }
  }

  function settleCheck(dt) {
    shotT += dt;
    const projs = bodies.filter(b => b.proj && !b.gone);
    const projDone = !projs.length || projs.every(p => p.asleep || p.sleepT > 0.4) || shotT > 7;
    const allSleep = bodies.every(b => !b.invM || b.asleep || b.proj);
    if (projDone && (allSleep || shotT > 10)) {
      bodies = bodies.filter(b => !b.proj);
      proj = null;
      const left = bodies.filter(b => b.sq).length;
      if (!left) levelDone();
      else if (ammo.length) state = 'aim';
      else gameOver();
    }
  }

  // ---------- flow ----------
  function start() {
    level = 1; score = 0; sqCaught = 0;
    loadLevel();
    phase = 'play';
    showPanel(null);
    snd.unlock();
    [392, 523, 659].forEach((f, i) => snd.tone('triangle', f, f, i * 0.09, 0.18, 0.1));
  }
  function levelDone() {
    phase = 'levelup';
    const bonus = ammo.length * 1000;
    if (bonus) addScore(bonus);
    el.o.lvTitle.textContent = 'שלב ' + level + ' הושלם!';
    el.o.lvBonus.textContent = ammo.length ? `בונוס על ${ammo.length} בלוטים שנשארו: ‎+${bonus}` : 'על הבלוט האחרון!';
    el.o.lvScore.textContent = score;
    showPanel('levelup');
    [523, 659, 784, 1047].forEach((f, i) => snd.tone('triangle', f, f, i * 0.1, 0.3, 0.12));
  }
  function gameOver() {
    phase = 'over';
    const prev = best(), isNew = score > prev;
    if (isNew) store.set('sling-best', score);
    el.o.score.textContent = score;
    el.o.level.textContent = level;
    el.o.caught.textContent = sqCaught;
    el.o.best.textContent = Math.max(prev, score);
    el.o.isNew.hidden = !isNew || !score;
    A.report('sling', score, el.o.lb);
    showPanel('over');
    [523, 392, 330, 262].forEach((f, i) => snd.tone('triangle', f, f, i * 0.12, 0.3, 0.12));
  }
  function addScore(p) { score += p; levelScore += p; updateHud(); if (el.score) A.bump(el.score); }

  // ---------- loop ----------
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now; t += dt;
    if (phase === 'play' || phase === 'levelup' || phase === 'over' || phase === 'menu') {
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 5) { physStep(STEP, onHit); acc -= STEP; n++; }
      if (n === 5) acc = 0;
      if (phase === 'play') { reap(); if (state === 'fly') settleCheck(dt); }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      if (p.k !== 'boom') { p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'chip' || p.k === 'star') p.vy -= 14 * dt; if (p.rot != null) p.rot += 6 * dt; }
    }
    for (let i = popups.length - 1; i >= 0; i--) { const p = popups[i]; p.life -= dt; p.y += 0.8 * dt; if (p.life <= 0) popups.splice(i, 1); }
    shake = Math.max(0, shake - dt * 1.5);
    draw();
  }

  // ---------- draw ----------
  const X = x => OX + x * S, Y = y => GY - y * S;
  function drawSquirrel(c, b) {
    const r = b.r * S;
    c.save(); c.translate(X(b.x), Y(b.y)); c.rotate(-b.a * 0.3);
    const lookX = proj ? Math.max(-1, Math.min(1, (proj.x - b.x) / 6)) : -0.6;
    c.fillStyle = '#a8521f';
    c.beginPath(); c.moveTo(0.5 * r, 0.6 * r);
    c.bezierCurveTo(1.6 * r, 0.4 * r, 1.7 * r, -1.2 * r, 0.9 * r, -1.5 * r);
    c.bezierCurveTo(0.4 * r, -1.6 * r, 0.2 * r, -1.0 * r, 0.6 * r, -0.9 * r);
    c.bezierCurveTo(1.0 * r, -0.6 * r, 0.9 * r, 0.1 * r, 0.3 * r, 0.3 * r); c.fill();
    c.fillStyle = '#c46a2e';
    for (const e of [-1, 1]) { c.beginPath(); c.moveTo(e * 0.55 * r, -0.6 * r); c.lineTo(e * 0.45 * r, -1.2 * r); c.lineTo(e * 0.15 * r, -0.8 * r); c.fill(); }
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.fillStyle = '#f6d7a7'; c.beginPath(); c.ellipse(0, 0.35 * r, 0.55 * r, 0.5 * r, 0, 0, TAU); c.fill();
    for (const e of [-1, 1]) {
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(e * 0.33 * r, -0.2 * r, 0.22 * r, 0.25 * r, 0, 0, TAU); c.fill();
      c.fillStyle = '#1a0d06'; c.beginPath(); c.arc(e * 0.33 * r + lookX * 0.08 * r, -0.17 * r, 0.11 * r, 0, TAU); c.fill();
      c.strokeStyle = '#5a2a0e'; c.lineWidth = 0.09 * r; c.lineCap = 'round';
      c.beginPath(); c.moveTo(e * 0.52 * r, -0.52 * r); c.lineTo(e * 0.14 * r, -0.44 * r); c.stroke();
    }
    c.fillStyle = '#3b1f14'; c.beginPath(); c.arc(0, 0.12 * r, 0.09 * r, 0, TAU); c.fill();
    c.strokeStyle = '#3b1f14'; c.lineWidth = 0.07 * r;
    c.beginPath(); c.moveTo(-0.22 * r, 0.32 * r); c.quadraticCurveTo(0.05 * r, 0.42 * r, 0.25 * r, 0.26 * r); c.stroke();
    if (b.big) { // קסדת אגוז
      c.fillStyle = '#6b4a2b'; c.beginPath(); c.arc(0, -0.45 * r, 0.85 * r, Math.PI * 1.05, Math.PI * 1.95); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 0.06 * r; c.stroke();
    }
    if (b.hurt && b.hp < (b.big ? 15 : 7) * 0.7) { c.strokeStyle = '#fff'; c.lineWidth = 0.12 * r; c.beginPath(); c.moveTo(-0.7 * r, -0.65 * r); c.lineTo(0.1 * r, -0.85 * r); c.stroke(); }
    c.restore();
  }
  function drawBlock(c, b) {
    const m = MATS[b.mat];
    c.save(); c.translate(X(b.x), Y(b.y)); c.rotate(-b.a);
    const w = b.hw * 2 * S, h = b.hh * 2 * S;
    const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, m.col[0]); g.addColorStop(1, m.col[1]);
    c.fillStyle = g;
    if (b.mat === 'ice') c.globalAlpha = 0.85;
    c.fillRect(-w / 2, -h / 2, w, h);
    c.globalAlpha = 1;
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.strokeRect(-w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1);
    if (b.mat === 'wood') {
      c.strokeStyle = 'rgba(90,50,20,.35)';
      const along = w > h;
      for (let i = 1; i < 3; i++) { c.beginPath(); if (along) { c.moveTo(-w / 2 + 2, -h / 2 + h * i / 3); c.lineTo(w / 2 - 2, -h / 2 + h * i / 3); } else { c.moveTo(-w / 2 + w * i / 3, -h / 2 + 2); c.lineTo(-w / 2 + w * i / 3, h / 2 - 2); } c.stroke(); }
    } else if (b.mat === 'stone') {
      c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(-w / 2 + 2, -h / 2 + 2, w - 4, Math.min(3, h / 4));
    } else {
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(-w / 2 + 3, -h / 2 + 3); c.lineTo(-w / 2 + Math.min(w, h) * 0.5, -h / 2 + 3); c.stroke();
    }
    const full = MATS[b.mat].hp * Math.sqrt(b.hw * b.hh * 4);
    if (b.hp < full * 0.6) {
      c.strokeStyle = 'rgba(30,15,5,.6)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(-w * 0.2, -h / 2); c.lineTo(0, 0); c.lineTo(-w * 0.1, h * 0.3); c.moveTo(0, 0); c.lineTo(w * 0.25, h * 0.1); c.stroke();
    }
    c.restore();
  }
  function drawAmmo(c, type, x, y, r, a, mood) {
    c.save(); c.translate(x, y); c.rotate(a || 0);
    if (type === 'boom') {
      A.drawSprite(c, A.tiles()[5], r * 1.05);
    } else A.drawHero(c, r, mood || 'angry', t, null, AMMO[type] ? AMMO[type].kind : 'acorn');
    c.restore();
  }

  function draw() {
    const c = ctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    let g = c.createLinearGradient(0, 0, 0, GY);
    g.addColorStop(0, '#7ec8f0'); g.addColorStop(1, '#fdf1d0');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save();
    if (shake > 0) c.translate(rand(-1, 1) * shake * S * 0.5, rand(-1, 1) * shake * S * 0.5);
    // רקע: גבעות ועצים
    c.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 4; i++) { const cx = ((i * 0.31 + t * 0.004) % 1.2 - 0.1) * W, cy = GY * (0.15 + (i % 2) * 0.12); for (let j = 0; j < 3; j++) { c.beginPath(); c.ellipse(cx + (j - 1) * S * 1.6, cy - (j === 1 ? S * 0.5 : 0), S * 1.8, S * 0.9, 0, 0, TAU); c.fill(); } }
    c.fillStyle = '#a9d18e';
    c.beginPath(); c.moveTo(0, GY);
    for (let x = 0; x <= W; x += 10) c.lineTo(x, GY - S * (3 + Math.sin(x / (S * 4)) * 1.2 + Math.sin(x / (S * 1.7)) * 0.4));
    c.lineTo(W, GY); c.fill();
    c.fillStyle = '#7fb069';
    for (let i = 0; i < 9; i++) { const x = (i / 8) * W + Math.sin(i * 7) * S, h = S * (3 + (i % 3)); c.fillRect(x - S * 0.15, GY - h, S * 0.3, h); c.beginPath(); c.arc(x, GY - h, S * (1.2 + (i % 2) * 0.4), 0, TAU); c.fill(); }
    // קרקע
    g = c.createLinearGradient(0, GY, 0, H);
    g.addColorStop(0, '#6aa84f'); g.addColorStop(0.12, '#7a4b22'); g.addColorStop(1, '#3d2410');
    c.fillStyle = g; c.fillRect(0, GY, W, H - GY);
    // רוגטקה (ענף מזלג)
    const sx0 = X(SLING[0]), sy0 = Y(0);
    c.lineCap = 'round'; c.strokeStyle = '#5a3615'; c.lineWidth = S * 0.35;
    c.beginPath(); c.moveTo(sx0, sy0); c.lineTo(sx0, Y(1.6)); c.stroke();
    c.lineWidth = S * 0.28;
    c.beginPath(); c.moveTo(sx0, Y(1.6)); c.lineTo(X(SLING[0] - 0.45), Y(2.75)); c.moveTo(sx0, Y(1.6)); c.lineTo(X(SLING[0] + 0.45), Y(2.75)); c.stroke();
    const pouch = drag ? drag.p : SLING;
    const loaded = phase === 'play' && state === 'aim' && ammo.length;
    if (loaded) {
      c.strokeStyle = '#3b2410'; c.lineWidth = S * 0.12;
      c.beginPath(); c.moveTo(X(SLING[0] + 0.45), Y(2.75)); c.lineTo(X(pouch[0]), Y(pouch[1])); c.stroke();
      if (drag) { // קו מסלול
        const v = launchVel();
        c.fillStyle = 'rgba(255,255,255,.85)';
        for (let i = 1; i < 14; i++) {
          const tt = i * 0.07, px = pouch[0] + v[0] * tt, py = pouch[1] + v[1] * tt - GRAV * tt * tt / 2;
          c.beginPath(); c.arc(X(px), Y(py), Math.max(1.5, S * 0.12 * (1 - i / 16)), 0, TAU); c.fill();
        }
      }
      drawAmmo(c, ammo[0], X(pouch[0]), Y(pouch[1]), AMMO[ammo[0]].r * S, 0, drag ? 'angry' : 'focus');
      c.strokeStyle = '#3b2410'; c.lineWidth = S * 0.12;
      c.beginPath(); c.moveTo(X(SLING[0] - 0.45), Y(2.75)); c.lineTo(X(pouch[0]), Y(pouch[1])); c.stroke();
    }
    // תור התחמושת
    for (let i = loaded ? 1 : 0; i < ammo.length; i++) {
      const k = i - (loaded ? 1 : 0);
      drawAmmo(c, ammo[i], X(1.9 - k * 1.05), Y(AMMO[ammo[i]].r), AMMO[ammo[i]].r * S * 0.9, 0, 'happy');
    }
    for (const b of bodies) {
      if (b.mat === 'ground') continue;
      if (b.shape === 'box') drawBlock(c, b);
      else if (b.sq) drawSquirrel(c, b);
      else drawAmmo(c, b.type === 'mini' ? 'split' : b.type, X(b.x), Y(b.y), b.r * S, -b.a, Math.hypot(b.vx, b.vy) > 3 ? 'angry' : 'dizzy');
    }
    for (const p of parts) {
      const k = p.life / p.max;
      if (p.k === 'chip') { c.save(); c.translate(X(p.x), Y(p.y)); c.rotate(p.rot); c.fillStyle = `rgba(${p.col},${k})`; c.fillRect(-p.s * S / 2, -p.s * S / 4, p.s * S, p.s * S / 2); c.restore(); }
      else if (p.k === 'star') { c.fillStyle = `rgba(${p.col},${k})`; A.star(c, X(p.x), Y(p.y), S * 0.22 * k + 1); }
      else if (p.k === 'puff') { c.fillStyle = `rgba(${p.col},${k * 0.8})`; c.beginPath(); c.arc(X(p.x), Y(p.y), S * (0.5 + (1 - k) * 0.6), 0, TAU); c.fill(); }
      else if (p.k === 'boom') {
        const rr = S * (1 + (1 - k) * 3);
        g = c.createRadialGradient(X(p.x), Y(p.y), 0, X(p.x), Y(p.y), rr);
        g.addColorStop(0, `rgba(255,250,220,${k})`); g.addColorStop(0.5, `rgba(255,150,80,${k * 0.7})`); g.addColorStop(1, 'rgba(255,100,40,0)');
        c.fillStyle = g; c.beginPath(); c.arc(X(p.x), Y(p.y), rr, 0, TAU); c.fill();
      }
    }
    c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const p of popups) {
      const sz = S * 0.9 * p.size;
      c.globalAlpha = Math.min(1, p.life * 2.5);
      c.font = `900 ${sz}px Heebo, system-ui, sans-serif`;
      c.lineWidth = sz * 0.22; c.strokeStyle = 'rgba(30,14,4,.85)'; c.strokeText(p.text, X(p.x), Y(p.y));
      c.fillStyle = p.col; c.fillText(p.text, X(p.x), Y(p.y));
      c.globalAlpha = 1;
    }
    if (proj && !abilityUsed && !proj.gone && (proj.type === 'split' || proj.type === 'boom') && state === 'fly') {
      c.font = `800 ${Math.max(13, S * 0.7)}px Heebo, sans-serif`; c.fillStyle = 'rgba(255,255,255,.9)';
      c.fillText('געו במסך!', X(proj.x), Y(proj.y + 1.3));
    }
    c.restore();
  }
  function popup(x, y, text, col, size) { popups.push({ x, y, text, col, size: size || 1, life: 1.1, max: 1.1 }); }

  // ---------- input ----------
  const toWorld = (cx, cy) => { const b = cv.getBoundingClientRect(); return [(cx - b.left - OX) / S, (GY - (cy - b.top)) / S]; };
  function launchVel() { return [(SLING[0] - drag.p[0]) * 9.5, (SLING[1] - drag.p[1]) * 9.5]; }
  function onDown(e) {
    if (phase !== 'play' || e.target.closest('button')) return;
    snd.unlock();
    if (state === 'fly') { ability(); return; }
    if (state !== 'aim' || !ammo.length) return;
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    drag = { id: e.pointerId, s: toWorld(e.clientX, e.clientY), p: SLING.slice() };
  }
  function onMove(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const w = toWorld(e.clientX, e.clientY);
    let dx = w[0] - drag.s[0], dy = w[1] - drag.s[1];
    const l = Math.hypot(dx, dy), mx = 2.3;
    if (l > mx) { dx *= mx / l; dy *= mx / l; }
    drag.p = [SLING[0] + dx, Math.max(0.5, SLING[1] + dy)];
  }
  function onUp(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const v = launchVel();
    const p = drag.p;
    drag = null;
    if (Math.hypot(p[0] - SLING[0], p[1] - SLING[1]) < 0.5) return;
    launch(v[0], v[1]);
    proj.x = p[0]; proj.y = p[1];
  }
  function onKey(e) { if (e.code === 'Escape' || e.code === 'KeyP') { if (phase === 'play') { phase = 'paused'; showPanel('pause'); } else if (phase === 'paused') { phase = 'play'; showPanel(null); } } }
  function onVis() { if (document.visibilityState === 'hidden' && phase === 'play') { phase = 'paused'; showPanel('pause'); } }

  // ---------- DOM ----------
  function updateHud() {
    if (!el.score) return;
    el.score.textContent = score;
    el.level.textContent = level;
    el.sq.textContent = bodies.filter(b => b.sq).length;
  }
  function showPanel(name) {
    for (const k in el.panels) el.panels[k].hidden = k !== name;
    el.hud.hidden = name === 'menu';
    root.querySelectorAll('[data-s="mute"]').forEach(n => { n.innerHTML = A.muteLabel(); });
    if (name === 'menu') el.menuBest.textContent = best() ? 'השיא שלך: ' + best() : '';
  }
  function demoScene() {
    bodies = [];
    makeBody({ shape: 'box', x: WW / 2, y: -2, w: 120, h: 4, mat: 'ground' });
    const y = floor(17, 0, 'wood'); sq(17, 0); floor(17, y, 'ice'); sq(17, y);
    box(21, 0, 1, 1, 'stone'); box(21, 1, 1, 1, 'wood'); sq(21, 2, true);
    ammo = ['acorn', 'split', 'gold', 'boom'];
  }
  function onClick(e) {
    const b = e.target.closest('[data-s]');
    if (!b) return;
    const a = b.dataset.s;
    if (a === 'play' || a === 'again') start();
    else if (a === 'next') { level++; loadLevel(); phase = 'play'; showPanel(null); }
    else if (a === 'pause') { if (phase === 'play') { phase = 'paused'; showPanel('pause'); } }
    else if (a === 'resume') { phase = 'play'; showPanel(null); lastNow = performance.now(); }
    else if (a === 'retry') { score -= levelScore; loadLevel(); phase = 'play'; showPanel(null); }
    else if (a === 'menu') { phase = 'menu'; demoScene(); showPanel('menu'); }
    else if (a === 'exit') {
      if (['play', 'paused', 'levelup'].indexOf(phase) !== -1 && score > 0) { phase = 'menu'; A.report('sling', score); }
      if (onExit) onExit();
    }
    else if (a === 'mute') { snd.setMuted(!snd.muted()); root.querySelectorAll('[data-s="mute"]').forEach(n => { n.innerHTML = A.muteLabel(); }); }
  }

  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    W = root.clientWidth || innerWidth; H = root.clientHeight || innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    const top = 80;
    S = Math.min(W / WW, (H - top - 40) / 15);
    OX = (W - WW * S) / 2;
    GY = Math.min(H - Math.max(40, H * 0.12), top + 15 * S + (H - top - 15 * S) * 0.6);
  }

  function build(container) {
    A.injectCss();
    const icon = (fn) => { const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); x.translate(48, 50); fn(x); return k.toDataURL(); };
    const frostImg = icon(x => A.drawHero(x, 30, 'angry', 1, null, 'frost'));
    const goldImg = icon(x => A.drawHero(x, 30, 'angry', 1, null, 'gold'));
    root = document.createElement('div');
    root.className = 'gx-root';
    root.style.background = '#7ec8f0';
    root.innerHTML = `
      <canvas class="gx-cv"></canvas>
      <div class="gx-hud" hidden>
        <button class="gx-icon" data-s="exit" aria-label="חזרה למשחקים">${ICONS.back}</button>
        <div class="gx-stat wide"><small>ניקוד</small><b data-h="score">0</b></div>
        <div class="gx-stat"><small>שלב</small><b data-h="level">1</b></div>
        <div class="gx-stat"><small>סנאים</small><b data-h="sq">0</b></div>
        <button class="gx-icon" data-s="pause" aria-label="הפסקה">${ICONS.pause}</button>
      </div>
      <div class="gx-panel" data-p="menu" style="--g1:#ffd8a8;--g2:#f76707;--g3:#a61e4d;--b1:#ff922b;--b2:#e8590c;--b3:#a61e4d">
        <div class="gx-card">
          <span class="gx-kicker">מתקפת בלוטים</span>
          <h1 class="gx-title">מבצר<br><span>הסנאים</span></h1>
          <p class="gx-sub">הסנאים בנו מבצרים מעץ, אבן וקרח. משכו את הבלוט אחורה, כוונו ושחררו. צריך להוריד את כל הסנאים לפני שנגמרים הבלוטים.</p>
          <div class="gx-legend">
            <div><img src="${frostImg}" alt=""><b>בלוט קרח</b><span>נגיעה: מתפצל ל-3</span></div>
            <div><img src="${goldImg}" alt=""><b>בלוט זהב</b><span>כבד, שובר אבן</span></div>
            <div><img src="${A.tiles()[5].toDataURL()}" alt=""><b>פטריית נפץ</b><span>נגיעה: בום!</span></div>
          </div>
          <div class="gx-btns">
            <button class="gx-btn primary" data-s="play">שחקו <small data-h="menuBest"></small></button>
            <button class="gx-btn" data-s="exit">חזרה לכל המשחקים</button>
          </div>
          <button class="gx-mute" data-s="mute"></button>
        </div>
      </div>
      <div class="gx-panel" data-p="pause" hidden>
        <div class="gx-card">
          <span class="gx-kicker">הפסקה</span>
          <h1 class="gx-title" style="font-size:2rem">הסנאים<br>בונים עוד קיר</h1>
          <div class="gx-btns" style="margin-top:18px">
            <button class="gx-btn primary" data-s="resume">המשך</button>
            <button class="gx-btn" data-s="retry">להתחיל את השלב מחדש</button>
            <button class="gx-btn" data-s="menu">לתפריט</button>
          </div>
          <button class="gx-mute" data-s="mute"></button>
        </div>
      </div>
      <div class="gx-panel" data-p="levelup" hidden style="--b1:#ff922b;--b2:#e8590c;--b3:#a61e4d">
        <div class="gx-card">
          <span class="gx-kicker">המבצר נפל</span>
          <h1 class="gx-title" data-o="lvTitle" style="font-size:2.1rem"></h1>
          <p class="gx-sub" data-o="lvBonus"></p>
          <div class="gx-big" data-o="lvScore">0</div>
          <div class="gx-btns" style="margin-top:16px">
            <button class="gx-btn primary" data-s="next">לשלב הבא</button>
            <button class="gx-btn" data-s="exit">חזרה לכל המשחקים</button>
          </div>
        </div>
      </div>
      <div class="gx-panel" data-p="over" hidden style="--b1:#ff922b;--b2:#e8590c;--b3:#a61e4d">
        <div class="gx-card">
          <span class="gx-kicker">נגמרו הבלוטים</span>
          <div class="gx-big" data-o="score">0</div>
          <div class="gx-new" data-o="isNew" hidden>שיא חדש!</div>
          <div data-o="lb" hidden style="margin-top:12px;font-size:.88rem;font-weight:700;color:#ffcf8a;line-height:1.4"></div>
          <div class="gx-stats">
            <div><b data-o="level">1</b><span>הגעת לשלב</span></div>
            <div><b data-o="caught">0</b><span>סנאים הודחו</span></div>
            <div><b data-o="best">0</b><span>השיא שלך</span></div>
          </div>
          <div class="gx-btns">
            <button class="gx-btn primary" data-s="again">עוד משחק</button>
            <button class="gx-btn" data-s="exit">חזרה לכל המשחקים</button>
          </div>
        </div>
      </div>`;
    container.appendChild(root);
    cv = root.querySelector('.gx-cv'); ctx = cv.getContext('2d');
    el.hud = root.querySelector('.gx-hud');
    const h = n => root.querySelector(`[data-h="${n}"]`);
    el.score = h('score'); el.level = h('level'); el.sq = h('sq'); el.menuBest = h('menuBest');
    el.panels = {}; root.querySelectorAll('.gx-panel').forEach(p => { el.panels[p.dataset.p] = p; });
    el.o = {}; root.querySelectorAll('[data-o]').forEach(n => { el.o[n.dataset.o] = n; });

    root.addEventListener('click', onClick);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    window.addEventListener('resize', layout);
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVis);
    document.body.classList.add('gx-on');

    layout();
    demoScene();
    phase = 'menu';
    showPanel('menu');
    lastNow = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function thumb(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#7ec8f0'); g.addColorStop(1, '#fdf1d0');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#6aa84f'; c.fillRect(0, h * 0.8, w, h * 0.2);
    const save = [S, OX, GY];
    S = w / 9; OX = 0; GY = h * 0.8;
    const blk = (x, y, bw, bh, mat) => drawBlock(c, { x, y, hw: bw / 2, hh: bh / 2, a: 0, mat, hp: 1e9 });
    blk(5.6, 0.9, 0.35, 1.8, 'wood'); blk(7.6, 0.9, 0.35, 1.8, 'wood'); blk(6.6, 2.0, 2.6, 0.35, 'wood');
    drawSquirrel(c, { x: 6.6, y: 0.6, r: 0.6, a: 0 });
    drawSquirrel(c, { x: 6.6, y: 2.8, r: 0.6, a: 0, big: true });
    c.save(); c.translate(X(2.6), Y(3.2)); A.drawHero(c, S * 0.6, 'angry', 1, [1, 0]); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.setLineDash([3, 4]);
    c.beginPath(); c.moveTo(X(1), Y(1.5)); c.quadraticCurveTo(X(1.8), Y(3.6), X(2.3), Y(3.3)); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#5a3615'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(X(1), Y(0)); c.lineTo(X(1), Y(1)); c.lineTo(X(0.7), Y(1.6)); c.moveTo(X(1), Y(1)); c.lineTo(X(1.3), Y(1.6)); c.stroke();
    [S, OX, GY] = save;
  }

  window.AcornSling = {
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
      root = null; phase = 'menu'; drag = null;
    },
    thumb
  };
})();
