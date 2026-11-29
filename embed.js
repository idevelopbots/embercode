(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const val = id => $('#' + id).value.trim(), q = JSON.stringify;
  const fields = [], btns = [];
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/`(.+?)`/g, '<code>$1</code>');
  const ok = u => /^https?:\/\//i.test(u);
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const img = (cls, u) => { const e = h('img', cls); e.src = u; e.alt = ''; e.referrerPolicy = 'no-referrer'; return e; };

  // Tabs
  const group = (btnsSel, onPick) => btnsSel.forEach(b => b.addEventListener('click', () => {
    btnsSel.forEach(x => x.setAttribute('aria-selected', x === b)); onPick(b.dataset.t);
  }));
  group($$('.panel:not(.side) [data-t]'), t => $$('[data-p]').forEach(p => p.hidden = p.dataset.p !== t));
  group($$('.side [data-t]'), t => { $('#pv').hidden = t !== 'pv'; $('#cd').hidden = t !== 'cd'; });

  // Colour sync
  $('#cp').addEventListener('input', e => { $('#color').value = e.target.value.toUpperCase(); update(); });
  $('#color').addEventListener('input', e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) $('#cp').value = e.target.value; update(); });

  // Dynamic lists
  function list(el, arr, defs, label) {
    el.textContent = '';
    arr.forEach((o, i) => {
      const d = h('div', 'item');
      defs.forEach(([k, name, type, opts]) => {
        const l = h('label', type === 'check' ? 'chk' : '', ''); let inp;
        if (type === 'select') { inp = h('select'); opts.forEach(x => inp.add(new Option(x, x))); inp.value = o[k]; }
        else { inp = h('input'); inp.type = type === 'check' ? 'checkbox' : 'text'; if (type === 'check') inp.checked = o[k]; else inp.value = o[k]; }
        inp.addEventListener('input', () => { o[k] = type === 'check' ? inp.checked : inp.value; update(); });
        if (type === 'check') { l.append(inp, name); } else { l.append(name, inp); }
        d.append(l);
      });
      const del = h('button', 'mini del', 'Remove ' + label); del.addEventListener('click', () => { arr.splice(i, 1); list(el, arr, defs, label); update(); });
      d.append(del); el.append(d);
    });
  }
  const FD = [['name', 'Name', 'text'], ['value', 'Value', 'text'], ['inline', 'Inline', 'check']];
  const BD = [['label', 'Label', 'text'], ['style', 'Style', 'select', ['Primary', 'Secondary', 'Success', 'Danger', 'Link']], ['url', 'URL (Link style only)', 'text']];
  $('#addf').addEventListener('click', () => { if (fields.length < 25) { fields.push({ name: 'Field name', value: 'Field value', inline: false }); list($('#fl'), fields, FD, 'field'); update(); } });
  $('#addb').addEventListener('click', () => { if (btns.length < 5) { btns.push({ label: 'Button', style: 'Primary', url: '' }); list($('#bl'), btns, BD, 'button'); update(); } });

  function data() {
    const d = {};
    ['content', 'color', 'title', 'url', 'desc', 'an', 'ai', 'au', 'ft', 'fi', 'th', 'im'].forEach(k => d[k] = val(k));
    d.ts = $('#ts').checked;
    d.fl = fields.filter(f => f.name.trim() && f.value.trim());
    d.bt = btns.filter(b => b.label.trim());
    d.has = !!(d.title || d.desc || d.an || d.ft || d.th || d.im || d.fl.length);
    return d;
  }

  function preview(d) {
    const pv = $('#pv'); pv.textContent = '';
    pv.append(img('', 'https://i.ibb.co/x8wcVxBW/GSRP-2.png'));
    const m = h('div', 'main'), who = h('div', 'who', '<b>Cardinal</b><span class="app">APP</span><small>Today</small>');
    m.append(who);
    if (d.content) m.append(h('div', 'txt', md(d.content)));
    if (d.has) {
      const e = h('div', 'emb'); e.style.borderLeftColor = /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '#F43F5E';
      if (d.an) { const a = h('div', 'au'); if (ok(d.ai)) a.append(img('', d.ai)); a.append(h('span', '', esc(d.an))); e.append(a); }
      if (d.title) { const t = ok(d.url) ? h('a', 'ti', esc(d.title)) : h('div', 'ti', esc(d.title)); if (ok(d.url)) t.href = d.url; e.append(t); }
      if (d.desc) e.append(h('div', 'de', md(d.desc).replace(/\n/g, '<br>')));
      if (d.fl.length) { const g = h('div', 'fl'); d.fl.forEach(f => g.append(h('div', f.inline ? 'in' : '', `<b>${esc(f.name)}</b>${md(f.value)}`))); e.append(g); }
      if (ok(d.im)) e.append(img('im', d.im));
      if (ok(d.th)) e.append(img('th', d.th));
      if (d.ft || d.ts) { const f = h('div', 'ft'); if (ok(d.fi) && d.ft) f.append(img('', d.fi)); f.append(h('span', '', esc([d.ft, d.ts ? 'Today' : ''].filter(Boolean).join(' • ')))); e.append(f); }
      m.append(e);
    }
    if (d.bt.length) { const b = h('div', 'btns'); d.bt.forEach(x => b.append(h('span', x.style, esc(x.label)))); m.append(b); }
    if (!d.content && !d.has && !d.bt.length) m.append(h('div', 'txt', '<i>Nothing to preview. Start building your embed.</i>'));
    pv.append(m);
  }

  const STY = { Primary: 1, Secondary: 2, Success: 3, Danger: 4, Link: 5 };
  function code(d) {
    const p = {};
    if (d.content) p.content = d.content;
    if (d.has) {
      const e = {};
      if (/^#[0-9a-f]{6}$/i.test(d.color)) e.color = parseInt(d.color.slice(1), 16);
      if (d.title) e.title = d.title;
      if (d.title && ok(d.url)) e.url = d.url;
      if (d.an) { e.author = { name: d.an }; if (ok(d.ai)) e.author.icon_url = d.ai; if (ok(d.au)) e.author.url = d.au; }
      if (d.desc) e.description = d.desc;
      if (ok(d.th)) e.thumbnail = { url: d.th };
      if (d.fl.length) e.fields = d.fl.map(f => ({ name: f.name, value: f.value, inline: f.inline }));
      if (ok(d.im)) e.image = { url: d.im };
      if (d.ft) { e.footer = { text: d.ft }; if (ok(d.fi)) e.footer.icon_url = d.fi; }
      if (d.ts) e.timestamp = new Date().toISOString();
      p.embeds = [e];
    }
    if (d.bt.length) p.components = [{ type: 1, components: d.bt.map((b, i) => {
      const c = { type: 2, style: STY[b.style], label: b.label };
      if (b.style === 'Link') c.url = ok(b.url) ? b.url : 'https://example.com'; else c.custom_id = 'btn_' + (i + 1);
      return c;
    }) }];
    return JSON.stringify(p);
  }

  function update() {
    const d = data(); preview(d);
    const text = code(d); $('#cd').textContent = text;
    const n = d.title.length + d.desc.length + d.ft.length + d.an.length + d.fl.reduce((a, f) => a + f.name.length + f.value.length, 0);
    $('#cnt').textContent = n + '/6000'; $('#cnt').style.color = n > 6000 ? '#fda4af' : '';
  }

  $('#copy').addEventListener('click', async () => {
    const t = $('#cd').textContent, b = $('#copy');
    try { await navigator.clipboard.writeText(t); }
    catch { const a = h('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
    b.textContent = 'Copied!'; setTimeout(() => b.textContent = 'Copy code', 1600);
  });

  // Image upload through the proxy (the ImgBB key never reaches the browser)
  function wire(btn, inp, file) {
    const say = t => { btn.textContent = t; setTimeout(() => btn.textContent = 'Upload image', 2500); };
    btn.addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files[0], cfg = (window.ENV || {}).UPLOAD_URL; if (!f) return;
      const url = cfg && !/YOUR-/.test(cfg) ? cfg : '/api/upload';
      if (f.size > 4 * 1024 * 1024) return say('Max 4 MB');
      btn.disabled = true; btn.textContent = 'Uploading...';
      try {
        const fd = new FormData(); fd.append('image', f);
        const r = await fetch(url, { method: 'POST', body: fd }), j = await r.json().catch(() => ({}));
        if (!r.ok || !j.url) throw new Error(j.error || 'Error ' + r.status);
        inp.value = inp.tagName === 'TEXTAREA' && inp.value.trim() ? inp.value.trim() + '\n' + j.url : j.url; inp.dispatchEvent(new Event('input', { bubbles: true })); say('Uploaded');
      } catch (e) { say(e.message && !/fetch/i.test(e.message) ? e.message : 'Upload failed, try again'); }
      btn.disabled = false; file.value = '';
    });
  }
  $$('.up').forEach(b => wire(b, $('#' + b.dataset.for), b.nextElementSibling));

  $$('.builder input,.builder textarea').forEach(e => e.addEventListener('input', update));

  // ===== Components V2 builder =====
(() => {
  window.CB_V2 = true; { const w = $('#v2warn'); if (w) w.hidden = true; }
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
  update();
})();
