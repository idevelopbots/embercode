(() => {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';
  const bg = document.getElementById('bg');
  bg ? bg.after(c) : document.body.prepend(c);
  
  const GAP = 35, REACH = 180;
  let w, h, mx = -999, my = -999, x = -999, y = -999, queued = false;

  function draw(t) {
    queued = false;
    x += (mx - x) * .15; y += (my - y) * .15; // smooth gliding catch-up
    g.clearRect(0, 0, w, h);

    const time = t * 0.003;
    const dots = [];

    // First pass: Calculate positions and save data
    for (let i = GAP / 2; i < w; i += GAP) {
      for (let j = GAP / 2; j < h; j += GAP) {
        // Organic breathing wave offset
        const wave = Math.sin(i * 0.03 + time) * Math.cos(j * 0.03 + time) * 2.5;
        const dist = Math.hypot(i - x, j - y);
        const near = Math.max(0, 1 - dist / REACH);

        // Magnetic attraction near cursor
        const pull = near * near * 15;
        const dx = dist ? (x - i) / dist : 0;
        const dy = dist ? (y - j) / dist : 0;

        const curX = i + dx * pull;
        const curY = j + dy * pull + wave;

        dots.push({ x: curX, y: curY, near, baseI: i, baseJ: j });

        // Draw dot
        const alpha = Math.min(1, 0.2 + 0.8 * near + (wave + 2.5) * 0.1);
        const radius = 1 + 4.5 * near * near;
        
        g.fillStyle = near > 0.1 
          ? `rgba(255, 255, 255, ${alpha})` 
          : `rgba(180, 180, 200, ${alpha * 0.4})`;
        
        g.beginPath(); 
        g.arc(curX, curY, radius, 0, 7); 
        g.fill();
      }
    }

    // Second pass: Draw subtle constellation lines between active dots near the cursor
    g.lineWidth = 0.6;
    for (let i = 0; i < dots.length; i++) {
      if (dots[i].near < 0.3) continue;
      for (let j = i + 1; j < dots.length; j++) {
        if (dots[j].near < 0.3) continue;
        const d = Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y);
        if (d < GAP * 1.5) {
          const lineAlpha = (1 - d / (GAP * 1.5)) * Math.min(dots[i].near, dots[j].near);
          g.strokeStyle = `rgba(255, 255, 255, ${lineAlpha * 0.4})`;
          g.beginPath();
          g.moveTo(dots[i].x, dots[i].y);
          g.lineTo(dots[j].x, dots[j].y);
          g.stroke();
        }
      }
    }

    if (Math.hypot(mx - x, my - y) > 0.1 || Math.sin(time) !== 0) queue();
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
  addEventListener('resize', size); 
  size();
  
  // Continuous loop for ambient wave motion
  const loop = t => { queue(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();
