// Page fade-in and smooth page transitions
document.addEventListener('DOMContentLoaded', () => {
  requestAnimationFrame(() => document.body.classList.add('ready'));
  document.querySelectorAll('a[href]').forEach(a => {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || a.target === '_blank') return;
    a.addEventListener('click', e => {
      e.preventDefault();
      document.body.classList.add('leaving');
      setTimeout(() => (location.href = href), 250);
    });
  });
});
window.addEventListener('pageshow', e => e.persisted && document.body.classList.add('ready'));

// Space background with a rocket that follows the mouse
(() => {
  const c = document.getElementById('bg');
  if (!c) return;
  const ctx = c.getContext('2d');

  // second canvas so the rocket flies above page content
  const rc = document.createElement('canvas');
  rc.id = 'rocket';
  document.body.appendChild(rc);
  const rx = rc.getContext('2d');

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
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

  mouse.x = rocket.x = w / 2;
  mouse.y = rocket.y = h * .6;

  addEventListener('pointermove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (reduce) drawStatic();
  });

  // nebula glows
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

    const ox = (mouse.x - w / 2), oy = (mouse.y - h / 2);
    stars.forEach(s => {
      if (!reduce) { s.x -= s.z * .08; if (s.x < -2) s.x = w + 2; }
      const x = s.x - ox * s.z * .02, y = s.y - oy * s.z * .02;
      const tw = reduce ? .85 : .55 + .45 * Math.sin(t * .002 * s.s + s.p);
      ctx.globalAlpha = tw * (.35 + s.z * .65);
      ctx.fillStyle = s.z > .85 ? '#cfe0ff' : '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, s.z * 1.3, 0, 6.28); ctx.fill();
    });
    ctx.globalAlpha = 1;

    // shooting stars
    if (!reduce && Math.random() < .004) {
      const a = .5 + Math.random() * .3;
      shooters.push({ x: Math.random() * w, y: Math.random() * h * .5, vx: Math.cos(a) * 11, vy: Math.sin(a) * 11, life: 1 });
    }
    shooters.forEach(s => {
      s.x += s.vx; s.y += s.vy; s.life -= .018;
      const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 9, s.y - s.vy * 9);
      g.addColorStop(0, `rgba(255,255,255,${s.life})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 9, s.y - s.vy * 9); ctx.stroke();
    });
    while (shooters.length && shooters[0].life <= 0) shooters.shift();
  };

  const drawRocket = (flame) => {
    rx.clearRect(0, 0, w, h);

    // exhaust particles
    parts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.life -= .035; p.r *= .97;
      rx.globalAlpha = Math.max(p.life, 0) * .8;
      rx.fillStyle = p.life > .55 ? '#ffd166' : p.life > .3 ? '#ff7a3d' : '#8a93b5';
      rx.beginPath(); rx.arc(p.x, p.y, p.r, 0, 6.28); rx.fill();
    });
    rx.globalAlpha = 1;
    while (parts.length && parts[0].life <= 0) parts.shift();

    rx.save();
    rx.translate(rocket.x, rocket.y);
    rx.rotate(rocket.ang + Math.PI / 2);
    rx.scale(1.15, 1.15);

    // flame
    const len = 10 + flame * 26 + (reduce ? 0 : Math.random() * 5);
    const fg = rx.createLinearGradient(0, 16, 0, 16 + len);
    fg.addColorStop(0, '#fff7d6'); fg.addColorStop(.35, '#ffb347'); fg.addColorStop(1, 'rgba(255,90,40,0)');
    rx.fillStyle = fg;
    rx.beginPath(); rx.moveTo(-5, 16); rx.quadraticCurveTo(0, 16 + len * 1.1, 5, 16); rx.closePath(); rx.fill();

    // fins
    rx.fillStyle = '#e5484d';
    rx.beginPath(); rx.moveTo(-7, 4); rx.lineTo(-16, 20); rx.lineTo(-7, 15); rx.closePath(); rx.fill();
    rx.beginPath(); rx.moveTo(7, 4); rx.lineTo(16, 20); rx.lineTo(7, 15); rx.closePath(); rx.fill();

    // body
    const bg = rx.createLinearGradient(-9, 0, 9, 0);
    bg.addColorStop(0, '#c9d2e6'); bg.addColorStop(.45, '#ffffff'); bg.addColorStop(1, '#a9b4cc');
    rx.fillStyle = bg;
    rx.beginPath(); rx.moveTo(0, -26);
    rx.bezierCurveTo(10, -14, 9.5, 8, 7.5, 16); rx.lineTo(-7.5, 16);
    rx.bezierCurveTo(-9.5, 8, -10, -14, 0, -26); rx.closePath(); rx.fill();

    // nose cone
    rx.fillStyle = '#e5484d';
    rx.beginPath(); rx.moveTo(0, -26);
    rx.bezierCurveTo(5, -21, 7, -17, 7.8, -13); rx.lineTo(-7.8, -13);
    rx.bezierCurveTo(-7, -17, -5, -21, 0, -26); rx.closePath(); rx.fill();

    // window
    rx.fillStyle = '#4cc9f0'; rx.strokeStyle = '#8a93b5'; rx.lineWidth = 1.6;
    rx.beginPath(); rx.arc(0, -3, 4.2, 0, 6.28); rx.fill(); rx.stroke();
    rx.fillStyle = 'rgba(255,255,255,.7)';
    rx.beginPath(); rx.arc(-1.3, -4.3, 1.1, 0, 6.28); rx.fill();

    // nozzle
    rx.fillStyle = '#5b6483'; rx.fillRect(-4.5, 15, 9, 3);
    rx.restore();
  };

  function drawStatic() {
    rocket.x = mouse.x; rocket.y = mouse.y;
    drawRocket(0);
  }

  const frame = t => {
    drawSky(t);

    // rocket chases the cursor
    rocket.vx += (mouse.x - rocket.x) * .018;
    rocket.vy += (mouse.y - rocket.y) * .018;
    rocket.vx *= .9; rocket.vy *= .9;
    rocket.x += rocket.vx; rocket.y += rocket.vy;

    const speed = Math.hypot(rocket.vx, rocket.vy);
    if (speed > .35) {
      const target = Math.atan2(rocket.vy, rocket.vx);
      let d = target - rocket.ang;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      rocket.ang += d * .14;
    }

    // exhaust from the tail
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

  if (reduce) { drawSky(0); drawStatic(); } else requestAnimationFrame(frame);
  addEventListener('resize', () => { if (reduce) { drawSky(0); drawStatic(); } });
})();
