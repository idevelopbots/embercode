// ==========================================
// COMBINED JULES / COASTLINE EXPERIENCE SCRIPT
// (BLACK HOLE & SUPERNOVA ANIMATION EDITION)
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

// ---------- Purple space background with Click Black Hole & Supernova Animation ----------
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

  // Black hole & supernova interactive state
  let blackHole = null; // { x, y, radius, timer, maxTime, state: 'pulling' | 'supernova', supernovaRadius }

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

  // Click anywhere to spawn the black hole
  addEventListener('click', e => {
    if (blackHole) return; // Only one active at a time
    
    blackHole = {
      x: e.clientX,
      y: e.clientY,
      radius: 4,
      timer: 0,
      maxTime: 10, // 10 seconds of pulling stars in
      state: 'pulling'
    };

    stars.forEach(s => {
      s.swallowed = false;
      s.alpha = 1;
    });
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

    // --- Black Hole & Supernova Animation Handler ---
    if (blackHole) {
      blackHole.timer += dt;

      if (blackHole.state === 'pulling') {
        // Slowly grow the black hole size
        blackHole.radius = Math.min(50, 4 + (blackHole.timer / blackHole.maxTime) * 46);

        // Pull every star towards the black hole coordinates, and continuously spawn/pull oncoming new stars from edges
        if (Math.random() < 0.4) {
          const side = Math.floor(Math.random() * 4);
          let nx, ny;
          if (side === 0) { nx = Math.random() * w; ny = -10; }
          else if (side === 1) { nx = Math.random() * w; ny = h + 10; }
          else if (side === 2) { nx = -10; ny = Math.random() * h; }
          else { nx = w + 10; ny = Math.random() * h; }
          stars.push({ x: nx, y: ny, z: .3 + Math.random() * .7, p: Math.random() * 6.28, s: .6 + Math.random() * 1.6, alpha: 1, swallowed: false });
        }

        stars.forEach(s => {
          const sx = s.x - ox * s.z * .02;
          const sy = s.y - oy * s.z * .02;
          const dist = Math.hypot(blackHole.x - sx, blackHole.y - sy);
          
          if (!s.swallowed) {
            const angle = Math.atan2(blackHole.y - sy, blackHole.x - sx);
            // Gravitational pull acceleration
            s.x += Math.cos(angle) * (4 + Math.max(0, 400 - dist) * 0.1);
            s.y += Math.sin(angle) * (4 + Math.max(0, 400 - dist) * 0.1);
            
            // Fade out as they get sucked close
            s.alpha = Math.max(0, dist / 150);

            if (dist <= blackHole.radius + 4) {
              s.swallowed = true;
            }
          }
        });

        // Render Black Hole (Accretion disk + Event Horizon)
        ctx.save();
        const diskG = ctx.createRadialGradient(blackHole.x, blackHole.y, blackHole.radius * 0.4, blackHole.x, blackHole.y, blackHole.radius * 3);
        diskG.addColorStop(0, 'rgba(0,0,0,1)');
        diskG.addColorStop(0.35, 'rgba(216,180,254,0.9)');
        diskG.addColorStop(0.7, 'rgba(168,85,247,0.5)');
        diskG.addColorStop(1, 'rgba(75,0,130,0)');
        ctx.fillStyle = diskG;
        ctx.beginPath();
        ctx.arc(blackHole.x, blackHole.y, blackHole.radius * 3, 0, Math.PI * 2);
        ctx.fill();

        // Dark center core
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(blackHole.x, blackHole.y, blackHole.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f3e8ff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();

        // After 10 seconds, transition into Supernova explosion
        if (blackHole.timer >= blackHole.maxTime) {
          blackHole.state = 'supernova';
          blackHole.supernovaRadius = blackHole.radius;
        }

      } else if (blackHole.state === 'supernova') {
        // Exploding Supernova Blast Wave animation
        blackHole.supernovaRadius += dt * 800; // expansion speed

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const blastG = ctx.createRadialGradient(blackHole.x, blackHole.y, 0, blackHole.x, blackHole.y, blackHole.supernovaRadius);
        blastG.addColorStop(0, 'rgba(255,255,255,1)');
        blastG.addColorStop(0.15, 'rgba(243,232,255,0.95)');
        blastG.addColorStop(0.5, 'rgba(168,85,247,0.6)');
        blastG.addColorStop(1, 'rgba(75,0,130,0)');
        ctx.fillStyle = blastG;
        ctx.beginPath();
        ctx.arc(blackHole.x, blackHole.y, blackHole.supernovaRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Once blast wave fills the entire screen, respawn brand new stars fresh
        if (blackHole.supernovaRadius > Math.hypot(w, h)) {
          stars = Array.from({ length: 300 }, () => ({
            x: Math.random() * w, y: Math.random() * h,
            z: .2 + Math.random() * .8, p: Math.random() * 6.28, s: .6 + Math.random() * 1.6,
            alpha: 1, swallowed: false
          }));
          blackHole = null; // Clear out black hole effect
        }
      }
    }

    // Render standard background stars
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
    rx.globalCompositeOperation = 'lighter';
    rx.lineCap = 'round'; rx.lineJoin = 'round';

    const n = trail.length;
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

    drawStar(f, t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();

// ---------- Purple Metallic Cosmic Surfer (3D, Three.js) ----------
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
    const camera = new THREE.PerspectiveCamera(50, 1, .1, 400);

    const fit = () => {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
      renderer.setSize(innerWidth, innerHeight, false);
      camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    };
    fit(); addEventListener('resize', fit);

    scene.add(new THREE.AmbientLight(0x4c1d95, 1.3));
    const key = new THREE.DirectionalLight(0xd8b4fe, 1.8); key.position.set(-6, 8, 10); scene.add(key);
    const rim = new THREE.DirectionalLight(0x9333ea, 1.5); rim.position.set(8, -2, -6); scene.add(rim);

    const N = 360, dpos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { dpos[i * 3] = (Math.random() - .5) * 130; dpos[i * 3 + 1] = (Math.random() - .5) * 60; dpos[i * 3 + 2] = -8 - Math.random() * 55; }
    const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    scene.add(new THREE.Points(dgeo, new THREE.PointsMaterial({ color: 0xd8b4fe, size: .35, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false })));
    let dustDir = 1;

    const purpleChrome = new THREE.MeshStandardMaterial({ color: 0x7e22ce, metalness: .9, roughness: .15, emissive: 0x2e1065 });
    const violetSilver = new THREE.MeshStandardMaterial({ color: 0xc084fc, metalness: .85, roughness: .2 });
    const boardMat = new THREE.MeshStandardMaterial({ color: 0xf3e8ff, metalness: .95, roughness: .1, emissive: 0x581c87 });

    const add = (geo, mat, x, y, z, parent, sx = 1, sy = 1, sz = 1) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m;
    };
    const box = (w2, h2, d2, mat, x, y, z, parent) => add(new THREE.BoxGeometry(w2, h2, d2), mat, x, y, z, parent);

    const fig = new THREE.Group();
    const board = box(4.5, .12, .9, boardMat, 0, -1.5, 0, fig);
    const boardGlow = new THREE.PointLight(0xa855f7, 2.0, 25); boardGlow.position.set(0, -1.5, 0); fig.add(boardGlow);

    const torso = box(.9, 1.6, .6, purpleChrome, 0, -.3, 0, fig);
    torso.rotation.x = .2;

    const head = box(.6, .6, .6, violetSilver, 0, .8, -.1, fig);
    const eyeM = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [-.15, .15].forEach(sd => box(.12, .08, .08, eyeM, sd, .85, -.4, fig));

    [-1, 1].forEach(sd => {
      const arm = box(.3, 1.2, .3, violetSilver, sd * .7, .1, 0, fig);
      arm.rotation.z = sd * .4;
    });

    [-1, 1].forEach(sd => {
      box(.35, 1.3, .35, purpleChrome, sd * .25, -1.0, sd * .1, fig);
    });

    fig.scale.setScalar(1.4);
    const body = new THREE.Group(); body.add(fig);
    const pivot = new THREE.Group(); pivot.add(body);
    const root = new THREE.Group(); root.add(pivot); scene.add(root);
    root.visible = false;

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
        g.p += (1.8 * dt) / g.len;
        const p = Math.min(g.p, 1);
        root.position.set(g.x0 + (g.x1 - g.x0) * p, g.y + Math.sin(p * Math.PI * 2) * 1.5, g.z);
        if (g.p >= 1) { g.active = false; root.visible = false; g.wait = 3 + Math.random() * 6; }
      } else if ((g.wait -= dt) <= 0) newPass();

      body.rotation.z = -g.dir * .2 + Math.sin(t * .001) * .08;
      pivot.rotation.y = .3 * g.dir;
      if (g.active) dustDir = g.dir;

      for (let i = 0; i < N; i++) {
        const z = dpos[i * 3 + 2];
        dpos[i * 3] -= dustDir * 3.0 * ((70 + z) / 60) * (g.active ? 1 : .3) * dt;
        if (dpos[i * 3] < -65) dpos[i * 3] = 65; else if (dpos[i * 3] > 65) dpos[i * 3] = -65;
      }
      dgeo.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
})();
