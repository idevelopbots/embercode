// ==========================================
// COMBINED JULES / COASTLINE EXPERIENCE SCRIPT
// ==========================================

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

// ---------- Pink space background with a flying star that follows the mouse ----------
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
  let moved = false, lastMove = 0;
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

  const starPath = (g, R, r, rot = 0) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rot - Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath();
  };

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

      const ga = Math.max(0, 1 - T) * .35;
      if (ga > 0) {
        g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 75);
        g.addColorStop(0, `rgba(255,190,235,${ga})`); g.addColorStop(.5, `rgba(255,134,215,${ga * .4})`); g.addColorStop(1, 'rgba(214,87,180,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y, 75, 0, 6.28); ctx.fill();
      }

      if (a < 22) {
        const f = 1 - a / 22, r = 12 + a * 2.4;
        g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r);
        g.addColorStop(0, `rgba(255,255,255,${f})`); g.addColorStop(.35, `rgba(255,200,240,${f * .6})`); g.addColorStop(1, 'rgba(255,134,215,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 6.28); ctx.fill();
      }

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

      [[a, '255,190,235', 90], [a - 5, '255,134,215', 75]].forEach(([age, col, R]) => {
        if (age <= 0 || age > 60) return;
        const k = age / 60, r = R * (1 - (1 - k) * (1 - k));
        ctx.strokeStyle = `rgba(${col},${(1 - k) * .8})`; ctx.lineWidth = 3.2 * (1 - k) + .5;
        ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 6.28); ctx.stroke();
      });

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
      let g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, 'rgba(255,170,230,.55)'); g.addColorStop(.4, 'rgba(255,100,200,.18)'); g.addColorStop(1, 'rgba(214,60,170,0)');
      ctx.fillStyle = g;
      const nx = -uy * m.r * 1.5, ny = ux * m.r * 1.5;
      ctx.beginPath(); ctx.moveTo(m.x + nx, m.y + ny); ctx.lineTo(tx, ty); ctx.lineTo(m.x - nx, m.y - ny); ctx.closePath(); ctx.fill();
      g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, 'rgba(255,245,252,.95)'); g.addColorStop(1, 'rgba(255,170,230,0)');
      ctx.strokeStyle = g; ctx.lineWidth = m.r * .7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - ux * m.tail * .7, m.y - uy * m.tail * .7); ctx.stroke();
      g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 5);
      g.addColorStop(0, 'rgba(255,225,245,.85)'); g.addColorStop(.4, 'rgba(255,134,215,.3)'); g.addColorStop(1, 'rgba(255,100,200,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 5, 0, 6.28); ctx.fill();
      ctx.fillStyle = '#fff0fa'; ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const an = m.rot + i * .8976, rr = m.r * (.85 + .3 * Math.sin(i * 2.3 + m.rot));
        i ? ctx.lineTo(m.x + Math.cos(an) * rr, m.y + Math.sin(an) * rr) : ctx.moveTo(m.x + Math.cos(an) * rr, m.y + Math.sin(an) * rr);
      }
      ctx.closePath(); ctx.fill();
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

  const drawStar = (power, t) => {
    rx.clearRect(0, 0, w, h);
    rx.globalCompositeOperation = 'lighter';
    rx.lineCap = 'round'; rx.lineJoin = 'round';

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

    let g = rx.createRadialGradient(0, 0, 4, 0, 0, 54);
    g.addColorStop(0, 'rgba(255,134,215,.45)'); g.addColorStop(1, 'rgba(255,134,215,0)');
    rx.fillStyle = g; rx.beginPath(); rx.arc(0, 0, 54, 0, 6.28); rx.fill();
    rx.globalCompositeOperation = 'source-over';

    rx.rotate(rocket.spin);
    g = rx.createLinearGradient(-20, -20, 20, 20);
    g.addColorStop(0, '#fff0fa'); g.addColorStop(.45, '#ff86d7'); g.addColorStop(1, '#d44fb0');
    rx.fillStyle = g; rx.strokeStyle = '#ff86d7'; rx.lineWidth = 4;
    starPath(rx, 19, 8.6); rx.fill(); rx.stroke();
    g = rx.createLinearGradient(-10, -12, 10, 10);
    g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,190,235,.35)');
    rx.fillStyle = g; rx.strokeStyle = 'rgba(255,225,245,.6)'; rx.lineWidth = 1.5;
    starPath(rx, 11, 5); rx.fill(); rx.stroke();
    rx.fillStyle = '#fff'; rx.beginPath(); rx.arc(0, 0, 2.6, 0, 6.28); rx.fill();

    rx.restore();
  };

  const frame = t => {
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
    rocket.vx += (tx0 - rocket.x) * k;
    rocket.vy += (ty0 - rocket.y) * k;
    rocket.vx *= orbit.on ? .82 : .9; rocket.vy *= orbit.on ? .82 : .9;
    rocket.x += rocket.vx; rocket.y += rocket.vy;

    const speed = Math.hypot(rocket.vx, rocket.vy);
    const thrust = Math.hypot(tx0 - rocket.x, ty0 - rocket.y) * k;
    const f = Math.max(.14, Math.min(.16 + thrust / 2.4 + speed / 20, 1));

    rocket.spin += .02 + speed * .012;

    trail.push({ x: rocket.x, y: rocket.y });
    const maxTrail = 18 + Math.min(speed * 3, 34) | 0;
    while (trail.length > maxTrail) trail.shift();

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

// ---------- Galactus-style True Flying Cosmic Giant (3D, Three.js) ----------
(() => {
  if (!document.getElementById('bg')) return;
  const sc = document.createElement('script');
  sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  sc.onload = start;
  document.head.appendChild(sc);

  function start() {
    const THREE = window.THREE; if (!THREE) return;
    const cv = document.createElement('canvas');
    cv.id = 'giant';
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;opacity:.95';
    document.body.appendChild(cv);
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); }
    catch (e) { cv.remove(); return; }
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, .1, 500);

    const fit = () => {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
      renderer.setSize(innerWidth, innerHeight, false);
      camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    };
    fit(); addEventListener('resize', fit);

    // Lights
    scene.add(new THREE.AmbientLight(0x6a3a66, 1.0));
    const key = new THREE.DirectionalLight(0xff86d7, 1.5); key.position.set(-10, 12, 15); scene.add(key);
    const rim = new THREE.DirectionalLight(0x9ad0ff, 1.2); rim.position.set(10, -5, -10); scene.add(rim);

    // Starfield stardust stream
    const N = 400, dpos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      dpos[i * 3] = (Math.random() - .5) * 160;
      dpos[i * 3 + 1] = (Math.random() - .5) * 80;
      dpos[i * 3 + 2] = -10 - Math.random() * 70;
    }
    const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    scene.add(new THREE.Points(dgeo, new THREE.PointsMaterial({ color: 0xffc2ee, size: .4, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })));
    let dustDir = 1;

    // Materials
    const pearl = new THREE.MeshStandardMaterial({ color: 0xf1e2ee, metalness: .6, roughness: .3 });
    const rose  = new THREE.MeshStandardMaterial({ color: 0xff86d7, metalness: .75, roughness: .25, emissive: 0x40102f });
    const dark  = new THREE.MeshStandardMaterial({ color: 0x2b1030, metalness: .4, roughness: .5 });
    const glowW = new THREE.MeshBasicMaterial({ color: 0xffe3f7 });
    const glowP = new THREE.MeshBasicMaterial({ color: 0xff86d7 });
    const capeM = new THREE.MeshStandardMaterial({ color: 0xb23aa0, emissive: 0x2a0630, roughness: .8, metalness: .1, side: THREE.DoubleSide, transparent: true, opacity: .94 });

    const add = (geo, mat, x, y, z, parent, sx = 1, sy = 1, sz = 1) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m;
    };
    const box = (w2, h2, d2, mat, x, y, z, parent) => add(new THREE.BoxGeometry(w2, h2, d2), mat, x, y, z, parent);
    const stud = (r, hh, mat, x, y, z, parent) => add(new THREE.CylinderGeometry(r, r, hh, 14), mat, x, y, z, parent);

    // ---------- Logo texture with fallback ----------
    const LOGO_URL = 'https://i.ibb.co/wZFnytrx/COASTLINE.png';
    const LOGO_SIZE = 1.7;
    const logoTex = new THREE.TextureLoader().setCrossOrigin('anonymous').load(LOGO_URL, undefined, undefined, () => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d'); g.fillStyle = '#ff86d7'; g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 26 : 58;
        const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath(); g.fill();
      logoTex.image = c; logoTex.needsUpdate = true;
    });

    // Build Giant Rig
    const fig = new THREE.Group();
    const hip = new THREE.Group(); fig.add(hip);
    box(2.3, .7, 1.25, dark, 0, 0, 0, hip);

    const torso = new THREE.Group(); torso.position.y = .35; hip.add(torso);
    box(2.6, 2.6, 1.4, pearl, 0, 1.3, 0, torso);
    box(2.65, .3, 1.45, rose, 0, .15, 0, torso);
    box(1.8, 1.3, .22, rose, 0, 1.5, .78, torso);

    const logo = new THREE.Mesh(
      new THREE.PlaneGeometry(LOGO_SIZE, LOGO_SIZE),
      new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, depthWrite: false })
    );
    logo.position.set(0, 1.5, .95); logo.renderOrder = 2; torso.add(logo);

    const coreLight = new THREE.PointLight(0xff86d7, 2.8, 45); coreLight.position.set(0, 1.5, 2); torso.add(coreLight);

    // Head & Crown
    const head = new THREE.Group(); head.position.y = 3.2; torso.add(head);
    add(new THREE.CylinderGeometry(.85, .85, 1.2, 20), pearl, 0, 0, 0, head);
    const crown = new THREE.Group(); crown.position.y = .55; head.add(crown);
    add(new THREE.CylinderGeometry(.95, .95, .25, 16), rose, 0, 0, 0, crown);
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * .42, len = 1.1 + (i === 3 ? .7 : 0) - Math.abs(i - 3) * .08;
      const blade = box(.26, len, .22, i % 2 ? pearl : rose, Math.sin(a) * 1.0, Math.cos(a) * (.9 + len / 2) - .3, 0, crown);
      blade.rotation.z = -a;
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.4), glowW); gem.position.set(0, 2.9, 0); crown.add(gem);
    const eyeM = new THREE.MeshBasicMaterial({ color: 0xffd0f2 });
    [-1, 1].forEach(sd => box(.26, .32, .12, eyeM, sd * .3, .1, .83, head));

    const gc = document.createElement('canvas'); gc.width = gc.height = 64;
    const gx = gc.getContext('2d'), gg = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gg.addColorStop(0, 'rgba(255,230,248,1)'); gg.addColorStop(.35, 'rgba(255,134,215,.55)'); gg.addColorStop(1, 'rgba(255,134,215,0)');
    gx.fillStyle = gg; gx.fillRect(0, 0, 64, 64);
    const glowTex = new THREE.CanvasTexture(gc);
    const mkGlow = () => new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    const eyeGlows = [-1, 1].map(sd => { const sp = mkGlow(); sp.scale.set(1.5, 1.5, 1); sp.position.set(sd * .3, .1, 1.0); head.add(sp); return sp; });
    const eyeLight = new THREE.PointLight(0xff86d7, 1.8, 20); eyeLight.position.set(0, .1, 1.6); head.add(eyeLight);
    const coreGlow = mkGlow(); coreGlow.scale.set(3.8, 3.8, 1); coreGlow.position.set(0, 1.5, .9); torso.add(coreGlow);
    box(.55, .09, .08, glowP, 0, -.3, .8, head);

    // Rings
    const ringA = new THREE.MeshStandardMaterial({ color: 0xf1e2ee, metalness: .55, roughness: .35, flatShading: true });
    const ringB = new THREE.MeshStandardMaterial({ color: 0xff86d7, metalness: .7, roughness: .3, emissive: 0x40102f, flatShading: true });
    const rings = new THREE.Group(); head.add(rings);
    [[1.7, .09, 0, 0], [2.1, .08, 1.1, .4], [2.5, .07, .5, 1.2]].forEach(([R, r, rx, rz], i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R, r, 4, 12), i === 1 ? ringB : ringA);
      ring.rotation.set(Math.PI / 2 + rx * .4, 0, rz); ring.userData.sp = (i % 2 ? -1 : 1) * (.35 + i * .15);
      rings.add(ring);
    });

    // Limbs
    const arms = [], fores = [], legs = [], shins = [];
    [-1, 1].forEach(sd => {
      const arm = new THREE.Group(); arm.position.set(sd * 1.75, 2.35, 0); arm.userData.sd = sd; torso.add(arm);
      box(.95, .9, .95, rose, 0, .1, 0, arm);
      stud(.3, .2, rose, 0, .65, 0, arm);
      box(.85, 1.7, .85, rose, 0, -.75, 0, arm);
      const fore = new THREE.Group(); fore.position.y = -1.6; arm.add(fore);
      box(.8, 1.6, .8, pearl, 0, -.8, 0, fore);
      add(new THREE.CylinderGeometry(.45, .45, .7, 14), dark, 0, -1.9, 0, fore);
      arms.push(arm); fores.push(fore);

      const leg = new THREE.Group(); leg.position.set(sd * .6, -.3, 0); leg.userData.sd = sd; hip.add(leg);
      box(1.05, 1.7, 1.15, pearl, 0, -.85, 0, leg);
      const shin = new THREE.Group(); shin.position.y = -1.7; leg.add(shin);
      box(1.0, 1.6, 1.1, pearl, 0, -.8, 0, shin);
      box(1.15, .5, 1.6, rose, 0, -1.85, .2, shin);
      legs.push(leg); shins.push(shin);
    });

    // Cape
    const capeGeo = new THREE.PlaneGeometry(4, 9, 14, 24); capeGeo.translate(0, -4.5, 0);
    const cape = new THREE.Mesh(capeGeo, capeM); cape.position.set(0, 2.5, -.85); torso.add(cape);
    const base = capeGeo.attributes.position.array.slice();

    fig.scale.setScalar(1.4);
    const body = new THREE.Group(); body.add(fig);
    const pivot = new THREE.Group(); pivot.add(body);
    const root = new THREE.Group(); root.add(pivot); scene.add(root);
    root.visible = false;

    const mats = [];
    fig.traverse(o => {
      if (o.material && !mats.includes(o.material)) { mats.push(o.material); o.material.userData.base = o.material.opacity; }
    });
    const applyVis = v => mats.forEach(m => { m.transparent = v < 1 || m.userData.base < 1; m.opacity = m.userData.base * v; });

    const life = { mode: 'normal', t: 0, vis: 1 };
    const flight = { active: false, wait: 2, p: 0, len: 1, dir: 1, x0: 0, x1: 0, y0: 0, y1: 0, z: -35 };
    
    const triggerFlight = (inView) => {
      flight.dir = Math.random() < .5 ? -1 : 1;
      flight.z = -(30 + Math.random() * 15);
      const halfH = Math.tan(25 * Math.PI / 180) * -flight.z, halfW = halfH * camera.aspect;
      flight.x0 = inView ? -flight.dir * halfW * .45 : -flight.dir * (halfW + 16);
      flight.x1 = flight.dir * (halfW + 16);
      flight.y0 = (Math.random() - .5) * halfH * .7;
      flight.y1 = flight.y0 + (Math.random() - .5) * halfH * .4;
      flight.len = Math.hypot(flight.x1 - flight.x0, flight.y1 - flight.y0);
      flight.p = 0; flight.active = true; root.visible = true;
    };

    const shards = [], flashes = [];
    const shatter = () => {
      logo.updateWorldMatrix(true, false);
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
      logo.matrixWorld.decompose(p, q, s);
      const ws = s.x, G = 6, S = LOGO_SIZE;

      for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
        const g = new THREE.PlaneGeometry(S / G, S / G);
        const uv = g.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + uv.getX(k)) / G, (j + uv.getY(k)) / G);
        const m = new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
        const mesh = new THREE.Mesh(g, m);
        const off = new THREE.Vector3(((i + .5) / G - .5) * S, ((j + .5) / G - .5) * S, 0);
        const dir = off.clone().normalize().applyQuaternion(q);
        mesh.position.copy(off).multiplyScalar(ws).applyQuaternion(q).add(p);
        mesh.quaternion.copy(q); mesh.scale.setScalar(ws); mesh.renderOrder = 3;
        scene.add(mesh);
        shards.push({
          mesh, age: 0, life: 4.5 + Math.random() * 1.5,
          v: dir.multiplyScalar(1.5 + Math.random() * 3.5).add(new THREE.Vector3((Math.random() - .5) * 2, (Math.random() - .5) * 2, Math.random() * 3)),
          w: new THREE.Vector3((Math.random() - .5) * 3, (Math.random() - .5) * 3, (Math.random() - .5) * 3)
        });
      }

      const sp = mkGlow(); sp.position.copy(p); sp.scale.set(6, 6, 1); scene.add(sp);
      flashes.push({ sp, age: 0 });

      logo.visible = false;
      life.mode = 'dying'; life.vis = 1;
    };

    const updateShards = dt => {
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i]; s.age += dt;
        const a = s.age / s.life;
        s.mesh.position.addScaledVector(s.v, dt);
        s.v.multiplyScalar(1 - .5 * dt);
        s.mesh.rotateX(s.w.x * dt); s.mesh.rotateY(s.w.y * dt); s.mesh.rotateZ(s.w.z * dt);
        s.mesh.material.opacity = a < .25 ? 1 : Math.max(0, 1 - (a - .25) / .75);
        if (a >= 1) { scene.remove(s.mesh); s.mesh.geometry.dispose(); s.mesh.material.dispose(); shards.splice(i, 1); }
      }
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i]; f.age += dt;
        const k = f.age / 1.2;
        f.sp.scale.set(6 + f.age * 12, 6 + f.age * 12, 1);
        f.sp.material.opacity = Math.max(0, 1 - k);
        if (k >= 1) { scene.remove(f.sp); f.sp.material.dispose(); flashes.splice(i, 1); }
      }
    };

    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    addEventListener('pointerdown', e => {
      if (life.mode !== 'normal' || !root.visible || !logo.visible) return;
      ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (ray.intersectObject(logo).length) shatter();
    });

    let last = 0;
    const loop = t => {
      const dt = Math.min((t - (last || t)) / 1000, .05); last = t;

      let sMul = 1, speedMul = 1;
      if (life.mode === 'dying') {
        life.vis -= dt / 2;
        if (life.vis <= 0) { life.vis = 0; life.mode = 'gap'; life.t = 0; flight.active = false; root.visible = false; }
      } else if (life.mode === 'gap') {
        life.t += dt;
        if (life.t > 1.8) { life.mode = 'spawning'; life.vis = 0; logo.visible = true; triggerFlight(true); }
      } else if (life.mode === 'spawning') {
        life.vis = Math.min(1, life.vis + dt / 4.5);
        const e = life.vis; sMul = .35 + .65 * (e * e * (3 - 2 * e));
        speedMul = .5;
        if (life.vis >= 1) life.mode = 'normal';
      }
      applyVis(life.vis);
      fig.scale.setScalar(1.4 * sMul);

      if (life.mode !== 'gap') {
        if (flight.active) {
          flight.p += (1.8 * speedMul * dt) / flight.len;
          const p = Math.min(flight.p, 1);
          const curX = flight.x0 + (flight.x1 - flight.x0) * p;
          const curY = flight.y0 + (flight.y1 - flight.y0) * p + Math.sin(p * Math.PI) * 3;
          root.position.set(curX, curY, flight.z);
          if (flight.p >= 1) { flight.active = false; root.visible = false; flight.wait = 4 + Math.random() * 6; }
        } else if (life.mode === 'normal' && (flight.wait -= dt) <= 0) triggerFlight();
      }

      const rollAngle = -flight.dir * (Math.PI / 2 - 0.2);
      body.rotation.z = rollAngle + Math.sin(t * .001) * .04;
      pivot.rotation.y = Math.sin(t * .0004) * .3 + flight.dir * .1;
      pivot.rotation.x = Math.cos(t * .0005) * .15;
      logo.rotation.z = -body.rotation.z;

      rings.children.forEach(r => { r.rotation.z += r.userData.sp * dt; });
      const pu = 1 + Math.sin(t * .005) * .15;
      eyeGlows.forEach(e => e.scale.set(1.5 * pu, 1.5 * pu, 1));
      coreGlow.scale.set(3.8 * pu, 3.8 * pu, 1);
      gem.rotation.y += dt; gem.position.y = 2.9 + Math.sin(t * .002) * .15;

      if (flight.active) dustDir = flight.dir;
      for (let i = 0; i < N; i++) {
        dpos[i * 3] -= dustDir * 3.2 * ((70 + dpos[i * 3 + 2]) / 60) * (flight.active ? 1 : .35) * dt;
        if (dpos[i * 3] < -75) dpos[i * 3] = 75; else if (dpos[i * 3] > 75) dpos[i * 3] = -75;
      }
      dgeo.attributes.position.needsUpdate = true;

      const ph = t * .002;
      hip.rotation.x = Math.sin(ph) * .08;
      torso.rotation.x = Math.sin(ph - .5) * .1;
      head.rotation.y = Math.sin(ph * .5) * .2;
      arms.forEach((a, i) => {
        a.rotation.z = a.userData.sd * (.3 + Math.sin(ph + i) * .15);
        a.rotation.x = -1.2 + Math.sin(ph * .8 + i) * .1;
        fores[i].rotation.x = .4 + Math.sin(ph - .5) * .2;
      });
      legs.forEach((l, i) => {
        l.rotation.x = .2 + Math.sin(ph * .7 + i) * .1;
        shins[i].rotation.x = .3;
      });

      coreLight.intensity = (2.8 + Math.sin(t * .004) * .6) * life.vis;
      eyeLight.intensity = 1.8 * life.vis;

      const pos = capeGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1], k = -y / 9;
        pos.setX(i, x * (1 + k * .4));
        pos.setZ(i, -k * 2.5 + Math.sin(y * 1.2 + t * .003 + x * .6) * .7 * k);
      }
      pos.needsUpdate = true; capeGeo.computeVertexNormals();

      updateShards(dt);
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
})();
