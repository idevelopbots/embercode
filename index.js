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

// ---------- Pink space background with a flying star that follows the mouse ----------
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

  mouse.x = rocket.x = w * .5;
  mouse.y = rocket.y = h * .75;
  // gentle auto-flight until the mouse moves for the first time
  let moved = false, lastMove = 0;
  // orbit state: when the star reaches a resting cursor it circles around it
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

  const frame = t => {
    drawSky(t);

    // before the mouse moves, drift in a lazy circle so it's obvious it flies
    if (!moved) {
      mouse.x = w * .5 + Math.cos(t * .0008) * Math.min(w * .25, 220);
      mouse.y = h * .6 + Math.sin(t * .0008) * Math.min(h * .2, 140);
    }

    const dist = Math.hypot(mouse.x - rocket.x, mouse.y - rocket.y);
    const idle = performance.now() - lastMove;

    // start orbiting once the star has arrived and the cursor is resting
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
    rocket.vx += (tx0 - rocket.x) * k;
    rocket.vy += (ty0 - rocket.y) * k;
    rocket.vx *= orbit.on ? .82 : .9; rocket.vy *= orbit.on ? .82 : .9;
    rocket.x += rocket.vx; rocket.y += rocket.vy;

    const speed = Math.hypot(rocket.vx, rocket.vy);
    const thrust = Math.hypot(tx0 - rocket.x, ty0 - rocket.y) * k;
    const f = Math.max(.14, Math.min(.16 + thrust / 2.4 + speed / 20, 1));

    // the star spins faster the faster it flies
    rocket.spin += .02 + speed * .012;

    // trail history (shorter when idle so it settles back into the star)
    trail.push({ x: rocket.x, y: rocket.y });
    const maxTrail = 18 + Math.min(speed * 3, 34) | 0;
    while (trail.length > maxTrail) trail.shift();

    // sparkles
    if (Math.random() < .35 + f * .5) parts.push({
      x: rocket.x + (Math.random() - .5) * 14, y: rocket.y + (Math.random() - .5) * 14,
      vx: -rocket.vx * .12 + (Math.random() - .5) * 1.2, vy: -rocket.vy * .12 + (Math.random() - .5) * 1.2,
      r: .6 + Math.random() * 1.2, life: 1, decay: .02 + Math.random() * .02, big: Math.random() < .35
    });
    if (parts.length > 160) parts.splice(0, parts.length - 160);

    drawStar(f, t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();

// ---------- An original blocky cosmic giant (3D, three.js) flying through the background ----------
(() => {
  if (!document.getElementById('bg')) return;
  const sc = document.createElement('script');
  sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  sc.onload = start;          // if it can't load, the page simply has no giant
  document.head.appendChild(sc);

  function start() {
    const THREE = window.THREE; if (!THREE) return;
    const cv = document.createElement('canvas');
    cv.id = 'giant';
    // z-index -1 and added after #bg, so it sits above the sky but behind all page content
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;opacity:.92';
    document.body.appendChild(cv);
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); }
    catch (e) { cv.remove(); return; }
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, .1, 400);

    const fit = () => {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
      renderer.setSize(innerWidth, innerHeight, false);
      camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    };
    fit(); addEventListener('resize', fit);

    // lights: soft plum ambient, pink key, cool rim
    scene.add(new THREE.AmbientLight(0x6a3a66, .9));
    const key = new THREE.DirectionalLight(0xff86d7, 1.3); key.position.set(-6, 8, 10); scene.add(key);
    const rim = new THREE.DirectionalLight(0x9ad0ff, .9); rim.position.set(8, -2, -6); scene.add(rim);

    // drifting stardust so the giant seems to glide through open space
    const N = 360, dpos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { dpos[i * 3] = (Math.random() - .5) * 130; dpos[i * 3 + 1] = (Math.random() - .5) * 60; dpos[i * 3 + 2] = -8 - Math.random() * 55; }
    const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    scene.add(new THREE.Points(dgeo, new THREE.PointsMaterial({ color: 0xffc2ee, size: .35, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false })));
    let dustDir = 1;

    // materials
    const pearl = new THREE.MeshStandardMaterial({ color: 0xf1e2ee, metalness: .55, roughness: .35 });
    const rose  = new THREE.MeshStandardMaterial({ color: 0xff86d7, metalness: .7, roughness: .3, emissive: 0x40102f });
    const dark  = new THREE.MeshStandardMaterial({ color: 0x2b1030, metalness: .4, roughness: .5 });
    const glowW = new THREE.MeshBasicMaterial({ color: 0xffe3f7 });
    const glowP = new THREE.MeshBasicMaterial({ color: 0xff86d7 });
    const capeM = new THREE.MeshStandardMaterial({ color: 0xb23aa0, emissive: 0x2a0630, roughness: .8, metalness: .1, side: THREE.DoubleSide, transparent: true, opacity: .92 });

    const add = (geo, mat, x, y, z, parent, sx = 1, sy = 1, sz = 1) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m;
    };

    // ---- the figure: blocky and brick-built, upright (head toward +y, front toward +z) ----
    const box = (w2, h2, d2, mat, x, y, z, parent) => add(new THREE.BoxGeometry(w2, h2, d2), mat, x, y, z, parent);
    const stud = (r, hh, mat, x, y, z, parent) => add(new THREE.CylinderGeometry(r, r, hh, 14), mat, x, y, z, parent);
    const fig = new THREE.Group();
    const hip = new THREE.Group(); fig.add(hip);
    box(2.3, .7, 1.25, dark, 0, 0, 0, hip);                                   // pelvis block

    const torso = new THREE.Group(); torso.position.y = .35; hip.add(torso);
    box(2.6, 2.6, 1.4, pearl, 0, 1.3, 0, torso);                              // torso block
    box(2.65, .3, 1.45, rose, 0, .15, 0, torso);                              // belt
    box(1.8, 1.3, .22, rose, 0, 1.5, .78, torso);                             // chest plate
    const core = box(.55, .55, .3, glowW, 0, 1.5, .98, torso); core.rotation.z = Math.PI / 4;   // glowing core
    const coreLight = new THREE.PointLight(0xff86d7, 2.4, 40); coreLight.position.set(0, 1.5, 2); torso.add(coreLight);

    // head: round brick with a stud on top
    const head = new THREE.Group(); head.position.y = 3.2; torso.add(head);
    add(new THREE.CylinderGeometry(.85, .85, 1.2, 20), pearl, 0, 0, 0, head);
    // original radiant crown: a fan of chunky blades on a band, with a floating gem
    const crown = new THREE.Group(); crown.position.y = .55; head.add(crown);
    add(new THREE.CylinderGeometry(.95, .95, .25, 16), rose, 0, 0, 0, crown);
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * .42, len = 1.1 + (i === 3 ? .7 : 0) - Math.abs(i - 3) * .08;
      const blade = box(.26, len, .22, i % 2 ? pearl : rose, Math.sin(a) * 1.0, Math.cos(a) * (.9 + len / 2) - .3, 0, crown);
      blade.rotation.z = -a;
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.4), glowW); gem.position.set(0, 2.9, 0); crown.add(gem);
    const eyeM = new THREE.MeshBasicMaterial({ color: 0xffd0f2 });                // glowing eyes
    [-1, 1].forEach(sd => box(.26, .32, .12, eyeM, sd * .3, .1, .83, head));
    const gc = document.createElement('canvas'); gc.width = gc.height = 64;
    const gx = gc.getContext('2d'), gg = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gg.addColorStop(0, 'rgba(255,230,248,1)'); gg.addColorStop(.35, 'rgba(255,134,215,.55)'); gg.addColorStop(1, 'rgba(255,134,215,0)');
    gx.fillStyle = gg; gx.fillRect(0, 0, 64, 64);
    const glowTex = new THREE.CanvasTexture(gc);
    const mkGlow = () => new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    const eyeGlows = [-1, 1].map(sd => { const sp = mkGlow(); sp.scale.set(1.5, 1.5, 1); sp.position.set(sd * .3, .1, 1.0); head.add(sp); return sp; });
    const eyeLight = new THREE.PointLight(0xff86d7, 1.6, 18); eyeLight.position.set(0, .1, 1.6); head.add(eyeLight);
    const coreGlow = mkGlow(); coreGlow.scale.set(3.6, 3.6, 1); coreGlow.position.set(0, 1.5, 1.1); torso.add(coreGlow);
    box(.55, .09, .08, glowP, 0, -.3, .8, head);                              // mouth

    // halo rings made of chunky facets
    const ringA = new THREE.MeshStandardMaterial({ color: 0xf1e2ee, metalness: .55, roughness: .35, flatShading: true });
    const ringB = new THREE.MeshStandardMaterial({ color: 0xff86d7, metalness: .7, roughness: .3, emissive: 0x40102f, flatShading: true });
    const rings = new THREE.Group(); head.add(rings);
    [[1.7, .09, 0, 0], [2.1, .08, 1.1, .4], [2.5, .07, .5, 1.2]].forEach(([R, r, rx, rz], i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R, r, 4, 12), i === 1 ? ringB : ringA);
      ring.rotation.set(Math.PI / 2 + rx * .4, 0, rz); ring.userData.sp = (i % 2 ? -1 : 1) * (.35 + i * .15);
      rings.add(ring);
    });

    // blocky arms and legs, each in two jointed pieces so they can flow
    const arms = [], fores = [], legs = [], shins = [];
    [-1, 1].forEach(sd => {
      const arm = new THREE.Group(); arm.position.set(sd * 1.75, 2.35, 0); arm.userData.sd = sd; torso.add(arm);
      box(.95, .9, .95, rose, 0, .1, 0, arm);                                 // shoulder cap
      stud(.3, .2, rose, 0, .65, 0, arm);
      box(.85, 1.7, .85, rose, 0, -.75, 0, arm);
      const fore = new THREE.Group(); fore.position.y = -1.6; arm.add(fore);
      box(.8, 1.6, .8, pearl, 0, -.8, 0, fore);
      add(new THREE.CylinderGeometry(.45, .45, .7, 14), dark, 0, -1.9, 0, fore);   // round hand
      arms.push(arm); fores.push(fore);

      const leg = new THREE.Group(); leg.position.set(sd * .6, -.3, 0); leg.userData.sd = sd; hip.add(leg);
      box(1.05, 1.7, 1.15, pearl, 0, -.85, 0, leg);
      const shin = new THREE.Group(); shin.position.y = -1.7; leg.add(shin);
      box(1.0, 1.6, 1.1, pearl, 0, -.8, 0, shin);
      box(1.15, .5, 1.6, rose, 0, -1.85, .2, shin);                           // foot block
      legs.push(leg); shins.push(shin);
    });

    // flowing nebula cape
    const capeGeo = new THREE.PlaneGeometry(4, 8, 14, 24); capeGeo.translate(0, -4, 0);
    const cape = new THREE.Mesh(capeGeo, capeM); cape.position.set(0, 2.5, -.85); torso.add(cape);
    const base = capeGeo.attributes.position.array.slice();

    fig.scale.setScalar(1.4);
    const body = new THREE.Group(); body.add(fig);
    const pivot = new THREE.Group(); pivot.add(body);
    const root = new THREE.Group(); root.add(pivot); scene.add(root);
    root.visible = false;

    // ---- flight: slow passes across the background, at varying depth ----
    const g = { active: false, wait: 1.5, p: 0, len: 1, dir: 1, x0: 0, x1: 0, y: 0, z: -30 };
    const newPass = () => {
      g.dir = Math.random() < .5 ? -1 : 1;
      g.z = -(26 + Math.random() * 10);
      const halfH = Math.tan(25 * Math.PI / 180) * -g.z, halfW = halfH * camera.aspect;
      g.x0 = -g.dir * (halfW + 12); g.x1 = g.dir * (halfW + 12);
      g.y = (Math.random() - .5) * halfH * .9;
      g.len = Math.abs(g.x1 - g.x0); g.p = 0; g.active = true; root.visible = true;
    };

    let last = 0;
    const loop = t => {
      const dt = Math.min((t - (last || t)) / 1000, .05); last = t;

      if (g.active) {
        g.p += (1.6 * dt) / g.len;                       // 1.6 world units per second: slow
        const p = Math.min(g.p, 1);
        root.position.set(g.x0 + (g.x1 - g.x0) * p, g.y + Math.sin(p * Math.PI * 2) * 1.8, g.z + Math.sin(p * Math.PI) * 4);
        if (g.p >= 1) { g.active = false; root.visible = false; g.wait = 3 + Math.random() * 6; }
      } else if ((g.wait -= dt) <= 0) newPass();

      // head points the way it flies; slow yaw and roll show off the 3D form
      body.rotation.z = -g.dir * Math.PI / 2 + Math.sin(t * .0007) * .05;
      pivot.rotation.y = Math.sin(t * .00035) * .65 + .15 * g.dir;
      pivot.rotation.x = Math.sin(t * .0005) * .25;
      rings.children.forEach(r => { r.rotation.z += r.userData.sp * dt; });
      const pu = 1 + Math.sin(t * .004) * .12;                       // eyes and core pulse
      eyeGlows.forEach(e => e.scale.set(1.5 * pu, 1.5 * pu, 1)); coreGlow.scale.set(3.6 * pu, 3.6 * pu, 1);
      gem.rotation.y += dt * .8; gem.position.y = 2.9 + Math.sin(t * .0015) * .12;
      if (g.active) dustDir = g.dir;
      for (let i = 0; i < N; i++) {                                  // stardust streams past, nearer = faster
        const z = dpos[i * 3 + 2];
        dpos[i * 3] -= dustDir * 2.5 * ((70 + z) / 60) * (g.active ? 1 : .3) * dt;
        if (dpos[i * 3] < -65) dpos[i * 3] = 65; else if (dpos[i * 3] > 65) dpos[i * 3] = -65;
      }
      dgeo.attributes.position.needsUpdate = true;

      // fluid motion: a slow wave runs down the body, each part following a beat behind the last
      const ph = t * .0016;
      hip.rotation.x = Math.sin(ph) * .1;
      torso.rotation.x = Math.sin(ph - .6) * .12; torso.rotation.z = Math.sin(ph * .7) * .06;
      head.rotation.x = Math.sin(ph - 1.2) * .15; head.rotation.y = Math.sin(ph * .6) * .25;
      arms.forEach((a, i) => {
        a.rotation.z = a.userData.sd * (.55 + Math.sin(ph * 1.1 + i) * .22);
        a.rotation.x = Math.sin(ph - .4 + i * .5) * .3;
        fores[i].rotation.x = .3 + Math.sin(ph - .9 + i * .5) * .45;
      });
      legs.forEach((l, i) => {
        l.rotation.x = Math.sin(ph - 1.6 + i * .6) * .28;
        l.rotation.z = l.userData.sd * .05;
        shins[i].rotation.x = .15 + Math.sin(ph - 2.2 + i * .6) * .35;
      });
      coreLight.intensity = 2.4 + Math.sin(t * .003) * .5;

      // cape ripples and trails behind
      const pos = capeGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1], k = -y / 8;
        pos.setX(i, x * (1 + k * .35));
        pos.setZ(i, Math.sin(y * .9 + t * .0025 + x * .5) * .55 * k - k * k * 1.2);
      }
      pos.needsUpdate = true; capeGeo.computeVertexNormals();

      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
})();
