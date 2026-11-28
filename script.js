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
  // Cursor bird (runs only while moving; skipped on touch and reduced motion)
  const bird = document.getElementById('bird');
  if (!bird || !matchMedia('(any-pointer:fine)').matches) return;
  const svg = bird.firstElementChild;
  let tx = innerWidth / 2, ty = innerHeight / 2, x = tx, y = ty, dir = 1, raf = 0;
  bird.style.transform = `translate3d(${x}px,${y}px,0)`;
  const tick = () => {
    const dx = tx - x, dy = ty - y;
    x += dx * .09; y += dy * .09;
    if (Math.abs(dx) > .5) dir = dx < 0 ? -1 : 1;
    bird.style.transform = `translate3d(${x}px,${y}px,0)`;
    svg.style.transform = `scaleX(${dir}) rotate(${Math.max(-22, Math.min(22, dy * .35)) * dir}deg)`;
    raf = Math.abs(dx) + Math.abs(dy) > .4 ? requestAnimationFrame(tick) : 0;
  };
  addEventListener('mousemove', e => { tx = e.clientX + 16; ty = e.clientY - 18; if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
})();
