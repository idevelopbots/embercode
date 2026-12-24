(() => {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';
  const bg = document.getElementById('bg');
  bg ? bg.after(c) : document.body.prepend(c);
  const GAP = 30, REACH = 170;
  let w, h, mx = -999, my = -999, x = -999, y = -999, queued = false;
  function draw() {
    queued = false;
    x += (mx - x) * .2; y += (my - y) * .2;
    g.clearRect(0, 0, w, h);
    for (let i = GAP / 2; i < w; i += GAP) for (let j = GAP / 2; j < h; j += GAP) {
      const near = Math.max(0, 1 - Math.hypot(i - x, j - y) / REACH);
      g.fillStyle = `rgba(255,255,255,${.3 - .2 * j / h + .65 * near})`;
      g.beginPath(); g.arc(i, j, 1 + 3.8 * near * near, 0, 7); g.fill();
    }
    if (Math.hypot(mx - x, my - y) > .5) queue();
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight; c.width = w * d; c.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0); queue();
  }
  const move = e => { mx = e.clientX; my = e.clientY; queue(); };
  addEventListener('pointermove', move); addEventListener('pointerdown', move);
  document.documentElement.addEventListener('pointerleave', () => { mx = my = -999; queue(); });
  addEventListener('resize', size); size();
})();
