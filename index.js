// ==========================================
// COMBINED JULES / COASTLINE EXPERIENCE SCRIPT
// (BLACK HOLE, SUPERNOVA, & UI WARP / CONSUMPTION)
// ==========================================

// ---------- Logo / favicon (single source of truth) ----------
const LOGO = 'https://i.ibb.co/wZFnytrx/COASTLINE.png';
const FALLBACK = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#1b082a"/>' +
  '<path d="M32 10l6.6 14.2 15.4 1.8-11.4 10.6 3 15.4L32 44.3 18.4 52l3-15.4L10 26l15.4-1.8z" fill="#b19cd9"/>' +
  '<path d="M32 18l3.6 7.8 8.4 1-6.2 5.8 1.6 8.4L32 37.6l-7.4 4.4 1.6-8.4-6.2-5.8 8.4-1 z" fill="#f3e8ff"/></svg>');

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

// ---------- Space Background with Black Hole, Supernova & UI Consumption ----------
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
  const rocket = { x: 0, y: 0, vx: 0, vy: 0, spin: 0, alpha: 1, swallowed: false };
  const trail = [];

  let blackHole = null;

  // Cache interactive UI elements for gravity distortion
  let uiElements = [];
  const cacheUI = () => {
    uiElements = Array.from(document.querySelectorAll('header, nav, main, section, article, footer, .card, button, a')).map(el => {
      const rect = el.getBoundingClientRect();
      return {
        el,
        baseX: rect.left + rect.width / 2,
        baseY: rect.top + rect.height / 2
      };
    });
  };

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
      alpha: 1, swallowed: false
    }));
    cacheUI();
  };
  resize(); addEventListener('resize', resize);
  setTimeout(cacheUI, 1000); // Re-cache after layout finishes loading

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

  // Click to spawn black hole & trigger UI suction
  addEventListener('click', e => {
    if (blackHole) return;
    cacheUI();
    
    blackHole = {
      x: e.clientX,
      y: e.clientY,
      radius: 6,
      timer: 0,
      maxTime: 14,
      state: 'pulling'
    };

    stars.forEach(s => {
      s.swallowed = false;
      s.alpha = 1;
    });
    rocket.swallowed = false;
    rocket.alpha = 1;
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

  const drawSky = (t, dt) => {
    const lg = ctx.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, '#0a0216'); lg.addColorStop(.55, '#190a2e'); lg.addColorStop(1, '#2c104a');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);

    const m = Math.max(w, h);
    glow(w * .2 + Math.sin(t * .00007) * 60, h * .25, m * .5, '138,43,226', .18);
    glow(w * .85 + Math.cos(t * .00006) * 60, h * .7, m * .55, '75,0,130', .16);

    const ox = mouse.x - w / 2, oy = mouse.y - h / 2;

    if (blackHole) {
      blackHole.timer += dt;

      if (blackHole.state === 'pulling') {
        blackHole.radius = Math.min(65, 6 + (blackHole.timer / blackHole.maxTime) * 59);

        // Pull background stars
        stars.forEach(s => {
          const sx = s.x - ox * s.z * .02;
          const sy = s.y - oy * s.z * .02;
          const dist = Math.hypot(blackHole.x - sx, blackHole.y - sy);
          
          if (!s.swallowed) {
            const angle = Math.atan2(blackHole.y - sy, blackHole.x - sx);
            const pullSpeed = Math.max(0.5, (350 - dist) * 0.03);
            s.x += Math.cos(angle + 0.5) * pullSpeed;
            s.y += Math.sin(angle + 0.5) * pullSpeed;
            s.alpha = Math.max(0, dist / 120);

            if (dist <= blackHole.radius + 2) {
              s.swallowed = true;
            }
          }
        });

        // Pull mouse star
        const rDist = Math.hypot(blackHole.x - rocket.x, blackHole.y - rocket.y);
        if (!rocket.swallowed) {
          const rAngle = Math.atan2(blackHole.y - rocket.y, blackHole.x - rocket.x);
          rocket.x += Math.cos(rAngle + 0.4) * Math.min(6, (400 - rDist) * 0.05);
          rocket.y += Math.sin(rAngle + 0.4) * Math.min(6, (400 - rDist) * 0.05);
          rocket.alpha = Math.max(0, rDist / 140);

          if (rDist <= blackHole.radius + 2) {
            rocket.swallowed = true;
          }
        }

        // Apply gravitational pull distortion to UI elements
        uiElements.forEach(({ el, baseX, baseY }) => {
          const dx = blackHole.x - baseX;
          const dy = blackHole.y - baseY;
          const dist = Math.hypot(dx, dy);
          if (dist < 500) {
            const factor = Math.min(1, (500 - dist) / 500);
            const pullX = (dx / dist) * factor * 120 * (blackHole.timer / 4);
            const pullY = (dy / dist) * factor * 120 * (blackHole.timer / 4);
            const scale = Math.max(0.05, 1 - factor * 0.85 * (blackHole.timer / blackHole.maxTime));
            const rotate = factor * (blackHole.timer * 15);
            el.style.transform = `translate(${pullX}px, ${pullY}px) scale(${scale}) rotate(${rotate}deg)`;
            el.style.opacity = Math.max(0, 1 - factor * 1.2);
          }
        });

        // Render Black Hole
        ctx.save();
        const diskG = ctx.createRadialGradient(blackHole.x, blackHole.y, blackHole.radius * 0.5, blackHole.x, blackHole.y, blackHole.radius * 3.5);
        diskG.addColorStop(0, 'rgba(0,0,0,1)');
        diskG.addColorStop(0.3, 'rgba(243,232,255,0.95)');
        diskG.addColorStop(0.6, 'rgba(168,85,247,0.7)');
        diskG.addColorStop(1, 'rgba(75,0,130,0)');
        ctx.fillStyle = diskG;
        ctx.beginPath();
        ctx.arc(blackHole.x, blackHole.y, blackHole.radius * 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(blackHole.x, blackHole.y, blackHole.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f3e8ff';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();

        if (blackHole.timer >= blackHole.maxTime) {
          blackHole.state = 'supernova';
          blackHole.supernovaRadius = blackHole.radius;
        }

      } else if (blackHole.state === 'supernova') {
        blackHole.supernovaRadius += dt * 1100;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const blastG = ctx.createRadialGradient(blackHole.x, blackHole.y, 0, blackHole.x, blackHole.y, blackHole.supernovaRadius);
        blastG.addColorStop(0, 'rgba(255,255,255,1)');
        blastG.addColorStop(0.12, 'rgba(243,232,255,0.95)');
        blastG.addColorStop(0.45, 'rgba(168,85,247,0.7)');
        blastG.addColorStop(1, 'rgba(75,0,130,0)');
        ctx.fillStyle = blastG;
        ctx.beginPath();
        ctx.arc(blackHole.x, blackHole.y, blackHole.supernovaRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Restore UI elements when supernova blast wave expands
        if (blackHole.supernovaRadius > 200) {
          uiElements.forEach(({ el }) => {
            el.style.transform = 'none';
            el.style.opacity = '1';
          });
        }

        if (blackHole.supernovaRadius > Math.hypot(w, h)) {
          stars = Array.from({ length: Math.round((w * h) / 4200) }, () => ({
            x: Math.random() * w, y: Math.random() * h,
            z: .2 + Math.random() * .8, p: Math.random() * 6.28, s: .6 + Math.random() * 1.6,
            alpha: 1, swallowed: false
          }));
          rocket.swallowed = false;
          rocket.alpha = 1;
          blackHole = null;
        }
      }
    }

    stars.forEach(s => {
      if (!calm && !blackHole) { s.x -= s.z * .08; if (s.x < -2) s.x = w + 2; }
      const x = s.x - ox * s.z * .02, y = s.y - oy * s.z * .02;
      const tw = calm ? .85 : .55 + .45 * Math.sin(t * .002 * s.s + s.p);
      
      if (!s.swallowed) {
        ctx.globalAlpha = tw * (.35 + s.z * .65) * (s.alpha !== undefined ? s.alpha : 1);
        ctx.fillStyle = s.z > .85 ? '#f3e8ff' : '#d8b4fe';
        ctx.beginPath(); ctx.arc(x, y, s.z * 1.3, 0, 6.28); ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
  };

  const drawStar = (power, t) => {
    rx.clearRect(0, 0, w, h);
    if (rocket.swallowed && (!blackHole || blackHole.state !== 'supernova')) return;

    rx.globalCompositeOperation = 'lighter';
    rx.lineCap = 'round'; rx.lineJoin = 'round';

    const n = trail.length;
    if (!rocket.swallowed) {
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

    rx.globalAlpha = rocket.alpha !== undefined ? rocket.alpha : 1;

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

    drawSky(t, dt);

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
    
    if (!rocket.swallowed) {
      rocket.vx += (tx0 - rocket.x) * k;
      rocket.vy += (ty0 - rocket.y) * k;
      rocket.vx *= orbit.on ? .82 : .9; rocket.vy *= orbit.on ? .82 : .9;
      rocket.x += rocket.vx; rocket.y += rocket.vy;
    }

    if (blackHole && blackHole.state === 'supernova' && rocket.alpha < 1) {
      rocket.alpha = Math.min(1, rocket.alpha + dt * 1.5);
    }

    const speed = Math.hypot(rocket.vx, rocket.vy);
    const thrust = Math.hypot(tx0 - rocket.x, ty0 - rocket.y) * k;
    const f = Math.max(.14, Math.min(.16 + thrust / 2.4 + speed / 20, 1));

    rocket.spin += .02 + speed * .012;

    if (!rocket.swallowed) {
      trail.push({ x: rocket.x, y: rocket.y });
      const maxTrail = 18 + Math.min(speed * 3, 34) | 0;
      while (trail.length > maxTrail) trail.shift();
    } else {
      trail.length = 0;
    }

    drawStar(f, t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
