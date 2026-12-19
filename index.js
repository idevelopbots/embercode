// ==========================================
// COMBINED JULES / COASTLINE EXPERIENCE SCRIPT
// (QUANTUM WARP CURSOR & NEBULA SHOCKWAVE)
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

// ---------- Purple space background with Quantum Warp Cursor & Click Shockwave ----------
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
  const core = { x: 0, y: 0, vx: 0, vy: 0, spin: 0 };
  const trail = [];
  let shockwaves = [];

  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    [c, rc].forEach(cv => { cv.width = w * dpr; cv.height = h * dpr; });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((w * h) / 4200);
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      z: .2 + Math.random() * .8, p: Math.random() * 6.28, s: .6 + Math.random() * 1.6,
      baseSize: .8 + Math.random() * 1.2
    }));
  };
  resize(); addEventListener('resize', resize);

  mouse.x = core.x = w * .5;
  mouse.y = core.y = h * .75;
  let moved = false;

  const aim = e => {
    moved = true;
    mouse.x = e.clientX; 
    mouse.y = e.clientY;
  };
  addEventListener('pointermove', aim);
  addEventListener('mousemove', aim);

  // Click to trigger a quantum shockwave ring
  addEventListener('click', e => {
    shockwaves.push({
      x: e.clientX,
      y: e.clientY,
      radius: 10,
      maxRadius: Math.max(w, h) * 0.6,
      alpha: 1
    });
  });

  const glow = (x, y, r, rgb, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  const drawSky = (t, dt) => {
    // Deep purple atmospheric gradients matching your palette
    const lg = ctx.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, '#0a0216'); lg.addColorStop(.55, '#190a2e'); lg.addColorStop(1, '#2c104a');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);

    const m = Math.max(w, h);
    glow(w * .2 + Math.sin(t * .00007) * 60, h * .25, m * .5, '138,43,226', .18);
    glow(w * .85 + Math.cos(t * .00006) * 60, h * .7, m * .55, '75,0,130', .16);

    const ox = mouse.x - w / 2, oy = mouse.y - h / 2;

    // Render shockwave ripple effects
    shockwaves.forEach((sw, index) => {
      sw.radius += dt * 700;
      sw.alpha = Math.max(0, 1 - (sw.radius / sw.maxRadius));

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const rg = ctx.createRadialGradient(sw.x, sw.y, Math.max(0, sw.radius - 30), sw.x, sw.y, sw.radius);
      rg.addColorStop(0, 'rgba(216,180,254,0)');
      rg.addColorStop(0.5, `rgba(168,85,247,${sw.alpha * 0.5})`);
      rg.addColorStop(1, `rgba(243,232,255,${sw.alpha * 0.9})`);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    shockwaves = shockwaves.filter(sw => sw.alpha > 0);

    // Update and draw stars with subtle gravitational pull toward the cursor
    stars.forEach(s => {
      if (!calm) {
        s.x -= s.z * .05;
        if (s.x < -2) s.x = w + 2;
      }
      
      const targetX = s.x - ox * s.z * .02;
      const targetY = s.y - oy * s.z * .02;

      // Gentle warp deflection when close to cursor
      const dx = core.x - targetX;
      const dy = core.y - targetY;
      const dist = Math.hypot(dx, dy);
      let renderX = targetX;
      let renderY = targetY;

      if (dist < 180) {
        const force = (180 - dist) / 180;
        renderX -= (dx / dist) * force * 15;
        renderY -= (dy / dist) * force * 15;
      }

      const tw = calm ? .85 : .55 + .45 * Math.sin(t * .002 * s.s + s.p);
      ctx.globalAlpha = tw * (.35 + s.z * .65);
      ctx.fillStyle = s.z > .85 ? '#f3e8ff' : '#d8b4fe';
      ctx.beginPath(); 
      ctx.arc(renderX, renderY, s.baseSize * s.z, 0, 6.28); 
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  };

  const drawCore = (power, t) => {
    rx.clearRect(0, 0, w, h);
    rx.globalCompositeOperation = 'lighter';
    rx.lineCap = 'round'; rx.lineJoin = 'round';

    // Render smooth energetic wake trail
    const n = trail.length;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 1; i < n; i++) {
        const k = i / n, a = trail[i - 1], b = trail[i];
        rx.strokeStyle = pass
          ? `rgba(216,180,254,${k * .75})`
          : `rgba(168,85,247,${k * .3})`;
        rx.lineWidth = pass ? k * 3 : k * 10;
        rx.beginPath(); rx.moveTo(a.x, a.y); rx.lineTo(b.x, b.y); rx.stroke();
      }
    }

    rx.save();
    rx.translate(core.x, core.y);
    const pulse = 1 + Math.sin(t * .01) * .08;
    rx.scale(pulse, pulse);

    // Core Ambient Glow
    let g = rx.createRadialGradient(0, 0, 2, 0, 0, 40);
    g.addColorStop(0, 'rgba(243,232,255,0.8)'); 
    g.addColorStop(0.4, 'rgba(168,85,247,0.4)'); 
    g.addColorStop(1, 'rgba(75,0,130,0)');
    rx.fillStyle = g; 
    rx.beginPath(); 
    rx.arc(0, 0, 40, 0, 6.28); 
    rx.fill();

    // Rotating Quantum Rings
    rx.rotate(core.spin);
    rx.strokeStyle = '#f3e8ff';
    rx.lineWidth = 2;
    rx.beginPath();
    rx.arc(0, 0, 14, 0, Math.PI * 1.5);
    rx.stroke();

    rx.strokeStyle = '#d8b4fe';
    rx.lineWidth = 1.5;
    rx.beginPath();
    rx.arc(0, 0, 8, Math.PI, Math.PI * 2.5);
    rx.stroke();

    // Center Bright Spark
    rx.fillStyle = '#ffffff';
    rx.beginPath();
    rx.arc(0, 0, 3.5, 0, Math.PI * 2);
    rx.fill();

    rx.restore();
  };

  let lastTime = performance.now();
  const frame = t => {
    const dt = Math.min((t - lastTime) / 1000, 0.1);
    lastTime = t;

    drawSky(t, dt);

    if (!moved) {
      mouse.x = w * .5 + Math.cos(t * .0008) * Math.min(w * .25, 220);
      mouse.y = h * .6 + Math.sin(t * .0008) * Math.min(h * .2, 140);
    }

    // Smooth physics lerp toward mouse cursor
    core.vx += (mouse.x - core.x) * .12;
    core.vy += (mouse.y - core.y) * .12;
    core.vx *= .75; 
    core.vy *= .75;
    core.x += core.vx; 
    core.y += core.vy;

    const speed = Math.hypot(core.vx, core.vy);
    core.spin += .03 + speed * .005;

    trail.push({ x: core.x, y: core.y });
    while (trail.length > 22) trail.shift();

    drawCore(speed, t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
