(() => {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;background:#020205';
  const bg = document.getElementById('bg');
  bg ? bg.after(c) : document.body.prepend(c);

  let w = window.innerWidth, h = window.innerHeight;
  let stars = [];

  const initStars = () => {
    const starCount = Math.round((w * h) / 3000);
    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      size: Math.random() * 1.5 + 0.5,
      alpha: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.02 + 0.005
    }));
  };

  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    c.width = w * d; c.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    initStars();
  }

  addEventListener('resize', size);
  size();

  function loop() {
    // Clear canvas with a deep space background color
    g.fillStyle = 'rgba(2, 2, 5, 0.3)';
    g.fillRect(0, 0, w, h);

    // Render twinkling soft black and white background stars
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

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
