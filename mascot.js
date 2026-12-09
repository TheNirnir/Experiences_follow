/* הבלוט: הדמות של האפליקציה. אותו בלוט כמו במשחקים (games/art.js), מצויר ב-SVG,
   עם מצבי רוח: happy, sleepy, joy, worried, dizzy, roll. חושף window.Acorn */
(function () {
  'use strict';
  const R = 40;
  const f = n => +(n * R).toFixed(2);
  const P = (x, y) => f(x) + ' ' + f(y);

  // צורות הבלוט, באותן עקומות של nutPath / capPath במשחקים
  const NUT = `M${P(-.74, -.12)}C${P(-.8, .58)} ${P(-.32, 1)} ${P(0, 1.12)}C${P(.32, 1)} ${P(.8, .58)} ${P(.74, -.12)}Z`;
  const CAP = `M${P(-.88, .04)}C${P(-.94, -.56)} ${P(-.46, -.84)} ${P(0, -.86)}C${P(.46, -.84)} ${P(.94, -.56)} ${P(.88, .04)}Q${P(0, .2)} ${P(-.88, .04)}Z`;
  const STEM = `M${P(0, -.78)}Q${P(.02, -1.04)} ${P(.22, -1.08)}`;
  const arc = (x, y, r, a0, a1) =>
    `M${P(x + r * Math.cos(a0), y + r * Math.sin(a0))}A${f(r)} ${f(r)} 0 0 1 ${P(x + r * Math.cos(a1), y + r * Math.sin(a1))}`;
  let scales = '', shine = '';
  for (let y = -.8, row = 0; y < .2; y += .14, row++) {
    for (let x = -1 + (row % 2) * .09; x < 1; x += .18) {
      scales += arc(x, y, .1, .15 * Math.PI, .85 * Math.PI);
      shine += arc(x, y - .03, .08, 1.2 * Math.PI, 1.8 * Math.PI);
    }
  }
  const grooves = [-.42, -.14, .14, .42].map(dx => `M${P(dx, 0)}Q${P(dx * .9, .7)} ${P(0, 1.12)}`).join('');

  // הגדרות משותפות (גרדיאנטים וגוף הבלוט), פעם אחת בדף
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
    <radialGradient id="ac-nut" gradientUnits="userSpaceOnUse" cx="0" cy="14" r="42" fx="-11.2" fy="8">
      <stop offset="0" stop-color="#f4bb72"/><stop offset=".55" stop-color="#b8692c"/><stop offset="1" stop-color="#6a3412"/></radialGradient>
    <linearGradient id="ac-cap" gradientUnits="userSpaceOnUse" x1="0" y1="-34.4" x2="0" y2="6">
      <stop offset="0" stop-color="#a07b53"/><stop offset="1" stop-color="#5b3f24"/></linearGradient>
    <clipPath id="ac-nut-clip"><path d="${NUT}"/></clipPath>
    <clipPath id="ac-cap-clip"><path d="${CAP}"/></clipPath>
    <g id="ac-body">
      <path d="${STEM}" fill="none" stroke="#5b3f24" stroke-width="5.6" stroke-linecap="round"/>
      <path d="${NUT}" fill="url(#ac-nut)" stroke="rgba(0,0,0,.25)" stroke-width="1.6"/>
      <g clip-path="url(#ac-nut-clip)">
        <path d="${grooves}" fill="none" stroke="rgba(0,0,0,.1)" stroke-width="1.4"/>
        <ellipse cx="-15.2" cy="12.8" rx="4" ry="12" transform="rotate(14.3 -15.2 12.8)" fill="rgba(255,255,255,.4)"/>
      </g>
      <circle cx="0" cy="43.6" r="2.8" fill="#5b3f24"/>
      <path d="${CAP}" fill="url(#ac-cap)"/>
      <g clip-path="url(#ac-cap-clip)" fill="none" stroke-width="1.4">
        <path d="${scales}" stroke="rgba(0,0,0,.3)"/><path d="${shine}" stroke="rgba(255,255,255,.18)"/>
      </g>
      <path d="${CAP}" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="1.6"/>
    </g>
  </defs></svg>`;

  // ---------- הפרצוף ----------
  const INK = '#2a1408', BROW = '#3b1d0a', MOUTH = '#7a2418';
  const EY = 14.4, EX = 10.8;
  function eyesOpen(lx, ly) {
    return `<g class="ac-eyes">${[-1, 1].map(sx => {
      const ex = sx * EX;
      return `<ellipse cx="${ex}" cy="${EY}" rx="6.4" ry="7.6" fill="#fffaf0" stroke="rgba(60,30,10,.4)" stroke-width="1"/>
        <circle cx="${ex + lx}" cy="${EY + .8 + ly}" r="3.6" fill="${INK}"/>
        <circle cx="${ex + 1.4 + lx}" cy="${EY - .8 + ly}" r="1.2" fill="#fff"/>`;
    }).join('')}</g>`;
  }
  const lineEyes = (up) => [-1, 1].map(sx => {
    const ex = sx * EX;
    return up
      ? `<path d="M${ex - 4.8} ${EY + 1.5}Q${ex} ${EY - 4.5} ${ex + 4.8} ${EY + 1.5}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`
      : `<path d="M${ex - 4.8} ${EY + 1}Q${ex} ${EY + 4} ${ex + 4.8} ${EY + 1}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
  }).join('');
  const xEyes = () => [-1, 1].map(sx => {
    const ex = sx * EX;
    return `<path d="M${ex - 3.6} ${EY - 3.6}L${ex + 3.6} ${EY + 3.6}M${ex + 3.6} ${EY - 3.6}L${ex - 3.6} ${EY + 3.6}" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`;
  }).join('');
  const cheeks = (a) => [-1, 1].map(sx =>
    `<ellipse cx="${sx * 17.6}" cy="24" rx="4" ry="2.6" fill="rgba(255,110,110,${a || .35})"/>`).join('');
  const SMILE = `<path d="M5.7 25.3A6.4 6.4 0 0 1 -5.7 25.3" fill="none" stroke="${BROW}" stroke-width="2.2" stroke-linecap="round"/>`;
  const GRIN = `<path d="M-7 23Q0 34 7 23Z" fill="${MOUTH}" stroke="${BROW}" stroke-width="1.8" stroke-linejoin="round"/>`;
  const O_MOUTH = `<ellipse cx="0" cy="27.5" rx="2.2" ry="2.8" fill="${MOUTH}"/>`;
  const WAVY = `<path d="M-6 27.5q1.5 -2.2 3 0t3 0t3 0t3 0" fill="none" stroke="${BROW}" stroke-width="2" stroke-linecap="round"/>`;
  const WORRY_BROWS = [-1, 1].map(sx => {
    const ex = sx * EX;
    return `<path d="M${ex - sx * 4.5} ${EY - 11.5}L${ex + sx * 5.5} ${EY - 9}" stroke="${BROW}" stroke-width="2.4" stroke-linecap="round"/>`;
  }).join('');
  const SWEAT = `<path d="M27 1q-3.4 5.2 0 7.4q3.4 -2.2 0 -7.4z" fill="#8fd3f7" stroke="rgba(30,90,140,.35)" stroke-width=".8"/>`;
  const star = (x, y, s, d) =>
    `<path class="ac-star" style="animation-delay:${d}s" d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z" fill="#f6c445"/>`;
  const ZZZ = `<g class="ac-zzz"><text class="ac-z" x="20" y="-20" font-size="13">z</text><text class="ac-z" x="27" y="-31" font-size="16">z</text><text class="ac-z" x="35" y="-44" font-size="19">Z</text></g>`;

  function face(mood, look) {
    const lx = look ? look[0] * 2 : 0, ly = look ? look[1] * 2 : 0;
    switch (mood) {
      case 'sleepy': return lineEyes(false) + cheeks(.45) + O_MOUTH;
      case 'joy': return lineEyes(true) + cheeks(.5) + GRIN;
      case 'worried': return eyesOpen(lx, ly) + WORRY_BROWS + cheeks() + WAVY + SWEAT;
      case 'dizzy': return xEyes() + cheeks() + O_MOUTH;
      default: return eyesOpen(lx, ly) + cheeks() + SMILE;
    }
  }
  function extras(mood) {
    if (mood === 'sleepy') return ZZZ;
    if (mood === 'joy') return star(-36, -26, 6, 0) + star(36, -12, 5, .4) + star(-30, 14, 4, .8) + star(32, -40, 3.5, .2);
    if (mood === 'dizzy') return star(-14, -46, 4, 0) + star(14, -48, 3.5, .3) + star(0, -54, 3, .6);
    return '';
  }
  function inner(mood, look) {
    return `<svg viewBox="-50 -50 100 100"><ellipse class="ac-shadow" cx="0" cy="48" rx="20" ry="3.5"/>
      <g class="ac-fig"><use href="#ac-body"/>${face(mood, look)}</g>${extras(mood)}</svg>`;
  }

  /** בלוט: html('happy', { size: 64, look: [0, 1], poke: true }) */
  function html(mood, o) {
    o = o || {};
    return `<span class="ac m-${mood}${o.cls ? ' ' + o.cls : ''}" style="--size:${o.size || 64}px" data-mood="${mood}"${o.poke ? ' data-act="poke"' : ''} aria-hidden="true">${inner(mood, o.look)}</span>`;
  }
  /** בלוט עם בועת דיבור. text הוא HTML מוכן (כבר מוברח) */
  function say(mood, text, o) {
    o = o || {};
    return `<div class="ac-row">${html(mood, { size: o.size || 74, poke: true })}<div class="ac-say" role="status">${text}</div></div>`;
  }

  // ---------- נגיעה בבלוט ----------
  const QUIPS = ['היי! זה מדגדג 🌰', 'אני בלוט, לא אגוז.', 'יום אחד אני אהיה אלון.', 'עוד הגשה אחת ואני יוצא לפנסיה.',
    'זהירות, הכיפה שלי חדשה.', 'שמעתי שיש פה משחקים…', 'כל מטלה מתחילה בבלוט קטן.'];
  const SLEEPY_QUIPS = ['מה? מי? אני ער! …זזז', 'עוד חמש דקות…', 'חלמתי שהייתי אלון.'];
  let quip = -1;
  function poke(el) {
    if (el._poke) return;
    const mood = el.dataset.mood;
    const bubble = el.parentNode && el.parentNode.querySelector('.ac-say');
    const oldText = bubble ? bubble.innerHTML : null;
    el.innerHTML = inner('joy');
    el.classList.add('poked');
    if (bubble) {
      const list = mood === 'sleepy' ? SLEEPY_QUIPS : QUIPS;
      quip = (quip + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
      bubble.textContent = list[quip % list.length];
    }
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
    el._poke = setTimeout(() => {
      el._poke = null;
      if (!el.isConnected) return;
      el.classList.remove('poked');
      el.innerHTML = inner(mood);
      if (bubble && oldText != null) bubble.innerHTML = oldText;
    }, 1800);
  }

  // אלון קטן: סוף הדרך של ציר ההתנסות
  const OAK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22v-8" stroke="#8a5a2b" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="7.4" cy="12" r="4.2" fill="#3f9d5c"/><circle cx="16.6" cy="12" r="4.2" fill="#3f9d5c"/><circle cx="12" cy="8.6" r="6" fill="#4caf6a"/>
    <circle cx="10" cy="6.6" r="2.2" fill="#8fdc9e" opacity=".55"/><circle cx="8.6" cy="12.6" r="1.3" fill="#b8692c"/><circle cx="15.2" cy="11" r="1.3" fill="#b8692c"/></svg>`;

  document.body.insertAdjacentHTML('afterbegin', DEFS);
  window.Acorn = { html, say, poke, OAK };
})();
