// ---------- Logo / favicon (single source of truth) ----------
const LOGO = 'https://i.ibb.co/wZFnytrx/COASTLINE.png';
// Shown if the hosted logo ever fails to load (a pink star)
const FALLBACK = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#2a0b26"/>' +
  '<path d="M32 10l6.6 14.2 15.4 1.8-11.4 10.6 3 15.4L32 44.3 18.4 52l3-15.4L10 26l15.4-1.8z" fill="#ff86d7"/>' +
  '<path d="M32 18l3.6 7.8 8.4 1-6.2 5.8 1.6 8.4L32 37.6l-7.4 4.4 1.6-8.4-6.2-5.8 8.4-1z" fill="#fff0fa"/></svg>');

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

// ---------- Pink space background with a flying star that glides across the screen ----------
(() => {
  const c = document.getElementById('bg');
  if (!c) return;
  const ctx = c.getContext('2d');

  // second canvas so the star flies above page content
  const rc = document.createElement('canvas');
  rc.id = 'rocket';
  document.body.appendChild(rc);
  const rx = rc.getContext('2d');

  // reduced motion calms the sky only; the star always follows the mouse
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w, h, dpr, stars = [];

  const mouse = { x: 0, y: 0 };
  const rocket = { x: 0, y: 0, vx: 0, vy: 0, spin: 0 };
  const trail = [];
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

  // the star flies on its own; the background parallax gently tracks its position
  mouse.x = w * .5; mouse.y = h * .5;
  rocket.x = -100; rocket.y = h * .5;

  const glow = (x, y, r, rgb, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  // 5-point star path
  const starPath = (g, R, r, rot = 0) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rot - Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath();
  };

  // ---- click supernova (pink): flash, spikes, shockwave rings and flying debris ----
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
        g.addColorStop(0, `rgba(255,190,235,${ga})`); g.addColorStop(.5, `rgba(255,134,215,${ga * .4})`); g.addColorStop(1, 'rgba(214,87,180,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y, 75, 0, 6.28); ctx.fill();
      }

      // blinding core flash
      if (a < 22) {
        const f = 1 - a / 22, r = 12 + a * 2.4;
        g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r);
        g.addColorStop(0, `rgba(255,255,255,${f})`); g.addColorStop(.35, `rgba(255,200,240,${f * .6})`); g.addColorStop(1, 'rgba(255,134,215,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 6.28); ctx.fill();
      }

      // diffraction spikes
      if (a < 42) {
        const f = 1 - a / 42, len = 16 + a * 3.4;
        ctx.strokeStyle = `rgba(255,240,250,${f * .85})`; ctx.lineCap = 'round'; ctx.lineWidth = 1.8 * f + .4;
        for (let i = 0; i < 4; i++) {
          const an = n.rot + i * Math.PI / 4, L = i % 2 ? len * .5 : len;
          ctx.beginPath();
          ctx.moveTo(n.x - Math.cos(an) * L, n.y - Math.sin(an) * L);
          ctx.lineTo(n.x + Math.cos(an) * L, n.y + Math.sin(an) * L); ctx.stroke();
        }
      }

      // shockwave rings
      [[a, '255,190,235', 90], [a - 5, '255,134,215', 75]].forEach(([age, col, R]) => {
        if (age <= 0 || age > 60) return;
        const k = age / 60, r = R * (1 - (1 - k) * (1 - k));
        ctx.strokeStyle = `rgba(${col},${(1 - k) * .8})`; ctx.lineWidth = 3.2 * (1 - k) + .5;
        ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 6.28); ctx.stroke();
      });

      // debris
      n.ps.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vx *= .95; p.vy *= .95; p.life -= p.d;
        if (p.life <= 0) return;
        const col = p.life > .7 ? '255,255,255' : p.life > .4 ? '255,215,243' : p.life > .2 ? '255,160,222' : '214,87,180';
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
    lg.addColorStop(0, '#0b0309'); lg.addColorStop(.55, '#1d0819'); lg.addColorStop(1, '#3a0e33');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);

    const m = Math.max(w, h);
    glow(w * .2 + Math.sin(t * .00007) * 60, h * .25, m * .5, '255,134,215', .17);
    glow(w * .85 + Math.cos(t * .00006) * 60, h * .7, m * .55, '214,87,180', .16);
    glow(w * .55, h * .98, m * .45, '255,170,230', .14);

    const ox = mouse.x - w / 2, oy = mouse.y - h / 2;
    stars.forEach(s => {
      if (!calm) { s.x -= s.z * .08; if (s.x < -2) s.x = w + 2; }
      const x = s.x - ox * s.z * .02, y = s.y - oy * s.z * .02;
      const tw = calm ? .85 : .55 + .45 * Math.sin(t * .002 * s.s + s.p);
      ctx.globalAlpha = tw * (.35 + s.z * .65);
      ctx.fillStyle = s.z > .85 ? '#ffd3f1' : '#fff2fb';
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
      g.addColorStop(0, `rgba(255,230,247,${Math.max(s.life, 0)})`); g.addColorStop(1, 'rgba(255,134,215,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 9, s.y - s.vy * 9); ctx.stroke();
    });
    while (shooters.length && shooters[0].life <= 0) shooters.shift();

    // occasional big meteors with pink tails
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
      g.addColorStop(0, 'rgba(255,170,230,.55)'); g.addColorStop(.4, 'rgba(255,100,200,.18)'); g.addColorStop(1, 'rgba(214,60,170,0)');
      ctx.fillStyle = g;
      const nx = -uy * m.r * 1.5, ny = ux * m.r * 1.5;
      ctx.beginPath(); ctx.moveTo(m.x + nx, m.y + ny); ctx.lineTo(tx, ty); ctx.lineTo(m.x - nx, m.y - ny); ctx.closePath(); ctx.fill();
      g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, 'rgba(255,245,252,.95)'); g.addColorStop(1, 'rgba(255,170,230,0)');
      ctx.strokeStyle = g; ctx.lineWidth = m.r * .7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - ux * m.tail * .7, m.y - uy * m.tail * .7); ctx.stroke();
      // head glow
      g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 5);
      g.addColorStop(0, 'rgba(255,225,245,.85)'); g.addColorStop(.4, 'rgba(255,134,215,.3)'); g.addColorStop(1, 'rgba(255,100,200,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 5, 0, 6.28); ctx.fill();
      // core (slightly irregular)
      ctx.fillStyle = '#fff0fa'; ctx.beginPath();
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
      ctx.fillStyle = `rgba(255,160,225,${Math.max(e.life, 0) * .8})`;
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

  // ---- the flying star: tapered glowing trail, sparkles, spinning gradient star ----
  const drawStar = (power, t) => {
    rx.clearRect(0, 0, w, h);
    rx.globalCompositeOperation = 'lighter';
    rx.lineCap = 'round'; rx.lineJoin = 'round';

    // trail: wide soft glow pass, then a bright thin core pass
    const n = trail.length;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 1; i < n; i++) {
        const k = i / n, a = trail[i - 1], b = trail[i];
        const wd = pass ? 1 + k * 4 * (.6 + power * .6) : 3 + k * 16 * (.6 + power * .6);
        rx.strokeStyle = pass
          ? `rgba(255,${200 + k * 55 | 0},${240 + k * 15 | 0},${k * .85})`
          : `rgba(255,${100 + k * 60 | 0},${200 + k * 20 | 0},${k * .28})`;
        rx.lineWidth = wd;
        rx.beginPath(); rx.moveTo(a.x, a.y); rx.lineTo(b.x, b.y); rx.stroke();
      }
    }

    // sparkles shed from the star
    parts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vx *= .97; p.vy *= .97; p.life -= p.decay;
      if (p.life <= 0) return;
      const g = rx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3);
      g.addColorStop(0, `rgba(255,235,250,${p.life})`); g.addColorStop(1, 'rgba(255,134,215,0)');
      rx.fillStyle = g; rx.beginPath(); rx.arc(p.x, p.y, p.r * 3, 0, 6.28); rx.fill();
      if (p.big) {
        rx.strokeStyle = `rgba(255,245,252,${p.life * .9})`; rx.lineWidth = .9;
        const L = p.r * 5 * p.life;
        rx.beginPath(); rx.moveTo(p.x - L, p.y); rx.lineTo(p.x + L, p.y); rx.moveTo(p.x, p.y - L); rx.lineTo(p.x, p.y + L); rx.stroke();
      }
    });
    while (parts.length && parts[0].life <= 0) parts.shift();

    rx.save();
    rx.translate(rocket.x, rocket.y + Math.sin(t * .004) * 1.5);
    const pulse = 1 + Math.sin(t * .008) * .04 + power * .08;
    rx.scale(1.25 * pulse, 1.25 * pulse);

    // halo
    let g = rx.createRadialGradient(0, 0, 4, 0, 0, 54);
    g.addColorStop(0, 'rgba(255,134,215,.45)'); g.addColorStop(1, 'rgba(255,134,215,0)');
    rx.fillStyle = g; rx.beginPath(); rx.arc(0, 0, 54, 0, 6.28); rx.fill();
    rx.globalCompositeOperation = 'source-over';

    rx.rotate(rocket.spin);
    // star body (rounded via thick same-colour stroke)
    g = rx.createLinearGradient(-20, -20, 20, 20);
    g.addColorStop(0, '#fff0fa'); g.addColorStop(.45, '#ff86d7'); g.addColorStop(1, '#d44fb0');
    rx.fillStyle = g; rx.strokeStyle = '#ff86d7'; rx.lineWidth = 4;
    starPath(rx, 19, 8.6); rx.fill(); rx.stroke();
    // inner highlight
    g = rx.createLinearGradient(-10, -12, 10, 10);
    g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,190,235,.35)');
    rx.fillStyle = g; rx.strokeStyle = 'rgba(255,225,245,.6)'; rx.lineWidth = 1.5;
    starPath(rx, 11, 5); rx.fill(); rx.stroke();
    // bright core
    rx.fillStyle = '#fff'; rx.beginPath(); rx.arc(0, 0, 2.6, 0, 6.28); rx.fill();

    rx.restore();
  };

  // ---- autonomous slow flight across the screen ----
  const SPEED = 1.4;            // pixels per 60fps frame (lower = slower)
  const flight = { active: false, wait: 60, p: 0, len: 1, x0: 0, y0: 0, x1: 0, y1: 0, amp: 0, waves: 1, ph: 0 };

  const newFlight = () => {
    const ltr = Math.random() < .5, pad = 90;
    flight.x0 = ltr ? -pad : w + pad;
    flight.x1 = ltr ? w + pad : -pad;
    flight.y0 = h * (.15 + Math.random() * .7);
    flight.y1 = h * (.15 + Math.random() * .7);
    flight.amp = h * (.03 + Math.random() * .07);
    flight.waves = 1 + Math.random() * 1.5;
    flight.ph = Math.random() * 6.28;
    flight.len = Math.hypot(flight.x1 - flight.x0, flight.y1 - flight.y0);
    flight.p = 0; flight.active = true;
  };
  const flightPos = p => ({
    x: flight.x0 + (flight.x1 - flight.x0) * p,
    y: flight.y0 + (flight.y1 - flight.y0) * p + Math.sin(p * Math.PI * 2 * flight.waves + flight.ph) * flight.amp * Math.sin(p * Math.PI)
  });

  let last = 0;
  const frame = t => {
    const dt = Math.min(t - (last || t), 50) / 16.667; last = t;
    drawSky(t);

    let f = .3;
    if (flight.active) {
      flight.p += (SPEED * dt) / flight.len;
      const pos = flightPos(Math.min(flight.p, 1));
      rocket.vx = (pos.x - rocket.x) / Math.max(dt, .01);
      rocket.vy = (pos.y - rocket.y) / Math.max(dt, .01);
      rocket.x = pos.x; rocket.y = pos.y;
      trail.push({ x: rocket.x, y: rocket.y });
      if (flight.p >= 1) { flight.active = false; flight.wait = 120 + Math.random() * 360; }
      rocket.spin += .03 * dt;

      // sparkles
      if (Math.random() < .3 * dt) parts.push({
        x: rocket.x + (Math.random() - .5) * 14, y: rocket.y + (Math.random() - .5) * 14,
        vx: -rocket.vx * .12 + (Math.random() - .5) * .8, vy: -rocket.vy * .12 + (Math.random() - .5) * .8,
        r: .6 + Math.random() * 1.2, life: 1, decay: .012 + Math.random() * .012, big: Math.random() < .35
      });
      if (parts.length > 160) parts.splice(0, parts.length - 160);
    } else {
      // between flights: trail fades away, then a new pass begins
      rocket.vx = rocket.vy = 0;
      if (trail.length) trail.shift();
      if ((flight.wait -= dt) <= 0) newFlight();
    }
    while (trail.length > 110) trail.shift();

    // background parallax follows the star
    mouse.x = rocket.x; mouse.y = rocket.y;

    drawStar(f, t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
