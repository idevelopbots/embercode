// ==========================================
// COMBINED JULES / COASTLINE EXPERIENCE SCRIPT
// (GALACTUS EDITION)
// ==========================================

// ---------- Logo / favicon (single source of truth) ----------
const LOGO = 'https://i.ibb.co/wZFnytrx/COASTLINE.png';
// Shown if the hosted logo ever fails to load (a pink star)
const FALLBACK = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#15052a"/>' +
  '<path d="M32 10l6.6 14.2 15.4 1.8-11.4 10.6 3 15.4L32 44.3 18.4 52l3-15.4L10 26l15.4-1.8z" fill="#ffd700"/>' +
  '<path d="M32 18l3.6 7.8 8.4 1-6.2 5.8 1.6 8.4L32 37.6l-7.4 4.4 1.6-8.4-6.2-5.8 8.4-1z" fill="#fff9db"/></svg>');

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

// ---------- Cosmic background with star trail ----------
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
        g.addColorStop(0, `rgba(255,215,0,${ga})`); g.addColorStop(.5, `rgba(138,43,226,${ga * .4})`); g.addColorStop(1, 'rgba(75,0,130,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y, 75, 0, 6.28); ctx.fill();
      }

      n.ps.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vx *= .95; p.vy *= .95; p.life -= p.d;
        if (p.life <= 0) return;
        const col = p.life > .7 ? '255,255,255' : p.life > .4 ? '255,215,0' : '138,43,226';
        ctx.strokeStyle = `rgba(${col},${p.life})`; ctx.lineWidth = p.r;
        ctx.beginPath(); ctx.moveTo(p.x - p.vx * 2, p.y - p.vy * 2); ctx.lineTo(p.x, p.y); ctx.stroke();
      });
    });
    ctx.globalCompositeOperation = 'source-over';
    for (let i = novas.length - 1; i >= 0; i--) if (novas[i].age > 90) novas.splice(i, 1);
  };

  const drawSky = t => {
    const lg = ctx.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, '#05021a'); lg.addColorStop(.55, '#150a33'); lg.addColorStop(1, '#240b4a');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);

    const m = Math.max(w, h);
    glow(w * .2 + Math.sin(t * .00007) * 60, h * .25, m * .5, '138,43,226', .2);
    glow(w * .85 + Math.cos(t * .00006) * 60, h * .7, m * .55, '75,0,130', .18);

    const ox = mouse.x - w / 2, oy = mouse.y - h / 2;
    stars.forEach(s => {
      if (!calm) { s.x -= s.z * .08; if (s.x < -2) s.x = w + 2; }
      const x = s.x - ox * s.z * .02, y = s.y - oy * s.z * .02;
      const tw = calm ? .85 : .55 + .45 * Math.sin(t * .002 * s.s + s.p);
      ctx.globalAlpha = tw * (.35 + s.z * .65);
      ctx.fillStyle = s.z > .85 ? '#fff9db' : '#e0c3fc';
      ctx.beginPath(); ctx.arc(x, y, s.z * 1.3, 0, 6.28); ctx.fill();
    });
    ctx.globalAlpha = 1;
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
        rx.strokeStyle = pass
          ? `rgba(255,215,0,${k * .85})`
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
    g.addColorStop(0, 'rgba(255,215,0,.45)'); g.addColorStop(1, 'rgba(138,43,226,0)');
    rx.fillStyle = g; rx.beginPath(); rx.arc(0, 0, 54, 0, 6.28); rx.fill();
    rx.globalCompositeOperation = 'source-over';

    rx.rotate(rocket.spin);
    g = rx.createLinearGradient(-20, -20, 20, 20);
    g.addColorStop(0, '#fff9db'); g.addColorStop(.45, '#ffd700'); g.addColorStop(1, '#ff8c00');
    rx.fillStyle = g; rx.strokeStyle = '#ffd700'; rx.lineWidth = 4;
    starPath(rx, 19, 8.6); rx.fill(); rx.stroke();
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

    drawStar(f, t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();

// ---------- Galactus Cosmic Giant (3D, Three.js) ----------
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

    // Galactus Lighting (Cosmic Purple & Gold)
    scene.add(new THREE.AmbientLight(0x4a148c, 1.2));
    const key = new THREE.DirectionalLight(0xffd700, 1.8); key.position.set(-10, 12, 15); scene.add(key);
    const rim = new THREE.DirectionalLight(0x7b1fa2, 1.5); rim.position.set(10, -5, -10); scene.add(rim);

    // Starfield stardust stream
    const N = 400, dpos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      dpos[i * 3] = (Math.random() - .5) * 160;
      dpos[i * 3 + 1] = (Math.random() - .5) * 80;
      dpos[i * 3 + 2] = -10 - Math.random() * 70;
    }
    const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    scene.add(new THREE.Points(dgeo, new THREE.PointsMaterial({ color: 0xffd700, size: .4, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })));

    // Galactus Color Materials (Purple Armor & Gold Helmet/Accents)
    const armorPurple = new THREE.MeshStandardMaterial({ color: 0x311b92, metalness: .7, roughness: .25 });
    const armorBlue = new THREE.MeshStandardMaterial({ color: 0x1a237e, metalness: .6, roughness: .3 });
    const goldAccent = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: .85, roughness: .2, emissive: 0x332200 });
    const darkSuit = new THREE.MeshStandardMaterial({ color: 0x120320, metalness: .5, roughness: .5 });
    const glowW = new THREE.MeshBasicMaterial({ color: 0xfff9db });
    const glowGold = new THREE.MeshBasicMaterial({ color: 0xffd700 });
    const capeM = new THREE.MeshStandardMaterial({ color: 0x4a0e4e, emissive: 0x1a021b, roughness: .8, metalness: .1, side: THREE.DoubleSide, transparent: true, opacity: .94 });

    const add = (geo, mat, x, y, z, parent, sx = 1, sy = 1, sz = 1) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m;
    };
    const box = (w2, h2, d2, mat, x, y, z, parent) => add(new THREE.BoxGeometry(w2, h2, d2), mat, x, y, z, parent);
    const stud = (r, hh, mat, x, y, z, parent) => add(new THREE.CylinderGeometry(r, r, hh, 14), mat, x, y, z, parent);

    const LOGO_URL = 'https://i.ibb.co/wZFnytrx/COASTLINE.png';
    const LOGO_SIZE = 1.7;
    const logoTex = new THREE.TextureLoader().setCrossOrigin('anonymous').load(LOGO_URL, undefined, undefined, () => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d'); g.fillStyle = '#ffd700'; g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 26 : 58;
        const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath(); g.fill();
      logoTex.image = c; logoTex.needsUpdate = true;
    });

    // Build Galactus Rig
    const fig = new THREE.Group();
    const hip = new THREE.Group(); fig.add(hip);
    box(2.3, .7, 1.25, darkSuit, 0, 0, 0, hip);

    const torso = new THREE.Group(); torso.position.y = .35; hip.add(torso);
    box(2.6, 2.6, 1.4, armorPurple, 0, 1.3, 0, torso);
    box(2.65, .3, 1.45, goldAccent, 0, .15, 0, torso);
    box(1.8, 1.3, .22, goldAccent, 0, 1.5, .78, torso);

    const logo = new THREE.Mesh(
      new THREE.PlaneGeometry(LOGO_SIZE, LOGO_SIZE),
      new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, depthWrite: false })
    );
    logo.position.set(0, 1.5, .95); logo.renderOrder = 2; torso.add(logo);

    const coreLight = new THREE.PointLight(0xffd700, 2.8, 45); coreLight.position.set(0, 1.5, 2); torso.add(coreLight);

    // Head & Galactus Iconic Horned Helmet Crown
    const head = new THREE.Group(); head.position.y = 3.2; torso.add(head);
    add(new THREE.CylinderGeometry(.85, .85, 1.2, 20), armorBlue, 0, 0, 0, head);
    
    // Galactus Signature Crown / Horns
    const crown = new THREE.Group(); crown.position.y = .55; head.add(crown);
    add(new THREE.BoxGeometry(1.6, .3, 1.1), goldAccent, 0, 0, 0, crown);
    // Tall central horn and side wings
    box(.3, 1.8, .3, goldAccent, 0, 1.0, 0, crown); // Center horn
    box(.35, 1.2, .3, goldAccent, -.8, .7, 0, crown); // Left horn
    box(.35, 1.2, .3, goldAccent, .8, .7, 0, crown);  // Right horn

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.4), glowW); gem.position.set(0, 2.0, 0); crown.add(gem);
    const eyeM = new THREE.MeshBasicMaterial({ color: 0xffd700 });
    [-1, 1].forEach(sd => box(.26, .32, .12, eyeM, sd * .3, .1, .83, head));

    const gc = document.createElement('canvas'); gc.width = gc.height = 64;
    const gx = gc.getContext('2d'), gg = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gg.addColorStop(0, 'rgba(255,249,219,1)'); gg.addColorStop(.35, 'rgba(255,215,0,.55)'); gg.addColorStop(1, 'rgba(255,215,0,0)');
    gx.fillStyle = gg; gx.fillRect(0, 0, 64, 64);
    const glowTex = new THREE.CanvasTexture(gc);
    const mkGlow = () => new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    const eyeLight = new THREE.PointLight(0xffd700, 1.8, 20); eyeLight.position.set(0, .1, 1.6); head.add(eyeLight);

    // Limbs
    const arms = [], fores = [], legs = [], shins = [];
    [-1, 1].forEach(sd => {
      const arm = new THREE.Group(); arm.position.set(sd * 1.75, 2.35, 0); arm.userData.sd = sd; torso.add(arm);
      box(.95, .9, .95, goldAccent, 0, .1, 0, arm);
      box(.85, 1.7, .85, armorPurple, 0, -.75, 0, arm);
      const fore = new THREE.Group(); fore.position.y = -1.6; arm.add(fore);
      box(.8, 1.6, .8, armorBlue, 0, -.8, 0, fore);
      arms.push(arm); fores.push(fore);

      const leg = new THREE.Group(); leg.position.set(sd * .6, -.3, 0); leg.userData.sd = sd; hip.add(leg);
      box(1.05, 1.7, 1.15, armorPurple, 0, -.85, 0, leg);
      const shin = new THREE.Group(); shin.position.y = -1.7; leg.add(shin);
      box(1.0, 1.6, 1.1, armorBlue, 0, -.8, 0, shin);
      box(1.15, .5, 1.6, goldAccent, 0, -1.85, .2, shin);
      legs.push(leg); shins.push(shin);
    });

    // Cape
    const capeGeo = new THREE.PlaneGeometry(4, 9, 14, 24); capeGeo.translate(0, -4.5, 0);
    const cape = new THREE.Mesh(capeGeo, capeM); cape.position.set(0, 2.5, -.85); torso.add(cape);

    fig.scale.setScalar(1.4);
    const body = new THREE.Group(); body.add(fig);
    const pivot = new THREE.Group(); pivot.add(body);
    const root = new THREE.Group(); root.add(pivot); scene.add(root);
    root.visible = true;

    let last = 0;
    const loop = t => {
      const dt = Math.min((t - (last || t)) / 1000, .05); last = t;
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
})();
