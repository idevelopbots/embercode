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

  function updateCountdown() {
  const target = new Date("December 25, 2026 00:00:00").getTime();
  const now = new Date().getTime();

  const distance = target - now;

  if (distance <= 0) {
    document.getElementById("countdown").innerHTML = "Merry Christmas!";
    return;
  }

  const days = Math.floor(distance / (1000 * 60 * 60 * 24));
  const hours = Math.floor(
    (distance % (1000 * 60 * 60 * 24)) /
    (1000 * 60 * 60)
  );
  const minutes = Math.floor(
    (distance % (1000 * 60 * 60)) /
    (1000 * 60)
  );
  const seconds = Math.floor(
    (distance % (1000 * 60)) / 1000
  );

  document.getElementById("countdown").innerHTML =
    `${days}d ${hours}h<br>${minutes}m ${seconds}s`;
}

updateCountdown();
setInterval(updateCountdown, 1000);

  // Background wandering birds with mouse obstacle avoidance
  const templateBird = document.getElementById('bird');
  if (!templateBird || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Ensure template bird has absolute positioning so translate3d coordinates work smoothly
  templateBird.style.position = 'absolute';
  templateBird.style.pointerEvents = 'none';
  templateBird.style.willChange = 'transform';

  // Create 5 total birds by cloning the original element and appending to the DOM
  const parent = templateBird.parentNode || document.body;
  const birds = [templateBird];
  
  for (let i = 1; i < 5; i++) {
    const clone = templateBird.cloneNode(true);
    clone.id = `bird-${i + 1}`;
    clone.style.position = 'absolute';
    clone.style.pointerEvents = 'none';
    clone.style.willChange = 'transform';
    parent.appendChild(clone);
    birds.push(clone);
  }

  // Track mouse position safely
  let mouseX = -9999, mouseY = -9999;
  let isMouseActive = false;
  let mouseTimeout;

  window.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    isMouseActive = true;
    clearTimeout(mouseTimeout);
    // Keep obstacle active for a short window after movement stops
    mouseTimeout = setTimeout(() => {
      isMouseActive = false;
    }, 400);
  }, { passive: true });

  // Initialize random starting coordinates and velocities for each bird
  const birdData = birds.map((el) => {
    const svg = el.firstElementChild;
    if (svg) {
      svg.style.willChange = 'transform';
    }
    return {
      el,
      svg,
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2,
      dir: 1,
      maxSpeed: 1.2 + Math.random() * 1.5
    };
  });

  const tick = () => {
    const repulsionRadius = 180; // Size of the space the birds avoid around the cursor

    birdData.forEach(b => {
      // 1. Organic wandering forces
      b.vx += (Math.random() - 0.5) * 0.35;
      b.vy += (Math.random() - 0.5) * 0.35;

      // Clamp max speed
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > b.maxSpeed) {
        b.vx = (b.vx / speed) * b.maxSpeed;
        b.vy = (b.vy / speed) * b.maxSpeed;
      }

      // 2. Mouse obstacle repulsion (no-fly zone around cursor)
      if (isMouseActive) {
        const dx = b.x - mouseX;
        const dy = b.y - mouseY;
        const dist = Math.hypot(dx, dy);

        if (dist < repulsionRadius && dist > 0) {
          const force = (repulsionRadius - dist) / repulsionRadius;
          b.vx += (dx / dist) * force * 2.2;
          b.vy += (dy / dist) * force * 2.2;
        }
      }

      // Apply velocity
      b.x += b.vx;
      b.y += b.vy;

      // Screen edge wrapping
      const pad = 60;
      if (b.x < -pad) b.x = window.innerWidth + pad;
      if (b.x > window.innerWidth + pad) b.x = -pad;
      if (b.y < -pad) b.y = window.innerHeight + pad;
      if (b.y > window.innerHeight + pad) b.y = -pad;

      // Determine facing direction & bank tilt
      if (Math.abs(b.vx) > 0.1) {
        b.dir = b.vx < 0 ? -1 : 1;
      }

      // Render transforms
      b.el.style.transform = `translate3d(${b.x}px,${b.y}px,0)`;
      if (b.svg) {
        const tilt = Math.max(-25, Math.min(25, b.vy * 2)) * b.dir;
        b.svg.style.transform = `scaleX(${b.dir}) rotate(${tilt}deg)`;
      }
    });

    requestAnimationFrame(tick);
  };

  // Kickstart the background loop
  requestAnimationFrame(tick);
})();
