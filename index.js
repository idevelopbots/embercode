// ---------- Logo / favicon (single source of truth) ----------
const LOGO = 'https://i.ibb.co/ycQ0PNng/GSRP-1000-x-1000-px-3.png';
// Shown if the hosted logo ever fails to load
const FALLBACK = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#0b1030"/>' +
  '<path d="M32 10c8 7 10 18 8 30H24c-2-12 0-23 8-30z" fill="#fff"/><circle cx="32" cy="27" r="4" fill="#4cc9f0"/>' +
  '<path d="M24 40l-7 9 8-3zM40 40l7 9-8-3z" fill="#e5484d"/><path d="M28 42h8l-4 12z" fill="#ffb347"/></svg>');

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
  // verify the logo loads; otherwise use the fallback for the favicon too
  const t = new Image();
  t.referrerPolicy = 'no-referrer';
  t.onerror = () => setFavicon(FALLBACK);
  t.src = LOGO;
}

// ---------- Announcement bar (edit the text here) ----------
const ANNOUNCEMENT = {
  text: 'Astra is live! Join our support server for updates, giveaways and help.',
  linkText: 'Join now',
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
  setTimeout(showPage, 600); // safety net so a page can never stay hidden

  const here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('a[href]').forEach(a => {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || /^(https?:|mailto:|tel:)/i.test(href) || a.target === '_blank') return;
    a.addEventListener('click', e => {
      // let ctrl/cmd/shift/middle clicks behave normally
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const file = href.split('#')[0].split('?')[0];
      if (file === here || (here === '' && file === 'index.html')) { e.preventDefault(); return; } // already here
      e.preventDefault();
      document.body.classList.add('leaving');
      setTimeout(() => { location.href = href; }, 250);
    });
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initNav);
else initNav();

// Back/forward button: always restore a visible page
window.addEventListener('pageshow', showPage);

// ---------- Space background with a rocket that follows the mouse ----------
(() => {
  const c = document.getElementById('bg');
  if (!c) return;
  const ctx = c.getContext('2d');

  // second canvas so the rocket flies above page content
  const rc = document.createElement('canvas');
  rc.id = 'rocket';
  document.body.appendChild(rc);
  const rx = rc.getContext('2d');

  // reduced motion calms the sky only; the rocket always follows the mouse
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w, h, dpr, stars = [];

  const mouse = { x: 0, y: 0 };
  const rocket = { x: 0, y: 0, vx: 0, vy: 0, ang: -Math.PI / 2, angv: 0, bank: 0 };
  const parts = [];
  const shooters = [];
  const meteors = [];
  const embers = [];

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
  // gentle auto-flight until the mouse moves for the first time
  let moved = false, lastMove = 0;
  // orbit state: when the rocket reaches a resting cursor it circles around it
  const orbit = { on: false, theta: 0, r: 60, dir: 1 };

  const aim = e => {
    moved = true; lastMove = performance.now();
    mouse.x = e.clientX; mouse.y = e.clientY;
    orbit.on = false;
  };
  addEventListener('pointermove', aim);
  addEventListener('pointerdown', aim);
  addEventListener('mousemove', aim);

  const glow = (x, y, r, rgb, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  // ---- click supernova (drawn in the starry background): flash, spikes, shockwave rings and flying debris ----
  const novas = [];
  const boom = (x, y) => {
    const ps = Array.from({ length: 44 }, () => {
      const a = Math.random() * 6.283, v = 1.5 + Math.random() * 5.5;
      return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, d: .014 + Math.random() * .016, r: .8 + Math.random() * 1.6 };
    });
    novas.push({ x, y, age: 0, ps, rot: Math.random() * .8 });
    if (novas.length > 12) novas.shift();
  };
  addEventListener('pointerdown', e => boom(e.clientX, e.clientY));

  const drawNovas = () => {
    if (!novas.length) return;
    ctx.globalCompositeOperation = 'lighter';
    novas.forEach(n => {
      n.age++;
      const a = n.age, T = a / 70;
      let g;

      // lingering nebula glow
      const ga = Math.max(0, 1 - T) * .35;
      if (ga > 0) {
        g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 75);
        g.addColorStop(0, `rgba(170,190,255,${ga})`); g.addColorStop(.5, `rgba(140,90,230,${ga * .4})`); g.addColorStop(1, 'rgba(120,80,220,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y, 75, 0, 6.28); ctx.fill();
      }

      // blinding core flash
      if (a < 22) {
        const f = 1 - a / 22, r = 12 + a * 2.4;
        g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r);
        g.addColorStop(0, `rgba(255,255,255,${f})`); g.addColorStop(.35, `rgba(190,215,255,${f * .6})`); g.addColorStop(1, 'rgba(120,150,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 6.28); ctx.fill();
      }

      // diffraction spikes
      if (a < 42) {
        const f = 1 - a / 42, len = 16 + a * 3.4;
        ctx.strokeStyle = `rgba(255,245,230,${f * .85})`; ctx.lineCap = 'round'; ctx.lineWidth = 1.8 * f + .4;
        for (let i = 0; i < 4; i++) {
          const an = n.rot + i * Math.PI / 4, L = i % 2 ? len * .5 : len;
          ctx.beginPath();
          ctx.moveTo(n.x - Math.cos(an) * L, n.y - Math.sin(an) * L);
          ctx.lineTo(n.x + Math.cos(an) * L, n.y + Math.sin(an) * L); ctx.stroke();
        }
      }

      // shockwave rings (blue-white, then orange)
      [[a, '180,210,255', 90], [a - 5, '190,160,255', 75]].forEach(([age, col, R]) => {
        if (age <= 0 || age > 60) return;
        const k = age / 60, r = R * (1 - (1 - k) * (1 - k));
        ctx.strokeStyle = `rgba(${col},${(1 - k) * .8})`; ctx.lineWidth = 3.2 * (1 - k) + .5;
        ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 6.28); ctx.stroke();
      });

      // debris
      n.ps.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vx *= .95; p.vy *= .95; p.life -= p.d;
        if (p.life <= 0) return;
        const col = p.life > .7 ? '255,255,255' : p.life > .4 ? '200,220,255' : p.life > .2 ? '150,170,255' : '110,100,220';
        ctx.strokeStyle = `rgba(${col},${p.life})`; ctx.lineWidth = p.r;
        ctx.beginPath(); ctx.moveTo(p.x - p.vx * 2, p.y - p.vy * 2); ctx.lineTo(p.x, p.y); ctx.stroke();
        ctx.fillStyle = `rgba(${col},${p.life})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * .9, 0, 6.28); ctx.fill();
      });
    });
    ctx.globalCompositeOperation = 'source-over';
    for (let i = novas.length - 1; i >= 0; i--) if (novas[i].age > 90) novas.splice(i, 1);
  };

  const drawSky = t => {
    const lg = ctx.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, '#03040b'); lg.addColorStop(.6, '#080c22'); lg.addColorStop(1, '#120c2e');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);

    const m = Math.max(w, h);
    glow(w * .2 + Math.sin(t * .00007) * 60, h * .25, m * .5, '90,70,200', .16);
    glow(w * .85 + Math.cos(t * .00006) * 60, h * .7, m * .55, '40,110,210', .14);
    glow(w * .55, h * .95, m * .4, '190,70,160', .09);

    const ox = mouse.x - w / 2, oy = mouse.y - h / 2;
    stars.forEach(s => {
      if (!calm) { s.x -= s.z * .08; if (s.x < -2) s.x = w + 2; }
      const x = s.x - ox * s.z * .02, y = s.y - oy * s.z * .02;
      const tw = calm ? .85 : .55 + .45 * Math.sin(t * .002 * s.s + s.p);
      ctx.globalAlpha = tw * (.35 + s.z * .65);
      ctx.fillStyle = s.z > .85 ? '#cfe0ff' : '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, s.z * 1.3, 0, 6.28); ctx.fill();
    });
    ctx.globalAlpha = 1;

    if (!calm && Math.random() < .004) {
      const a = .5 + Math.random() * .3;
      shooters.push({ x: Math.random() * w, y: Math.random() * h * .5, vx: Math.cos(a) * 11, vy: Math.sin(a) * 11, life: 1 });
    }
    shooters.forEach(s => {
      s.x += s.vx; s.y += s.vy; s.life -= .018;
      const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 9, s.y - s.vy * 9);
      g.addColorStop(0, `rgba(255,255,255,${Math.max(s.life, 0)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 9, s.y - s.vy * 9); ctx.stroke();
    });
    while (shooters.length && shooters[0].life <= 0) shooters.shift();

    // occasional big meteors with fiery tails
    if (!calm && meteors.length < 2 && Math.random() < .0012) {
      const a = 2.25 + Math.random() * .45, v = 5 + Math.random() * 3.5;
      meteors.push({
        x: w * (.25 + Math.random() * .85), y: -60,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        r: 2.6 + Math.random() * 2.4, tail: 150 + Math.random() * 110, rot: Math.random() * 6
      });
    }
    ctx.globalCompositeOperation = 'lighter';
    meteors.forEach(m => {
      m.x += m.vx; m.y += m.vy; m.rot += .08;
      const sp = Math.hypot(m.vx, m.vy), ux = m.vx / sp, uy = m.vy / sp;
      const tx = m.x - ux * m.tail, ty = m.y - uy * m.tail;
      // tail: wide soft glow + bright thin core
      let g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, 'rgba(255,170,80,.55)'); g.addColorStop(.4, 'rgba(255,90,40,.18)'); g.addColorStop(1, 'rgba(255,60,20,0)');
      ctx.fillStyle = g;
      const nx = -uy * m.r * 1.5, ny = ux * m.r * 1.5;
      ctx.beginPath(); ctx.moveTo(m.x + nx, m.y + ny); ctx.lineTo(tx, ty); ctx.lineTo(m.x - nx, m.y - ny); ctx.closePath(); ctx.fill();
      g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, 'rgba(255,245,220,.95)'); g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.strokeStyle = g; ctx.lineWidth = m.r * .7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - ux * m.tail * .7, m.y - uy * m.tail * .7); ctx.stroke();
      // head glow
      g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 5);
      g.addColorStop(0, 'rgba(255,230,180,.85)'); g.addColorStop(.4, 'rgba(255,140,60,.3)'); g.addColorStop(1, 'rgba(255,100,40,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 5, 0, 6.28); ctx.fill();
      // rocky core (slightly irregular)
      ctx.fillStyle = '#fff3dc'; ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const an = m.rot + i * .8976, rr = m.r * (.85 + .3 * Math.sin(i * 2.3 + m.rot));
        i ? ctx.lineTo(m.x + Math.cos(an) * rr, m.y + Math.sin(an) * rr) : ctx.moveTo(m.x + Math.cos(an) * rr, m.y + Math.sin(an) * rr);
      }
      ctx.closePath(); ctx.fill();
      // embers
      if (Math.random() < .45) embers.push({ x: m.x, y: m.y, vx: -ux * .6 + (Math.random() - .5) * 1.2, vy: -uy * .6 + (Math.random() - .5) * 1.2, life: 1 });
    });
    embers.forEach(e => {
      e.x += e.vx; e.y += e.vy; e.life -= .025;
      ctx.fillStyle = `rgba(255,170,90,${Math.max(e.life, 0) * .8})`;
      ctx.beginPath(); ctx.arc(e.x, e.y, 1.1, 0, 6.28); ctx.fill();
    });
    ctx.globalCompositeOperation = 'source-over';
    while (embers.length && embers[0].life <= 0) embers.shift();
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      if (m.x < -350 || m.y > h + 350) meteors.splice(i, 1);
    }

    drawNovas();
  };

  const drawRocket = (flame, bank, t) => {
    rx.clearRect(0, 0, w, h);

    // smoke (normal blending), then fire and sparks (additive)
    parts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vx *= .985; p.vy *= .985; p.life -= p.decay; p.r *= p.grow;
    });
    parts.forEach(p => {
      if (p.k !== 'smoke' || p.life <= 0) return;
      rx.fillStyle = `rgba(150,162,196,${p.life * .16})`;
      rx.beginPath(); rx.arc(p.x, p.y, p.r, 0, 6.28); rx.fill();
    });
    rx.globalCompositeOperation = 'lighter';
    parts.forEach(p => {
      if (p.k === 'smoke' || p.life <= 0) return;
      if (p.k === 'spark') {
        rx.fillStyle = `rgba(255,214,150,${p.life})`;
        rx.beginPath(); rx.arc(p.x, p.y, p.r, 0, 6.28); rx.fill();
        return;
      }
      const g = rx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      const c = p.life > .6 ? '255,214,120' : '255,110,50';
      g.addColorStop(0, `rgba(${c},${p.life * .55})`); g.addColorStop(1, `rgba(${c},0)`);
      rx.fillStyle = g; rx.beginPath(); rx.arc(p.x, p.y, p.r, 0, 6.28); rx.fill();
    });
    rx.globalCompositeOperation = 'source-over';
    while (parts.length && parts[0].life <= 0) parts.shift();

    rx.save();
    rx.translate(rocket.x, rocket.y + Math.sin(t * .004) * 1.5);
    rx.rotate(rocket.ang + Math.PI / 2);
    const sc = 1.25;
    rx.scale(sc * (1 - Math.abs(bank) * .1), sc * (1 + flame * .05));

    // soft halo + engine glow (additive)
    rx.globalCompositeOperation = 'lighter';
    let g = rx.createRadialGradient(0, 0, 4, 0, 0, 46);
    g.addColorStop(0, 'rgba(130,160,255,.16)'); g.addColorStop(1, 'rgba(130,160,255,0)');
    rx.fillStyle = g; rx.beginPath(); rx.arc(0, 0, 46, 0, 6.28); rx.fill();
    const gr = 16 + flame * 22;
    g = rx.createRadialGradient(0, 22, 0, 0, 22, gr);
    g.addColorStop(0, 'rgba(255,190,90,.55)'); g.addColorStop(1, 'rgba(255,120,40,0)');
    rx.fillStyle = g; rx.beginPath(); rx.arc(0, 22, gr, 0, 6.28); rx.fill();

    // layered flame
    const fl = Math.sin(t * .06) * 1.6 + Math.random() * 2.2;
    const L = 12 + flame * 36 + fl;
    const tear = (len, wid, y0) => {
      rx.beginPath(); rx.moveTo(-wid, y0);
      rx.bezierCurveTo(-wid * 1.1, y0 + len * .5, -wid * .3, y0 + len * .85, 0, y0 + len);
      rx.bezierCurveTo(wid * .3, y0 + len * .85, wid * 1.1, y0 + len * .5, wid, y0); rx.closePath();
    };
    g = rx.createLinearGradient(0, 20, 0, 20 + L);
    g.addColorStop(0, 'rgba(255,120,40,.95)'); g.addColorStop(1, 'rgba(255,60,20,0)');
    rx.fillStyle = g; tear(L, 6.5, 20); rx.fill();
    g = rx.createLinearGradient(0, 20, 0, 20 + L * .72);
    g.addColorStop(0, 'rgba(255,214,110,1)'); g.addColorStop(1, 'rgba(255,170,60,0)');
    rx.fillStyle = g; tear(L * .72, 4.3, 20); rx.fill();
    g = rx.createLinearGradient(0, 20, 0, 20 + L * .42);
    g.addColorStop(0, 'rgba(235,248,255,1)'); g.addColorStop(1, 'rgba(160,210,255,0)');
    rx.fillStyle = g; tear(L * .42, 2.2, 20); rx.fill();
    rx.globalCompositeOperation = 'source-over';

    // fins (behind body)
    const fin = (m) => {
      rx.save(); rx.scale(m, 1);
      const fg = rx.createLinearGradient(6, 0, 19, 0);
      fg.addColorStop(0, '#ff6b6f'); fg.addColorStop(1, '#a8242c');
      rx.fillStyle = fg;
      rx.beginPath(); rx.moveTo(6.5, -2);
      rx.bezierCurveTo(11, 6, 17, 14, 19, 25);
      rx.lineTo(8, 19); rx.lineTo(6.5, 15); rx.closePath(); rx.fill();
      rx.strokeStyle = 'rgba(255,255,255,.35)'; rx.lineWidth = .8;
      rx.beginPath(); rx.moveTo(7, -1); rx.bezierCurveTo(11, 6, 16, 13, 18, 23); rx.stroke();
      rx.restore();
    };
    fin(1); fin(-1);
    rx.fillStyle = '#8d1f27';
    rx.beginPath(); rx.moveTo(-1.6, 10); rx.lineTo(1.6, 10); rx.lineTo(2, 24); rx.lineTo(-2, 24); rx.closePath(); rx.fill();

    // engine nozzle
    g = rx.createLinearGradient(-7, 0, 7, 0);
    g.addColorStop(0, '#59627f'); g.addColorStop(.5, '#c4ccdf'); g.addColorStop(1, '#4a526c');
    rx.fillStyle = g;
    rx.beginPath(); rx.moveTo(-5, 15); rx.lineTo(5, 15); rx.lineTo(7.2, 21.5); rx.lineTo(-7.2, 21.5); rx.closePath(); rx.fill();
    rx.fillStyle = 'rgba(255,170,70,.9)'; rx.fillRect(-4.6, 20.2, 9.2, 1.3);

    // body
    const body = new Path2D();
    body.moveTo(0, -30);
    body.bezierCurveTo(9.5, -20, 10.5, -2, 8.4, 16);
    body.lineTo(-8.4, 16);
    body.bezierCurveTo(-10.5, -2, -9.5, -20, 0, -30); body.closePath();
    g = rx.createLinearGradient(-10, 0, 10, 0);
    g.addColorStop(0, '#9aa5c4'); g.addColorStop(.28, '#f2f5ff'); g.addColorStop(.5, '#ffffff');
    g.addColorStop(.78, '#c0c9e0'); g.addColorStop(1, '#818daf');
    rx.fillStyle = g; rx.fill(body);

    rx.save(); rx.clip(body);
    // nose cone
    g = rx.createLinearGradient(-10, 0, 10, 0);
    g.addColorStop(0, '#b3262f'); g.addColorStop(.3, '#ff6a70'); g.addColorStop(.6, '#e5484d'); g.addColorStop(1, '#8d1f27');
    rx.fillStyle = g;
    rx.beginPath(); rx.moveTo(-12, -32); rx.lineTo(12, -32); rx.lineTo(12, -15);
    rx.quadraticCurveTo(0, -11, -12, -15); rx.closePath(); rx.fill();
    // accent bands near the tail
    rx.fillStyle = '#e5484d'; rx.fillRect(-12, 8.5, 24, 2.6);
    rx.fillStyle = 'rgba(40,50,90,.18)'; rx.fillRect(-12, 5.6, 24, .8);
    // panel line
    rx.fillStyle = 'rgba(40,50,90,.16)'; rx.fillRect(-12, -8.4, 24, .7);
    // side shading + gloss
    g = rx.createLinearGradient(-10, 0, 10, 0);
    g.addColorStop(0, 'rgba(0,0,40,0)'); g.addColorStop(.6, 'rgba(0,0,40,0)'); g.addColorStop(1, 'rgba(0,0,40,.28)');
    rx.fillStyle = g; rx.fillRect(-12, -32, 24, 50);
    rx.fillStyle = 'rgba(255,255,255,.55)';
    rx.beginPath(); rx.ellipse(-4.6, -8, 1.1, 14, 0, 0, 6.28); rx.fill();
    rx.restore();
    rx.strokeStyle = 'rgba(30,40,80,.35)'; rx.lineWidth = .7; rx.stroke(body);

    // porthole
    g = rx.createLinearGradient(-6, -9, 6, 2);
    g.addColorStop(0, '#e6ebf7'); g.addColorStop(1, '#6f7a9b');
    rx.fillStyle = g; rx.beginPath(); rx.arc(0, -3, 5.8, 0, 6.28); rx.fill();
    g = rx.createRadialGradient(-1.2, -4.4, .5, 0, -3, 4.4);
    g.addColorStop(0, '#9aeaff'); g.addColorStop(.6, '#2f9ad8'); g.addColorStop(1, '#123f78');
    rx.fillStyle = g; rx.beginPath(); rx.arc(0, -3, 4.4, 0, 6.28); rx.fill();
    rx.fillStyle = 'rgba(255,255,255,.75)';
    rx.beginPath(); rx.ellipse(-1.5, -4.6, 1.5, .9, -.6, 0, 6.28); rx.fill();

    rx.restore();
  };

  const frame = t => {
    drawSky(t);

    // before the mouse moves, drift in a lazy circle so it's obvious it flies
    if (!moved) {
      mouse.x = w * .5 + Math.cos(t * .0008) * Math.min(w * .25, 220);
      mouse.y = h * .6 + Math.sin(t * .0008) * Math.min(h * .2, 140);
    }

    const dist = Math.hypot(mouse.x - rocket.x, mouse.y - rocket.y);
    const idle = performance.now() - lastMove;

    // start orbiting once the rocket has arrived and the cursor is resting
    if (moved && !orbit.on && idle > 250 && dist < 110) {
      orbit.on = true;
      orbit.theta = Math.atan2(rocket.y - mouse.y, rocket.x - mouse.x);
      orbit.r = Math.max(dist, 30);
      // keep spinning the way the rocket is already travelling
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
    rocket.vx += (tx0 - rocket.x) * k;
    rocket.vy += (ty0 - rocket.y) * k;
    rocket.vx *= orbit.on ? .82 : .9; rocket.vy *= orbit.on ? .82 : .9;
    rocket.x += rocket.vx; rocket.y += rocket.vy;

    const speed = Math.hypot(rocket.vx, rocket.vy);
    const thrust = Math.hypot(tx0 - rocket.x, ty0 - rocket.y) * k;

    // heading eases toward travel direction with a little overshoot, and the body banks into turns
    if (speed > .3) {
      let d = Math.atan2(rocket.vy, rocket.vx) - rocket.ang;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      rocket.angv += d * .05;
    }
    rocket.angv *= .8;
    rocket.ang += rocket.angv;
    rocket.bank += (Math.max(-1, Math.min(1, rocket.angv * 8)) - rocket.bank) * .12;

    // engine power follows acceleration and speed
    const f = Math.max(.14, Math.min(.16 + thrust / 2.4 + speed / 20, 1));

    const bx = Math.cos(rocket.ang), by = Math.sin(rocket.ang);
    const ex = rocket.x - bx * 27, ey = rocket.y - by * 27;
    const push = 1.4 + f * 3.2;
    const spawn = (k2, n, o) => { for (let i = 0; i < n; i++) parts.push({
      k: k2,
      x: ex + (Math.random() - .5) * o.j, y: ey + (Math.random() - .5) * o.j,
      vx: -bx * push * o.v + rocket.vx * .25 + (Math.random() - .5) * o.s,
      vy: -by * push * o.v + rocket.vy * .25 + (Math.random() - .5) * o.s,
      r: o.r[0] + Math.random() * o.r[1], life: 1, decay: o.d, grow: o.g
    }); };
    spawn('fire', 2, { j: 4, v: 1, s: .7, r: [3, 4 + f * 3], d: .06, g: .96 });
    if (f > .2) spawn('smoke', 1, { j: 5, v: .55, s: .9, r: [3, 3], d: .02, g: 1.03 });
    if (f > .45 && Math.random() < .55) spawn('spark', 1, { j: 3, v: 1.4, s: 2.4, r: [.6, .9], d: .05, g: 1 });
    if (parts.length > 260) parts.splice(0, parts.length - 260);

    drawRocket(f, rocket.bank, t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
