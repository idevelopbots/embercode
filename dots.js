(() => {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;background:#020205';
  const bg = document.getElementById('bg');
  bg ? bg.after(c) : document.body.prepend(c);

  let w, h, mx = -999, my = -999;
  let particles = [];
  const PARTICLE_COUNT = Math.min(window.innerWidth > 768 ? 700 : 300, 700);

  class Particle {
    constructor() {
      this.reset(true);
    }
    reset(randomPos = false) {
      // Spawn around the edges of the screen
      if (randomPos) {
        this.x = Math.random() * w;
        this.y = Math.random() * h;
      } else {
        const side = Math.floor(Math.random() * 4);
        if (side === 0) { this.x = Math.random() * w; this.y = -20; }
        else if (side === 1) { this.x = Math.random() * w; this.y = h + 20; }
        else if (side === 2) { this.x = -20; this.y = Math.random() * h; }
        else { this.x = w + 20; this.y = Math.random() * h; }
      }
      this.vx = (Math.random() - 0.5) * 1;
      this.vy = (Math.random() - 0.5) * 1;
      this.baseSize = Math.random() * 2 + 0.8;
      this.size = this.baseSize;
      // Deep space palette with neon event horizon highlights
      const colors = ['#4a0e4e', '#7b1fa2', '#00e5ff', '#ff0055', '#ffffff'];
      this.color = colors[Math.floor(Math.random() * colors.length)];
      this.orbitSpeed = (Math.random() * 0.05 + 0.02) * (Math.random() < 0.5 ? 1 : -1);
      this.angle = Math.random() * Math.PI * 2;
    }
    update(bx, by) {
      const dx = bx - this.x;
      const dy = by - this.y;
      const dist = Math.hypot(dx, dy);

      // Heavy gravitational pull toward the cursor (the black hole)
      // The closer you get, the exponentially stronger the pull becomes, making it nearly impossible to escape
      const pull = Math.min(5000 / (dist * dist + 40), 18);
      
      // Accretion disk orbital spin + intense gravitational drag
      this.angle += this.orbitSpeed;
      const tangentX = -Math.sin(this.angle) * 2;
      const tangentY = Math.cos(this.angle) * 2;

      this.vx += (dx / dist) * pull + tangentX * 0.2;
      this.vy += (dy / dist) * pull + tangentY * 0.2;

      // Heavy drag / friction of spacetime near the event horizon
      this.vx *= 0.85;
      this.vy *= 0.85;

      this.x += this.vx;
      this.y += this.vy;

      // If sucked into the singularity, reset them back into the void
      if (dist < 12 || this.x < -100 || this.x > w + 100 || this.y < -100 || this.y > h + 100) {
        this.reset();
      }
    }
    draw() {
      g.fillStyle = this.color;
      g.shadowBlur = 6;
      g.shadowColor = this.color;
      g.beginPath();
      g.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      g.fill();
      g.shadowBlur = 0;
    }
  }

  function init() {
    particles = Array.from({ length: PARTICLE_COUNT }, () => new Particle());
  }

  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    c.width = w * d; c.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    // Initialize cursor near the center if uninitialized
    if (mx === -999) { mx = w / 2; my = h / 2; }
    init();
  }

  // Heavily lagged, sluggish cursor tracking to simulate fighting gravity
  let cx = w / 2, cy = h / 2;
  const move = e => { mx = e.clientX; my = e.clientY; };

  addEventListener('pointermove', move);
  addEventListener('pointerdown', move);
  document.documentElement.addEventListener('pointerleave', () => { 
    // Keep it centered if mouse leaves window
    mx = w / 2; my = h / 2; 
  });
  addEventListener('resize', size);
  size();

  function loop() {
    // Extremely sluggish interpolation for the cursor position (fighting the pull)
    // Makes the user's cursor feel like it's dragging through thick heavy matter
    cx += (mx - cx) * 0.04;
    cy += (my - cy) * 0.04;

    // Motion blur trail for the black hole void
    g.fillStyle = 'rgba(2, 2, 5, 0.3)';
    g.fillRect(0, 0, w, h);

    // Draw the Black Hole core & Event Horizon glow
    const grad = g.createRadialGradient(cx, cy, 2, cx, cy, 140);
    grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    grad.addColorStop(0.2, 'rgba(10, 0, 25, 0.9)');
    grad.addColorStop(0.5, 'rgba(123, 31, 162, 0.15)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cy, 140, 0, Math.PI * 2);
    g.fill();

    // Event horizon core ring (Photon sphere)
    g.strokeStyle = 'rgba(0, 229, 255, 0.4)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(cx, cy, 18, 0, Math.PI * 2);
    g.stroke();

    // Update & draw swirling particles
    particles.forEach(p => {
      p.update(cx, cy);
      p.draw();
    });

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
