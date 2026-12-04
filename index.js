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

// Interactive grey gradient background
(() => {
  const c = document.getElementById('bg');
  if (!c) return;
  const ctx = c.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w, h, dpr;
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize(); addEventListener('resize', resize);

  const blobs = Array.from({ length: 5 }, (_, i) => ({
    x: Math.random(), y: Math.random(), r: .35 + Math.random() * .25,
    sx: .0002 + Math.random() * .0003, sy: .0002 + Math.random() * .0003,
    p: i * 1.7, a: .16 + Math.random() * .14
  }));
  const mouse = { x: w / 2, y: h / 2, tx: w / 2, ty: h / 2, vx: 0, vy: 0 };
  const trail = [];

  addEventListener('pointermove', e => { mouse.tx = e.clientX; mouse.ty = e.clientY; });
  addEventListener('pointerdown', e => trail.push({ x: e.clientX, y: e.clientY, r: 0, life: 1 }));

  const glow = (x, y, r, a, tone = 210) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${tone},${tone},${tone + 6},${a})`);
    g.addColorStop(1, `rgba(${tone},${tone},${tone + 6},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  const frame = t => {
    const lg = ctx.createLinearGradient(0, 0, w, h);
    lg.addColorStop(0, '#2c2c30'); lg.addColorStop(1, '#17171a');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);

    blobs.forEach(b => {
      const x = (.5 + Math.sin(t * b.sx + b.p) * .5) * w;
      const y = (.5 + Math.cos(t * b.sy + b.p) * .5) * h;
      // blobs are gently pulled toward the cursor
      const dx = mouse.x - x, dy = mouse.y - y;
      glow(x + dx * .08, y + dy * .08, b.r * Math.max(w, h), b.a);
    });

    const px = mouse.x, py = mouse.y;
    mouse.vx += (mouse.tx - mouse.x) * .06; mouse.vy += (mouse.ty - mouse.y) * .06;
    mouse.vx *= .78; mouse.vy *= .78;
    mouse.x += mouse.vx; mouse.y += mouse.vy;
    const speed = Math.min(Math.hypot(mouse.x - px, mouse.y - py), 40);
    glow(mouse.x, mouse.y, 260 + speed * 6, .34 + speed * .004, 225);

    trail.forEach(r => { r.r += 14; r.life *= .94; glow(r.x, r.y, r.r + 40, r.life * .3, 235); });
    while (trail.length && trail[0].life < .03) trail.shift();

    if (!reduce) requestAnimationFrame(frame);
  };
  reduce ? frame(0) : requestAnimationFrame(frame);
})();
