// ==========================================
// COMBINED HOLLOW / COASTLINE EXPERIENCE SCRIPT
// (SAFE NAVIGATION + QUOTE HITS)
// ==========================================

// ---------- Logo / favicon (single source of truth) ----------
const LOGO = 'https://i.ibb.co/hJ0X1Wdk/adba13da4c83f18217dad6e467a396e5.jpg';
const FALLBACK = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#121212"/>' +
  '<path d="M32 10l6.6 14.2 15.4 1.8-11.4 10.6 3 15.4L32 44.3 18.4 52l3-15.4L10 26l15.4-1.8z" fill="#a9a9a9"/>' +
  '<path d="M32 18l3.6 7.8 8.4 1-6.2 5.8 1.6 8.4L32 37.6l-7.4 4.4 1.6-8.4-6.2-5.8 8.4-1z" fill="#eeeeee"/></svg>');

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
  text: 'Hollow is undergoing maintenance soon.',
  linkText: 'Know why',
  link: 'https://discord.gg/Ez2F9jaVTE',
  icon: '\u2726',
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
  // The little runner who chases your mouse
  const pal = { x: 0, y: 0, vx: 0, vy: 0, dir: 1, phase: 0, run: 0, say: null, nextSay: 0 };
  const SAYINGS = ["Hey, wait for me!"];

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

  mouse.x = pal.x = w * .5;
  mouse.y = pal.y = h * .75;
  let moved = false, lastMove = 0;

  const aim = e => {
    moved = true; lastMove = performance.now();
    mouse.x = e.clientX; mouse.y = e.clientY;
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
    .qhit .qt{position:relative;display:inline-block;isolation:isolate;color:#ffffff;
      -webkit-text-fill-color:#ffffff;filter:drop-shadow(0 0 12px rgba(128,128,128,.8))}
    .qhit .qt::before{content:attr(data-t);position:absolute;inset:0;z-index:-1;
      -webkit-text-fill-color:#656565;color:#656565;-webkit-text-stroke:8px #656565;
      text-shadow:3px 4px 0 #212121}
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
      background:radial-gradient(circle at var(--fx) var(--fy),rgba(255,255,255,.55),rgba(128,128,128,.28) 30%,rgba(37,37,37,0) 65%)}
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
      rx.strokeStyle = `rgba(199,199,199,${a})`;
      rx.lineWidth = 1 + 7 * a;
      rx.beginPath(); rx.arc(o.x, o.y, o.r, 0, Math.PI * 2); rx.stroke();
    });

    fx.lines = fx.lines.filter(o => (o.life += dt) < .28);
    fx.lines.forEach(o => {
      const p = o.life / .28;
      const s = o.r0 + p * 150, e = o.r0 + o.len * (.35 + p * .65);
      rx.strokeStyle = `rgba(238,238,238,${1 - p})`;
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
      rx.strokeStyle = `rgba(224,224,224,${a})`;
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

  const drawSky = t => {
    const lg = ctx.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, '#070707'); lg.addColorStop(.55, '#131313'); lg.addColorStop(1, '#1f1f1f');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);

    const m = Math.max(w, h);
    glow(w * .2 + Math.sin(t * .00007) * 60, h * .25, m * .5, '92,92,92', .18);
    glow(w * .85 + Math.cos(t * .00006) * 60, h * .7, m * .55, '37,37,37', .16);

    const ox = mouse.x - w / 2, oy = mouse.y - h / 2;

    stars.forEach(s => {
      if (!calm) { s.x -= s.z * .08; if (s.x < -2) s.x = w + 2; }
      const x = s.x - ox * s.z * .02, y = s.y - oy * s.z * .02;
      const tw = calm ? .85 : .55 + .45 * Math.sin(t * .002 * s.s + s.p);
      
      ctx.globalAlpha = tw * (.35 + s.z * .65);
      ctx.fillStyle = s.z > .85 ? '#eeeeee' : '#c7c7c7';
      ctx.beginPath(); ctx.arc(x, y, s.z * 1.3, 0, 6.28); ctx.fill();
    });
    ctx.globalAlpha = 1;
  };

  // ---------- Little runner ----------
  const roundRect = (g, x, y, ww, hh, r) => {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + ww, y, x + ww, y + hh, r);
    g.arcTo(x + ww, y + hh, x, y + hh, r);
    g.arcTo(x, y + hh, x, y, r);
    g.arcTo(x, y, x + ww, y, r);
    g.closePath();
  };

  const say = (text, t) => { pal.say = { text, born: t, life: 2400 }; };

  const drawBubble = t => {
    const b = pal.say;
    if (!b) return;
    const age = t - b.born;
    if (age > b.life) { pal.say = null; return; }
    const fadeIn = Math.min(1, age / 160), fadeOut = Math.min(1, (b.life - age) / 300);
    const a = Math.min(fadeIn, fadeOut);
    const pop = calm ? 1 : 0.7 + 0.3 * Math.min(1, age / 160) + Math.sin(Math.min(1, age / 260) * Math.PI) * .08;

    rx.save();
    rx.font = '700 14px system-ui, -apple-system, "Segoe UI", sans-serif';
    const tw = rx.measureText(b.text).width, bw = tw + 24, bh = 32;
    let bx = pal.x - bw / 2;
    bx = Math.max(8, Math.min(w - bw - 8, bx));
    const by = pal.y - 62 - bh;
    const tailX = Math.max(bx + 14, Math.min(bx + bw - 14, pal.x));

    rx.globalAlpha = a;
    rx.translate(tailX, by + bh);
    rx.scale(pop, pop);
    rx.translate(-tailX, -(by + bh));

    rx.fillStyle = '#ffffff'; rx.strokeStyle = '#656565'; rx.lineWidth = 3; rx.lineJoin = 'round';
    roundRect(rx, bx, by, bw, bh, 12);
    rx.fill(); rx.stroke();
    // tail (covers the bubble border where it joins)
    rx.beginPath();
    rx.moveTo(tailX - 7, by + bh - 1.5);
    rx.lineTo(tailX, by + bh + 9);
    rx.lineTo(tailX + 7, by + bh - 1.5);
    rx.closePath();
    rx.fillStyle = '#ffffff'; rx.fill();
    rx.beginPath();
    rx.moveTo(tailX - 7, by + bh);
    rx.lineTo(tailX, by + bh + 9);
    rx.lineTo(tailX + 7, by + bh);
    rx.stroke();
    rx.fillStyle = '#ffffff';
    rx.fillRect(tailX - 6, by + bh - 3, 12, 3.5);

    rx.fillStyle = '#212121';
    rx.textBaseline = 'middle'; rx.textAlign = 'center';
    rx.fillText(b.text, bx + bw / 2, by + bh / 2 + 1);
    rx.restore();
  };

  const drawChar = t => {
    rx.clearRect(0, 0, w, h);
    const run = pal.run;                       // 0 idle .. 1 full sprint
    const ph = pal.phase;
    const bob = calm ? 0 : Math.abs(Math.sin(ph)) * 4 * run + Math.sin(t * .004) * 1.2 * (1 - run);
    const lean = .22 * run;
    const sq = 1 + Math.sin(ph * 2) * .05 * run;

    rx.save();
    rx.translate(pal.x, pal.y);

    // ground shadow
    rx.fillStyle = 'rgba(7,7,7,.35)';
    rx.beginPath(); rx.ellipse(0, 20, 15 - bob * .6, 4.5, 0, 0, 6.28); rx.fill();

    rx.scale(pal.dir, 1);
    rx.translate(0, -bob);
    rx.rotate(lean);
    rx.lineCap = 'round'; rx.lineJoin = 'round';

    // back arm + back leg
    const swing = Math.sin(ph) * (.9 * run + .08);
    const limb = (x0, y0, ang, len, col, wid) => {
      rx.strokeStyle = col; rx.lineWidth = wid;
      rx.beginPath(); rx.moveTo(x0, y0);
      rx.lineTo(x0 + Math.sin(ang) * len, y0 + Math.cos(ang) * len); rx.stroke();
    };
    limb(-3, 9, -swing, 11, '#474747', 5);
    limb(-1, -2, swing * 1.1, 9, '#515151', 4);

    // body
    rx.save();
    rx.scale(1 / sq, sq);
    const g = rx.createLinearGradient(0, -20, 0, 14);
    g.addColorStop(0, '#c7c7c7'); g.addColorStop(.55, '#808080'); g.addColorStop(1, '#515151');
    rx.fillStyle = g; rx.strokeStyle = '#393939'; rx.lineWidth = 2.5;
    rx.beginPath(); rx.ellipse(0, -4, 14, 16, 0, 0, 6.28); rx.fill(); rx.stroke();
    // belly
    rx.fillStyle = 'rgba(238,238,238,.55)';
    rx.beginPath(); rx.ellipse(2, 1, 7.5, 9, 0, 0, 6.28); rx.fill();
    // antenna with glowing tip
    rx.strokeStyle = '#393939'; rx.lineWidth = 2;
    const wob = Math.sin(ph * 2 + 1) * 3 * run - run * 4;
    rx.beginPath(); rx.moveTo(0, -19); rx.quadraticCurveTo(-2 + wob * .4, -26, wob, -30); rx.stroke();
    rx.fillStyle = '#eeeeee';
    rx.beginPath(); rx.arc(wob, -31, 3.2, 0, 6.28); rx.fill();
    rx.restore();

    // eyes look at the mouse
    const toMx = (mouse.x - pal.x) * pal.dir, toMy = mouse.y - pal.y;
    const la = Math.atan2(toMy, toMx), lk = Math.min(2.2, Math.hypot(toMx, toMy) / 40);
    const px = Math.cos(la) * lk, py = Math.sin(la) * lk;
    const blink = (t % 3600) < 120 ? .15 : 1;
    [[3, -8], [10, -8]].forEach(([ex, ey]) => {
      rx.fillStyle = '#ffffff';
      rx.beginPath(); rx.ellipse(ex, ey, 3.6, 4.4 * blink, 0, 0, 6.28); rx.fill();
      rx.fillStyle = '#232323';
      rx.beginPath(); rx.arc(ex + px, ey + py * blink, 1.9, 0, 6.28); rx.fill();
    });
    // mouth: open while running
    rx.fillStyle = '#393939';
    rx.beginPath(); rx.ellipse(8, -1, 2.6, 1.2 + run * 1.8, 0, 0, 6.28); rx.fill();

    // front leg + front arm
    limb(3, 10, swing, 11, '#515151', 5);
    limb(1, -1, -swing * 1.1, 10, '#808080', 4);

    rx.restore();
    drawBubble(t);
  };

  let lastTime = performance.now();
  pal.nextSay = lastTime + 5000;
  const frame = t => {
    const dt = Math.min((t - lastTime) / 1000, 0.1);
    lastTime = t;

    drawSky(t);

    if (!moved) {
      mouse.x = w * .5 + Math.cos(t * .0008) * Math.min(w * .25, 220);
      mouse.y = h * .6 + Math.sin(t * .0008) * Math.min(h * .2, 140);
    }

    // Run toward the mouse, stopping a little way short of it
    const dx = mouse.x - pal.x, dy = mouse.y - pal.y;
    const dist = Math.hypot(dx, dy);
    const stopAt = 46, maxSpeed = 330;
    let want = 0;
    if (dist > stopAt) want = Math.min(maxSpeed, 70 + (dist - stopAt) * 2.4);
    const ux = dist ? dx / dist : 0, uy = dist ? dy / dist : 0;
    const k = 1 - Math.pow(.0009, dt);               // smooth acceleration
    pal.vx += (ux * want - pal.vx) * k;
    pal.vy += (uy * want - pal.vy) * k;
    pal.x += pal.vx * dt; pal.y += pal.vy * dt;

    const speed = Math.hypot(pal.vx, pal.vy);
    pal.run += (Math.min(1, speed / 220) - pal.run) * (1 - Math.pow(.001, dt));
    pal.phase += dt * (6 + speed * .045);
    if (Math.abs(dx) > 6) pal.dir = dx > 0 ? 1 : -1;

    // Occasionally call out when you leave them behind
    if (t > pal.nextSay) {
      if (dist > 170 && !pal.say) {
        say(SAYINGS[Math.floor(Math.random() * SAYINGS.length)], t);
        pal.nextSay = t + 8000 + Math.random() * 9000;
      } else {
        pal.nextSay = t + 1500;                      // not far enough yet, check again soon
      }
    }

    drawChar(t);
    drawFx(dt); // impact rings, speed lines and sparks from quote hits
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
