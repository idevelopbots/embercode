(() => {
  // Command search
  const q = document.getElementById('q');
  if (q) {
    const items = [...document.querySelectorAll('#cmds li')], none = document.getElementById('none');
    q.addEventListener('input', () => {
      const v = q.value.trim().toLowerCase().replace(/^\//, '');
      let n = 0;
      items.forEach(li => { const hit = li.dataset.s.toLowerCase().includes(v); li.hidden = !hit; n += hit; });
      none.hidden = n > 0;
    });
  }

  // Cursor birds (5 birds total; runs only on fine pointers and skips reduced motion)
  const templateBird = document.getElementById('bird');
  if (!templateBird || !matchMedia('(any-pointer:fine)').matches) return;

  // Create 5 total birds by cloning the original element
  const parent = templateBird.parentNode || document.body;
  const birds = [templateBird];
  for (let i = 1; i < 5; i++) {
    const clone = templateBird.cloneNode(true);
    clone.id = `bird-${i + 1}`;
    parent.appendChild(clone);
    birds.push(clone);
  }

  let tx = innerWidth / 2, ty = innerHeight / 2;
  let isMoving = false;
  let stopTimer = null;
  let raf = 0;

  // Set up initial positions and landing offsets for each bird
  const birdData = birds.map((el, i) => {
    const svg = el.firstElementChild;
    const angle = (i / 5) * Math.PI * 2;
    const radius = 16; // Landing spread radius around the cursor
    return {
      el,
      svg,
      x: tx,
      y: ty,
      dir: 1,
      ease: 0.06 + (i * 0.012), // Varied smoothing for natural flocking
      offsetX: Math.cos(angle) * radius,
      offsetY: Math.sin(angle) * radius
    };
  });

  const tick = () => {
    let stillMoving = false;

    birdData.forEach(b => {
      // When moving, add a slight floating flutter. When stopped, land tightly on offsets.
      const targetOffsetX = isMoving ? (Math.sin(Date.now() * 0.004 + b.ease * 10) * 12) + b.offsetX * 0.4 : b.offsetX;
      const targetOffsetY = isMoving ? (Math.cos(Date.now() * 0.004 + b.ease * 10) * 8) + b.offsetY * 0.4 : b.offsetY;

      const targetX = tx + targetOffsetX;
      const targetY = ty + targetOffsetY;

      const dx = targetX - b.x;
      const dy = targetY - b.y;

      b.x += dx * b.ease;
      b.y += dy * b.ease;

      if (Math.abs(dx) > 0.5) b.dir = dx < 0 ? -1 : 1;

      b.el.style.transform = `translate3d(${b.x}px,${b.y}px,0)`;
      
      // Flatten tilt and stop wing banking when landed
      const tilt = isMoving ? Math.max(-22, Math.min(22, dy * 0.35)) * b.dir : 0;
      b.svg.style.transform = `scaleX(${b.dir}) rotate(${tilt}deg)`;

      if (Math.abs(dx) > 0.4 || Math.abs(dy) > 0.4) {
        stillMoving = true;
      }
    });

    if (stillMoving || isMoving) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = 0;
    }
  };

  addEventListener('mousemove', e => {
    tx = e.clientX + 16;
    ty = e.clientY - 18;
    isMoving = true;

    if (!raf) raf = requestAnimationFrame(tick);

    // Detect when cursor stops moving (after 150ms of no mousemove events)
    clearTimeout(stopTimer);
    stopTimer = setTimeout(() => {
      isMoving = false;
      if (!raf) raf = requestAnimationFrame(tick);
    }, 150);
  }, { passive: true });
})();
