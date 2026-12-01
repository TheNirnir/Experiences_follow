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
  .gh-card:nth-child(2) { animation-delay: .07s; } .gh-card:nth-child(3) { animation-delay: .14s; }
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
  `;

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
      const best = g.best();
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
    renderList();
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
          <p>בחרו משחק להפסקה. השיאים נשמרים במכשיר.</p>
        </div>
        <div class="gh-list"></div>
      </div>
      <div class="gh-game" hidden></div>`;
    container.appendChild(root);
    wrap = root.querySelector('.gh-wrap');
    gameBox = root.querySelector('.gh-game');
    root.addEventListener('click', e => {
      const b = e.target.closest('.gh-card');
      if (b && !current) open(b.dataset.g);
    });
    document.body.classList.add('gx-on');
    renderList();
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
    }
  };
})();
