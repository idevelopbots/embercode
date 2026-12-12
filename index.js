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

// ---------- Page fade-in and navigation ----------
const showPage = () => {
  document.body.classList.remove('leaving');
  document.body.classList.add('ready');
};

function initNav() {
  fixAssets();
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
  const rocket = { x: 0, y: 0, vx: 0, vy: 0, ang: -Math.PI / 2 };
  const parts = [];
  const shooters = [];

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
  };

  const drawRocket = flame => {
    rx.clearRect(0, 0, w, h);

    parts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.life -= .035; p.r *= .97;
      rx.globalAlpha = Math.max(p.life, 0) * .8;
      rx.fillStyle = p.life > .55 ? '#ffd166' : p.life > .3 ? '#ff7a3d' : '#8a93b5';
      rx.beginPath(); rx.arc(p.x, p.y, Math.max(p.r, .1), 0, 6.28); rx.fill();
    });
    rx.globalAlpha = 1;
    while (parts.length && parts[0].life <= 0) parts.shift();

    rx.save();
    rx.translate(rocket.x, rocket.y);
    rx.rotate(rocket.ang + Math.PI / 2);
    rx.scale(1.15, 1.15);

    const len = 10 + flame * 26 + Math.random() * 5;
    const fg = rx.createLinearGradient(0, 16, 0, 16 + len);
    fg.addColorStop(0, '#fff7d6'); fg.addColorStop(.35, '#ffb347'); fg.addColorStop(1, 'rgba(255,90,40,0)');
    rx.fillStyle = fg;
    rx.beginPath(); rx.moveTo(-5, 16); rx.quadraticCurveTo(0, 16 + len * 1.1, 5, 16); rx.closePath(); rx.fill();

    rx.fillStyle = '#e5484d';
    rx.beginPath(); rx.moveTo(-7, 4); rx.lineTo(-16, 20); rx.lineTo(-7, 15); rx.closePath(); rx.fill();
    rx.beginPath(); rx.moveTo(7, 4); rx.lineTo(16, 20); rx.lineTo(7, 15); rx.closePath(); rx.fill();

    const bg = rx.createLinearGradient(-9, 0, 9, 0);
    bg.addColorStop(0, '#c9d2e6'); bg.addColorStop(.45, '#ffffff'); bg.addColorStop(1, '#a9b4cc');
    rx.fillStyle = bg;
    rx.beginPath(); rx.moveTo(0, -26);
    rx.bezierCurveTo(10, -14, 9.5, 8, 7.5, 16); rx.lineTo(-7.5, 16);
    rx.bezierCurveTo(-9.5, 8, -10, -14, 0, -26); rx.closePath(); rx.fill();

    rx.fillStyle = '#e5484d';
    rx.beginPath(); rx.moveTo(0, -26);
    rx.bezierCurveTo(5, -21, 7, -17, 7.8, -13); rx.lineTo(-7.8, -13);
    rx.bezierCurveTo(-7, -17, -5, -21, 0, -26); rx.closePath(); rx.fill();

    rx.fillStyle = '#4cc9f0'; rx.strokeStyle = '#8a93b5'; rx.lineWidth = 1.6;
    rx.beginPath(); rx.arc(0, -3, 4.2, 0, 6.28); rx.fill(); rx.stroke();
    rx.fillStyle = 'rgba(255,255,255,.7)';
    rx.beginPath(); rx.arc(-1.3, -4.3, 1.1, 0, 6.28); rx.fill();

    rx.fillStyle = '#5b6483'; rx.fillRect(-4.5, 15, 9, 3);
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
    if (speed > .35) {
      let d = Math.atan2(rocket.vy, rocket.vx) - rocket.ang;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      rocket.ang += d * .14;
    }

    const tx = rocket.x - Math.cos(rocket.ang) * 22, ty = rocket.y - Math.sin(rocket.ang) * 22;
    const f = Math.min(speed / 14, 1);
    for (let i = 0; i < 2; i++) {
      parts.push({
        x: tx + (Math.random() - .5) * 5, y: ty + (Math.random() - .5) * 5,
        vx: -Math.cos(rocket.ang) * (1 + f * 2) + (Math.random() - .5) * .8,
        vy: -Math.sin(rocket.ang) * (1 + f * 2) + (Math.random() - .5) * .8,
        r: 2 + Math.random() * 3, life: 1
      });
    }
    if (parts.length > 120) parts.splice(0, parts.length - 120);

    drawRocket(f);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
