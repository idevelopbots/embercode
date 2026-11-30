(() => {
  // Command search (preserved)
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

  // Background wandering birds with mouse obstacle avoidance
  const templateBird = document.getElementById('bird');
  if (!templateBird || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Create 5 total birds by cloning the original element
  const parent = templateBird.parentNode || document.body;
  const birds = [templateBird];
  for (let i = 1; i < 5; i++) {
    const clone = templateBird.cloneNode(true);
    clone.id = `bird-${i + 1}`;
    parent.appendChild(clone);
    birds.push(clone);
  }

  // Track mouse position
  let mouseX = -1000, mouseY = -1000;
  let isMouseActive = false;
  let mouseTimeout;

  addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    isMouseActive = true;
    clearTimeout(mouseTimeout);
    // Mouse considered inactive if it stays still or leaves the window
    mouseTimeout = setTimeout(() => {
      isMouseActive = false;
    }, 300);
  }, { passive: true });

  // Initialize random starting positions and velocities for each bird
  const birdData = birds.map((el) => {
    const svg = el.firstElementChild;
    return {
      el,
      svg,
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2,
      dir: 1,
      maxSpeed: 1.5 + Math.random() * 1.5
    };
  });

  const tick = () => {
    const repulsionRadius = 160; // Size of the space the birds avoid around the cursor

    birdData.forEach(b => {
      // 1. Natural wandering acceleration
      b.vx += (Math.random() - 0.5) * 0.4;
      b.vy += (Math.random() - 0.5) * 0.4;

      // Clamp speed
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > b.maxSpeed) {
        b.vx = (b.vx / speed) * b.maxSpeed;
        b.vy = (b.vy / speed) * b.maxSpeed;
      }

      // 2. Mouse obstacle repulsion (steer away from cursor)
      if (isMouseActive) {
        const dx = b.x - mouseX;
        const dy = b.y - mouseY;
        const dist = Math.hypot(dx, dy);

        if (dist < repulsionRadius && dist > 0) {
          // Push harder the closer the bird gets to the cursor
          const force = (repulsionRadius - dist) / repulsionRadius;
          b.vx += (dx / dist) * force * 1.5;
          b.vy += (dy / dist) * force * 1.5;
        }
      }

      // Move bird
      b.x += b.vx;
      b.y += b.vy;

      // Screen wrapping (seamlessly loop from edge to edge)
      if (b.x < -50) b.x = innerWidth + 50;
      if (b.x > innerWidth + 50) b.x = -50;
      if (b.y < -50) b.y = innerHeight + 50;
      if (b.y > innerHeight + 50) b.y = -50;

      // Flip direction and calculate banking tilt based on movement vector
      if (Math.abs(b.vx) > 0.1) {
        b.dir = b.vx < 0 ? -1 : 1;
      }

      b.el.style.transform = `translate3d(${b.x}px,${b.y}px,0)`;
      const tilt = Math.max(-25, Math.min(25, b.vy * 2)) * b.dir;
      b.svg.style.transform = `scaleX(${b.dir}) rotate(${tilt}deg)`;
    });

    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
})();
