(() => {
  const { $, $$, h, ok, md, esc, img, wire } = window.CB;
  const FLAG = 32768, STY = { Primary: 1, Secondary: 2, Success: 3, Danger: 4, Link: 5 }, SK = Object.keys(STY);
  const DEF = { con: ['Container', 'Groups components with a colour edge'], text: ['Text', 'Markdown text'], sec: ['Section', 'Text with a button or thumbnail'],
    sep: ['Separator', 'A spacer or divider line'], row: ['Buttons', 'Up to 5 buttons'], img: ['Image gallery', '1 to 10 images'] };
  let uid = 0, bn = 0;
  const mk = t => ({ id: ++uid, t, ...({
    con: { color: '#F43F5E', spoiler: false, kids: [] }, text: { text: 'Hello **world**' },
    sec: { text: 'Section text', acc: 'button', label: 'Click', style: 'Primary', url: '', thumb: '' },
    sep: { divider: true, spacing: 'Small' }, row: { buttons: [{ label: 'Button', style: 'Primary', url: '' }] }, img: { urls: '' } }[t]) });
  const nodes = [];
  const find = (id, arr = nodes) => { for (let i = 0; i < arr.length; i++) { if (arr[i].id === id) return { arr, i }; if (arr[i].kids) { const r = find(id, arr[i].kids); if (r) return r; } } };

  // ----- Mode + right-hand tabs
  $$('.modes [data-m]').forEach(b => b.addEventListener('click', () => {
    $$('.modes [data-m]').forEach(x => x.setAttribute('aria-selected', x === b));
    $('#classic').hidden = b.dataset.m !== 'classic'; $('#v2').hidden = b.dataset.m !== 'v2';
  }));
  $$('[data-v]').forEach(b => b.addEventListener('click', () => {
    $$('[data-v]').forEach(x => x.setAttribute('aria-selected', x === b));
    $('#vpv').hidden = b.dataset.v !== 'pv'; $('#vcd').hidden = b.dataset.v !== 'cd';
  }));

  // ----- Field helper
  function fld(p, o, k, name, type, opts, redraw) {
    const l = h('label', type === 'check' ? 'chk' : ''), area = type === 'area' || type === 'urls'; let i;
    if (type === 'select') { i = h('select'); opts.forEach(x => i.add(new Option(x, x))); i.value = o[k]; }
    else if (area) { i = h('textarea'); i.rows = 3; i.value = o[k]; }
    else { i = h('input'); i.type = type === 'check' ? 'checkbox' : type === 'color' ? 'color' : 'text'; if (type === 'check') i.checked = o[k]; else i.value = o[k]; }
    i.addEventListener('input', () => { o[k] = type === 'check' ? i.checked : i.value; if (!redraw) update(); });
    if (redraw) i.addEventListener('change', render);
    type === 'check' ? l.append(i, name) : l.append(name, i);
    if (type === 'url' || type === 'urls') {
      const b = h('button', 'mini', 'Upload image'), f = h('input'); b.type = 'button'; f.type = 'file'; f.accept = 'image/*'; f.hidden = true;
      l.append(b, f); wire(b, i, f);
    }
    p.append(l);
  }

  // ----- Drag and drop
  function slot(el, e) { let i = 0; for (const c of [...el.children].filter(c => c.classList.contains('card'))) { const r = c.getBoundingClientRect(); if (e.clientY > r.top + r.height / 2) i++; else break; } return i; }
  function drop(e, arr, el) {
    e.preventDefault(); e.stopPropagation(); el.classList.remove('over');
    const [kind, val] = (e.dataTransfer.getData('text/plain') || ':').split(':'); let n, idx = slot(el, e);
    if (kind === 'new' && DEF[val]) { if (arr !== nodes && val === 'con') return; n = mk(val); }
    else if (kind === 'move') {
      const r = find(+val); if (!r) return; n = r.arr[r.i];
      if (arr !== nodes && n.t === 'con') return;
      if (r.arr === arr && r.i < idx) idx--;
      r.arr.splice(r.i, 1);
    } else return;
    arr.splice(idx, 0, n); render();
  }
  function build(el, arr, nested) {
    el.textContent = ''; el.className = 'dz' + (nested ? ' nest' : '');
    el.ondragover = e => { e.preventDefault(); e.stopPropagation(); el.classList.add('over'); };
    el.ondragleave = e => { if (!el.contains(e.relatedTarget)) el.classList.remove('over'); };
    el.ondrop = e => drop(e, arr, el);
    arr.forEach(n => {
      const c = h('div', 'card'), hd = h('div', 'chd'), g = h('span', 'grip', '&#8942;&#8942;'), del = h('button', 'mini del', 'Remove');
      g.draggable = true; g.title = 'Drag to move'; del.type = 'button';
      g.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', 'move:' + n.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setDragImage(c, 12, 12); });
      del.addEventListener('click', () => { const r = find(n.id); r.arr.splice(r.i, 1); render(); });
      hd.append(g, h('b', '', DEF[n.t][0]), del); c.append(hd); body(c, n); el.append(c);
    });
  }
  function body(c, n) {
    if (n.t === 'text') fld(c, n, 'text', 'Text (supports markdown)', 'area');
    if (n.t === 'sep') { fld(c, n, 'divider', 'Show divider line', 'check'); fld(c, n, 'spacing', 'Spacing', 'select', ['Small', 'Large']); }
    if (n.t === 'img') fld(c, n, 'urls', 'Image URLs (one per line, max 10)', 'urls');
    if (n.t === 'row') {
      n.buttons.forEach((b, i) => {
        const x = h('div', 'item'); fld(x, b, 'label', 'Label', 'text'); fld(x, b, 'style', 'Style', 'select', SK); fld(x, b, 'url', 'URL (Link style only)', 'text');
        const d = h('button', 'mini del', 'Remove button'); d.type = 'button'; d.addEventListener('click', () => { n.buttons.splice(i, 1); render(); }); x.append(d); c.append(x);
      });
      if (n.buttons.length < 5) { const a = h('button', 'mini', 'Add button'); a.type = 'button'; a.addEventListener('click', () => { n.buttons.push({ label: 'Button', style: 'Primary', url: '' }); render(); }); c.append(a); }
    }
    if (n.t === 'sec') {
      fld(c, n, 'text', 'Text', 'area'); fld(c, n, 'acc', 'Accessory', 'select', ['button', 'thumbnail'], true);
      if (n.acc === 'button') { fld(c, n, 'label', 'Button label', 'text'); fld(c, n, 'style', 'Style', 'select', SK); fld(c, n, 'url', 'URL (Link style only)', 'text'); }
      else fld(c, n, 'thumb', 'Thumbnail URL', 'url');
    }
    if (n.t === 'con') { fld(c, n, 'color', 'Accent colour', 'color'); fld(c, n, 'spoiler', 'Mark as spoiler', 'check'); const z = h('div'); build(z, n.kids, true); c.append(z); }
  }

  // ----- Palette
  const pal = $('#pal');
  Object.keys(DEF).forEach(t => {
    const c = h('div', 'chip', DEF[t][0]); c.draggable = true; c.title = DEF[t][1]; c.tabIndex = 0;
    c.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', 'new:' + t); e.dataTransfer.effectAllowed = 'copy'; });
    const add = () => { nodes.push(mk(t)); render(); };
    c.addEventListener('click', add); c.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
    pal.append(c);
  });

  // ----- Preview
  const btnEl = b => h('span', b.style, esc(b.label || 'Button'));
  function view(n) {
    if (n.t === 'text') return h('div', 'v2t', md(n.text).replace(/\n/g, '<br>'));
    if (n.t === 'sep') return h('div', 'v2s ' + n.spacing + (n.divider ? ' line' : ''));
    if (n.t === 'row') { const r = h('div', 'btns'); n.buttons.forEach(b => r.append(btnEl(b))); return r; }
    if (n.t === 'img') { const g = h('div', 'v2g'); urls(n).forEach(u => g.append(img('', u))); return g; }
    if (n.t === 'sec') { const s = h('div', 'v2sec'); s.append(h('div', 'v2t', md(n.text).replace(/\n/g, '<br>')));
      if (n.acc === 'button') { const w = h('div', 'btns'); w.append(btnEl(n)); s.append(w); } else if (ok(n.thumb)) s.append(img('', n.thumb)); return s; }
    const c = h('div', 'v2c'); c.style.borderLeftColor = /^#[0-9a-f]{6}$/i.test(n.color) ? n.color : '#F43F5E'; n.kids.forEach(k => c.append(view(k))); return c;
  }
  const urls = n => n.urls.split('\n').map(s => s.trim()).filter(ok).slice(0, 10);

  // ----- JSON output
  const bt = b => { const c = { type: 2, style: STY[b.style], label: b.label || 'Button' }; if (b.style === 'Link') c.url = ok(b.url) ? b.url : 'https://example.com'; else c.custom_id = 'btn_' + (++bn); return c; };
  function conv(n) {
    if (n.t === 'text') return n.text.trim() ? { type: 10, content: n.text } : null;
    if (n.t === 'sep') return { type: 14, divider: n.divider, spacing: n.spacing === 'Large' ? 2 : 1 };
    if (n.t === 'row') return n.buttons.length ? { type: 1, components: n.buttons.map(bt) } : null;
    if (n.t === 'img') return urls(n).length ? { type: 12, items: urls(n).map(u => ({ media: { url: u } })) } : null;
    if (n.t === 'sec') {
      if (!n.text.trim()) return null; const t = { type: 10, content: n.text };
      if (n.acc === 'button') return { type: 9, components: [t], accessory: bt(n) };
      return ok(n.thumb) ? { type: 9, components: [t], accessory: { type: 11, media: { url: n.thumb } } } : t;
    }
    const kids = n.kids.map(conv).filter(Boolean); if (!kids.length) return null;
    const c = { type: 17, components: kids, spoiler: n.spoiler };
    if (/^#[0-9a-f]{6}$/i.test(n.color)) c.accent_color = parseInt(n.color.slice(1), 16); return c;
  }
  function update() {
    const pv = $('#vpv'); pv.textContent = ''; pv.append(img('', 'https://i.ibb.co/x8wcVxBW/GSRP-2.png'));
    const m = h('div', 'main', '<div class="who"><b>Cardinal</b><span class="app">APP</span><small>Today</small></div>');
    nodes.forEach(n => m.append(view(n))); if (!nodes.length) m.append(h('div', 'v2t', '<i>Drag a component here to start.</i>')); pv.append(m);
    bn = 0; $('#vcd').textContent = JSON.stringify({ flags: FLAG, components: nodes.map(conv).filter(Boolean) });
  }
  function render() { build($('#cv'), nodes, false); update(); }

  $('#vcopy').addEventListener('click', async () => {
    const t = $('#vcd').textContent, b = $('#vcopy');
    try { await navigator.clipboard.writeText(t); } catch { const a = h('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
    b.textContent = 'Copied!'; setTimeout(() => b.textContent = 'Copy code', 1600);
  });

  const c = mk('con'); c.kids.push(mk('text'), mk('sep'), mk('row')); nodes.push(c); render();
})();
