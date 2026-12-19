// ==========================================
// COMBINED JULES / COASTLINE EXPERIENCE SCRIPT
// (SAFE NAVIGATION + QUOTE HITS)
// ==========================================

// ---------- Logo / favicon (single source of truth) ----------
const LOGO = 'https://i.ibb.co/wZFnytrx/COASTLINE.png';
const FALLBACK = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#1b082a"/>' +
  '<path d="M32 10l6.6 14.2 15.4 1.8-11.4 10.6 3 15.4L32 44.3 18.4 52l3-15.4L10 26l15.4-1.8z" fill="#b19cd9"/>' +
  '<path d="M32 18l3.6 7.8 8.4 1-6.2 5.8 1.6 8.4L32 37.6l-7.4 4.4 1.6-8.4-6.2-5.8 8.4-1z" fill="#f3e8ff"/></svg>');

function setFavicon(href) {
  document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]').forEach(l => l.remove());
  [['icon', 'image/png'], ['apple-touch-icon', '']].forEach(([rel, type]) => {
    const l = document.createElement('link');
    l.rel = rel; if (type && !href.startsWith('data:')) l.type = type;
    if (href.startsWith('data:image/svg')) l.type = 'image/svg+xml';
    l.href = href;
    document.head.appendChild(l);
  });
}

function fixAssets() {
  document.querySelectorAll('.brand img').forEach(img => {
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => { img.onerror = null; img.src = FALLBACK; setFavicon(FALLBACK); };
    img.src = LOGO;
  });
  setFavicon(LOGO);
  const t = new Image();
  t.referrerPolicy = 'no-referrer';
  t.onerror = () => setFavicon(FALLBACK);
  t.src = LOGO;
}

// ---------- Announcement bar ----------
const ANNOUNCEMENT = {
  text: 'Jules is undergoing maintenance soon.',
  linkText: 'Know why',
  link: 'https://discord.gg/Ez2F9jaVTE',
  icon: '\u2728',
  enabled: true
};

function initAnnouncement() {
  const nav = document.querySelector('nav');
  if (!ANNOUNCEMENT.enabled || !nav || document.querySelector('.ann')) return;
  try { if (sessionStorage.getItem('ann-closed') === ANNOUNCEMENT.text) return; } catch (e) {}
  const bar = document.createElement('div');
  bar.className = 'ann';
  bar.setAttribute('role', 'status');
  const ic = document.createElement('span'); ic.className = 'ann-ic'; ic.textContent = ANNOUNCEMENT.icon;
  const tx = document.createElement('span'); tx.className = 'ann-tx'; tx.textContent = ANNOUNCEMENT.text;
  bar.append(ic, tx);
  if (ANNOUNCEMENT.link) {
    const a = document.createElement('a');
    a.className = 'ann-link'; a.href = ANNOUNCEMENT.link; a.textContent = ANNOUNCEMENT.linkText + ' \u2192';
    a.target = '_blank'; a.rel = 'noopener';
    bar.append(a);
  }
  const x = document.createElement('button');
  x.className = 'ann-x'; x.type = 'button'; x.setAttribute('aria-label', 'Dismiss announcement'); x.textContent = '\u00d7';
  x.onclick = () => {
    bar.remove(); document.body.classList.remove('has-ann');
    try { sessionStorage.setItem('ann-closed', ANNOUNCEMENT.text); } catch (e) {}
  };
  bar.append(x);
  nav.insertAdjacentElement('afterend', bar);
  document.body.classList.add('has-ann');
}

// ---------- Page fade-in and navigation ----------
const showPage = () => {
  document.body.classList.remove('leaving');
  document.body.classList.add('ready');
};

function initNav() {
  fixAssets();
  initAnnouncement();
  requestAnimationFrame(showPage);
  setTimeout(showPage, 600);

  const here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('a[href]').forEach(a => {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || /^(https?:|mailto:|tel:)/i.test(href) || a.target === '_blank') return;
    a.addEventListener('click', e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const file = href.split('#')[0].split('?')[0];
      if (file === here || (here === '' && file === 'index.html')) { e.preventDefault(); return; }
      e.preventDefault();
      document.body.classList.add('leaving');
      setTimeout(() => { location.href = href; }, 250);
    });
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initNav);
else initNav();

window.addEventListener('pageshow', showPage);

// ---------- Space Background with Quote Hits ----------
(() => {
  const c = document.getElementById('bg');
  if (!c) return;
  const ctx = c.getContext('2d');

  const rc = document.createElement('canvas');
  rc.id = 'rocket';
  document.body.appendChild(rc);
  const rx = rc.getContext('2d');

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w, h, dpr, stars = [];

  const mouse = { x: 0, y: 0 };
  const rocket = { x: 0, y: 0, vx: 0, vy: 0, spin: 0,  };
  const trail = [];

  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    [c, rc].forEach(cv => { cv.width = w * dpr; cv.height = h * dpr; });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((w * h) / 4200);
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      z: .2 + Math.random() * .8, p: Math.random() * 6.28, s: .6 + Math.random() * 1.6
    }));
  };
  resize(); addEventListener('resize', resize);

  mouse.x = rocket.x = w * .5;
  mouse.y = rocket.y = h * .75;
  let moved = false, lastMove = 0;
  const orbit = { on: false, theta: 0, r: 60, dir: 1 };

  const aim = e => {
    moved = true; lastMove = performance.now();
    mouse.x = e.clientX; mouse.y = e.clientY;
    orbit.on = false;
  };
  addEventListener('pointermove', aim);
  addEventListener('mousemove', aim);

  // ==========================================
  // QUOTE HITS (fighting-game style impact text)
  // Add or remove lines in QUOTES freely.
  // ==========================================
  const QUOTES = [
    "Never let someone else's opinion determine your value.",
    "You are worth more than you sometimes give yourself credit for.",
    "Know your worth, even when nobody acknowledges it.",
    "You don't need everyone's approval to believe in yourself.",
    "Be proud of who you are becoming.",
    "Never shrink yourself to make someone else comfortable.",
    "You are enough without having to prove anything.",
    "Be your own biggest supporter.",
    "Don't confuse rejection with a lack of worth.",
    "You don't have to be perfect to be valuable.",
    "Remember who you are, especially when others forget.",
    "Believe in yourself before anyone else does.",
    "Walk into every room knowing you belong there.",
    "You are capable of more than you realize.",
    "Stop waiting for permission to become great.",
    "Your potential is bigger than your fears.",
    "The only approval you truly need is your own.",
    "Trust yourself to figure things out.",
    "Believe that you can, and take the first step.",
    "Confidence is built through keeping promises to yourself.",
    "Don't let fear decide your future.",
    "Become someone you genuinely admire.",
    "Discipline will take you places motivation cannot.",
    "Your future is built by what you do today.",
    "Work quietly and let your progress speak.",
    "Small improvements create extraordinary results.",
    "Consistency beats occasional perfection.",
    "Show up even when you don't feel motivated.",
    "Your habits determine your direction.",
    "Don't wish for it. Work toward it.",
    "Progress happens when excuses stop.",
    "Don't stop because progress feels slow.",
    "You are stronger than the challenges you face.",
    "Keep moving forward, even when the road gets difficult.",
    "You can overcome things you once thought impossible.",
    "Never let one difficult chapter define your entire life.",
    "Be proud of how far you've come.",
    "Your setbacks don't cancel your potential.",
    "You are allowed to start over.",
    "Your story is still being written.",
    "Your greatest achievements may still be ahead.",
    "Become better than the person you were yesterday.",
    "Growth begins outside your comfort zone.",
    "Your only competition should be your past self.",
    "Improvement is more important than perfection.",
    "Invest in yourself.",
    "Choose growth over temporary comfort.",
    "Make your future self proud.",
    "Choose gratitude over constant comparison.",
    "Find happiness in the little things.",
    "Don't let one bad day become a bad life.",
    "Your peace is worth protecting.",
    "Celebrate the progress nobody else notices.",
    "Your progress doesn't require an audience.",
    "Let your actions speak louder than opinions.",
    "You don't owe everyone an explanation.",
    "Stay focused on your own path.",
    "Keep believing in yourself when others don't.",
    "Dream big, but work even harder.",
    "Create opportunities instead of waiting for them.",
    "Make your goals bigger than your excuses.",
    "Don't be afraid to aim higher.",
    "Your future is worth working for.",
    "Turn your ideas into actions.",
    "Your timeline doesn't have to match anyone else's.",
    "Everything meaningful takes time."
  ];

  let deck = [];
  const nextQuote = () => {
    if (!deck.length) {
      deck = QUOTES.slice();
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
    }
    return deck.pop();
  };

  const st = document.createElement('style');
  st.textContent = `
    .qhit{position:fixed;left:0;top:0;z-index:9999;pointer-events:none;width:max-content;
      max-width:min(86vw,560px);text-align:center;
      font:italic 900 clamp(22px,4.6vw,40px)/1.06 Impact,Haettenschweiler,"Arial Narrow Bold","Arial Black",sans-serif;
      letter-spacing:.01em;text-transform:uppercase;transform-origin:center;will-change:transform,opacity;
      animation:qslam 2.4s cubic-bezier(.2,.8,.2,1) forwards}
    .qhit .qt{position:relative;display:inline-block;isolation:isolate;color:#fff;
      -webkit-text-fill-color:#fff;filter:drop-shadow(0 0 12px rgba(168,85,247,.8))}
    .qhit .qt::before{content:attr(data-t);position:absolute;inset:0;z-index:-1;
      -webkit-text-fill-color:#9333ea;color:#9333ea;-webkit-text-stroke:8px #9333ea;
      text-shadow:3px 4px 0 #3b0764}
    @keyframes qslam{
      0%{opacity:0;transform:translate(-50%,-50%) rotate(var(--rot)) scale(3.4) skewX(-16deg);filter:blur(10px)}
      13%{opacity:1;transform:translate(-50%,-50%) rotate(var(--rot)) scale(.9) skewX(-8deg);filter:blur(0)}
      17%{transform:translate(calc(-50% + 7px),calc(-50% - 4px)) rotate(var(--rot)) scale(1.07) skewX(-8deg)}
      21%{transform:translate(calc(-50% - 6px),calc(-50% + 3px)) rotate(var(--rot)) scale(1.03) skewX(-8deg)}
      26%{transform:translate(calc(-50% + 3px),-50%) rotate(var(--rot)) scale(1.02) skewX(-8deg)}
      32%{transform:translate(-50%,-50%) rotate(var(--rot)) scale(1) skewX(-8deg)}
      78%{opacity:1;transform:translate(-50%,-50%) rotate(var(--rot)) scale(1.03) skewX(-8deg)}
      100%{opacity:0;transform:translate(-50%,-66%) rotate(var(--rot)) scale(1.1) skewX(-8deg)}
    }
    .qhit.calm{animation:qfade 1.8s ease forwards}
    @keyframes qfade{0%{opacity:0;transform:translate(-50%,-50%) rotate(var(--rot))}15%,80%{opacity:1;transform:translate(-50%,-50%) rotate(var(--rot))}100%{opacity:0;transform:translate(-50%,-50%) rotate(var(--rot))}}
    .qflash{position:fixed;inset:0;z-index:9998;pointer-events:none;opacity:0;
      background:radial-gradient(circle at var(--fx) var(--fy),rgba(255,255,255,.55),rgba(168,85,247,.28) 30%,rgba(75,0,130,0) 65%)}
    .qflash.go{animation:qflash .24s ease-out}
    @keyframes qflash{0%{opacity:1}100%{opacity:0}}
    #bg.qshake{animation:qshake .28s linear}
    @keyframes qshake{
      0%{transform:translate(0,0)}15%{transform:translate(-9px,5px)}30%{transform:translate(8px,-6px)}
      45%{transform:translate(-6px,-4px)}60%{transform:translate(5px,4px)}80%{transform:translate(-2px,2px)}100%{transform:translate(0,0)}
    }
  `;
  document.head.appendChild(st);

  const flash = document.createElement('div');
  flash.className = 'qflash';
  document.body.appendChild(flash);

  // Impact particles drawn on the rocket canvas
  const fx = { rings: [], sparks: [], lines: [] };

  const impact = (x, y) => {
    fx.rings.push({ x, y, r: 8, life: 0 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + (Math.random() - .5) * .25;
      fx.lines.push({ x, y, a, r0: 26 + Math.random() * 30, len: 90 + Math.random() * 190, life: 0 });
    }
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2, sp = 250 + Math.random() * 650;
      fx.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: .35 + Math.random() * .45 });
    }
  };

  const drawFx = dt => {
    if (!fx.rings.length && !fx.lines.length && !fx.sparks.length) return;
    rx.save();
    rx.globalCompositeOperation = 'lighter';
    rx.lineCap = 'round';
    rx.globalAlpha = 1;

    fx.rings = fx.rings.filter(o => (o.life += dt) < .45);
    fx.rings.forEach(o => {
      o.r += dt * 950;
      const a = 1 - o.life / .45;
      rx.strokeStyle = `rgba(216,180,254,${a})`;
      rx.lineWidth = 1 + 7 * a;
      rx.beginPath(); rx.arc(o.x, o.y, o.r, 0, Math.PI * 2); rx.stroke();
    });

    fx.lines = fx.lines.filter(o => (o.life += dt) < .28);
    fx.lines.forEach(o => {
      const p = o.life / .28;
      const s = o.r0 + p * 150, e = o.r0 + o.len * (.35 + p * .65);
      rx.strokeStyle = `rgba(243,232,255,${1 - p})`;
      rx.lineWidth = .6 + 2.6 * (1 - p);
      rx.beginPath();
      rx.moveTo(o.x + Math.cos(o.a) * s, o.y + Math.sin(o.a) * s);
      rx.lineTo(o.x + Math.cos(o.a) * e, o.y + Math.sin(o.a) * e);
      rx.stroke();
    });

    const drag = Math.pow(.015, dt);
    fx.sparks = fx.sparks.filter(o => (o.life += dt) < o.max);
    fx.sparks.forEach(o => {
      o.x += o.vx * dt; o.y += o.vy * dt;
      o.vx *= drag; o.vy *= drag;
      const a = 1 - o.life / o.max;
      rx.strokeStyle = `rgba(233,213,255,${a})`;
      rx.lineWidth = 1 + 2 * a;
      rx.beginPath(); rx.moveTo(o.x - o.vx * .03, o.y - o.vy * .03); rx.lineTo(o.x, o.y); rx.stroke();
    });
    rx.restore();
  };

  const showQuote = (x, y) => {
    // keep at most 3 on screen
    const live = document.querySelectorAll('.qhit');
    if (live.length >= 3) live[0].remove();

    const el = document.createElement('div');
    el.className = 'qhit' + (calm ? ' calm' : '');
    el.style.setProperty('--rot', ((Math.random() * 10) - 5).toFixed(1) + 'deg');
    const text = nextQuote();
    const span = document.createElement('span');
    span.className = 'qt';
    span.textContent = text;
    span.dataset.t = text;
    el.appendChild(span);
    document.body.appendChild(el);

    // Place at the click, clamped so the whole quote stays on screen
    const pad = 14, hw = el.offsetWidth / 2 + pad, hh = el.offsetHeight / 2 + pad;
    el.style.left = Math.max(hw, Math.min(w - hw, x)) + 'px';
    el.style.top = Math.max(hh, Math.min(h - hh, y)) + 'px';

    el.addEventListener('animationend', () => el.remove());
    setTimeout(() => el.remove(), 3000);

    if (calm) return;
    impact(x, y);

    flash.style.setProperty('--fx', x + 'px');
    flash.style.setProperty('--fy', y + 'px');
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');

    c.classList.remove('qshake'); void c.offsetWidth; c.classList.add('qshake');
  };

  // Quotes only fire when the pointer is over open space. We look at what is
  // actually under the pointer: controls, painted boxes (cards, bars, buttons),
  // images and real text count as UI. Transparent layout wrappers do not.
  const INTERACTIVE = 'a, button, input, textarea, select, summary, label, option, ' +
    '[role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="dialog"], ' +
    '[onclick], [tabindex], dialog, .qhit';
  const SKIP = el => el === document.documentElement || el === document.body ||
    el === c || el === rc || el.classList.contains('qflash');

  const isPainted = cs => {
    const bg = cs.backgroundColor;
    const m = bg.match(/rgba?\(([^)]+)\)/);
    let opaque = false;
    if (m) {
      const p = m[1].split(/[,\s/]+/).filter(Boolean);
      opaque = p.length < 4 || parseFloat(p[3]) > 0.02;
    }
    return opaque ||
      (cs.backgroundImage && cs.backgroundImage !== 'none') ||
      parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderBottomWidth) > 0 ||
      parseFloat(cs.borderLeftWidth) > 0 || parseFloat(cs.borderRightWidth) > 0 ||
      (cs.boxShadow && cs.boxShadow !== 'none') ||
      (cs.backdropFilter && cs.backdropFilter !== 'none');
  };

  const overText = (el, x, y) => {
    const pad = 4;
    for (const n of el.childNodes) {
      if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const q of r.getClientRects()) {
        if (x >= q.left - pad && x <= q.right + pad && y >= q.top - pad && y <= q.bottom + pad) return true;
      }
    }
    return false;
  };

  const onUI = (x, y) => {
    const stack = document.elementsFromPoint(x, y);
    for (const el of stack) {
      if (SKIP(el)) continue;
      if (el.closest(INTERACTIVE)) return true;
      if (/^(IMG|SVG|VIDEO|CANVAS|IFRAME|PICTURE|HR)$/i.test(el.tagName)) return true;
      let cs;
      try { cs = getComputedStyle(el); } catch (err) { continue; }
      if (cs.cursor === 'pointer') return true;
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      if (isPainted(cs)) return true;
      if (overText(el, x, y)) return true;
    }
    return false;
  };

  let downAt = null, lastQuote = 0;
  addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY }; }, true);

  addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0) return;
    const now = performance.now();
    if (now - lastQuote < 350) return;                                  // cooldown
    if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 8) return; // drag, not click
    if (String(getSelection() || '')) return;                          // selecting text
    if (onUI(e.clientX, e.clientY)) return;
    lastQuote = now;
    showQuote(e.clientX, e.clientY);
  });

  const glow = (x, y, r, rgb, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  const starPath = (g, R, r, rot = 0) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rot - Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath();
  };

  const drawSky = t => {
    const lg = ctx.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, '#0a0216'); lg.addColorStop(.55, '#190a2e'); lg.addColorStop(1, '#2c104a');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);

    const m = Math.max(w, h);
    glow(w * .2 + Math.sin(t * .00007) * 60, h * .25, m * .5, '138,43,226', .18);
    glow(w * .85 + Math.cos(t * .00006) * 60, h * .7, m * .55, '75,0,130', .16);

    const ox = mouse.x - w / 2, oy = mouse.y - h / 2;

    stars.forEach(s => {
      if (!calm) { s.x -= s.z * .08; if (s.x < -2) s.x = w + 2; }
      const x = s.x - ox * s.z * .02, y = s.y - oy * s.z * .02;
      const tw = calm ? .85 : .55 + .45 * Math.sin(t * .002 * s.s + s.p);
      
      ctx.globalAlpha = tw * (.35 + s.z * .65);
      ctx.fillStyle = s.z > .85 ? '#f3e8ff' : '#d8b4fe';
      ctx.beginPath(); ctx.arc(x, y, s.z * 1.3, 0, 6.28); ctx.fill();
    });
    ctx.globalAlpha = 1;
  };

  const drawStar = (power, t) => {
    rx.clearRect(0, 0, w, h);

    rx.globalCompositeOperation = 'lighter';
    rx.lineCap = 'round'; rx.lineJoin = 'round';

    const n = trail.length;
    {
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 1; i < n; i++) {
          const k = i / n, a = trail[i - 1], b = trail[i];
          rx.strokeStyle = pass
            ? `rgba(216,180,254,${k * .85})`
            : `rgba(138,43,226,${k * .28})`;
          rx.lineWidth = pass ? 1 + k * 4 * (.6 + power * .6) : 3 + k * 16 * (.6 + power * .6);
          rx.beginPath(); rx.moveTo(a.x, a.y); rx.lineTo(b.x, b.y); rx.stroke();
        }
      }
    }

    rx.save();
    rx.translate(rocket.x, rocket.y + Math.sin(t * .004) * 1.5);
    const pulse = 1 + Math.sin(t * .008) * .04 + power * .08;
    rx.scale(1.25 * pulse, 1.25 * pulse);

    let g = rx.createRadialGradient(0, 0, 4, 0, 0, 54);
    g.addColorStop(0, 'rgba(168,85,247,.45)'); g.addColorStop(1, 'rgba(75,0,130,0)');
    rx.fillStyle = g; rx.beginPath(); rx.arc(0, 0, 54, 0, 6.28); rx.fill();
    rx.globalCompositeOperation = 'source-over';

    rx.rotate(rocket.spin);
    g = rx.createLinearGradient(-20, -20, 20, 20);
    g.addColorStop(0, '#f3e8ff'); g.addColorStop(.45, '#a855f7'); g.addColorStop(1, '#6b21a8');
    rx.fillStyle = g; rx.strokeStyle = '#c084fc'; rx.lineWidth = 4;
    starPath(rx, 19, 8.6); rx.fill(); rx.stroke();
    rx.restore();
  };

  let lastTime = performance.now();
  const frame = t => {
    const dt = Math.min((t - lastTime) / 1000, 0.1);
    lastTime = t;

    drawSky(t);

    if (!moved) {
      mouse.x = w * .5 + Math.cos(t * .0008) * Math.min(w * .25, 220);
      mouse.y = h * .6 + Math.sin(t * .0008) * Math.min(h * .2, 140);
    }

    const dist = Math.hypot(mouse.x - rocket.x, mouse.y - rocket.y);
    const idle = performance.now() - lastMove;

    if (moved && !orbit.on && idle > 250 && dist < 110) {
      orbit.on = true;
      orbit.theta = Math.atan2(rocket.y - mouse.y, rocket.x - mouse.x);
      orbit.r = Math.max(dist, 30);
      const cross = (rocket.x - mouse.x) * rocket.vy - (rocket.y - mouse.y) * rocket.vx;
      orbit.dir = cross >= 0 ? 1 : -1;
    }

    let tx0 = mouse.x, ty0 = mouse.y, k = .02;
    if (orbit.on) {
      orbit.r += (62 - orbit.r) * .05;
      orbit.theta += orbit.dir * .05;
      tx0 = mouse.x + Math.cos(orbit.theta) * orbit.r;
      ty0 = mouse.y + Math.sin(orbit.theta) * orbit.r;
      k = .09;
    }
    
    {
      rocket.vx += (tx0 - rocket.x) * k;
      rocket.vy += (ty0 - rocket.y) * k;
      rocket.vx *= orbit.on ? .82 : .9; rocket.vy *= orbit.on ? .82 : .9;
      rocket.x += rocket.vx; rocket.y += rocket.vy;
    }

    const speed = Math.hypot(rocket.vx, rocket.vy);
    const thrust = Math.hypot(tx0 - rocket.x, ty0 - rocket.y) * k;
    const f = Math.max(.14, Math.min(.16 + thrust / 2.4 + speed / 20, 1));

    rocket.spin += .02 + speed * .012;

    trail.push({ x: rocket.x, y: rocket.y });
    const maxTrail = 18 + Math.min(speed * 3, 34) | 0;
    while (trail.length > maxTrail) trail.shift();

    drawStar(f, t);
    drawFx(dt); // impact rings, speed lines and sparks from quote hits
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
