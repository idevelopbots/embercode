(() => {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;background:#020205';
  const bg = document.getElementById('bg');
  bg ? bg.after(c) : document.body.prepend(c);

  let w = window.innerWidth, h = window.innerHeight;
  let mx = w / 2, my = h / 2;
  let cx = w / 2, cy = h / 2;
  let particles = [], stars = [];
  const PARTICLE_COUNT = Math.min(w > 768 ? 700 : 300, 700);

  // Background stars that alternate a simple soft black and white (twinkling)
  const initStars = () => {
    const starCount = Math.round((w * h) / 3000);
    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      size: Math.random() * 1.5 + 0.5,
      alpha: Math.random(),
      speed: Math.random() * 0.02 + 0.005
    }));
  };

  class Particle {
    constructor() {
      this.reset(true);
    }
    reset(randomPos = false) {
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
      const colors = ['#4a0e4e', '#7b1fa2', '#00e5ff', '#ff0055', '#ffffff'];
      this.color = colors[Math.floor(Math.random() * colors.length)];
      this.orbitSpeed = (Math.random() * 0.05 + 0.02) * (Math.random() < 0.5 ? 1 : -1);
      this.angle = Math.random() * Math.PI * 2;
    }
    update(bx, by) {
      const dx = bx - this.x;
      const dy = by - this.y;
      const dist = Math.hypot(dx, dy);

      const pull = Math.min(5000 / (dist * dist + 40), 18);
      
      this.angle += this.orbitSpeed;
      const tangentX = -Math.sin(this.angle) * 2;
      const tangentY = Math.cos(this.angle) * 2;

      this.vx += (dx / (dist || 1)) * pull + tangentX * 0.2;
      this.vy += (dy / (dist || 1)) * pull + tangentY * 0.2;

      this.vx *= 0.85;
      this.vy *= 0.85;

      this.x += this.vx;
      this.y += this.vy;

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
    initStars();
  }

  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    c.width = w * d; c.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    if (mx === -999) { mx = w / 2; my = h / 2; }
    init();
  }

  const move = e => { 
    if (Number.isFinite(e.clientX)) mx = e.clientX; 
    if (Number.isFinite(e.clientY)) my = e.clientY; 
  };

  addEventListener('pointermove', move);
  addEventListener('pointerdown', move);
  document.documentElement.addEventListener('pointerleave', () => { 
    mx = w / 2; my = h / 2; 
  });
  addEventListener('resize', size);
  size();

  function loop() {
    if (Number.isFinite(mx)) cx += (mx - cx) * 0.04;
    if (Number.isFinite(my)) cy += (my - cy) * 0.04;

    g.fillStyle = 'rgba(2, 2, 5, 0.3)';
    g.fillRect(0, 0, w, h);

    // Render twinkling soft black/white background stars
    stars.forEach(s => {
      s.alpha += s.speed;
      const tAlpha = (Math.sin(s.alpha) + 1) / 2; // oscillates smoothly between 0 and 1
      // Alternating between soft dark gray/black and bright white
      const colorVal = Math.floor(tAlpha * 200 + 55); 
      g.fillStyle = `rgba(${colorVal}, ${colorVal}, ${colorVal}, ${0.2 + tAlpha * 0.6})`;
      g.beginPath();
      g.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      g.fill();
    });

    if (Number.isFinite(cx) && Number.isFinite(cy)) {
      const grad = g.createRadialGradient(cx, cy, 2, cx, cy, 140);
      grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
      grad.addColorStop(0.2, 'rgba(10, 0, 25, 0.9)');
      grad.addColorStop(0.5, 'rgba(123, 31, 162, 0.15)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, 140, 0, Math.PI * 2);
      g.fill();

      g.strokeStyle = 'rgba(0, 229, 255, 0.4)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(cx, cy, 18, 0, Math.PI * 2);
      g.stroke();

      particles.forEach(p => {
        p.update(cx, cy);
        p.draw();
      });
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
