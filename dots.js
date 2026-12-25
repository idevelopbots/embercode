(() => {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;background:#050508';
  const bg = document.getElementById('bg');
  bg ? bg.after(c) : document.body.prepend(c);

  let w, h, mx = -999, my = -999, px = -999, py = -999;
  let particles = [], shockwaves = [];
  const PARTICLE_COUNT = Math.min(window.innerWidth > 768 ? 600 : 250, 600);

  class Particle {
    constructor() {
      this.reset(true);
    }
    reset(randomPos = false) {
      this.x = randomPos ? Math.random() * w : (Math.random() < 0.5 ? -20 : w + 20);
      this.y = randomPos ? Math.random() * h : (Math.random() < 0.5 ? -20 : h + 20);
      this.vx = (Math.random() - 0.5) * 2;
      this.vy = (Math.random() - 0.5) * 2;
      this.baseSize = Math.random() * 2 + 1;
      this.size = this.baseSize;
      this.color = Math.random() > 0.4 ? (Math.random() > 0.5 ? '#00f3ff' : '#ff007f') : '#ffffff';
      this.life = Math.random() * 200 + 100;
    }
    update() {
      // Orbit / pull toward mouse
      const dx = mx - this.x;
      const dy = my - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 300 && dist > 10) {
        // Vortex force (perpendicular + attraction)
        const force = (1 - dist / 300) * 4;
        const angle = Math.atan2(dy, dx) + 1.2; // 1.2 radians offset for orbital spin
        this.vx += Math.cos(angle) * force * 0.4 + (dx / dist) * force * 0.2;
        this.vy += Math.sin(angle) * force * 0.4 + (dy / dist) * force * 0.2;
      }

      // Check shockwaves
      for (let sw of shockwaves) {
        const sDist = Math.hypot(this.x - sw.x, this.y - sw.y);
        if (Math.abs(sDist - sw.radius) < 20) {
          const pushAngle = Math.atan2(this.y - sw.y, this.x - sw.x);
          this.vx += Math.cos(pushAngle) * 8;
          this.vy += Math.sin(pushAngle) * 8;
        }
      }

      // Friction & speed limit
      this.vx *= 0.94;
      this.vy *= 0.94;
      
      this.x += this.vx;
      this.y += this.vy;

      // Wrap edges
      if (this.x < -50 || this.x > w + 50 || this.y < -50 || this.y > h + 50) {
        this.reset();
      }
    }
    draw() {
      g.fillStyle = this.color;
      g.shadowBlur = 10;
      g.shadowColor = this.color;
      g.beginPath();
      g.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      g.fill();
      g.shadowBlur = 0; // reset for performance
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
    init();
  }

  const move = e => { mx = e.clientX; my = e.clientY; };
  const click = e => {
    shockwaves.push({ x: e.clientX, y: e.clientY, radius: 10, maxRadius: Math.max(w, h) * 0.6, alpha: 1 });
  };

  addEventListener('pointermove', move);
  addEventListener('pointerdown', click);
  document.documentElement.addEventListener('pointerleave', () => { mx = -999; my = -999; });
  addEventListener('resize', size);
  size();

  function loop() {
    // Semi-transparent clear for motion blur trails
    g.fillStyle = 'rgba(5, 5, 8, 0.25)';
    g.fillRect(0, 0, w, h);

    // Update and draw shockwaves
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      let sw = shockwaves[i];
      sw.radius += 14;
      sw.alpha = 1 - (sw.radius / sw.maxRadius);
      
      if (sw.alpha <= 0) {
        shockwaves.splice(i, 1);
        continue;
      }

      g.strokeStyle = `rgba(0, 243, 255, ${sw.alpha})`;
      g.lineWidth = 3;
      g.shadowBlur = 15;
      g.shadowColor = '#00f3ff';
      g.beginPath();
      g.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      g.stroke();
      g.shadowBlur = 0;
    }

    // Update & draw particles
    particles.forEach(p => {
      p.update();
      p.draw();
    });

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
