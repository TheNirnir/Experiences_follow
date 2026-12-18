/* ארקייד הבלוטים: מסך בחירת משחק בדף "בלוטים".
   חושף window.AcornGames = { mount(container), unmount() }. */
(function () {
  'use strict';
  const A = window.AcornArt;

  const GAMES = [
    {
      id: 'ninja', mod: () => window.AcornNinja, title: 'נינג׳ת הבלוטים', desc: 'מחליקים וחותכים בלוטים באוויר. לא לגעת בקני הצרעות!',
      c1: '#ffb347', c2: '#e8590c', bg: 'linear-gradient(160deg,#4a2a5e,#b5523b 70%,#f2a65a)',
      best: () => Math.max(+(A.store.get('best-classic') || 0), +(A.store.get('best-rush') || 0))
    },
    {
      id: 'match', mod: () => window.AcornMatch, title: 'שלישיית האלון', desc: 'מחליפים פריטי יער ומסדרים שלושה בשורה. שלבים, שרשראות ופצצות.',
      c1: '#a9e34b', c2: '#2f9e44', bg: 'linear-gradient(160deg,#1e3a1f,#2f6b35 70%,#6fae4f)',
      best: () => +(A.store.get('match-best') || 0)
    },
    {
      id: 'maze', mod: () => window.AcornMaze, title: 'מבוך הסנאי', desc: 'הסנאי אוסף בלוטים במבוך ובורח מהשועלים. בלוט זהב הופך את התמונה.',
      c1: '#ffd43b', c2: '#f08c00', bg: 'linear-gradient(160deg,#16220f,#2b3d22 60%,#5a4a1e)',
      best: () => +(A.store.get('maze-best') || 0)
    },
    {
      id: 'jump', mod: () => window.AcornJump, title: 'בלוט קופץ', desc: 'קופצים מענף לענף במעלה עץ אלון אינסופי, עד הכוכבים.',
      c1: '#74c0fc', c2: '#1c7ed6', bg: 'linear-gradient(160deg,#1864ab,#4dabf7 60%,#d0ebff)',
      best: () => +(A.store.get('jump-best') || 0)
    },
    {
      id: 'sling', mod: () => window.AcornSling, title: 'מבצר הסנאים', desc: 'יורים בלוטים מרוגטקה ומפילים את המבצרים של הסנאים.',
      c1: '#ff922b', c2: '#e8590c', bg: 'linear-gradient(160deg,#7ec8f0,#fdf1d0 75%,#6aa84f)',
      best: () => +(A.store.get('sling-best') || 0)
    },
    {
      id: 'run', mod: () => window.AcornRun, title: 'בלוט רץ', desc: 'רצים על הענפים בצמרת: קופצים מעל קוצים וגולשים מתחת לקורים.',
      c1: '#ffd43b', c2: '#f59f00', bg: 'linear-gradient(160deg,#7cc8f2,#e6f6ff)',
      best: () => +(A.store.get('run-best') || 0)
    }
  ];

  const CSS = `
  .gh-root { position: fixed; inset: 0; z-index: 9; overflow-y: auto; overflow-x: hidden; color: #fff;
    background: radial-gradient(120% 60% at 50% 0%, #4a2a5e 0%, #1d1336 55%, #0f0a1e 100%); }
  .gh-root *, .gh-root *::before, .gh-root *::after { box-sizing: border-box; }
  .gh-root [hidden] { display: none !important; }
  .gh-float { position: fixed; inset: 0; pointer-events: none; overflow: hidden; }
  .gh-float img { position: absolute; width: 34px; opacity: .22; animation: gh-fall linear infinite; }
  @keyframes gh-fall { from { transform: translateY(-60px) rotate(0); } to { transform: translateY(110vh) rotate(540deg); } }
  .gh-wrap { position: relative; max-width: 560px; margin: 0 auto; padding: calc(28px + env(safe-area-inset-top)) 16px calc(120px + env(safe-area-inset-bottom)); }
  .gh-head { text-align: center; margin-bottom: 22px; }
  .gh-title { margin: 12px 0 6px; font-size: 2.6rem; font-weight: 900; line-height: 1; letter-spacing: -.03em; }
  .gh-title span { background: linear-gradient(180deg, #ffe7a8, #f39c3d 60%, #c1521e); -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 3px 0 rgba(60,20,10,.6)); }
  .gh-head p { margin: 0; color: rgba(255,240,220,.7); }
  .gh-list { display: grid; gap: 14px; }
  .gh-card { position: relative; display: grid; grid-template-columns: 112px 1fr; align-items: center; gap: 14px; width: 100%; text-align: right;
    padding: 12px; border-radius: 26px; border: 1px solid rgba(255,255,255,.12); color: #fff; font: inherit; cursor: pointer;
    background: rgba(255,255,255,.06); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
    box-shadow: 0 20px 40px -24px rgba(0,0,0,.7); transition: transform .15s, border-color .2s, background .2s;
    animation: gh-in .5s cubic-bezier(.2,1.3,.4,1) backwards; }
  .gh-card:nth-child(2) { animation-delay: .06s; } .gh-card:nth-child(3) { animation-delay: .12s; }
  .gh-card:nth-child(4) { animation-delay: .18s; } .gh-card:nth-child(5) { animation-delay: .24s; } .gh-card:nth-child(6) { animation-delay: .3s; }
  @keyframes gh-in { from { opacity: 0; transform: translateY(20px) scale(.96); } }
  .gh-card:hover { transform: translateY(-2px); border-color: rgba(255,255,255,.25); background: rgba(255,255,255,.09); }
  .gh-card:active { transform: scale(.98); }
  .gh-art { width: 112px; height: 112px; border-radius: 20px; overflow: hidden; position: relative; box-shadow: inset 0 0 0 1px rgba(255,255,255,.12); }
  .gh-art canvas { width: 100%; height: 100%; display: block; }
  .gh-card b { display: block; font-size: 1.25rem; font-weight: 900; margin-bottom: 2px; }
  .gh-card .d { display: block; font-size: .86rem; color: rgba(255,240,220,.72); line-height: 1.4; }
  .gh-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 10px; }
  .gh-best { font-size: .78rem; font-weight: 700; color: rgba(255,240,220,.6); }
  .gh-play { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 99px; font-weight: 800; font-size: .88rem;
    background: linear-gradient(135deg, var(--c1), var(--c2)); box-shadow: 0 6px 16px -6px var(--c2); color: #fff; }
  .gh-play svg { width: 14px; height: 14px; }
  .gh-game { position: fixed; inset: 0; z-index: 2; }
  .gh-player { display: inline-flex; align-items: center; gap: 10px; margin-top: 16px; padding: 6px 16px 6px 6px; border-radius: 99px;
    border: 1px solid rgba(255,255,255,.16); background: rgba(255,255,255,.08); color: #fff; font: inherit; font-weight: 700; cursor: pointer; transition: transform .12s; }
  .gh-player:active { transform: scale(.97); }
  .gh-player small { color: rgba(255,240,220,.6); font-weight: 600; }
  .gh-av { width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; font-weight: 900; font-size: .85rem;
    background: linear-gradient(135deg, #ffb347, #e8590c); flex: none; }
  .gh-av.none { background: rgba(255,255,255,.14); }
  .gh-lb { margin-top: 26px; padding: 16px; border-radius: 26px; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.1); }
  .gh-lb h2 { margin: 0 0 12px; font-size: 1.25rem; font-weight: 900; }
  .gh-tabs { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; margin-bottom: 10px; scrollbar-width: none; }
  .gh-tabs::-webkit-scrollbar { display: none; }
  .gh-tab { flex: none; padding: 7px 12px; border-radius: 99px; border: 1px solid rgba(255,255,255,.14); background: transparent;
    color: rgba(255,240,220,.75); font: inherit; font-weight: 700; font-size: .82rem; cursor: pointer; }
  .gh-tab.on { background: linear-gradient(135deg, #ffb347, #e8590c); color: #fff; border-color: transparent; }
  .gh-rows { display: grid; gap: 6px; }
  .gh-row { display: grid; grid-template-columns: 34px 1fr auto; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 16px; background: rgba(255,255,255,.04);
    animation: gh-in .35s backwards; }
  .gh-row.me { background: rgba(255,179,71,.16); box-shadow: inset 0 0 0 1px rgba(255,179,71,.5); }
  .gh-row.gap { background: none; padding: 0; text-align: center; color: rgba(255,240,220,.4); display: block; animation: none; }
  .gh-rank { font-weight: 900; text-align: center; font-size: 1.3rem; color: rgba(255,240,220,.7); }
  .gh-row b { font-weight: 800; display: block; }
  .gh-row small { display: block; font-size: .72rem; color: rgba(255,240,220,.55); }
  .gh-pts { font-weight: 900; font-size: 1.15rem; color: #ffe9b8; font-variant-numeric: tabular-nums; }
  .gh-empty { text-align: center; padding: 18px 8px; color: rgba(255,240,220,.6); font-size: .9rem; }
  .gh-pick { position: fixed; inset: 0; z-index: 5; display: flex; align-items: flex-end; justify-content: center; background: rgba(5,2,12,.6); }
  .gh-sheet { width: min(520px, 100%); max-height: 82vh; overflow: auto; padding: 22px 16px calc(20px + env(safe-area-inset-bottom));
    border-radius: 28px 28px 0 0; background: #21163a; border: 1px solid rgba(255,255,255,.12); animation: gh-up .3s cubic-bezier(.2,1.2,.4,1); }
  @keyframes gh-up { from { transform: translateY(40px); opacity: 0; } }
  .gh-sheet h3 { margin: 0 0 4px; font-size: 1.3rem; font-weight: 900; }
  .gh-sheet p { margin: 0 0 14px; color: rgba(255,240,220,.65); font-size: .9rem; }
  .gh-sheet h4 { margin: 18px 0 8px; font-size: 1rem; font-weight: 800; color: rgba(255,240,220,.8); }
  .gh-names { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 8px; }
  .gh-name { padding: 12px 10px; border-radius: 16px; border: 1px solid rgba(255,255,255,.14); background: rgba(255,255,255,.06);
    color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
  .gh-gold { width: 1.15em; height: 1.15em; vertical-align: -.2em; margin-inline-start: 4px; }
  .gh-name.on { background: linear-gradient(135deg, #ffb347, #e8590c); border-color: transparent; }
  .gh-guest { margin-top: 12px; width: 100%; background: none; border: 0; color: rgba(255,240,220,.6); font: inherit; font-weight: 600; cursor: pointer; padding: 10px; }
  `;

  const BOARDS = [['ninja-classic', 'נינג׳ה · קלאסי'], ['ninja-rush', 'נינג׳ה · 60 שניות'], ['match', 'שלישיית האלון'], ['maze', 'מבוך הסנאי'],
    ['jump', 'בלוט קופץ'], ['sling', 'מבצר הסנאים'], ['run', 'בלוט רץ']];
  const CARD_BOARDS = { ninja: ['ninja-classic', 'ninja-rush'], match: ['match'], maze: ['maze'], jump: ['jump'], sling: ['sling'], run: ['run'] };
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = v => String(v).replace(/[&<>"']/g, c => ESC[c]);
  // שמות שמקבלים בלוט זהב ליד השם במשחקים
  const GOLD = ['שקד'];
  const LB = () => (window.GameLB && window.GameLB.supported()) ? window.GameLB : null;
  let tab = A.store.get('lb-tab') || BOARDS[0][0], guest = false, pending = null;

  function ranked(game) {
    const lb = LB();
    if (!lb) return [];
    return lb.scores().filter(x => x.game === game && x.plays > 0)
      .sort((a, b) => b.score - a.score || String(a.time).localeCompare(String(b.time)));
  }
  function rankOf(game, person) {
    const list = ranked(game), mine = list.find(x => x.person === person);
    return mine ? 1 + list.filter(x => x.score > mine.score).length : null;
  }
  function serverBest(game) {
    const lb = LB(), me = lb && lb.me();
    const s = me && lb.scores().find(x => x.game === game && x.person === me);
    return s ? s.score : 0;
  }

  let root = null, current = null, wrap, gameBox;

  function drawNinjaThumb(c, w, h) {
    const S = A.sprites();
    c.save(); c.translate(w / 2, h / 2);
    const r = Math.min(w, h) * 0.24;
    // חצי עליון וחצי תחתון של בלוט חתוך
    for (const side of [-1, 1]) {
      c.save(); c.translate(side * r * 0.25, side * r * 0.2); c.rotate(-0.5 + side * 0.15);
      c.beginPath(); side < 0 ? c.rect(-r * 2, -r * 2, r * 4, r * 2) : c.rect(-r * 2, 0, r * 4, r * 2); c.clip();
      A.drawSprite(c, S.acorn, r);
      c.restore();
    }
    c.strokeStyle = 'rgba(255,200,110,.6)'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-w * 0.45, h * 0.28); c.lineTo(w * 0.45, -h * 0.22); c.stroke();
    c.strokeStyle = '#fffbea'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-w * 0.45, h * 0.28); c.lineTo(w * 0.45, -h * 0.22); c.stroke();
    c.restore();
    c.save(); c.translate(w * 0.82, h * 0.2); A.drawSprite(c, S.gold, r * 0.45); c.restore();
  }

  function thumb(g) {
    const box = document.createElement('div');
    box.className = 'gh-art';
    box.style.background = g.bg;
    const cvs = document.createElement('canvas');
    const D = Math.min(window.devicePixelRatio || 1, 2.5), size = 112;
    cvs.width = cvs.height = size * D;
    const c = cvs.getContext('2d'); c.scale(D, D);
    try {
      if (g.id === 'ninja') drawNinjaThumb(c, size, size);
      else { const m = g.mod(); if (m && m.thumb) m.thumb(c, size, size); }
    } catch (e) { /* תמונה היא קישוט בלבד */ }
    box.appendChild(cvs);
    return box;
  }

  function renderList() {
    const list = wrap.querySelector('.gh-list');
    list.innerHTML = '';
    for (const g of GAMES) {
      const b = document.createElement('button');
      b.className = 'gh-card';
      b.dataset.g = g.id;
      b.style.setProperty('--c1', g.c1); b.style.setProperty('--c2', g.c2);
      const best = Math.max(g.best(), ...CARD_BOARDS[g.id].map(serverBest));
      b.appendChild(thumb(g));
      const info = document.createElement('div');
      info.innerHTML = `<b>${g.title}</b><span class="d">${g.desc}</span>
        <div class="gh-meta"><span class="gh-best">${best ? 'השיא שלך: ' + best : 'עוד לא שיחקת'}</span>
        <span class="gh-play"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M17 5v14L6 12z"/></svg>שחקו</span></div>`;
      b.appendChild(info);
      list.appendChild(b);
    }
  }

  function open(id) {
    const g = GAMES.find(x => x.id === id);
    const m = g && g.mod();
    if (!m) return;
    const lb = LB();
    if (lb && lb.people().length && !lb.me() && !guest) { pending = id; return showPicker(); }
    A.snd.unlock();
    current = m;
    wrap.hidden = true;
    gameBox.hidden = false;
    document.body.classList.add('gh-ingame');
    m.mount(gameBox, close);
  }
  function close() {
    if (current) current.unmount();
    current = null;
    gameBox.innerHTML = '';
    gameBox.hidden = true;
    wrap.hidden = false;
    document.body.classList.remove('gh-ingame');
    document.body.classList.add('gx-on');
    renderAll();
  }

  // ---------- מי משחק ----------
  function renderPlayer() {
    const box = root.querySelector('.gh-who');
    const lb = LB();
    if (!lb || !lb.people().length) { box.innerHTML = ''; return; }
    const me = lb.me();
    box.innerHTML = me
      ? `<button class="gh-player" data-h="pick"><span class="gh-av">${esc(me.trim().slice(0, 2))}</span><span>${nameHtml(me)} <small>· החלפה</small></span></button>`
      : `<button class="gh-player" data-h="pick"><span class="gh-av none">?</span><span>מי משחק? <small>בחרו שם כדי להיכנס ללוח</small></span></button>`;
  }
  // שם עם בלוט זהב ליד מי שברשימת GOLD
  function nameHtml(p) {
    return esc(p) + (GOLD.indexOf(p) !== -1 ? `<img class="gh-gold" src="${A.sprites().url.gold}" alt="בלוט זהב">` : '');
  }
  function showPicker() {
    const lb = LB();
    if (!lb) return;
    const me = lb.me();
    const names = list => `<div class="gh-names">${list.map(p => `<button class="gh-name${p === me ? ' on' : ''}" data-name="${esc(p)}">${nameHtml(p)}</button>`).join('')}</div>`;
    const el = document.createElement('div');
    el.className = 'gh-pick';
    el.innerHTML = `<div class="gh-sheet">
      <h3>מי משחק?</h3>
      <p>השיאים שלך יישמרו בלוח תחת השם הזה.</p>
      ${names(lb.trainees ? lb.trainees() : lb.people())}
      ${(lb.groups ? lb.groups() : []).map(g => `<h4>${esc(g.name)}</h4>${names(g.people)}`).join('')}
      <button class="gh-guest" data-h="guest">לשחק בלי שם (התוצאה לא נשמרת בלוח)</button>
    </div>`;
    el.addEventListener('click', e => {
      const n = e.target.closest('[data-name]');
      if (n) { lb.setMe(n.dataset.name); guest = false; }
      else if (e.target.closest('[data-h="guest"]')) { lb.setMe(null); guest = true; }
      else if (e.target !== el) return;
      el.remove();
      document.body.classList.remove('gh-ingame');
      renderAll();
      const go = pending; pending = null;
      if (go && (n || guest)) open(go);
    });
    root.appendChild(el);
    document.body.classList.add('gh-ingame');
  }

  // ---------- לוח השיאים ----------
  function renderBoard() {
    const box = root.querySelector('.gh-lb');
    const lb = LB();
    if (!lb) { box.hidden = true; return; }
    box.hidden = false;
    if (!BOARDS.some(b => b[0] === tab)) tab = BOARDS[0][0];
    const me = lb.me();
    const list = ranked(tab);
    let rows = '';
    if (!list.length) rows = `<div class="gh-empty">עוד אין תוצאות כאן. מי יהיה הראשון?</div>`;
    else {
      const medal = ['🥇', '🥈', '🥉'];
      const row = (x, i) => {
        const rank = 1 + list.filter(y => y.score > x.score).length;
        return `<div class="gh-row${x.person === me ? ' me' : ''}" style="animation-delay:${Math.min(i, 10) * 0.03}s">
          <span class="gh-rank">${rank <= 3 ? medal[rank - 1] : rank}</span>
          <span><b>${nameHtml(x.person)}</b></span>
          <span class="gh-pts">${x.score}</span></div>`;
      };
      rows = list.slice(0, 10).map(row).join('');
      const mi = list.findIndex(x => x.person === me);
      if (mi >= 10) rows += `<div class="gh-row gap">⋯</div>` + row(list[mi], 11);
    }
    box.innerHTML = `<h2>🏆 לוח השיאים</h2>
      <div class="gh-tabs">${BOARDS.map(([k, n]) => `<button class="gh-tab${k === tab ? ' on' : ''}" data-tab="${k}">${n}</button>`).join('')}</div>
      <div class="gh-rows">${rows}</div>`;
  }

  function renderAll() {
    if (!root) return;
    renderList(); renderPlayer(); renderBoard();
  }

  // נקרא מהמשחקים כשמשחק נגמר. מחזיר שורת טקסט למסך הסיום
  function report(game, score) {
    const lb = LB();
    if (!lb || !lb.people().length) return '';
    const me = lb.me();
    if (!me) return guest ? '' : 'בחרו שם במסך המשחקים כדי להופיע בלוח השיאים';
    const r = lb.submit(game, score);
    if (!r) return '';
    const rank = rankOf(game, me);
    return r.isBest ? `שיא אישי חדש בלוח! ${me}, המקום שלך: ${rank}` : `נשמר בלוח בתור ${me} · המקום שלך: ${rank}`;
  }

  function build(container) {
    A.injectCss();
    if (!document.getElementById('gh-style')) {
      const st = document.createElement('style'); st.id = 'gh-style'; st.textContent = CSS;
      document.head.appendChild(st);
    }
    const S = A.sprites();
    root = document.createElement('div');
    root.className = 'gh-root';
    const floats = Array.from({ length: 9 }, (_, i) =>
      `<img src="${[S.url.acorn, S.url.gold, S.url.acorn][i % 3]}" alt="" style="left:${(i * 11 + 4) % 96}%;animation-duration:${14 + (i * 7) % 11}s;animation-delay:-${(i * 3.7) % 14}s">`).join('');
    root.innerHTML = `
      <div class="gh-float">${floats}</div>
      <div class="gh-wrap">
        <div class="gh-head">
          <span class="gx-kicker">ארקייד היער</span>
          <h1 class="gh-title">משחקי <span>הבלוטים</span></h1>
          <p>בחרו משחק להפסקה. מי יגיע לראש הלוח?</p>
          <div class="gh-who"></div>
        </div>
        <div class="gh-list"></div>
        <div class="gh-lb" hidden></div>
      </div>
      <div class="gh-game" hidden></div>`;
    container.appendChild(root);
    wrap = root.querySelector('.gh-wrap');
    gameBox = root.querySelector('.gh-game');
    root.addEventListener('click', e => {
      if (current) return;
      const b = e.target.closest('.gh-card');
      if (b) return open(b.dataset.g);
      const t = e.target.closest('[data-tab]');
      if (t) { tab = t.dataset.tab; A.store.set('lb-tab', tab); renderBoard(); return; }
      if (e.target.closest('[data-h="pick"]')) showPicker();
    });
    document.body.classList.add('gx-on');
    renderAll();
  }

  window.AcornGames = {
    mount(container) {
      if (root && root.isConnected && container.contains(root)) return;
      if (root) this.unmount();
      container.innerHTML = '';
      build(container);
    },
    unmount() {
      if (!root) return;
      if (current) current.unmount();
      current = null;
      document.body.classList.remove('gx-on', 'gh-ingame', 'ag-on', 'ag-playing');
      if (root.isConnected) root.remove();
      root = null;
    },
    // הנתונים התעדכנו (רענון / שמירה): מציירים מחדש את הלוח, אבל לא באמצע משחק
    refresh() { if (root && !current && !root.querySelector('.gh-pick')) renderAll(); },
    report
  };
})();
